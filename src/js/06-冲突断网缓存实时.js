/* ===== 同时修改：后存的人不再悄悄盖掉前面的人 ===== */
const FLBL0={title:'标题',summary:'摘要',body:'正文',src:'来源',place:'地点',d1:'日期',d2:'结束日期',topic:'主题',lang:'语言',vis:'谁能看',anon:'匿名',cols:'专栏',tags:'标签',links:'关联',snap:'存档'};
const jeq=(a,b)=>JSON.stringify(a??null)===JSON.stringify(b??null);
function srvRow(r){const o=rowOf({sec:r.sec,title:r.title,sum:r.summary,body:r.body,src:r.src,place:r.place,d1:r.d1,d2:r.d2,topic:r.topic,lang:r.lang,vis:r.vis,anon:r.anon,cols:r.cols||[],tags:r.tags||[],links:(r.links||[]).map(Number),ex:{...(r.ex||{})},snap:r.snap});return o}
function putRow(it,o){it.sec=o.sec;it.title=o.title;it.sum=o.summary;it.body=o.body;it.src=o.src;it.place=o.place;it.d1=o.d1;it.d2=o.d2;it.topic=o.topic;it.lang=o.lang;it.vis=o.vis;it.anon=o.anon;it.cols=[...o.cols];it.tags=[...o.tags];it.links=o.links.map(Number);it.ex={...o.ex,...privOf(it)};it.snap=o.snap}
async function saveItem(it,row,base,ch){
  for(let t=0;t<4;t++){
    let q=sb.from('items').update(ch).eq('id',it.id);q=it._edAt?q.eq('edited_at',it._edAt):q.is('edited_at',null);
    const r=await q.select('*');chk(r);
    if(r.data&&r.data.length){it._row=row;it._del=!!it.del;it._edAt=r.data[0].edited_at||null;rawPut('items',r.data[0]);return}
    /* 别人刚改过：拿最新的，逐项合并 */
    const g=await sb.from('items').select('*').eq('id',it.id).maybeSingle();chk(g);
    if(!g.data){toast('《'+it.title+'》已经被彻底删除了，你的修改没法存');it._row=row;return}
    const theirs=srvRow(g.data),merged={...theirs},clash=[];let who='';
    try{const h=await sb.from('history').select('author').eq('item_id',it.id).order('id',{ascending:false}).limit(1);who=nm(h.data?.[0]?.author)||''}catch{}
    for(const k of Object.keys(row)){const mine=row[k],b=base[k],th=theirs[k];
      if(jeq(mine,b))continue;                     // 我没改这项：用对方的
      if(jeq(th,b)||jeq(th,mine)){merged[k]=mine;continue}   // 只有我改了
      if(Array.isArray(mine)){merged[k]=[...new Set([...(th||[]),...mine])];continue}
      if(k==='ex'){const e={...(th||{})};for(const x of new Set([...Object.keys(mine||{}),...Object.keys(b||{})]))if(!jeq((mine||{})[x],(b||{})[x])){if(!jeq((th||{})[x],(b||{})[x])&&!jeq((th||{})[x],(mine||{})[x]))clash.push(['ex:'+x,(th||{})[x]]);e[x]=(mine||{})[x]}merged[k]=e;continue}
      merged[k]=mine;clash.push([k,th])}
    const at=nowStr();
    for(const [k,v] of clash){const l=k.startsWith('ex:')?((SEC[it.sec].ex.find(([x])=>'ex:'+x===k)||[])[1]||k.slice(3)):(FLBL0[k]||k);
      it.hist.push({by:ME.id,at,w:`和${who||'别人'}同时改了「${l}」，先保存了我的版本。${who||'对方'}改成的是：\n${typeof v==='string'?v.slice(0,4000):JSON.stringify(v)}`})}
    if(clash.length)toast(`《${it.title}》${who||'别人'}刚刚也改过。不冲突的地方已经合在一起；同一处两人都改了的，先保留你的，${who||'对方'}的版本放在修改记录里，可以对照着合并`);
    else toast(`《${it.title}》${who||'别人'}刚刚也改过，已经把两边的修改合在一起了`);
    putRow(it,merged);it._edAt=g.data.edited_at||null;base=theirs;row=rowOf(it);ch={};
    for(const k in row)if(!jeq(row[k],base[k]))ch[k]=row[k];
    if(!!it.del!==!!g.data.del)ch.del=it.del?{}:null;
    if(!Object.keys(ch).length){it._row=row;it._del=!!g.data.del;render();return}
    render()}
  throw new Error('同一条资料改动太频繁，稍后再试')}
/* ===== 网断了：改动先存在这台设备上，连上网自动补存 ===== */
const NET={fail:false,t:null};
const isNetErr=e=>{const m=String(e&&(e.message||e)||'');return (typeof navigator!=='undefined'&&navigator.onLine===false)||/Failed to fetch|NetworkError|Load failed|network|fetch failed|ERR_|timeout|超时/i.test(m)};
const pendKey=()=>'bird82_pending_'+(ME?ME.id:'x');
function localChanges(){const out=[];for(const it of S.items){if(!(it.id>0))continue;const row=rowOf(it),dirty=!jeq(row,it._row)||(!!it.del!==!!it._del)||JSON.stringify(privOf(it))!==it._priv;
  const cm=it.cmts.filter(c=>!c.id).map(c=>({t:c.t,at:c.at})),no=it.notes.filter(n=>!n._s).map(n=>({s:n.s,e:n.e,q:n.q,k:n.k,t:n.t,f:n.f,at:n.at})),hi=it.hist.filter(h=>!h.id).map(h=>({w:h.w,at:h.at}));
  if(dirty||cm.length||no.length||hi.length)out.push({id:it.id,base:it._row,edAt:it._edAt||null,row,del:!!it.del,priv:privOf(it),cm,no,hi})}return out}
function savePending(){try{if(typeof localStorage==='undefined')return;const p=localChanges();if(p.length)localStorage.setItem(pendKey(),JSON.stringify({at:Date.now(),p}));else localStorage.removeItem(pendKey())}catch(e){console.error(e)}}
function applyPending(){try{if(typeof localStorage==='undefined'||!ME)return;const j=JSON.parse(localStorage.getItem(pendKey())||'null');if(!j||!j.p||!j.p.length)return;let n=0;
  for(const p of j.p){const it=S.items.find(x=>x.id===p.id);if(!it)continue;if(!jeq(p.row,p.base)){putRow(it,p.row);it._row=p.base;it._edAt=p.edAt}if(p.del&&!it.del)it.del={by:ME.id,at:nowStr()};it.ex={...it.ex,...(p.priv||{})};
    p.cm.forEach(c=>it.cmts.push({by:ME.id,at:c.at,t:c.t}));p.no.forEach(x=>it.notes.push({id:'p'+Math.random(),f:x.f,s:x.s,e:x.e,q:x.q,by:ME.id,at:x.at,k:x.k,t:x.t,rep:[]}));p.hi.forEach(h=>it.hist.push({by:ME.id,at:h.at,w:h.w}));n++}
  if(n){toast('上次没存上的 '+n+' 条改动，正在补存');queueSync();render()}}catch(e){console.error(e)}}
function netUI(){if(typeof document==='undefined')return;let b=document.getElementById('netbar');const off=(typeof navigator!=='undefined'&&navigator.onLine===false)||NET.fail;
  if(!off){b&&b.remove();return}
  if(!b){b=document.createElement('div');b.id='netbar';b.setAttribute('role','status');b.style.cssText='position:fixed;left:50%;transform:translateX(-50%);top:8px;z-index:60;background:#b42318;color:#fff;padding:8px 14px;border-radius:999px;font-size:14px;box-shadow:0 6px 18px rgba(0,0,0,.25);max-width:92vw;text-align:center';document.body.appendChild(b)}
  const obN=typeof OUTBOX!=='undefined'?OUTBOX.reduce((x,o)=>x+(o.k==='new'?1:0)+o.ups.length,0):0;
  b.textContent=(typeof navigator!=='undefined'&&navigator.onLine===false?'网断了：':'没连上服务器：')+(obN?'改动和 '+obN+' 项现场记录':'改动')+'先存在这台设备上，连上网会自动上传'}
if(typeof addEventListener==='function'){addEventListener('online',()=>{netUI();queueSync()});addEventListener('offline',()=>{netUI();if(typeof obUI==='function')obUI()})}
/* ===== 浏览器里的缓存：打开先显示上次的 ===== */
const IDB={db:null};
function idb(){return new Promise((res,rej)=>{if(IDB.db)return res(IDB.db);if(typeof indexedDB==='undefined')return rej(new Error('no idb'));const r=indexedDB.open('bird82',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>{IDB.db=r.result;res(IDB.db)};r.onerror=()=>rej(r.error)})}
async function idbGet(k){const d=await idb();return await new Promise((res,rej)=>{const q=d.transaction('kv').objectStore('kv').get(k);q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error)})}
async function idbSet(k,v){const d=await idb();return await new Promise((res,rej)=>{const t=d.transaction('kv','readwrite');t.objectStore('kv').put(v,k);t.oncomplete=()=>res();t.onerror=()=>rej(t.error)})}
let cacheT=null;
function saveCache(){clearTimeout(cacheT);cacheT=setTimeout(()=>{if(RAW&&RAW.uid)idbSet('raw_'+RAW.uid,RAW).catch(()=>{})},800)}
async function loadCache(uid){try{const r=await idbGet('raw_'+uid);return r&&r.uid===uid?r:null}catch{return null}}
/* ===== 实时：别人改了一条，只更新那一条 ===== */
const RTKEY={items:'id',files:'id',comments:'id',notes:'id',history:'id',profiles:'id',boards:'id'};
function rawPut(t,row){if(!RAW)return;if(t==='files'&&row&&'txt' in row){row={...row};delete row.txt}const a=t==='history'?RAW.hist:t==='app_lists'?RAW.lists:t==='board_pins'?RAW.pins:RAW[t];if(!a)return;
  const k=t==='app_lists'?'key':'id',i=t==='board_pins'?a.findIndex(x=>x.board_id===row.board_id&&x.item_id===row.item_id):a.findIndex(x=>x[k]===row[k]);if(i>=0)a[i]={...a[i],...row};else a.push(row);saveCache()}
function rawDel(t,old){if(!RAW)return;const a=t==='history'?RAW.hist:t==='app_lists'?RAW.lists:t==='board_pins'?RAW.pins:RAW[t];if(!a)return;
  const i=t==='board_pins'?a.findIndex(x=>x.board_id===old.board_id&&x.item_id===old.item_id):a.findIndex(x=>x[t==='app_lists'?'key':'id']===old[t==='app_lists'?'key':'id']);if(i>=0)a.splice(i,1);saveCache()}
const hasLocal=()=>localChanges().length>0||S.items.some(it=>it.id>0&&it.files.some(f=>!(f._ob&&f.vers.some(v=>!v.a))&&(!f.id||f.vers.some(v=>!v.a))))||(S._purge||[]).length||(S._delCmts||[]).length||(S._delNotes||[]).length;
let rtT=null;
function rtApply(){clearTimeout(rtT);rtT=setTimeout(()=>{
  if(!RAW||syncing||(typeof obBusy!=='undefined'&&obBusy)||hasLocal()||$('sheet').classList.contains('on')||drag||(typeof IMPORT!=='undefined'&&IMPORT.running)){rtApply();return}
  if(RAW_STALE){reload();return}
  try{build(RAW);render()}catch(e){console.error(e);reload()}},500)}
function onRT(p){try{const t=p.table;if(!RAW||!['items','files','comments','notes','history','profiles','app_lists','boards','board_pins'].includes(t)){reload();return}
  if(p.eventType==='DELETE')rawDel(t,p.old||{});else rawPut(t,p.new||{});rtApply()}catch(e){console.error(e);reload()}}
