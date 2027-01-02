/* ===== ★ 核心精选（#/core）：修法谈判与 3D 侦探室的专属简报视图 =====
   只读展示层：不改数据库结构、不改 14 个栏目字段/标签、不改导入导出逻辑。
   分组按编号静态映射；未在分组表里、但带「核心」/「侦探室物证」标签的新增条目自动归入末尾「其他精选」。
   卡片直接复用现有 itemHTML（展开详情逻辑不变），默认紧凑展示编号+地区、标题、★ 核心理由、一句话摘要。 */
const CORE_GROUPS=[
 {key:'c1',label:'01 法律骨架与先例',ids:['No.0154','No.0153','No.0155','No.0370','No.0161','No.0162','No.0906','No.0164','No.0339','No.0352','No.0961','No.0168','No.0469','No.0607','No.0375','No.0976','No.0450','No.0444','No.0472','No.0465','No.0558']},
 {key:'c2',label:'02 精准法条缺口',ids:['No.0965','No.0994','No.0170','No.0172','No.0176','No.0984','No.0985','No.0989','No.0998']},
 {key:'c3',label:'03 市政成本、公卫与判例',ids:['No.0354','No.0826','No.0787','No.0774','No.0794','No.0795','No.0790','No.0177','No.0452','No.0574','No.0374']},
 {key:'c4',label:'04 上游与平台治理',ids:['No.0496','No.0950','No.1075','No.1076']},
 {key:'c5',label:'05 宗教共识与护生转型',ids:['No.0166','No.0898','No.0057','No.0007','No.0046','No.0187','No.0189','No.0466','No.0592']}
];
const EVID_GROUPS=[
 {key:'e1',label:'第一关 · 上游黑产',ids:['No.0755','No.1049','No.0377','No.0585','No.0761','No.1051']},
 {key:'e2',label:'第二关 · 放生现场',ids:['No.0053','No.0054','No.0364','No.0457','No.0747','No.0714']},
 {key:'e3',label:'第三关 · 真实伤害与代价',ids:['No.0002','No.0014','No.0441','No.0794','No.0354','No.0787','No.0416','No.0421','No.0498','No.0708']},
 {key:'e4',label:'第四关 · 科学护生出口',ids:['No.0105','No.0189','No.0466','No.0739']}
];
/* No.xxxx 的编号就是卡片左上角的数字，和内部 id 一一对应 */
const coreIdOf=no=>{const m=/^No\.(\d+)$/.exec(String(no||'').trim());return m?parseInt(m[1],10):NaN};
/* 侧栏入口右侧的数量：当前带「核心」标签的条数 */
function coreTagCount(tag){return seen().filter(i=>(i.tags||[]).includes(tag||CORE_TAG)).length}
/* 地区：优先地点，没有就取案件/法规的地区字段 */
const coreRegionOf=it=>String(plc(it)||(it.ex&&it.ex.region)||'').trim();
/* 某一 Tab 的分组：按静态编号顺序取条目；分组表之外的新打标条目落进「其他精选」 */
function coreTabGroups(kind){
  const defs=kind==='ev'?EVID_GROUPS:CORE_GROUPS,tag=kind==='ev'?EVID_TAG:CORE_TAG;
  const pool=seen(),by=new Map(pool.map(i=>[i.id,i])),used=new Set(),groups=[];
  defs.forEach(g=>{
    const items=[];
    (g.ids||[]).forEach(no=>{
      const id=coreIdOf(no);if(!Number.isFinite(id)||used.has(id))return;
      const it=by.get(id);if(!it)return;
      used.add(id);items.push(it);
    });
    if(items.length)groups.push({key:g.key,label:g.label,items});
  });
  const other=pool.filter(i=>(i.tags||[]).includes(tag)&&!used.has(i.id)).sort((a,b)=>a.id-b.id);
  if(other.length)groups.push({key:'other',label:'其他精选',items:other});
  const total=groups.reduce((n,g)=>n+g.items.length,0);
  return {groups,total};
}
const coreReportTitle=kind=>kind==='ev'?'3D 侦探室核心物证清单':'上海放生治理核心证据手册';
function corePage(){
  if(S.coreTab!=='core'&&S.coreTab!=='ev')S.coreTab='core';
  const tab=S.coreTab,c=coreTabGroups('core'),e=coreTabGroups('ev'),cur=tab==='ev'?e:c;
  const title=coreReportTitle(tab);
  const sub=tab==='ev'?`侦探室物证 · 4 关破案动线 · 共 ${cur.total} 条`:`修法核心 · 5 个谈判章节 · 共 ${cur.total} 条`;
  const anchors=cur.groups.map(g=>`<button type="button" data-core-jump="${g.key}">${esc(g.label)}</button>`).join('<span class="ca-dot" aria-hidden="true">·</span>');
  const body=cur.groups.length?cur.groups.map(g=>`<section class="core-sec" id="core-sec-${g.key}">
  <h2 class="core-sec-h">${esc(g.label)}<span class="core-cnt">${g.items.length} 条</span></h2>
  <div class="list">${g.items.map(itemHTML).join('')}</div>
</section>`).join(''):`<div class="empty"><b>还没有带「${esc(tab==='ev'?EVID_TAG:CORE_TAG)}」标签的条目。</b><br>打上标签后，这里会自动出现。</div>`;
  return `<div class="core-page" data-core-view="${tab}">
  <div class="core-print-hd"><div class="core-ph-k">小鸟重案组 · 上海放生调查</div><h1>${esc(title)}</h1><div class="core-ph-m">${esc(sub)}</div></div>
  <div class="core-top"><div class="core-ttl"><h1>★ 核心精选</h1><p class="core-sub">修法谈判弹药库与 3D 侦探室核心物证</p></div><button type="button" class="core-printbtn" data-core-print="1" title="调用系统打印，可另存为 PDF 简报">打印 / 导出简报</button></div>
  <div class="core-tabs" role="tablist" aria-label="核心精选分类">
    <button type="button" role="tab" aria-selected="${tab==='core'}" data-core-tab="core">修法核心 (${c.total})</button>
    <button type="button" role="tab" aria-selected="${tab==='ev'}" data-core-tab="ev">侦探室物证 (${e.total})</button>
  </div>
  <nav class="core-anchors" aria-label="章节锚点">${anchors}</nav>
  <div class="core-body" role="tabpanel">${body}</div>
</div>`;
}
function corePrint(){
  const old=document.title,title=coreReportTitle(S.coreTab==='ev'?'ev':'core');
  let done=false;
  const restore=()=>{if(done)return;done=true;document.title=old;try{removeEventListener('afterprint',restore)}catch(e){}};
  document.title=title;
  try{addEventListener('afterprint',restore)}catch(e){}
  try{if(typeof window!=='undefined'&&typeof window.print==='function')window.print()}catch(e){}
  setTimeout(restore,1200);
}
if(typeof document!=='undefined')document.addEventListener('click',e=>{
  const t=e.target.closest('[data-core-tab],[data-core-jump],[data-core-print]');
  if(!t)return;
  if(t.dataset.corePrint!==undefined){e.preventDefault();corePrint();return}
  if(t.dataset.coreTab!==undefined){e.preventDefault();const v=t.dataset.coreTab==='ev'?'ev':'core';if(S.coreTab!==v){S.coreTab=v;render()}return}
  if(t.dataset.coreJump!==undefined){e.preventDefault();const k=t.dataset.coreJump,el=document.getElementById('core-sec-'+k);
    document.querySelectorAll('.core-anchors [data-core-jump]').forEach(b=>{if(b.dataset.coreJump===k)b.setAttribute('aria-current','true');else b.removeAttribute('aria-current')});
    if(el)el.scrollIntoView({behavior:'smooth',block:'start'});return}
},true);
/* 简报行：点击整行（避开按钮/链接/已展开详情/正在选字）等同于点标题，展开或收起完整详情 */
if(typeof document!=='undefined')document.addEventListener('click',e=>{
  if(!S||S.page!=='core')return;
  const row=e.target.closest&&e.target.closest('.core-page .item.ac');if(!row)return;
  if(e.target.closest('button,a,input,select,textarea,summary,label,details,mark,.ibody,.ac-ft,.ac-dl'))return;
  const sel=typeof getSelection==='function'?String(getSelection()):'';if(sel)return;
  const id=+row.dataset.id;if(!id)return;
  if(typeof toggleItem==='function')toggleItem(id);else{S.open[id]=!S.open[id];render()}
});
