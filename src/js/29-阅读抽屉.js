/* ===== 桌面端右侧滑出阅读抽屉（仅 >820px 生效；手机端与打印完全沿用原原地展开） =====
   适用页面：14 个栏目页、6 大板块页、★ 核心精选页、全局搜索页。
   抽屉 z-index: 6（严格低于 .scrim:7 / .sheet:9 / #hlBtn:11 / .toast:12 / .atbox:60 / .fpop:70）。 */

function useRDrawer(){
  if(typeof matchMedia!=='function')return false;
  return matchMedia('(min-width:821px)').matches&&!matchMedia('print').matches;
}
function isDrawerPage(){
  if(!S||!S.page)return false;
  return !!(SEC[S.page]||/^mod[1-6]$/.test(S.page)||S.page==='core'||S.page==='search');
}
function toggleItem(id){
  id=+id;if(!id)return;
  if(useRDrawer()&&isDrawerPage()){
    if(S.readId===id){
      S.readId=0;
      if(S.full)delete S.full[id];
      if(S.relAll)delete S.relAll[id];
    }else{
      S.readId=id;
    }
    render();
    return;
  }
  S.open[id]=!S.open[id];
  if(!S.open[id]){if(S.full)delete S.full[id];if(S.relAll)delete S.relAll[id]}
  render();
}
function openItemDetail(id){
  id=+id;if(!id)return;
  if(useRDrawer()&&isDrawerPage()){S.readId=id}
  else{S.open[id]=true}
}

let RD_LAST_ID=0;
function rdListIds(){
  const out=[],seenId=new Set();
  document.querySelectorAll('#main article.item[data-id]').forEach(el=>{
    const id=+el.dataset.id;
    if(id&&!seenId.has(id)){seenId.add(id);out.push(id)}
  });
  return out;
}
function rdEnsure(){
  let el=document.getElementById('rdrawer');
  if(el)return el;
  el=document.createElement('aside');
  el.id='rdrawer';
  el.className='rdrawer';
  el.setAttribute('aria-label','资料阅读抽屉');
  el.hidden=true;
  document.body.appendChild(el);
  /* 补齐 #rdrawer 内的留言、回复与上传附件新版本事件（原监听只绑在 #main 上） */
  el.addEventListener('submit',e=>{
    const f=e.target;
    if(!f||(!f.dataset.cm&&!f.dataset.rp))return;
    e.preventDefault();
    if(f.dataset.cm){
      const id=+f.dataset.cm,it=find(id),inp=f.querySelector('input[type="text"],input:not([type])')||$('cm-'+id);
      const v=inp?inp.value.trim():'';
      if(!it||!v)return;
      it.cmts.push({by:S.me,at:nowStr(),t:v});
      render();
      const next=el.querySelector(`form[data-cm="${id}"] input`)||$('cm-'+id);
      if(next)next.focus();
      return;
    }
    if(f.dataset.rp){
      const [id,nid]=f.dataset.rp.split(':'),it=find(id),n=it&&it.notes.find(x=>String(x.id)===nid);
      const inp=f.querySelector('input[type="text"],input:not([type])')||$('rp-'+id+'-'+nid);
      const v=inp?inp.value.trim():'';
      if(!n||!v)return;
      n.rep.push({by:S.me,at:nowStr(),t:v});
      render();
      toast('已回复');
    }
  });
  el.addEventListener('change',e=>{
    const t=e.target;
    if(!t||!t.dataset||!t.dataset.nv)return;
    const [id,fi]=t.dataset.nv.split(':').map(Number),it=find(id),f=t.files&&t.files[0];
    if(!it||!f)return;
    t.value='';
    toast('上传中：'+f.name);
    uploadFile(id,f,it.files[fi].clean).then(up=>{
      const at=nowStr();
      it.files[fi].vers.unshift({...up,at,by:S.me});
      it.files[fi]._src=f;it.files[fi].txtst='';it.files[fi].name=f.name;
      it.ed=at;it.hist.push({by:S.me,at,w:'上传新版本'});
      render();queueSync();toast('新版本已替换，旧版本还在');
    },err=>toast('上传失败：'+(err.message||err)));
  });
  return el;
}

function rdContentHTML(it,ids){
  const s=SEC[it.sec],no=it.id>0?'No.'+String(it.id).padStart(4,'0'):'待上传';
  const evb=typeof evBadgeHTML==='function'?evBadgeHTML(it,false):'';
  const idx=ids.indexOf(it.id),hasPrev=idx>0,hasNext=idx>=0&&idx<ids.length-1;
  const cnt=idx>=0?`${idx+1} / ${ids.length}`:'';
  const nc=it.cmts.filter(c=>memOK(c.by,it)).length,nn=it.notes.filter(n=>memOK(n.by,it)||(n.rep||[]).some(x=>memOK(x.by,it))).length;
  const stat=[nc?'留言 '+nc:'',nn?'划线 '+nn:''].filter(Boolean).join(' · ');
  const meta=[esc(author(it)),esc(it.d1?(it.d1+(it.d2&&it.d2!==it.d1?' 至 '+it.d2:'')):it.at.slice(0,10)),plc(it)?esc(plc(it)):'',stat].filter(Boolean).join(' · ');
  const cbar=typeof coreBarHTML==='function'?coreBarHTML(it):'';
  const sumCut=x=>{const k=x.indexOf('——');return k>0?x.slice(0,k).replace(/[\s，,；;：:]+$/,''):x};
  const sumHTML=it.sum
    ?`<div class="sum rd-sum" data-body="${it.id}" data-f="sum">${hl(it,'sum',cbar?sumCut(it.sum):it.sum)}</div>`
    :(sumOf(it)?`<div class="sum rd-sum"><span class="small" title="没写摘要，从正文自动挑的句子">自动摘要：</span>${esc(cbar?sumCut(sumOf(it)):sumOf(it))}</div>`:'');
  const st=starred(it.id);
  return `<div class="rd-hd">
    <div class="rd-hl">
      <span class="rd-tab">${evb}${esc(isWaterSite(it)?'适宜放生水域':s.n)} · ${no}</span>
      ${cnt?`<span class="rd-cnt">${cnt}</span>`:''}
    </div>
    <div class="rd-acts">
      <button type="button" class="rd-btn" data-rdprev="1"${hasPrev?'':' disabled'} title="上一条（↑）" aria-label="上一条">↑</button>
      <button type="button" class="rd-btn" data-rdnext="1"${hasNext?'':' disabled'} title="下一条（↓）" aria-label="下一条">↓</button>
      ${member()?`<button type="button" class="rd-btn rd-star${st?' on':''}" data-star="${it.id}" aria-pressed="${st}" title="${st?'已收藏，点一下取消':'收藏'}" aria-label="收藏">${st?'★':'☆'}</button>`:''}
      <button type="button" class="rd-btn rd-close" data-rdx="1" title="关闭（Esc）" aria-label="关闭抽屉">×</button>
    </div>
  </div>
  <div class="rd-body">
    <h2 class="rd-ttl">${it.sec==='todo'?(it.ex.done?'✓ ':'○ '):''}${esc(it.title)}</h2>
    <div class="rd-meta">${meta}</div>
    ${tagsHTML(it,s)?`<div class="rd-tags">${tagsHTML(it,s)}</div>`:''}
    ${cbar}
    ${sumHTML}
    <div class="ibody rd-detail">${itemDetailHTML(it)}</div>
  </div>`;
}

function rdrawerSync(){
  if(typeof document==='undefined')return;
  const el=document.getElementById('rdrawer');
  const active=useRDrawer()&&isDrawerPage();
  const it=active&&S.readId?find(S.readId):null;
  const ok=!!(it&&!it.del&&(member()||it.vis==='public'));
  if(!ok){
    if(active&&S.readId)S.readId=0;
    const wasOn=document.body.classList.contains('rdrawer-on');
    document.body.classList.remove('rdrawer-on');
    if(el){el.classList.remove('on');el.hidden=true;el.innerHTML=''}
    RD_LAST_ID=0;
    if(wasOn&&S.fpop&&typeof fpPlace==='function')fpPlace();
    return;
  }
  const box=rdEnsure();
  const oldBody=box.querySelector('.rd-body');
  const keepScroll=(RD_LAST_ID===it.id&&oldBody)?oldBody.scrollTop:0;
  const ids=rdListIds();
  box.innerHTML=rdContentHTML(it,ids);
  box.hidden=false;
  box.classList.add('on');
  const wasOn=document.body.classList.contains('rdrawer-on');
  document.body.classList.add('rdrawer-on');
  const nb=box.querySelector('.rd-body');
  if(nb)nb.scrollTop=keepScroll;
  RD_LAST_ID=it.id;
  if(!wasOn&&S.fpop&&typeof fpPlace==='function')fpPlace();
}

function rdStep(dir){
  if(!useRDrawer()||!isDrawerPage()||!S.readId)return;
  const ids=rdListIds(),idx=ids.indexOf(S.readId);
  if(idx<0)return;
  const nextId=ids[idx+dir];
  if(!nextId)return;
  S.readId=nextId;
  render();
  const card=document.querySelector(`#main article.item[data-id="${nextId}"]`);
  if(card)card.scrollIntoView({behavior:'smooth',block:'nearest'});
}

if(typeof HOOK!=='undefined'&&HOOK.afterRender)HOOK.afterRender.push(rdrawerSync);

if(typeof document!=='undefined'){
  document.addEventListener('click',e=>{
    const b=e.target.closest&&e.target.closest('[data-rdx],[data-rdprev],[data-rdnext]');
    if(!b)return;
    e.preventDefault();e.stopPropagation();
    if(b.dataset.rdx!==undefined){S.readId=0;render();return}
    if(b.dataset.rdprev!==undefined){rdStep(-1);return}
    if(b.dataset.rdnext!==undefined){rdStep(1);return}
  },true);

  if(typeof addEventListener==='function'){
    /* 捕获阶段监听键盘：确保先检查上层浮层（.sheet / #side / #fpop / .atbox），避免 Esc 连关两层 */
    addEventListener('keydown',e=>{
      if(!S||!S.readId||!useRDrawer()||!isDrawerPage())return;
      if(S.fpop||$('sheet')?.classList.contains('on')||$('side')?.classList.contains('on'))return;
      const at=document.querySelector('.atbox');if(at&&at.style.display!=='none'&&!at.hidden&&at.offsetParent)return;
      const ae=document.activeElement;
      const inInput=!!(ae&&(ae.tagName==='INPUT'||ae.tagName==='TEXTAREA'||ae.tagName==='SELECT'||ae.isContentEditable));
      if(inInput)return;
      if(e.key==='Escape'){
        S.readId=0;render();e.preventDefault();e.stopPropagation();return;
      }
      if(e.key==='ArrowUp'){
        e.preventDefault();rdStep(-1);return;
      }
      if(e.key==='ArrowDown'){
        e.preventDefault();rdStep(1);return;
      }
    },true);

    /* 窗口缩窄到 <=820px 时自动回退到原原地展开；拉宽回来则同步抽屉状态 */
    let _rdWasDesk=useRDrawer();
    addEventListener('resize',()=>{
      const nowDesk=useRDrawer();
      if(nowDesk===_rdWasDesk)return;
      _rdWasDesk=nowDesk;
      if(!nowDesk&&S.readId){
        S.open[S.readId]=true;
        S.readId=0;
      }
      render();
    });
  }
}
