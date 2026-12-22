/* ===== 真实地图：OpenStreetMap + Leaflet（免费、不用注册） ===== */
let LMAP=null,TILE_WARN=false;
const loadCSS=href=>{if(!document.querySelector(`link[href="${href}"]`)){const l=document.createElement('link');l.rel='stylesheet';l.href=href;document.head.appendChild(l)}};
const placeGroups=()=>{const by={};seen().filter(plc).forEach(i=>(by[plc(i)]=by[plc(i)]||[]).push(i));return Object.entries(by).sort((a,b)=>b[1].length-a[1].length)};
mapPage=function(){
  const ps=placeGroups(),ed=member()&&S.placesOK,P=S.places||{},has=ps.filter(([p])=>P[p]),no=ps.filter(([p])=>!P[p]);
  const row=([p,its])=>`<div class="place"><h2>${esc(p)}</h2><div class="small">${its.length} 条 · ${[...new Set(its.map(i=>SEC[i.sec].n))].map(esc).join('、')}${P[p]?' · 已在地图上':''}</div>${ed?`<div class="chips" style="margin:6px 0">${P[p]?`<button data-mfly="${esc(p)}">在地图上看</button><button data-mpick="${esc(p)}">改位置</button>`:`<button data-mgeo="${esc(p)}">自动找位置</button><button data-mpick="${esc(p)}">在地图上点</button>`}</div>`:''}<ul>${its.map(i=>`<li><button data-goto="${i.id}">${esc(i.title)}</button> <span class="small">${esc(SEC[i.sec].n)}</span></li>`).join('')}</ul></div>`;
  return `<div class="ph"><h1>地点视图</h1><p class="desc">所有栏目里填了地点的内容都标在地图上，同一个地方的事放在一起看。</p><div class="zz">同一个地方的事放在一起看，常常能看出新东西。</div></div>
  ${S.mapPick?`<div class="note" style="margin:10px 0">在地图上点一下「${esc(S.mapPick)}」的位置。 <button class="btn ghost" id="mpX">取消</button></div>`:''}
  <div id="lmap" style="height:min(60vh,560px);border-radius:14px;border:1px solid var(--line);margin-top:10px;background:var(--card)"><p class="small" style="padding:12px">地图加载中……</p></div>
  <p class="small" style="margin:6px 0 0">底图来自 OpenStreetMap，免费、不用注册。在上海打不开底图的话，开 VPN 再刷新。${member()&&!S.placesOK?' 定位功能要先在 Supabase 跑一段 SQL 才能用。':''}</p>
  ${no.length?`<h2 style="margin-top:18px">还没定位的地点（${no.length}）</h2><div class="places">${no.map(row).join('')}</div>`:''}
  ${has.length?`<h2 style="margin-top:18px">已经在地图上的地点（${has.length}）</h2><div class="places">${has.map(row).join('')}</div>`:''}
  ${ps.length?'':'<div class="empty" style="margin-top:12px"><b>还没有填了地点的资料。</b><br>添加资料时填“地点”，就会出现在这里。</div>'}`;
};
function mapAfter(){
  if(S.page!=='map'){if(LMAP){try{LMAP.remove()}catch{}LMAP=null}return}
  const el=document.getElementById('lmap');if(!el)return;
  loadCSS('vendor/leaflet/leaflet.css');
  loadScript('vendor/leaflet/leaflet.js').then(()=>{let n=0;const go=()=>{if(document.getElementById('lmap')!==el)return;if(typeof L!=='undefined')drawMap(el);else if(n++<50)setTimeout(go,200)};go()},()=>{el.innerHTML='<p class="small" style="padding:12px">地图组件没加载上，刷新再试。</p>'});
}
function drawMap(el){
  if(LMAP){try{S.mapView={c:LMAP.getCenter(),z:LMAP.getZoom()};LMAP.remove()}catch{}LMAP=null}
  el.innerHTML='';
  const m=L.map(el,{zoomControl:true}).setView(S.mapView?.c||[31.2304,121.4737],S.mapView?.z||11);
  const tl=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OpenStreetMap'}).addTo(m);
  tl.on('tileerror',()=>{if(!TILE_WARN){TILE_WARN=true;toast('地图底图加载不出来，可能要开 VPN')}});
  const P=S.places||{},acc=getComputedStyle(document.documentElement).getPropertyValue('--acc').trim()||'#c8231f';
  placeGroups().forEach(([p,its])=>{const c=P[p];if(!c)return;
    L.circleMarker(c,{radius:Math.min(18,7+its.length*1.5),color:'#fff',weight:2,fillColor:acc,fillOpacity:.9}).addTo(m)
      .bindPopup(`<b>${esc(p)}</b><div class="small">${its.length} 条</div>${its.slice(0,8).map(i=>`<div><button class="exp" data-goto="${i.id}">${esc(i.title)}</button></div>`).join('')}${its.length>8?`<div class="small">还有 ${its.length-8} 条，看下面的列表</div>`:''}`)
      .bindTooltip(p)});
  if(S.mapPick){el.style.cursor='crosshair';m.on('click',e=>{setPlace(S.mapPick,[+e.latlng.lat.toFixed(6),+e.latlng.lng.toFixed(6)]);S.mapPick=null})}
  m.on('moveend',()=>{S.mapView={c:m.getCenter(),z:m.getZoom()}});
  m.on('popupopen',e=>{e.popup.getElement()?.querySelectorAll('[data-goto]').forEach(b=>{b.onclick=ev=>{ev.stopPropagation();const it=find(+b.dataset.goto);if(!it)return;go(it.sec);revealItem(it);render();document.querySelector(`[data-id="${it.id}"]`)?.scrollIntoView({block:'start'})}})});
  LMAP=m;
}
function setPlace(p,c){S.places=S.places||{};if(c)S.places[p]=c;else delete S.places[p];queueSync();render();toast(c?'「'+p+'」标上地图了':'位置取消了')}
async function geoPlace(p){
  toast('在找「'+p+'」……');
  let r=[];try{const u='https://nominatim.openstreetmap.org/search?format=json&limit=6&accept-language=zh-CN&countrycodes=cn&viewbox=120.85,31.88,122.12,30.68&q='+encodeURIComponent(p);const x=await fetch(u);if(!x.ok)throw 0;r=await x.json()}catch{toast('找位置的服务连不上，可以在地图上自己点');return}
  if(!r.length){toast('没找到「'+p+'」，可以在地图上自己点');return}
  sheet('「'+p+'」是哪一个？',`<div class="pick">${r.map((x,i)=>`<button data-mgo="${i}"><b>${esc((x.display_name||'').split(',').slice(0,2).join('，'))}</b><span>${esc(x.display_name||'')}</span></button>`).join('')}</div><p class="small">都不对的话，关掉这个，用“在地图上点”。地点搜索来自 OpenStreetMap。</p>`,'<button class="btn" id="mgX">关闭</button>');
  $('mgX').onclick=close;$('shB').onclick=e=>{const b=e.target.closest('[data-mgo]');if(!b)return;const x=r[+b.dataset.mgo];close();setPlace(p,[+(+x.lat).toFixed(6),+(+x.lon).toFixed(6)]);S.mapView={c:[+x.lat,+x.lon],z:15};render()}}
document.addEventListener('click',e=>{const t=e.target.closest('button');if(!t)return;
  if(t.dataset.mgeo){geoPlace(t.dataset.mgeo);return}
  if(t.dataset.mpick){S.mapPick=t.dataset.mpick;render();document.getElementById('lmap')?.scrollIntoView({block:'center'});return}
  if(t.dataset.mfly){const c=(S.places||{})[t.dataset.mfly];if(c&&LMAP){LMAP.setView(c,16);document.getElementById('lmap')?.scrollIntoView({block:'center'})}return}
  if(t.id==='mpX'){S.mapPick=null;render();return}});
HOOK.afterRender.push(mapAfter);

/* 文件整合：给还没放进文件夹的资料补上龙华寺资料里的位置（只由管理员的浏览器做一次） */
const FOLDERS={"龙华寺周边放生事件与科学护生调查报告": "龙华寺资料", "情况介绍：时间线、救助、疑点和特殊之处": "龙华寺资料/分项整理/事件梳理描述", "课堂汇报整体思路与分工": "龙华寺资料/分项整理", "龙华寺历年放生记录（2017–2024 链接清单）": "龙华寺资料/分项整理/事件梳理描述/龙华寺放生记录", "问卷：公众对放生、护生与生态保护的认知及态度调查": "龙华寺资料/分项整理/传统文化与公众态度/公众问卷", "问卷原始数据（377 份答卷）": "龙华寺资料/分项整理/传统文化与公众态度/公众问卷", "问卷分析报告（377 份）": "龙华寺资料/分项整理/传统文化与公众态度/公众问卷", "问卷初步结果和启发": "龙华寺资料/分项整理/传统文化与公众态度/公众问卷", "放生历史：佛教放生简史（报告背景章 1.0）": "龙华寺资料/分项整理/传统文化与公众态度", "政府做法与案例相关（资料汇总）": "龙华寺资料/分项整理/事件梳理描述", "一线志愿者访谈提纲": "龙华寺资料/分项整理/传统文化与公众态度/采访/一线救助志愿者（缠绵", "后勤志愿者访谈提纲": "龙华寺资料/分项整理/传统文化与公众态度/采访/后勤支援者（奚女士）", "信众访谈提纲：关于放生观念与龙华寺水陆法会的一些请教": "龙华寺资料/分项整理/传统文化与公众态度/采访/信众秦女士", "一线志愿者访谈：缠绵的回复": "龙华寺资料/分项整理/传统文化与公众态度/采访/一线救助志愿者（缠绵", "后勤志愿者访谈：奚女士的回复": "龙华寺资料/分项整理/传统文化与公众态度/采访/后勤支援者（奚女士）", "信众访谈：秦女士（秦居士）的回复": "龙华寺资料/分项整理/传统文化与公众态度/采访/信众秦女士", "信众访谈：任珍女士": "龙华寺资料/分项整理/传统文化与公众态度/采访/任真女士", "成庆老师谈话全文（放生乱象与护生观念的现代省思）": "龙华寺资料/分项整理/传统文化与公众态度/采访/成庆老师", "缠绵小红书帖子清单（更新至 12 月 4 日）": "龙华寺资料/分项整理/传统文化与公众态度/采访/一线救助志愿者（缠绵", "奚女士小红书帖子清单（更新至 12 月 10 日）": "龙华寺资料/分项整理/传统文化与公众态度/采访/后勤支援者（奚女士）", "放生的历史、动物福利与生态后果：文献整理": "龙华寺资料/分项整理/生态风险与潜在危害", "文献：High risk of biological invasion from prayer animal release in China": "龙华寺资料/分项整理/生态风险与潜在危害/相关文献", "文献：台湾佛教的放生与不放生：宗教信念、动物风险与生态风险的考量": "龙华寺资料/分项整理/生态风险与潜在危害/相关文献", "文献：台湾动物社会研究会、高雄市教师会生态教育中心. 2004. 台湾宗教团体放生现象调查报告.": "龙华寺资料/分项整理/生态风险与潜在危害/相关文献", "文献：Buddhist animal release practices: historic, environmental, public health and economic concerns": "龙华寺资料/分项整理/生态风险与潜在危害/相关文献", "文献：Rough Trade: Animal Welfare in the Global Wildlife Trade": "龙华寺资料/分项整理/生态风险与潜在危害/相关文献", "文献：Are well-intended Buddhist practices an under-appreciated threat to global aquatic biodiversity? Aquatic Conservation: Marine and Freshwater Ecosystems, 29: 136–141": "龙华寺资料/分项整理/生态风险与潜在危害/相关文献", "文献：Characterizing the trade of wild birds for merit release in Phnom Penh, Cambodia and associated risks to health and ecology": "龙华寺资料/分项整理/生态风险与潜在危害/相关文献", "文献：Site and species selection for religious release of non-native fauna": "龙华寺资料/分项整理/生态风险与潜在危害/相关文献", "文献：Ecological knowledge reduces religious release of invasive species": "龙华寺资料/分项整理/生态风险与潜在危害/相关文献", "文献：The influence of traditional Buddhist wildlife release on biological invasions": "龙华寺资料/分项整理/生态风险与潜在危害/相关文献", "文献：Prayer animal release in Taiwan": "龙华寺资料/分项整理/生态风险与潜在危害/相关文献", "文献：Stress and translocation: alterations in the stress physiology of translocated birds": "龙华寺资料/分项整理/生态风险与潜在危害/相关文献", "文献：Stress: An inevitable component of animal translocation": "龙华寺资料/分项整理/生态风险与潜在危害/相关文献", "相关部门应做工作与法律依据（3.1）": "龙华寺资料/分项整理/法律责任与监管职责", "向部门提建议与流程自查（志愿者工作方法）": "龙华寺资料/分项整理/法律责任与监管职责", "动物放生活动的法律责任与监管职责（法律备忘录）": "龙华寺资料/分项整理/法律责任与监管职责/单熠辰学长整理", "可能的国外法律参考（德国、日本、新加坡、台湾）": "龙华寺资料/分项整理/法律责任与监管职责", "人民建议附件：规范条文与公开文件摘录": "龙华寺资料/分项整理/未来？/奚女士整理", "市绿容局野保处约见提问单（12 月 3 日）": "龙华寺资料/分项整理/未来？/奚女士整理", "本案办理节点表（12 月 3 日会面用）": "龙华寺资料/分项整理/未来？/奚女士整理", "绿容面谈问答预案（12 月 3 日）": "龙华寺资料/分项整理/未来？/奚女士整理", "奚女士的法规工作台（链接）": "龙华寺资料/分项整理/未来？/奚女士整理", "豆包总结（链接）": "龙华寺资料/分项整理/未来？/20261203绿容局访谈", "上海佛教寺院名录（119 处）": "龙华寺资料/分项整理/未来？/奚女士整理", "上海野保站与救助放归数据": "龙华寺资料/分项整理/未来？/奚女士整理", "课堂汇报 PPT：放生的背后（12 月 3 日）": "龙华寺资料", "12 月 3 日绿容局沟通会纪要（AI 总结）": "龙华寺资料/分项整理/未来？/20261203绿容局访谈", "12 月 3 日绿容局沟通会逐字稿（机器转写）": "龙华寺资料/分项整理/未来？/20261203绿容局访谈", "市绿容局野保处面谈录音（12 月 3 日）": "龙华寺资料/分项整理/未来？/20261203绿容局访谈"};
function autoFolders(){
  if(!ME||!ADMIN.includes(ME.id))return;let n=0;
  for(const it of S.items){if(it.sec!=='files'||it.del||(it.ex&&it.ex.folder))continue;
    let f=FOLDERS[nfc(it.title||'')];
    if(!f&&!it.sum&&!it.body&&it.files.length===1&&nfc(it.files[0].name).replace(/\.[^.]+$/,'')===it.title){
      const d=[...(it.tags||[])];if(it.topic){const k=d.indexOf('分项整理');d.splice(k>=0?k+1:0,0,it.topic)}f=['龙华寺资料',...d].join('/')}
    if(f){it.ex={...(it.ex||{}),folder:f};n++}}
  if(n){queueSync();render()}}
/* ===== 安装到手机或电脑 ===== */
let INSTALL_EVT=null;
const isStandalone=()=>(typeof matchMedia==='function'&&matchMedia('(display-mode: standalone)').matches)||(typeof navigator!=='undefined'&&navigator.standalone===true);
addEventListener('beforeinstallprompt',e=>{e.preventDefault();INSTALL_EVT=e;try{render()}catch{}});
addEventListener('appinstalled',()=>{INSTALL_EVT=null;toast('装好了，以后从桌面或主屏幕打开');try{render()}catch{}});
if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});
function installSteps(){const ua=navigator.userAgent,ios=/iPhone|iPad|iPod/.test(ua)||(/Macintosh/.test(ua)&&navigator.maxTouchPoints>1),saf=/Safari/.test(ua)&&!/Chrome|CriOS|Edg|FxiOS|Firefox/.test(ua),mac=/Macintosh/.test(ua)&&!ios,android=/Android/.test(ua);
  if(ios)return saf?['点屏幕底部的分享按钮（方框加向上的箭头）','往下找「添加到主屏幕」','点右上角「添加」，主屏幕上就有小鸟图标了']:['先复制这个网址，用 Safari 打开（iPhone 上只有 Safari 能装）','点底部的分享按钮，选「添加到主屏幕」','点「添加」'];
  if(mac&&saf)return ['点屏幕顶部菜单栏的「文件」','选「添加到程序坞」','点「添加」，程序坞里就有小鸟图标了'];
  if(android)return ['点浏览器右上角的 ⋮ 菜单','选「安装应用」或「添加到主屏幕」','点「安装」'];
  return ['点地址栏右边的安装图标（一个小电脑加箭头），或者打开浏览器菜单','选「安装 小鸟重案组」','点「安装」，以后像普通软件一样打开']}
function installSheet(){
  if(INSTALL_EVT){INSTALL_EVT.prompt();INSTALL_EVT.userChoice.then(()=>{INSTALL_EVT=null;render()});return}
  sheet('安装到手机或电脑',`<p style="margin:0">装好以后有自己的图标，打开就是全屏的 app，不用每次找网址。</p><ol style="margin:4px 0 0;padding-left:20px;line-height:1.8">${installSteps().map(x=>`<li>${esc(x)}</li>`).join('')}</ol><p class="small" style="margin:6px 0 0">装好的 app 和网页是同一个，内容一样，不用重新登录。</p>`,'<button class="btn acc" id="instX">知道了</button>');$('instX').onclick=close}
HOOK.settings.push(()=>(isStandalone()?'':`<section class="place" style="margin-top:16px"><h2 style="margin:0">安装到手机或电脑</h2><div class="small">装成 app 以后有自己的图标，打开更快。</div><div><button class="btn acc" type="button" data-install="1">安装</button></div></section>`));
function installAfter(){const bar=document.querySelector('header.bar');if(!bar)return;let b=document.getElementById('instBtn');
  if(isStandalone()){b&&b.remove();return}
  if(!b){b=document.createElement('button');b.id='instBtn';b.type='button';b.className='btn ghost';b.title='安装到手机或电脑';b.setAttribute('aria-label','安装到手机或电脑');b.innerHTML='⤓<span class="lbl"> 安装</span>';b.dataset.install='1';const a=document.getElementById('acct');a?bar.insertBefore(b,a):bar.appendChild(b)}}
document.addEventListener('click',e=>{const t=e.target.closest('[data-install]');if(t){installSheet()}});
HOOK.afterRender.push(installAfter);

