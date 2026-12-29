/* ===== 可靠性：补传不重复、退出时清掉这台设备上的资料缓存 ===== */
/* 每条新留言、划线、修改记录、附件、资料、线索板在第一次上传前都拿一个“编号”（cid）。
   网断在半路、不知道上一次到底存没存上时，再传一次会被数据库认出来（编号重复），直接用已经存上的那条，不会多出一份。
   数据库还没加 cid 这一列时（SQL 第 9 段没跑），自动退回原来的做法。 */
/* 删除和改“谁能看”：只有发布人和管理员；内容大家都能改 */
const canMng=it=>member()&&(!it||!(it.id>0)||it.by===S.me||ADMIN.includes(S.me));
const CACHE_DAYS=30;
let NOCID=false;
const newCid=()=>{try{if(typeof crypto!=='undefined'&&crypto.randomUUID)return crypto.randomUUID()}catch(e){}
  const h=[...Array(32)].map(()=>Math.floor(Math.random()*16).toString(16));h[12]='4';h[16]=(8+Math.floor(Math.random()*4)).toString(16);const s=h.join('');return s.slice(0,8)+'-'+s.slice(8,12)+'-'+s.slice(12,16)+'-'+s.slice(16,20)+'-'+s.slice(20)};
function cidOf(o){if(!o._cid)o._cid=newCid();return o._cid}
const noCidCol=e=>!!e&&(e.code==='PGRST204'||e.code==='42703')&&/cid/.test(String(e.message||''));
async function insOne(t,row,o,sel){
  if(!NOCID){const c=cidOf(o);let r=await sb.from(t).insert({...row,cid:c}).select(sel).single();
    if(r.error&&noCidCol(r.error)){NOCID=true}
    else{if(r.error&&r.error.code==='23505'){const q=await sb.from(t).select(sel).eq('cid',c).maybeSingle();if(!q.error&&q.data)return q}
      return r}}
  return await sb.from(t).insert(row).select(sel).single()}
async function idbDel(k){const d=await idb();return await new Promise((res,rej)=>{const t=d.transaction('kv','readwrite');t.objectStore('kv').delete(k);t.oncomplete=()=>res();t.onerror=()=>rej(t.error)})}
/* 退出登录：删掉这台设备上缓存的组内资料；还没上传的改动和现场记录先问一声 */
function unsentCount(){let n=0;try{n+=localChanges().length}catch(e){}try{if(typeof extraPending==='function'&&extraPending())n++}catch(e){}try{n+=DQ.reduce((a,k)=>a+(S[k]||[]).length,0)}catch(e){}try{n+=OUTBOX.reduce((a,o)=>a+(o.k==='new'?1:0)+o.ups.length,0)}catch(e){}return n}
async function wipeLocal(){const uid=ME&&ME.id;try{if(uid)await idbDel('raw_'+uid)}catch(e){}}
async function doLogout(){const n=unsentCount();
  const go=async()=>{await wipeLocal();try{await sb.auth.signOut()}catch(e){}if(typeof location!=='undefined')location.reload()};
  if(!n)return go();
  sheet('退出登录？',`<p style="margin:0">这台设备上还有 ${n} 项改动或现场记录没上传。退出后它们会留在这台设备上，下次用同一个账号登录会自动上传。组里的资料缓存会从这台设备上删掉。</p>`,'<button class="btn ghost" id="loNo">先不退出</button><button class="btn acc" id="loYes">退出</button>');
  $('loNo').onclick=close;$('loYes').onclick=()=>{close();go()}}

/* 卡片底栏的“···”：点别处或点了里面的选项就收起 */
if(typeof document!=='undefined')document.addEventListener('click',e=>{document.querySelectorAll('details.imenu[open]').forEach(d=>{if(!d.contains(e.target)||e.target.closest('.imenu-pop button'))d.open=false})},true);
HOOK.afterBuild.push(()=>{try{hideDeleted()}catch(e){console.error(e)}});
