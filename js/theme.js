/* theme.js — 日／夜主題切換 + 淺色模式專屬的「金箔閃光」背景
 *
 * 運作方式
 *   ‧ <html data-theme="light|dark">：深色＝原本設計（預設）；淺色＝css/theme-light.css 覆寫。
 *   ‧ 選擇存在 localStorage 'ff14fc-theme'；index.html <head> 內聯腳本會在 CSS 載入前先寫好屬性，避免閃爍。
 *   ‧ 其他分頁／嵌入的彈窗（embed=1）會透過 storage 事件同步。
 *   ‧ window.ffT(深色值, 淺色值)：給 canvas／JS 內聯顏色用，依目前主題回傳對應值。
 *   ‧ 切換時會送出 'ff-theme' 事件（detail.theme），畫布類元件可據此重畫。
 *
 * 想移除淺色模式：拿掉 index.html 裡 theme-light*.css 兩個 <link> 與本檔 <script> 即可，原本的深色版不受影響。
 */
(function () {
  'use strict';
  var KEY = 'ff14fc-theme', root = document.documentElement;
  function cur() { return root.getAttribute('data-theme') === 'light' ? 'light' : 'dark'; }
  window.ffT = function (d, l) { return cur() === 'light' ? l : d; };

  function apply(t, save, first) {
    root.setAttribute('data-theme', t);
    if (save) { try { localStorage.setItem(KEY, t); } catch (e) {} }
    var b = document.getElementById('theme-toggle');
    if (b) {
      b.setAttribute('aria-pressed', t === 'light' ? 'true' : 'false');
      var lab = t === 'light' ? '切換為深色模式' : '切換為淺色模式';
      b.setAttribute('aria-label', lab); b.setAttribute('title', lab);
    }
    fx.sync();
    try { window.dispatchEvent(new CustomEvent('ff-theme', { detail: { theme: t } })); } catch (e) {}
    /* 讓依視窗尺寸重畫的圖表（市場走勢圖等）立即套用新配色 */
    if (!first) { try { window.dispatchEvent(new Event('resize')); } catch (e) {} }
  }

  /* ── 金箔閃光：少量清晰的四芒星，淡入淡出後換位置（淺色模式專用） ── */
  var fx = (function () {
    var c, g, W = 0, H = 0, S = [], raf = 0, reduce = false;
    try { reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
    function size() {
      if (!c) return; W = c.width = window.innerWidth; H = c.height = window.innerHeight;
      var n = Math.max(10, Math.min(22, Math.round(W * H / 70000)));
      S = []; for (var i = 0; i < n; i++) S.push(mk(true));
    }
    function mk(init) { return { x: Math.random() * W, y: Math.random() * H, r: 5 + Math.random() * 6, p: init ? Math.random() * 6.28 : -1.57, f: .010 + Math.random() * .012 }; }
    function star(x, y, r, a) {
      g.save(); g.translate(x, y);
      g.strokeStyle = 'rgba(150,108,52,' + (a * .9) + ')'; g.lineWidth = 1.1;
      g.beginPath(); g.moveTo(-r, 0); g.lineTo(r, 0); g.moveTo(0, -r); g.lineTo(0, r); g.stroke();
      g.strokeStyle = 'rgba(255,255,255,' + a + ')'; g.lineWidth = .5; g.stroke();
      g.fillStyle = 'rgba(255,252,236,' + a + ')'; g.beginPath(); g.arc(0, 0, r * .2, 0, 7); g.fill();
      g.strokeStyle = 'rgba(150,108,52,' + (a * .8) + ')'; g.lineWidth = .8; g.stroke(); g.restore();
    }
    function frame() {
      raf = 0; if (cur() !== 'light' || document.hidden) return;
      g.clearRect(0, 0, W, H);
      for (var i = 0; i < S.length; i++) {
        var s = S[i]; if (!reduce) s.p += s.f;
        var v = Math.sin(s.p), a = reduce ? .5 : Math.pow(Math.max(0, v), 5);
        if (a > .01) star(s.x, s.y, s.r * (.6 + .4 * a), a);
        if (v < -.98 && !reduce) { s.x = Math.random() * W; s.y = Math.random() * H; s.p = -1.5; }
      }
      raf = requestAnimationFrame(frame);
    }
    return {
      sync: function () {
        if (cur() !== 'light') { if (raf) { cancelAnimationFrame(raf); raf = 0; } if (g) g.clearRect(0, 0, W, H); return; }
        if (!c) { c = document.getElementById('light-fx'); if (!c) return; g = c.getContext('2d'); size(); window.addEventListener('resize', size); document.addEventListener('visibilitychange', function () { if (!document.hidden) fx.sync(); }); }
        if (!raf) raf = requestAnimationFrame(frame);
      }
    };
  })();


  /* ── 金箔星屑：淺色模式下滑鼠經過選單／互動元素時，冒出幾顆清晰的小四芒星（深色版是發光的螢火蟲，淺底看不見，所以換成這個） ── */
  var sparks = (function () {
    var can = false, reduce = false, hov = false;
    try { reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches; hov = window.matchMedia('(hover: hover)').matches; } catch (e) {}
    function deep(v) { // 把 --acc 的粉彩 RGB 壓成同色相的深色（亮度 ×0.5）
      var m = /^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*$/.exec(v || ''); if (!m) return '150,108,52';
      var r = m[1] / 255, g = m[2] / 255, b = m[3] / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, h = 0, sat = 0;
      if (mx !== mn) { var d = mx - mn; sat = l > .5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; }
      l *= .5; sat = Math.min(1, sat * .9);
      var A = sat * Math.min(l, 1 - l), f = function (n) { var k = (n + h / 30) % 12; return Math.round(255 * (l - A * Math.max(-1, Math.min(k - 3, 9 - k, 1)))); };
      return f(0) + ',' + f(8) + ',' + f(4);
    }
    function one(el, col) {
      var r = el.getBoundingClientRect(); if (r.width < 4) return;
      var s = document.createElement('i'); s.className = 'lt-spark'; s.style.setProperty('--sc', 'rgb(' + col + ')');
      var sz = 10 + Math.random() * 9; s.style.width = s.style.height = sz + 'px';
      var x = r.left + Math.random() * r.width, y = r.top + (Math.random() < .5 ? .15 : .85) * r.height;
      document.body.appendChild(s);
      var dy = -(10 + Math.random() * 20), dur = 900 + Math.random() * 600, rot = (Math.random() < .5 ? -1 : 1) * (60 + Math.random() * 60);
      var a = s.animate([
        { transform: 'translate(' + x + 'px,' + y + 'px) scale(.2) rotate(0deg)', opacity: 0 },
        { transform: 'translate(' + x + 'px,' + (y + dy * .5) + 'px) scale(1) rotate(' + rot * .5 + 'deg)', opacity: 1, offset: .4 },
        { transform: 'translate(' + x + 'px,' + (y + dy) + 'px) scale(.3) rotate(' + rot + 'deg)', opacity: 0 }
      ], { duration: dur, easing: 'ease-out', fill: 'forwards' });
      a.onfinish = function () { s.remove(); };
    }
    var cur = null, timer = 0, n = 0;
    function stop() { if (timer) { clearInterval(timer); timer = 0; } cur = null; }
    function over(e) {
      if (cur0() !== 'light' || reduce || !hov) return;
      var el = e.target.closest && e.target.closest('.royal-nav .nav-item, .royal-nav .nav-subitem, .ih'); if (!el || el === cur) return;
      stop(); cur = el; n = 0;
      var col = deep(getComputedStyle(el).getPropertyValue('--acc'));
      one(el, col); one(el, col); one(el, col);
      timer = setInterval(function () { if (++n > 6 || !document.body.contains(el)) { stop(); return; } one(el, col); }, 300);
    }
    function out(e) { if (cur && !cur.contains(e.relatedTarget)) stop(); }
    function cur0() { return cur_theme(); }
    function cur_theme() { return root.getAttribute('data-theme') === 'light' ? 'light' : 'dark'; }
    document.addEventListener('mouseover', over, true); document.addEventListener('mouseout', out, true);
    return {};
  })();

  /* 供應鏈圖流光用的 SVG 漸層（淺色版 CSS 以 fill:url(#lt-flow-*) 引用；深色版不使用） */
  (function () {
    function mk() {
      if (document.getElementById('lt-flow-defs') || !document.body) return;
      var d = document.createElement('div'); d.id = 'lt-flow-defs'; d.setAttribute('aria-hidden', 'true');
      d.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden;pointer-events:none';
      d.innerHTML = '<svg width="0" height="0" focusable="false"><defs>' +
        '<linearGradient id="lt-flow-a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d9a22a" stop-opacity=".5"/><stop offset=".7" stop-color="#d9a22a" stop-opacity=".16"/><stop offset="1" stop-color="#d9a22a" stop-opacity="0"/></linearGradient>' +
        '<linearGradient id="lt-flow-b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9c6508" stop-opacity=".95"/><stop offset=".45" stop-color="#c58a1c" stop-opacity=".6"/><stop offset="1" stop-color="#d9a22a" stop-opacity="0"/></linearGradient>' +
        '<linearGradient id="lt-flow-c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffdf2" stop-opacity="1"/><stop offset=".6" stop-color="#fffdf2" stop-opacity=".55"/><stop offset="1" stop-color="#fffdf2" stop-opacity="0"/></linearGradient>' +
        '<radialGradient id="lt-spark-a" cx=".5" cy=".5" r=".5"><stop offset="0.00" stop-color="#d8b25c" stop-opacity="0.460"/><stop offset="0.08" stop-color="#d8b25c" stop-opacity="0.446"/><stop offset="0.16" stop-color="#d8b25c" stop-opacity="0.405"/><stop offset="0.23" stop-color="#d8b25c" stop-opacity="0.345"/><stop offset="0.31" stop-color="#d8b25c" stop-opacity="0.275"/><stop offset="0.39" stop-color="#d8b25c" stop-opacity="0.205"/><stop offset="0.47" stop-color="#d8b25c" stop-opacity="0.140"/><stop offset="0.55" stop-color="#d8b25c" stop-opacity="0.087"/><stop offset="0.62" stop-color="#d8b25c" stop-opacity="0.047"/><stop offset="0.70" stop-color="#d8b25c" stop-opacity="0.019"/><stop offset="0.78" stop-color="#d8b25c" stop-opacity="0.000"/></radialGradient>' +
        '<radialGradient id="lt-spark-b" cx=".5" cy=".5" r=".5"><stop offset="0.00" stop-color="#d0a850" stop-opacity="0.620"/><stop offset="0.07" stop-color="#d0a850" stop-opacity="0.600"/><stop offset="0.15" stop-color="#d0a850" stop-opacity="0.542"/><stop offset="0.22" stop-color="#d0a850" stop-opacity="0.458"/><stop offset="0.30" stop-color="#d0a850" stop-opacity="0.361"/><stop offset="0.37" stop-color="#d0a850" stop-opacity="0.264"/><stop offset="0.44" stop-color="#d0a850" stop-opacity="0.178"/><stop offset="0.52" stop-color="#d0a850" stop-opacity="0.108"/><stop offset="0.59" stop-color="#d0a850" stop-opacity="0.057"/><stop offset="0.67" stop-color="#d0a850" stop-opacity="0.022"/><stop offset="0.74" stop-color="#d0a850" stop-opacity="0.000"/></radialGradient>' +
        '<radialGradient id="lt-spark-c" cx=".5" cy=".5" r=".5"><stop offset="0.00" stop-color="#fffbe8" stop-opacity="1.000"/><stop offset="0.07" stop-color="#fffbe8" stop-opacity="0.972"/><stop offset="0.14" stop-color="#fffbe8" stop-opacity="0.893"/><stop offset="0.22" stop-color="#fffbe8" stop-opacity="0.775"/><stop offset="0.29" stop-color="#fffbe8" stop-opacity="0.632"/><stop offset="0.36" stop-color="#fffbe8" stop-opacity="0.484"/><stop offset="0.43" stop-color="#fffbe8" stop-opacity="0.343"/><stop offset="0.50" stop-color="#fffbe8" stop-opacity="0.222"/><stop offset="0.58" stop-color="#fffbe8" stop-opacity="0.124"/><stop offset="0.65" stop-color="#fffbe8" stop-opacity="0.051"/><stop offset="0.72" stop-color="#fffbe8" stop-opacity="0.000"/></radialGradient>' +
        '</defs></svg>';
      document.body.appendChild(d);
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mk); else mk();
  })();

  function init() {
    if (!/embed=1/.test(location.hash)) {
      var b = document.getElementById('theme-toggle');
      if (b) b.addEventListener('click', function () { apply(cur() === 'light' ? 'dark' : 'light', true); });
    }
    apply(cur(), false, true);
  }
  window.addEventListener('storage', function (e) { if (e.key === KEY && (e.newValue === 'light' || e.newValue === 'dark') && e.newValue !== cur()) apply(e.newValue, false); });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
