/* ===== 浏览：返回上一步、长正文折叠、跳到划线、附件在 app 里打开、点统计条筛选 ===== */

/* —— 长正文折叠：超过这个字数才折叠，只超一点点（不到 1.3 倍）就整段显示。想改字数只改这两个数字 —— */
const FOLD={phone:150,pc:300,slack:1.3};
const isPhone=()=>typeof matchMedia==='function'&&matchMedia('(max-width:600px)').matches;
const foldLim=()=>isPhone()?FOLD.phone:FOLD.pc;
function foldCut(b,lim){/* 尽量停在句号、问号、换行这些地方，读起来不会断在半句 */
  const lo=Math.floor(lim*.8),hi=Math.min(b.length,Math.ceil(lim*1.15));let best=-1;
  for(let i=lo;i<hi;i++)if(/[。！？!?；;\n]/.test(b[i]))best=i+1;
  return best>0?best:lim}
const needFold=b=>String(b||'').length>foldLim()*FOLD.slack;

/* —— 返回上一步 —— 每换一个页面、栏目、筛选，都记一步；手机返回键、浏览器返回、左上角“‹ 返回”都能退回，并回到原来的展开状态和滚动位置 */
const NAVX={ready:false,cur:0,n:0,key:'',mem:{},restoring:false,skip:0,exitAt:0};
const navKey=()=>JSON.stringify([S.page,S.col||'',S.place||'',S.topic||'',S.stF||null,S.from||'',S.to||'',S.mem||[],S.act||[],S.caseId||null,S.caseSec||'',S.bcur||null]);
const navSnap=()=>({page:S.page,q:S.q||'',gq:S.gq||'',col:S.col||'',place:S.place||'',topic:S.topic||'',stF:S.stF||null,from:S.from||'',to:S.to||'',mem:[...(S.mem||[])],act:[...(S.act||[])],caseId:S.caseId??null,caseSec:S.caseSec||'',bcur:S.bcur??null,open:{...(S.open||{})},full:{...(S.full||{})},fdOpen:{...(S.fdOpen||{})},y:(NAVX.mem[NAVX.cur]||{}).y||0});
function navAfter(){
  if(typeof history==='undefined'||!history.replaceState)return;
  if(!NAVX.ready){NAVX.ready=true;NAVX.key=navKey();NAVX.mem[0]=navSnap();try{history.replaceState({bird:0,root:1,nav:{...NAVX.mem[0],open:{},full:{},fdOpen:{}}},'')}catch(e){}backBtnUI();return}
  if(NAVX.restoring)return;
  const k=navKey();
  if(k===NAVX.key){const y=(NAVX.mem[NAVX.cur]||{}).y;NAVX.mem[NAVX.cur]={...navSnap(),y};return}
  const idx=++NAVX.n;NAVX.cur=idx;NAVX.key=k;NAVX.mem[idx]={...navSnap(),y:0};
  try{history.pushState({bird:idx,nav:{...NAVX.mem[idx],open:{},full:{},fdOpen:{}}},'')}catch(e){}
  backBtnUI()}
function navRestore(idx,st){
  const sn=NAVX.mem[idx]||(st&&st.nav);if(!sn)return;
  NAVX.restoring=true;
  try{Object.assign(S,{page:sn.page,q:sn.q,gq:sn.gq,col:sn.col,place:sn.place,topic:sn.topic,stF:sn.stF,from:sn.from,to:sn.to,mem:[...sn.mem],act:[...sn.act],caseId:sn.caseId,caseSec:sn.caseSec,bcur:sn.bcur,open:{...sn.open},full:{...(sn.full||{})},fdOpen:{...(sn.fdOpen||{})}});
    render()}finally{NAVX.restoring=false}
  NAVX.cur=idx;NAVX.key=navKey();NAVX.mem[idx]={...navSnap(),y:sn.y||0};
  const y=sn.y||0;scrollTo(0,y);requestAnimationFrame(()=>scrollTo(0,y));setTimeout(()=>{if(Math.abs(scrollY-y)>40)scrollTo(0,y)},350);
  backBtnUI()}
function navBack(){if(typeof history!=='undefined'&&history.state&&!history.state.root)history.back()}
function backBtnUI(){const b=document.getElementById('backBtn');if(!b)return;const on=!!(history.state&&history.state.bird!=null&&!history.state.root)||!!(history.state&&history.state.ov);b.hidden=!on}
if(typeof addEventListener==='function'){
  let st=0;addEventListener('scroll',()=>{if(st)return;st=setTimeout(()=>{st=0;if(NAVX.mem[NAVX.cur])NAVX.mem[NAVX.cur].y=scrollY},120)},{passive:true});
  addEventListener('popstate',e=>{
    if(NAVX.skip>0){NAVX.skip--;backBtnUI();return}
    const st=e.state||{};let closed=false;
    if($('sheet').classList.contains('on')){close();closed=true}
    if($('side').classList.contains('on')){$('side').classList.remove('on');$('scrim').classList.remove('on');closed=true}
    if(st.bird==null){backBtnUI();return}
    if(st.bird!==NAVX.cur)navRestore(st.bird,st);
    if(st.ov&&!closed){NAVX.skip++;history.back();return}
    if(st.root&&!closed){NAVX.exitAt=Date.now();toast('已经回到最开头，再按一次返回就会离开小鸟重案组')}
    backBtnUI()});
}
/* 打开面板或手机侧栏时也记一步：按返回先关掉面板，不会直接跳走 */
function ovWatch(){
  if(typeof MutationObserver==='undefined')return;
  const on=()=>$('sheet').classList.contains('on')||$('side').classList.contains('on');let was=on();
  const mo=new MutationObserver(()=>{const now=on();if(now===was)return;was=now;
    if(now){if(!(history.state&&history.state.ov)){try{history.pushState({...(history.state||{}),root:0,ov:1,under:history.state&&history.state.root?1:0},'')}catch(e){}}backBtnUI()}
    else setTimeout(()=>{if(!on()&&history.state&&history.state.ov){NAVX.skip++;history.back()}},0)});
  ['sheet','side'].forEach(id=>{const el=document.getElementById(id);if(el)mo.observe(el,{attributes:true,attributeFilter:['class']})})}
/* 左上角看得见的“‹ 返回” */
function backBtnMake(){const bar=document.querySelector('header.bar');if(!bar||document.getElementById('backBtn'))return;
  const b=document.createElement('button');b.id='backBtn';b.type='button';b.className='backbtn';b.hidden=true;b.title='返回上一步';b.setAttribute('aria-label','返回上一步');b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 5 7.5 12l7 7"/></svg><span>返回</span>';
  b.onclick=()=>{if($('sheet').classList.contains('on')||$('side').classList.contains('on')){if(history.state&&history.state.ov){history.back();return}close();$('side').classList.remove('on');$('scrim').classList.remove('on');return}navBack()};
  const m=document.getElementById('menu');if(m&&m.nextSibling)bar.insertBefore(b,m.nextSibling);else bar.insertBefore(b,bar.firstChild)}
HOOK.afterRender.push(()=>{backBtnMake();navAfter()});
if(typeof document!=='undefined'&&document.getElementById('sheet'))ovWatch();

/* —— 跳到划线原文：点划线备注里引用的那段，跳回原文那一处并闪一下；正文折叠着就先展开 —— */
function jumpNote(id,nid){
  const it=find(id);if(!it)return;const n=it.notes.find(x=>x.id===+nid);if(!n)return;
  if($('sheet').classList.contains('on'))close();
  if(S.page!==it.sec&&S.page!=='search'){go(it.sec);revealItem(it)}
  S.open[it.id]=true;S.hideHL=false;if(nf(n)==='body'&&needFold(it.body)&&n.e>foldCut(it.body,foldLim()))(S.full||(S.full={}))[it.id]=true;
  if(S.mem.length&&!memOK(n.by,it)&&!n.rep.some(x=>memOK(x.by,it))){S.mem=[];toast('先清除了成员筛选，才能看到这条划线')}
  render();
  const m=document.querySelector(`mark[data-note="${it.id}:${n.id}"]`);
  if(!m){const c=document.getElementById('note-'+it.id+'-'+n.id);if(c)c.scrollIntoView({block:'center'});toast('原文后来改过，找不到这段了');return}
  m.scrollIntoView({block:'center'});m.classList.remove('flash');void m.offsetWidth;m.classList.add('flash');setTimeout(()=>m.classList.remove('flash'),1700)}

/* —— 点统计条＝筛选：下面只列出这一条对应的放生记录 —— */
const stMatch=(it,f)=>{if(!f)return true;const k=f.k,by=f.by;
  if(by==='sp'){const r=spRows(it);return k==='不明'?!r.length:r.some(x=>x.n===k)}
  if(by==='site')return (plc(it)||'不明')===k;
  if(by==='who')return (unk(it.ex&&it.ex.who)?'不明':it.ex.who)===k;
  if(by==='from')return (unk(it.ex&&it.ex.from)?'不明':it.ex.from)===k;
  return ((it.d1||'').slice(0,4)||'不明')===k};
const ST_N={sp:'物种',site:'地点',who:'谁放的',from:'动物从哪来',year:'年份'};

/* —— 附件在 app 里打开：能预览的直接看，旁边就能下载 —— */
const VIEW={url:{},blob:{}};
const vKind=n=>{const e=extOf(n);return /^(jpg|jpeg|png|gif|webp|bmp|svg|heic|heif|avif)$/.test(e)?'img':e==='pdf'?'pdf':/^(mp4|mov|webm|m4v|ogv)$/.test(e)?'video':/^(m4a|mp3|wav|aac|ogg|oga|flac|opus|amr)$/.test(e)?'audio':/^(txt|md|csv|tsv|json|srt|vtt|xml|log)$/.test(e)?'text':/^(docx|pptx|xlsx|xls|ods)$/.test(e)?'office':/^(html|htm)$/.test(e)?'html':'none'};
async function vURL(f){const v=f.vers[0];if(f._src)return URL.createObjectURL(f._src);if(!v||!v.a)throw new Error('这个附件还没上传完');if(VIEW.url[v.a]&&Date.now()-VIEW.url[v.a].t<50*60000)return VIEW.url[v.a].u;const u=await fileURL(v.a);VIEW.url[v.a]={u,t:Date.now()};return u}
async function vBlob(f){const v=f.vers[0]||{};if(f._src)return f._src;const k=v.a;if(k&&VIEW.blob[k])return VIEW.blob[k];const r=await fetch(await vURL(f));if(!r.ok)throw new Error('下载失败（'+r.status+'）');const b=await r.blob();if(k&&b.size<60*1048576)VIEW.blob[k]=b;return b}
function viewFile(it,fi){
  if(!it||!it.files.length)return;fi=Math.max(0,Math.min(it.files.length-1,+fi||0));const f=it.files[fi],k=vKind(f.name),big=(f.vers[0]&&f.vers[0].n||0)>80*1048576;
  const tabs=it.files.length>1?`<div class="chips vtabs">${it.files.map((x,i)=>`<button type="button" data-vf="${i}" aria-pressed="${i===fi}">${esc(x.name.length>18?x.name.slice(0,7)+'…'+x.name.slice(-9):x.name)}</button>`).join('')}</div>`:'';
  sheet(f.name,`${tabs}<div class="small">${KIND(f.name)} · ${esc((f.vers[0]||{}).s||'')}${f.cap?' · '+esc(f.cap):''}</div><div class="vbox" id="vBox"><div class="small">正在打开……</div></div>`,
  `<button class="btn ghost" id="vClose">关闭</button>${it.files.length>1?`<button class="btn ghost" id="vAll">全部下载（${it.files.length} 个）</button>`:''}<button class="btn acc" id="vDl">下载</button>`);
  $('vClose').onclick=close;
  $('vDl').onclick=()=>{toast('下载中：'+f.name);downloadFile(f).catch(err=>toast(f.name+' 下载失败：'+(err.message||err)))};
  if($('vAll'))$('vAll').onclick=()=>dlSheet(it);
  $('shB').onclick=e=>{const b=e.target.closest('[data-vf]');if(b)viewFile(it,+b.dataset.vf)};
  const box=$('vBox'),put=h=>{if(document.getElementById('vBox')===box)box.innerHTML=h},bad=m=>put(`<div class="vnone"><b>${m}</b><div class="small">点下面的“下载”，用手机或电脑里的软件打开。</div></div>`);
  (async()=>{try{
    if(k==='img'){const u=await vURL(f);put(`<img class="vimg" src="${esc(u)}" alt="${esc(f.cap||f.name)}">`);const im=box.querySelector('img');if(im)im.onerror=()=>bad(/heic|heif/i.test(f.name)?'这台设备打不开 HEIC 照片':'这张图片在 app 里显示不出来')}
    else if(k==='video'||k==='audio'){const u=await vURL(f);put(k==='video'?`<video class="vvid" src="${esc(u)}" controls playsinline preload="metadata"></video>`:`<audio class="vaud" src="${esc(u)}" controls preload="metadata"></audio>`);const m=box.querySelector('video,audio');if(m)m.onerror=()=>bad('这个格式这台设备播放不了')}
    else if(k==='pdf'){if(big){bad('PDF 太大，在 app 里打开会很慢');return}await loadScript('vendor/pdfjs/pdf.min.js');const L=window.pdfjsLib;L.GlobalWorkerOptions.workerSrc='vendor/pdfjs/pdf.worker.min.js';
      const doc=await L.getDocument({data:new Uint8Array(await (await vBlob(f)).arrayBuffer()),cMapUrl:'vendor/pdfjs/cmaps/',cMapPacked:true}).promise;
      put(`<div class="small">共 ${doc.numPages} 页</div><div class="vpdf" id="vPdf"></div>`);const wrap=box.querySelector('#vPdf');let shown=0;
      const more=async n=>{const end=Math.min(doc.numPages,shown+n);for(let i=shown+1;i<=end;i++){if(document.getElementById('vBox')!==box)return;const pg=await doc.getPage(i),w=Math.min(900,box.clientWidth||600),vp0=pg.getViewport({scale:1}),sc=w/vp0.width,dpr=Math.min(2,devicePixelRatio||1),vp=pg.getViewport({scale:sc*dpr});const c=document.createElement('canvas');c.width=vp.width;c.height=vp.height;c.style.width=(vp.width/dpr)+'px';wrap.appendChild(c);await pg.render({canvasContext:c.getContext('2d'),viewport:vp}).promise}shown=end;
        box.querySelector('.vmore')?.remove();if(shown<doc.numPages){const b=document.createElement('button');b.className='btn ghost vmore';b.textContent=`再看 ${Math.min(5,doc.numPages-shown)} 页（还剩 ${doc.numPages-shown} 页）`;b.onclick=()=>{b.disabled=true;b.textContent='正在翻页……';more(5)};box.appendChild(b)}};
      await more(3)}
    else if(k==='text'||k==='html'){if(big){bad('文件太大，在 app 里打开会很慢');return}let t=await (await vBlob(f)).text();if(k==='html')t=t.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi,'').replace(/<[^>]+>/g,' ').replace(/[ \t]+/g,' ');put(`<pre class="vtxt">${esc(t.slice(0,200000))}</pre>${t.length>200000?'<div class="small">太长了，只显示前面一部分，全文请下载。</div>':''}`)}
    else if(k==='office'){const t=f.txt||(big?'':(await extractText(await vBlob(f),f.name)).txt);if(!t){bad('这种文件在 app 里只能看文字，这个没有抽到文字');return}put(`<div class="small">只显示文字，排版、图片和表格样式要下载后用 Word、Excel 或 WPS 打开才看得到。</div><pre class="vtxt">${esc(t.slice(0,200000))}</pre>`)}
    else bad('这种文件在 app 里打不开')
  }catch(err){bad('没打开：'+esc(err.message||String(err)))}})()}

/* 点击：打开附件、跳到划线、展开全文、统计条筛选 */
document.addEventListener('click',e=>{
  const t=e.target.closest('[data-vw],[data-dlf],[data-jn],[data-full],[data-stf],[data-stfx]');if(!t)return;
  if(t.dataset.dlf){const [id,fi]=t.dataset.dlf.split(':'),it=find(id),f=it&&it.files[+fi];if(f){toast('下载中：'+f.name);downloadFile(f).catch(err=>toast(f.name+' 下载失败：'+(err.message||err)))}e.stopPropagation();return}
  if(t.dataset.vw){const [id,fi]=t.dataset.vw.split(':');viewFile(find(id),+fi||0);e.stopPropagation();return}
  if(t.dataset.jn){e.preventDefault();const [id,n]=t.dataset.jn.split(':');jumpNote(id,n);return}
  if(t.dataset.full){const id=+t.dataset.full,fu=S.full||(S.full={});const was=!!fu[id];fu[id]=!was;render();if(was){const el=document.querySelector(`[data-body="${id}"]`);if(el)el.scrollIntoView({block:'nearest'})}return}
  if(t.dataset.stf!==undefined){const k=t.dataset.stf,by=S.stBy||'sp';S.stF=S.stF&&S.stF.by===by&&S.stF.k===k?null:{by,k};render();if(S.stF)setTimeout(()=>document.getElementById('stHit')?.scrollIntoView({block:'start',behavior:'smooth'}),30);return}
  if(t.dataset.stfx){S.stF=null;render();return}
},true);
