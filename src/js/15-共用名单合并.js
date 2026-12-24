/* ===== 共用名单（地点坐标、案件、专栏）：按项合并，不整份覆盖；断网时改动先存在这台设备上 ===== */
/* 每份名单记一个“上次和数据库对上的样子”（基线）。保存时只把自己改了哪些项（加了、改了、删了）发出去，
   数据库那边在同一步里把这些项合进最新的名单，别人刚加的不会被盖掉。 */
const LISTS={
  places:{key:'places',get:()=>S.places||{},set:v=>{S.places=v},base:()=>S._places,setBase:v=>{S._places=v},ok:()=>S.placesOK,
    diff(b,c){const set={},del=[];for(const k in c)if(JSON.stringify(c[k])!==JSON.stringify(b[k]))set[k]=c[k];for(const k in b)if(!(k in c))del.push(k);return {set,del}},
    apply(v,d){const o={...(v||{})};(d.del||[]).forEach(k=>delete o[k]);Object.assign(o,d.set||{});return o},
    empty:d=>!Object.keys(d.set||{}).length&&!(d.del||[]).length},
  cases:{key:'cases',get:()=>S.cases||[],set:v=>{S.cases=v},base:()=>S._cases,setBase:v=>{S._cases=v},ok:()=>S.casesOK,
    diff(b,c){const bm=new Map((b||[]).map(x=>[x.id,x])),cm=new Set((c||[]).map(x=>x.id));return {set:(c||[]).filter(x=>JSON.stringify(x)!==JSON.stringify(bm.get(x.id))),del:(b||[]).filter(x=>!cm.has(x.id)).map(x=>x.id)}},
    apply(v,d){const del=new Set(d.del||[]),out=(v||[]).filter(x=>x&&!del.has(x.id));(d.set||[]).forEach(x=>{const i=out.findIndex(y=>y.id===x.id);if(i>=0)out[i]=x;else out.push(x)});return out},
    empty:d=>!(d.set||[]).length&&!(d.del||[]).length},
  colList:{key:'colList',get:()=>S.colList||[],set:v=>{S.colList=v},base:()=>S._cols,setBase:v=>{S._cols=v},ok:()=>true,
    diff(b,c){return {set:(c||[]).filter(x=>!(b||[]).includes(x)),del:(b||[]).filter(x=>!(c||[]).includes(x))}},
    apply(v,d){const del=new Set(d.del||[]),out=(v||[]).filter(x=>!del.has(x));(d.set||[]).forEach(x=>{if(!out.includes(x))out.push(x)});return out},
    empty:d=>!(d.set||[]).length&&!(d.del||[]).length}};
const listBase=L=>{try{const b=L.base();return b===undefined?undefined:JSON.parse(b)}catch(e){return undefined}};
const listDiff=L=>{const b=listBase(L);if(b===undefined)return null;const d=L.diff(b,L.get());return L.empty(d)?null:d};
let NOPATCH=false;
/* 存一份名单：优先用数据库里的 list_patch（SQL 第 11 段，一步合并，不怕两人同时改）；还没跑的话退回“先拿最新的再合并再写回” */
async function listSave(L){
  const d=listDiff(L);if(!d)return;const sent=JSON.stringify(L.get());let srv;
  if(!NOPATCH){const r=await sb.rpc('list_patch',{k:L.key,setv:d.set,delv:d.del});
    if(r.error&&(r.error.code==='PGRST202'||r.error.code==='42883'||/list_patch/.test(String(r.error.message||''))))NOPATCH=true;else{chk(r);srv=r.data}}
  if(NOPATCH){const g=await sb.from('app_lists').select('value').eq('key',L.key).maybeSingle();chk(g);srv=L.apply(g.data?g.data.value:(L.key==='places'?{}:[]),d);
    chk(await sb.from('app_lists').update({value:srv}).eq('key',L.key))}
  if(srv==null)srv=L.apply(listBase(L),d);
  /* 存的这段时间里自己又改了：把新改的部分接着放在最新名单上 */
  const now=L.get(),d2=JSON.stringify(now)===sent?null:L.diff(JSON.parse(sent),now);
  L.setBase(JSON.stringify(srv));L.set(d2?L.apply(srv,d2):srv);
  if(RAW&&RAW.lists){const x=RAW.lists.find(y=>y.key===L.key);if(x)x.value=srv;else RAW.lists.push({key:L.key,value:srv});saveCache()}}
/* 读到数据库的新名单时：自己还没存上的改动接着放在上面，不被盖掉 */
function listRebase(L,srv){const d=listDiff(L);L.setBase(JSON.stringify(srv));L.set(d?L.apply(srv,d):srv)}
/* 断网或关页面时：名单、线索板、个人设置的改动一起记在这台设备上 */
function extraPending(){const out={};
  for(const n in LISTS){const L=LISTS[n];if(!L.ok())continue;const d=listDiff(L);if(d)out[n]=d}
  try{const pr=prefsOf();if(pr!==S._prefs)out.prefs=JSON.parse(pr)}catch(e){}
  if(SHARED){const bs=(S.boards||[]).filter(b=>!(b._new&&!b._keep&&!b.on.length&&b.n==='线索板')).filter(b=>b._new||b.n!==b._n||(()=>{const cur={};b.on.forEach(i=>{const p=b.pos[i];if(p)cur[i]=Math.round(p.x)+','+Math.round(p.y)});return JSON.stringify(cur)!==JSON.stringify(b._pins||{})})()).map(b=>({id:b.id,n:b.n,on:[...b.on],pos:{...b.pos},_new:!!b._new,_keep:!!b._keep}));if(bs.length)out.boards=bs}
  return Object.keys(out).length?out:null}
function applyExtra(x){if(!x)return 0;let n=0;
  for(const k in LISTS)if(x[k]){const L=LISTS[k];if(listBase(L)===undefined)continue;L.set(L.apply(L.get(),x[k]));n++}
  if(x.prefs&&ME){const d=x.prefs;if(Array.isArray(d.stars))S.stars[ME.id]=d.stars;if(Array.isArray(d.pins))S.pins[ME.id]=d.pins;if(d.th)S.th[ME.id]=d.th;if(d.cust)(S.cust||(S.cust={}))[ME.id]=d.cust;if(d.mode)S.mode[ME.id]=d.mode;if(Array.isArray(d.bon))S.bon=d.bon}
  if(Array.isArray(x.boards)&&SHARED){for(const sb0 of x.boards){let b=(S.boards||[]).find(y=>y.id===sb0.id);
      if(!b){if(!sb0._new)continue;b={id:sb0.id,n:sb0.n,by:ME&&ME.id,on:[],pos:{},_new:true,_keep:sb0._keep};S.boards.push(b)}
      b.n=sb0.n;b.on=[...sb0.on];b.pos={...sb0.pos};n++}}
  return n}
/* 私人联系方式（只给组内看）：存之前先看数据库里的；别人同时也改了，两版都留在这一栏里，不会放进外面看得到的修改记录 */
async function savePriv(it,pv){
  const g=await sb.from('item_private').select('data').eq('item_id',it.id).maybeSingle();chk(g);
  const sd=(g.data&&g.data.data&&typeof g.data.data==='object')?g.data.data:{},srv=JSON.stringify(sd.priv?{priv:sd.priv}:{});
  let mine=JSON.parse(pv).priv||'';
  if(srv!==it._priv&&srv!==pv){const th=sd.priv||'';
    if(!mine)mine=th;
    else if(th&&th!==mine){mine=mine+'\n\n——同时有人把这一栏改成了下面这样，两版都先留着，请合并——\n'+th;toast('《'+it.title+'》的私人联系方式刚刚也有人改过，两版都留在那一栏里了')}
    it.ex={...it.ex};if(mine)it.ex.priv=mine;else delete it.ex.priv}
  const out={...sd};if(mine)out.priv=mine;else delete out.priv;
  chk(await sb.from('item_private').upsert({item_id:it.id,data:out}));
  it._priv=JSON.stringify(privOf(it));rawPut('item_private',{item_id:it.id,data:out})}
/* ===== 从备份恢复一条（管理员）：放进备份仓库里的 data/items/编号.json，或者每天的 full-export.json ===== */
function restoreSheet(){
  sheet('从备份恢复一条',`<p class="small" style="margin:0">放进一条资料的备份文件（data/items/编号.json），或者每天的完整备份（full-export.json）。还在回收站的会直接拿回来；彻底删除了的会按原来的编号，连留言、划线、修改记录和附件一起放回去。</p>
  <div class="sec" style="margin-top:4px">方法一：直接粘贴</div>
  <p class="small" style="margin:0">在 GitHub 上打开那条的 .json，点右上角的“Copy raw file”（两个方块的图标），回来粘在下面。</p>
  <textarea id="rstT" rows="5" placeholder="把复制的内容粘在这里" style="width:100%;font-family:ui-monospace,Menlo,monospace;font-size:13px"></textarea>
  <button class="btn acc" type="button" id="rstP">读取粘贴的内容</button>
  <div class="sec" style="margin-top:10px">方法二：选下载好的文件</div>
  <label class="btn ghost" style="display:grid;place-items:center;min-height:56px">选备份文件<input type="file" id="rstF" accept=".json,application/json" hidden></label><div id="rstOut"></div>`,'<button class="btn ghost" id="rstNo">关闭</button>');
  $('rstNo').onclick=close;
  $('rstF').onchange=async e=>{const f=e.target.files[0];if(!f)return;rstRead(await f.text(),'文件')};
  $('rstP').onclick=()=>{const t=$('rstT').value.trim();if(!t){toast('先把复制的内容粘进框里');$('rstT').focus();return}rstRead(t,'粘贴的内容')};
  /* 粘贴时偶尔会多出前后的空白或别的字：只取第一个 { 到最后一个 } 之间 */
  const rstRead=(txt,what)=>{let j;const a=txt.indexOf('{'),z=txt.lastIndexOf('}');try{j=JSON.parse(a>=0&&z>a?txt.slice(a,z+1):txt)}catch(err){$('rstOut').innerHTML=`<p class="small">${what}读不出来，不是备份。粘贴的话，要从第一个 { 一直复制到最后一个 }。</p>`;return}
    let docs=[];
    if(Array.isArray(j.items)){const by=(t,k='item_id')=>{const m={};(j[t]||[]).forEach(x=>(m[x[k]]=m[x[k]]||[]).push(x));return m};const C=by('comments'),N=by('notes'),H=by('history'),F=by('files'),P=Object.fromEntries((j.item_private||[]).map(x=>[x.item_id,x.data||{}]));
      docs=j.items.map(i=>({...i,private:P[i.id]||{},comments:C[i.id]||[],notes:N[i.id]||[],history:H[i.id]||[],files:F[i.id]||[]}))}
    else if(j&&j.id&&j.title)docs=[j];
    if(!docs.length){$('rstOut').innerHTML='<p class="small">这个文件里没有资料。</p>';return}
    const st=d=>{const it=S.items.find(x=>x.id===d.id);return !it?'gone':it.del?'trash':'live'};
    const need=docs.filter(d=>st(d)!=='live'),live=docs.length-need.length;
    const day=j.exported_at?'（'+String(j.exported_at).slice(0,10)+' 的备份）':'';
    $('rstOut').innerHTML=need.length?`<div class="sec" style="margin-top:10px">可以恢复的 ${need.length} 条${day}</div>${need.length>8?'<input type="search" id="rstQ" placeholder="打几个字找" style="width:100%;margin-bottom:6px">':''}<div class="pick" id="rstL">${need.map(d=>`<button type="button" data-rst="${d.id}"><b>${esc(d.title)}</b><span>No.${String(d.id).padStart(4,'0')} · ${esc((SEC[d.sec]||{}).n||d.sec)} · ${st(d)==='trash'?'在回收站':'已经彻底删除'}</span></button>`).join('')}</div>${live?`<div class="small">另外 ${live} 条现在还好好的，不用恢复。</div>`:''}`:`<p class="small">这个文件里的 ${docs.length} 条资料现在都还在，不用恢复。</p>`;
    const q=$('rstQ');if(q)q.oninput=()=>{const v=q.value.trim();$('rstL').querySelectorAll('[data-rst]').forEach(b=>{b.hidden=!!v&&!b.textContent.includes(v)})};
    $('rstOut').onclick=async ev=>{const b=ev.target.closest('[data-rst]');if(!b)return;const d=docs.find(x=>String(x.id)===b.dataset.rst);if(!d)return;
      b.disabled=true;b.querySelector('span').textContent='正在恢复……';
      const r=await sb.rpc('restore_item',{doc:d});
      if(r.error){b.disabled=false;const m=String(r.error.message||r.error);b.querySelector('span').textContent=(r.error.code==='PGRST202'||/restore_item/.test(m))?'这个功能暂时用不了，请告诉管理员':'没恢复成：'+zhErr(m);return}
      close();toast('《'+d.title+'》已经恢复');await flushThenLoad();render();go(d.sec);const it=find(d.id);if(it){revealItem(it);render();document.querySelector(`[data-id="${it.id}"]`)?.scrollIntoView({block:'start'})}}}}
/* ===== 旧版本和一键退回：每次改内容前，数据库先存一份旧的（SQL 第 13 段，最多留 20 版，只有组员看得到） ===== */
async function versSheet(it){
  if(!it)return;sheet('旧版本','<p class="small">正在读……</p>','<button class="btn ghost" id="vsNo">关闭</button>');$('vsNo').onclick=close;
  const r=await sb.from('item_versions').select('id,data,replaced_at,replaced_by').eq('item_id',it.id).order('id',{ascending:false}).limit(20);
  const put=h=>{if($('shT').textContent==='旧版本')$('shB').innerHTML=`<div class="small" style="margin-bottom:6px">《${esc(it.title)}》</div>`+h};
  if(r.error){put(/item_versions|42P01|PGRST20/.test(String(r.error.code)+String(r.error.message))?'<p>旧版本暂时看不到，请告诉管理员。</p>':'<p>没读到：'+esc(zhErr(r.error.message||r.error))+'</p>');return}
  const vs=r.data||[];if(!vs.length){put('<p>还没有旧版本。以后每次有人改内容，改之前的样子都会留一份。</p>');return}
  const cur=rowOf(it),lbl=k=>FLBL0[k]||(k==='ex'?'字段':k);
  const diffK=o=>Object.keys(cur).filter(k=>k!=='snap'&&JSON.stringify(cur[k])!==JSON.stringify(o[k])).map(lbl);
  put(`<p class="small" style="margin:0">最近 ${vs.length} 版，最新的在上面。退回以后，现在的样子也会留一份，随时可以再退回来。</p>${vs.map((v,i)=>{const o=srvRow(v.data),d=diffK(o);return `<div class="place" style="margin-top:8px"><div class="small">${esc(fmt(v.replaced_at))} 被 ${esc(anm(v.replaced_by,it)||'有人')} 改掉之前的样子</div><div><b>${esc(o.title)}</b></div><div class="small">${esc(String(o.body||o.summary||'').slice(0,80))}${String(o.body||'').length>80?'……':''}</div><div class="small">和现在不一样的地方：${d.length?esc(d.join('、')):'没有（和现在一样）'}</div>
    <details><summary class="small">看这一版的全文</summary><div class="txt" style="white-space:pre-wrap;max-height:40vh;overflow:auto">${esc(o.body||'')}</div></details>
    ${member()&&d.length?`<div style="margin-top:6px"><button type="button" class="btn lineb" data-vback="${i}">退回到这一版</button></div>`:''}</div>`}).join('')}`);
  $('shB').onclick=e=>{const b=e.target.closest('[data-vback]');if(!b)return;const v=vs[+b.dataset.vback],o=srvRow(v.data),at=fmt(v.replaced_at);
    sheet('退回到 '+at+' 之前的版本？',`<p style="margin:0">《${esc(it.title)}》的${esc(diffK(o).join('、'))}会换成那一版的样子。现在的样子会留一份旧版本，想反悔可以再退回来。</p>${it.notes.length&&cur.body!==o.body?'<p class="small">正文变了的话，对不上原文的划线会先隐藏，划线备注本身还留着。</p>':''}`,'<button class="btn ghost" id="vbNo">先不</button><button class="btn acc" id="vbOk">退回</button>');
    $('vbNo').onclick=()=>versSheet(it);
    $('vbOk').onclick=()=>{if(!canMng(it)){o.vis=it.vis;o.anon=!!it.anon}putRow(it,o);it.hist.push({by:S.me,at:nowStr(),w:'退回到 '+at+' 之前的版本'});close();render();toast('已经退回，正在保存')}}}
