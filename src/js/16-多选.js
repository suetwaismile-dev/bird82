/* ===== 多选：长按卡片标题（电脑上点“多选”）进入多选，跨栏目一起选；选好可以导出、生成报告、一起删到回收站 =====
   选中的条目和“生成报告”用的是同一份（S.sel），换栏目、换页面都还在 */
const MSEL={t:0,x:0,y:0,fired:false,el:null};
const selIds=()=>Object.keys(S.sel||{}).filter(k=>S.sel[k]).map(Number).filter(id=>{const it=find(id);return it&&!it.del});
function selEnter(id){S.selMode=true;S.sel=S.sel||{};if(id)S.sel[id]=true;render();mbarDraw()}
function selExit(){S.selMode=false;render();mbarDraw()}
function selToggle(id){S.sel[id]=!S.sel[id];if(!S.sel[id])delete S.sel[id];selPaint();mbarDraw()}
/* 不整页重画，只改勾选的样子，滚动位置不会跳 */
function selPaint(){if(typeof document==='undefined')return;document.body.classList.toggle('selmode',!!S.selMode);
  document.querySelectorAll('#main article.item[data-id]').forEach(a=>{const on=!!(S.sel&&S.sel[+a.dataset.id]);a.classList.toggle('picked',on);a.setAttribute('aria-selected',S.selMode?String(on):'false');
    let ck=a.querySelector(':scope>.selck');if(S.selMode&&!ck){ck=document.createElement('span');ck.className='selck';ck.setAttribute('aria-hidden','true');a.appendChild(ck)}else if(!S.selMode&&ck)ck.remove()});
  document.querySelectorAll('#main details[data-fk] > summary').forEach(sm=>{let b=sm.querySelector('.fsel');
    if(!S.selMode){if(b)b.remove();return}
    const ids=[...sm.parentElement.querySelectorAll('article.item[data-id]')].map(a=>+a.dataset.id),all=ids.length&&ids.every(id=>S.sel[id]);
    if(!b){b=document.createElement('button');b.type='button';b.className='exp fsel';sm.insertBefore(b,sm.querySelector('[data-fadd]')||null)}
    b.dataset.fsel='1';b.textContent=all?'取消全选':`全选（${ids.length}）`;b.title=all?'取消选这个文件夹里的全部':'选上这个文件夹里的全部';});
  const mb=document.querySelector('[data-msel]');if(mb)mb.textContent=S.selMode?'多选中':'多选'}
function mbarDraw(){if(typeof document==='undefined')return;let bar=document.getElementById('mbar');
  if(!S.selMode||!member()){if(bar)bar.remove();return}
  if(!bar){bar=document.createElement('div');bar.id='mbar';bar.setAttribute('role','toolbar');bar.setAttribute('aria-label','多选');document.body.appendChild(bar)}
  const ids=selIds(),here=SEC[S.page]?ids.filter(id=>inSec(find(id),S.page)).length:0,secs=new Set(ids.map(id=>find(id).sec)).size;
  bar.innerHTML=`<div class="mb-n"><b>已选 ${ids.length} 条</b>${ids.length&&secs>1?`<span class="small">来自 ${secs} 个栏目</span>`:SEC[S.page]&&ids.length>here?`<span class="small">其中 ${ids.length-here} 条在别的栏目</span>`:`<span class="small">点卡片选上或取消，换栏目也能接着选</span>`}</div>
  <div class="mb-b">${SEC[S.page]?`<button type="button" data-mb="all">${(()=>{const l=filtered(S.page);return l.length&&l.every(i=>S.sel[i.id])?'取消本页':'全选本页（'+l.length+'）'})()}</button>`:''}
  <button type="button" data-mb="exp"${ids.length?'':' disabled'}>导出</button><button type="button" data-mb="rep"${ids.length?'':' disabled'}>生成报告</button>${ADMIN.includes(S.me)?`<button type="button" data-mb="mv"${ids.length?'':' disabled'}>移到栏目</button>`:''}<button type="button" data-mb="del" class="mb-del"${ids.length?'':' disabled'}>删除</button>
  ${ids.length?'<button type="button" data-mb="clr">清空</button>':''}<button type="button" data-mb="done" class="mb-done">完成</button></div>`}
HOOK.afterRender.push(()=>{selPaint();mbarDraw()});

/* 长按：只在标题、栏目标签、卡片底部这些地方算长按；正文和摘要上长按还是选字划线 */
/* 只算卡片里面的（卡片外面套着的文件夹不算） */
const inCard=(el,sel,card)=>{const m=el.closest(sel);return !!m&&card.contains(m)&&m!==card};
const MSEL_ZONE='article.item .ttl, article.item .ac-tab, article.item .ac-ft, article.item .ac-hd';
const MSEL_NO='input,textarea,select,a,summary,details,.txt,.sum,[data-body],button:not(.ttl),.ibody';
if(typeof document!=='undefined'){
  document.addEventListener('pointerdown',e=>{if(!member()||e.button>0)return;const z=e.target.closest(MSEL_ZONE);if(!z)return;
    const a=z.closest('article.item[data-id]');if(!a||inCard(e.target,MSEL_NO,a))return;clearTimeout(MSEL.t);MSEL.fired=false;MSEL.x=e.clientX;MSEL.y=e.clientY;MSEL.el=a;
    MSEL.t=setTimeout(()=>{if(String(getSelection&&getSelection())){return}MSEL.fired=true;try{navigator.vibrate&&navigator.vibrate(15)}catch(err){}
      const id=+a.dataset.id;if(S.selMode)selToggle(id);else selEnter(id)},520)},true);
  const cancel=()=>{clearTimeout(MSEL.t)};
  document.addEventListener('pointermove',e=>{if(Math.abs(e.clientX-MSEL.x)>8||Math.abs(e.clientY-MSEL.y)>8)cancel()},true);
  ['pointerup','pointercancel','scroll'].forEach(k=>document.addEventListener(k,cancel,true));
  document.addEventListener('contextmenu',e=>{if(MSEL.fired&&e.target.closest('article.item'))e.preventDefault()},true);
  /* 多选时点卡片＝选上或取消；长按刚触发后的那一下点击不算 */
  document.addEventListener('click',e=>{
    if(MSEL.fired&&e.target.closest('article.item')){MSEL.fired=false;e.preventDefault();e.stopPropagation();return}MSEL.fired=false;
    const ms=e.target.closest('[data-msel]');if(ms){e.stopPropagation();S.selMode?selExit():selEnter();return}
    const fs=e.target.closest('.fsel');if(fs){e.preventDefault();e.stopPropagation();const ids=[...fs.closest('details').querySelectorAll('article.item[data-id]')].map(x=>+x.dataset.id),all=ids.every(id=>S.sel[id]);ids.forEach(id=>{if(all)delete S.sel[id];else S.sel[id]=true});selPaint();mbarDraw();return}
    const mb=e.target.closest('#mbar [data-mb]');if(mb){e.stopPropagation();selAct(mb.dataset.mb);return}
    if(!S.selMode)return;const a=e.target.closest('#main article.item[data-id]');if(!a)return;
    if(inCard(e.target,'.ibody,a,input,textarea,select,summary,details,button:not(.ttl)',a))return;
    e.preventDefault();e.stopPropagation();selToggle(+a.dataset.id)},true);
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&S.selMode&&!$('sheet').classList.contains('on'))selExit()})}

function selAct(k){const ids=selIds(),its=ids.map(find);
  if(k==='done'){selExit();return}
  if(k==='clr'){S.sel={};selPaint();mbarDraw();return}
  if(k==='all'){const l=filtered(S.page),all=l.length&&l.every(i=>S.sel[i.id]);l.forEach(i=>{if(all)delete S.sel[i.id];else S.sel[i.id]=true});selPaint();mbarDraw();return}
  if(k==='rep'){S.repOpen=false;go('report');return}
  if(k==='exp'){selExport(its);return}
  if(k==='mv'&&typeof moveItemsSheet==='function'){moveItemsSheet(its);return}
  if(k==='del'){selDelete(its);return}}

/* 一起删：只删自己发的（管理员可以删全部），都先放回收站，30 天内能恢复 */
function selDelete(its){const ok=its.filter(canMng),no=its.filter(i=>!canMng(i));
  if(!ok.length){toast('选的这些都不是你发的，只有发布人和管理员能删除');return}
  sheet(`把 ${ok.length} 条放进回收站？`,`<p style="margin:0">放进回收站后 30 天内，发布人和管理员都能恢复。</p>
  <div class="small" style="white-space:pre-wrap;max-height:180px;overflow:auto;border:1px solid var(--line);border-radius:10px;padding:8px">${ok.slice(0,30).map(i=>'· '+esc(SEC[i.sec].n)+'：'+esc(i.title)).join('\n')}${ok.length>30?`\n……还有 ${ok.length-30} 条`:''}</div>
  ${no.length?`<p class="small" style="margin:0">另外 ${no.length} 条不是你发的，会跳过，留在原处，也留在已选里。</p>`:''}`,
  `<button class="btn ghost" id="mdNo">取消</button><button class="btn acc" id="mdYes">移到回收站（${ok.length} 条）</button>`);
  $('mdNo').onclick=close;
  $('mdYes').onclick=()=>{const at=nowStr();ok.forEach(it=>{it.del={by:S.me,at};it.hist.push({by:S.me,at,w:'移到回收站'});delete S.sel[it.id]});close();render();toast(`${ok.length} 条已放进回收站，30 天内能恢复`+(no.length?`；${no.length} 条不是你发的，没删`:''))}}

/* 导出选中的：跨栏目就按栏目分成几个文件 */
function selExport(its){const FM=['Word','PDF','Markdown','Excel','CSV'],by={};its.forEach(i=>(by[i.sec]||(by[i.sec]=[])).push(i));const secs=SECS.map(s=>s.id).filter(s=>by[s]);
  const st={fm:new Set(['Word'])};
  const draw=()=>{$('shB').innerHTML=`<div class="small">导出选中的 ${its.length} 条${secs.length>1?`，来自 ${secs.length} 个栏目，每个栏目一个文件`:''}</div>
    <div class="small" style="white-space:pre-wrap">${secs.map(s=>'· '+SEC[s].n+'：'+by[s].length+' 条').join('\n')}</div>
    <div class="sec" style="margin-top:6px">格式（可以多选）</div><div class="chips">${FM.map(f=>`<button type="button" data-ef="${f}" aria-pressed="${st.fm.has(f)}">${f}</button>`).join('')}</div>`};
  sheet('导出选中的','',`<button class="btn ghost" id="eNo">取消</button><button class="btn acc" id="eGo">导出</button>`);draw();
  $('shB').onclick=e=>{const b=e.target.closest('[data-ef]');if(b){const f=b.dataset.ef;st.fm.has(f)?st.fm.delete(f):st.fm.add(f);if(!st.fm.size)st.fm.add(f);draw()}};
  $('eNo').onclick=close;
  $('eGo').onclick=async()=>{$('eGo').disabled=true;
    const pws=st.fm.has('PDF')?secs.map(()=>window.open('','_blank')):null;
    try{const out=[];for(let i=0;i<secs.length;i++){const s=secs[i];await doExport(by[s],s,[...st.fm],out,pws?pws[i]:undefined)}
      const r=await saveMany('导出-'+today(),out);close();toast('导出好了：'+secs.length+' 个栏目，'+[...st.fm].join('、')+(r.zip?`（${out.length} 个文件已合并成一个 zip）`:''));
    }catch(err){toast('导出失败：'+(err.message||err));$('eGo').disabled=false}}}

/* ===== 生成报告：选资料时可以筛选（搜索、栏目、案件、标签），文件整合按文件夹一起选 ===== */
function repMatch(i){const q=(S.rq||'').trim().toLowerCase();if(q&&!String(text(i)||'').toLowerCase().includes(q))return false;
  if(S.rsec&&i.sec!==S.rsec)return false;
  if(S.rcase){const c=(S.cases||[]).find(x=>x.id===+S.rcase);if(!c||!caseHit(c,i))return false}
  if(S.rtag&&!(i.tags||[]).includes(S.rtag))return false;
  if(S.ronly&&!S.sel[i.id])return false;return true}
function repPicker(){const all=seen(),hit=all.filter(repMatch),hs=hit.filter(i=>S.sel[i.id]).length;
  const tags=[...new Set(all.flatMap(i=>i.tags||[]))].sort((a,b)=>a.localeCompare(b,'zh'));
  const ck=i=>`<label class="ck"><input type="checkbox" data-sel="${i.id}" ${S.sel[i.id]?'checked':''}><span>${esc(i.title)}${(i.files||[]).length?` <span class="small">· 附件 ${i.files.length}</span>`:''}</span></label>`;
  const filesTree=g=>{const by={};g.forEach(i=>{const p=(i.ex&&i.ex.folder||'').trim()||'（还没放进文件夹）';(by[p]||(by[p]=[])).push(i)});
    return Object.keys(by).sort((a,b)=>a.localeCompare(b,'zh')).map(p=>{const ids=by[p].map(i=>i.id),on=ids.every(id=>S.sel[id]);
      return `<div class="rfold"><label class="ck rfh"><input type="checkbox" data-rfold="${ids.join(',')}" ${on?'checked':''}><b>📁 ${esc(p)}</b><span class="small">${ids.length} 条</span></label><div class="rfk">${by[p].map(ck).join('')}</div></div>`}).join('')};
  return `<div class="rfilt">
    <input type="search" id="rq" placeholder="搜索标题、正文、标签……" value="${esc(S.rq||'')}" aria-label="筛选资料">
    <select id="rsec" aria-label="栏目"><option value="">全部栏目</option>${SECS.filter(s=>all.some(i=>i.sec===s.id)).map(s=>`<option value="${s.id}"${S.rsec===s.id?' selected':''}>${s.n}</option>`).join('')}</select>
    ${(S.cases||[]).length?`<select id="rcase" aria-label="案件"><option value="">全部案件</option>${S.cases.map(c=>`<option value="${c.id}"${+S.rcase===c.id?' selected':''}>${esc(c.n)}</option>`).join('')}</select>`:''}
    ${tags.length?`<select id="rtag" aria-label="标签"><option value="">全部标签</option>${tags.map(t=>`<option${S.rtag===t?' selected':''}>${esc(t)}</option>`).join('')}</select>`:''}
    <label class="ck" style="margin:0"><input type="checkbox" id="ronly" ${S.ronly?'checked':''}>只看已选的</label></div>
  <div class="rbulk"><span class="small">筛出 ${hit.length} 条，其中已选 ${hs} 条</span>${hit.length?`<button type="button" class="btn ghost" data-rall="1">全选这 ${hit.length} 条</button>`:''}${hs?`<button type="button" class="btn ghost" data-rnone="1">取消这 ${hs} 条</button>`:''}</div>
  ${SECS.map(s=>{const g=hit.filter(i=>i.sec===s.id);return g.length?`<div class="small" style="margin-top:10px;font-weight:600">${s.n}（${g.length}）</div>${s.id==='files'?filesTree(g):g.map(ck).join('')}`:''}).join('')||'<div class="small" style="margin-top:8px">没有符合条件的资料，换个条件试试。</div>'}`}
if(typeof document!=='undefined'){
  let _rqT=0;
  document.addEventListener('input',e=>{if(e.target.id==='rq'&&!e.isComposing){S.rq=e.target.value;S.repOpen=true;clearTimeout(_rqT);_rqT=setTimeout(()=>{if(S.page!=='report')return;const cur=$('rq'),p=cur?cur.selectionStart:S.rq.length;render();const q=$('rq');if(q){q.focus();try{q.setSelectionRange(p,p)}catch{}}},160)}});
  document.addEventListener('compositionend',e=>{if(e.target&&e.target.id==='rq')e.target.dispatchEvent(new Event('input',{bubbles:true}))},true);
  document.addEventListener('change',e=>{const t=e.target;
    if(['rsec','rcase','rtag'].includes(t.id)){S[t.id]=t.value;S.repOpen=true;render();return}
    if(t.id==='ronly'){S.ronly=t.checked;S.repOpen=true;render();return}
    if(t.id==='rAtt'){S.ratt=t.checked;render();return}
    if(t.dataset&&t.dataset.rfold){t.dataset.rfold.split(',').map(Number).forEach(id=>{if(t.checked)S.sel[id]=true;else delete S.sel[id]});S.repOpen=true;render()}});
  document.addEventListener('click',e=>{const b=e.target.closest('[data-rall],[data-rnone]');if(!b)return;const hit=seen().filter(repMatch);hit.forEach(i=>{if(b.dataset.rall)S.sel[i.id]=true;else delete S.sel[i.id]});S.repOpen=true;render()})}

/* ===== 报告连附件一起下载：Word 和附件打包成一个 zip ===== */
const repFiles=its=>its.flatMap(i=>(i.files||[]).filter(f=>f.vers&&f.vers[0]&&f.vers[0].a).map(f=>[i,f]));
const zipSafe=s=>String(s||'').replace(/[\\/:*?"<>|\u0000-\u001f]/g,'_').replace(/\s+/g,' ').trim().slice(0,60)||'未命名';
function zipBin(files){const te=new TextEncoder(),parts=[],cen=[];let off=0;
  for(const [name,data0] of files){const nb=te.encode(name),data=typeof data0==='string'?te.encode(data0):data0,crc=crc32(data);
    const h=new DataView(new ArrayBuffer(30));h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint16(6,0x0800,true);h.setUint32(14,crc,true);h.setUint32(18,data.length,true);h.setUint32(22,data.length,true);h.setUint16(26,nb.length,true);
    parts.push(new Uint8Array(h.buffer),nb,data);
    const c=new DataView(new ArrayBuffer(46));c.setUint32(0,0x02014b50,true);c.setUint16(4,20,true);c.setUint16(6,20,true);c.setUint16(8,0x0800,true);c.setUint32(16,crc,true);c.setUint32(20,data.length,true);c.setUint32(24,data.length,true);c.setUint16(28,nb.length,true);c.setUint32(42,off,true);
    cen.push(new Uint8Array(c.buffer),nb);off+=30+nb.length+data.length}
  const cs=cen.reduce((a,x)=>a+x.length,0),e=new DataView(new ArrayBuffer(22));e.setUint32(0,0x06054b50,true);e.setUint16(8,files.length,true);e.setUint16(10,files.length,true);e.setUint32(12,cs,true);e.setUint32(16,off,true);
  return new Blob([...parts,...cen,new Uint8Array(e.buffer)],{type:'application/zip'})}
async function repZip(btn){const {its}=report(),fs=repFiles(its),tot=fs.reduce((a,[,f])=>a+((f.vers[0]||{}).n||0),0);
  if(tot>700*1048576&&!confirm(`附件一共 ${size(tot)}，打包要下载很久，手机上可能会卡住。还要继续吗？`))return;
  const old=btn.textContent;btn.disabled=true;const out=[],bad=[],used=new Set();
  try{const docx=new Uint8Array(await reportDocx().arrayBuffer());out.push([zipSafe(S.rtitle)+'.docx',docx]);
    for(const [k,[it,f]] of fs.entries()){btn.textContent=`打包附件 ${k+1}/${fs.length}……`;
      if(((f.vers[0]||{}).n||0)>150*1048576){bad.push(f.name+'（超过 150 MB，没打包，请单独下载）');continue}
      try{const b=await fetchFileBlob(f.vers[0]);let p=`附件/No.${String(it.id).padStart(4,'0')} ${zipSafe(it.title)}/${zipSafe(f.name)}`;while(used.has(p))p=p.replace(/(\.[^./]*)?$/,'_2$1');used.add(p);out.push([p,new Uint8Array(await b.arrayBuffer())])}
      catch(err){bad.push(f.name+'：'+(err.message||err))}}
    if(bad.length)out.push(['没打包进来的附件.txt','这些附件没打包进来，可以在 app 里单独下载：\r\n'+bad.join('\r\n')]);
    btn.textContent='正在生成 zip……';saveBlob(zipSafe(S.rtitle)+'.zip',zipBin(out));
    toast(`下载好了：Word 和 ${out.length-1-(bad.length?1:0)} 个附件`+(bad.length?`，${bad.length} 个没打包（zip 里有说明）`:''))}
  catch(err){console.error(err);toast('打包出错：'+(err.message||err))}
  finally{btn.disabled=false;btn.textContent=old}}
