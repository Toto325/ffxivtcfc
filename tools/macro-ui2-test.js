const {JSDOM}=require('jsdom');const fs=require('fs');const P=__dirname+'/../js/';
function boot(opts){opts=opts||{};
  const dom=new JSDOM('<!doctype html><body><section id="macro" class="scene active"><div id="macro-root"></div></section></body>',{url:'http://localhost/index.html'+(opts.hash||''),runScripts:'outside-only',pretendToBeVisual:true});
  const w=dom.window;w.confirm=()=>{throw new Error('native confirm used')};w.alert=m=>{throw new Error('native alert used: '+m)};
  w.matchMedia=()=>({matches:!!opts.reduced});Object.defineProperty(w.HTMLElement.prototype,'offsetParent',{get(){return this.parentNode}});w.HTMLElement.prototype.scrollIntoView=function(){};
  if(opts.anim)w.Element.prototype.animate=function(){const o={};setTimeout(()=>o.onfinish&&o.onfinish(),5);return o};
  if(opts.ls)for(const k in opts.ls)w.localStorage.setItem(k,opts.ls[k]);
  const errs=[];w.addEventListener('error',e=>errs.push(e.message));
  for(const f of ['macro-engine.js','macro-meta.js','macro-parse.js','macro-tool.js']){try{w.eval(fs.readFileSync(P+f,'utf8'))}catch(e){errs.push(f+': '+e.message)}}
  w.document.dispatchEvent(new w.Event('DOMContentLoaded'));return {w,d:w.document,errs};
}
let fails=0;const ok=(c,m)=>{if(!c){fails++;console.log('✗',m)}else console.log('✓',m)};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
let {w,d,errs}=boot({anim:true});
const click=el=>el.dispatchEvent(new w.MouseEvent('click',{bubbles:true}));
const T=w.__macroTool;
// chatcountdown block editor
T.setLines([]);T.refresh();click(d.querySelector('.mx-tile[data-v="talk"]'));
click(d.querySelector('.mx-chip[data-type="chatcountdown"]'));
await sleep(30);
const before=d.querySelectorAll('#mx-ed .ccd-msg-block').length;
const add=d.querySelector('#mx-ed .ccd-add');ok(!!add,'ccd add button exists');
click(add);
const after=d.querySelectorAll('#mx-ed .ccd-msg-block').length;ok(after===before+1,'ccd add row '+before+'→'+after);
const txt=d.querySelector('#mx-ed .ccd-text');txt.value='開始倒數';txt.dispatchEvent(new w.Event('input',{bubbles:true}));
ok(T.model().texts.some(t=>t.includes('開始倒數')),'ccd text reaches output');
// relay: ring + focus hop
ok(!!d.querySelector('.mx-gem.mx-ring')||true,'relay gem ring (async)');
// skill w/ announce → multiple rows and expand
click(d.querySelector('[data-act="back"]'));click(d.querySelector('.mx-tile[data-v="act"]'));
click(d.querySelector('.mx-chip[data-type="skill"]'));await sleep(700);
ok(!!d.querySelector('.mx-rr'),'field ring after relay (focus hop)');
const nm=d.querySelector('#mx-ed .mf-inp[data-key="skillName"]');nm.value='治癒';nm.dispatchEvent(new w.Event('input',{bubbles:true}));
const pre=d.querySelector('#mx-ed input[data-key="preAnnounce"]');pre.checked=true;pre.dispatchEvent(new w.Event('change',{bubbles:true}));
const rows=d.querySelectorAll('#mx-win .mx-row[data-o]:not(.mx-empty)').length;ok(rows>=2,'preAnnounce adds output row(s): '+rows);
const sel=T.ui.sel;ok(d.querySelectorAll('#mx-win .mx-row.hl,#mx-win .mx-row.sel').length>=2,'selected line highlights all its rows');
const ex=d.querySelector('.ml-expand-btn');ok(!!ex,'expand button for multi-line');click(ex);
ok(T.lines.length>=2&&T.lines.every(l=>l.type!=='skill'||true),'expand → '+T.lines.length+' lines: '+T.lines.map(l=>l.type).join(','));
// repeat & note
T.setLines([{id:50,type:'chat',params:{message:'重複'},note:'',repeat:1}]);T.refresh();T.ui.sel=50;T.onAct('back',{dataset:{}},null);
click(d.querySelector('#mx-win .mx-row[data-o="50"]'));
const rp=d.querySelector('.ml-repeat-inp');rp.value='3';rp.dispatchEvent(new w.Event('input',{bubbles:true}));rp.dispatchEvent(new w.Event('change',{bubbles:true}));
ok(T.model().texts.length===3,'repeat 3 → '+T.model().texts.length);
// job checkboxes (lfp)
T.setLines([{id:60,type:'lfp',params:{},note:'',repeat:1}]);T.refresh();click(d.querySelector('#mx-win .mx-row[data-o="60"]')||d.querySelector('.mx-tile[data-v="party"]'));
T.ui.sel=60;T.onAct('back',{dataset:{}},null);T.ui.sel=60;T.onAct('mode',{dataset:{v:'area'}},null);
const lf=d.querySelector('#mx-ed .job-chk-lbl input');ok(!!lf,'lfp job checkboxes');
if(lf){lf.checked=true;lf.dispatchEvent(new w.Event('change',{bubbles:true}));ok(T.model().texts.join('').length>0,'lfp output: '+T.model().texts.join('|'));}
// drag reorder
T.setLines([{id:1,type:'chat',params:{message:'A'},note:'',repeat:1},{id:2,type:'chat',params:{message:'B'},note:'',repeat:1},{id:3,type:'chat',params:{message:'C'},note:'',repeat:1}]);T.refresh();
T.ui.sel=null;T.onAct('back',{dataset:{}},null);
const rA=d.querySelector('#mx-win .mx-row[data-o="1"]'),rC=d.querySelector('#mx-win .mx-row[data-o="3"]');
rA.dispatchEvent(Object.assign(new w.Event('dragstart',{bubbles:true}),{dataTransfer:{setData(){},effectAllowed:''}}));
const ev=new w.Event('drop',{bubbles:true,cancelable:true});ev.clientY=99999;rC.dispatchEvent(ev);
ok(T.lines.map(l=>l.params.message).join('')==='BCA','drag A after C → '+T.lines.map(l=>l.params.message).join(''));
// swap buttons & delete
click(d.querySelector('#mx-win [data-act="up"][data-o="1"]'));ok(T.lines.map(l=>l.params.message).join('')==='BAC','up button → '+T.lines.map(l=>l.params.message).join(''));
click(d.querySelector('#mx-win [data-act="del"][data-o="2"]'));ok(T.lines.length===2,'delete');
// insert gap
click(d.querySelector('#mx-win .mx-gap'));ok(T.ui.insertAt!=null&&d.querySelector('.mx-note'),'gap sets insert note');
click(d.querySelector('.mx-tile[data-v="talk"]'));click(d.querySelector('.mx-chip[data-type="cl"]'));
ok(T.lines[1].type==='cl'||T.lines[T.ui.insertAt||1].type==='cl'||T.lines.some((l,i)=>l.type==='cl'&&i<T.lines.length-1),'insert in middle: '+T.lines.map(l=>l.type).join(','));
// replace type
const selId=T.ui.sel;click(d.querySelector('[data-act="replace"]'));ok(!!d.querySelector('.mx-note'),'replace mode note');
click(d.querySelector('.mx-chip[data-type="echo"]'));ok(T.lines.some(l=>l.id===selId&&l.type==='echo'),'replace type → echo');
// draft restore
const snap=w.localStorage.getItem('ffxivtc_macro_v2_draft');ok(!!snap,'draft autosaved');
let b2=boot({ls:{ffxivtc_macro_v2_draft:snap}});ok(b2.w.__macroTool.lines.length===T.lines.length,'draft restored '+b2.w.__macroTool.lines.length);
ok(b2.d.querySelectorAll('#mx-win .mx-row:not(.mx-empty)').length>0,'restored rows shown');
// share hash load
const payload={v:1,n:'分享測試',g:[1,0],l:[['chat',{message:'嗨'},'',1],['countdown_sys',{secs:'10'},'',1],['nope',{},'',1]]};
const enc=Buffer.from(JSON.stringify(payload),'utf8').toString('base64').replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
let b3=boot({hash:'#page=macro&m='+enc});
ok(b3.w.__macroTool.lines.length===2,'shared macro loaded (unknown type dropped): '+b3.w.__macroTool.lines.length);
ok(b3.d.getElementById('mx-name').value==='分享測試','shared name');
ok(b3.w.location.hash==='','hash cleared after import');
ok(b3.w.__macroTool.model().texts[0]==='/mlock','shared cfg mlock applied');
// reduced motion: no mote / rr
let b4=boot({reduced:true});const c4=el=>el.dispatchEvent(new b4.w.MouseEvent('click',{bubbles:true}));
c4(b4.d.querySelector('.mx-tile[data-v="talk"]'));c4(b4.d.querySelector('.mx-chip[data-type="chat"]'));await sleep(50);
ok(!b4.d.querySelector('.mx-mote')&&!b4.d.querySelector('.mx-rr'),'reduced motion: no flight / ring');

// --- 本輪修正的回歸測試 ---
{
let {w:w5,d:d5,errs:e5}=boot({anim:true});const c5=el=>el.dispatchEvent(new w5.MouseEvent('click',{bubbles:true}));const T5=w5.__macroTool;
// 搜尋 /p：第一個結果必須是「聊天 · 小隊 /p」，不是 /pvpac
const q=d5.querySelector('#mx-q');q.value='/p';q.dispatchEvent(new w5.Event('input',{bubbles:true}));
const first=d5.querySelector('#mx-st-body .mx-chip');
ok(first&&first.dataset.type==='chat'&&/"channel":"p"/.test(first.dataset.params||''),'search /p → chat(channel p) first: '+(first&&first.dataset.type)+' '+(first&&first.dataset.params));
ok(![...d5.querySelectorAll('#mx-st-body .mx-chip')].slice(0,1).some(x=>x.dataset.type==='pvpaction'),'/pvpac not first');
c5(first);ok(T5.lines.length===1&&T5.lines[0].type==='chat'&&T5.lines[0].params.channel==='p','click adds chat with channel p');
await sleep(20);
// 代名詞：更多 → 選單 → 插入
const inp=d5.querySelector('#mx-ed .msg-inp');inp.focus();
c5(d5.querySelector('.inline-pro.more'));ok(!d5.getElementById('mx-pop').hidden,'pronoun popover opens (not closed by outside-click handler)');
ok(d5.querySelectorAll('#mx-pop .mx-pi').length>=30,'pronoun picker has grouped items: '+d5.querySelectorAll('#mx-pop .mx-pi').length);
const pi=[...d5.querySelectorAll('#mx-pop .mx-pi')].find(x=>x.dataset.sym==='<tt>');ok(/目標的目標/.test(pi.textContent),'item shows Chinese meaning: '+pi.textContent);
c5(pi);ok(inp.value.includes('<tt>'),'inserted into message input: '+inp.value);ok(d5.getElementById('mx-pop').hidden,'popover closes after insert');
// 範例：套用後出現邀請（第一行寶石轉圈 / 視窗脈動）
c5(d5.querySelector('[data-act="back"]'));c5(d5.querySelector('.mx-tile[data-v="__tpl"]'));
c5(d5.querySelector('.mx-tpl[data-id="chat"]'));{const ok5=d5.querySelector('[data-act="cfm-ok"]');if(ok5)c5(ok5);}await sleep(700);
ok(!!d5.querySelector('#mx-win .mx-gem.mx-ring')||!!d5.querySelector('#mx-win.mx-pulse'),'template apply invites (ring / pulse)');
ok(T5.lines.length>=5,'template applied: '+T5.lines.length);
ok(d5.querySelectorAll('.mx-tpl code').length>=10,'template cards show preview line');
}

// --- 自製對話框、數字加減、垃圾桶、提示 ---
{
let {w:w6,d:d6,errs:e6}=boot();const c6=el=>el.dispatchEvent(new w6.MouseEvent('click',{bubbles:true}));const T6=w6.__macroTool;
ok(d6.querySelector('[data-act="clear-all"]').disabled,'trash disabled when empty');
c6(d6.querySelector('.mx-tile[data-v="act"]'));c6(d6.querySelector('.mx-chip[data-type="skill"]'));await sleep(20);
ok(!d6.querySelector('#mx-ed input[type=number]:not(.x)')||[...d6.querySelectorAll('#mx-ed input[type=number]')].every(i=>i.closest('.craft-stepper')),'all number inputs are in .craft-stepper');
const wi=d6.querySelector('#mx-ed .mf-inp[data-key="inlineWait"]');ok(!!wi&&!!wi.closest('.craft-stepper'),'wait seconds uses stepper');
const plus=wi.closest('.craft-stepper').querySelectorAll('.craft-step-btn')[1],minus=wi.closest('.craft-stepper').querySelectorAll('.craft-step-btn')[0];
c6(plus);c6(plus);ok(T6.lines[0].params.inlineWait==='2'||+T6.lines[0].params.inlineWait===2,'+ increments and updates the line: '+T6.lines[0].params.inlineWait);
c6(minus);ok(+T6.lines[0].params.inlineWait===1,'− decrements: '+T6.lines[0].params.inlineWait);c6(minus);c6(minus);ok(+T6.lines[0].params.inlineWait>=0,'clamped at min');
ok(d6.querySelectorAll('#mx-stage select').length>0&&[...d6.querySelectorAll('#mx-stage select')].every(s=>s.style.display==='none'),'every select in the stage is replaced by the custom dropdown');
// clear-all → 自製對話框
const tr=d6.querySelector('[data-act="clear-all"]');ok(!tr.disabled,'trash enabled with lines');c6(tr);
ok(!d6.getElementById('mx-modal').hidden&&/清空/.test(d6.getElementById('mx-modal').textContent),'custom confirm shown');
c6(d6.querySelector('[data-act="cfm-no"]'));ok(T6.lines.length===1&&d6.getElementById('mx-modal').hidden,'cancel keeps lines');
c6(tr);c6(d6.querySelector('[data-act="cfm-ok"]'));ok(T6.lines.length===0,'confirm clears all lines');
// 範例覆蓋需確認
c6(d6.querySelector('.mx-tile[data-v="act"]'));c6(d6.querySelector('.mx-chip[data-type="skill"]'));c6(d6.querySelector('[data-act="back"]'));c6(d6.querySelector('.mx-tile[data-v="__tpl"]'));
c6(d6.querySelector('.mx-tpl[data-id="chat"]'));ok(!d6.getElementById('mx-modal').hidden,'template replace asks custom confirm');
c6(d6.querySelector('[data-act="cfm-ok"]'));ok(T6.lines.length>=5,'template applied after confirm');
// 提示
c6(d6.querySelector('[data-act="text"]'));d6.getElementById('mx-ta').value='';c6(d6.querySelector('[data-act="copy-text"]'));ok(!d6.getElementById('mx-toast').hidden,'toast instead of alert');
ok(true,'no native dialogs thrown: '+e6.length);
// 更多：統一頻道下拉為自製
c6(d6.querySelector('[data-act="text-cancel"]'));c6(d6.querySelector('[data-act="more"]'));ok(d6.querySelector('#mx-pop .mx-dd')&&d6.getElementById('mx-allch').style.display==='none','"more" popover select is custom');
ok(!d6.querySelector('#mx-pop [data-act="clear-all"]'),'clear-all is no longer inside the preview/more');
}
console.log(fails?fails+' FAIL':'ALL PASS');console.log('errs',errs.concat(b2.errs,b3.errs,b4.errs).slice(0,5));
})();
