/* ===== 现场离线记录：没网也能新建、拍照，先存在这台设备上，有网自动上传 ===== */
let OUTBOX=[],obBusy=false;
const obKey=()=>'outbox_'+(ME?ME.id:'x');
const offline=()=>typeof navigator!=='undefined'&&navigator.onLine===false;
async function obSave(){try{await idbSet(obKey(),OUTBOX.map(o=>({...o,item:o.item?{...o.item,files:o.item.files.map(f=>{const g={...f};delete g._src;return g})}:null})))}catch(e){console.error(e)}}
async function obLoad(){if(!ME)return;try{const v=await idbGet(obKey());if(Array.isArray(v)&&!OUTBOX.length)OUTBOX=v}catch(e){console.error(e)}obAttach()}
function obAttach(){for(const o of OUTBOX){
  if(o.k==='new'){if(!S.items.includes(o.item)){const i=S.items.findIndex(x=>x.id===o.item.id);if(i>=0)S.items[i]=o.item;else S.items.push(o.item)}}
  else{const it=S.items.find(x=>x.id===o.id);if(it)o.ups.forEach(u=>{if(!it.files.some(f=>f._ob===u.g._ob))it.files.push(u.g)})}}}
HOOK.afterBuild.push(obAttach);
const obId=()=>-(Date.now()%1e9)-Math.floor(Math.random()*1000);
/* 新建：存在设备上 */
function obNew(n,ups){n.id=obId();n.by=ME.id;n._local=1;n.files.forEach(f=>{f._ob=f._ob||'f'+Math.random().toString(36).slice(2)});
  OUTBOX.push({k:'new',at:Date.now(),item:n,ups:ups.map(([g,file])=>({g,file}))});S.items.push(n);obSave();obUI()}
/* 给已有条目加附件：存在设备上 */
function obAdd(it,ups){if(it.id<0){const o=OUTBOX.find(x=>x.k==='new'&&x.item===it);if(o){ups.forEach(([g,file])=>{g._ob=g._ob||'f'+Math.random().toString(36).slice(2);o.ups.push({g,file})})}obSave();obUI();return}
  const o={k:'add',at:Date.now(),id:it.id,ups:ups.map(([g,file])=>{g._ob=g._ob||'f'+Math.random().toString(36).slice(2);return {g,file}})};OUTBOX.push(o);obSave();obUI()}
async function obRun(){if(obBusy||!OUTBOX.length||offline()||!ME||!SESSION)return;obBusy=true;let done=0;
  try{for(const o of [...OUTBOX]){
    if(o.k==='new'){const n=o.item;if(n.del){OUTBOX.splice(OUTBOX.indexOf(o),1);continue}
      const local=n.id;const fs=n.files;n.files=[];try{await insertItem(n)}catch(e){n.files=fs;throw e}n.files=fs;delete n._local;
      S.open[n.id]=S.open[local];if(S.stars&&S.stars[S.me])S.stars[S.me]=S.stars[S.me].map(x=>x===local?n.id:x);
      o.k='add';o.id=n.id;o.item=null;await obSave()}
    const it=S.items.find(x=>x.id===o.id);if(!it){OUTBOX.splice(OUTBOX.indexOf(o),1);continue}
    for(const u of [...o.ups]){let f=it.files.find(x=>x._ob===u.g._ob);if(!f){f=u.g;it.files.push(f)}
      if(f.vers.some(v=>!v.a)){const r=await uploadFile(it.id,u.file,false);const vi=f.vers.findIndex(v=>!v.a);f.vers[vi]={...f.vers[vi],...r};f._src=u.file;f.txtst='';await obSave()}
      if(!f.id){const q=await insOne('files',{item_id:it.id,...fileRow(f)},f,'id');chk(q);f.id=q.data.id;(it._files||(it._files={}))[f.id]=JSON.stringify(fileRow(f))}
      o.ups.splice(o.ups.indexOf(u),1);await obSave();done++}
    OUTBOX.splice(OUTBOX.indexOf(o),1);await obSave();done++}
  }catch(e){console.error(e);if(!isNetErr(e))toast('现场记录上传出错：'+(e.message||e))}
  obBusy=false;obUI();if(done){render();queueSync();toast('现场记录已经上传')}}
function obUI(){if(typeof document==='undefined'||!document.body)return;const n=OUTBOX.reduce((a,o)=>a+(o.k==='new'?1:0)+o.ups.length,0);let b=document.getElementById('obbar');const nb=document.getElementById('netbar');
  if(!n||nb||offline()){b&&b.remove();if(n)netUI();return}
  if(!b){b=document.createElement('div');b.id='obbar';b.setAttribute('role','status');b.style.cssText='position:fixed;left:50%;transform:translateX(-50%);top:8px;z-index:59;background:var(--card);border:1px solid var(--line);padding:7px 14px;border-radius:999px;font-size:13px;box-shadow:0 6px 18px rgba(0,0,0,.18);max-width:92vw;text-align:center';document.body.appendChild(b)}
  b.textContent=(obBusy?'正在上传 ':'等着上传 ')+n+' 项现场记录'}
if(typeof addEventListener==='function'){addEventListener('online',()=>{obUI();setTimeout(obRun,1500)});addEventListener('offline',obUI)}
setInterval(()=>{if(OUTBOX.length&&!obBusy)obRun()},30000);
HOOK.afterRender.push(obUI);
