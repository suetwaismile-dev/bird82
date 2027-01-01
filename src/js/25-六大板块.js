/* ===== 六大板块展示视图（只在前端展示层聚合，不改数据库结构、不改 14 个栏目字段/标签、不改导入导出逻辑） ===== */
const VIEWMODE_KEY='bird82_view';
let VIEWMODE='mod';
try{const _v=localStorage.getItem(VIEWMODE_KEY);if(_v==='mod'||_v==='sec')VIEWMODE=_v}catch(e){}

const MODS=[
 {id:1,n:'一手调查与本地档案',d:'文件整合、田野调查报告、人物整理，以及和上海本地（龙华寺 / 玉佛禅寺 / 宁国禅寺）有关的图片文字线索。'},
 {id:2,n:'放生事件与执法判例',d:'已经发生的放生记录，以及未被法规 / 方案规则分流的国内外案例和其余图片文字线索。'},
 {id:3,n:'学术研究与产业链',d:'专栏里的研究、文献、产业链观察和背景整理（纯方案类条目分流到第 5 板块）。'},
 {id:4,n:'法律规范与制度缺口',d:'法条原文与划线意见、法律缺口，以及标题属于纯法规 / 立法动态的国内外案例。'},
 {id:5,n:'可行方案与护生转型',d:'可行方案，以及标题属于替代 / 护生 / 转型 / 倡议 / 协作计划 / 指引 / 劝导 / 模式 / 方案、并非具体执法个案的案例与专栏。'},
 {id:6,n:'实体名录与工具库',d:'联系人和组织、放生日历、物种记录、官方适宜放生水域，当工具字典查。'}
];
const MOD_SUBS=[['contacts','联系人和组织'],['calendar','放生日历'],['species','物种记录'],['water','官方适宜放生水域']];
const MOD_SCENES=['宗教放生','非宗教放生','异宠弃养','官方增殖放流'];
const MOD_SPACES=[['','全部'],['sh','上海本地'],['cn','全国及外省'],['intl','港澳台及国际']];
const MOD_SEC2MOD={files:1,field:1,clues:2,people:1,species:6,timeline:2,calendar:6,law:4,gaps:4,cases:2,plans:5,cols:3,todo:5,contacts:6,feedback:5};
const MOD_LOCAL_CASE=/龙华|玉佛|宁国/;
const MOD_PLAN_RE=/替代|护生|转型|倡议|协作计划|指引|劝导|模式|方案/;
const MOD_PLAN_STRIP=/替代|护生|转型|倡议|协作计划|指引|劝导|模式|方案/g;
const MOD_ENF_RE=/案|罚|诉|判|查处/;
const MOD_LAW_TAGS=['国外法律','地方性法规','立法与政策动态'];
const MOD_SH_RE=/上海|沪|龙华|玉佛|宁国禅寺|浦东|徐汇|黄浦|静安|长宁区|普陀区|虹口|杨浦|闵行|宝山|嘉定|金山区|松江|青浦|奉贤|崇明|吴淞|淀山湖/;
const MOD_INTL_RE=/国外法律|港澳台|香港|台湾|澳门|全球|海外|国外|境外|国际|联合国|美国|加拿大|墨西哥|巴西|阿根廷|智利|秘鲁|英国|爱尔兰|法国|德国|荷兰|比利时|瑞士|奥地利|意大利|西班牙|葡萄牙|瑞典|挪威|丹麦|芬兰|冰岛|波兰|捷克|匈牙利|希腊|俄罗斯|乌克兰|土耳其|以色列|沙特|阿联酋|卡塔尔|阿曼|伊朗|埃及|南非|尼日利亚|肯尼亚|澳大利亚|澳洲|新西兰|日本|韩国|朝鲜|蒙古|越南|老挝|柬埔寨|泰国|缅甸|马来西亚|新加坡|印尼|印度尼西亚|菲律宾|印度|巴基斯坦|孟加拉|斯里兰卡|尼泊尔|不丹|欧洲|欧盟|美洲|北美|南美|非洲|大洋洲|中东|东南亚|东亚|南亚|中亚/;
const MOD_CN_RE=/中国(?!台湾|香港|澳门)|全国|北京|天津|河北|山西|内蒙古|辽宁|吉林|黑龙江|江苏|浙江|安徽|福建|江西|山东|河南|湖北|湖南|广东|广西|海南|重庆|四川|贵州|云南|西藏|陕西|甘肃|青海|宁夏|新疆|南京|杭州|苏州|无锡|常州|徐州|宁波|温州|绍兴|嘉兴|金华|台州|合肥|福州|厦门|泉州|南昌|济南|青岛|烟台|郑州|武汉|长沙|广州|深圳|珠海|佛山|东莞|中山|南宁|桂林|海口|三亚|成都|绵阳|贵阳|昆明|大理|拉萨|西安|兰州|西宁|银川|乌鲁木齐|呼和浩特|沈阳|大连|长春|哈尔滨|石家庄|太原|唐山|保定|秦皇岛/;

/* —— 六大板块前端映射：每条资料只落一个板块（互斥且完备，合计 = 全库总条数） —— */
function modTags(it){return (it&&Array.isArray(it.tags)?it.tags:[]).map(t=>String(t).trim())}
function modIsPlanTitle(title){
  const t=String(title||'');
  if(!MOD_PLAN_RE.test(t))return false;
  /* 先把“方案 / 模式 / 倡议”等词本身去干净，再看有没有“案 / 罚 / 诉 / 判 / 查处”，避免“方案”的“案”字误判 */
  return !MOD_ENF_RE.test(t.replace(MOD_PLAN_STRIP,''));
}
function modIsLawCase(it){
  const title=String(it&&it.title||'');
  return modTags(it).some(t=>MOD_LAW_TAGS.includes(t))&&!MOD_ENF_RE.test(title);
}
function modClueLocal(it){
  const cs=(it&&it.ex&&Array.isArray(it.ex.cases))?it.ex.cases:[], names=new Set();
  (S.cases||[]).forEach(c=>{
    if(cs.includes(c.id)||(typeof caseHit==='function'&&caseHit(c,it)==='auto'))caseNames(c).forEach(n=>names.add(n));
  });
  if([...names].some(n=>MOD_LOCAL_CASE.test(n)))return true;
  return /上海/.test(String(plc(it)||''));
}
function getDisplayModule(it){
  if(!it)return 5;
  const sec=it.sec,title=String(it.title||'');
  if(isWaterSite(it))return 6;                          /* 官方适宜放生水域：原栏目是 files，靠标签识别 */
  if(sec==='files'||sec==='field'||sec==='people')return 1;
  if(sec==='clues')return modClueLocal(it)?1:2;
  if(sec==='timeline')return 2;
  if(sec==='law'||sec==='gaps')return 4;
  if(sec==='plans')return 5;
  if(sec==='species'||sec==='calendar'||sec==='contacts')return 6;
  if(sec==='cases'){
    if(modIsLawCase(it))return 4;
    if(modIsPlanTitle(title))return 5;
    return 2;
  }
  if(sec==='cols')return modIsPlanTitle(title)?5:3;
  /* 兜底：待办事项、app许愿池不在六大板块的原始规则里，统一归到第 5 板块，保证不重不漏（当前库里这两栏 0 条） */
  return 5;
}
function modCounts(){const c={1:0,2:0,3:0,4:0,5:0,6:0};for(const i of seen()){const m=getDisplayModule(i);c[m]=(c[m]||0)+1}return c}

/* —— 空间范围：上海本地优先，其次港澳台及国际，再次全国及外省；没标地区的只在「全部」里出现 —— */
function modSpaceOf(it){
  const t=[plc(it),(it&&it.ex&&it.ex.region)||'',modTags(it).join(' ')].join(' ').replace(/炮台湾/g,'炮台');
  if(MOD_SH_RE.test(t))return 'sh';
  if(MOD_INTL_RE.test(t))return 'intl';
  if(MOD_CN_RE.test(t))return 'cn';
  return '';
}

function modPool(m){
  let a=seen().filter(i=>getDisplayModule(i)===m);
  if(m===6&&S.msub){
    if(S.msub==='contacts')a=a.filter(i=>i.sec==='contacts');
    else if(S.msub==='calendar')a=a.filter(i=>i.sec==='calendar');
    else if(S.msub==='species')a=a.filter(i=>i.sec==='species');
    else if(S.msub==='water')a=a.filter(isWaterSite);
  }
  return a;
}
function modCmp(){
  const core=i=>modTags(i).includes('核心')?0:1;
  const f={pnew:(x,y)=>y.at.localeCompare(x.at),pold:(x,y)=>x.at.localeCompare(y.at),enew:(x,y)=>lastEd(y).localeCompare(lastEd(x)),eold:(x,y)=>lastEd(x).localeCompare(lastEd(y)),dnew:(x,y)=>(y.d1||'').localeCompare(x.d1||'')}[S.sort]||((x,y)=>y.at.localeCompare(x.at));
  return (x,y)=>core(x)-core(y)||f(x,y);
}
function modList(m){
  let a=modPool(m);
  const q=String(S.q||'').trim().toLowerCase();
  if(q)a=a.filter(i=>text(i).includes(q));
  if(S.msp)a=a.filter(i=>modSpaceOf(i)===S.msp);
  if(S.mscene&&S.mscene.length)a=a.filter(i=>modTags(i).some(t=>S.mscene.includes(t)));
  if(S.mcore)a=a.filter(i=>modTags(i).includes('核心'));
  if(S.m3d)a=a.filter(i=>modTags(i).includes('侦探室物证'));
  return a.slice().sort(modCmp());
}

/* —— 视图切换：侧栏分组标题右侧的极简小字按钮（不占额外高度） —— */
function modViewLink(){
  return `<button type="button" class="viewlink" data-view="${VIEWMODE==='mod'?'sec':'mod'}" title="${VIEWMODE==='mod'?'切回原来的 14 个栏目，所有操作和核对习惯都保留':'切到 6 大板块展示视图'}">${VIEWMODE==='mod'?'切原 14 栏目 ⇄':'切 6 大板块 ⇄'}</button>`;
}
function setView(v){
  if(v!=='mod'&&v!=='sec')return;
  if(v===VIEWMODE)return;
  VIEWMODE=v;try{localStorage.setItem(VIEWMODE_KEY,v)}catch(e){}
  if(v==='mod'){
    if(SEC[S.page]){go(S.page);return}
  }else{
    if(/^mod[1-6]$/.test(S.page)){go('home');toast('已切回原 14 栏目，原有操作都在');return}
  }
  render();toast(v==='mod'?'已切到 6 大板块视图':'已切回原 14 栏目');
}
/* —— 6 大板块视图下的侧栏：六大板块 + 工具与协作入口（地图 / 案件 / 线索板 / 报告等全部保留） —— */
function modNavHTML(o){
  o=o||{};const c=modCounts();
  return `<h3 class="modh"><span>六大板块</span>${modViewLink()}</h3>${MODS.map(m=>`<button class="modbtn" data-p="mod${m.id}" aria-current="${S.page==='mod'+m.id}"><span class="modn">${m.id}</span>${m.n}<span>${c[m.id]||0}</span></button>`).join('')}
  <h3>工具与协作</h3>
  <button data-p="map" aria-current="${S.page==='map'}">地点视图<span>${o.mapN||''}</span></button>
  <button data-p="anjian" aria-current="${S.page==='anjian'}">案件<span>${(S.cases||[]).length||''}</span></button>
  <button data-p="board" aria-current="${S.page==='board'}">线索板<span>${typeof boardLinks==='function'?boardLinks().length:0} 根线</span></button>
  <button data-p="report" aria-current="${S.page==='report'}">生成报告</button>
  ${o.mem?`<button data-p="trash" aria-current="${S.page==='trash'}">回收站<span>${o.delN||''}</span></button>`:''}
  <button data-p="backup" aria-current="${S.page==='backup'}">导入导出与备份</button>
  <button data-p="settings" aria-current="${S.page==='settings'}">设置</button>
  <button data-p="todo" aria-current="${S.page==='todo'}">待办事项</button>
  <button data-p="feedback" aria-current="${S.page==='feedback'}">app许愿池</button>`;
}
function modPage(m){
  m=+m;const md=MODS[m-1]||MODS[0],pool=modPool(m),list=modList(m),cnt=modCounts();
  const sp={sh:0,cn:0,intl:0,none:0};pool.forEach(i=>{const k=modSpaceOf(i)||'none';sp[k]++});
  const scn={};MOD_SCENES.forEach(t=>scn[t]=0);
  let coreN=0,d3N=0;
  pool.forEach(i=>{const ts=modTags(i);if(ts.includes('核心'))coreN++;if(ts.includes('侦探室物证'))d3N++;ts.forEach(t=>{if(t in scn)scn[t]++})});
  const active=(S.msp?1:0)+(S.mscene||[]).length+(S.mcore?1:0)+(S.m3d?1:0)+(String(S.q||'').trim()?1:0);
  const fCount=(S.msp?1:0)+(S.mscene||[]).length;
  let subBar='',calBox='';
  if(m===6){
    const all6=seen().filter(i=>getDisplayModule(i)===6);
    const sc={contacts:0,calendar:0,species:0,water:0};
    all6.forEach(i=>{if(isWaterSite(i))sc.water++;else if(sc[i.sec]!==undefined)sc[i.sec]++});
    subBar=`<div class="chips modsub">${[['','全部',all6.length],...MOD_SUBS.map(([k,n])=>[k,n,sc[k]||0])].map(([k,n,c])=>`<button type="button" data-msub="${k}" aria-pressed="${(S.msub||'')===k}">${n} <span class="small">${c}</span></button>`).join('')}</div>`;
    /* 放生日历子 Tab：保留原 14 栏目里的月历本体（点日期看当天、点条目跳转都照旧） */
    if(S.msub==='calendar'&&typeof calView==='function')calBox=(typeof calNext==='function'?calNext():'')+calView();
  }
  const btnTog=(attr,on,label,n)=>`<button type="button" class="mtog" ${attr}="1" aria-pressed="${on}">${label} <span class="small">${n}</span></button>`;
  return `<div class="ph modph${m===6&&S.msub==='calendar'?' calph':''}"><h1>${md.id}. ${esc(md.n)}</h1><p class="desc">${esc(md.d)}</p></div>
  <div class="modbar"><div class="chips modtabs">${MODS.map(x=>`<button type="button" data-p="mod${x.id}" aria-pressed="${x.id===m}">${x.id}. ${esc(x.n)} <span class="small">${cnt[x.id]||0}</span></button>`).join('')}</div>
  <button type="button" class="btn ghost" data-view="sec" title="切回原来的 14 个栏目，所有操作和核对习惯都保留">原 14 栏目</button></div>
  ${subBar}
  ${calBox}
  <div class="tools modtools"><input class="grow" type="search" id="pq" placeholder="在「${esc(md.n)}」里搜索" value="${esc(S.q)}" aria-label="本页搜索">
  <select id="sort" aria-label="排序"><option value="pnew">最新发布</option><option value="pold">最旧发布</option><option value="enew">最新修改</option><option value="eold">最旧修改</option><option value="dnew">按事件日期</option></select>
  ${btnTog('data-mcore',!!S.mcore,'只看核心',coreN)}${btnTog('data-m3d',!!S.m3d,'侦探室物证',d3N)}
  <button type="button" class="mtog mfbtn" data-mfilter="1" aria-expanded="${!!S.mfOpen}" aria-controls="modfilters">筛选 ▾${fCount?` <span class="mfdot" aria-label="已选 ${fCount} 项">${fCount}</span>`:''}</button></div>
  ${S.mfOpen?`<div class="modfilters" id="modfilters">
    <div class="mfrow"><span class="small mf-l">空间范围</span><div class="chips">${MOD_SPACES.map(([k,n])=>`<button type="button" data-msp="${k}" aria-pressed="${(S.msp||'')===k}">${n} <span class="small">${k?sp[k]:pool.length}</span></button>`).join('')}</div></div>
    <div class="mfrow"><span class="small mf-l">放生场景</span><div class="chips">${MOD_SCENES.map(t=>`<button type="button" data-mscene="${esc(t)}" aria-pressed="${(S.mscene||[]).includes(t)}">${esc(t)} <span class="small">${scn[t]}</span></button>`).join('')}</div></div>
    ${active?`<div class="mfrow mf-end"><button type="button" class="mfclear" data-mclear="1">清除筛选</button></div>`:''}
  </div>`:''}
  <div class="selbar"><span>${list.length} 条${active?'（已筛选）':''}${coreN&&!S.mcore?' · 带「核心」标签的已自动置顶':''}</span></div>
  ${list.length?`<div class="list">${list.map(itemHTML).join('')}</div>`:`<div class="empty"><b>${(S.mcore&&!coreN)?'「核心」标签还没有条目。':'没有符合条件的条目。'}</b><br>${active?'换个筛选条件，或者点上方的「清除筛选」再看看。':'这个板块还没有资料。'}</div>`}`;
}

if(typeof document!=='undefined')document.addEventListener('click',e=>{
  const b=e.target.closest('[data-view],[data-msp],[data-mscene],[data-mcore],[data-m3d],[data-msub],[data-mclear],[data-mfilter]');if(!b)return;
  e.stopPropagation();
  if(b.dataset.view!==undefined){setView(b.dataset.view);return}
  if(b.dataset.mfilter!==undefined){S.mfOpen=!S.mfOpen;render();return}
  if(b.dataset.msp!==undefined){S.msp=b.dataset.msp;render();return}
  if(b.dataset.mscene!==undefined){const k=b.dataset.mscene,a=S.mscene||(S.mscene=[]),i=a.indexOf(k);i<0?a.push(k):a.splice(i,1);render();return}
  if(b.dataset.mcore!==undefined){S.mcore=!S.mcore;render();return}
  if(b.dataset.m3d!==undefined){S.m3d=!S.m3d;render();return}
  if(b.dataset.msub!==undefined){S.msub=b.dataset.msub;render();return}
  if(b.dataset.mclear!==undefined){S.q='';S.msp='';S.mscene=[];S.mcore=false;S.m3d=false;render();return}
},true);
