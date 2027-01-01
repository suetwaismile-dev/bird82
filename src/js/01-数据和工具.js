const BLOCKS=['原始资料','调查全景','法规与专题','协作与产出','系统'];
const TOPICS=['事件梳理描述','传统文化与公众态度','法律责任与监管职责','生态风险与潜在危害','未来方向'];
const SECS=[
 {id:'files',b:0,n:'文件整合',d:'所有文件按类别放好，新版本上传后旧版本也留着。',z:'找不到的文件先来这里翻翻，翻不到就是还没人传，你来当第一个吧。',ex:[['folder','文件夹'],['cat','类别']]},
 {id:'field',b:0,n:'田野调查报告',d:'每次去现场的完整记录。正文可以划线写备注。',z:'跑现场辛苦了，记得喝水，也记得写下来。',ex:[['people','同去组员']]},
 {id:'clues',b:0,n:'图片文字线索',d:'零碎的照片、截图、听来的话，先存下来再说。',z:'线索不怕小，小鸟也是一点点飞起来的。',ex:[['kind','线索类型']]},
 {id:'people',b:1,n:'人物整理',d:'调查里出现过的人，按人归档相关资料。',z:'记人的时候也记得尊重人，私人信息只给组内看。',ex:[['role','身份'],['org','所属机构']]},
 {id:'species',b:1,n:'物种记录',d:'每个被放生物种的基本情况和生态风险，自动连到时间线里出现过它的事件。',z:'认识它们，才知道放出去会怎样。',ex:[['alien','是否外来物种'],['risk','生态风险']]},
 {id:'timeline',b:1,n:'放生记录',d:'已经发生过的放生事件，按日期排列，并统计放生最多的地点。',z:'记录越长，我们越看得清规律。',ex:[['site','地点'],['species','物种和数量'],['count','总数'],['who','谁放的'],['from','动物从哪来']]},
 {id:'calendar',b:1,n:'放生日历',d:'寺庙和组织已经排好的放生活动，按日期从近到远，提前知道才能提前去。',z:'下一场在哪，谁有空去看看？',ex:[['site','地点/寺庙'],['repeat','重复规律'],['species','预计物种']]},
 {id:'law',b:2,n:'法律条文与划线意见',d:'贴上法条原文，选中任何一段就能划线写备注或修改意见，其他人可以回复。',z:'法条读起来累，划一句算一句。',ex:[['statute','法规名称'],['article','条款'],['suggest','整体修改意见']],bodyLabel:'法条原文'},
 {id:'gaps',b:2,n:'法律缺口',d:'现有规定管不到、管不好的地方，收集起来一起分析。',z:'找到缺口，就是找到能做事的地方。',ex:[['related','相关法条']]},
 {id:'cases',b:2,n:'国内外案例',d:'上海、外地与国外的放生执法、判例、规定与治理做法，做参考。',z:'看看别人，也想想我们。',ex:[['region','地区']]},
 {id:'plans',b:2,n:'可行方案',d:'我们能提出的改善方案，每个写清思路来源和各方看法。',z:'方案可以先粗后细，先写下来再一起改。',ex:[['origin','思路来源'],['views','各方看法'],['status','进度']]},
 {id:'cols',b:2,n:'专栏',d:'按主题长期整理。一篇可以放进几个专栏，也可以自己开新专栏。',z:'慢慢写，专栏是我们自己的小杂志。',ex:[]},
 {id:'todo',b:3,n:'待办事项',d:'谁在做什么、什么时候做完。',z:'一件一件来，划掉一件就很开心。',ex:[['who','负责人'],['due','截止日期'],['done','完成']]},
 {id:'contacts',b:3,n:'联系人和组织',d:'能联系的人、组织和部门。私人联系方式只给组内看。',z:'联系之前先在待办里写一下，免得两个人重复找同一家。',ex:[['kind','类型'],['pub','公开联系方式'],['priv','私人联系方式']]},
 {id:'feedback',b:4,n:'app许愿池',d:'想到什么说什么，我们一起向硅基生命许愿！！！ —— Smile',z:'每个愿望都会被认真看，实现了会标上“做好了”。',ex:[['status','状态']]}
];
const SEC=Object.fromEntries(SECS.map(s=>[s.id,s]));
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $=id=>document.getElementById(id);
const pad=n=>String(n).padStart(2,'0');
const nowStr=()=>{const d=new Date();return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`};
const today=()=>nowStr().slice(0,10);

let PCOL={};
/* 组员颜色只认 #开头的色号，别的一律用灰色（防止有人往颜色里塞别的东西） */
const okHex=v=>/^#[0-9a-f]{3,8}$/i.test(String(v||''));
const pc=k=>okHex(PCOL[k])?PCOL[k]:'#64748b';
/* 匿名发布的资料：发布人自己的修改、留言、划线也不显示名字和颜色 */
const isAnonBy=(by,it)=>!!(it&&it.anon&&by===it.by);
const anm=(by,it)=>isAnonBy(by,it)?'匿名发布人':nm(by);
const adot=(k,it)=>isAnonBy(k,it)?dot(''):dot(k);
const dot=k=>`<span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${pc(k)};margin-right:5px" aria-hidden="true"></span>`;
let uid=100;
const I=(sec,o)=>({id:uid++,sec,cols:[],links:[],snap:null,del:null,lang:'zh',tr:'',title:'',sum:'',body:'',src:'',place:'',d1:'',d2:'',topic:'',tags:[],vis:'group',anon:false,by:'',at:'',ed:'',ex:{},files:[],cmts:[],notes:[],hist:[],...o});
let S={cases:[],items:[],people:{},me:'guest',page:'home',q:'',gq:'',sort:'pnew',place:'',from:'',to:'',topic:'',mem:[],act:[],col:'',open:{},sel:{},hideHL:false,fold:{},colList:['宗教与护生','生态与保育','城市与栖息地','疫病与健康','动物与市场'],pins:{},stars:{},fopen:false,fmore:false,coreTab:'core',tr:{},rtitle:'上海放生调查资料汇编',rtpl:'short',last:{},nextId:uid,th:{},mode:{},cust:{},_purge:[],pos:{},bon:[],bmode:'move',bz:1};
const save=()=>{if(typeof queueSync==='function')queueSync()};
const saveDirty=()=>{if(typeof scheduleDirtySync==='function')scheduleDirtySync();else save()};
const THEMES={"heibai": {"n": "黑白一点红", "l": {"bg": "#f6f5f3", "card": "#fcfcfb", "ink": "#030303", "soft": "#eae9e7", "line": "#d6d6d4", "pop": "#f6f5f3", "mut": "#5a5a59", "sea": "#111111", "sideink": "#f4f2ee", "sidemut": "#abaaa7", "sideblk": "#d55855", "acc": "#c8231f", "accink": "#ffffff", "acct": "#c8231f", "on": "#c8231f", "onink": "#ffffff", "onbar": "#c8231f", "bar": "#c8231f", "accs": "#f5e0de", "lock": "#c0221e", "pub": "#2f6b3a", "pubbg": "#e7f2e8", "hl": "#ebb7b5"}, "d": {"bg": "#000000", "card": "#1c1c1c", "ink": "#d6d6d6", "soft": "#292929", "pop": "#262626", "line": "#3b3b3b", "mut": "#a4a4a4", "sea": "#242424", "sideink": "#ededed", "sidemut": "#adadad", "sideblk": "#f85754", "acc": "#f7403d", "accink": "#111111", "acct": "#f7403d", "on": "#f7403d", "onink": "#111111", "onbar": "#f7403d", "bar": "#f7403d", "accs": "#471716", "lock": "#f85754", "pub": "#8fd19a", "pubbg": "#17281a", "hl": "#6e1311"}}, "kafei": {"n": "咖啡橙金", "l": {"bg": "#fbf2e2", "card": "#fffaf2", "ink": "#2b170b", "mut": "#6b513c", "line": "#efdec2", "soft": "#f7e9d3", "sea": "#23130a", "sideink": "#f6e6cc", "sidemut": "#c9a27a", "sideblk": "#e0a85c", "on": "#f6b93b", "onink": "#23130a", "acc": "#b8530a", "accink": "#ffffff", "accs": "#fdebd6", "lock": "#9a4a0c", "pub": "#4f7a1f", "pubbg": "#eef5e0", "hl": "#ffd98c", "bar": "#f6b93b", "pop": "#fbf2e2", "acct": "#b8530a", "onbar": "transparent"}, "d": {"bg": "#140b05", "card": "#2f1e11", "ink": "#efe1cb", "mut": "#cdb092", "line": "#523720", "soft": "#3d2918", "sea": "#472a12", "sideink": "#f6e6cc", "sidemut": "#d2ae86", "sideblk": "#f2b65c", "on": "#f6b93b", "onink": "#23130a", "acc": "#f28a24", "accink": "#1f1109", "accs": "#3a2210", "lock": "#ffbe7a", "pub": "#a6d46a", "pubbg": "#22301a", "hl": "#5f3a10", "bar": "#f6b93b", "pop": "#3c2817", "acct": "#f28a24", "onbar": "transparent"}}, "yelan": {"n": "夜蓝橙", "l": {"bg": "#f2f3f6", "card": "#ffffff", "ink": "#141b2b", "mut": "#5a6276", "line": "#dfe3ea", "soft": "#eceff4", "sea": "#14213d", "sideink": "#e8edf6", "sidemut": "#a3b0c9", "sideblk": "#f5a55a", "on": "#f28a24", "onink": "#14213d", "acc": "#c2560c", "accink": "#ffffff", "accs": "#fdeadb", "lock": "#9a470b", "pub": "#22704a", "pubbg": "#e3f3ea", "hl": "#ffd9a8", "bar": "#f28a24", "pop": "#f2f3f6", "acct": "#c2560c", "onbar": "transparent"}, "d": {"bg": "#0b1220", "card": "#1b2742", "ink": "#dde4ef", "mut": "#a9b4c9", "line": "#354772", "soft": "#253455", "sea": "#1d3361", "sideink": "#eef2fa", "sidemut": "#aab9d6", "sideblk": "#ffb067", "on": "#f28a24", "onink": "#14213d", "acc": "#f59a3c", "accink": "#14213d", "accs": "#2e2516", "lock": "#ffc08a", "pub": "#7fd6a6", "pubbg": "#14302a", "hl": "#5e3c10", "bar": "#f28a24", "pop": "#24324f", "acct": "#f59a3c", "onbar": "transparent"}}};
const THEME_NOTE={kafei:'从图标里取的颜色',heibai:'黑白为主，红色只当重点，默认用这套',yelan:'深夜蓝配橙色，小鸟最亮'};
const CUST0={side:'#111111',acc:'#c8231f',bg:'#f6f5f3'};
const hx=h=>{h=h.replace('#','');if(h.length===3)h=h.split('').map(c=>c+c).join('');return [0,2,4].map(i=>parseInt(h.slice(i,i+2),16))};
const toHx=a=>'#'+a.map(v=>Math.round(Math.max(0,Math.min(255,v))).toString(16).padStart(2,'0')).join('');
const mix=(a,b,t)=>{const x=hx(a),y=hx(b);return toHx(x.map((v,i)=>v+(y[i]-v)*t))};
const lum=h=>{const c=hx(h).map(v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4});return .2126*c[0]+.7152*c[1]+.0722*c[2]};
const crt=(a,b)=>{const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
const push=(fg,bg,need,to)=>{to=to||(lum(bg)>.18?'#000000':'#ffffff');let t=0,c=fg;while(crt(c,bg)<need&&t<1){t+=.04;c=mix(fg,to,t)}return c};
const best=(bg,dk='#111111',lt='#ffffff')=>crt(dk,bg)>=crt(lt,bg)?dk:lt;
function custTheme(c){
  const adj=new Set();let {side,acc,bg}=Object.assign({},CUST0,c);
  /* 白天 */
  let lbg=bg;if(lum(lbg)<.72){adj.add('底色偏深或太艳，白天版自动调浅了一点，夜间版另外配深色');while(lum(lbg)<.72)lbg=mix(lbg,'#ffffff',.08)}
  const card=mix(lbg,'#ffffff',.65),ink=push(mix(side,'#000000',.8),card,13,'#000000');
  const L={bg:lbg,card,ink,soft:mix(lbg,ink,.05),line:mix(lbg,ink,.13),pop:lbg};
  L.mut=push(mix(ink,lbg,.45),mix(lbg,ink,.05),5.6,'#000000');
  let sea=side;if(lum(sea)>.1){adj.add('侧栏颜色偏浅，自动调深了一点，侧栏的字才看得清');while(lum(sea)>.1)sea=mix(sea,'#000000',.06)}
  L.sea=sea;L.sideink=push(best(sea,'#1a1a1a','#f4f2ee'),sea,8);L.sidemut=push(mix(L.sideink,sea,.32),sea,4.8);
  L.sideblk=crt(acc,sea)>=4.6?acc:push(acc,sea,4.6);
  let btn=acc,bi=best(btn);if(crt(bi,btn)<4.6){adj.add('强调色太浅或太灰，按钮上的字看不清，自动调深了一点');btn=push(acc,bi==='#ffffff'?'#ffffff':'#111111',4.6,bi==='#ffffff'?'#000000':'#ffffff');bi=best(btn)}
  L.acc=btn;L.accink=bi;L.acct=push(acc,card,4.6,'#000000');if(L.acct!==acc)adj.add('强调色写小字太淡，小字用深一点的同色');
  L.on=acc;L.onink=best(acc);if(crt(L.onink,acc)<4.6){L.on=btn;L.onink=bi}if(crt(L.on,sea)<1.25)L.on=mix(sea,L.sideink,.22),L.onink=best(L.on);
  L.onbar=acc;L.bar=acc;L.accs=mix(card,acc,.13);L.lock=push(L.acct,L.accs,4.6,'#000000');
  L.pub='#2f6b3a';L.pubbg='#e7f2e8';let hl=mix(card,acc,.32);while(crt(ink,hl)<7.2)hl=mix(hl,'#ffffff',.1);L.hl=hl;
  /* 夜间 */
  const dbg=mix(side,'#000000',.86);let dc=.07,dcard=mix(dbg,'#ffffff',dc);while(crt(dcard,dbg)<1.22&&dc<.3){dc+=.01;dcard=mix(dbg,'#ffffff',dc)}
  const dink=push(mix(dbg,'#ffffff',.84),dcard,11,'#ffffff');
  const D={bg:dbg,card:dcard,ink:dink,soft:mix(dbg,'#ffffff',dc+.05),pop:mix(dbg,'#ffffff',dc+.04),line:mix(dbg,'#ffffff',dc+.12)};
  D.mut=push(mix(dink,dcard,.36),D.soft,5.6,'#ffffff');
  let dsea=mix(side,'#000000',lum(side)>.05?.55:0);if(lum(dsea)<.012)dsea=mix(side,'#ffffff',.14);while(crt(dsea,dbg)<1.3)dsea=mix(dsea,'#ffffff',.05);while(lum(dsea)>.1)dsea=mix(dsea,'#000000',.06);
  D.sea=dsea;D.sideink=push(mix(dsea,'#ffffff',.92),dsea,8,'#ffffff');D.sidemut=push(mix(D.sideink,dsea,.32),dsea,4.8,'#ffffff');
  const dacc=push(acc,dcard,4.6,'#ffffff');D.sideblk=push(dacc,dsea,4.6,'#ffffff');
  D.acc=dacc;D.accink=best(dacc);D.acct=dacc;D.on=dacc;D.onink=D.accink;if(crt(D.on,dsea)<1.25)D.on=mix(dsea,'#ffffff',.25),D.onink=best(D.on);
  D.onbar=dacc;D.bar=dacc;D.accs=mix(dcard,acc,.2);D.lock=push(dacc,D.accs,4.6,'#ffffff');D.pub='#8fd19a';D.pubbg='#17281a';
  let dhl=mix(dcard,acc,.38);while(crt(dink,dhl)<7.2)dhl=mix(dhl,'#000000',.1);D.hl=dhl;
  return {n:'自定义',l:L,d:D,adj:[...adj]};
}

function custBtn(){const c=Object.assign({},CUST0,S.cust&&S.cust[S.me]),on=(S.th&&S.th[S.me])==='custom',T=custTheme(c);return `<button class="tp" data-theme="custom" aria-pressed="${on}"><span class="tsw"><i style="background:${T.l.sea}"></i><i style="background:${T.l.bg}"></i><i style="background:${T.l.acc}"></i><i style="background:${T.l.on}"></i><i style="background:${T.d.bg}"></i></span><b>自定义 · 调色盘</b><span>挑三个颜色，其余和夜间版自动配好</span></button>`}
function custPanel(){if((S.th&&S.th[S.me])!=='custom')return '';const c=Object.assign({},CUST0,S.cust&&S.cust[S.me]);for(const k in CUST0)if(!/^#[0-9a-f]{6}$/i.test(String(c[k]||'')))c[k]=CUST0[k];const T=custTheme(c);
return `<div class="cpan"><div class="cpk">${[['side','侧栏和顶栏'],['acc','强调色（按钮、当前栏目）'],['bg','底色']].map(([k,n])=>`<label class="cpi"><input type="color" data-cc="${k}" value="${c[k]}"><span>${n}<small>${c[k]}</small></span></label>`).join('')}</div>
<div class="small" id="cadj">${T.adj.length?'为了字看得清，我自动调了：'+T.adj.map(esc).join('；')+'。':'这组颜色字都看得清，没有改动。'}</div>
<div class="row"><button class="btn" data-ccreset="1">恢复默认颜色</button><span class="small">只改你自己看到的样子；白天和夜间都会跟着变。</span></div></div>`}

function applyTheme(){const k=(S.th&&S.th[S.me])||'heibai',t=k==='custom'?custTheme((S.cust&&S.cust[S.me])||CUST0):(THEMES[k]||THEMES.heibai),r=document.documentElement;for(const v in t.l)r.style.setProperty('--'+v,`light-dark(${t.l[v]},${t.d[v]})`);const m=(S.mode&&S.mode[S.me])||'auto';r.style.colorScheme=m==='auto'?'':m}
const member=()=>S.me!=='guest';
const nm=k=>k==='guest'?'外面的人':(S.people[k]||k);
const author=it=>it.anon?'匿名':nm(it.by);
const memOK=(k,it)=>!S.mem.length||(!isAnonBy(k,it)&&S.mem.includes(k));
const clip=t=>typeof navigator!=='undefined'&&navigator.clipboard&&navigator.clipboard.writeText?navigator.clipboard.writeText(t):Promise.reject(new Error('这个浏览器不让复制'));
const mt=t=>{const s=esc(t),ns=[...new Set(Object.values(S.people))].filter(Boolean).map(esc).sort((a,b)=>b.length-a.length);if(!ns.length)return s;return s.replace(new RegExp('@('+ns.map(n=>n.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|')+')','g'),'<span class="at">@$1</span>')};
const ADMIN=[];
const TABLE=['people','timeline','calendar','species','contacts','todo'];
const KIND=n=>/\.(jpe?g|png|gif|webp|heic)$/i.test(n)?'照片':/\.(mp4|mov|avi|mkv|webm)$/i.test(n)?'视频':/\.(m4a|mp3|wav|aac|amr)$/i.test(n)?'录音':/\.pdf$/i.test(n)?'PDF':/\.(docx?|txt|md|pages)$/i.test(n)?'文档':/\.(xlsx?|csv|numbers)$/i.test(n)?'表格':/\.(zip|rar|7z)$/i.test(n)?'压缩包':'其他';
const starred=id=>(S.stars[S.me]||[]).includes(id);
const pinned=sec=>(S.pins[S.me]||[]).includes(sec);
const edits=it=>it.hist.filter((h,i)=>!(i===0&&h.w==='添加'));
const seenAll=()=>S.items.filter(i=>!i.del&&(member()||i.vis==='public'));
const seen=()=>S.items.filter(i=>!i.del&&i.sec!=='inbox'&&(member()||i.vis==='public'));
const ALSO_SECS=['field','clues','cases','law','gaps','plans'];
const isWaterSite=i=>!!i&&!i.del&&i.sec==='files'&&Array.isArray(i.tags)&&i.tags.includes('适宜放生水域');
function inSec(i,sec){
  if(!i||i.del)return false;
  if(sec==='files')return i.sec==='files'&&!isWaterSite(i);
  if(sec==='cols')return i.sec==='cols'||(Array.isArray(i.cols)&&i.cols.length>0);
  return i.sec===sec||(ALSO_SECS.includes(sec)&&Array.isArray(i.ex&&i.ex.also)&&i.ex.also.includes(sec));
}
const actions=it=>[{t:'add',by:it.by,at:it.at,w:'添加'},...edits(it).map(h=>({t:'edit',by:h.by,at:h.at,w:h.w})),...it.cmts.map(c=>({t:'cmt',by:c.by,at:c.at,w:'留言：'+c.t})),...it.notes.flatMap(n=>[{t:'cmt',by:n.by,at:n.at,w:'划线'+n.k+'：'+n.t},...n.rep.map(r=>({t:'cmt',by:r.by,at:r.at,w:'回复划线：'+r.t}))])];
const ACT={add:'添加',edit:'修改',cmt:'留言',del:'删除'};
const lastEd=it=>it.ed||it.at;
/* 自动摘要：在浏览器里从正文挑最有代表性的一两句，不联网、不花钱 */
const AUTOSUM={};
function autoSum(body,max=90){
  const t=String(body||'').replace(/\r/g,'').replace(/^#+\s.*$/gm,'').replace(/[*_`>|]/g,'').trim();if(!t)return'';
  const sents=t.split(/\n+/).flatMap(l=>l.match(/[^。！？!?；;]+[。！？!?；;]?/g)||[]).map(x=>x.replace(/^[\s\-•·0-9０-９一二三四五六七八九十、.（）()]+/,'').trim()).filter(x=>x.length>=6);
  if(!sents.length)return t.slice(0,max);if(t.length<=max)return t.replace(/\s+/g,' ');
  const grams=x=>{const g=[],c=x.replace(/[^\p{L}\p{N}]/gu,'');for(let i=0;i<c.length-1;i++)g.push(c.slice(i,i+2));return g};
  const tf={};sents.forEach(x=>new Set(grams(x)).forEach(g=>tf[g]=(tf[g]||0)+1));
  const sc=sents.map((x,i)=>{const g=grams(x);if(!g.length)return -1;const v=g.reduce((a,k)=>a+(tf[k]>1?Math.log(1+tf[k]):0),0)/Math.sqrt(g.length);return v+(i===0?1.2:i<3?.4:0)-(x.length>120?.6:0)});
  const order=sc.map((v,i)=>[v,i]).sort((a,b)=>b[0]-a[0]);let pick=[],len=0;
  for(const [,i] of order){const L=sents[i].length;if(pick.length&&len+L>max)continue;pick.push(i);len+=L;if(len>=max*.6||pick.length>=2)break}
  let out=pick.sort((a,b)=>a-b).map(i=>sents[i]).join(' ');if(out.length>max)out=out.slice(0,max-1)+'…';return out}
const sumOf=it=>{if(it.sum)return it.sum;const b=String(it.body||'');let h=0;for(let i=0;i<b.length;i++)h=(h*31+b.charCodeAt(i))|0;const k=it.id+':'+b.length+':'+h;if(!(k in AUTOSUM))AUTOSUM[k]=autoSum(it.body);return AUTOSUM[k]};
/* 附件全文：正式版只在搜索时去数据库查，查到的条目在这里补上关键词 */
function ftExtra(it){return ''}
const plc=i=>String(i.place||(i.ex&&i.ex.site)||'').trim();
const text=it=>[it.title,it.sum,it.body,it.src,it.place,it.topic,...it.tags,...Object.entries(it.ex||{}).map(([k,v])=>k==='cases'&&Array.isArray(v)?(S.cases||[]).filter(c=>v.includes(c.id)).map(c=>caseNames(c).join(' ')).join(' '):v),...it.files.map(f=>f.name+' '+(f.txt||'')),ftExtra(it),...it.cmts.map(c=>c.t),...it.notes.map(n=>n.t),author(it)].join(' ').toLowerCase();

function navHTML(){
  const mem=member(),cnts={},plSet=new Set();let selN=0,delN=0,tdyN=0;
  for(const i of S.items){
    if(i.del){delN++;continue}
    if(i.sec==='inbox'&&i.id>0){tdyN++;continue}
    if(!mem&&i.vis!=='public')continue;
    if(!(i.sec==='files'&&isWaterSite(i)))cnts[i.sec]=(cnts[i.sec]||0)+1;
    if(i.sec!=='cols'&&Array.isArray(i.cols)&&i.cols.length)cnts.cols=(cnts.cols||0)+1;
    if(Array.isArray(i.ex&&i.ex.also))i.ex.also.forEach(a=>{if(a!==i.sec&&ALSO_SECS.includes(a))cnts[a]=(cnts[a]||0)+1});
    if(S.sel[i.id])selN++;
    if(i.sec==='timeline'||isWaterSite(i)){const p=plc(i);if(p)plSet.add(typeof plAlias==='function'?plAlias(p):p)}
  }
  const cnt=id=>cnts[id]||0;
  const secBtn=s=>`<button data-p="${s.id}" aria-current="${S.page===s.id}">${s.n}<span>${cnt(s.id)}</span></button>`;
  const blkBody=bi=>{
    if(bi===1){
      const byId=id=>SEC[id]?secBtn(SEC[id]):'';
      return byId('people')+byId('species')+byId('timeline')+byId('calendar')
        +`<button data-p="map" aria-current="${S.page==='map'}">地点视图<span>${plSet.size}</span></button>`
        +`<button data-p="anjian" aria-current="${S.page==='anjian'}">案件<span>${(S.cases||[]).length||''}</span></button>`
        +`<button data-p="board" aria-current="${S.page==='board'}">线索板<span>${boardLinks().length} 根线</span></button>`;
    }
    if(bi===3)return SECS.filter(s=>s.b===3).map(secBtn).join('')+`<button data-p="report" aria-current="${S.page==='report'}">生成报告<span>${selN||''}</span></button>`;
    if(bi===4)return (mem?`<button data-p="trash" aria-current="${S.page==='trash'}">回收站<span>${delN}</span></button>`:'')
      +`<button data-p="backup" aria-current="${S.page==='backup'}">导入导出与备份</button><button data-p="settings" aria-current="${S.page==='settings'}">设置</button>`
      +SECS.filter(s=>s.b===4).map(secBtn).join('');
    return SECS.filter(s=>s.b===bi).map(secBtn).join('');
  };
  return `<div class="brand"><img src="img/icon-180.png" alt=""><div><b>小鸟重案组</b><small>上海放生调查</small></div></div>
  <button data-p="home" aria-current="${S.page==='home'}">首页</button>
  <button data-p="log" aria-current="${S.page==='log'}">动态<span>谁做了什么</span></button>
  ${mem?`<button data-p="tidy" aria-current="${S.page==='tidy'}">待整理<span>${tdyN||''}</span></button>`:''}
  <button data-p="core" aria-current="${S.page==='core'}">★ 核心精选<span>${typeof coreTagCount==='function'?coreTagCount():''}</span></button>
  ${mem&&(S.pins[S.me]||[]).length?`<h3 style="font-size:13px;color:var(--sideblk);margin:12px 10px 2px">我置顶的</h3>`+(S.pins[S.me]||[]).filter(x=>SEC[x]).map(x=>`<button data-p="${x}" aria-current="${S.page===x}">★ ${SEC[x].n}</button>`).join(''):''}
  ${VIEWMODE==='mod'&&typeof modNavHTML==='function'?modNavHTML({mem,delN,mapN:plSet.size}):`<div class="modh modh-sec">${typeof modViewLink==='function'?modViewLink():''}</div>`+BLOCKS.map((b,bi)=>`<h3><button class="blk" data-blk="${bi}" aria-expanded="${!S.fold[bi]}">${S.fold[bi]?'▸':'▾'} ${b}</button></h3>`+(S.fold[bi]?'':blkBody(bi))).join('')}`;
}

function filtered(sec){
  const q=S.q.trim().toLowerCase();
  let a=seen().filter(i=>inSec(i,sec));
  if(sec==='cols'&&S.col)a=a.filter(i=>(i.cols||[]).includes(S.col));
  if(sec==='contacts'&&S.ctab)a=a.filter(i=>ctHas(i,S.ctab));
  if(q)a=a.filter(i=>text(i).includes(q));
  if(S.topic&&SEC[sec].b===0)a=a.filter(i=>i.topic===S.topic);
  if(S.place)a=a.filter(i=>plc(i)===S.place);
  a=fxApply(a);
  if(sec==='timeline'&&S.stF)a=a.filter(i=>stMatch(i,S.stF));
  if(S.from)a=a.filter(i=>(i.d2||i.d1||i.at.slice(0,10))>=S.from);
  if(S.to)a=a.filter(i=>(i.d1||i.at.slice(0,10))<=S.to);
  if(S.mem.length||S.act.length)a=a.filter(i=>actions(i).some(x=>(!S.mem.length||S.mem.includes(x.by))&&(!S.act.length||S.act.includes(x.t))&&!(S.mem.length&&isAnonBy(x.by,i))));
  if(S.mcore)a=a.filter(i=>(i.tags||[]).includes('核心'));
  if(S.m3d)a=a.filter(i=>(i.tags||[]).includes('侦探室物证'));
  const f={pnew:(x,y)=>y.at.localeCompare(x.at),pold:(x,y)=>x.at.localeCompare(y.at),enew:(x,y)=>lastEd(y).localeCompare(lastEd(x)),eold:(x,y)=>lastEd(x).localeCompare(lastEd(y)),dnew:(x,y)=>(y.d1||'').localeCompare(x.d1||'')}[S.sort]||((x,y)=>y.at.localeCompare(x.at));
  /* 和 6 大板块一致：带「核心」标签的条目在当前栏目自动置顶 */
  const core=i=>(i.tags||[]).includes('核心')?0:1;
  if(sec==='calendar'&&S.sort==='pnew')return a.sort((x,y)=>core(x)-core(y)||(x.d1||'').localeCompare(y.d1||''));
  return a.sort((x,y)=>core(x)-core(y)||f(x,y));
}
/* 链接检查结果：每周自动查一次原始来源还能不能打开 */
const firstUrl=s=>((String(s||'').match(/https?:\/\/[^\s<>"'，。；、）)】]+/i))||[''])[0];
const srcHTML=s=>String(s||'').split('\n').map(l=>l.split(/(https?:\/\/[^\s<>"'，。；、）)】]+)/gi).map(p=>/^https?:\/\//i.test(p)?`<a href="${esc(p)}" target="_blank" rel="noopener noreferrer">${esc(p)}</a>`:esc(p)).join('')).join('<br>');
function linkBadge(it){const l=(S.linkSt||{})[it.id];if(!l||l.url!==String(it.src||'').trim().split(/\s+/)[0])return '';
  if(l.st==='dead')return `<div class="small" style="color:var(--acc);margin-top:4px">⚠ 链接可能失效了：${esc(l.note)}（${esc(String(l.at).slice(0,10))} 查的）${it.snap?'。还好有网页存档。':'。如果还能打开，记得存一份网页存档。'}</div>`;
  if(l.st==='unsure')return `<div class="small" style="margin-top:4px">${esc(String(l.at).slice(0,10))} 自动检查没打开：${esc(l.note)}</div>`;return ''}
const tagsHTML=(it,s)=>{const seen1=new Set(),out=[];const add=(t,c='tag')=>{t=String(t||'').trim();if(!t||seen1.has(t))return;seen1.add(t);out.push(`<span class="${c}">${esc(t)}</span>`)};if((S.linkSt||{})[it.id]&&S.linkSt[it.id].st==='dead'&&S.linkSt[it.id].url===String(it.src||'').trim().split(/\s+/)[0])out.push('<span class="tag" title="原始来源的网页可能已经失效">链接失效？</span>');if(it.id<0)out.push('<span class="tag" style="background:var(--acc);color:#fff;border-color:var(--acc)" title="现在没网，存在这台设备上，有网自动上传">等网上传</span>');if(it.vis==='public')out.push(visB('public'));if(it.topic&&s.b===0)add(it.topic,'tag tpk');(it.cols||[]).forEach(c=>add(c,'tag tpk'));const rest=sortTags(it.sec,(it.tags||[]).filter(t=>!seen1.has(String(t).trim())));rest.slice(0,3).forEach(t=>add(t));if(rest.length>3)out.push(`<span class="tag more">+${rest.length-3}</span>`);return out.length?`<div class="tgs">${out.join('')}</div>`:''};
const visB=v=>v==='group'?'<span class="vis g">只给组内</span>':'<span class="vis p">公开</span>';
const exVal=(k,v)=>k==='priv'?(member()?(v||'无'):'（只给组内看）'):k==='done'?(v?'已完成':'未完成'):v;

const nf=n=>n.f||'body';
const FLBL=(it,f)=>f==='body'?'':f==='sum'?'摘要':f.startsWith('ex:')?((SEC[it.sec].ex.find(([k])=>'ex:'+k===f)||[])[1]||''):'';
const hlOK=k=>!['priv','done','col','folder'].includes(k);
/* 显示时把 # 标题、**粗体** 变成真的样子；符号只是藏起来，原文一个字不改，划线位置不受影响 */
function mdRanges(b){const R=[];let m;
  const reH=/^(#{1,6})[ \t]+(.*)$/gm;while((m=reH.exec(b))){const st=m.index,pre=m[0].length-m[2].length;R.push({s:st,e:st+pre,k:'mdm'});R.push({s:st+pre,e:st+m[0].length,k:'h'+Math.min(m[1].length,4)})}
  const reB=/\*\*([^*\n]+?)\*\*/g;while((m=reB.exec(b))){const st=m.index,en=st+m[0].length;R.push({s:st,e:st+2,k:'mdm'});R.push({s:en-2,e:en,k:'mdm'});R.push({s:st+2,e:en-2,k:'b'})}
  return R}
function hl(it,f,b){b=String(b||'');const vis=it.notes.filter(n=>nf(n)===f&&(memOK(n.by,it)||n.rep.some(x=>memOK(x.by,it))));
  const marks=[];if(!S.hideHL){let c=0;vis.filter(n=>n.s>=0&&b.slice(n.s,n.e)===n.q).sort((x,y)=>x.s-y.s).forEach(n=>{if(n.s<c)return;marks.push(n);c=n.e})}
  const md=mdRanges(b),cut=new Set([0,b.length]);md.forEach(r=>{cut.add(r.s);cut.add(r.e)});marks.forEach(n=>{cut.add(n.s);cut.add(n.e)});
  const pts=[...cut].filter(x=>x>=0&&x<=b.length).sort((x,y)=>x-y);let h='';
  for(let k=0;k<pts.length-1;k++){const a=pts[k],z=pts[k+1];if(a>=z)continue;let seg=esc(b.slice(a,z));
    const on=md.filter(r=>r.s<=a&&r.e>=z);
    if(on.some(r=>r.k==='mdm'))seg=`<span class="mdm">${seg}</span>`;
    else{if(on.some(r=>r.k==='b'))seg=`<b>${seg}</b>`;const hh=on.find(r=>r.k[0]==='h');if(hh)seg=`<span class="md${hh.k}">${seg}</span>`}
    const n=marks.find(x=>x.s<=a&&x.e>=z);if(n)seg=`<mark data-note="${it.id}:${n.id}" style="box-shadow:inset 0 -3px 0 ${pc(isAnonBy(n.by,it)?'':n.by)}" title="${esc(anm(n.by,it)+'：'+n.t)}">${seg}</mark>`;
    h+=seg}
  return h}
function bodyHTML(it){
  const b=it.body;
  const vis=it.notes.filter(n=>memOK(n.by,it)||n.rep.some(x=>memOK(x.by,it)));
  const fold=needFold(b),full=!!(S.full&&S.full[it.id]),cut=fold&&!full?foldCut(b,foldLim()):b.length;
  const h=hl(it,'body',cut<b.length?b.slice(0,cut):b);
  const lbl=SEC[it.sec].bodyLabel;
  return `${b?`<div>${lbl?`<div class="sec">${lbl}</div>`:''}<div class="txt btxt${cut<b.length?' folded':''}" data-body="${it.id}">${h}</div>${fold?`<button type="button" class="exp bmore${full?' bstick':''}" data-full="${it.id}">${full?'▲ 收起正文':'详细内容（全文 '+b.length+' 字）'}</button>`:''}`:'<div>'}
  <div class="hlbar" style="margin-top:6px">${member()?'<span>选中任何一段文字（正文、摘要、下面的字段都行），就能划线写备注。</span>':''}${S.mem.length?`<span>只显示 ${S.mem.map(nm).map(esc).join('、')} 的划线</span>`:''}${it.notes.length?`<button class="exp" data-hidehl="1">${S.hideHL?'显示划线':'隐藏划线'}</button>`:''}</div></div>
  ${vis.length?`<div><div class="sec">划线备注 ${vis.length} 条${vis.length<it.notes.length?`（另有 ${it.notes.length-vis.length} 条被筛选隐藏）`:''}</div><div class="notes">${vis.slice().sort((x,y)=>x.s-y.s).map(n=>`<div class="note" id="note-${it.id}-${n.id}">${FLBL(it,nf(n))?`<span class="small">在「${esc(FLBL(it,nf(n)))}」上：</span>`:''}<q data-jn="${it.id}:${n.id}" role="button" tabindex="0" title="跳到原文这一处">${esc(n.q)}</q><span class="k">${esc(n.k)}</span>${adot(n.by,it)}<b>${esc(anm(n.by,it))}</b> <span class="small">${esc(n.at)}</span>${member()&&(n.by===S.me||ADMIN.includes(S.me))?`<span style="float:right">${n.by===S.me?`<button class="exp" type="button" data-ne="${it.id}:${n.id}">修改</button> `:''}<button class="exp" type="button" data-dn="${it.id}:${n.id}">删除</button></span>`:''}<div>${mt(n.t)}</div>${n.rep.filter(x=>memOK(x.by,it)).map(r=>`<div class="rep">${adot(r.by,it)}<b>${esc(anm(r.by,it))}</b> <span class="small">${esc(r.at)}</span><div>${mt(r.t)}</div></div>`).join('')}${member()?`<form class="cin" data-rp="${it.id}:${n.id}" style="margin-top:6px"><input type="text" id="rp-${it.id}-${n.id}" placeholder="回复这条划线，可以 @名字" aria-label="回复划线"><button class="btn ghost">回复</button></form>`:''}</div>`).join('')}</div></div>`:''}`;
}

function itemHTML(it){
  const s=SEC[it.sec],o=S.open[it.id];
  /* 案卷夹卡片：左上角栏目抽签，右上角回形针（收藏），底边右侧档案袋口袋（下载附件），修改删除收进底栏的“···” */
  const days=it.sec==='calendar'&&it.d1?(()=>{const d=Math.round((new Date(it.d1+'T12:00')-new Date(today()+'T12:00'))/864e5);return Number.isFinite(d)?(d>0?'还有 '+d+' 天':d===0?'就是今天':'已过 '+(-d)+' 天'):''})():'';
  const no=it.id>0?'No.'+String(it.id).padStart(4,'0'):'待上传';
  const nc=it.cmts.filter(c=>memOK(c.by,it)).length,nn=it.notes.filter(n=>memOK(n.by,it)||(n.rep||[]).some(x=>memOK(x.by,it))).length;
  const cnt=[nc?'留言 '+nc:'',nn?'划线 '+nn:''].filter(Boolean).join(' · ');
  const meta=[esc(author(it)),esc(it.d1?(it.d1+(it.d2&&it.d2!==it.d1?' 至 '+it.d2:'')):it.at.slice(0,10)),plc(it)?esc(plc(it)):'',cnt].filter(Boolean).join(' · ');
  const menu=[`<button type="button" data-tog="${it.id}">${o?'收起详情':'展开详情'}</button>`,member()&&it.sec==='todo'?`<button type="button" data-done="${it.id}">${it.ex.done?'标为未完成':'标为完成'}</button>`:'',it.sec==='law'&&it.body?`<button type="button" data-cite="${it.id}">复制引用</button>`:'',it.id>0?`<button type="button" data-link="${it.id}">复制网址</button>`:'',member()?`<button type="button" data-edit="${it.id}">修改</button>${ADMIN.includes(S.me)&&it.id>0?`<button type="button" data-mv="${it.id}">移到别的栏目</button>`:''}${canMng(it)?`<button type="button" class="dang" data-del="${it.id}">删除</button>`:''}`:''].join('');
  const nf=it.files.length;
  const xref=SEC[S.page]&&S.page!==it.sec&&!isWaterSite(it);
  /* 核心精选简报页：顶部标签改成「编号 · 地区」，其余卡片逻辑完全复用 */
  const corePageTab=S.page==='core';
  const coreReg=corePageTab?String(plc(it)||(it.ex&&it.ex.region)||'').trim():'';
  const tabTxt=corePageTab?`${no}${coreReg?' · '+esc(coreReg):''}`:`${esc(isWaterSite(it)?'适宜放生水域':s.n)} · ${no}${xref?' · 跨栏目引用':''}`;
  return `<article class="item ac${nf?' hasdl':''}${o?' open':''}" data-id="${it.id}"><div class="ac-tab">${typeof evBadgeHTML==='function'?evBadgeHTML(it):''}${tabTxt}</div><div class="ihead ac-hd">
  <div class="ac-r1"><button class="ttl" data-tog="${it.id}" aria-expanded="${!!o}">${it.sec==='todo'?(it.ex.done?'✓ ':'○ '):''}${esc(it.title)}</button>${days?`<span class="ac-stamp">${days}</span>`:''}${member()?`<button class="ac-clip${starred(it.id)?' on':''}" data-star="${it.id}" aria-pressed="${starred(it.id)}" title="${starred(it.id)?'已收藏，点一下取消':'别上回形针＝收藏'}" aria-label="收藏"><svg viewBox="0 0 26 52" aria-hidden="true"><path d="M9 40V12a5 5 0 0 1 10 0v26a8 8 0 0 1-16 0V16"/></svg></button>`:''}</div>
  ${typeof coreBarHTML==='function'?coreBarHTML(it):''}
  ${it.sum?`<div class="sum" data-body="${it.id}" data-f="sum">${hl(it,'sum',it.sum)}</div>`:(sumOf(it)?`<div class="sum"><span class="small" title="没写摘要，从正文自动挑的句子">自动摘要：</span>${esc(sumOf(it))}</div>`:'')}
  <div class="ac-ft">${tagsHTML(it,s)}<span class="ac-sp"></span><span class="ac-meta">${meta}</span>${menu?`<details class="imenu"><summary class="ac-more" title="更多" aria-label="更多操作">···</summary><div class="imenu-pop">${menu}</div></details>`:''}</div></div>
  ${nf?`<button class="ac-dl" data-vw="${it.id}:0" title="${nf===1?'打开 '+esc(it.files[0].name):'打开附件（'+nf+' 个），也能下载'}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 19.5h14"/></svg>附件${nf>1?' ×'+nf:''}</button>`:''}
  ${o?`<div class="ibody">
   ${it.lang&&it.lang!=='zh'&&it.body?`<div><button class="btn ghost" data-tr="${it.id}">${S.tr[it.id]?'收起翻译':'翻译成中文'}</button>${S.tr[it.id]?`<div class="note" style="margin-top:8px"><div class="small">机器翻译，引用时以原文为准</div><div class="txt">${esc(it.tr||'')}</div></div>`:''}</div>`:''}
   ${it.sec==='law'&&it.body?`<div><button class="btn ghost" data-cite="${it.id}">复制引用</button></div>`:''}
   <dl>${s.ex.map(([k,l])=>it.ex[k]!==undefined&&(it.ex[k]||k==='done')?`<dt>${l}</dt>${hlOK(k)?`<dd class="txt" data-body="${it.id}" data-f="ex:${k}">${hl(it,'ex:'+k,it.ex[k])}</dd>`:`<dd class="txt">${esc(exVal(k,it.ex[k]))}</dd>`}`:'').join('')}</dl>
   ${bodyHTML(it)}
   <dl><dt>原始来源</dt><dd>${it.src?srcHTML(it.src)+linkBadge(it):'（没填）'}</dd>${it.snap||firstUrl(it.src)?`<dt>网页存档</dt><dd>${SNAPPING.has(it.id)?'正在存……':it.snap?`${esc(it.snap.kind)}，${esc(it.snap.at)} ${it.snap.a?`<button class="exp" data-snap="${it.id}">看存档</button>`:''} <button class="exp" data-snapnow="${it.id}">重新存</button>`:`还没有存档 <button class="exp" data-snapnow="${it.id}">存一份</button>`}</dd>`:''}
   <dt>添加</dt><dd>${esc(author(it))}，${esc(it.at)}</dd>${it.ed?`<dt>最后修改</dt><dd>${esc(it.ed)}</dd>`:''}
   ${it.tags.length?`<dt>标签</dt><dd>${it.tags.map(esc).join('、')}</dd>`:''}</dl>
   ${it.sec==='species'?(()=>{const ev=seen().filter(i=>i.sec==='timeline'&&(i.ex.species||'').includes(it.title));const mine=ev.map(i=>spRows(i).filter(x=>x.n===it.title||(x.n||'').includes(it.title))),cs=mine.flat().filter(x=>Number.isFinite(x.c)),tot=cs.reduce((n,x)=>n+x.c,0),un=[...new Set(cs.map(x=>x.u||'只'))].join('/')||'只',unk=mine.filter(r=>!r.some(x=>Number.isFinite(x.c))).length;return `<div><div class="sec">放生记录里出现过 ${ev.length} 次${cs.length?`，这个物种已知一共约 ${tot.toLocaleString()} ${un}`:''}${unk?`（其中 ${unk} 次没写这个物种单独的数量）`:''}</div>${ev.length?`<ul style="margin:0;padding-left:18px">${ev.map(i=>`<li>${esc(i.d1)} ${esc(i.title)}</li>`).join('')}</ul>`:'<div class="small">还没出现在放生记录里</div>'}</div>`})():''}
   ${(()=>{const rel=[...new Set([...it.links,...seen().filter(x=>x.links.includes(it.id)).map(x=>x.id)])].map(find).filter(x=>x&&!x.del&&(member()||x.vis==='public'));const RN=6,all=!!(S.relAll&&S.relAll[it.id]),shown=all||rel.length<=RN+2?rel:rel.slice(0,RN);return rel.length?`<div><div class="sec">相关资料 ${rel.length} 条</div><div class="chips">${shown.map(x=>`<button data-goto="${x.id}">${esc(SEC[x.sec].n)} · ${esc(x.title)}</button>`).join('')}${shown.length<rel.length||all&&rel.length>RN+2?`<button type="button" class="exp" data-relall="${it.id}">${all?'收起':'还有 '+(rel.length-shown.length)+' 条，全部显示'}</button>`:''}</div><div class="small" style="margin-top:4px">包括这条关联的，和关联到这条的</div></div>`:''})()}
   ${it.files.length?`<div><div class="sec">附件 ${it.files.length} 个</div><div style="display:grid;gap:6px">${it.files.map((f,fi)=>`<div class="file"><div class="row"><span><button type="button" class="fname-b" data-vw="${it.id}:${fi}" title="在 app 里打开">${esc(f.name)}</button> · ${KIND(f.name)} · ${esc(f.vers[0].s)} · ${esc(anm(f.vers[0].by,it))} ${esc(f.vers[0].at.slice(0,10))}${f.clean?' · 已去掉拍摄位置':''}${f.txtst==='ok'?' · 可搜全文':f.txtst==='scan'?' · 扫描版，搜不到里面的字':''}${f.blur?' · 已模糊人脸':''}${f.cap?`<br>${esc(f.cap)}`:''}</span><span class="fbtns"><button type="button" class="btn lineb" data-vw="${it.id}:${fi}">打开</button><button type="button" class="btn ghost" data-dlf="${it.id}:${fi}">下载</button></span>${member()?`<label class="btn lineb" style="display:inline-flex;align-items:center;min-height:36px;font-size:13px">上传新版本<input type="file" hidden data-nv="${it.id}:${fi}"></label>`:''}</div>${f.vers.length>1?`<details><summary>旧版本 ${f.vers.length-1} 个</summary><ul>${f.vers.slice(1).map(v=>`<li>${esc(v.s)} · ${esc(anm(v.by,it))} · ${esc(v.at)}</li>`).join('')}</ul></details>`:''}</div>`).join('')}</div></div>`:''}
   <div><div class="sec">感想和留言</div><div style="display:grid;gap:6px">${it.cmts.filter(c=>memOK(c.by,it)).map(c=>`<div class="cm">${adot(c.by,it)}<b>${esc(anm(c.by,it))}</b><span>${esc(c.at)}${c.ed?' · 改过':''}</span>${member()&&(c.by===S.me||ADMIN.includes(S.me))?`<span style="float:right">${c.by===S.me?`<button class="exp" type="button" data-ce="${it.id}:${c.id}">修改</button> `:''}<button class="exp" type="button" data-cd="${it.id}:${c.id}">删除</button></span>`:''}<div>${mt(c.t)}</div></div>`).join('')||`<div class="small">${S.mem.length&&it.cmts.length?'筛选的成员没有留言':'还没有留言'}</div>`}</div>
   ${member()?`<form class="cin" data-cm="${it.id}" style="margin-top:6px"><input type="text" id="cm-${it.id}" placeholder="写感想或评价，@名字 可以提醒组员" aria-label="写留言"><button class="btn acc">发送</button></form>`:''}</div>
   ${edits(it).length?`<details ${S.mem.length?'open':''}><summary class="small">修改记录 ${edits(it).length} 条${S.mem.length?'（颜色区分每个人，没选的人变淡）':''}</summary><ul class="hist">${edits(it).slice().reverse().map(h=>`<li style="border-left:3px solid ${pc(isAnonBy(h.by,it)?'':h.by)};margin-left:-2px;${memOK(h.by,it)?'':'opacity:.35'}">${adot(h.by,it)}${esc(anm(h.by,it))} ${esc(h.w)}<div class="t">${esc(h.at)}</div></li>`).join('')}</ul></details>`:'<div class="small">还没有人修改过</div>'}
   ${member()?`<div style="display:flex;gap:8px;flex-wrap:wrap">${it.sec==='todo'?`<button class="btn ghost" data-done="${it.id}">${it.ex.done?'标为未完成':'标为完成'}</button>`:''}<button class="btn lineb" data-edit="${it.id}">修改</button>${it.id>0?`<button class="btn ghost" data-vers="${it.id}">旧版本</button>`:''}${canMng(it)?`<button class="btn ghost" data-del="${it.id}">删除</button>`:''}</div>`:''}
  </div>`:''}</article>`;
}

function filtersHTML(sec){
  const n=(S.place?1:0)+(S.from?1:0)+(S.to?1:0)+(S.topic?1:0)+S.mem.length+S.act.length+fxCount();
  const moreN=(S.from?1:0)+(S.to?1:0)+S.mem.length+S.act.length;
  const tp=SEC[sec].b===0;
  return `<details class="fold" id="fold" ${n||S.fopen?'open':''}><summary>筛选：${tp?'主题、':''}案件、标签、地点、日期、成员、动作${n?`（已选 ${n} 项）`:''}</summary>
  <div class="fxbody">
  ${tp?`<div class="small" style="margin-bottom:4px">主题</div><div class="chips" style="margin-bottom:8px">${['',...TOPICS].map(t=>`<button data-topic="${t}" aria-pressed="${S.topic===t}">${t||'全部主题'}</button>`).join('')}</div>`:''}
  ${fxRows(sec)}
  <details class="fxmore" id="fmore" ${S.fmore?'open':''}><summary>更多筛选（日期 / 成员 / 动作）${moreN?`<span class="fdot" title="已选 ${moreN} 项">${moreN}</span>`:''} <span class="far">▾</span></summary>
    <div class="fgrid"><label>日期从<input type="date" id="fFrom" value="${esc(S.from)}"></label><label>日期到<input type="date" id="fTo" value="${esc(S.to)}"></label></div>
    <div class="fxmore-h"><span class="small">成员</span><span class="fq" title="点一下只看：只显示他们添加、修改或留言过的条目；再点一下排除；第三下取消" aria-label="点一下只看：只显示他们添加、修改或留言过的条目；再点一下排除；第三下取消">?</span></div><div class="chips">${Object.keys(S.people).map(k=>{const x=fxOf('mem',k)<0;return `<button data-mem="${k}" aria-pressed="${S.mem.includes(k)}" class="${x?'fxno':''}">${S.mem.includes(k)?'✓ ':x?'✕ ':''}${dot(k)}${esc(nm(k))}</button>`}).join('')}</div>
    <div class="small" style="margin:8px 0 4px">只看这些动作（可多选）</div><div class="chips">${Object.entries(ACT).filter(([k])=>k!=='del').map(([k,v])=>`<button data-act="${k}" aria-pressed="${S.act.includes(k)}">${v}</button>`).join('')}</div>
  </details>
  ${n?`<div class="fxclear"><button type="button" class="exp" data-clear="1">清除筛选</button></div>`:''}
  </div></details>`;
}

const citeOf=it=>{const st=(it.ex.statute||'').trim(),ar=(it.ex.article||'').trim(),body=(it.body||'').replace(/\s+/g,' ').trim();const q=body.length>300?body.slice(0,300)+'……':body;return (st?`《${st.replace(/^《|》$/g,'')}》`:`《${it.title}》`)+(ar?ar:'')+(q?`：「${q}」`:'')};
const LAWQ={flk:['国家法律法规数据库',q=>q?'https://cn.bing.com/search?q='+encodeURIComponent('site:flk.npc.gov.cn '+q):'https://flk.npc.gov.cn/'],gjgzk:['国家规章库',q=>'https://www.gov.cn/zhengce/xxgk/gjgzk/index.htm?searchWord='+encodeURIComponent(q||'')],gov:['政府网站文件',q=>'https://cn.bing.com/search?q='+encodeURIComponent('site:gov.cn '+(q||'放生 管理'))],sh:['上海本地法规',q=>'https://cn.bing.com/search?q='+encodeURIComponent('site:sh.gov.cn '+(q||'放生'))]};
function lawSearch(q){q=(q||'').trim();const hit=q?seen().filter(i=>(inSec(i,'law')||inSec(i,'gaps'))&&[i.title,i.body,i.ex.statute,i.ex.article,(i.tags||[]).join(' ')].join(' ').toLowerCase().includes(q.toLowerCase())).slice(0,20):[];
  sheet(q?'一起搜「'+q+'」':'一起搜法条',`${q?'':'<p class="small" style="margin:0">先在本页搜索框打关键词，再点“一起搜”。</p>'}<div class="sec">去这些网站搜（新窗口打开，已带上关键词）</div><div class="chips">${Object.entries(LAWQ).map(([k,[n,f]])=>`<a class="btn lineb" style="display:inline-flex;gap:6px;min-height:38px;text-decoration:none" href="${esc(f(q))}" target="_blank" rel="noopener noreferrer">${n}<span>↗</span></a>`).join('')}</div><p class="small" style="margin:6px 0 0">国家法律法规数据库要在它自己的搜索框里再粘贴一次，<span id="lawCp">${q?'关键词正在复制……':''}</span>找到后点“+ 添加”把原文贴进「法律条文」，就能划线写意见。</p>${q?`<div class="sec" style="margin-top:12px">组里已经有的（${hit.length}）</div>${hit.length?`<div class="pick">${hit.map(i=>`<button data-goto="${i.id}"><b>${esc(i.title)}</b><span>${esc(SEC[i.sec].n)}${i.ex.statute?' · '+esc(i.ex.statute):''}</span></button>`).join('')}</div>`:'<p class="small" style="margin:0">组里还没有相关的。</p>'}`:''}`,'');
  if(q){const say=t=>{const e=document.getElementById('lawCp');if(e)e.textContent=t};const fail=()=>say('这台设备没能自动复制，请手动复制关键词「'+q+'」。');
    try{if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(q).then(()=>say('关键词已经复制好了。'),fail);else fail()}catch(e){fail()}}}
