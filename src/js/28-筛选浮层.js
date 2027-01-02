/* ===== 全站筛选浮层（Popover）：工具栏「筛选 ▾」按钮 + 浮层 + 已选条件胶囊条 =====
   只改展示层交互：沿用原有筛选状态（S.topic/S.place/S.fx/S.from/S.to/S.mem/S.act/S.msp/S.mscene）
   与过滤函数 filtered()/modList()，不改栏目字段、路由、数据库、导入导出。
   浮层挂在 body 上，内容区 max-height:62vh 内部滚动；点击外部或 Esc 收起。 */

/* 当前页面是否有筛选（栏目页或 6 大板块页） */
function fpCtx(){
  if(!S||!S.page)return null;
  if(/^mod[1-6]$/.test(S.page))return {key:'mod',m:+S.page.slice(3)};
  if(typeof SEC!=='undefined'&&SEC[S.page])return {key:S.page};
  return null;
}
/* 已选筛选条件数量（用于按钮角标与高亮） */
function fpCount(key){
  if(key==='mod')return (S.msp?1:0)+((S.mscene||[]).length);
  return (S.place?1:0)+(S.from?1:0)+(S.to?1:0)+(S.topic?1:0)+((S.mem||[]).length)+((S.act||[]).length)+(typeof fxCount==='function'?fxCount():0);
}
/* 工具栏里的「筛选」按钮（12px 内联 SVG 向下箭头，展开旋转 180°） */
function filterTriggerHTML(key){
  const n=fpCount(key);
  return `<button type="button" class="mtog mfbtn fpopbtn${n?' on':''}" data-fpop="1" aria-expanded="${!!S.fpop}" aria-haspopup="dialog" aria-controls="fpop"${n?` title="已选 ${n} 项筛选条件"`:''}>筛选${n?` · ${n}`:''}<svg class="fp-ico" viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><path d="M2.5 4.25 6 7.75l3.5-3.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button>`;
}
/* —— 已选条件胶囊：单个移除 / 清空全部 —— */
function fpChipsList(key){
  const out=[],add=(label,attrs)=>out.push({label,attrs});
  if(key==='mod'){
    if(S.msp){const sp=MOD_SPACES.find(([k])=>k===S.msp);add(`范围: ${sp?sp[1]:S.msp}`,`data-chip="msp"`)}
    (S.mscene||[]).forEach(t=>add(`场景: ${t}`,`data-chip="mscene" data-v="${esc(t)}"`));
    return out;
  }
  if(S.topic)add(`主题: ${S.topic}`,`data-chip="topic"`);
  if(S.from)add(`日期从: ${S.from}`,`data-chip="from"`);
  if(S.to)add(`日期到: ${S.to}`,`data-chip="to"`);
  if(S.place)add(`地点: ${placeLabel(S.place,[])}`,`data-chip="place"`);
  const F=S.fx||{};
  const regSel=Object.keys(F.tag||{}).filter(t=>F.tag[t]>0&&typeof tagBase==='function'&&tagBase(t)==='地域');
  Object.keys(F.tag||{}).forEach(t=>{const v=F.tag[t];if(!v)return;add(v>0?`标记: ${t}`:`排除标记: ${t}`,`data-chip="fx" data-k="tag" data-v="${esc(t)}"`)});
  Object.keys(F.place||{}).forEach(p=>{const v=F.place[p];if(!v)return;const lb=placeLabel(p,regSel);add(v>0?`地点: ${lb}`:`排除地点: ${lb}`,`data-chip="fx" data-k="place" data-v="${esc(p)}"`)});
  Object.keys(F.case||{}).forEach(id=>{const v=F.case[id];if(!v)return;const c=(S.cases||[]).find(x=>String(x.id)===String(id));const n=c?c.n:id;add(v>0?`案件: ${n}`:`排除案件: ${n}`,`data-chip="fx" data-k="case" data-v="${esc(id)}"`)});
  (S.mem||[]).forEach(k=>add(`成员: ${nm(k)}`,`data-chip="mem" data-v="${esc(k)}"`));
  Object.keys(F.mem||{}).forEach(k=>{if(F.mem[k]>=0)return;add(`排除成员: ${nm(k)}`,`data-chip="fx" data-k="mem" data-v="${esc(k)}"`)});
  (S.act||[]).forEach(k=>add(`动作: ${ACT[k]||k}`,`data-chip="act" data-v="${esc(k)}"`));
  return out;
}
function fpChipsBar(key){
  const list=fpChipsList(key);
  if(!list.length)return '';
  return `<div class="fpchips" id="fpchips" aria-label="已选筛选条件"><span class="fpchips-l">已选</span>${list.map(c=>`<button type="button" class="fpchip" ${c.attrs} title="点一下移除这个条件" aria-label="移除 ${esc(c.label)}">${esc(c.label)} <span class="x" aria-hidden="true">×</span></button>`).join('')}<button type="button" class="fpchip-clear" data-fpclear="1">清空全部</button></div>`;
}
function filterChipsHTML(key){return fpChipsBar(key)}

/* —— 浮层内容 —— */
function fpSectionInner(sec){
  const tp=SEC[sec].b===0;
  const excMem=Object.values((S.fx||{}).mem||{}).filter(v=>v<0).length;
  const moreN=(S.from?1:0)+(S.to?1:0)+((S.mem||[]).length)+excMem+((S.act||[]).length);
  return `${tp?`<div class="fp-h">主题</div><div class="chips">${['',...TOPICS].map(t=>`<button type="button" data-topic="${esc(t)}" aria-pressed="${S.topic===t}">${esc(t||'全部主题')}</button>`).join('')}</div>`:''}
  <div class="fp-fx">${fxRows(sec)}</div>
  <details class="fp-more" id="fmore"${moreN||S.fmore?' open':''}>
    <summary class="fp-more-sum"><span>更多筛选：日期 · 成员 · 动作</span>${moreN?`<span class="fp-mc">已选 ${moreN}</span>`:''}</summary>
    <div class="fp-more-bd">
      <div class="fp-h">日期</div>
      <div class="fgrid fp-dates"><label>日期从<input type="date" id="fFrom" value="${esc(S.from)}"></label><label>日期到<input type="date" id="fTo" value="${esc(S.to)}"></label></div>
      <div class="fp-h fp-h-row"><span>成员</span><span class="fq" title="点一下只看：只显示他们添加、修改或留言过的条目；再点一下排除；第三下取消" aria-label="点一下只看：只显示他们添加、修改或留言过的条目；再点一下排除；第三下取消">?</span></div>
      <div class="chips">${Object.keys(S.people).map(k=>{const x=fxOf('mem',k)<0;return `<button type="button" data-mem="${k}" aria-pressed="${(S.mem||[]).includes(k)}" class="${x?'fxno':''}">${(S.mem||[]).includes(k)?'✓ ':x?'✕ ':''}${dot(k)}${esc(nm(k))}</button>`}).join('')}</div>
      <div class="fp-h">动作（可多选）</div>
      <div class="chips">${Object.entries(ACT).filter(([k])=>k!=='del').map(([k,v])=>`<button type="button" data-act="${k}" aria-pressed="${(S.act||[]).includes(k)}">${v}</button>`).join('')}</div>
    </div>
  </details>`;
}
function fpModInner(m){
  const pool=modPool(m),sp={sh:0,cn:0,intl:0,none:0},scn={};
  pool.forEach(i=>{const k=modSpaceOf(i)||'none';sp[k]++});
  MOD_SCENES.forEach(t=>scn[t]=0);
  pool.forEach(i=>modTags(i).forEach(t=>{if(t in scn)scn[t]++}));
  return `<div class="fp-h">空间范围</div><div class="chips">${MOD_SPACES.map(([k,n])=>`<button type="button" data-msp="${k}" aria-pressed="${(S.msp||'')===k}">${n} <span class="small">${k?sp[k]:pool.length}</span></button>`).join('')}</div>
  <div class="fp-h">放生场景（可多选）</div><div class="chips">${MOD_SCENES.map(t=>`<button type="button" data-mscene="${esc(t)}" aria-pressed="${(S.mscene||[]).includes(t)}">${esc(t)} <span class="small">${scn[t]}</span></button>`).join('')}</div>`;
}
/* —— 浮层同步：开/关、更新内容、保持内部滚动位置、重新定位 —— */
function fpPlace(){
  const el=document.getElementById('fpop'),btn=document.querySelector('[data-fpop]');
  if(!el||el.hidden||!btn)return;
  const bar=btn.closest('.tools')||btn;
  const r=btn.getBoundingClientRect(),br=bar.getBoundingClientRect();
  const hd=el.querySelector('.fpop-hd'),body=el.querySelector('.fpop-body'),ft=el.querySelector('.fpop-ft');
  const hdH=(hd&&hd.offsetHeight)||0,ftH=(ft&&ft.offsetHeight)||52;
  const cap=Math.min(460,Math.round(innerHeight*0.52))-hdH;
  let bw,left;
  if(innerWidth>600){
    bw=Math.min(Math.max(Math.round(br.width),460),innerWidth-16);
    left=Math.max(8,Math.min(Math.round(br.left),innerWidth-bw-8));
  }else{
    bw=innerWidth-16;
    left=8;
  }
  el.style.width=bw+'px';
  const anchorBottom=Math.max(r.bottom,br.bottom);
  const anchorTop=Math.min(r.top,br.top);
  const spaceBelow=innerHeight-anchorBottom-16;
  const spaceAbove=anchorTop-16;
  if(spaceBelow<220&&spaceAbove>spaceBelow){
    const maxH=Math.max(140,Math.min(spaceAbove-hdH-ftH-2,cap));
    if(body)body.style.maxHeight=maxH+'px';
    const bh=el.offsetHeight||Math.min(spaceAbove,maxH+hdH+ftH);
    el.style.left=left+'px';
    el.style.top=Math.max(8,Math.round(anchorTop-bh-8))+'px';
  }else{
    const maxH=Math.max(140,Math.min(spaceBelow-hdH-ftH-2,cap));
    if(body)body.style.maxHeight=maxH+'px';
    el.style.left=left+'px';
    el.style.top=Math.round(anchorBottom+8)+'px';
  }
}
function fpUpdateBody(){
  const ctx=fpCtx(),body=document.getElementById('fpopBody');
  if(!S.fpop||!ctx||ctx.key==='mod'||!body)return;
  body.innerHTML=fpSectionInner(ctx.key);
  fpPlace();
}
let _fpPage='';
function fpopSync(){
  if(typeof document==='undefined')return;
  if(S.page!==_fpPage){
    _fpPage=S.page;
    if(S.fpop){S.fpop=false;S.fpTagQ=''}
    S.fmore=false;
  }
  let el=document.getElementById('fpop');
  const ctx=fpCtx(),btn=document.querySelector('[data-fpop]');
  if(!S.fpop||!ctx||!btn){
    if(S.fpop&&(!ctx||!btn))S.fpop=false;
    S.fpTagQ='';
    document.body.classList.remove('fpop-on');
    if(el&&!el.hidden){el.hidden=true;el.innerHTML=''}
    if(btn)btn.setAttribute('aria-expanded','false');
    return;
  }
  if(!el){el=document.createElement('div');el.id='fpop';el.className='fpop';el.setAttribute('role','dialog');el.setAttribute('aria-label','筛选');document.body.appendChild(el)}
  const oldBody=el.querySelector('.fpop-body'),sc=oldBody?oldBody.scrollTop:0;
  const matched=ctx.key==='mod'?modList(ctx.m).length:filtered(ctx.key).length;
  const inner=ctx.key==='mod'?fpModInner(ctx.m):fpSectionInner(ctx.key);
  const tagTotal=ctx.key!=='mod'&&typeof fxTagCount==='function'?fxTagCount(ctx.key):0;
  const needHd=ctx.key!=='mod'&&(tagTotal>20||!!String(S.fpTagQ||'').trim());
  const curInp=el.querySelector('#fpTagQ');
  const curBody=el.querySelector('#fpopBody');
  const curN=el.querySelector('#fpopN');
  if(!el.hidden&&curBody&&curN&&!!curInp===needHd){
    if(curInp){
      const want=S.fpTagQ||'';
      if(curInp.value!==want)curInp.value=want;
      curInp.placeholder=`快速找标签（共 ${tagTotal} 个）…`;
    }
    curBody.innerHTML=inner;
    curN.textContent=`匹配 ${matched} 条`;
  }else{
    const hdHTML=needHd?`<div class="fpop-hd"><input type="search" id="fpTagQ" placeholder="快速找标签（共 ${tagTotal} 个）…" value="${esc(S.fpTagQ||'')}" aria-label="过滤标签"></div>`:'';
    el.innerHTML=`${hdHTML}<div class="fpop-body" id="fpopBody">${inner}</div><div class="fpop-ft"><button type="button" class="fpclear" data-fpclear="1">清空筛选</button><span class="fpop-n" id="fpopN">匹配 ${matched} 条</span><button type="button" class="fpdone" data-fpdone="1">完成</button></div>`;
  }
  el.hidden=false;
  document.body.classList.add('fpop-on');
  fpPlace();
  const nb=el.querySelector('.fpop-body');
  if(nb&&sc)nb.scrollTop=sc;
  btn.setAttribute('aria-expanded','true');
}
if(typeof HOOK!=='undefined'&&HOOK.afterRender)HOOK.afterRender.push(fpopSync);

/* —— 清空筛选：只清筛选条件，不动搜索框和工具栏的「只看核心/侦探室物证」 —— */
function fpClearFilters(){
  S.mem=[];S.act=[];S.stF=null;S.fx={};S.place='';S.from='';S.to='';S.topic='';S.msp='';S.mscene=[];S.fmore=false;S.fpTagQ='';
}
if(typeof document!=='undefined'){
  document.addEventListener('click',e=>{
    const t=e.target.closest&&e.target.closest('[data-fpop],[data-fpdone],[data-fpclear],[data-chip]');
    if(!t)return;
    if(t.dataset.fpop!==undefined){e.preventDefault();e.stopPropagation();S.fpop=!S.fpop;render();return}
    if(t.dataset.fpdone!==undefined){e.preventDefault();e.stopPropagation();S.fpop=false;render();return}
    if(t.dataset.fpclear!==undefined){e.preventDefault();e.stopPropagation();fpClearFilters();render();return}
    if(t.dataset.chip!==undefined){
      e.preventDefault();e.stopPropagation();
      const k=t.dataset.chip,v=t.dataset.v;
      if(k==='topic')S.topic='';
      else if(k==='from')S.from='';
      else if(k==='to')S.to='';
      else if(k==='place')S.place='';
      else if(k==='mem')S.mem=(S.mem||[]).filter(x=>x!==v);
      else if(k==='act')S.act=(S.act||[]).filter(x=>x!==v);
      else if(k==='fx'){const fk=t.dataset.k;if(S.fx&&S.fx[fk]){delete S.fx[fk][v];if(!Object.keys(S.fx[fk]).length)delete S.fx[fk]}if(fk==='place'&&S.place===v)S.place=''}
      else if(k==='msp')S.msp='';
      else if(k==='mscene')S.mscene=(S.mscene||[]).filter(x=>x!==v);
      render();return;
    }
  },true);
  /* 浮层顶部快速筛标签（兼容中文输入法，仅重绘 .fpop-body，不丢焦点） */
  document.addEventListener('input',e=>{
    const t=e.target;
    if(!t||t.id!=='fpTagQ'||e.isComposing)return;
    S.fpTagQ=t.value;
    fpUpdateBody();
  });
  document.addEventListener('compositionend',e=>{
    const t=e.target;
    if(!t||t.id!=='fpTagQ')return;
    S.fpTagQ=t.value;
    fpUpdateBody();
  });
  /* 更多筛选展开/收起时同步定位 */
  document.addEventListener('toggle',e=>{
    if(e.target&&e.target.id==='fmore'&&S.fpop)fpPlace();
  },true);
  /* 浮层内日期筛选：#fpop 挂在 body 下，补齐 change 监听 */
  document.addEventListener('change',e=>{
    const t=e.target;
    if(!t||!t.closest||!t.closest('#fpop'))return;
    if(t.id==='fFrom'){S.from=t.value;render();return}
    if(t.id==='fTo'){S.to=t.value;render();return}
  });
  /* 点击浮层外部收起 */
  document.addEventListener('pointerdown',e=>{
    if(!S.fpop)return;
    const t=e.target;
    if(t&&t.closest&&(t.closest('#fpop')||t.closest('[data-fpop]')))return;
    S.fpop=false;fpopSync();
  },true);
  /* Esc 收起 */
  if(typeof addEventListener==='function')addEventListener('keydown',e=>{
    if(e.key==='Escape'&&S.fpop){S.fpop=false;fpopSync();e.preventDefault();e.stopPropagation()}
  },true);
  /* 浏览器返回/前进或网址变化时收起，避免把上一页的浮层带过来 */
  if(typeof addEventListener==='function'){
    const fpClose=()=>{if(S.fpop){S.fpop=false;fpopSync()}};
    addEventListener('popstate',fpClose);
    addEventListener('hashchange',fpClose);
  }
  /* 页面滚动 / 窗口缩放时跟着按钮走（浮层内部滚动不算） */
  if(typeof addEventListener==='function'){
    addEventListener('scroll',e=>{
      if(!S.fpop)return;
      const el=document.getElementById('fpop');
      if(el&&e.target&&e.target.nodeType===1&&el.contains(e.target))return;
      fpPlace();
    },true);
    addEventListener('resize',()=>{if(S.fpop)fpPlace()});
  }
}
