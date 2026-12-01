/* app.js — 全站骨架邏輯：星空背景、導覽列光點特效、互動光點(.ih)、
 * 分頁切換(nav)、外部公告/時尚品鑑抓取（含 CORS 代理 fallback）。
 *
 * 本檔案由原本的 script.js（app 物件骨架，buildSub 已搬到 sub-panel.js）
 * 與 app_patch.js（原本用「猴子補丁」方式覆蓋 app 物件方法）合併而成，
 * 內容逐字未變，只是不再需要「兩個檔案疊加才是最終邏輯」，
 * 一份檔案就是完整、最終的行為。
 *
 * 下半部分原本是 app_patch.js v15，這裡原封不動保留其 IIFE 私有作用域
 * （PRIO 清單、linkify 函式都只給下面這段用，不外洩到全域）。
 */

const app = {
initStars(){
    const cv=document.getElementById('starfield');if(!cv)return;
    const ctx=cv.getContext('2d');cv.width=innerWidth;cv.height=innerHeight;
    if(this._sid)cancelAnimationFrame(this._sid);
    this._stars=Array.from({length:290},(_,i)=>{const b=i<28,g=Math.random()<0.11;return{x:Math.random()*cv.width,y:Math.random()*cv.height,sz:b?2.4+Math.random()*2.1:0.6+Math.random()*1.6,spd:.055+Math.random()*.18,bOp:b?.68+Math.random()*.28:.40+Math.random()*.48,tf:.007+Math.random()*.022,tp:Math.random()*Math.PI*2,ta:b?.20+Math.random()*.28:.10+Math.random()*.20,b,r:g?252:b?245:232,gr:g?214:b?240:228,bl:g?140:b?255:215};});
    let f=0;const run=()=>{ctx.clearRect(0,0,cv.width,cv.height);if(document.documentElement.getAttribute('data-theme')==='light'){this._sid=requestAnimationFrame(run);return;}f++;this._stars.forEach(s=>{s.y-=s.spd;if(s.y<-5){s.y=cv.height+5;s.x=Math.random()*cv.width;}const op=Math.max(.12,Math.min(1,s.bOp+Math.sin(f*s.tf+s.tp)*s.ta));if(s.b){const g1=ctx.createRadialGradient(s.x,s.y,0,s.x,s.y,s.sz*5.5);g1.addColorStop(0,`rgba(${s.r},${s.gr},${s.bl},${(op*.60).toFixed(3)})`);g1.addColorStop(.35,`rgba(${s.r},${s.gr},${s.bl},${(op*.18).toFixed(3)})`);g1.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=g1;ctx.beginPath();ctx.arc(s.x,s.y,s.sz*5.5,0,Math.PI*2);ctx.fill();}ctx.fillStyle=`rgba(${s.r},${s.gr},${s.bl},${op.toFixed(3)})`;ctx.beginPath();ctx.arc(s.x,s.y,s.sz,0,Math.PI*2);ctx.fill();});this._sid=requestAnimationFrame(run);};run();
  },

  initNavFF(){document.querySelectorAll('.nav-item').forEach(item=>{item._nH=false;item.addEventListener('mouseenter',()=>{item._nH=true;this._schedNavFF(item);});item.addEventListener('mouseleave',()=>{item._nH=false;clearTimeout(item._nT);});});},
  _schedNavFF(item){if(!item._nH||document.documentElement.getAttribute('data-theme')==='light')return;item._nT=setTimeout(()=>{this._navFF.push(this._mkNavFF(item));this._schedNavFF(item);},170+Math.random()*310);},
  _mkNavFF(item){const el=document.createElement('span'),sz=3+Math.random()*5.5;const lx=item.offsetWidth*(.65+Math.random()*.30),ly=item.offsetHeight*(.46+Math.random()*.44);el.style.cssText=`position:absolute;width:${sz}px;height:${sz}px;left:${lx}px;top:${ly}px;border-radius:50%;pointer-events:none;opacity:0;background:radial-gradient(circle at 38% 35%,#fff 0%,#fcf6ba 42%,#c5a059 100%);box-shadow:0 0 ${sz*1.2}px ${sz*.4}px #c5a059,0 0 ${sz*2.5}px ${sz*.8}px rgba(197,160,89,.4);z-index:10;will-change:transform,opacity;`;item.appendChild(el);return{el,age:0,maxAge:210+Math.random()*150,dAmp:(Math.random()-.5)*60,dFreq:.011+Math.random()*.020,dPhase:Math.random()*Math.PI*2,rise:.18+Math.random()*.26,riseA:.0004+Math.random()*.0009};},
  _startFFLoop(){const anim=arr=>arr.filter(f=>{f.age++;const p=f.age/f.maxAge;if(p>=1){f.el.remove();return false;}const op=p<.10?p/.10:p>.72?(1-p)/.28:1,sc=p<.12?p/.12:p>.76?(1-p)/.24:1;const dx=Math.sin(f.dFreq*f.age+f.dPhase)*f.dAmp*Math.min(p*5,1),dy=-(f.rise*f.age+f.riseA*f.age*f.age);f.el.style.opacity=Math.max(0,Math.min(1,op)).toFixed(4);f.el.style.transform=`translate(${dx.toFixed(2)}px,${dy.toFixed(2)}px) scale(${sc.toFixed(4)})`;return true;});const run=()=>{requestAnimationFrame(run);this._navFF=anim(this._navFF);this._ihFF=anim(this._ihFF);};run();},
  _initIH(){setTimeout(()=>{document.querySelectorAll('.ih').forEach(el=>this._bindIH(el));new MutationObserver(()=>document.querySelectorAll('.ih:not([data-ih])').forEach(el=>{el.setAttribute('data-ih','1');this._bindIH(el);})).observe(document.body,{subtree:true,childList:true});},400);},
  _bindIH(el){if(el._ihB)return;el._ihB=true;el._ihH=false;el.addEventListener('mouseenter',()=>{el._ihH=true;this._schedIH(el);});el.addEventListener('mouseleave',()=>{el._ihH=false;clearTimeout(el._iT);});},
  _schedIH(el){if(!el._ihH||document.documentElement.getAttribute('data-theme')==='light')return;el._iT=setTimeout(()=>{this._spawnIHFF(el);this._schedIH(el);},220+Math.random()*380);},
  _spawnIHFF(el){const sz=2.5+Math.random()*4.5,rect=el.getBoundingClientRect();const f=document.createElement('span');f.style.cssText=`position:fixed;width:${sz}px;height:${sz}px;pointer-events:none;border-radius:50%;z-index:99998;opacity:0;will-change:transform,opacity;background:radial-gradient(circle at 38% 35%,#fff 0%,#fcf6ba 42%,#c5a059 100%);box-shadow:0 0 ${sz*1.5}px ${sz*.5}px rgba(197,160,89,.65);left:${(rect.left+rect.width*(.60+Math.random()*.35)-sz/2).toFixed(1)}px;top:${(rect.top+rect.height*(.44+Math.random()*.46)-sz/2).toFixed(1)}px;`;document.body.appendChild(f);this._ihFF.push({el:f,age:0,maxAge:190+Math.random()*140,dAmp:(Math.random()-.5)*52,dFreq:.012+Math.random()*.022,dPhase:Math.random()*Math.PI*2,rise:.15+Math.random()*.22,riseA:.0005+Math.random()*.0008});}
};

/**
 * app_patch.js  v15
 *
 * 修正：
 *  1. F5 閃爍：body 於 HTML 加上 visibility:hidden，JS init 後移除
 *              (改由 HTML <body style="visibility:hidden"> 在第一繪製前生效)
 *  2. 時尚圖片：_parseFashionClean 同時收集圖片 URL（data-src / src）
 *              _renderFashionPosts 交錯渲染文字段落與圖片
 */
(function () {

  /* 優先顯示的作者清單（fetchFashion 和 _renderFashionPosts 共用） */
  var PRIO = ['chcooboo', 'rhythm'];

  /* ══ _fetch ══════════════════════════════════════════════════════ */
  app._fetch = async function (url, ms) {
    ms = ms || 12000;
    var proxies = [
      function (u) { return 'https://corsproxy.io/?' + encodeURIComponent(u); },
      function (u) { return 'https://api.codetabs.com/v1/proxy?quest=' + encodeURIComponent(u); },
      function (u) { return 'https://api.allorigins.win/get?url=' + encodeURIComponent(u); },
    ];
    for (var i = 0; i < proxies.length; i++) {
      try {
        var ctrl = new AbortController();
        var tid  = setTimeout(function () { ctrl.abort(); }, ms);
        var r    = await fetch(proxies[i](url), { signal: ctrl.signal });
        clearTimeout(tid);
        if (!r.ok) { console.warn('[XIV] proxy', i, 'status', r.status); continue; }
        var tx = await r.text();
        try { var j = JSON.parse(tx); if (j.contents && j.contents.length > 200) return j.contents; } catch (_) {}
        if (tx.length > 200) return tx;
      } catch (e) { clearTimeout(tid); console.warn('[XIV] proxy', i, 'error:', e.message); continue; }
    }
    console.error('[XIV] all proxies failed for', url);
    return null;
  };

  /* ══ init ══════════════════════════════════════════════════════════ */
  app.init = function () {
    if (this._initDone) return;
    this._initDone = true;
    this._navFF = []; this._ihFF = [];
    this.initStars();
    this.initNavFF();
    this._startFFLoop();
    this._initIH();

    /* 切換到上次所在分頁 */
    var lastNav = 'home';
    try { lastNav = sessionStorage.getItem('xiv_nav') || 'home'; } catch (_) {}
    // 第2點：市場頁「製作求解」改用iframe做真正獨立的彈窗，iframe載入的是全新、獨立的頁面
    // 實例，跟外層那份市場頁完全不共用任何程式狀態。這裡讀網址hash裡的page=craft，讓iframe
    // 一開就直接進生產頁，不用等使用者自己點導覽列；recipe=則是要預選的配方id。
    var hashPageMatch = /page=([^&]+)/.exec(window.location.hash);
    if (hashPageMatch) lastNav = hashPageMatch[1];
    var hashRecipeMatch = /recipe=([^&]+)/.exec(window.location.hash);
    if (hashRecipeMatch && lastNav === 'craft') {
      this._craftPendingRecipeId = hashRecipeMatch[1]; // craft-panel.js的_craftReady()結尾會讀這個並自動選好
    }
    // 第2點：embed=1代表這份頁面是被嵌在iframe裡當彈窗用的，只要顯示工具本身，
    // 導覽選單那些外框裝飾不需要（外層已經有自己的導覽了，重複顯示只會佔空間又混亂）。
    if (/embed=1/.test(window.location.hash)) document.body.classList.add('embed-mode');
    this.nav(lastNav);
    // embed 彈窗：初始導覽完成，內容區可以顯示了（在這之前用 CSS 藏著，避免閃出主選單或首頁）
    if (document.documentElement.getAttribute('data-nav-mode') === 'embed') document.documentElement.classList.add('embed-ready');

    var _rsT;
    window.addEventListener('resize', function () {
      clearTimeout(_rsT);
      _rsT = setTimeout(function () { app.initStars(); }, 200);
    });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        cancelAnimationFrame(app._sid);
      } else {
        app.initStars();
      }
    });
    document.querySelectorAll('.nav-item[data-nav]').forEach(function (el) {
      el.setAttribute('tabindex', '0');
      el.setAttribute('role', 'button');
      el.setAttribute('aria-label', el.querySelector('.cn') ? el.querySelector('.cn').textContent : el.dataset.nav);
      /* Prevent browser scroll-into-view on the overflow-y:auto .royal-nav in left mode.
         mousedown fires before focus is assigned; preventDefault() stops focus being
         given on mouse click, eliminating the sidebar jump. Keyboard nav (keydown) is
         unaffected — it never triggers this path. */
      el.addEventListener('mousedown', function (e) { e.preventDefault(); });
      el.addEventListener('click', function () { app.nav(el.dataset.nav); });
      el.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); app.nav(el.dataset.nav); }
      });
    });

    /* 「遠航探索」子選單（潛水艇／飛空艇）展開收合：
       這個項目本身沒有 data-nav，不會被上面那個迴圈綁到，需要另外處理。
       點擊子項目（.nav-subitem）時事件會冒泡到這裡，用 closest 判斷跳過，
       避免選了子項目後子選單又被這裡的 toggle 邏輯關掉/開起來造成閃爍。 */
    var expGroup = document.getElementById('nav-group-exploration');
    if (expGroup) {
      /* ── 下拉面板裝飾（v2「星門」）：光絲、波紋層、分隔寶石；
         一律放在子項目「之後」，不影響 nth-child 的依序浮現動畫（皆為 position:absolute）。
         樣式只在頂部模式顯示，見 page-content.css 末段。 ── */
      var subMenuEl = expGroup.querySelector('.nav-submenu');
      if (subMenuEl && !subMenuEl.querySelector('.nav-sub-fx')) {
        var mk = function (cls, html) { var d = document.createElement('div'); d.className = cls; d.setAttribute('aria-hidden', 'true'); if (html) d.innerHTML = html; return d; };
        subMenuEl.appendChild(mk('nav-sub-fx', '<i></i><i></i>'));
        subMenuEl.appendChild(mk('nav-sub-sep'));
        subMenuEl.appendChild(mk('nav-sub-thread'));
      }
      var reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
      var sparkTimer = null;
      var topModeNow = function () { return document.documentElement.getAttribute('data-nav-mode') === 'top'; };
      /* 面板內金色粒子：沿用全站 _navFF 動畫迴圈（_startFFLoop 會自動推進並回收） */
      var spawnSpark = function (nearEl) {
        if (!subMenuEl || reduceMotion || !topModeNow() || document.hidden) return;
        if (app._navFF.length > 60) return; // 上限，避免長時間展開累積過多
        var w = subMenuEl.offsetWidth, h = subMenuEl.offsetHeight, cx, cy, r = Math.random();
        if (nearEl) {
          /* 懸停選項：從該列的左右外緣迸出（不蓋住文字） */
          var rc = nearEl.getBoundingClientRect(), mc = subMenuEl.getBoundingClientRect();
          cx = (r < .5 ? rc.left - mc.left + 2 : rc.right - mc.left - 2) + (Math.random() - .5) * 10;
          cy = rc.top - mc.top + rc.height * (.25 + Math.random() * .6);
        } else if (r < .38) { cx = -4 + Math.random() * 8;     cy = h * (.25 + Math.random() * .7); }   /* 左緣 */
        else if (r < .76)   { cx = w - 4 + Math.random() * 8;  cy = h * (.25 + Math.random() * .7); }   /* 右緣 */
        else                { cx = w * (.05 + Math.random() * .9); cy = h - 2 + Math.random() * 6; }     /* 下緣 */
        var el = document.createElement('span'), sz = 1.8 + Math.random() * 3;
        el.className = 'nav-sub-spark';
        el.style.cssText = 'position:absolute;width:' + sz + 'px;height:' + sz + 'px;left:' + cx.toFixed(1) + 'px;top:' + cy.toFixed(1) + 'px;border-radius:50%;pointer-events:none;opacity:0;filter:opacity(.8);' +
          'background:radial-gradient(circle at 38% 35%,#fff 0%,#fcf6ba 42%,#c5a059 100%);' +
          'box-shadow:0 0 ' + (sz * 1.6).toFixed(1) + 'px ' + (sz * .5).toFixed(1) + 'px rgba(197,160,89,.7);will-change:transform,opacity;';
        subMenuEl.appendChild(el);
        app._navFF.push({ el: el, age: 0, maxAge: 100 + Math.random() * 90, dAmp: (Math.random() - .5) * 26,
          dFreq: .014 + Math.random() * .02, dPhase: Math.random() * Math.PI * 2,
          rise: .16 + Math.random() * .2, riseA: .0003 + Math.random() * .0005 });
      };
      var startSparks = function () {
        if (sparkTimer || reduceMotion) return;
        var coarse = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
        var tick = function () { spawnSpark(); sparkTimer = setTimeout(tick, (coarse ? 300 : 170) + Math.random() * 200); };
        for (var k = 0; k < 5; k++) spawnSpark();   // 展開瞬間先灑一小把
        sparkTimer = setTimeout(tick, 150);
      };
      var stopSparks = function () { clearTimeout(sparkTimer); sparkTimer = null; };
      /* 懸停選項時，在該選項周圍迸出一小撮粒子 */
      expGroup.querySelectorAll('.nav-subitem').forEach(function (it) {
        it.addEventListener('mouseenter', function () { for (var k = 0; k < 7; k++) setTimeout(function () { spawnSpark(it); }, k * 45); });
      });

      /* ── 邊緣流光（canvas）──
         一段柔和的彗尾沿面板邊框「等速」繞行：尾端完全透明 → 以平滑曲線漸亮 → 光頭，
         顏色由深金漸變到香檳金；光頭前方有極短的柔和收尾。沒有分段、沒有硬邊，且不會整圈消失。
         光頭每次展開都從上緣中央（飾桿扣飾正下方）出發，順時針流動。 */
      var comet = { cv: null, ctx: null, raf: 0, t0: 0, W: 0, H: 0, P: 0, dpr: 1 };
      var CM = 6, CR = 5.5, C_LEN = 165, C_SPEED = 85, C_PEAK = .8;      // 邊距、轉角半徑、彗尾長度(px)、速度(px/s)、最高不透明度
      var cometPoint = function (s) {                                    // 路徑座標（以邊框中線，自上緣中央起順時針），回傳 [x,y]
        var W = comet.W, H = comet.H, r = CR, x0 = CM + .5, y0 = CM + .5, x1 = CM + W - .5, y1 = CM + H - .5, cx = CM + W / 2;
        var a = (W - 1) / 2 - r, hh = H - 1 - 2 * r, wb = W - 1 - 2 * r, q = Math.PI * r / 2;
        s = ((s % comet.P) + comet.P) % comet.P;
        if (s < a)  return [cx + s, y0];                s -= a;
        if (s < q)  { var t = s / r - Math.PI / 2;      return [x1 - r + r * Math.cos(t), y0 + r + r * Math.sin(t)]; } s -= q;
        if (s < hh) return [x1, y0 + r + s];            s -= hh;
        if (s < q)  { t = s / r;                        return [x1 - r + r * Math.cos(t), y1 - r + r * Math.sin(t)]; } s -= q;
        if (s < wb) return [x1 - r - s, y1];            s -= wb;
        if (s < q)  { t = s / r + Math.PI / 2;          return [x0 + r + r * Math.cos(t), y1 - r + r * Math.sin(t)]; } s -= q;
        if (s < hh) return [x0, y1 - r - s];            s -= hh;
        if (s < q)  { t = s / r + Math.PI;              return [x0 + r + r * Math.cos(t), y0 + r + r * Math.sin(t)]; } s -= q;
        return [x0 + r + s, y0];
      };
      var cometFrame = function (now) {
        var ctx = comet.ctx; if (!ctx) return;
        ctx.clearRect(0, 0, comet.W + CM * 2, comet.H + CM * 2);
        var head = ((now - comet.t0) / 1000) * C_SPEED, N = 72, step = C_LEN / N, k, u, al, s0, s1, p0, p1, cr, cg, cb;
        var segs = [];
        for (k = 0; k < N; k++) {                                         // 彗尾：u 0→1（尾→頭），亮度 u^2.4 平滑上升
          u = (k + .5) / N; s0 = head - C_LEN + k * step; s1 = s0 + step;
          segs.push([s0, s1, Math.pow(u, 2.4), u]);
        }
        for (k = 0; k < 6; k++) {                                         // 光頭前方 ~12px 的柔和收尾
          u = 1 - (k + .5) / 6; s0 = head + k * 2; s1 = s0 + 2;
          segs.push([s0, s1, Math.pow(u, 1.6) * .9, 1]);
        }
        ctx.lineCap = 'butt';
        for (var pass = 0; pass < 2; pass++) {                            // 先畫寬而淡的光暈，再畫細亮的核心
          ctx.lineWidth = pass ? 1.5 : 4.4;
          for (k = 0; k < segs.length; k++) {
            u = segs[k][3]; al = segs[k][2] * C_PEAK * (pass ? 1 : .22);
            if (document.documentElement.getAttribute('data-theme') === 'light') {   // 淺色版：深金→香檳蜂蜜（深色版的淡香檳在奶白底上看不見）
              cr = Math.round(186 + (216 - 186) * u); cg = Math.round(146 + (178 - 146) * u); cb = Math.round(70 + (92 - 70) * u); al *= .9;
            } else { cr = Math.round(176 + (255 - 176) * u); cg = Math.round(140 + (238 - 140) * u); cb = Math.round(72 + (196 - 72) * u); }
            p0 = cometPoint(segs[k][0]); p1 = cometPoint(segs[k][1]);
            ctx.strokeStyle = 'rgba(' + cr + ',' + cg + ',' + cb + ',' + al.toFixed(3) + ')';
            ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.lineTo(p1[0], p1[1]); ctx.stroke();
          }
        }
        comet.raf = requestAnimationFrame(cometFrame);
      };
      var startComet = function () {
        if (!subMenuEl || reduceMotion || !topModeNow()) return;
        stopComet();
        var W = subMenuEl.offsetWidth, H = subMenuEl.offsetHeight; if (!W || !H) return;
        if (!comet.cv) {
          comet.cv = document.createElement('canvas'); comet.cv.className = 'nav-sub-comet'; comet.cv.setAttribute('aria-hidden', 'true');
          subMenuEl.appendChild(comet.cv); comet.ctx = comet.cv.getContext('2d');
        }
        comet.W = W; comet.H = H; comet.dpr = Math.min(window.devicePixelRatio || 1, 2);
        comet.P = 2 * (W - 1 - 2 * CR) + 2 * (H - 1 - 2 * CR) + 2 * Math.PI * CR;
        comet.cv.width = (W + CM * 2) * comet.dpr; comet.cv.height = (H + CM * 2) * comet.dpr;
        comet.cv.style.width = (W + CM * 2) + 'px'; comet.cv.style.height = (H + CM * 2) + 'px';
        comet.ctx.setTransform(comet.dpr, 0, 0, comet.dpr, 0, 0);
        comet.t0 = performance.now();
        comet.raf = requestAnimationFrame(cometFrame);
      };
      var stopComet = function () {
        if (comet.raf) cancelAnimationFrame(comet.raf); comet.raf = 0;
        if (comet.ctx) comet.ctx.clearRect(0, 0, comet.cv.width, comet.cv.height);
      };

      var toggleExpGroup = function (force) {
        var open = typeof force === 'boolean' ? force : !expGroup.classList.contains('nav-open');
        var wasOpen = expGroup.classList.contains('nav-open');
        expGroup.classList.toggle('nav-open', open);
        expGroup.setAttribute('aria-expanded', open ? 'true' : 'false');
        if (open) clampSubmenu();
        if (open && !wasOpen && topModeNow()) { startSparks(); startComet(); }
        if (!open) { stopSparks(); stopComet(); }
      };
      /* 頂部模式的下拉框以「遠航探索」為中心對齊；若會超出螢幕左右邊緣，
         就算出需要平移的像素寫進 --sub-shift（箭頭缺口會反向補償，仍然指著「遠航探索」） */
      var clampSubmenu = function () {
        var sm = expGroup.querySelector('.nav-submenu');
        if (!sm || document.documentElement.getAttribute('data-nav-mode') !== 'top') {
          expGroup.style.removeProperty('--sub-shift'); return;
        }
        var g = expGroup.getBoundingClientRect(), w = sm.offsetWidth, margin = 8;
        var left = g.left + g.width / 2 - w / 2, shift = 0;
        if (left < margin) shift = margin - left;
        else if (left + w > window.innerWidth - margin) shift = window.innerWidth - margin - (left + w);
        expGroup.style.setProperty('--sub-shift', Math.round(shift) + 'px');
      };
      window.addEventListener('resize', function () { if (expGroup.classList.contains('nav-open')) clampSubmenu(); }, { passive: true });
      expGroup.addEventListener('mousedown', function (e) { e.preventDefault(); });

      var isTop = function () { return document.documentElement.getAttribute('data-nav-mode') === 'top'; };
      /* 桌面寬度的頂部模式 + 有滑鼠才啟用 hover 展開／移開收合（手機的漢堡選單是點擊操作，不適用） */
      var canHover = !!(window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches);
      var hoverMode = function () { return canHover && isTop() && window.innerWidth > 900; };
      var hoverTimer;

      expGroup.addEventListener('click', function (e) {
        if (e.target.closest('.nav-subitem')) return; // 子項目自己的 data-nav 迴圈已經處理導覽
        // hover 展開後再點一下，不能反而把它關掉（會很怪），所以 hover 模式下點擊＝確保展開
        if (hoverMode()) toggleExpGroup(true); else toggleExpGroup();
      });
      expGroup.addEventListener('mouseenter', function () {
        if (!hoverMode()) return;
        clearTimeout(hoverTimer);
        toggleExpGroup(true);
      });
      expGroup.addEventListener('mouseleave', function () {
        if (!hoverMode()) return;
        clearTimeout(hoverTimer);
        hoverTimer = setTimeout(function () { toggleExpGroup(false); }, 220); // 稍微延遲，避免滑鼠斜著移動時誤關
      });
      expGroup.addEventListener('keydown', function (e) {
        if (e.target !== expGroup) return; // 子項目的 Enter/Space 已由上面迴圈處理
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleExpGroup(); }
      });
      // 頂部模式：點選單以外的地方、或按 Esc，都收合下拉
      document.addEventListener('click', function (e) {
        if (!isTop() || !expGroup.classList.contains('nav-open')) return;
        if (!expGroup.contains(e.target)) toggleExpGroup(false);
      });
      document.addEventListener('keydown', function (e) {
        if (e.key !== 'Escape' || !isTop() || !expGroup.classList.contains('nav-open')) return;
        toggleExpGroup(false);
        expGroup.focus();
      });
      expGroup._setOpen = toggleExpGroup;
    }

  };

  /* ══ nav ════════════════════════════════════════════════════════════ */
  app.nav = function (id) {
    // embed 彈窗實例跟外層同源、共用 sessionStorage，不能寫，否則外層重新整理會被帶到生產頁
    if (!document.body.classList.contains('embed-mode')) {
      try { sessionStorage.setItem('xiv_nav', id); } catch (_) {}
    }

    document.querySelectorAll('.scene.active').forEach(function (s) {
      s.classList.remove('active');
    });
    document.querySelectorAll('.nav-item[data-nav]').forEach(function (n) {
      n.classList.toggle('active', n.dataset.nav === id);
    });
    var expGroup = document.getElementById('nav-group-exploration');
    if (expGroup) {
      var inExploration = (id === 'submarine' || id === 'airship');
      expGroup.classList.toggle('active', inExploration);
      /* 左側模式：子選單是「推開」下方項目的，保持展開比較方便；
         頂部模式：子選單是「浮在內容上方」的下拉，選完就一定要收合，否則會一直擋住頁面。 */
      if (expGroup._setOpen) {
        var isTopMode = document.documentElement.getAttribute('data-nav-mode') === 'top';
        expGroup._setOpen(isTopMode ? false : inExploration);
      }
    }
    /* 手機漢堡列上顯示「目前所在頁面」 */
    var burgerLbl = document.getElementById('nav-burger-label');
    var activeItem = document.querySelector('.nav-item[data-nav="' + id + '"]');
    var activeCn = activeItem && activeItem.querySelector('.cn');
    var activeEn = activeItem && activeItem.querySelector('.en');
    if (burgerLbl && activeCn) {
      /* 中文名稱＋右側英文小字（兩個 span 分開，窄螢幕時英文先被截斷、中文不動） */
      burgerLbl.textContent = '';
      var bCn = document.createElement('span'); bCn.className = 'nb-cn'; bCn.textContent = activeCn.textContent;
      burgerLbl.appendChild(bCn);
      if (activeEn) { var bEn = document.createElement('span'); bEn.className = 'nb-en'; bEn.textContent = activeEn.textContent; burgerLbl.appendChild(bEn); }
    }
    /* 漢堡列的徽章／光環要用「目前頁面」的專屬色（--acc 定義在各選單項目上，見 nav-royal.css） */
    var burgerBtn = document.getElementById('nav-burger');
    if (burgerBtn && activeItem) {
      var accVal = getComputedStyle(activeItem).getPropertyValue('--acc').trim();
      if (accVal) burgerBtn.style.setProperty('--acc', accVal);
    }
    var t = document.getElementById(id);
    if (!t) return;
    t.classList.add('active');                   // synchronous — no rAF gap
    var vp = document.getElementById('viewport');
    if (vp && vp.scrollTop) vp.scrollTop = 0;
    if (t.scrollTop) t.scrollTop = 0;           // reset scene scroll in left mode

    if (id === 'news') {
      var nCtn = document.getElementById('news-list');
      if (!this._nDone || (nCtn && nCtn.querySelector('.news-error'))) {
        this._nDone = true; this.fetchNews();
      }
    }
    if (id === 'fashion') {
      var fCtn = document.getElementById('fashion-content');
      var fHasErr = fCtn && fCtn.querySelector('.news-error');
      if (!this._fDone || fHasErr) {
        if (fHasErr) fCtn.innerHTML = '<div class="news-loading"><span class="news-loading-icon">✿</span><span>重新讀取中⋯</span></div>';
        this._fDone = true;
        this.fetchFashion();
      }
    }
    if (id === 'submarine' && !this._sDone) { this._sDone = true; this.buildSub(); }
    if (id === 'airship' && !this._aDone) { this._aDone = true; this.buildAir(); }
    if (id === 'craft' && !this._cDone) { this._cDone = true; this.buildCraft(); }
    if (id === 'market' && !this._mkDone) { this._mkDone = true; this.buildMarket(); }
  };

  app._retryFashion = function () { this._fDone = false; this.nav('fashion'); };

  /* ══ _loadJSON ═══════════════════════════════════════════════════════
   * 讀取 GitHub Action 產生的同源靜態檔（data/news.json、data/fashion.json）。
   * 失敗（檔案不存在 / 格式錯誤 / 本機 file:// 開啟）時回傳 null，由呼叫端 fallback。
   * cache:'no-cache' 讓瀏覽器每次向伺服器驗證，避免 Action 更新後仍看到舊資料。
   * ════════════════════════════════════════════════════════════════ */
  app._loadJSON = async function (path) {
    try {
      var r = await fetch(path + '?_=' + Math.floor(Date.now() / 600000), { cache: 'no-cache' });
      if (!r.ok) { console.warn('[XIV] ' + path + ' status', r.status); return null; }
      return await r.json();
    } catch (e) {
      console.warn('[XIV] ' + path + ' load failed:', e.message);
      return null;
    }
  };

  /* 以 items 陣列（{title,date,href,pinned}）渲染公告列表；JSON 與 HTML 解析兩條路共用 */
  app._renderNewsItems = function (ctn, items) {
    ctn.innerHTML = '';
    items.forEach(function (it) {
      if (!it || !it.title) return;
      var a = document.createElement('a');
      a.className = 'news-item'; a.href = it.href || '#'; a.target = '_blank'; a.rel = 'noopener noreferrer';
      if (it.pinned) { var p = document.createElement('span'); p.className = 'news-pin'; p.textContent = '置頂'; a.appendChild(p); }
      if (it.date)   { var d = document.createElement('span'); d.className = 'news-date'; d.textContent = it.date; a.appendChild(d); }
      var h = document.createElement('span'); h.className = 'news-headline'; h.textContent = it.title; a.appendChild(h);
      ctn.appendChild(a);
    });
    return ctn.childElementCount;
  };

  /* ══ fetchNews ══════════════════════════════════════════════════════ */
  app.fetchNews = async function () {
    var ctn     = document.getElementById('news-list');
    if (!ctn) return;
    var NEWS_URL = 'https://www.ffxiv.com.tw/web/news/news_list.aspx';
    var self     = this;
    /* ① 優先讀 Action 抓好的 data/news.json（同源、無 CORS、速度快） */
    var nj = await this._loadJSON('data/news.json');
    if (nj && Array.isArray(nj.items) && nj.items.length && this._renderNewsItems(ctn, nj.items)) return;
    /* ② 後備：即時透過 CORS 代理抓官網 */
    var html = await this._fetch(NEWS_URL);
    if (html) {
      self._renderNews(ctn, html);
    } else {
      ctn.innerHTML =
        '<div class="news-error"><span>暫時無法讀取，' +
        '<a href="' + NEWS_URL + '" target="_blank" style="color:var(--gold)">請點此前往官網</a>' +
        '</span></div>';
    }
  };

  /* ══ _renderNews ════════════════════════════════════════════════════ */
  app._renderNews = function (ctn, html) {
    var doc       = new DOMParser().parseFromString(html, 'text/html');
    var container = doc.querySelector('.list.news_list');
    if (!container) { ctn.innerHTML = '<div class="news-error"><span>暫時無法解析公告</span></div>'; return; }
    var links = Array.from(container.querySelectorAll('a[href*="news_content"]'));
    var dates = Array.from(container.querySelectorAll('.publish_date'));
    if (!links.length) { ctn.innerHTML = '<div class="news-error"><span>暫時無法解析公告</span></div>'; return; }
    ctn.innerHTML = '';
    links.forEach(function (link, i) {
      var title = link.textContent.trim();
      if (!title || title.length < 2) return;
      var rawDate = (dates[i + 1] ? dates[i + 1].textContent : '').trim();
      var dm      = rawDate.match(/^(\d{4})(\d{2})(\d{2})$/);
      var date    = dm ? dm[1] + '/' + dm[2] + '/' + dm[3] : rawDate;
      var href    = link.getAttribute('href') || '';
      if (!href.startsWith('http'))
        href = 'https://www.ffxiv.com.tw/' + (href.startsWith('/') ? href.slice(1) : href);
      var rowContainer = link.closest('li,tr,div');
      var isPinned     = !!(rowContainer && rowContainer.querySelector('.badge.top,span.top'));
      var a = document.createElement('a');
      a.className = 'news-item'; a.href = href; a.target = '_blank'; a.rel = 'noopener noreferrer';
      if (isPinned) { var p = document.createElement('span'); p.className = 'news-pin'; p.textContent = '置頂'; a.appendChild(p); }
      if (date)     { var d = document.createElement('span'); d.className = 'news-date'; d.textContent = date; a.appendChild(d); }
      var h = document.createElement('span'); h.className = 'news-headline'; h.textContent = title; a.appendChild(h);
      ctn.appendChild(a);
    });
    if (!ctn.childElementCount) ctn.innerHTML = '<div class="news-error"><span>暫時無法解析公告</span></div>';
  };

  /* ══ fetchFashion ════════════════════════════════════════════════════ */
  app.fetchFashion = async function () {
    var ctn  = document.getElementById('fashion-content');
    if (!ctn) return;
    var BASE = 'https://forum.gamer.com.tw/C.php?bsn=17608&snA=20177';
    var self = this;
    /* ① 優先讀 Action 抓好的 data/fashion.json（同源、無 CORS、速度快） */
    var fj = await this._loadJSON('data/fashion.json');
    if (fj && Array.isArray(fj.posts) && fj.posts.length) {
      self._renderFashionPosts(ctn, fj.posts);
      return;
    }
    /* ② 後備：即時透過 CORS 代理抓巴哈 */
    /* 抓第 1 頁只取頁碼資訊 */
    var html1    = await this._fetch(BASE);
    var lastPage = 1;
    if (html1) {
      var doc1     = new DOMParser().parseFromString(html1, 'text/html');
      var pageNums = Array.from(doc1.querySelectorAll('a[href*="page="]'))
        .map(function (a) { var m = (a.getAttribute('href') || '').match(/[?&]page=(\d+)/); return m ? parseInt(m[1]) : 0; })
        .filter(function (n) { return n > 0; });
      if (pageNums.length) lastPage = Math.max.apply(null, pageNums);
    } else {
      ctn.innerHTML = '<div class="news-error"><span>無法連線，<button class="fashion-retry-btn" onclick="app._retryFashion()">重新讀取</button>　或　<a href="' + BASE + '" target="_blank" rel="noopener noreferrer" style="color:var(--gold)">前往原文查看</a></span></div>';
      return;
    }

    /* 抓最後 2 頁（若只有 1 頁就只抓 1 頁），每頁明確請求 */
    var pages = [];
    for (var p = lastPage; p >= Math.max(1, lastPage - 1); p--) pages.push(p);

    var allPosts = [];
    for (var i = 0; i < pages.length; i++) {
      var h = await this._fetch(BASE + '&page=' + pages[i]);
      if (h) {
        var parsed = self._parseFashionClean(h, pages[i]);
        allPosts = allPosts.concat(parsed);
      }
    }

    /* 降序排列、去重 */
    allPosts.sort(function (a, b) { return b.floor - a.floor; });
    var seen = new Set();
    allPosts = allPosts.filter(function (p) { if (seen.has(p.floor)) return false; seen.add(p.floor); return true; });

    /* PRIO 作者優先，取最新 3 筆 */
    var prioPosts = allPosts.filter(function (p) { return PRIO.some(function (n) { return p.author.toLowerCase().includes(n); }); });
    var othPosts  = allPosts.filter(function (p) { return !PRIO.some(function (n) { return p.author.toLowerCase().includes(n); }); });
    var final     = (prioPosts.length > 0 ? prioPosts : othPosts).slice(0, 3);

    if (!final.length) {
      ctn.innerHTML = '<div class="news-error"><span>未找到本週答案，<button class="fashion-retry-btn" onclick="app._retryFashion()">重新讀取</button>　或　<a href="' + BASE + '" target="_blank" rel="noopener noreferrer" style="color:var(--gold)">前往原文查看</a></span></div>';
      return;
    }
    self._renderFashionPosts(ctn, final);
  };

  /* ══ _parseFashionClean ══════════════════════════════════════════════
   * 同時收集文字段落與圖片，回傳 segments 陣列：
   *   { type: 'text', value: '...' }
   *   { type: 'img',  src: 'https://...' }
   * ════════════════════════════════════════════════════════════════ */
  app._parseFashionClean = function (html, pageHint) {
    var KW  = ['時尚品鑑簡單80分攻略', '金蝶時尚主題'];
    var doc = new DOMParser().parseFromString(html, 'text/html');
    var posts = [];

    doc.querySelectorAll('a.username').forEach(function (userLink) {
      var author = userLink.textContent.trim();
      var href   = userLink.getAttribute('href') || '';
      var uidM   = href.match(/home\.gamer\.com\.tw\/([^/?#"']+)/);
      var uid    = uidM ? uidM[1] : '';

      var container = userLink.closest('section');
      if (!container) return;

      var floorEl = container.querySelector('a[data-floor]');
      var floor   = floorEl ? (parseInt(floorEl.getAttribute('data-floor')) || 0) : 0;

      var contentEl = container.querySelector('.c-article__content');
      if (!contentEl) return;

      /* 檢查是否含關鍵字（用純文字判斷） */
      var rawText = contentEl.textContent || '';
      if (!rawText.trim() || rawText.length < 20) return;
      if (!KW.some(function (kw) { return rawText.includes(kw); })) return;

      /* 建立 segments：遍歷子節點，交錯收集文字與圖片 */
      var segments = [];
      var textBuf  = '';

      function flushText() {
        var t = textBuf.replace(/\n{3,}/g, '\n\n').trim();
        if (t) segments.push({ type: 'text', value: t });
        textBuf = '';
      }

      function walk(node) {
        if (node.nodeType === 3) {        /* 文字節點 */
          textBuf += node.nodeValue;
          return;
        }
        if (node.nodeType !== 1) return;  /* 略過非元素 */
        var tag = node.tagName.toUpperCase();

        if (tag === 'BR') { textBuf += '\n'; return; }
        if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'IFRAME') return;

        if (tag === 'IMG') {
          flushText();
          /* 優先 data-src（lazy load），否則 src */
          var src = node.getAttribute('data-src') || node.getAttribute('src') || '';
          /* 過濾掉表情符號小圖（bahamut editor/emotion） */
          if (src && !src.includes('/editor/emotion/') && !src.includes('bahamut.com.tw/forum/icons')) {
            segments.push({ type: 'img', src: src });
          }
          return;
        }

        /* 區塊元素前後補換行 */
        var isBlock = /^(DIV|P|H[1-6]|SECTION|ARTICLE|HEADER|FOOTER|LI|TR|TD|TH)$/.test(tag);
        if (isBlock) textBuf += '\n';
        node.childNodes.forEach(walk);
        if (isBlock) textBuf += '\n';
      }

      contentEl.cloneNode(true).childNodes.forEach(walk);
      flushText();

      posts.push({ author: author || '玩家分享', uid: uid, floor: floor, segments: segments });
    });

    return posts;
  };

  /* ══ _renderFashionPosts ════════════════════════════════════════════
   * 交錯渲染文字段落與圖片；文字中偵測到的 URL 自動轉為超連結
   * ════════════════════════════════════════════════════════════════ */

  /* 將文字中的 URL 轉為 <a> 節點，其餘保持純文字節點 */
  function linkify(container, text) {
    var urlRE  = /https?:\/\/[^\s\n<>"()[\]]+/g;
    var last   = 0;
    var match;
    while ((match = urlRE.exec(text)) !== null) {
      if (match.index > last)
        container.appendChild(document.createTextNode(text.slice(last, match.index)));
      var a    = document.createElement('a');
      var cleanUrl = match[0].replace(/[。，、！？.,;:!?\)\]]+$/, '');
      a.href   = cleanUrl;
      /* 縮短顯示文字：超過 60 字元時截斷加省略 */
      a.textContent = cleanUrl.length > 60 ? cleanUrl.slice(0, 60) + '…' : cleanUrl;
      a.title  = cleanUrl;
      a.target = '_blank';
      a.rel    = 'noopener noreferrer';
      a.className = 'fashion-link';
      container.appendChild(a);
      /* 只推進到 cleanUrl 結尾（不含被裁掉的結尾標點），
         讓那些標點在下一輪被當成一般文字輸出 */
      last = match.index + cleanUrl.length;
    }
    if (last < text.length)
      container.appendChild(document.createTextNode(text.slice(last)));
  }

  app._renderFashionPosts = function (ctn, posts) {
    ctn.innerHTML = '';
    posts.forEach(function (p) {
      var isPrio = PRIO.some(function (n) { return p.author.toLowerCase().includes(n); });
      var div  = document.createElement('div'); div.className = 'fashion-post';
      var hdr  = document.createElement('div'); hdr.className = 'fashion-post-hdr';
      var auth = document.createElement('span');
      auth.className   = 'fashion-author' + (isPrio ? ' priority' : '');
      auth.textContent = p.author;
      var uid  = document.createElement('span'); uid.className = 'fashion-uid';
      uid.textContent  = p.uid ? '（' + p.uid + '）' : '';
      hdr.appendChild(auth); hdr.appendChild(uid);
      div.appendChild(hdr);

      /* 依 segments 依序渲染 */
      (p.segments || []).forEach(function (seg) {
        if (seg.type === 'text') {
          var body = document.createElement('div');
          body.className = 'fashion-body';
          linkify(body, seg.value);   /* URL 自動轉超連結 */
          div.appendChild(body);
        } else if (seg.type === 'img') {
          var img = document.createElement('img');
          img.className   = 'fashion-img';
          img.src         = seg.src;
          img.alt         = '';
          img.loading     = 'lazy';
          img.onerror     = function () { this.style.display = 'none'; };
          div.appendChild(img);
        }
      });

      ctn.appendChild(div);
    });
  };

  /* ══ 啟動入口 ══════════════════════════════════════════════════════
   * script.js 已移除 window.onload，統一在此觸發 init()
   * ════════════════════════════════════════════════════════════════ */
  window.addEventListener('load', function () { app.init(); });

})();
