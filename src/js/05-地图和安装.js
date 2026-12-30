/* ===== 真实地图：OpenStreetMap + Leaflet（免费、不用注册） ===== */
let LMAP=null,TILE_WARN=false;
const loadCSS=href=>{if(!document.querySelector(`link[href="${href}"]`)){const l=document.createElement('link');l.rel='stylesheet';l.href=href;document.head.appendChild(l)}};
/* 地点名单里三种项：
   “龙华寺”: [纬度, 经度]      → 地图上的位置
   “≈龙华古寺”: “龙华寺”        → 别名：龙华古寺就是龙华寺，放在一起算
   “≠龙华寺|龙华寺放生池”: 1    → 有人说过这两个不是同一个地方，不再提示合并 */
const plAlias=n=>{const P=S.places||{};let x=String(n||'').trim(),k=0;while(typeof P['≈'+x]==='string'&&k++<5)x=P['≈'+x];return x};
const plCoord=n=>{const c=(S.places||{})[plAlias(n)];return Array.isArray(c)?c:null};
const plAliasesOf=n=>Object.entries(S.places||{}).filter(([k,v])=>/^≈/.test(k)&&v===n).map(([k])=>k.slice(1));
const placeGroups=list=>{const by={};(list||seen()).filter(plc).forEach(i=>{const m=plAlias(plc(i));(by[m]=by[m]||[]).push(i)});return Object.entries(by).sort((a,b)=>b[1].length-a[1].length)};
const plRaw=list=>{const c={};(list||seen()).forEach(i=>{const p=plc(i);if(p)c[p]=(c[p]||0)+1});return c};
/* 双图层地点视图：放生地点（放生记录）与官方适宜水域（31 处），可自由勾选叠加对照 */
const MAP_LAYERS=[
  ['tl','放生地点','#c8231f'],
  ['water','官方适宜水域','#0d9488']
];
const mapLayers=()=>{if(!S.mapL)S.mapL={tl:true,water:true};return S.mapL};
const mapLayerOn=k=>!!mapLayers()[k];
function mapTlMeta(){
  const all=seen().filter(i=>i.sec==='timeline');
  const yrs=[...new Set(all.map(i=>(i.d1||'').slice(0,4)).filter(Boolean))].sort((a,b)=>b.localeCompare(a));
  const spN={};all.forEach(i=>spRows(i).forEach(r=>{if(r.n)spN[r.n]=(spN[r.n]||0)+1}));
  const sps=Object.keys(spN).sort((a,b)=>spN[b]-spN[a]||a.localeCompare(b,'zh'));
  return {all,yrs,sps};
}
function mapTlFiltered(){
  return seen().filter(i=>{
    if(i.sec!=='timeline')return false;
    if(S.mapYr&&(i.d1||'').slice(0,4)!==S.mapYr)return false;
    if(S.mapNoCheck&&(i.tags||[]).some(t=>t==='待核对'||t==='待核实'))return false;
    if(S.mapSp&&!spRows(i).some(r=>r.n===S.mapSp))return false;
    return true;
  });
}
function mapTlCountOf(it){
  if(S.mapSp){const rs=spRows(it).filter(r=>r.n===S.mapSp&&Number.isFinite(r.c));return rs.length?rs.reduce((a,r)=>a+r.c,0):null}
  return spTotal(it);
}
function mapTlGroups(){
  const by={};
  mapTlFiltered().filter(plc).forEach(i=>{const m=plAlias(plc(i));(by[m]=by[m]||[]).push(i)});
  return Object.entries(by).map(([p,its])=>{
    let tot=0,known=0;const spC={};
    its.forEach(it=>{
      const c=mapTlCountOf(it);if(c!=null){tot+=c;known++}
      spRows(it).forEach(r=>{if(r.n)spC[r.n]=(spC[r.n]||0)+(Number.isFinite(r.c)?r.c:1)});
    });
    const topSp=Object.keys(spC).sort((a,b)=>spC[b]-spC[a]).slice(0,3);
    return {p,its,tot,known,unk:its.length-known,topSp};
  }).sort((a,b)=>b.tot-a.tot||b.its.length-a.its.length);
}
function mapLayerItems(k){
  if(k==='tl')return mapTlFiltered();
  return seen().filter(isWaterSite);
}
function mapActiveItems(){
  const out=[];
  for(const [k] of MAP_LAYERS)if(mapLayerOn(k))out.push(...mapLayerItems(k));
  return out;
}

/* —— 撤销：地点的每一步改动都记下来，可以一步步退回 —— */
const PLU=[];
function plDo(label,fn){const before=JSON.parse(JSON.stringify(S.places||{})),itemsBefore=new Map();
  const touch=it=>{if(!itemsBefore.has(it.id))itemsBefore.set(it.id,{place:it.place,site:it.ex&&it.ex.site})};
  fn(touch);PLU.push({label,before,items:itemsBefore});if(PLU.length>20)PLU.shift();queueSync();render();toast(label+'。点上面的“撤销”可以退回')}
function plUndo(){const u=PLU.pop();if(!u)return;S.places=u.before;
  u.items.forEach((v,id)=>{const it=find(id);if(!it)return;it.place=v.place;if(it.ex){if(v.site===undefined)delete it.ex.site;else it.ex.site=v.site}
    it.hist.push({by:S.me,at:nowStr(),w:'撤销了地点改动'})});
  queueSync();render();toast('已撤销：'+u.label)}

function mapPage(){
  const onTl=mapLayerOn('tl'),onW=mapLayerOn('water');
  const tlG=onTl?mapTlGroups():[],tlMap=onTl?Object.fromEntries(tlG.map(g=>[g.p,g])):{};
  const ps=placeGroups(mapActiveItems());
  const ed=member()&&S.placesOK,has=ps.filter(([p])=>plCoord(p)),no=ps.filter(([p])=>!plCoord(p));
  const layCnt=Object.fromEntries(MAP_LAYERS.map(([k])=>[k,placeGroups(mapLayerItems(k)).length]));
  const row=([p,its])=>{const al=plAliasesOf(p),c=plCoord(p),g=tlMap[p],hasW=its.some(isWaterSite);return `<div class="place"><h2>${esc(p)}</h2><div class="small">${g?`放生 ${g.its.length} 次${g.tot?` · 已知约 ${g.tot.toLocaleString()} 只/尾`:' · 数量不明'}`:''}${g&&hasW?' · ':''}${hasW?'官方适宜放生水域':''}${!g&&!hasW?`${its.length} 条 · ${[...new Set(its.map(i=>SEC[i.sec].n))].map(esc).join('、')}`:''}${c?' · 已在地图上':''}</div>
    ${al.length?`<div class="small">也叫：${al.map(a=>`${esc(a)}${ed?` <button class="exp" type="button" data-munal="${esc(a)}" title="不再把「${esc(a)}」算成「${esc(p)}」">取消</button>`:''}`).join('、')}</div>`:''}
    ${ed?`<div class="chips" style="margin:6px 0">${c?`<button data-mfly="${esc(p)}">在地图上看</button><button data-mpick="${esc(p)}">改位置</button><button data-mdel="${esc(p)}">去掉位置</button>`:`<button data-mgeo="${esc(p)}">自动找位置</button><button data-mpick="${esc(p)}">在地图上点</button>`}<button data-mren="${esc(p)}">改名</button></div>`:''}
    <ul>${its.map(i=>`<li><button data-goto="${i.id}">${esc(i.title)}</button> <span class="small">${isWaterSite(i)?'官方适宜水域':i.sec==='timeline'?esc(i.d1||'日期不明')+(mapTlCountOf(i)!=null?' · 约 '+mapTlCountOf(i).toLocaleString():''):esc(SEC[i.sec].n)}${plc(i)!==p?' · 写的是“'+esc(plc(i))+'”':''}</span></li>`).join('')}</ul></div>`};
  const sim=ed?plSimilar():[];
  const tm=onTl?mapTlMeta():null;
  const tlHas=onTl?tlG.filter(g=>plCoord(g.p)):[],tlTot=tlHas.reduce((a,g)=>a+g.tot,0);
  const wG=onW?placeGroups(mapLayerItems('water')):[],wHas=wG.filter(([p])=>plCoord(p)).length;
  const sumParts=[];
  if(onTl)sumParts.push(`放生地点已标 <b>${tlHas.length}/${tlG.length}</b> 处${tlTot?`（已知约 <b>${tlTot.toLocaleString()}</b> 只/尾）`:''}`);
  if(onW)sumParts.push(`官方适宜水域已标 <b>${wHas}/${wG.length}</b> 处`);
  const ctrl=`<div class="mapctrl"><div class="chips" role="group" aria-label="地图图层（可多选叠加）">${MAP_LAYERS.map(([k,n,col])=>`<button type="button" data-mapl="${k}" aria-pressed="${mapLayerOn(k)}"><i class="ml-dot" style="background:${col}"></i>${n} <span class="small">${layCnt[k]}</span></button>`).join('')}</div>
  ${onTl?`<div class="mapflt"><select id="mapYr" aria-label="年份"><option value="">全部年份</option>${tm.yrs.map(y=>`<option value="${y}"${S.mapYr===y?' selected':''}>${y} 年</option>`).join('')}</select><select id="mapSp" aria-label="物种"><option value="">全部物种</option>${tm.sps.map(sp=>`<option value="${esc(sp)}"${S.mapSp===sp?' selected':''}>${esc(sp)}</option>`).join('')}</select><label class="chk mapck"><input type="checkbox" id="mapNC"${S.mapNoCheck?' checked':''}>排除“待核对”</label>${S.mapYr||S.mapSp||S.mapNoCheck?'<button type="button" class="btn ghost" id="mapClr" style="min-height:36px;padding:4px 12px;font-size:13px">重置</button>':''}</div>`:''}
  <div class="small mapsum">${sumParts.join(' · ')}${no.length?` · 另有 <b>${no.length}</b> 个地点还没标坐标`:''}。</div></div>`;
  const leg=MAP_LAYERS.filter(([k])=>mapLayerOn(k)).map(([k,n,col])=>`<span><i class="ml-dot" style="background:${col}"></i>${n}${k==='tl'?'（圆越大数量越多）':''}</span>`).join('');
  return `<div class="ph"><h1>地点视图</h1><p class="desc">把「放生地点」和「31 处官方适宜放生水域」叠在同一张上海地图上对照，直观看出实际放生高发区与官方划定水域的分布差异。</p><div class="zz">同一个地方的事放在一起看，常常能看出新东西。</div></div>
  ${ctrl}
  ${ed&&PLU.length?`<div class="note plundo" style="margin:10px 0"><span>上一步：${esc(PLU[PLU.length-1].label)}</span><button class="btn ghost" type="button" id="plUndo">撤销</button></div>`:''}
  ${S.mapPick?`<div class="note" style="margin:10px 0">在地图上点一下「${esc(S.mapPick)}」的位置，点完会先问你确认。 <button class="btn ghost" id="mpX">取消</button></div>`:''}
  ${ed&&no.length?`<div class="note" style="margin:10px 0;display:flex;gap:10px;align-items:center;flex-wrap:wrap"><span>当前选中图层还有 <b>${no.length}</b> 个地点没在地图上。</span><button class="btn acc" type="button" id="geoAll">一键自动找位置</button><span class="small">会一个个去 OpenStreetMap 找，找到的先列出来给你确认，不会直接标上。</span></div>`:''}
  <div id="lmap" style="height:min(60vh,560px);border-radius:14px;border:1px solid var(--line);margin-top:10px;background:var(--card)"><p class="small" style="padding:12px">地图加载中……</p></div>
  ${leg?`<div class="mleg small">${leg}</div>`:''}
  <p class="small" style="margin:6px 0 0">底图来自 OpenStreetMap，免费、不用注册。在上海打不开底图的话，开 VPN 再刷新。${member()&&!S.placesOK?' 定位功能暂时用不了，请告诉管理员。':''}</p>
  ${sim.length?`<h2 style="margin-top:18px">可能是同一个地方（${sim.length} 组）</h2><p class="small" style="margin:0 0 8px">名字很像、或者在地图上离得很近。合并以后，别的名字会当成别名，资料里写的字不会改，只是在地图和这页上放在一起算。</p><div class="places">${sim.map((g,gi)=>`<div class="place"><div class="small">选一个当正式名字：</div>${g.map((n,k)=>`<label class="ck"><input type="radio" name="sim${gi}" value="${esc(n)}" ${k===0?'checked':''}>${esc(n)} <span class="small">${(plRaw(mapActiveItems())[n]||0)} 条${plCoord(n)?' · 已定位':''}</span></label>`).join('')}<div class="chips" style="margin-top:6px"><button type="button" data-msim="${gi}">合并成一个</button><button type="button" data-mnot="${gi}">不是同一个</button></div></div>`).join('')}</div>`:''}
  ${no.length?`<h2 style="margin-top:18px">还没定位的地点（${no.length}）</h2><div class="places">${no.map(row).join('')}</div>`:''}
  ${has.length?`<h2 style="margin-top:18px">已经在地图上的地点（${has.length}）</h2><div class="places">${has.map(row).join('')}</div>`:''}
  ${ps.length?'':`<div class="empty" style="margin-top:12px"><b>当前勾选的图层里没有填了地点的资料。</b><br>可以勾选上面的其他图层，或调整年份/物种筛选。</div>`}`;
}
function mapDestroy(){
  if(!LMAP)return;
  try{S.mapView={c:LMAP.getCenter(),z:LMAP.getZoom()}}catch{}
  try{LMAP.stop();LMAP.off();LMAP.remove()}catch{}
  LMAP=null;
}
function mapAfter(){
  if(S.page!=='map'){mapDestroy();return}
  const el=document.getElementById('lmap');if(!el)return;
  loadCSS('vendor/leaflet/leaflet.css');
  loadScript('vendor/leaflet/leaflet.js').then(()=>{let n=0;const go=()=>{if(document.getElementById('lmap')!==el)return;if(typeof L!=='undefined')drawMap(el);else if(n++<50)setTimeout(go,200)};go()},()=>{el.innerHTML='<p class="small" style="padding:12px">地图组件没加载上，刷新再试。</p>'});
}
function drawMap(el){
  mapDestroy();
  el.innerHTML='';
  const m=L.map(el,{zoomControl:true}).setView(S.mapView?.c||[31.2304,121.4737],S.mapView?.z||11);
  const tl=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OpenStreetMap'}).addTo(m);
  tl.on('tileerror',()=>{if(!TILE_WARN){TILE_WARN=true;toast('地图底图加载不出来，可能要开 VPN')}});
  const acc=getComputedStyle(document.documentElement).getPropertyValue('--acc').trim()||'#c8231f';
  if(mapLayerOn('tl')){
    mapTlGroups().forEach(g=>{const c=plCoord(g.p);if(!c)return;const al=plAliasesOf(g.p);
      const rad=g.tot>0?Math.min(28,8+Math.sqrt(g.tot)*0.85):Math.min(18,7+g.its.length*1.5);
      const tip=`放生地点 · ${esc(g.p)} · ${g.its.length} 次${g.tot?' · 约 '+g.tot.toLocaleString():''}`;
      L.circleMarker(c,{radius:rad,color:'#fff',weight:2,fillColor:acc,fillOpacity:.68}).addTo(m)
        .bindPopup(`<div class="small" style="color:${acc};font-weight:700">放生地点</div><b>${esc(g.p)}</b>${al.length?`<div class="small">也叫：${al.map(esc).join('、')}</div>`:''}<div class="small">放生 <b>${g.its.length}</b> 次${g.tot?` · 已知共约 <b>${g.tot.toLocaleString()}</b> 只/尾`:' · 数量不明'}${g.unk&&g.tot?`（另 ${g.unk} 次未写数）`:''}</div>${g.topSp.length?`<div class="small">主要物种：${g.topSp.map(esc).join('、')}</div>`:''}${g.its.slice(0,8).map(i=>{const n=mapTlCountOf(i);return `<div><button class="exp" data-goto="${i.id}">${esc(i.d1||'')} ${esc(i.title)}${n!=null?'（'+n+'）':''}</button></div>`}).join('')}${g.its.length>8?`<div class="small">还有 ${g.its.length-8} 次，看下面的列表</div>`:''}`)
        .bindTooltip(tip)});
  }
  if(mapLayerOn('water')){
    placeGroups(mapLayerItems('water')).forEach(([p,its])=>{const c=plCoord(p);if(!c)return;const al=plAliasesOf(p);
      L.circleMarker(c,{radius:8,color:'#fff',weight:2.5,fillColor:'#0d9488',fillOpacity:.92}).addTo(m)
        .bindPopup(`<div class="small" style="color:#0d9488;font-weight:700">官方适宜放生水域</div><b>${esc(p)}</b>${al.length?`<div class="small">也叫：${al.map(esc).join('、')}</div>`:''}${its.map(i=>`<div><button class="exp" data-goto="${i.id}">${esc(i.title)}</button></div>`).join('')}`)
        .bindTooltip('官方适宜水域 · '+esc(p))});
  }
  if(S.mapPick){el.style.cursor='crosshair';m.on('click',e=>{const p=S.mapPick,c=[+e.latlng.lat.toFixed(6),+e.latlng.lng.toFixed(6)];S.mapPick=null;plConfirmSet(p,c,'在地图上点的位置')})}
  m.on('moveend',()=>{S.mapView={c:m.getCenter(),z:m.getZoom()}});
  m.on('popupopen',e=>{e.popup.getElement()?.querySelectorAll('[data-goto]').forEach(b=>{b.onclick=ev=>{ev.stopPropagation();gotoItem(find(+b.dataset.goto))}})});
  LMAP=m;
}
const plDist=(a,b)=>{const R=6371000,r=x=>x*Math.PI/180,dl=r(b[0]-a[0]),dn=r(b[1]-a[1]),h=Math.sin(dl/2)**2+Math.cos(r(a[0]))*Math.cos(r(b[0]))*Math.sin(dn/2)**2;return 2*R*Math.asin(Math.sqrt(h))};
const plFmtD=m=>m<1000?Math.round(m)+' 米':(m/1000).toFixed(1)+' 公里';
/* 标位置、改位置：都先问一句 */
function plConfirmSet(p,c,how){const old=plCoord(p);
  sheet(old?`把「${p}」挪到新位置？`:`把「${p}」标在这里？`,`<p style="margin:0">${esc(how)}：${c[0]}, ${c[1]}</p>${old?`<p class="small" style="margin:0">原来的位置离这里 ${plFmtD(plDist(old,c))}。改错了可以点“撤销”。</p>`:'<p class="small" style="margin:0">标错了可以点“撤销”，或者之后再改。</p>'}`,
  `<button class="btn ghost" id="plNo">取消</button><button class="btn acc" id="plYes">${old?'改到这里':'标上'}</button>`);
  $('plNo').onclick=()=>{close();render()};$('plYes').onclick=()=>{close();plDo(old?`改了「${p}」的位置`:`把「${p}」标上地图`,()=>{S.places={...(S.places||{}),[plAlias(p)]:c}});S.mapView={c,z:15};render()}}
function setPlace(p,c){if(c)plConfirmSet(p,c,'选的位置');else plDo(`去掉了「${p}」的位置`,()=>{const o={...(S.places||{})};delete o[plAlias(p)];S.places=o})}
async function nomi(q){const u='https://nominatim.openstreetmap.org/search?format=json&limit=6&accept-language=zh-CN&countrycodes=cn&viewbox=120.85,31.88,122.12,30.68&q='+encodeURIComponent(q);const x=await fetch(u);if(!x.ok)throw new Error('找位置的服务返回 '+x.status);return await x.json()}
const nomiName=x=>(x.display_name||'').split(',').slice(0,2).join('，');
async function geoPlace(p){
  toast('在找「'+p+'」……');
  let r=[];try{r=await nomi(p)}catch{toast('找位置的服务连不上，可以在地图上自己点');return}
  if(!r.length){toast('没找到「'+p+'」，可以在地图上自己点');return}
  sheet('「'+p+'」是哪一个？',`<div class="pick">${r.map((x,i)=>`<button data-mgo="${i}"><b>${esc(nomiName(x))}</b><span>${esc(x.display_name||'')}</span></button>`).join('')}</div><p class="small">都不对的话，关掉这个，用“在地图上点”。地点搜索来自 OpenStreetMap。</p>`,'<button class="btn" id="mgX">关闭</button>');
  $('mgX').onclick=close;$('shB').onclick=e=>{const b=e.target.closest('[data-mgo]');if(!b)return;const x=r[+b.dataset.mgo];close();plDo(`把「${p}」标上地图`,()=>{S.places={...(S.places||{}),[plAlias(p)]:[+(+x.lat).toFixed(6),+(+x.lon).toFixed(6)]}});S.mapView={c:[+x.lat,+x.lon],z:15};render()}}

/* —— 一键自动找位置：一个个去找（OpenStreetMap 要求每秒最多一次），找完列出来，你勾了才标上 —— */
const GEOQ={run:false,stop:false};
async function geoAll(){if(GEOQ.run)return;const no=placeGroups(mapActiveItems()).filter(([p])=>!plCoord(p)).map(([p])=>p);if(!no.length)return;
  GEOQ.run=true;GEOQ.stop=false;const res=[];
  sheet('一键自动找位置',`<div id="gaProg" class="note">准备开始……</div><div id="gaList"></div>`,'<button class="btn ghost" id="gaStop">停下</button><button class="btn acc" id="gaOk" disabled>标上勾选的</button>');
  const draw=()=>{const L2=$('gaList');if(!L2)return;L2.innerHTML=res.map((r,i)=>`<div class="place" style="margin-top:8px"><h2 style="margin:0">${esc(r.p)}</h2>${r.err?`<div class="small">${esc(r.err)}</div>`:!r.list.length?'<div class="small">没找到，之后可以在地图上自己点</div>':`<label class="ck"><input type="checkbox" data-gak="${i}" ${r.on?'checked':''}>用这个</label><select data-gas="${i}" style="width:100%">${r.list.map((x,k)=>`<option value="${k}"${k===r.pick?' selected':''}>${esc(nomiName(x))}（${esc((x.display_name||'').split(',').slice(2,4).join('，'))}）</option>`).join('')}</select>`}</div>`).join('');
    const n=res.filter(r=>r.on&&r.list.length).length;if($('gaOk')){$('gaOk').disabled=!n;$('gaOk').textContent=GEOQ.run?`先标上勾选的（${n}）`:`标上勾选的（${n}）`}};
  $('gaStop').onclick=()=>{if(GEOQ.run){GEOQ.stop=true;$('gaStop').textContent='正在停……'}else close()};
  /* 还在找的时候也能先把勾好的标上（会先停下） */
  $('gaOk').onclick=()=>{const pick=res.filter(r=>r.on&&r.list.length);if(!pick.length)return;GEOQ.stop=true;close();
    plDo(`一键标上了 ${pick.length} 个地点`,()=>{const o={...(S.places||{})};pick.forEach(r=>{const x=r.list[r.pick]||r.list[0];o[plAlias(r.p)]=[+(+x.lat).toFixed(6),+(+x.lon).toFixed(6)]});S.places=o})};
  $('shB').onchange=e=>{const t=e.target;if(t.dataset.gak){res[+t.dataset.gak].on=t.checked;draw()}if(t.dataset.gas){res[+t.dataset.gas].pick=+t.value}};
  for(const [k,p] of no.entries()){if(GEOQ.stop||!$('gaProg'))break;$('gaProg').textContent=`正在找第 ${k+1} / ${no.length} 个：${p}（每秒找一个，可以先看下面找到的）`;
    let list=[],err='';try{list=await nomi(p)}catch(e){err='找位置的服务连不上（在上海可能要开 VPN）'}
    /* 默认不勾：只有一个结果、而且名字里带着这个地点名的，才先帮你勾上 */
    res.push({p,list,pick:0,err,on:list.length===1||(list.length&&nomiName(list[0]).includes(p))});draw();
    if(err&&res.filter(r=>r.err).length>=3){$('gaProg').textContent='连续连不上找位置的服务，先停下了。可以开 VPN 后再试。';break}
    await new Promise(r=>setTimeout(r,1100))}
  GEOQ.run=false;if($('gaProg')&&!/先停下/.test($('gaProg').textContent))$('gaProg').textContent=`找完了：${res.filter(r=>r.list.length).length} 个找到了候选，${res.filter(r=>!r.list.length).length} 个没找到。核对一下，勾上对的，再点“标上勾选的”。`;
  if($('gaStop'))$('gaStop').textContent='关闭';draw();
}

/* —— 改名：所有写这个地点的资料一起改 —— */
function plRename(p){const its=seen().filter(i=>plAlias(plc(i))===p&&plc(i)===p),al=plAliasesOf(p);
  sheet(`给「${p}」改名`,`<label>新名字<input type="text" id="plNew" value="${esc(p)}" style="width:100%"></label><p class="small" style="margin:0">会把 ${its.length} 条资料里写的“${esc(p)}”一起改成新名字${al.length?`；别名（${al.map(esc).join('、')}）会跟着新名字走`:''}。改错了可以点“撤销”。</p>`,
  `<button class="btn ghost" id="plNo">取消</button><button class="btn acc" id="plYes">改名</button>`);
  $('plNo').onclick=close;$('plYes').onclick=()=>{const n=$('plNew').value.trim();if(!n||n===p){close();return}
    if((plCoord(n)&&plCoord(p))||seen().some(i=>plc(i)===n)||(S.places||{})['≈'+n]){toast('「'+n+'」已经有了。想放在一起的话，用“合并成一个”');return}
    close();plDo(`把「${p}」改名为「${n}」（${its.length} 条资料）`,touch=>{its.forEach(it=>{touch(it);if(String(it.place||'').trim()===p)it.place=n;if(it.ex&&String(it.ex.site||'').trim()===p)it.ex.site=n;it.hist.push({by:S.me,at:nowStr(),w:`地点从“${p}”改成“${n}”`})});
      const o={...(S.places||{})};if(Array.isArray(o[p])){o[n]=o[p];delete o[p]}for(const k in o)if(/^≈/.test(k)&&o[k]===p)o[k]=n;delete o['≈'+n];S.places=o})}}

/* —— 名字很像、或者离得很近的地点：提示合并成别名 —— */
const plMulti=s=>/[；;、,，\/]/.test(s);
const plNorm=s=>String(s||'').replace(/^(中国)?(上海市?)?/,'').replace(/^[\u4e00-\u9fa5]{1,3}区(?=.{2,})/,'').replace(/[（(].*?[)）]/g,'').replace(/[\s·・,，、。\-—_]/g,'').replace(/(禅寺|古寺)$/,'寺').replace(/(放生池|放生点|门口|附近|一带|周边)$/,'');
function plSimilar(){const P=S.places||{},raw=plRaw(mapActiveItems()),names=[...new Set(Object.keys(raw).map(plAlias))].filter(n=>!plMulti(n));const no=k=>P['≠'+k]===1;
  const pairs=[];for(let i=0;i<names.length;i++)for(let j=i+1;j<names.length;j++){const a=names[i],b=names[j],key=[a,b].sort().join('|');if(no(key))continue;
    const na=plNorm(a),nb=plNorm(b),ca=plCoord(a),cb=plCoord(b);
    const sim=(na&&na===nb)||(na.length>=2&&nb.length>=2&&(na.includes(nb)||nb.includes(na)))||(ca&&cb&&plDist(ca,cb)<300);
    if(sim)pairs.push([a,b])}
  /* 连在一起的放成一组 */
  const grp=[];pairs.forEach(([a,b])=>{const g=grp.find(x=>x.includes(a)||x.includes(b));if(g){if(!g.includes(a))g.push(a);if(!g.includes(b))g.push(b)}else grp.push([a,b])});
  return grp.map(g=>g.sort((x,y)=>(!!plCoord(y)-!!plCoord(x))||((raw[y]||0)-(raw[x]||0))||x.length-y.length)).slice(0,20)}
function plMerge(g,main){const others=g.filter(n=>n!==main);
  sheet(`合并成「${main}」？`,`<p style="margin:0">${others.map(n=>'「'+esc(n)+'」').join('、')}会当成「${esc(main)}」的别名，在地图和这页上放在一起算。资料里写的字不会改。</p>${others.some(n=>plCoord(n))&&plCoord(main)?'<p class="small" style="margin:0">别名原来的位置会去掉，用正式名字的位置。</p>':''}<p class="small" style="margin:0">合错了可以点“撤销”，或者在地点下面点别名旁边的“取消”。</p>`,
  `<button class="btn ghost" id="plNo">取消</button><button class="btn acc" id="plYes">合并</button>`);
  $('plNo').onclick=close;$('plYes').onclick=()=>{close();plDo(`把${others.map(n=>'「'+n+'」').join('、')}合并到「${main}」`,()=>{const o={...(S.places||{})};
    if(!Array.isArray(o[main])){const c=others.map(n=>o[n]).find(Array.isArray);if(c)o[main]=c}
    others.forEach(n=>{delete o[n];o['≈'+n]=main;for(const k in o)if(/^≈/.test(k)&&o[k]===n)o[k]=main});delete o['≈'+main];S.places=o})}}
document.addEventListener('click',e=>{const t=e.target.closest('button');if(!t)return;
  if(t.dataset.mgeo){geoPlace(t.dataset.mgeo);return}
  if(t.dataset.mpick){S.mapPick=t.dataset.mpick;render();document.getElementById('lmap')?.scrollIntoView({block:'center'});return}
  if(t.dataset.mfly){const c=plCoord(t.dataset.mfly);if(c&&LMAP){LMAP.setView(c,16);document.getElementById('lmap')?.scrollIntoView({block:'center'})}return}
  if(t.dataset.mdel){const p=t.dataset.mdel;sheet(`去掉「${p}」在地图上的位置？`,'<p style="margin:0">只是地图上不再标出来，资料本身不受影响。去错了可以点“撤销”。</p>','<button class="btn ghost" id="plNo">取消</button><button class="btn acc" id="plYes">去掉位置</button>');$('plNo').onclick=close;$('plYes').onclick=()=>{close();setPlace(p,null)};return}
  if(t.dataset.mren){plRename(t.dataset.mren);return}
  if(t.dataset.munal){const a=t.dataset.munal,m=plAlias(a);sheet(`不再把「${a}」算成「${m}」？`,'<p style="margin:0">取消以后它会单独列出来。</p>','<button class="btn ghost" id="plNo">取消</button><button class="btn acc" id="plYes">取消别名</button>');$('plNo').onclick=close;$('plYes').onclick=()=>{close();plDo(`取消了别名「${a}」`,()=>{const o={...(S.places||{})};delete o['≈'+a];o['≠'+[a,m].sort().join('|')]=1;S.places=o})};return}
  if(t.dataset.msim!==undefined){const g=plSimilar()[+t.dataset.msim];if(!g)return;const r=document.querySelector(`input[name="sim${t.dataset.msim}"]:checked`);plMerge(g,r?r.value:g[0]);return}
  if(t.dataset.mnot!==undefined){const g=plSimilar()[+t.dataset.mnot];if(!g)return;plDo(`记下了${g.map(n=>'「'+n+'」').join('、')}不是同一个地方`,()=>{const o={...(S.places||{})};for(let i=0;i<g.length;i++)for(let j=i+1;j<g.length;j++)o['≠'+[g[i],g[j]].sort().join('|')]=1;S.places=o});return}
  if(t.dataset.mapl){const L=mapLayers(),k=t.dataset.mapl;L[k]=!L[k];if(!MAP_LAYERS.some(([x])=>L[x]))L[k]=true;render();return}
  if(t.id==='mapClr'){S.mapYr='';S.mapSp='';S.mapNoCheck=false;render();return}
  if(t.id==='geoAll'){geoAll();return}
  if(t.id==='plUndo'){plUndo();return}
  if(t.id==='mpX'){S.mapPick=null;render();return}});
document.addEventListener('change',e=>{const t=e.target;if(!t)return;
  if(t.id==='mapYr'){S.mapYr=t.value;render()}
  else if(t.id==='mapSp'){S.mapSp=t.value;render()}
  else if(t.id==='mapNC'){S.mapNoCheck=t.checked;render()}});
HOOK.afterRender.push(mapAfter);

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

