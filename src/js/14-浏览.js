/* ===== 浏览：返回上一步、长正文折叠、跳到划线、附件在 app 里打开、点统计条筛选 ===== */

/* —— 长正文折叠：按“看起来有几行”算，空行也算一行。超过这个行数才折叠，只超一点点（不到 1.3 倍）就整段显示。想改行数只改这两个数字 —— */
const FOLD={phone:8,pc:8,slack:1.3};
const isPhone=()=>typeof matchMedia==='function'&&matchMedia('(max-width:600px)').matches;
const foldLim=()=>isPhone()?FOLD.phone:FOLD.pc;
/* 一行大约放几个字：手机按屏幕宽算，电脑按卡片宽算 */
const foldCPL=()=>{const w=typeof innerWidth==='number'?innerWidth:1200;return isPhone()?Math.max(12,Math.floor((w-64)/16)):Math.max(24,Math.min(56,Math.floor((Math.min(w-280,1060)-80)/16)))};
const lineW=ch=>/[\x00-\xff]/.test(ch)?.55:1;
/* 从头数行，数到第 lim 行结束的地方（返回字的位置）；不到 lim 行就返回全文长度 */
function foldAt(b,lim){const cpl=foldCPL();let ln=1,w=0;for(let i=0;i<b.length;i++){const c=b[i];if(c==='\n'){if(ln>=lim)return i;ln++;w=0;continue}w+=lineW(c);if(w>cpl){if(ln>=lim)return i;ln++;w=lineW(c)}}return b.length}
const foldLines=b=>{const cpl=foldCPL();return String(b||'').split('\n').reduce((n,p)=>{let w=0;for(const c of p)w+=lineW(c);return n+Math.max(1,Math.ceil(w/cpl))},0)};
function foldCut(b,lim){/* 尽量停在句号、问号、换行这些地方，读起来不会断在半句 */
  const end=foldAt(b,lim),lo=Math.floor(end*.75);let best=-1;
  for(let i=lo;i<end;i++)if(/[。！？!?；;\n]/.test(b[i]))best=i+1;
  let cut=best>0?best:end;if(cut>0&&/[\uD800-\uDBFF]/.test(b[cut-1]||''))cut--;return b.slice(0,cut).replace(/\s+$/,'').length||cut}
const needFold=b=>foldLines(b)>foldLim()*FOLD.slack;

/* —— 返回上一步 —— 每换一个页面、栏目、筛选，都记一步；手机返回键、浏览器返回、左上角“‹ 返回”都能退回，并回到原来的展开状态和滚动位置 */
const NAVX={ready:false,cur:0,n:0,key:'',mem:{},restoring:false,skip:0,exitAt:0};
const navKey=()=>JSON.stringify([S.page,S.col||'',S.place||'',S.topic||'',S.stF||null,S.fx||{},S.ctab||'',S.from||'',S.to||'',S.mem||[],S.act||[],S.caseId||null,S.caseSec||'',S.bcur||null,S.msp||'',S.mscene||[],S.mcore?1:0,S.m3d?1:0,S.msub||'',S.coreTab||'core']);
const navSnap=()=>({page:S.page,q:S.q||'',gq:S.gq||'',col:S.col||'',place:S.place||'',topic:S.topic||'',stF:S.stF||null,ctab:S.ctab||'',fx:JSON.parse(JSON.stringify(S.fx||{})),from:S.from||'',to:S.to||'',mem:[...(S.mem||[])],act:[...(S.act||[])],caseId:S.caseId??null,caseSec:S.caseSec||'',bcur:S.bcur??null,msp:S.msp||'',mscene:[...(S.mscene||[])],mcore:!!S.mcore,m3d:!!S.m3d,msub:S.msub||'',coreTab:S.coreTab||'core',open:{...(S.open||{})},full:{...(S.full||{})},fdOpen:{...(S.fdOpen||{})},y:(NAVX.mem[NAVX.cur]||{}).y||0,sy:(NAVX.mem[NAVX.cur]||{}).sy||0});
function navAfter(){
  if(typeof history==='undefined'||!history.replaceState)return;
  if(!NAVX.ready){NAVX.ready=true;NAVX.key=navKey();NAVX.mem[0]=navSnap();try{history.replaceState({bird:0,root:1,nav:{...NAVX.mem[0],open:{},full:{},fdOpen:{}}},'')}catch(e){}backBtnUI();return}
  if(NAVX.restoring)return;
  const k=navKey();
  if(k===NAVX.key){const y=(NAVX.mem[NAVX.cur]||{}).y;NAVX.mem[NAVX.cur]={...navSnap(),y};return}
  const idx=++NAVX.n;NAVX.cur=idx;NAVX.key=k;NAVX.mem[idx]={...navSnap(),y:0};
  try{history.pushState({bird:idx,nav:{...NAVX.mem[idx],open:{},full:{},fdOpen:{}}},'',navURL())}catch(e){}
  backBtnUI()}
/* 网址跟着栏目 / 板块走：#/section/栏目、#/module/1~6，方便复制给别人或从别处链接过来 */
const navURL=()=>location.pathname+location.search+(SEC[S.page]?'#/section/'+S.page:(/^mod[1-6]$/.test(S.page)?'#/module/'+S.page.slice(3):(S.page==='core'?'#/core':'')));
function navRestore(idx,st){
  const sn=NAVX.mem[idx]||(st&&st.nav);if(!sn)return;
  NAVX.restoring=true;
  try{Object.assign(S,{page:sn.page,q:sn.q,gq:sn.gq,col:sn.col,place:sn.place,topic:sn.topic,stF:sn.stF,ctab:sn.ctab||'',fx:JSON.parse(JSON.stringify(sn.fx||{})),from:sn.from,to:sn.to,mem:[...sn.mem],act:[...sn.act],caseId:sn.caseId,caseSec:sn.caseSec,bcur:sn.bcur,msp:sn.msp||'',mscene:[...(sn.mscene||[])],mcore:!!sn.mcore,m3d:!!sn.m3d,msub:sn.msub||'',coreTab:sn.coreTab||'core',open:{...sn.open},full:{...(sn.full||{})},fdOpen:{...(sn.fdOpen||{})}});
    render()}finally{NAVX.restoring=false}
  NAVX.cur=idx;NAVX.key=navKey();NAVX.mem[idx]={...navSnap(),y:sn.y||0};try{history.replaceState(history.state,'',navURL())}catch(e){}
  const sd=document.getElementById('side');if(sd){sd.scrollTop=sn.sy||0;requestAnimationFrame(()=>{sd.scrollTop=sn.sy||0})}NAVX.mem[idx].sy=sn.sy||0;
  const y=sn.y||0;scrollTo(0,y);requestAnimationFrame(()=>scrollTo(0,y));setTimeout(()=>{if(Math.abs(scrollY-y)>40)scrollTo(0,y)},350);
  backBtnUI()}
function navBack(){if(typeof history!=='undefined'&&history.state&&!history.state.root)history.back()}
function backBtnUI(){const b=document.getElementById('backBtn');if(!b)return;const on=!!(history.state&&history.state.bird!=null&&!history.state.root)||!!(history.state&&history.state.ov);b.hidden=!on}
if(typeof addEventListener==='function'){
  let st=0;addEventListener('scroll',()=>{if(st)return;st=setTimeout(()=>{st=0;if(NAVX.mem[NAVX.cur])NAVX.mem[NAVX.cur].y=scrollY},120)},{passive:true});
  /* 左边栏目列表滚到哪里也记下，按返回时一起回去 */
  document.addEventListener('scroll',e=>{if(e.target&&e.target.id==='side'&&NAVX.mem[NAVX.cur])NAVX.mem[NAVX.cur].sy=e.target.scrollTop},{passive:true,capture:true});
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
  const it=find(id);if(!it)return;const n=it.notes.find(x=>String(x.id)===String(nid));if(!n)return;
  if($('sheet').classList.contains('on'))close();
  openItPage(it);
  if(typeof openItemDetail==='function')openItemDetail(it.id);else S.open[it.id]=true;
  S.hideHL=false;if(nf(n)==='body'&&needFold(it.body)&&n.e>foldCut(it.body,foldLim()))(S.full||(S.full={}))[it.id]=true;
  if(S.mem.length&&!memOK(n.by,it)&&!n.rep.some(x=>memOK(x.by,it))){S.mem=[];toast('先清除了成员筛选，才能看到这条划线')}
  render();
  const m=document.querySelector(`#rdrawer.on mark[data-note="${it.id}:${n.id}"]`)||document.querySelector(`mark[data-note="${it.id}:${n.id}"]`);
  if(!m){const c=document.getElementById('note-'+it.id+'-'+n.id);if(c)c.scrollIntoView({block:'center'});toast('原文后来改过，找不到这段了');return}
  m.scrollIntoView({block:'center'});m.classList.remove('flash');void m.offsetWidth;m.classList.add('flash');setTimeout(()=>m.classList.remove('flash'),1700)}

/* —— 点统计条＝筛选：下面只列出这一条对应的放生记录 —— */
const stMatch=(it,f)=>{if(!f)return true;const k=f.k,by=f.by;
  if(by==='sp'){const r=spRows(it);return k==='不明'?!r.length:r.some(x=>x.n===k)}
  if(by==='site')return ((typeof plAlias==='function'?plAlias(plc(it)):plc(it))||'不明')===k;
  if(by==='who')return (unk(it.ex&&it.ex.who)?'不明':it.ex.who)===k;
  if(by==='from')return (unk(it.ex&&it.ex.from)?'不明':it.ex.from)===k;
  return ((it.d1||'').slice(0,4)||'不明')===k};
const ST_N={sp:'物种',site:'地点',who:'谁放的',from:'动物从哪来',year:'年份'};

/* —— 附件在 app 里打开：能预览的直接看，旁边就能下载 —— */
const VIEW={url:{},blob:{},bOrd:[],bBytes:0};
const vKind=n=>{const e=extOf(n);return /^(jpg|jpeg|png|gif|webp|bmp|svg|heic|heif|avif)$/.test(e)?'img':e==='pdf'?'pdf':/^(mp4|mov|webm|m4v|ogv)$/.test(e)?'video':/^(m4a|mp3|wav|aac|ogg|oga|flac|opus|amr)$/.test(e)?'audio':/^(txt|md|csv|tsv|json|srt|vtt|xml|log)$/.test(e)?'text':/^(docx|pptx|xlsx|xls|ods)$/.test(e)?'office':/^(html|htm)$/.test(e)?'html':'none'};
/* 本机还没传完的文件：每个文件只做一个预览地址，反复打开不会越积越多 */
const SRCURL=typeof WeakMap!=='undefined'?new WeakMap():null;
async function vURL(f){const v=f.vers[0];if(f._src){if(!SRCURL)return URL.createObjectURL(f._src);if(!SRCURL.has(f._src))SRCURL.set(f._src,URL.createObjectURL(f._src));return SRCURL.get(f._src)}if(!v||!v.a)throw new Error('这个附件还没上传完');if(VIEW.url[v.a]&&Date.now()-VIEW.url[v.a].t<50*60000)return VIEW.url[v.a].u;const u=await fileURL(v.a);VIEW.url[v.a]={u,t:Date.now()};return u}
/* 仓库给的临时链接不许网页直接读内容（只能整个下载），所以先试直接读，读不了就经我们自己的后台转一下 */
async function vBlob(f){const v=f.vers[0]||{};if(f._src)return f._src;const k=v.a;if(k&&VIEW.blob[k]){VIEW.bOrd=VIEW.bOrd.filter(x=>x!==k);VIEW.bOrd.push(k);return VIEW.blob[k]}const b=await fetchFileBlob(v);if(k&&b.size<=40*1048576){while(VIEW.bOrd.length&&(VIEW.bOrd.length>=4||VIEW.bBytes+b.size>40*1048576)){const old=VIEW.bOrd.shift();if(VIEW.blob[old]){VIEW.bBytes-=VIEW.blob[old].size||0;delete VIEW.blob[old]}}VIEW.blob[k]=b;VIEW.bOrd.push(k);VIEW.bBytes+=b.size||0}return b}
async function fetchFileBlob(v){if(!v||!v.a)throw new Error('这个附件还没上传完');let r=null;
  try{r=await fetch(await vURL({vers:[v]}));if(!r.ok)r=null}catch(e){r=null}
  if(!r&&member()){r=await fnFetch(`${CFG.url}/functions/v1/files?raw=${v.a}`);if(!r.ok){const j=await r.json().catch(()=>({}));throw new Error(j.error||('读不到附件（'+r.status+'）'))}}
  if(!r)throw new Error('网络不通，读不到这个附件');return await r.blob()}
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
  const t=e.target.closest('[data-vw],[data-dlf],[data-jn],[data-full],[data-stf],[data-stfx],[data-link],[data-vers]');if(!t)return;
  if(t.dataset.vers){versSheet(find(t.dataset.vers));return}
  if(t.dataset.link){const u=location.origin+location.pathname+'#/item/'+t.dataset.link,show=()=>sheet('这条资料的网址',`<p class="small" style="margin:0">没能自动复制，请长按下面的网址复制。组员打开要先登录。</p><input type="text" readonly value="${esc(u)}" style="width:100%" onfocus="this.select()">`,'');try{navigator.clipboard.writeText(u).then(()=>toast('网址已复制，组员登录后打开就能直接看到这条'),show)}catch(err){show()}return}
  if(t.dataset.dlf){const [id,fi]=t.dataset.dlf.split(':'),it=find(id),f=it&&it.files[+fi];if(f){toast('下载中：'+f.name);downloadFile(f).catch(err=>toast(f.name+' 下载失败：'+(err.message||err)))}e.stopPropagation();return}
  if(t.dataset.vw){const [id,fi]=t.dataset.vw.split(':');viewFile(find(id),+fi||0);e.stopPropagation();return}
  if(t.dataset.jn){e.preventDefault();const [id,n]=t.dataset.jn.split(':');jumpNote(id,n);return}
  if(t.dataset.full){const id=+t.dataset.full,fu=S.full||(S.full={});const was=!!fu[id];fu[id]=!was;render();if(was){const el=document.querySelector(`[data-body="${id}"]`);if(el&&el.getBoundingClientRect().top<70)(el.closest('[data-id]')||el).scrollIntoView({block:'start'});else if(el)el.scrollIntoView({block:'nearest'})}return}
  if(t.dataset.stf!==undefined){const k=t.dataset.stf,by=S.stBy||'sp';S.stF=S.stF&&S.stF.by===by&&S.stF.k===k?null:{by,k};render();if(S.stF)setTimeout(()=>document.getElementById('stHit')?.scrollIntoView({block:'start',behavior:'smooth'}),30);return}
  if(t.dataset.stfx){S.stF=null;render();return}
},true);

/* —— 每个栏目、每条资料都有自己的网址 ——
   栏目：…/bird82/#/section/栏目代号（比如 #/section/field）
   资料：…/bird82/#/item/编号（比如 #/item/102，就是卡片左上角 No.0102 的数字）
   打开网址就直接跳到那个栏目，或者跳到那条资料并展开。资料被删了、或者这个账号看不到时，会说一声，然后回到首页。 */
const ROUTE={done:false};
/* 跳到某条资料：打开它所在的栏目（6 大板块视图下则打开它所属的板块），展开这张卡片，滚过去闪一下 */
const openItPage=it=>{
  if(VIEWMODE==='mod'&&it.sec!=='inbox'){
    const pg='mod'+getDisplayModule(it);
    if(S.page!==pg){S.msp='';S.mscene=[];S.mcore=false;S.m3d=false;S.msub='';go(pg)}
    else if(S.q||S.msp||(S.mscene&&S.mscene.length)||S.mcore||S.m3d||S.msub){S.msp='';S.mscene=[];S.mcore=false;S.m3d=false;S.msub='';S.q=''}
    return;
  }
  if(isWaterSite(it)){if(S.page!=='timeline'){S.waterOpen=true;S.waterDist='';go('timeline')}else{S.waterOpen=true;S.waterDist=''}}
  else if(S.page!==it.sec&&S.page!=='search'){go(it.sec);revealItem(it)}
};
function gotoItem(it){if(it&&it.sec==='inbox'&&!it.del){if($('sheet').classList.contains('on'))close();S.tdyF='all';S.tdyFocus=it.id;go('tidy');setTimeout(()=>{const e=$('tdy-'+it.id);if(e)e.scrollIntoView({block:'center'})},60);return}if(!it||it.del)return;if($('sheet').classList.contains('on'))close();S.q='';openItPage(it);if(VIEWMODE!=='mod')revealItem(it);if(typeof openItemDetail==='function')openItemDetail(it.id);else S.open[it.id]=true;render();
  const el=document.querySelector(`#main [data-id="${it.id}"]`);if(el){el.scrollIntoView({block:'start'});el.classList.add('flash');setTimeout(()=>el.classList.remove('flash'),1600)}}
function routeHash(){
  const h=(typeof location!=='undefined'&&location.hash||'').replace(/^#\/?/,'');if(!h)return false;
  const [k,v]=h.split('/').map(x=>{try{return decodeURIComponent(x||'')}catch(e){return x||''}});
  if(k==='core'){go('core');return true}
  if(k==='section'){if(SEC[v]){go(v);return true}if(['home','log','board','map','anjian','gaptable','report','tidy'].includes(v)){go(v);return true}toast('没有这个栏目：'+v);return false}
  if(k==='module'){if(/^[1-6]$/.test(v)){go('mod'+v);return true}toast('没有这个板块：'+v);return false}
  if(k==='item'){const id=parseInt(v,10),it=Number.isFinite(id)?S.items.find(x=>x.id===id):null;
    if(!it||it.del||!(member()||it.vis==='public')){go('home');toast(it&&it.del?'这条资料（No.'+String(id).padStart(4,'0')+'）已经被删除，在回收站里':member()?'找不到这条资料（No.'+String(id).padStart(4,'0')+'），可能已经被彻底删除':'这条资料只给组内看，先登录再打开这个网址');return false}
    gotoItem(it);
    try{history.replaceState(history.state,'',location.pathname+location.search+'#/item/'+it.id)}catch(e){}return true}
  return false}
HOOK.afterRender.push(()=>{if(ROUTE.done||!LOADED)return;if(SESSION&&!ME)return;ROUTE.done=true;if(location.hash)setTimeout(routeHash,0)});
if(typeof addEventListener==='function')addEventListener('hashchange',()=>{/* 按返回在自己记的几步之间来回时不算新网址 */if(LOADED&&!(history.state&&history.state.bird!=null))routeHash()});

/* —— 筛选可以“只看”也可以“排除”：点一下只看，再点一下排除，第三下取消 ——
   案件、标签、地点都能这样；成员沿用原来的“只看”，再点一下就排除他们添加的条目 */
const fxOf=(k,v)=>((S.fx||{})[k]||{})[v]||0;
const fxCount=()=>Object.entries(S.fx||{}).reduce((n,[k,o])=>n+Object.keys(o||{}).length,0);
function fxApply(a,skip){const F=S.fx||{},inc=k=>Object.keys(F[k]||{}).filter(v=>F[k][v]>0),exc=k=>Object.keys(F[k]||{}).filter(v=>F[k][v]<0);
  const ci=inc('case').map(Number),ce=exc('case').map(Number),cs=id=>(S.cases||[]).find(c=>c.id===id);
  if(ci.length)a=a.filter(i=>ci.some(id=>{const c=cs(id);return c&&caseHit(c,i)}));
  if(ce.length)a=a.filter(i=>!ce.some(id=>{const c=cs(id);return c&&caseHit(c,i)}));
  const ti=inc('tag'),te=exc('tag');if(ti.length)a=a.filter(i=>(i.tags||[]).some(t=>ti.includes(t)));if(te.length)a=a.filter(i=>!(i.tags||[]).some(t=>te.includes(t)));
  if(skip!=='place'){const pi=inc('place'),pe=exc('place');if(pi.length)a=a.filter(i=>pi.includes(plc(i)));if(pe.length)a=a.filter(i=>!pe.includes(plc(i)));}
  /* 排除成员：只看添加人；匿名发布的不算谁的，免得筛选时露出是谁发的 */
  const me=exc('mem');if(me.length)a=a.filter(i=>i.anon||!me.includes(i.by));
  return a}
function fxChip(k,v,label,cnt){const s=k==='place'&&S.place===v?1:fxOf(k,v);return `<button type="button" data-fx="${k}" data-fv="${esc(String(v))}" aria-pressed="${s>0}" class="${s<0?'fxno':''}" title="${s>0?'只看这个，再点一下排除':s<0?'排除这个，再点一下取消':'点一下只看，再点一下排除'}">${s>0?'✓ ':s<0?'✕ ':''}${esc(label)}${cnt!=null?` <span class="small">${cnt}</span>`:''}</button>`}
function fxTagCount(sec){const list=seen().filter(i=>inSec(i,sec)&&(sec!=='contacts'||!S.ctab||ctHas(i,S.ctab))),set=new Set();
  list.forEach(i=>(i.tags||[]).forEach(t=>{t=String(t).trim();if(t)set.add(t)}));return set.size}
function fxRows(sec){const list=seen().filter(i=>inSec(i,sec)&&(sec!=='contacts'||!S.ctab||ctHas(i,S.ctab))),out=[];
  /* 筛选面板不再单列「案件」分组（案件在「案件」页单独看；想恢复把 CASE_FX 改成 true） */
  const CASE_FX=false;
  if(CASE_FX&&(S.cases||[]).length){const cs=S.cases.map(c=>[c,list.filter(i=>caseHit(c,i)).length]).filter(([c,n])=>n||fxOf('case',c.id));
    if(cs.length)out.push(`<div class="small" style="margin-bottom:4px">案件（点一下只看，再点一下排除，第三下取消；可以几个一起选）</div><div class="chips" style="margin-bottom:10px">${cs.map(([c,n])=>fxChip('case',c.id,c.n,n)).join('')}</div>`)}
  const tc={};list.forEach(i=>(i.tags||[]).forEach(t=>{t=String(t).trim();if(t)tc[t]=(tc[t]||0)+1}));
  /* 标签按类别分行；每类按数量降序、同数按名称排。常规类默认展示前 7 个，子行默认前 6 个，已选标签绝不折叠；
     顶部输入关键词 S.fpTagQ 时实时过滤并全量展示匹配项。 */
  const tsel=Object.keys((S.fx||{}).tag||{}),tn=Object.keys(tc).length,G={};
  const tq=String(S.fpTagQ||'').trim().toLowerCase();
  Object.keys(tc).forEach(t=>{if(!tq||t.toLowerCase().includes(tq))(G[tagGroup(t)]||(G[tagGroup(t)]=[])).push(t)});
  const lim=7,subLim=6,openT=S.fxOpenT||{};
  const pick=(all,limN,open)=>[...new Set([...(open?all:all.slice(0,limN)),...all.filter(t=>tsel.includes(t))])];
  const foldChips=(all,limN,key)=>{
    if(tq)return all.map(t=>fxChip('tag',t,t,tc[t]||0)).join('');
    const open=!!openT[key],show=pick(all,limN,open),hid=all.length-show.length;
    const more=(open&&all.length>limN)?`<button type="button" class="exp" data-fxmore="T:${esc(key)}" aria-expanded="true">收起</button>`
      :(hid>0?`<button type="button" class="exp" data-fxmore="T:${esc(key)}" aria-expanded="false">+${hid}</button>`:'');
    return show.map(t=>fxChip('tag',t,t,tc[t]||0)).join('')+more;
  };
  if(tn){const rows=tagOrder(sec).filter(g=>G[g]&&G[g].length).map(g=>{
      const subDef=TAG_SUB_ORDER[g];
      if(g==='地域与场所'){
        /* 地域先分 全球 / 国内 / 国外 三组，默认收起，点开才展开下面细的地域行；有搜索词时直接展开匹配子行 */
        const go=S.fxOpenG||{};
        const rowHtml=(rk,all)=>{const sorted=[...all].sort((x,y)=>geoRank(x)-geoRank(y)||tc[y]-tc[x]||x.localeCompare(y,'zh'));
          return `<div class="fxline"><span class="subgl">${rk}</span><div class="chips" style="margin:0">${sorted.map(t=>fxChip('tag',t,t,tc[t]||0)).join('')}</div></div>`};
        const mx=GEO_MACRO.map(([mk,keys])=>{
          const subs=keys.map(rk=>[rk,G[g].filter(t=>tagSub(t)===rk)]).filter(([,all])=>all.length);
          if(!subs.length)return ['',''];
          const auto=!!tq||subs.some(([,a])=>a.some(t=>tsel.includes(t)));
          const open=tq?true:(go[mk]===undefined?auto:!!go[mk]),n=subs.reduce((s,[,a])=>s+a.length,0);
          const btn=`<button type="button" class="exp geofold" data-fxmore="G:${mk}" aria-expanded="${open}">${open?'▾':'▸'} ${mk} <span class="small">${n}</span></button>`;
          return [btn,open?`<div class="subrows geosub">${subs.map(([rk,all])=>rowHtml(rk,all)).join('')}</div>`:'']});
        const others=G[g].filter(t=>tagBase(t)==='场所类型').sort((x,y)=>tc[y]-tc[x]||x.localeCompare(y,'zh'));
        const oth=others.length?`<div class="subrows geosub" style="margin-top:6px"><div class="fxline"><span class="subgl">场所类型</span><div class="chips" style="margin:0">${foldChips(others,subLim,g+':场所类型')}</div></div></div>`:'';
        const usedGeo=new Set([...GEO_MACRO.flatMap(([,ks])=>ks)]);
        const restGeo=G[g].filter(t=>tagBase(t)!=='场所类型'&&!usedGeo.has(tagSub(t))).sort((x,y)=>tc[y]-tc[x]||x.localeCompare(y,'zh'));
        const rest=restGeo.length?`<div class="chips" style="margin:${mx.some(x=>x[0])?'6px 0 0':'0'}">${foldChips(restGeo,subLim,g+':其他地域')}</div>`:'';
        const openBodies=mx.map(x=>x[1]).filter(Boolean).join('');
        const mxBtns=mx.map(x=>x[0]).filter(Boolean).join('');
        if(!mxBtns&&!openBodies&&!oth&&!rest)return '';
        return `<div class="tgrp"><span class="small tgl">${g}</span><div style="margin:0">${mxBtns?`<div class="chips geomx" style="margin:0">${mxBtns}</div>`:''}${openBodies?`<div class="geobd">${openBodies}</div>`:''}${rest}${oth}</div></div>`;
      }
      if(subDef){
        const subs=subDef.map(rk=>[rk,G[g].filter(t=>tagSub(t)===rk)]).filter(([,all])=>all.length);
        const multi=subs.length>1;
        const inner=subs.map(([rk,all])=>{const geo=REGION_ROWS.some(([k])=>k===rk);
          const sorted=geo?[...all].sort((x,y)=>geoRank(x)-geoRank(y)||tc[y]-tc[x]||x.localeCompare(y,'zh')):[...all].sort((x,y)=>tc[y]-tc[x]||x.localeCompare(y,'zh'));
          const chips=`<div class="chips" style="margin:0">${foldChips(sorted,subLim,g+':'+rk)}</div>`;
          return multi?`<div class="fxline"><span class="subgl">${rk}</span>${chips}</div>`:chips}).join('');
        return `<div class="tgrp"><span class="small tgl">${g}</span><div class="${multi?'subrows':''}" style="margin:0">${inner}</div></div>`}
      const all=G[g].sort((x,y)=>tc[y]-tc[x]||x.localeCompare(y,'zh'));
      return `<div class="tgrp"><span class="small tgl">${g}</span><div class="chips" style="margin:0">${foldChips(all,lim,g)}</div></div>`}).filter(Boolean);
    if(rows.length)out.push(`<div class="fp-tgrps">${rows.join('')}</div>`);
    else if(tq)out.push(`<div class="small fp-empty">没有匹配的标签</div>`);
  }
  /* 地点块：只列“当前筛选（案件/标签/成员，不含地点本身）之后”还在的地点；选了地域，就只剩这个地域里的地点。
     再按地域分行（全球 / 全国 / 上海市内 / 外省 / 港澳台 / 境外 / 其他），每行可单独展开；排序沿用 GEO_ORDER，标签用地点简称。 */
  const selRegions=Object.keys(((S.fx||{}).tag)||{}).filter(t=>S.fx.tag[t]>0&&tagBase(t)==='地域');
  const plist=fxApply(list,'place'),pc={},pr={};
  plist.forEach(i=>{const p=plc(i);if(!p)return;pc[p]=(pc[p]||0)+1;const rs=(i.tags||[]).filter(t=>tagBase(t)==='地域').map(geoRank);const m=rs.length?Math.min.apply(null,rs):999;if(pr[p]==null||m<pr[p])pr[p]=m});
  const pall=Object.keys(pc).sort((x,y)=>(pr[x]-pr[y])||(pc[y]-pc[x])||x.localeCompare(y,'zh'));
  /* 国内外案例：案例本身已有「地区」字段，地点多为整省/整国/多家，不再设地点筛选块（想恢复把它从 NO_PLACE_FX 里去掉） */
  const NO_PLACE_FX=['cases'];
  /* 地点块在选中「地域」标签之前不显示；本页没有地域标签（选出不来）的栏目照旧显示 */
  const hasRegionTag=Object.keys(tc).some(t=>tagBase(t)==='地域');
  if(pall.length&&!NO_PLACE_FX.includes(sec)&&(!hasRegionTag||selRegions.length)){
    const openP=S.fxOpenP||{},psel=[...Object.keys((S.fx||{}).place||{}),...(S.place?[S.place]:[])];
    const pg={};pall.forEach(p=>{placeRows(p).forEach(r=>{(pg[r]||(pg[r]=[])).push(p)})});
    const pgOrder=['全球','全国','上海市内','外省','港澳台','境外','其他'].filter(r=>pg[r]),multi=pgOrder.length>1,PLIM=12;
    /* 已选地点若被别的筛选挤出候选，也要留着显示，不然看不见就取消不了 */
    const shownP=new Set(Object.values(pg).flat()),lostP=[...new Set(psel)].filter(p=>p&&!shownP.has(p));
    const prows=pgOrder.map(r=>{const all=pg[r],open=!!openP[r],show=[...new Set([...(open?all:all.slice(0,PLIM)),...all.filter(p=>psel.includes(p))])];
      return `<div class="fxsub">${multi?`<div class="fxsubh">${r}</div>`:''}<div class="chips" style="margin:0">${show.map(p=>fxChip('place',p,placeLabel(p,selRegions),pc[p]||0)).join('')}${all.length>PLIM?`<button type="button" class="exp" data-fxmore="P:${r}">${open?'收起':'展开 +'+(all.length-PLIM)}</button>`:''}</div></div>`}).join('')
      +(lostP.length?`<div class="fxsub"><div class="fxsubh">已选地点（当前筛选下没有匹配）</div><div class="chips" style="margin:0">${lostP.map(p=>fxChip('place',p,placeLabel(p,selRegions),0)).join('')}</div></div>`:'');
    out.push(`<div class="small" style="margin-bottom:4px">地点${selRegions.length?'（只列已选地域内的地点）':''}</div><div style="margin-bottom:10px">${prows}</div>`)}
  return out.join('')}
document.addEventListener('click',e=>{const t=e.target.closest('[data-fx],[data-fxmore]');if(!t)return;e.stopPropagation();
  if(t.dataset.fxmore){const m=t.dataset.fxmore,k=m.slice(2),o=m.startsWith('T:')?(S.fxOpenT||(S.fxOpenT={})):m.startsWith('G:')?(S.fxOpenG||(S.fxOpenG={})):(S.fxOpenP||(S.fxOpenP={}));
    /* 地域/标签组默认可能因选中而自动展开，按钮上写着当前状态，按它取反才不会点一下没反应 */
    o[k]=(m.startsWith('G:')||m.startsWith('T:'))?(t.getAttribute('aria-expanded')!=='true'):!o[k];S.fopen=true;render();return}
  const k=t.dataset.fx,raw=t.dataset.fv,v=k==='case'?+raw:raw,F=S.fx||(S.fx={}),o=F[k]||(F[k]={});
  /* 点了地域标签，地点候选整批换了一批：清掉之前选的地点筛选，免得地点块隐藏后还在悄悄过滤 */
  if(k==='tag'&&tagBase(v)==='地域'){delete F.place;S.place=''}
  if(k==='place'&&S.place===v){S.place='';o[v]=-1}else if(!o[v])o[v]=1;else if(o[v]>0)o[v]=-1;else delete o[v];
  S.fopen=true;render()},true);

/* —— 打 @ 就弹出组员名单：点一下（或按回车）把“@名字 ”填进去 ——
   留言、划线备注、回复、改留言、改备注这些框都能用 */
const ATBOX={el:null,inp:null,start:0,list:[],sel:0};
const atOK=el=>el&&(el.tagName==='TEXTAREA'||(el.tagName==='INPUT'&&el.type==='text'))&&(/@/.test(el.placeholder||'')||['nT','neT','ceT'].includes(el.id));
function atClose(){if(ATBOX.el)ATBOX.el.remove();ATBOX.el=null;ATBOX.inp=null}
function atShow(inp){if(!member())return atClose();const c=inp.selectionStart||0,before=inp.value.slice(0,c),m=before.match(/(^|[\s，。、；：！？,.;:!?（(“"'])@([^\s@]{0,12})$/);
  if(!m)return atClose();const q=m[2].toLowerCase();
  const all=Object.entries(S.people).filter(([k])=>k!=='guest').map(([k,n])=>({k,n:String(n)}));
  const list=all.filter(p=>!q||p.n.toLowerCase().includes(q)).sort((a,b)=>(a.k===S.me)-(b.k===S.me)||(!a.n.toLowerCase().startsWith(q))-(!b.n.toLowerCase().startsWith(q))).slice(0,8);
  if(!list.length)return atClose();
  ATBOX.inp=inp;ATBOX.start=c-m[2].length-1;ATBOX.list=list;ATBOX.sel=Math.min(ATBOX.sel,list.length-1);
  if(!ATBOX.el){ATBOX.el=document.createElement('div');ATBOX.el.className='atbox';ATBOX.el.setAttribute('role','listbox');document.body.appendChild(ATBOX.el);
    ATBOX.el.addEventListener('mousedown',e=>{e.preventDefault();const b=e.target.closest('[data-atk]');if(b)atPick(+b.dataset.atk)})}
  ATBOX.el.innerHTML=`<div class="small" style="padding:4px 10px">提醒谁？</div>`+list.map((p,i)=>`<button type="button" role="option" data-atk="${i}" aria-selected="${i===ATBOX.sel}">${dot(p.k)}${esc(p.n)}${p.k===S.me?' <span class="small">（我）</span>':''}</button>`).join('');
  const r=inp.getBoundingClientRect(),h=Math.min(320,40+list.length*40),below=innerHeight-r.bottom>h+10;
  Object.assign(ATBOX.el.style,{left:Math.max(8,Math.min(r.left,innerWidth-248))+'px',top:(below?r.bottom+4:Math.max(8,r.top-h-4))+'px'})}
function atPick(i){const p=ATBOX.list[i],inp=ATBOX.inp;if(!p||!inp)return atClose();const c=inp.selectionStart||0,v=inp.value;
  inp.value=v.slice(0,ATBOX.start)+'@'+p.n+' '+v.slice(c);const pos=ATBOX.start+p.n.length+2;inp.setSelectionRange(pos,pos);inp.dispatchEvent(new Event('input',{bubbles:true}));atClose();inp.focus()}
if(typeof document!=='undefined'){
  document.addEventListener('input',e=>{const t=e.target;if(e.isComposing||!atOK(t))return;if(ATBOX.inp!==t)ATBOX.sel=0;atShow(t)},true);
  document.addEventListener('compositionend',e=>{if(atOK(e.target))atShow(e.target)},true);
  document.addEventListener('keydown',e=>{if(!ATBOX.el||e.target!==ATBOX.inp||e.isComposing)return;
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();ATBOX.sel=(ATBOX.sel+(e.key==='ArrowDown'?1:-1)+ATBOX.list.length)%ATBOX.list.length;atShow(ATBOX.inp)}
    else if(e.key==='Enter'||e.key==='Tab'){e.preventDefault();e.stopPropagation();atPick(ATBOX.sel)}
    else if(e.key==='Escape'){e.preventDefault();atClose()}},true);
  document.addEventListener('focusout',e=>{if(e.target===ATBOX.inp)setTimeout(()=>{if(document.activeElement!==ATBOX.inp)atClose()},150)},true);
  addEventListener('scroll',()=>{if(ATBOX.inp)atShow(ATBOX.inp)},true)}
HOOK.afterRender.push(()=>{if(ATBOX.inp&&!document.body.contains(ATBOX.inp))atClose()});

/* —— 搜索时把关键词标出来：旁边一条小栏显示共几处，用上下箭头一处一处跳 ——
   本页搜索和全局搜索都算；只标看得见的文字（收起的卡片里面的要展开后才算） */
const QH={q:'',i:-1,n:0};
const qNow=()=>{const q=S.page==='search'?(S.gq||''):((SEC[S.page]||/^mod[1-6]$/.test(S.page))?(S.q||''):'');return q.trim()};
function qMark(){if(typeof NodeFilter==='undefined')return;const main=document.getElementById('main');let bar=document.getElementById('qbar');const q=qNow();
  if(!main||!q){if(bar)bar.remove();QH.q='';return}
  const ql=q.toLowerCase(),hits=[];
  const roots=main.querySelectorAll('.item,.ac,.card,.list > *');const scope=roots.length?[...new Set([...roots].map(r=>r.closest('.list')||r))]:[main];
  for(const root of scope){const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode:n=>{const p=n.parentElement;if(!p||!n.nodeValue.trim())return NodeFilter.FILTER_REJECT;if(p.closest('script,style,textarea,input,select,option,.qhit,#qbar'))return NodeFilter.FILTER_REJECT;const b=p.closest('button');if(b&&!b.classList.contains('ttl'))return NodeFilter.FILTER_REJECT;return n.nodeValue.toLowerCase().includes(ql)?NodeFilter.FILTER_ACCEPT:NodeFilter.FILTER_REJECT}});
    const ns=[];while(w.nextNode())ns.push(w.currentNode);
    for(const n of ns){const v=n.nodeValue,lv=v.toLowerCase(),frag=document.createDocumentFragment();let p=0,k;
      while((k=lv.indexOf(ql,p))>=0){if(k>p)frag.appendChild(document.createTextNode(v.slice(p,k)));const m=document.createElement('mark');m.className='qhit';m.textContent=v.slice(k,k+q.length);frag.appendChild(m);hits.push(m);p=k+q.length}
      if(p<v.length)frag.appendChild(document.createTextNode(v.slice(p)));n.parentNode.replaceChild(frag,n)}}
  /* 收着的卡片：卡片里面（正文、附件文字等）有这个词，但现在看不见 */
  const hid=[...main.querySelectorAll('[data-id]')].map(c=>find(+c.dataset.id)).filter(it=>{if(!it)return false;const bodyHas=(it.body||'').toLowerCase().includes(ql);
    if(!S.open[it.id])return String(text(it)||'').toLowerCase().includes(ql);return bodyHas&&needFold(it.body)&&!(S.full&&S.full[it.id])});
  const hidN=hid.length;QH.hid=hid.map(x=>x.id);
  if(QH.q!==q){QH.q=q;QH.i=-1}QH.n=hits.length;if(QH.i>=hits.length)QH.i=hits.length-1;
  if(!bar){bar=document.createElement('div');bar.id='qbar';bar.setAttribute('role','status');document.body.appendChild(bar);
    bar.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.qopen){const fu=S.full||(S.full={});(QH.hid||[]).forEach(id=>{S.open[id]=true;const it=find(id);if(it&&needFold(it.body))fu[id]=true});render();return}if(b.dataset.qx){if(S.page==='search'){S.gq='';$('gq').value='';go('home')}else{S.q='';render()}return}qStep(+b.dataset.qs)})}
  const qq=esc(q.length>10?q.slice(0,10)+'…':q),more=hidN?`<button type="button" class="qopen" data-qopen="1" title="把里面有这个词、但现在收着的卡片和正文都展开">展开收着的 ${hidN} 张</button>`:'';
  bar.innerHTML=(hits.length?`<span>「${qq}」共 <b>${hits.length}</b> 处${QH.i>=0?`，第 ${QH.i+1} 处`:''}</span><button type="button" data-qs="-1" aria-label="上一处">▲</button><button type="button" data-qs="1" aria-label="下一处">▼</button>`
    :`<span>「${qq}」${hidN?'在收着的卡片里':'没找到'}</span>`)+more+`<button type="button" data-qx="1" aria-label="清除搜索">×</button>`;
  if(QH.i>=0&&hits[QH.i])hits[QH.i].classList.add('on')}
function qStep(d){const hits=[...document.querySelectorAll('#main mark.qhit')];if(!hits.length)return;hits.forEach(h=>h.classList.remove('on'));
  QH.i=QH.i<0?(d>0?0:hits.length-1):(QH.i+d+hits.length)%hits.length;const m=hits[QH.i];m.classList.add('on');m.scrollIntoView({block:'center',behavior:'smooth'});
  const bar=document.getElementById('qbar'),s=bar&&bar.querySelector('span');if(s)s.innerHTML=`「${esc(QH.q.length>10?QH.q.slice(0,10)+'…':QH.q)}」共 <b>${hits.length}</b> 处，第 ${QH.i+1} 处`}
HOOK.afterRender.push(()=>{try{qMark()}catch(e){console.error(e)}});

/* —— 联系人和组织分开看：个人放“联系人”，政府部门、组织、媒体等放“组织和部门”；下面的标签也只列这一类里用到的 —— */
/* 联系人和组织的类型可以多选（用“、”连起来存）：有“个人”就算联系人，有别的类型就算组织和部门，两样都有就两边都显示 */
const CT_PERSON=/个人|联系人|个体|记者本人|志愿者个人/;
const ctParts=i=>String(i.ex&&i.ex.kind||'').split(/[、，,;；\/|]+/).map(x=>x.trim()).filter(Boolean);
const ctHas=(i,k)=>{const ps=ctParts(i);if(!ps.length)return k==='org';return k==='person'?ps.some(x=>CT_PERSON.test(x)):ps.some(x=>!CT_PERSON.test(x))};
const ctKind=i=>ctHas(i,'person')?'person':'org';
if(typeof document!=='undefined')document.addEventListener('click',e=>{const b=e.target.closest('[data-ckk]');if(!b)return;e.preventDefault();e.stopPropagation();const inp=$('x-kind');if(!inp)return;
  const ps=inp.value.split(/[、，,;；\/|]+/).map(x=>x.trim()).filter(Boolean),k=b.dataset.ckk,on=ps.includes(k);const nx=on?ps.filter(x=>x!==k):[...ps,k];inp.value=nx.join('、');b.setAttribute('aria-pressed',String(!on))},true);
if(typeof document!=='undefined')document.addEventListener('input',e=>{if(e.target.id!=='x-kind')return;const ps=e.target.value.split(/[、，,;；\/|]+/).map(x=>x.trim());document.querySelectorAll('[data-ckk]').forEach(b=>b.setAttribute('aria-pressed',String(ps.includes(b.dataset.ckk))))},true);
function ctTabs(){const all=seen().filter(i=>i.sec==='contacts'),n=k=>all.filter(i=>ctHas(i,k)).length;
  return `<div class="chips" style="margin-bottom:10px">${[['','全部',all.length],['org','组织和部门',n('org')],['person','联系人（个人）',n('person')]].map(([k,l,c])=>`<button type="button" data-ctab="${k}" aria-pressed="${(S.ctab||'')===k}">${l} <span class="small">${c}</span></button>`).join('')}</div>`}
if(typeof document!=='undefined')document.addEventListener('click',e=>{const b=e.target.closest('[data-ctab]');if(!b)return;e.stopPropagation();S.ctab=b.dataset.ctab;S.fx={};render()},true);
