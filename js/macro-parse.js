/* macro-parse.js — 把一行巨集指令反推回「行類型 + 參數」。
   做法：用引擎對每種類型產生帶標記的範本，再轉成正規式比對。無法辨識的行交給呼叫端變成「自訂行」。 */
(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports=factory();
  else root.MacroParse=factory();
})(typeof self!=='undefined'?self:this,function(){
'use strict';
var index=null;
/* 官方長名稱／別名 → 本工具使用的拼法（遊戲裡兩種寫法效果相同）。
   對照來源：遊戲資料表 TextCommand 的指令欄位（Command／ShortCommand／Alias／ShortAlias，github.com/xivapi/ffxiv-datamining），共 249 組。遊戲內玩家貼的巨集常寫 /action、/party、/countdown 這種長名稱，
   沒有這張表就會全部變成無法編輯的「自訂行」。貼上後會改寫成工具使用的縮寫（效果一樣，還更省字元）。 */
var ALIASES={egiglam:'petglamour',egiglamour:'petglamour','2legit':'boxstep',action:'ac',actionerror:'aerror',actionlist:'alist',additionalaction:'aaction',addpvpaction:'apa',adventoflight:'advent',aethercurrent:'acurrent',aggroline:'linkline',alliance:'a',annoy:'annoyed',apple:'eatapple',armourychest:'armoury',assist:'as',autosheathe:'ashathe',away:'afk',awe:'amazed',battlemode:'bm',battletarget:'bt',bchannel:'nnetwork',bchannelinvitation:'nnetworkinvitation',bchannelleave:'nnetworkleave',bdance:'balldance',beginner:'b',beginnerchannel:'nnetwork',beginnerchannelinvitation:'nnetworkinvitation',beginnerchannelleave:'nnetworkleave',beginnerstatus:'nastatus',bflip:'backflip',bfx:'battleeffect',blacklist:'blist',breakfast:'bread',breaking:'breakdance',brofist:'fistbump',broom:'sweep',brpa:'blackrangerposea',brpb:'blackrangerposeb',bstance:'battlestance',bstatus:'nastatus',character:'gear',characterconfig:'cconfig',check:'c',cheerjg:'cheerjumpgreen',cheerji:'cheerjumpindigo',cheerjr:'cheerjump',cheerjumpred:'cheerjump',cheerlightblue:'cheerlb',cheerlightgreen:'cheerlg',cheerlightyellow:'cheerly',cheerob:'cheeronblue',cheeroo:'cheeronorange',cheerow:'cheeronbright',cheerrhythmbright:'cheerrw',cheerrhythmred:'cheerrr',cheerrhythmviolet:'cheerrv',cheerwaveyellow:'cheerwave',cheerwp:'cheerwavepink',cheerwv:'cheerwaveviolet',cheerwy:'cheerwave',clearlog:'cl',cleartellhistory:'cth',collection:'coll',companion:'comp',companionaction:'cac',countdown:'cd',cpose:'changepose',craftinglog:'clog',crosshotbar:'chotbar',crosshotbardisplay:'chotbardisplay',crosshotbartype:'chotbartype',cwlinkshell:'cwl',cwlinkshell1:'cwl1',cwlinkshell2:'cwl2',cwlinkshell3:'cwl3',cwlinkshell4:'cwl4',cwlinkshell5:'cwl5',cwlinkshell6:'cwl6',cwlinkshell7:'cwl7',cwlinkshell8:'cwl8',cwlinkshellcmd:'cwlcmd',delighted:'delight',dfinder:'finder',drinkgreentea:'greentea',dutyfinder:'finder',easterndance:'edance',easternstretch:'estretch',eatchocolate:'choco',eatpizza:'pizza',eatpumpkincookie:'cookie',eattaco:'taco',ebow:'easternbow',echo:'e',egg:'eategg',egreeting:'easterngreeting',emote:'em',emotelist:'elist',enemysign:'mk',exodus:'sundering',facetarget:'ft',fcam:'facecamera',fear:'scared',fellowship:'fs',fellowshipfinder:'fsfinder',fishguide:'fg',fishinglog:'flog',fist:'fistbump',freecompany:'fc',freecompanycmd:'fccmd',friendlist:'flist',gatheringlog:'glog',gdance:'golddance',gearset:'gs',generalaction:'gaction',generaldutykey:'gdutykey',graphicpresets:'gpresets',grouppose:'gpose',hd:'nr',hdance:'harvestdance',hifive:'highfive',hildibrand:'hildy',hiphophurray:'cheerwave',hknight:'haurchefant',hmm:'consider',hold:'nr',housing:'hou',humbletriumph:'waitforit',huntinglog:'hlog',huzzah:'hurray',idlingcamera:'icam',inventory:'bag',itemsearch:'isearch',jj1:'jumpforjoy1',jj2:'jumpforjoy2',jj3:'jumpforjoy3',jj4:'jumpforjoy4',jj5:'jumpforjoy5',jumparound:'cheerjump',keybind:'keyconfig',keyitem:'kitem',legacymark:'lmark',limberup:'limber',linkshell:'l',linkshell1:'l1',linkshell2:'l2',linkshell3:'l3',linkshell4:'l4',linkshell5:'l5',linkshell6:'l6',linkshell7:'l7',linkshell8:'l8',linkshellcmd:'lcmd',littleladiesdance:'ladance',lockon:'lo',logcolor:'lcolor',lookingformeld:'lfm',lookingforparty:'lfp',lookingtomeld:'lfm',lounge:'sit',loveheart:'heart',lsync:'levelsync',ltm:'lfm',macroerror:'merror',macroicon:'micon',macrolock:'mlock',makeithail:'gratuity',makeyougohmmm:'ponder',mandervillemambo:'mmambo',marking:'mk',mdance:'mandervilledance',mime:'pantomime',mysterymachine:'goobbuedo',n:'b',nas:'nastatus','newgame+':'ng+',nexttarget:'nt',notready:'nr',novice:'b',novicenetwork:'nnetwork',novicenetworkinvitation:'nnetworkinvitation',novicenetworkleave:'nnetworkleave',ow:'ouch',pagaga:'deride',party:'p',partycmd:'pcmd',partyfinder:'pfinder',partysort:'psort',pdead:'playdead',petaction:'pac',petals:'flowershower',petglam:'petglamour',petmirage:'petglamour',playguide:'pguide',playtime:'ptime',poseoftheunbound:'unbound',pplease:'prettyplease',pvpaction:'pvpac',pvpcrosshotbar:'pvpchotbar',pvppro:'pvpp',pvpprofile:'pvpp',pvpteam:'pt',quickchat:'qchat',raidfinder:'rfinder',ready:'rd',readycheck:'rcheck',recasterror:'rerror',reply:'r',riceball:'eatriceball',rpose1l:'redrangerposeb',rpose1r:'redrangerposea',rpose2l:'blackrangerposeb',rpose2r:'blackrangerposea',rpose3l:'yellowrangerposeb',rpose3r:'yellowrangerposea',rrpa:'redrangerposea',rrpb:'redrangerposeb',runwaywalk:'runway',say:'s',sdance:'stepdance',search:'sea',searchcomment:'scomment',shh:'shush',shout:'sh',shut:'shuteyes',site:'officialsite',straight:'straightface',stroke:'pet',sundropdance:'sundance',supportdesk:'support',systemconfig:'sconfig',target:'ta',targetenemy:'tenemy',targetlastenemy:'tle',targetlasttarget:'tlt',targetnpc:'tnpc',targetpc:'tpc',tdance:'thavdance',tell:'t',tillyoubleed:'sweat',uchiwasshoi:'bigfan',victorypose:'vpose',victoryreveal:'vreveal',waymark:'wmark',wink:'rightwink',worry:'worried',yell:'y',youknowyourname:'reprimand',yrpa:'yellowrangerposea',yrpb:'yellowrangerposeb',ztk:'zantetsuken'};
function normCmd(text){
  var m=/^\/([A-Za-z0-9]+)(?=\s|$)/.exec(text);
  if(m){var k=m[1].toLowerCase();if(ALIASES.hasOwnProperty(k))return '/'+ALIASES[k]+text.slice(m[0].length);}
  return text;
}
function esc(s){return s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');}
function combos(fields,cap){
  // select 全選項、checkbox 兩態；超過上限就改成「一次只動一欄」
  var dims=fields.filter(function(f){return f.tag==='select'||f.type==='checkbox';});
  var n=1;dims.forEach(function(f){n*=f.tag==='select'?Math.max(1,f.opts.length):2;});
  var out=[];
  if(n<=cap){
    var rec=function(i,cur){
      if(i===dims.length){out.push(cur);return;}
      var f=dims[i];
      var vals=f.tag==='select'?f.opts:[false,true];
      vals.forEach(function(v){var c=Object.assign({},cur);c[f.key]=v;rec(i+1,c);});
    };
    rec(0,{});
  }else{
    out.push({});
    dims.forEach(function(f){
      var vals=f.tag==='select'?f.opts:[true];
      vals.forEach(function(v){var c={};c[f.key]=v;out.push(c);});
    });
  }
  return out;
}
function build(E,inv){
  var list=[],seenKey={};
  Object.keys(inv).forEach(function(type){
    var d=inv[type];
    if(type==='custom'||type==='chatcountdown'||type==='abilityrotation'||type==='itemsort'||type==='hud')return;
    var fields=d.fields;
    if(type==='emote'&&E.EMOTES){fields=fields.map(function(f){return f.key==='emoteName'?{key:'emoteName',tag:'select',opts:E.EMOTES.map(function(e){return e.v;})}:f;});}
    var free=fields.filter(function(f){return f.tag!=='select'&&f.type!=='checkbox'&&f.key!=='jobs';});
    var fi=free.map(function(f,i){return i;});
    var variants=[fi,[]];fi.forEach(function(i){variants.push([i]);});
    combos(fields.filter(function(f){return f.key!=='jobs';}),2500).forEach(function(base,ci){
      variants.forEach(function(on){
        var p=Object.assign({},base),marks={};
        free.forEach(function(f,i){
          if(on.indexOf(i)<0){p[f.key]='';return;}
          if(f.type==='number'){var v=String(7001+i*11+ci%9);p[f.key]=v;marks[f.key]=v;}
          else{var t='Zq'+i+'x'+'Z';p[f.key]=t;marks[f.key]=t;}
        });
        var out;try{out=E.buildLines({id:1,type:type,params:p,note:'',repeat:1});}catch(e){return;}
        if(!out||out.length!==1)return;
        var s=out[0],caps=[],used={};
        Object.keys(marks).forEach(function(k){if(s.indexOf(marks[k])>=0)used[k]=1;});
        var order=Object.keys(used).sort(function(a,b){return s.indexOf(marks[a])-s.indexOf(marks[b]);});
        var re=esc(s);
        order.forEach(function(k){re=re.replace(esc(marks[k]),'\u0000');caps.push(k);});
        if(re.indexOf('\u0000')<0&&caps.length)return;
        var lit=re.replace(/\u0000/g,'').length;
        if(lit<=1)return; /* 只有「/」加一個變數＝通用範本（如自訂情感動作），會吃掉所有未知指令，不收 */
        var pattern='^'+re.split('\u0000').join('(.*?)')+'$';
        var key=type+'|'+pattern+'|'+caps.join(',');
        if(seenKey[key])return;seenKey[key]=1;
        var cm=/^\/[^\s<]+/.exec(s);
        list.push({type:type,re:new RegExp(pattern),caps:caps,fixed:Object.assign({},base),nfixed:Object.keys(base).length,lit:lit,free:free.length,used:caps.length,cmd:cm?cm[0].toLowerCase():''});
      });
    });
  });
  // 字面較多、可變欄位較少者優先，才不會被通用範本吃掉
  list.sort(function(a,b){return b.lit-a.lit||a.nfixed-b.nfixed||a.used-b.used;});
  return list;
}
function parseLine(E,inv,text){
  if(!index)index=build(E,inv);
  /* 論壇貼來的巨集常寫成「<t> <wait.3>」（中間有空格）；引擎輸出沒有空格，所以多試一次正規化後的寫法 */
  var cands=[text];
  var nc=normCmd(text);if(nc!==text)cands.push(nc);
  /* /micon "名稱" 省略類別時，遊戲預設為 action（官方說明） */
  var nm=/^(\/(?:micon|macroicon)\s+"[^"]*")\s*$/i.exec(text);if(nm)cands.push(normCmd(nm[1]+' action'));
  var n1=text.replace(/\s+(<wait\.[^>]+>)\s*$/,'$1');if(n1!==text)cands.push(n1);
  var n2=text.replace(/\s+$/,'');if(n2!==text&&cands.indexOf(n2)<0)cands.push(n2);
  /* 引擎在「沒有目標」時，技能／道具指令尾端會留一個空格（/ac "治療" ）；遊戲裡最常見的寫法 /ac "治療" 沒有那個空格，
     所以對每個候選都再多試一次「尾端補一個空格」的版本。 */
  cands.slice().forEach(function(c){var cs=c.replace(/\s+$/,'')+' ';if(cands.indexOf(cs)<0)cands.push(cs);});
  for(var c=0;c<cands.length;c++){
    for(var i=0;i<index.length;i++){
      var t=index[i],m=t.re.exec(cands[c]);
      if(!m)continue;
      var p=Object.assign({},t.fixed);
      t.caps.forEach(function(k,j){p[k]=m[j+1];});
      return{type:t.type,params:p};
    }
  }
  return null;
}
/* 指令命中：輸入 /p 時，先給「指令剛好是 /p」的，再給「/p 開頭」的（如 /pvpac）。同一類型同一指令只留設定最少的那一個。 */
function hits(E,inv,q){
  if(!index)index=build(E,inv);
  q=String(q||'').trim().toLowerCase();if(!q)return{exact:[],prefix:[]};
  if(q.charAt(0)!=='/')q='/'+q;
  var qk=q.slice(1),extra=[];
  if(ALIASES.hasOwnProperty(qk))q='/'+ALIASES[qk];                       /* 輸入完整名稱（/say、/countdown）→ 視同縮寫 */
  else if(qk.length>=3)Object.keys(ALIASES).forEach(function(l){         /* 輸入到一半（/coun）→ 把對應的縮寫指令一併列出 */
    if(l.indexOf(qk)===0&&extra.indexOf('/'+ALIASES[l])<0)extra.push('/'+ALIASES[l]);
  });
  var ex=[],pf=[],seenE={},seenP={},ord=index.slice().sort(function(a,b){return ne(a)-ne(b)||a.nfixed-b.nfixed;});
  function ne(t){var n=0;for(var k in t.fixed){var v=t.fixed[k];if(v!==''&&v!==false)n++;}return n;}
  function clean(f){var o={};for(var k in f){if(f[k]!==''&&f[k]!==false)o[k]=f[k];}return o;}
  ord.forEach(function(t){
    if(!t.cmd)return;
    var k=t.type+'|'+t.cmd;
    if(t.cmd===q){if(!seenE[k]){seenE[k]=1;ex.push({type:t.type,params:clean(t.fixed),cmd:t.cmd});}}
    else if(t.cmd.indexOf(q)===0){if(!seenP[k]){seenP[k]=1;pf.push({type:t.type,params:clean(t.fixed),cmd:t.cmd});}}
  });
  extra.forEach(function(cmd){ord.forEach(function(t){
    if(t.cmd===cmd){var k=t.type+'|'+t.cmd;if(!seenE[k]&&!seenP[k]){seenP[k]=1;pf.push({type:t.type,params:clean(t.fixed),cmd:t.cmd});}}
  });});
  pf.sort(function(a,b){return a.cmd.length-b.cmd.length||(a.cmd<b.cmd?-1:1);});
  return{exact:ex,prefix:pf};
}
function reset(){index=null;}
return{parseLine:parseLine,hits:hits,reset:reset,_build:build};
});
