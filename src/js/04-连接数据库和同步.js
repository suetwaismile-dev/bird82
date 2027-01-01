/* ===== 连接数据库 ===== */
/* 扩展点：各功能往这里挂（页面画完以后、设置页、导入与备份页、资料整理好以后），不再一层层套 */
const HOOK={afterRender:[],settings:[],backup:[],afterBuild:[]};
/* 附件抽出来的字（txt）很大，打开时不下载，只在搜索时去数据库查 */
const FILE_COLS='id,item_id,name,cap,clean,blur,vers,author,created_at';
/* ===================== 正式版：连上数据库 ===================== */
const CFG=window.BIRD82;
const sb=supabase.createClient(CFG.url,CFG.key);
let SESSION=null,ME=null,LOADED=false;
const fmt=ts=>{if(!ts)return'';const d=new Date(ts);return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`};
const exNoPriv=it=>{const e={...(it.ex||{})};delete e.priv;return e};
const privOf=it=>it.ex&&it.ex.priv?{priv:it.ex.priv}:{};
const rowOf=it=>({sec:it.sec,title:it.title,summary:it.sum||'',body:it.body||'',src:it.src||'',place:it.place||'',d1:it.d1||'',d2:it.d2||'',topic:it.topic||'',lang:it.lang||'zh',vis:it.vis,anon:!!it.anon,cols:it.cols||[],tags:it.tags||[],links:it.links||[],ex:exNoPriv(it),snap:it.snap||null});
const fileRow=f=>({name:f.name,cap:f.cap||'',clean:!!f.clean,blur:!!f.blur,vers:f.vers.map(v=>({a:v.a,s:v.s,n:v.n||0,at:v.at,by:v.by}))});
async function fetchAll(t,key='id',cols='*'){let out=[];for(let f=0;;f+=1000){const {data,error}=await sb.from(t).select(cols).order(key).range(f,f+999);if(error)throw error;out=out.concat(data||[]);if(!data||data.length<1000)break}return out}
/* 资料先放在内存（RAW），再整理成页面用的样子；也存一份在浏览器里，下次打开先显示 */
let RAW=null;
async function fetchRaw(){
  const mem=!!ME;
  const [profiles,items,files,comments]=await Promise.all([fetchAll('profiles'),fetchAll('items'),fetchAll('files','id',FILE_COLS+',txtst').catch(()=>fetchAll('files','id',FILE_COLS)),fetchAll('comments')]);
  const [priv,notes,hist,lists,prefs]=mem?await Promise.all([fetchAll('item_private','item_id'),fetchAll('notes'),fetchAll('history'),sb.from('app_lists').select('*'),sb.from('user_prefs').select('*').eq('id',ME.id).maybeSingle()]):[[],[],[],{data:[]},{data:null}];
  let boards=null,pins=null;
  if(mem){const [bR,pR]=await Promise.all([sb.from('boards').select('*').order('id'),sb.from('board_pins').select('*')]);if(!bR.error&&!pR.error){boards=bR.data||[];pins=pR.data||[]}}
  let lk={data:[],error:null};
  if(mem){try{lk={data:await fetchAll('link_status','item_id','item_id,url,st,note,checked_at'),error:null}}catch(e){lk.error=e}}
  return {links:lk.error?null:(lk.data||[]),linksErr:lk.error?String(lk.error.message||lk.error):'',uid:ME?ME.id:null,at:Date.now(),profiles,items,files,comments,priv,notes,hist,lists:lists.data||[],prefs:prefs.data||null,boards,pins}}
async function load(){const r=await fetchRaw();RAW=r;RAW_STALE=false;build(r);saveCache()}
function build(R){
  const mem=!!ME;
  const {profiles,items,files,comments,priv,notes,hist}=R,lists={data:R.lists},prefs={data:R.prefs};
  S.linkOK=Array.isArray(R.links);S.linkErr=R.linksErr||'';S.linkSt=Object.fromEntries((R.links||[]).map(l=>[l.item_id,{url:l.url,st:l.st,note:l.note,at:fmt(l.checked_at)}]));
  S.people={};PCOL={};ADMIN.length=0;
  profiles.forEach(p=>{S.people[p.id]=p.name;PCOL[p.id]=p.color;if(p.is_admin)ADMIN.push(p.id)});
  const by=(arr,k='item_id')=>{const m={};arr.forEach(x=>(m[x[k]]=m[x[k]]||[]).push(x));return m};
  const P=Object.fromEntries(priv.map(x=>[x.item_id,x.data||{}])),F=by(files),C=by(comments),N=by(notes),H=by(hist);
  const old=Object.fromEntries(S.items.map(i=>[i.id,i]));
  S.items=items.map(r=>{
    const it={id:r.id,sec:r.sec,cols:r.cols||[],links:(r.links||[]).map(Number),snap:r.snap,del:r.del?{by:r.del.by,at:fmt(r.del.at)}:null,lang:r.lang,tr:old[r.id]?.tr||'',title:r.title,sum:r.summary,body:r.body,src:r.src,place:r.place,d1:r.d1,d2:r.d2,topic:r.topic,tags:r.tags||[],vis:r.vis,anon:r.anon,by:r.author,at:fmt(r.created_at),ed:fmt(r.edited_at),ex:{...(r.ex||{}),...(P[r.id]||{})},
      files:(F[r.id]||[]).map(f=>({id:f.id,name:f.name,cap:f.cap,clean:f.clean,blur:f.blur,txt:f.txt||'',txtst:f.txtst||'',vers:(f.vers||[]).map(v=>({...v})),...((old[r.id]?.files||[]).find(x=>x.id===f.id&&x._src)?{_src:(old[r.id].files.find(x=>x.id===f.id))._src}:{})})),
      cmts:(C[r.id]||[]).map(c=>({id:c.id,_cid:c.cid||undefined,by:c.author,at:fmt(c.created_at),t:c.body,_t:c.body,ed:!!c.edited_at})),
      notes:(N[r.id]||[]).map(n=>{const f=n.fld||'body',src=f==='body'?r.body:f==='sum'?r.summary:f.startsWith('ex:')?(r.ex||{})[f.slice(3)]:'',p=String(src||'').indexOf(n.q);return {id:n.id,_cid:n.cid||undefined,_s:1,f,_t:n.body,_k:n.kind,s:p>=0?p:n.s,e:p>=0?p+n.q.length:n.e,q:n.q,by:n.author,at:fmt(n.created_at),k:n.kind,t:n.body,rep:(n.replies||[]).map(x=>({by:x.by,at:fmt(x.at),t:x.t,_s:1}))}}),
      hist:(H[r.id]||[]).map(h=>({id:h.id,_cid:h.cid||undefined,by:h.author,at:fmt(h.created_at),w:h.what}))};
    it._row=rowOf(it);it._del=!!r.del;it._edAt=r.edited_at||null;it._priv=JSON.stringify(privOf(it));it._files=Object.fromEntries(it.files.map(f=>[f.id,JSON.stringify(fileRow(f))]));
    return it});
  const pl=(lists.data||[]).find(x=>x.key==='places');S.placesOK=!!pl;if(pl){const sv=pl.value&&typeof pl.value==='object'&&!Array.isArray(pl.value)?Object.fromEntries(Object.entries(pl.value).filter(([k,v])=>Array.isArray(v)&&v.length===2&&v.every(Number.isFinite)||(/^≈/.test(k)&&typeof v==='string'&&v)||(/^≠/.test(k)&&v===1))):{};if(S._places!==undefined)listRebase(LISTS.places,sv);else{S.places=sv;S._places=JSON.stringify(sv)}}
  const ck=(lists.data||[]).find(x=>x.key==='cases');S.casesOK=!!ck;if(ck){const sv=Array.isArray(ck.value)?ck.value.filter(c=>c&&c.id&&c.n):[];if(S._cases!==undefined)listRebase(LISTS.cases,sv);else{S.cases=sv;S._cases=JSON.stringify(sv)}}else S.cases=S.cases||[];
  const cl=(lists.data||[]).find(x=>x.key==='colList');if(cl&&Array.isArray(cl.value)){if(S._cols!==undefined)listRebase(LISTS.colList,cl.value);else{S.colList=cl.value;S._cols=JSON.stringify(cl.value)}}else S._cols=JSON.stringify(S.colList);
  if(mem){
    const d=prefs.data?.data||{};
    S.stars[ME.id]=d.stars||[];S.pins[ME.id]=d.pins||[];const TH_OK=['heibai','kafei','yelan','custom'];S.th[ME.id]=TH_OK.includes(d.th)?d.th:'heibai';(S.cust||(S.cust={}))[ME.id]=d.cust&&typeof d.cust==='object'?{side:/^#[0-9a-f]{6}$/i.test(d.cust.side)?d.cust.side:CUST0.side,acc:/^#[0-9a-f]{6}$/i.test(d.cust.acc)?d.cust.acc:CUST0.acc,bg:/^#[0-9a-f]{6}$/i.test(d.cust.bg)?d.cust.bg:CUST0.bg}:{...CUST0};S.mode[ME.id]=d.mode||S.mode[ME.id]||'auto';S.pos=d.pos||{};S.bon=d.bon||[];PREF_BOARDS=Array.isArray(d.boards)?d.boards.filter(b=>b&&Number.isInteger(b.id)&&Array.isArray(b.on)).map(b=>({id:b.id,n:String(b.n||'线索板').slice(0,20),on:b.on.filter(Number.isInteger),pos:b.pos&&typeof b.pos==='object'?b.pos:null})):null;PREF_POS=d.pos||{};if(!LOADED)S.bcur=d.bcur;
    if(!LOADED){S.last[ME.id]=prefs.data?.last_seen?fmt(prefs.data.last_seen):'';sb.from('user_prefs').upsert({id:ME.id,data:d,last_seen:new Date().toISOString()}).then(()=>{})}
    S._prefs=prefsOf();
  }
  if(mem){
    const bR={data:R.boards,error:R.boards?null:1},pR={data:R.pins,error:R.pins?null:1};
    if(bR.error||pR.error){SHARED=false;if(!LOADED&&PREF_BOARDS)S.boards=PREF_BOARDS.map(b=>({...b,by:ME.id,pos:b.pos||{...(PREF_POS||{})}}))}
    else{SHARED=true;const keepNew=(S.boards||[]).filter(b=>b._new);const by={};(pR.data||[]).forEach(p=>(by[p.board_id]=by[p.board_id]||[]).push(p));
      S.boards=(bR.data||[]).map(b=>{const ps=by[b.id]||[],pos={},pins={};ps.forEach(p=>{pos[p.item_id]={x:p.x,y:p.y};pins[p.item_id]=p.x+','+p.y});return {id:b.id,n:b.name,by:b.created_by,on:ps.map(p=>p.item_id),pos,_n:b.name,_pins:pins}});
      S.boards.push(...keepNew);
      if(!LOADED&&!(bR.data||[]).length&&PREF_BOARDS&&PREF_BOARDS.some(b=>b.on.length))S.boards=PREF_BOARDS.map((b,i)=>({id:-(i+1),n:b.n,by:ME.id,on:[...b.on],pos:{...(b.on.length?(PREF_POS||{}):{})},_new:true,_keep:true}));
      if(!S.boards.length)S.boards=[{id:-1,n:'线索板',by:ME.id,on:[],pos:{},_new:true}];}
  }
  /* 个人设置的基线要等知道线索板是不是全组共用以后再算，不然一打开就以为有没存的改动 */
  if(mem)S._prefs=prefsOf();
  LOADED=true;
}
let SHARED=false,PREF_BOARDS=null,PREF_POS=null;
const prefsOf=()=>JSON.stringify({stars:S.stars[S.me]||[],pins:S.pins[S.me]||[],th:S.th[S.me]||'heibai',cust:(S.cust&&S.cust[S.me])||CUST0,mode:S.mode[S.me]||'auto',bon:S.bon||[],bcur:S.bcur||null,...(SHARED?{}:{boards:(S.boards||[]).map(b=>({id:b.id,n:b.n,on:b.on,pos:b.pos})),pos:S.pos||{}})});
let syncT=null,dirtyT=null,pendT=null,syncing=false,again=false;
/* SYNC_Q：有改动排着队还没开始送；SYNCN：已经开始送过几次。后台重新读数据时用来判断读回来的是不是已经过时 */
let SYNC_Q=false,SYNCN=0;
function savePendingLater(){clearTimeout(pendT);pendT=setTimeout(()=>{try{savePending()}catch(e){}},220)}
function queueSync(){if(!ME||!LOADED)return;clearTimeout(dirtyT);clearTimeout(syncT);SYNC_Q=true;syncT=setTimeout(runSync,350);savePendingLater()}
/* render() 后的低开销兜底：只浏览、展开卡片、切筛选时不阻塞主线程写本地存储，也不空跑同步；真有数据变动时才排队同步 */
function scheduleDirtySync(){if(!ME||!LOADED||SYNC_Q)return;clearTimeout(dirtyT);dirtyT=setTimeout(()=>{dirtyT=null;try{if(typeof hasLocal==='function'&&hasLocal())queueSync()}catch(e){console.error(e)}},380)}
/* 点保存后马上关页面或刷新：先把改动立刻同步存在这台设备上，下次打开自动补存 */
if(typeof addEventListener==='function'){addEventListener('pagehide',()=>{clearTimeout(pendT);try{if(ME&&LOADED)savePending()}catch(e){}});document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'){clearTimeout(pendT);try{if(ME&&LOADED)savePending()}catch(e){}}})}
async function runSync(){if(syncing){again=true;return}clearTimeout(syncT);clearTimeout(pendT);SYNC_Q=false;syncing=true;SYNCN++;
  try{await syncOnce();SYNC.refreshed=false;if(DEL_FAIL.length){const m=DEL_FAIL.splice(0);toast('有 '+m.length+' 项没删掉：'+m.join('；'));setTimeout(reload,3000)}NET.fail=false;clearTimeout(NET.t);savePending();netUI();setTimeout(textWorker,300)}
  catch(e){console.error(e);
    if(isNetErr(e)){NET.fail=true;savePending();netUI();clearTimeout(NET.t);NET.t=setTimeout(queueSync,15000)}
    else if(/JWT|jwt|token is expired|401|登录过期/.test(String(e&&(e.message||e)))&&!SYNC.refreshed){SYNC.refreshed=true;try{await sb.auth.refreshSession()}catch(x){}setTimeout(queueSync,500)}
    else{const m=String(e.message||e),sig=SYNC.step+'|'+m,now=Date.now();
      /* 同一个问题几分钟内只提示一次，也不反复刷新，免得一直弹 */
      if(SYNC.last!==sig||now-SYNC.at>10*60000){toast('有改动没存上（'+SYNC.step+'）：'+m);setTimeout(()=>reload(true),1800)}else setTimeout(()=>reload(true),30000)
      SYNC.last=sig;SYNC.at=now}}
  syncing=false;if(again){again=false;queueSync()}}
let RAW_STALE=false;
const chk=({error})=>{if(error)throw error;RAW_STALE=true};
/* 删除队列：数据库确认删掉了才从待删名单拿走；断网就留着下次再删 */
/* 删除被数据库拒绝（比如没有权限）时，不卡住后面的保存：先记下来，其余改动照常存，最后提示一次并重新读取，没删掉的东西会回到页面上 */
let DEL_FAIL=[];
const DEL_TBL={_delCmts:'comments',_delNotes:'notes',_delBoards:'boards'};
async function drain(k,fn,what){const q=S[k]||(S[k]=[]);while(q.length){const id=q[0];let r;try{r=await fn(id)}catch(e){r={error:e}}if(r&&r.error&&isNetErr(r.error))throw r.error;q.shift();
  if(r&&r.error){DEL_FAIL.push(what+'（'+zhErr(String(r.error.message||r.error))+'）');continue}
  if(r&&Array.isArray(r.data)&&!r.data.length&&DEL_TBL[k]){const c=await sb.from(DEL_TBL[k]).select('id').eq('id',id).maybeSingle();if(c.error&&isNetErr(c.error)){q.unshift(id);throw c.error}if(c.data)DEL_FAIL.push(what+'（没有删除它的权限）')}
  RAW_STALE=true}}
const SYNC={step:'',last:'',at:0,refreshed:false};
async function syncOnce(){const ME0=ME;if(!ME0)return;SYNC.step='删除';
  await drain('_purge',id=>sb.rpc('purge_item',{iid:id}),'一条资料');
  if(SHARED){SYNC.step='线索板';
    await drain('_delBoards',id=>sb.from('boards').delete().eq('id',id).select('id'),'一块线索板');
    for(const b of S.boards||[]){
      if(b._new){if(!b._keep&&!b.on.length&&b.n==='线索板')continue;const r=await insOne('boards',{name:b.n,created_by:ME0.id},b,'id');chk(r);if(S.bcur===b.id)S.bcur=r.data.id;b.id=r.data.id;b._new=false;b._n=b.n;b._pins={}}
      b._pins=b._pins||{};if(b.n!==b._n){chk(await sb.from('boards').update({name:b.n}).eq('id',b.id));b._n=b.n}
      const cur={},ex=new Set(S.items.map(x=>x.id));b.on.forEach(i=>{const p=b.pos[i];if(p&&ex.has(i))cur[i]=Math.round(p.x)+','+Math.round(p.y)});
      const up=Object.entries(cur).filter(([i,v])=>b._pins[i]!==v).map(([i,v])=>{const [x,y]=v.split(',').map(Number);return {board_id:b.id,item_id:+i,x,y}});
      if(up.length)chk(await sb.from('board_pins').upsert(up));
      const gone=Object.keys(b._pins).filter(i=>!(i in cur));
      if(gone.length)chk(await sb.from('board_pins').delete().eq('board_id',b.id).in('item_id',gone.map(Number)));
      b._pins=cur}
  }
  SYNC.step='删除';await drain('_delCmts',id=>sb.from('comments').delete().eq('id',id).select('id'),'一条留言');
  await drain('_delNotes',id=>sb.from('notes').delete().eq('id',id).select('id'),'一条划线');
  for(const it of S.items){
    if(!(it.id>0))continue;SYNC.step='《'+String(it.title||'').slice(0,20)+'》';
    const row=rowOf(it),base=it._row||{},ch={};
    for(const k in row)if(JSON.stringify(row[k])!==JSON.stringify(base[k]))ch[k]=row[k];
    if(!!it.del!==it._del)ch.del=it.del?{}:null;
    if(Object.keys(ch).length)await saveItem(it,row,base,ch);
    const pv=JSON.stringify(privOf(it));if(pv!==it._priv)await savePriv(it,pv);
    for(const c of it.cmts){if(!c.id){const r=await insOne('comments',{item_id:it.id,body:c.t},c,'id');chk(r);c.id=r.data.id;c._t=c.t}else if(c._t!==undefined&&c.t!==c._t){chk(await sb.from('comments').update({body:c.t,edited_at:new Date().toISOString()}).eq('id',c.id));c._t=c.t}}
    for(const n of it.notes){
      if(!n._s){const r=await insOne('notes',{item_id:it.id,s:n.s,e:n.e,q:n.q,kind:n.k||'备注',body:n.t,...(n.f&&n.f!=='body'?{fld:n.f}:{})},n,'id');chk(r);n.id=r.data.id;n._s=1;n._t=n.t;n._k=n.k}
      else if(n.by===ME0.id&&(n.t!==n._t||n.k!==n._k)){chk(await sb.from('notes').update({body:n.t,kind:n.k||'备注'}).eq('id',n.id));n._t=n.t;n._k=n.k}
      for(const x of n.rep)if(!x._s){
        /* 回复没有编号：送出去时网断了，就不知道服务器收到没有。送之前先数一数服务器上我写的同样的话有几条（_k）；
           再送之前重新数：多了一条就是上次已经收到，不再送第二次。同一个人真的连写两条一样的，也会各送一次 */
        const srvN=async()=>{const q=await sb.from('notes').select('replies').eq('id',n.id).maybeSingle();if(q.error)throw q.error;return ((q.data&&q.data.replies)||[]).filter(r=>r.by===ME0.id&&r.t===x.t).length};
        if(x._try){if(await srvN()>x._k){x._s=1;delete x._try;continue}}else{x._k=await srvN();x._try=1;savePending()}
        chk(await sb.rpc('add_reply',{note_id:n.id,txt:x.t}));x._s=1;delete x._try}}
    for(const h of it.hist)if(!h.id){const r=await insOne('history',{item_id:it.id,what:h.w},h,'id');chk(r);h.id=r.data.id}
    const fb=it._files||(it._files={}),keep=new Set();
    for(const f of it.files){if(f.vers.some(v=>!v.a)){if(f.id)keep.add(String(f.id));continue}const fr=JSON.stringify(fileRow(f));
      if(!f.id){const r=await insOne('files',{item_id:it.id,...fileRow(f)},f,'id');chk(r);f.id=r.data.id;fb[f.id]=fr}
      else if(fb[f.id]!==fr){chk(await sb.from('files').update(fileRow(f)).eq('id',f.id));fb[f.id]=fr}
      keep.add(String(f.id))}
    for(const fid of Object.keys(fb))if(!keep.has(fid)){chk(await sb.from('files').delete().eq('id',+fid));delete fb[fid]}
  }
  SYNC.step='个人设置';const pr=prefsOf();if(pr!==S._prefs){chk(await sb.from('user_prefs').upsert({id:ME0.id,data:JSON.parse(pr),updated_at:new Date().toISOString()}));S._prefs=pr;if(RAW&&RAW.prefs)RAW.prefs.data=JSON.parse(pr);else if(RAW)RAW.prefs={data:JSON.parse(pr)}}
  SYNC.step='地点名单';if(S.placesOK)await listSave(LISTS.places);
  SYNC.step='案件名单';if(S.casesOK)await listSave(LISTS.cases);
  SYNC.step='专栏名单';await listSave(LISTS.colList);
}
async function insertItem(n){
  const r=await insOne('items',{...rowOf(n),author:ME.id},n,'*');chk(r);
  n.id=r.data.id;n.at=fmt(r.data.created_at);n.by=ME.id;n._row=rowOf(n);n._del=false;n._edAt=r.data.edited_at||null;n._priv='{}';n._files={};if(RAW){RAW.items.push(r.data);saveCache()}return n}
let reloadT=null;
/* 从数据库重新读一遍。以前读的时候刚好有人点了删除、修改或留言，读回来的旧数据会把还没送出去的改动盖掉（提示成功其实没存上）。
   现在：手上有没送出的改动就先送；读的过程中有新改动或送过东西，这次读到的就不用，过一会儿再读。
   force：同步出错以后要回到数据库里的样子，这时不等没送出的改动 */
function reload(force,wait){clearTimeout(reloadT);reloadT=setTimeout(async()=>{
  if(syncing||SYNC_Q||$('sheet').classList.contains('on')||drag||(typeof filePicking==='function'&&filePicking())||(typeof IMPORT!=='undefined'&&IMPORT.running)){reload(force);return}
  /* 网断了或者连不上服务器：不要每 5 秒催一次，等那边 15 秒后自己重试（网一通也会马上送） */
  if(!force&&hasLocal()){if(!NET.fail&&!(typeof navigator!=='undefined'&&navigator.onLine===false))queueSync();reload(false,5000);return}
  const s0=SYNCN;
  try{const r=await fetchRaw();
    if(syncing||SYNC_Q||SYNCN!==s0||(!force&&hasLocal())){reload(force);return}
    RAW=r;RAW_STALE=false;build(r);saveCache();render()}catch(e){console.error(e)}},wait||1200)}
/* 先把手上的改动送完，再从数据库读 */
async function flushThenLoad(){const idle=async()=>{for(let i=0;i<75&&(syncing||again||SYNC_Q);i++){if(!syncing&&(again||SYNC_Q)){again=false;await runSync()}else await new Promise(r=>setTimeout(r,200))}};await idle();await runSync();await idle();await load()}
/* 附件 */
const hdr=()=>({apikey:CFG.key,...(SESSION?{Authorization:'Bearer '+SESSION.access_token}:{})});
/* 调后台（附件、存档、用量）前先拿最新的登录凭证。电脑睡过、手机切到后台以后，旧凭证会过期，后台就把你当成没登录的人（“这个附件只给组员看”）。
   万一还是被拒，就换一次新凭证再试一次 */
async function fresh(){try{const {data}=await sb.auth.getSession();if(data&&data.session)SESSION=data.session}catch(e){}}
async function fnFetch(url,opt={}){await fresh();const go=()=>fetch(url,{...opt,headers:{...hdr(),...(opt.headers||{})}});let r=await go();
  if((r.status===401||r.status===403)&&member()){try{const {data}=await sb.auth.refreshSession();if(data&&data.session)SESSION=data.session}catch(e){}r=await go()}return r}
const UPLOADING={n:0};
async function uploadFile(itemId,file,clean,onp){UPLOADING.n++;try{return await uploadFile0(itemId,file,clean,onp)}finally{UPLOADING.n--}}
async function uploadFile0(itemId,file,clean,onp){
  await fresh();const blob=file;
  const url=`${CFG.url}/functions/v1/files?item=${itemId}&name=${encodeURIComponent(file.name)}`;
  if(typeof XMLHttpRequest==='undefined'){const r=await fnFetch(url,{method:'POST',headers:{'Content-Type':blob.type||'application/octet-stream'},body:blob});const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error(j.error||('上传失败 '+r.status));return {a:j.a,n:j.size,s:size(j.size)}}
  /* 凭证过期被拒（401/403）时，后台还没存文件：换一次新凭证再传一次，不会传成两份 */
  const once=()=>new Promise((res,rej)=>{const x=new XMLHttpRequest();x.open('POST',url);const h=hdr();for(const k in h)x.setRequestHeader(k,h[k]);x.setRequestHeader('Content-Type',blob.type||'application/octet-stream');
    x.timeout=10*60*1000;x.upload.onprogress=e=>{if(onp&&e.lengthComputable)onp(e.loaded/e.total)};
    x.onload=()=>{let j={};try{j=JSON.parse(x.responseText)}catch{}if(x.status>=200&&x.status<300)res({a:j.a,n:j.size,s:size(j.size)});else{const er=new Error(j.error||('上传失败 '+x.status));er.status=x.status;rej(er)}};
    x.onerror=()=>rej(new Error('网络断了，上传没成功'));x.ontimeout=()=>rej(new Error('上传超过 10 分钟没反应，先跳过'));x.send(blob)});
  try{return await once()}catch(e){if((e.status===401||e.status===403)&&member()){try{const {data}=await sb.auth.refreshSession();if(data&&data.session)SESSION=data.session}catch(x){}if(onp)onp(0);return await once()}throw e}}
async function fileURL(a){const r=await fnFetch(`${CFG.url}/functions/v1/files?a=${a}`);const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error(j.error||'拿不到下载链接');return j.url}
/* 网页存档 */
const SNAPPING=new Set();
async function snapPage(it,quiet){
  const url=it&&firstUrl(it.src);
  if(!it||!url||SNAPPING.has(it.id))return;
  SNAPPING.add(it.id);if(!quiet)toast('正在存网页存档，可以先干别的');render();
  try{const r=await fnFetch(`${CFG.url}/functions/v1/files?snap=${it.id}`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({url})});
    const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error(j.error||('存档失败 '+r.status));
    /* 存档要几秒；这期间刚保存的资料可能被同步/实时重绘换成了新对象，所以按编号找回当前那条再写，不然第一次存完会丢 */
    const at=nowStr(),cur=(S.items||[]).find(x=>x.id===it.id)||null;
    if(!cur){toast('这条资料已经被删了，网页存档没处放');return}
    const again=cur.hist.some(h=>/存了网页存档/.test(String(h.w||'')));
    cur.snap={kind:'网页存档',at,a:j.a,n:j.n,title:j.title||'',url:j.url||url,text:j.text||''};
    cur.hist.push({by:S.me,at,w:again?'重新存了网页存档':'存了网页存档'});queueSync();toast('网页存档存好了：'+(cur.title||''))}
  catch(e){toast('网页存档没存上：'+(e.message||e)+'。可以把网页存成 PDF 或截图当附件')}
  finally{SNAPPING.delete(it.id);render()}}
async function snapHTML(a){const r=await fnFetch(`${CFG.url}/functions/v1/files?sv=${a}`);if(!r.ok){const j=await r.json().catch(()=>({}));throw new Error(j.error||'读不到存档')}return await r.text()}
function saveBlob(name,blob){const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000)}
/* 一次生成/选中多个文件时的统一出口：1 个直接下，多个打成一个 zip 只下一次下载（浏览器会拦同页第二次下载） */
async function saveMany(base,files){
  if(!files.length)return {zip:false};
  if(files.length===1){saveBlob(files[0].name,files[0].blob);return {zip:false}}
  const arr=[];for(const f of files)arr.push([f.name,new Uint8Array(await f.blob.arrayBuffer())]);
  saveBlob(base+'.zip',zipBin(arr));return {zip:true};
}
async function fileBlob(f){
  const v=f.vers[0];if(!v||!v.a)throw new Error('这个附件还没上传完');
  const url=await fileURL(v.a);
  if((v.n||0)<200*1024*1024){try{const r=await fetch(url);if(r.ok)return await r.blob()}catch{}}
  /* 直接读不了（仓库链接不许网页读）就经后台转一下，这样文件名不会变 */
  if((v.n||0)<80*1024*1024&&member()){try{const r=await fnFetch(`${CFG.url}/functions/v1/files?raw=${v.a}`);if(r.ok)return await r.blob()}catch{}}
  return null;
}
async function downloadFile(f){
  const b=await fileBlob(f);if(b){saveBlob(f.name,b);return}
  window.open(await fileURL(f.vers[0].a),'_blank','noopener');
}
/* 导出 */
/* 按需加载的工具（表格、地图、PDF）：同一个文件只加载一次；还在下载时别人也等它下完；失败了下次重新下 */
const LIBS={'vendor/xlsx.full.min.js':['XLSX','表格工具'],'vendor/leaflet/leaflet.js':['L','地图工具'],'vendor/pdfjs/pdf.min.js':['pdfjsLib','PDF 工具']},LOADING={};
function loadScript(src){const [g,nm]=LIBS[src]||[];if(g&&window[g])return Promise.resolve();
  return LOADING[src]||(LOADING[src]=new Promise((res,rej)=>{document.querySelectorAll(`script[src="${src}"]`).forEach(x=>x.remove());
    const s=document.createElement('script');s.src=src;
    const fail=m=>{delete LOADING[src];s.remove();rej(new Error(m))};
    s.onload=()=>{if(g&&!window[g])fail((nm||src)+'没加载成功，网络可能不稳，刷新网页再试');else{delete LOADING[src];res()}};
    s.onerror=()=>fail((nm||src)+'下载失败，网络可能不稳，刷新网页再试');
    document.head.appendChild(s)}))}
/* 读表格文件（.xlsx/.xls/.csv）：.csv 必须先按文本解码（UTF-8，不行退 GBK），
   直接用二进制读会把中文表头/中文值变成乱码（SheetJS 按单字节解） */
async function readBook(file){
  await loadScript('vendor/xlsx.full.min.js');
  const buf=await file.arrayBuffer();
  if(/\.csv$/i.test(file.name||'')){
    let txt='';
    try{txt=new TextDecoder('utf-8',{fatal:true}).decode(buf)}catch(e){try{txt=new TextDecoder('gbk').decode(buf)}catch(_){txt=new TextDecoder().decode(buf)}}
    return XLSX.read(txt,{type:'string',cellNF:true});
  }
  return XLSX.read(buf,{type:'array',cellNF:true});
}
const csvOf=rows=>'\ufeff'+rows.map(r=>r.map(c=>{const v=String(c??'');return /[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v}).join(',')).join('\r\n');
function mdToHTML(t){const out=[];let tb=[];const flush=()=>{if(tb.length){out.push('<table>'+tb.map((r,i)=>'<tr>'+r.map(c=>i?`<td>${esc(c)}</td>`:`<th>${esc(c)}</th>`).join('')+'</tr>').join('')+'</table>');tb=[]}};
  (t||'').split('\n').forEach(l=>{if(/^\s*\|.*\|\s*$/.test(l)){if(!/^\s*\|[\s:|-]+\|\s*$/.test(l))tb.push(l.trim().replace(/^\||\|$/g,'').split('|').map(c=>c.trim()))}else{flush();if(l.trim())out.push('<p>'+esc(l)+'</p>')}});flush();return out.join('')}
function docHTML(title,blocks){return `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word"><head><meta charset="utf-8"><title>${esc(title)}</title><style>body{font-family:"SimSun","Songti SC",serif;font-size:11pt;line-height:1.6}h1{font-size:18pt}h2{font-size:14pt;margin-top:18pt}table{border-collapse:collapse}td,th{border:1px solid #999;padding:3pt 6pt}.f{color:#555}</style></head><body><h1>${esc(title)}</h1>${blocks}</body></html>`}
/* 生成某一栏/选中条目的导出文件；不直接下载，交给调用方 saveMany 统一出口（多格式/跨栏目都合成一个 zip） */
async function exportFiles(rows,sec,fm,pw){
  const x=buildExport(rows,sec),base=SEC[sec].n+'-'+today(),out=[];
  const blocks=rows.map((i,j)=>`<h2>${esc(i.title)}</h2>`+x.cols.slice(1,-1).map((c,k)=>x.data[j][k+1]?`<p class="f"><b>${esc(c)}</b>：${esc(x.data[j][k+1])}</p>`:'').join('')+mdToHTML(i.body)).join('');
  for(const f of fm){
    if(f==='Markdown')out.push({name:base+'.md',blob:new Blob([x.md],{type:'text/markdown'})});
    if(f==='CSV'){out.push({name:base+'.csv',blob:new Blob([csvOf([x.cols,...x.data])],{type:'text/csv'})});
      x.tables.forEach(t=>out.push({name:`${base}-${t.from.slice(0,20)}-表${t.k}.csv`,blob:new Blob([csvOf(t.t)],{type:'text/csv'})}))}
    if(f==='Word')out.push({name:base+'.doc',blob:new Blob(['\ufeff'+docHTML(SEC[sec].n,blocks)],{type:'application/msword'})});
    if(f==='PDF'){if(pw){pw.document.write(docHTML(SEC[sec].n,blocks));pw.document.close();setTimeout(()=>pw.print(),400)}else toast('浏览器拦住了新窗口，允许弹出窗口后再试')}
    if(f==='Excel'){await loadScript('vendor/xlsx.full.min.js');const wb=XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet([x.cols,...x.data]),SEC[sec].n.slice(0,28));
      x.tables.forEach((t,k)=>XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(t.t),('表'+(k+1)+' '+t.from).replace(/[\\/?*\[\]:]/g,'').slice(0,30)));
      const b=XLSX.write(wb,{bookType:'xlsx',type:'array'});
      out.push({name:base+'.xlsx',blob:new Blob([b],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})})}
  }
  return {out,base};
}
async function doExport(rows,sec,fm,collect,pw){
  /* 打印窗要在点击当下同步打开（异步以后会被弹窗拦截）；collect 给“跨栏目导出”收集多个文件后统一打包 */
  if(fm.includes('PDF')&&pw===undefined)pw=window.open('','_blank');
  const r=await exportFiles(rows,sec,fm,pw);
  if(collect){collect.push(...r.out);return {zip:false}}
  return await saveMany(r.base,r.out);
}
/* 翻译（免费的 MyMemory，机器翻译） */
async function translate(it){
  const src=it.lang==='ja'?'ja':it.lang==='en'?'en':'autodetect',txt=[it.sum,it.body].filter(Boolean).join('\n\n').slice(0,3000),parts=[];let cur='';
  const pushC=s=>{while(s.length>450){if(cur){parts.push(cur);cur=''}parts.push(s.slice(0,450));s=s.slice(450)}if((cur+s).length>450){if(cur)parts.push(cur);cur=s}else cur+=s};
  (txt.match(/[^.!?。！？\n]*[.!?。！？\n]?/g)||[]).filter(Boolean).forEach(pushC);if(cur)parts.push(cur);
  const out=[];for(const p of parts){const r=await fetch('https://api.mymemory.translated.net/get?q='+encodeURIComponent(p)+'&langpair='+src+'|zh-CN');if(!r.ok)throw new Error('翻译服务暂时连不上（'+r.status+'）');const j=await r.json();const t=j?.responseData?.translatedText||'';if((j&&j.responseStatus&&+j.responseStatus!==200)||/^MYMEMORY WARNING|QUERY LENGTH LIMIT/i.test(t))throw new Error('免费翻译额度暂时用完了，稍后再试');out.push(t)}
  return out.join('')}
/* 登录、加入 */
function loginSheet(msg){
  sheet('登录小鸟重案组',`${msg?`<div class="zz">${esc(msg)}</div>`:''}<label>邮箱<input type="text" id="lE" autocomplete="email" inputmode="email"></label><label>密码（至少 6 位）<input type="password" id="lP" autocomplete="current-password"></label><p class="small" style="margin:0">第一次用：先点“注册”，再输入组长给的加入码。没有账号也可以先看公开的内容。</p><button class="btn ghost" type="button" id="lF" style="justify-self:start">忘记密码</button>`,
  '<button class="btn ghost" id="lR">注册</button><button class="btn acc" id="lG">登录</button>');
  const v=()=>({email:$('lE').value.trim(),password:$('lP').value});
  $('lG').onclick=async()=>{const {error}=await sb.auth.signInWithPassword(v());if(error){toast(error.message==='Invalid login credentials'?'邮箱或密码不对':error.message);return}close()};
  $('lR').onclick=async()=>{const c=v();if(c.password.length<6){toast('密码至少 6 位');return}const {data,error}=await sb.auth.signUp({...c,options:{emailRedirectTo:location.origin+location.pathname}});if(error){toast(error.message);return}if(!data.session)loginSheet('注册好了。去邮箱点一下确认链接，再回来登录。')};
  $('lF').onclick=async()=>{const e=$('lE').value.trim();if(!e){toast('先填邮箱');return}const {error}=await sb.auth.resetPasswordForEmail(e,{redirectTo:location.origin+location.pathname});toast(error?error.message:'重设密码的邮件发出去了')};
}
function joinSheet(){
  sheet('加入小组',`<p style="margin:0">输入组长给的加入码，再起一个组员都认得的名字。</p><label>加入码<input type="text" id="jC" autocapitalize="characters"></label><label>你的名字<input type="text" id="jN" maxlength="40"></label>`,
  '<button class="btn ghost" id="jOut">先退出</button><button class="btn acc" id="jGo">加入</button>');
  $('jOut').onclick=()=>doLogout();
  $('jGo').onclick=async()=>{const n=$('jN').value.trim();if(!n){toast('名字要填');return}const {data,error}=await sb.rpc('join_group',{code:$('jC').value,display_name:n});if(error){toast(error.message.includes('加入码')?'加入码不对':error.message);return}ME=data;S.me=ME.id;close();await load();render();guideSheet()};
}
function guideSheet(){
  sheet('新人必读',`<p style="margin:0"><b>欢迎加入小鸟重案组！</b>几件最常用的事：</p>
  <div class="note"><b>添加资料：</b>点右下角“+ 添加”，旁边的 ▾ 可以换栏目。照片、文件、视频都能放，可以放好几个，每个写一句说明。照片原样上传；如果拍摄时手机记录了位置，位置也会一起上传。</div>
  <div class="note"><b>划线写备注：</b>选中正文里任何一段字，点“划线写备注”，可以写备注、修改意见或疑问，大家都能回复。</div>
  <div class="note"><b>谁能看：</b>默认“只给组内”。改成“公开”以后，没加入的人也能看到。联系方式里的私人信息永远只给组内。</div>
  <div class="note"><b>删了也不怕：</b>删除的东西先进回收站，30 天内发布人和管理员能恢复。所有内容每天都会备份到私密仓库。</div>
  <div class="note"><b>换个样子：</b>“设置”里能换配色，白天夜间都有。</div>`,'<button class="btn acc" id="gOk">知道了</button>');
  $('gOk').onclick=close}
function acctSheet(){
  if(!SESSION){loginSheet();return}
  if(!ME){joinSheet();return}
  sheet('我的账号',`<p style="margin:0"><b>${esc(ME.name)}</b>${ADMIN.includes(ME.id)?' · 管理员':''}</p><div class="small">${esc(SESSION.user.email||'')}</div><button class="btn ghost" type="button" id="aGuide" style="justify-self:start">看新人必读</button>`,'<button class="btn ghost" id="aOut">退出登录</button><button class="btn acc" id="aSet">设置</button>');
  $('aOut').onclick=()=>{close();doLogout()};$('aSet').onclick=()=>{close();go('settings')};$('aGuide').onclick=guideSheet}
async function adminSheet(){
  const [c,ps]=await Promise.all([sb.rpc('invite_code'),sb.from('profiles').select('id,name,is_admin').order('joined_at')]);
  if(c.error){toast(c.error.message);return}
  sheet('组员和加入码',`<div class="note">加入码：<b style="font-size:20px;letter-spacing:2px">${esc(c.data)}</b><div class="small">发给新组员，注册后输入就能加入。担心外传可以换一个，旧的就不能用了。</div></div>
  <div class="sec">组员</div>${(ps.data||[]).map(p=>`<label class="ck"><input type="checkbox" data-adm="${p.id}" ${p.is_admin?'checked':''} ${p.id===ME.id?'disabled':''}>${esc(p.name)}<span class="small">　管理员</span></label>`).join('')}<div class="small">管理员能恢复任何人删的东西、提前彻底删除、看加入码。你不能取消自己的管理员，至少要留一个。</div>`,
  '<button class="btn ghost" id="icNew">换一个加入码</button><button class="btn acc" id="icOk">好了</button>');
  $('icOk').onclick=()=>{close();reload()};
  $('icNew').onclick=async()=>{const r=await sb.rpc('new_invite_code');if(r.error){toast(r.error.message);return}toast('新加入码：'+r.data);adminSheet()};
  $('shB').onchange=async e=>{const id=e.target.dataset.adm;if(!id)return;const r=await sb.rpc('set_admin',{uid:id,flag:e.target.checked});if(r.error){toast(r.error.message);e.target.checked=!e.target.checked}else toast('改好了')};
}
async function setSession(s){
  /* 先查好再一次换上：查的时候不把 ME 清空，免得这时正在保存的代码读到空的（以前会弹“有改动没存上：Cannot read properties of null”） */
  SESSION=s;let me=null;
  if(s){const {data,error}=await sb.from('profiles').select('*').eq('id',s.user.id).maybeSingle();me=data||(error&&isNetErr(error)?(RAW&&(RAW.profiles||[]).find(p=>p.id===s.user.id))||{id:s.user.id,name:''}:null)}
  ME=me;
  S.me=ME?ME.id:'guest';
}
let RT=null;
async function boot(){
  const {data}=await sb.auth.getSession();
  const uid0=data.session?.user?.id,cached=uid0?await loadCache(uid0):null;
  if(cached){try{ME={id:uid0,name:((cached.profiles||[]).find(x=>x.id===uid0)||{}).name||''};S.me=uid0;SESSION=data.session;RAW=cached;build(cached);render();$('boot')?.remove()}catch(e){console.error(e)}}
  await setSession(data.session);
  try{await load()}catch(e){console.error(e);if(isNetErr(e)&&cached){NET.fail=true;netUI()}else toast('连不上数据库：'+(e.message||e))}
  await obLoad();render();$('boot')?.remove();applyPending();netUI();obRun();
  if(SESSION&&!ME)joinSheet();
  sb.auth.onAuthStateChange(async(ev,s)=>{
    if(ev==='PASSWORD_RECOVERY'){sheet('设一个新密码','<label>新密码（至少 6 位）<input type="password" id="np"></label>','<button class="btn acc" id="npOk">保存</button>');$('npOk').onclick=async()=>{const {error}=await sb.auth.updateUser({password:$('np').value});toast(error?error.message:'密码改好了');if(!error)close()};return}
    if(ev==='TOKEN_REFRESHED'){SESSION=s;return}
    if(ev==='SIGNED_IN'||ev==='SIGNED_OUT'){const was=SESSION?.user?.id;if((s?.user?.id)===was&&ev==='SIGNED_IN'){SESSION=s;return}
      await setSession(s);LOADED=false;S.items=[];if(typeof OUTBOX!=='undefined')OUTBOX.length=0;await load().catch(e=>toast(e.message));if(typeof obLoad==='function')await obLoad();applyPending();render();if(s&&!ME)joinSheet()}
  });
  RT=sb.channel('bird82').on('postgres_changes',{event:'*',schema:'public'},onRT).subscribe();
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)reload()});
}
