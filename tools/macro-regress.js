/* 回歸測試：node tools/macro-regress.js
   比對 js/macro-engine.js 與舊版 macro-tool.js 產生的 958 個行案例、39 份整份巨集（含警告）、30 個分段案例。
   v16 起基準檔有兩處刻意更新：①警告裡的「第 N 行」改成畫面上的輸出行號（/micon 排最後、/mlock 佔前面）②超過 15 行拆成兩個巨集時，巨集 1 結尾自動多一行接續提示（遊戲不能讓巨集呼叫巨集）。③修正指令名稱（依遊戲資料表 TextCommand 驗證）：/gpreset→/gpresets（原本不存在）；情感動作 5 個寫錯的指令（/cheerbright→/cheeronbright、/cheergreen→/cheerjumpgreen、/cheeron→/cheeronblue、/cheerviolet→/cheerwaveviolet、/thavnairiandance→/thavdance）；沒選情感動作時輸出 /bow 而不是 /undefined。④台灣用語：預設／設定／座標（原為大陸用語 默認／設置／坐標／人工智能，影響範本預設訊息）。其餘輸出與舊版逐字一致。*/
const fs=require('fs'),path=require('path');
const E=require(path.join(__dirname,'../js/macro-engine.js'));
const G=JSON.parse(fs.readFileSync(path.join(__dirname,'macro-golden.json'),'utf8'));
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
let fail=0;const note=m=>{if(fail++<15)console.log('FAIL',m)};
G.cases.forEach(c=>{let out,err=null;try{out=E.buildLines({id:1,type:c.type,params:JSON.parse(JSON.stringify(c.params)),note:'',repeat:c.repeat})}catch(e){err=e.message}
  if(err!==c.err||!same(out,c.out))note(c.type+' '+JSON.stringify(c.params)+' => '+JSON.stringify(out)+' expected '+JSON.stringify(c.out));});
G.macros.forEach(m=>{const t=E.TEMPLATES.find(x=>x.id===m.tpl);
  const ls=t.lines.map((l,i)=>Object.assign({id:i+1,note:'',repeat:1},JSON.parse(JSON.stringify(l))));
  const o=E.getAllOutput(ls,m.g),w=E.validate(ls,m.g);
  if(!same(o,m.out)||!same(w,m.warn))note('macro '+m.tpl+' '+JSON.stringify(m.g));});
G.splits.forEach(s=>{const all=[];for(let i=0;i<s.n;i++)all.push('/p 行'+(i+1));if(s.n%2==0)all.push('/micon "x" action');
  if(!same(E.doSplit(all,s.g),s.out))note('split n='+s.n+' '+JSON.stringify(s.g));});
/* 貼上解析測試（v16）：遊戲內／論壇的巨集常寫官方「長名稱」或省略尾端空格，這些都必須能解析成可編輯的行（而不是「自訂行」） */
global.window=global.window||{};require(path.join(__dirname,'../js/macro-meta.js'));
const P=require(path.join(__dirname,'../js/macro-parse.js'));
const PARSE_OK=['/p 你好','/party 你好','/say 你好','/yell hi','/shout hi','/alliance hi','/freecompany hi','/pvpteam hi','/linkshell hi','/linkshell1 hi','/cwlinkshell hi','/cwlinkshell1 hi','/novice hi','/n hi',
 '/echo hi','/action "治療" <t>','/action "治療"','/ac "治療"','/gaction "衝刺"','/generalaction "衝刺"','/pac "x"','/petaction "x"','/blueaction "水炮"','/item "藥水"','/countdown 10','/cd 10','/readycheck','/rcheck','/ready','/hold','/hd',
 '/partycmd','/gearset change 1','/macroicon "治療" action','/micon "治療"','/macrolock','/macroerror off','/battlemode','/target <t>','/waymark A','/enemysign attack1 <t>','/lookingforparty','/lookingtomeld','/autosheathe','/ashathe','/gpresets 1','/cheeronbright','/thavdance','/aggroline on','/beginner hi','/novice hi','/lookingtomeld','/notready','/mount'];
PARSE_OK.forEach(l=>{const r=P.parseLine(E,window.MacroFields,l);if(!r||r.type==='custom')note('貼上無法解析成可編輯的行：'+l);});
const PARSE_TOTAL=PARSE_OK.length;
const total=G.cases.length+G.macros.length+G.splits.length+PARSE_TOTAL;
console.log(fail?`${fail} 項不一致`:`通過：${total} 項全部與舊版一致`);process.exit(fail?1:0);
