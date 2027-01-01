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
  const alCnt=Object.keys(S.places||{}).filter(k=>/^≈/.test(k)).length,noCnt=Object.keys(S.places||{}).filter(k=>/^≠/.test(k)).length;
  return `<div class="ph"><h1>地点视图</h1><p class="desc">把「放生地点」和「31 处官方适宜放生水域」叠在同一张上海地图上对照，直观看出实际放生高发区与官方划定水域的分布差异。</p><div class="zz">同一个地方的事放在一起看，常常能看出新东西。</div></div>
  ${ctrl}
  ${ed&&PLU.length?`<div class="note plundo" style="margin:10px 0"><span>上一步：${esc(PLU[PLU.length-1].label)}</span><button class="btn ghost" type="button" id="plUndo">撤销</button></div>`:''}
  ${S.mapPick?mapPickPanel():''}
  ${ed?`<div class="note" style="margin:10px 0;display:flex;gap:8px;align-items:center;flex-wrap:wrap">${no.length?`<span>当前选中图层还有 <b>${no.length}</b> 个地点没在地图上。</span><button class="btn acc" type="button" id="geoAll">一键自动找位置</button>`:'<span>当前选中图层的地点都已标上坐标。</span>'}<button class="btn lineb" type="button" id="bcOpen">批量导入坐标</button>${alCnt+noCnt?`<button class="btn ghost" type="button" id="plClrMerge">清空合并记录（${alCnt} 别名${noCnt?` / ${noCnt} 排除`:''}）</button>`:''}${no.length?'<span class="small">也可在下方点「在地图上点」跳高德/百度粘坐标。</span>':''}</div>`:''}
  <div id="lmap" style="height:min(60vh,560px);border-radius:14px;border:1px solid var(--line);margin-top:10px;background:var(--card)"><p class="small" style="padding:12px">地图加载中……</p></div>
  ${leg?`<div class="mleg small">${leg}</div>`:''}
  <p class="small" style="margin:6px 0 0">底图来自 OpenStreetMap，免费、不用注册。在上海打不开底图的话，开 VPN 再刷新。${member()&&!S.placesOK?' 定位功能暂时用不了，请告诉管理员。':''}</p>
  ${sim.length?`<h2 style="margin-top:18px">可能是同一个地方（${sim.length} 组）</h2><p class="small" style="margin:0 0 8px">名字很像、或者在地图上离得很近。合并以后，别的名字会当成别名，资料里写的字不会改，只是在地图和这页上放在一起算。</p><div class="places">${sim.map((g,gi)=>`<div class="place"><div class="small">选一个当正式名字：</div>${g.map((n,k)=>`<label class="ck"><input type="radio" name="sim${gi}" value="${esc(n)}" ${k===0?'checked':''}>${esc(n)} <span class="small">${(plRaw(mapActiveItems())[n]||0)} 条${plCoord(n)?' · 已定位':''}</span></label>`).join('')}<div class="chips" style="margin-top:6px"><button type="button" data-msim="${gi}">合并成一个</button><button type="button" data-mnot="${gi}">不是同一个</button></div></div>`).join('')}</div>`:''}
  ${no.length?`<h2 style="margin-top:18px">还没定位的地点（${no.length}）</h2><div class="places">${no.map(row).join('')}</div>`:''}
  ${has.length?`<h2 style="margin-top:18px">已经在地图上的地点（${has.length}）</h2><div class="places">${has.map(row).join('')}</div>`:''}
  ${ps.length?'':`<div class="empty" style="margin-top:12px"><b>当前勾选的图层里没有填了地点的资料。</b><br>可以勾选上面的其他图层，或调整年份/物种筛选。</div>`}`;
}
let DRAFT_MK=null;
function setDraftPin(m,c){
  S.mapDraft=[+c[0].toFixed(6),+c[1].toFixed(6)];
  if(DRAFT_MK){try{DRAFT_MK.setLatLng(S.mapDraft)}catch{}}
  else if(m&&typeof L!=='undefined'){
    DRAFT_MK=L.marker(S.mapDraft,{draggable:true}).addTo(m);
    DRAFT_MK.on('dragend',()=>{const ll=DRAFT_MK.getLatLng();S.mapDraft=[+ll.lat.toFixed(6),+ll.lng.toFixed(6)];updatePickUI()});
  }
  updatePickUI();
}
function updatePickUI(){
  const info=$('mpInfo'),ok=$('mpSave');
  if(info)info.textContent=S.mapDraft?`当前图钉：${S.mapDraft[0]}, ${S.mapDraft[1]}（可在地图上拖动微调）`:'在地图上点一下落图钉，或用上面任一方式定位';
  if(ok)ok.disabled=!S.mapDraft;
}
function mapPickPanel(){
  const p=S.mapPick,q=encodeURIComponent('上海 '+p),d=S.mapDraft;
  return `<div class="note mpickbox" id="mapPickBox">
    <div class="mp-hd"><b>正在给「${esc(p)}」标位置</b><button type="button" class="btn ghost" id="mpX" style="min-height:34px;padding:4px 10px;font-size:13px">取消</button></div>
    <div class="mp-row">
      <input type="search" id="mpFlyQ" placeholder="地图内搜镇名或附近地标飞过去（如：四团镇、顾村公园）" value="${esc(S.mpFlyQ||'')}" aria-label="搜附近地标">
      <button type="button" class="btn lineb" id="mpFlyGo">飞过去</button>
    </div>
    <div class="mp-row">
      <input type="text" id="mpCoord" placeholder="或粘贴高德/百度/Google 经纬度（反序自动识别）" value="${esc(S.mpCoord||'')}" aria-label="粘贴经纬度">
      <select id="mpCrs" aria-label="坐标系">
        <option value="gcj"${(S.mpCrs||'gcj')==='gcj'?' selected':''}>高德/腾讯/苹果（自动纠偏）</option>
        <option value="bd"${S.mpCrs==='bd'?' selected':''}>百度地图（自动纠偏）</option>
        <option value="wgs"${S.mpCrs==='wgs'?' selected':''}>Google/OSM（不纠偏）</option>
      </select>
      <button type="button" class="btn lineb" id="mpApply">落点预览</button>
    </div>
    <div class="chips" style="margin:2px 0">
      <a class="btn ghost" style="display:inline-flex;align-items:center;min-height:34px;padding:4px 10px;font-size:13px;text-decoration:none" href="https://lbs.amap.com/tools/picker" target="_blank" rel="noopener noreferrer">高德坐标拾取器 ↗</a>
      <a class="btn ghost" style="display:inline-flex;align-items:center;min-height:34px;padding:4px 10px;font-size:13px;text-decoration:none" href="https://ditu.amap.com/search?query=${q}" target="_blank" rel="noopener noreferrer">高德地图搜 ↗</a>
      <a class="btn ghost" style="display:inline-flex;align-items:center;min-height:34px;padding:4px 10px;font-size:13px;text-decoration:none" href="https://map.baidu.com/search/${q}" target="_blank" rel="noopener noreferrer">百度地图搜 ↗</a>
    </div>
    <div class="mp-ft">
      <span class="small" id="mpInfo">${d?`当前图钉：${d[0]}, ${d[1]}（可在地图上拖动微调）`:'在地图上点一下落图钉，或用上面任一方式定位'}</span>
      <button type="button" class="btn acc" id="mpSave"${d?'':' disabled'}>✓ 标在这里</button>
    </div>
  </div>`;
}
function mapDestroy(){
  DRAFT_MK=null;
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
  if(S.mapPick){
    el.style.cursor='crosshair';
    if(S.mapDraft)setDraftPin(m,S.mapDraft);
    m.on('click',e=>{setDraftPin(m,[e.latlng.lat,e.latlng.lng])});
  }
  m.on('moveend',()=>{S.mapView={c:m.getCenter(),z:m.getZoom()}});
  m.on('popupopen',e=>{e.popup.getElement()?.querySelectorAll('[data-goto]').forEach(b=>{b.onclick=ev=>{ev.stopPropagation();gotoItem(find(+b.dataset.goto))}})});
  LMAP=m;
}
const plDist=(a,b)=>{const R=6371000,r=x=>x*Math.PI/180,dl=r(b[0]-a[0]),dn=r(b[1]-a[1]),h=Math.sin(dl/2)**2+Math.cos(r(a[0]))*Math.cos(r(b[0]))*Math.sin(dn/2)**2;return 2*R*Math.asin(Math.sqrt(h))};
const plFmtD=m=>m<1000?Math.round(m)+' 米':(m/1000).toFixed(1)+' 公里';
/* 坐标系纠偏：高德/腾讯（GCJ-02）与百度（BD-09）转 OSM（WGS-84），纯前端精确换算 */
const GEO_EE=0.00669342162296594323,GEO_A=6378245.0;
function gcjDelta(lat,lng){
  const x=lng-105,y=lat-35,PI=Math.PI;
  let dLat=-100+2*x+3*y+0.2*y*y+0.1*x*y+0.2*Math.sqrt(Math.abs(x))+(20*Math.sin(6*x*PI)+20*Math.sin(2*x*PI))*2/3+(20*Math.sin(y*PI)+40*Math.sin(y/3*PI))*2/3+(160*Math.sin(y/12*PI)+320*Math.sin(y*PI/30))*2/3;
  let dLng=300+x+2*y+0.1*x*x+0.1*x*y+0.1*Math.sqrt(Math.abs(x))+(20*Math.sin(6*x*PI)+20*Math.sin(2*x*PI))*2/3+(20*Math.sin(x*PI)+40*Math.sin(x/3*PI))*2/3+(150*Math.sin(x/12*PI)+300*Math.sin(x/30*PI))*2/3;
  const r=lat/180*PI;let m=Math.sin(r);m=1-GEO_EE*m*m;const sq=Math.sqrt(m);
  return [(dLat*180)/((GEO_A*(1-GEO_EE))/(m*sq)*PI),(dLng*180)/(GEO_A/sq*Math.cos(r)*PI)];
}
function gcjToWgs(lat,lng){
  let a=lat,b=lng;
  for(let i=0;i<2;i++){const [da,db]=gcjDelta(a,b);a=lat-da;b=lng-db}
  return [+a.toFixed(6),+b.toFixed(6)];
}
function bdToWgs(lat,lng){
  const PI=Math.PI,x=lng-0.0065,y=lat-0.006,z=Math.sqrt(x*x+y*y)-0.00002*Math.sin(y*PI*3000/180),th=Math.atan2(y,x)-0.000003*Math.cos(x*PI*3000/180);
  return gcjToWgs(z*Math.sin(th),z*Math.cos(th));
}
function parseCoordInput(raw,crs){
  const ms=String(raw||'').match(/-?\d{1,3}\.\d{2,}/g);
  if(!ms||ms.length<2)return null;
  let a=+ms[0],b=+ms[1];
  if(!Number.isFinite(a)||!Number.isFinite(b))return null;
  /* 高德/百度常复制为「经度,纬度」，中国东部自动识别调正 */
  if(a>=73&&a<=136&&b>=18&&b<=54)[a,b]=[b,a];
  if(a<-90||a>90||b<-180||b>180)return null;
  if(crs==='gcj')return gcjToWgs(a,b);
  if(crs==='bd')return bdToWgs(a,b);
  return [+a.toFixed(6),+b.toFixed(6)];
}
/* 标位置、改位置：都先问一句 */
function plConfirmSet(p,c,how){const old=plCoord(p);
  sheet(old?`把「${p}」挪到新位置？`:`把「${p}」标在这里？`,`<p style="margin:0">${esc(how)}：${c[0]}, ${c[1]}</p>${old?`<p class="small" style="margin:0">原来的位置离这里 ${plFmtD(plDist(old,c))}。改错了可以点“撤销”。</p>`:'<p class="small" style="margin:0">标错了可以点“撤销”，或者之后再改。</p>'}`,
  `<button class="btn ghost" id="plNo">取消</button><button class="btn acc" id="plYes">${old?'改到这里':'标上'}</button>`);
  $('plNo').onclick=()=>{close();render()};$('plYes').onclick=()=>{close();plDo(old?`改了「${p}」的位置`:`把「${p}」标上地图`,()=>{S.places={...(S.places||{}),[plAlias(p)]:c}});S.mapView={c,z:15};render()}}
function setPlace(p,c){if(c)plConfirmSet(p,c,'选的位置');else plDo(`去掉了「${p}」的位置`,()=>{const o={...(S.places||{})};delete o[plAlias(p)];S.places=o})}
const SH_DIST_RE=/^(?:中国)?(?:上海市?)?(浦东新区|浦东|嘉定区?|奉贤区?|宝山区?|崇明区?|松江区?|金山区?|闵行区?|青浦区?|徐汇区?|黄浦(?!江)区?|静安区?|长宁区?|普陀区?|虹口区?|杨浦区?)/;
const shDist=s=>{const m=String(s||'').trim().match(SH_DIST_RE);return m?m[1].replace(/新区|区$/,''):''};
async function nomi(q,bounded=true){const u='https://nominatim.openstreetmap.org/search?format=json&limit=6&accept-language=zh-CN&countrycodes=cn&viewbox=120.85,31.88,122.12,30.68'+(bounded?'&bounded=1':'')+'&q='+encodeURIComponent(q);const x=await fetch(u);if(!x.ok)throw new Error('找位置的服务返回 '+x.status);return await x.json()}
/* 多级拆词降级：自动加上海前缀、提括号内地标、拆「·/、」、拆「区+镇+河名」 */
function nomiQueries(p){
  const s=String(p||'').trim(),out=[],seenQ=new Set();
  const add=(q,approx=false)=>{q=q.replace(/\s+/g,' ').trim();if(!q||q.length<2)return;const full=/上海/.test(q)?q:'上海 '+q;if(!seenQ.has(full)){seenQ.add(full);out.push({q:full,approx})}};
  const dist=shDist(s);
  const paren=s.match(/[（(]([^）)]+)[)）]/);
  if(paren){
    const inner=paren[1].replace(/(?:以[东西南北]|以外|沿江|附近|一带|周边|段)+$/g,'').trim();
    if(inner.length>=2)add((dist?dist+' ':'')+inner,false);
  }
  const clean=s.replace(/[（(][^）)]*[)）]/g,'').trim();
  add(clean,false);
  const hasSep=/[·、，,\/]/.test(clean);
  if(hasSep){
    clean.split(/[·、，,\/]+/).map(x=>x.trim()).filter(x=>x.length>=2).forEach(part=>{
      add((dist&&!part.includes(dist)?dist+' ':'')+part,false);
    });
  }
  if(dist&&!hasSep){
    const rest=clean.replace(SH_DIST_RE,'').trim();
    const m2=rest.match(/^([\u4e00-\u9fa5]{2,3}(?:镇|街道|工业区)?)([\u4e00-\u9fa5]{2,}(?:港|河|塘|浜|泾|江|湖|浦|水域|码头|公园|村|农场))$/);
    if(m2){
      add(dist+' '+m2[2],false);
      add(dist+' '+m2[1],true);
    }else if(rest.length>=2){
      add(dist+' '+rest,false);
      const town=rest.match(/^([\u4e00-\u9fa5]{2,3}(?:镇|街道))/);
      if(town)add(dist+' '+town[1],true);
    }
  }
  return out.slice(0,5);
}
async function nomiSmart(p,maxTries=4,delayMs=0){
  const qs=nomiQueries(p).slice(0,maxTries);
  for(let i=0;i<qs.length;i++){
    if(i>0&&delayMs)await new Promise(r=>setTimeout(r,delayMs));
    const list=await nomi(qs[i].q,true);
    if(list.length)return {list,used:qs[i].q,approx:qs[i].approx};
  }
  return {list:[],used:'',approx:false};
}
const nomiName=x=>(x.display_name||'').split(',').slice(0,2).join('，');
async function geoPlace(p){
  toast('正在智能查找「'+p+'」……');
  let res={list:[],used:'',approx:false};
  try{res=await nomiSmart(p,4,350)}catch{toast('找位置的服务连不上，可以点“在地图上点”用高德/百度粘坐标');return}
  if(!res.list.length){
    sheet('没自动找到「'+p+'」','<p style="margin:0">OpenStreetMap 里没有录这条小河道或细化地名。建议改用手动标点：可以直接跳去高德/百度地图查坐标粘回来（自动纠偏），或者先飞去附近的镇再点河道。</p>',
      '<button class="btn ghost" id="mgX">关闭</button><button class="btn acc" id="mgPick">去手动标点</button>');
    $('mgX').onclick=close;$('mgPick').onclick=()=>{close();startMapPick(p)};return;
  }
  sheet('「'+p+'」是哪一个？',
    `${res.approx?`<div class="note" style="margin-bottom:8px">原名未直接搜到，已按「${esc(res.used)}」找到附近镇/地标。标上后如想更精准，可点“改位置”拖动图钉微调。</div>`:`<div class="small" style="margin-bottom:6px">搜索词：${esc(res.used)}</div>`}
    <div class="pick">${res.list.map((x,i)=>`<button data-mgo="${i}"><b>${esc(nomiName(x))}</b><span>${esc(x.display_name||'')}</span></button>`).join('')}</div>
    <p class="small">都不对的话，点下面“改用手动标点”（支持高德/百度粘坐标自动纠偏）。</p>`,
    '<button class="btn ghost" id="mgX">关闭</button><button class="btn lineb" id="mgPick">改用手动标点</button>');
  $('mgX').onclick=close;$('mgPick').onclick=()=>{close();startMapPick(p)};
  $('shB').onclick=e=>{const b=e.target.closest('[data-mgo]');if(!b)return;const x=res.list[+b.dataset.mgo];close();plDo(`把「${p}」标上地图`,()=>{S.places={...(S.places||{}),[plAlias(p)]:[+(+x.lat).toFixed(6),+(+x.lon).toFixed(6)]}});S.mapView={c:[+x.lat,+x.lon],z:15};render()}}

function startMapPick(p){
  const cur=plCoord(p);
  S.mapPick=p;S.mapDraft=cur?[...cur]:null;S.mpFlyQ='';S.mpCoord='';
  if(cur)S.mapView={c:cur,z:15};
  render();
  document.getElementById('mapPickBox')?.scrollIntoView({block:'start',behavior:'smooth'});
}
async function mpFlySearch(){
  const q=($('mpFlyQ')&&$('mpFlyQ').value||'').trim();
  if(!q){toast('先输入附近地标或镇名，比如：四团镇');return}
  S.mpFlyQ=q;const btn=$('mpFlyGo');if(btn){btn.disabled=true;btn.textContent='搜索中…'}
  try{
    let list=await nomi(/上海/.test(q)?q:'上海 '+q,true);
    if(!list.length)list=await nomi(q,false);
    if(!list.length){toast('OSM 没搜到「'+q+'」，试试换个大一点的镇名，或用高德粘坐标');return}
    const c=[+(+list[0].lat).toFixed(6),+(+list[0].lon).toFixed(6)];
    if(LMAP){LMAP.setView(c,14);setDraftPin(LMAP,c)}
    toast('已飞到「'+nomiName(list[0])+'」，可拖动图钉到准确河段再点“标在这里”');
  }catch{toast('搜索连不上，在上海可能要开 VPN，或直接用高德粘坐标')}
  finally{if(btn){btn.disabled=false;btn.textContent='飞过去'}}
}

/* —— 一键自动找位置：一个个去找（OpenStreetMap 要求每秒最多一次），找完列出来，你勾了才标上 —— */
const GEOQ={run:false,stop:false};
async function geoAll(){if(GEOQ.run)return;const no=placeGroups(mapActiveItems()).filter(([p])=>!plCoord(p)).map(([p])=>p);if(!no.length)return;
  GEOQ.run=true;GEOQ.stop=false;const res=[];
  sheet('一键自动找位置',`<div id="gaProg" class="note">准备开始……</div><div id="gaList"></div>`,'<button class="btn ghost" id="gaStop">停下</button><button class="btn acc" id="gaOk" disabled>标上勾选的</button>');
  const draw=()=>{const L2=$('gaList');if(!L2)return;L2.innerHTML=res.map((r,i)=>`<div class="place" style="margin-top:8px"><h2 style="margin:0">${esc(r.p)}</h2>${r.err?`<div class="small">${esc(r.err)}</div>`:!r.list.length?'<div class="small">没找到，之后点“在地图上点”用高德/百度粘坐标即可</div>':`${r.approx?`<div class="small" style="color:var(--acc)">按「${esc(r.used)}」找到附近镇/周边（默认不勾，确认可用再勾）</div>`:`<div class="small">按「${esc(r.used)}」找到</div>`}<label class="ck"><input type="checkbox" data-gak="${i}" ${r.on?'checked':''}>用这个</label><select data-gas="${i}" style="width:100%">${r.list.map((x,k)=>`<option value="${k}"${k===r.pick?' selected':''}>${esc(nomiName(x))}（${esc((x.display_name||'').split(',').slice(2,4).join('，'))}）</option>`).join('')}</select>`}</div>`).join('');
    const n=res.filter(r=>r.on&&r.list.length).length;if($('gaOk')){$('gaOk').disabled=!n;$('gaOk').textContent=GEOQ.run?`先标上勾选的（${n}）`:`标上勾选的（${n}）`}};
  $('gaStop').onclick=()=>{if(GEOQ.run){GEOQ.stop=true;$('gaStop').textContent='正在停……'}else close()};
  /* 还在找的时候也能先把勾好的标上（会先停下） */
  $('gaOk').onclick=()=>{const pick=res.filter(r=>r.on&&r.list.length);if(!pick.length)return;GEOQ.stop=true;close();
    plDo(`一键标上了 ${pick.length} 个地点`,()=>{const o={...(S.places||{})};pick.forEach(r=>{const x=r.list[r.pick]||r.list[0];o[plAlias(r.p)]=[+(+x.lat).toFixed(6),+(+x.lon).toFixed(6)]});S.places=o})};
  $('shB').onchange=e=>{const t=e.target;if(t.dataset.gak){res[+t.dataset.gak].on=t.checked;draw()}if(t.dataset.gas){res[+t.dataset.gas].pick=+t.value}};
  for(const [k,p] of no.entries()){if(GEOQ.stop||!$('gaProg'))break;$('gaProg').textContent=`正在智能查找第 ${k+1} / ${no.length} 个：${p}（每秒一次，可以先看下面找到的）`;
    let r0={list:[],used:'',approx:false},err='';try{r0=await nomiSmart(p,3,1050)}catch(e){err='找位置的服务连不上（在上海可能要开 VPN）'}
    /* 仅精确搜索且命中唯一结果或名称包含地名时才默认勾选；镇级兜底一律不默认勾 */
    res.push({p,list:r0.list,used:r0.used,approx:r0.approx,pick:0,err,on:!r0.approx&&(r0.list.length===1||(r0.list.length&&nomiName(r0.list[0]).includes(p)))});draw();
    if(err&&res.filter(r=>r.err).length>=3){$('gaProg').textContent='连续连不上找位置的服务，先停下了。可以开 VPN 后再试。';break}
    await new Promise(r=>setTimeout(r,1100))}
  GEOQ.run=false;if($('gaProg')&&!/先停下/.test($('gaProg').textContent))$('gaProg').textContent=`找完了：${res.filter(r=>r.list.length).length} 个找到了候选，${res.filter(r=>!r.list.length).length} 个没找到。核对一下，勾上对的，再点“标上勾选的”。`;
  if($('gaStop'))$('gaStop').textContent='关闭';draw();
}

/* —— 批量导入坐标（支持粘贴 Excel/AI 输出或读取 CSV，自动识别经纬反序与 GCJ-02/BD-09 纠偏） —— */
function parseBatchCoords(raw,crs,overwrite){
  const allSeen=seen(),knownSet=new Set(placeGroups(allSeen).map(([p])=>p)),rawSet=new Set(Object.keys(plRaw(allSeen)));
  const ready=new Map(),skipped=[],unmatched=[],bad=[];
  String(raw||'').split(/\r?\n/).forEach((line,idx)=>{
    const s=line.trim();
    if(!s||s.startsWith('#'))return;
    const ms=[...s.matchAll(/-?\d{1,3}\.\d{2,}/g)];
    if(ms.length<2){
      if(/^(地点|地名|名称|位置|place|name)/i.test(s.replace(/^["'\uFEFF]+/,'')))return;
      bad.push({line:idx+1,text:s,reason:'没找到两个经纬度小数'});return;
    }
    let c=null,firstIdx=-1;
    for(let i=0;i<ms.length-1;i++){
      const tryC=parseCoordInput(ms[i][0]+','+ms[i+1][0],crs);
      if(tryC){c=tryC;firstIdx=ms[i].index;break}
    }
    if(!c){bad.push({line:idx+1,text:s,reason:'经纬度超出有效范围'});return}
    let name=s.slice(0,firstIdx).replace(/[\s,，、;；:：|\t→\-—(（]+$/,'').replace(/^(?:\d+[.、)）]\s*|[-*·•]\s*)/,'').trim();
    name=name.replace(/^["'「『《\uFEFF]+|["'」』》]+$/g,'').trim();
    if(!name){bad.push({line:idx+1,text:s,reason:'缺少地点名'});return}
    const target=plAlias(name);
    if(!knownSet.has(target)&&!rawSet.has(name)){
      unmatched.push({line:idx+1,name,c});return;
    }
    const hasOld=!!plCoord(target);
    if(hasOld&&!overwrite){skipped.push({name,target,c});return}
    const outSh=c[0]<30.5||c[0]>32.1||c[1]<120.7||c[1]>122.4;
    ready.set(target,{name,target,c,isUpd:hasOld,outSh});
  });
  return {ready:[...ready.values()],skipped,unmatched,bad};
}
function batchCoordSheet(){
  const no=placeGroups(mapActiveItems()).filter(([p])=>!plCoord(p)).map(([p])=>p);
  sheet('批量导入地点坐标',`
    <p class="small" style="margin:0">每行一条，支持直接从 Excel、高德表格或 AI 回复粘贴，格式如 <code>地点名, 经度, 纬度</code>（逗号、制表符、冒号、经纬反序都会自动识别）。</p>
    <div class="chips" style="margin:8px 0">
      ${no.length?`<button type="button" id="bcCopy">复制未定位名单（${no.length} 个）</button><button type="button" id="bcCsv">下载 CSV 模板</button>`:''}
      <button type="button" id="bcFileBtn">从 CSV / TXT 读取</button>
      <input type="file" id="bcFile" accept=".csv,.tsv,.txt,text/csv,text/plain" hidden>
    </div>
    <div class="mp-row" style="margin-bottom:6px">
      <select id="bcCrs" aria-label="坐标系">
        <option value="gcj"${(S.mpCrs||'gcj')==='gcj'?' selected':''}>高德/腾讯/苹果（自动纠偏）</option>
        <option value="bd"${S.mpCrs==='bd'?' selected':''}>百度地图（自动纠偏）</option>
        <option value="wgs"${S.mpCrs==='wgs'?' selected':''}>Google/OSM（不纠偏）</option>
      </select>
      <label class="chk mapck"><input type="checkbox" id="bcOver">覆盖已有坐标</label>
    </div>
    <textarea id="bcText" rows="7" style="width:100%;font-family:monospace;font-size:13px" placeholder="嘉定菊园练祁河, 121.2512, 31.3845&#10;奉贤四团三团港, 121.7418, 30.9225"></textarea>
    <div id="bcPrev" class="bcprev"></div>`,
    '<button class="btn ghost" id="bcNo">取消</button><button class="btn acc" id="bcYes" disabled>写入坐标</button>');
  let last=null;
  const run=()=>{
    const txt=$('bcText')?.value||'',crs=$('bcCrs')?.value||'gcj',over=!!$('bcOver')?.checked;
    S.mpCrs=crs;
    if(!txt.trim()){last=null;if($('bcPrev'))$('bcPrev').innerHTML='<div class="small">粘贴或读取坐标后会自动核对匹配情况，确认无误再点写入。</div>';if($('bcYes')){$('bcYes').disabled=true;$('bcYes').textContent='写入坐标'}return}
    last=parseBatchCoords(txt,crs,over);
    const parts=[`可写入 <b>${last.ready.length}</b> 个`];
    if(last.skipped.length)parts.push(`已有坐标跳过 ${last.skipped.length} 个`);
    if(last.unmatched.length)parts.push(`<span style="color:var(--acc)">库内未匹配 ${last.unmatched.length} 个</span>`);
    if(last.bad.length)parts.push(`<span style="color:var(--acc)">格式未识别 ${last.bad.length} 行</span>`);
    const rows=[];
    last.ready.slice(0,30).forEach(r=>rows.push(`<li><b>${esc(r.target)}</b> → ${r.c[0]}, ${r.c[1]}${r.isUpd?' <span class="small">（覆盖）</span>':''}${r.outSh?' <span class="small" style="color:var(--acc)">⚠ 不在上海范围，请核对</span>':''}</li>`));
    if(last.ready.length>30)rows.push(`<li class="small">……还有 ${last.ready.length-30} 个可写入地点</li>`);
    last.unmatched.slice(0,10).forEach(u=>rows.push(`<li class="small" style="color:var(--acc)">未匹配（不写入）：第 ${u.line} 行「${esc(u.name)}」— 请核对名字是否与库里一致</li>`));
    last.bad.slice(0,10).forEach(b=>rows.push(`<li class="small" style="color:var(--acc)">未识别：第 ${b.line} 行（${esc(b.reason)}）</li>`));
    if($('bcPrev'))$('bcPrev').innerHTML=`<div class="small" style="margin-bottom:6px">${parts.join(' · ')}</div>${rows.length?`<ul class="bclist">${rows.join('')}</ul>`:''}`;
    if($('bcYes')){$('bcYes').disabled=!last.ready.length;$('bcYes').textContent=last.ready.length?`写入坐标（${last.ready.length} 个）`:'写入坐标'}
  };
  run();
  $('bcText').oninput=run;$('bcCrs').onchange=run;$('bcOver').onchange=run;
  if($('bcCopy'))$('bcCopy').onclick=()=>clip(no.join('\n')).then(()=>toast(`已复制 ${no.length} 个未定位地点名`),()=>toast('复制失败，可以点旁边下载 CSV 模板'));
  if($('bcCsv'))$('bcCsv').onclick=()=>{
    const csv='\uFEFF地点,经度,纬度\n'+no.map(p=>`"${p.replace(/"/g,'""')}",,`).join('\n');
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));a.download='未定位地点模板.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1500);
    toast('已下载 CSV 模板，填好经纬度后可点“从 CSV/TXT 读取”或直接粘贴');
  };
  $('bcFileBtn').onclick=()=>$('bcFile').click();
  $('bcFile').onchange=e=>{const f=e.target.files&&e.target.files[0];if(!f)return;f.text().then(t=>{$('bcText').value=t;run();toast('已读取 '+f.name)},()=>toast('文件读取失败'))};
  $('bcNo').onclick=close;
  $('bcYes').onclick=()=>{
    if(!last||!last.ready.length)return;
    const list=last.ready;close();
    plDo(`批量导入了 ${list.length} 个地点坐标`,()=>{
      const o={...(S.places||{})};
      list.forEach(r=>{o[r.target]=r.c});
      S.places=o;
    });
  };
}

/* —— 清空所有地点合并别名与排除记录（保留全部坐标和资料原文，可撤销） —— */
function plClearMerges(){
  const P=S.places||{};
  const als=Object.entries(P).filter(([k,v])=>/^≈/.test(k)&&typeof v==='string');
  const nos=Object.keys(P).filter(k=>/^≠/.test(k));
  if(!als.length&&!nos.length){toast('目前没有合并记录');return}
  sheet('清空所有地点合并记录？',`
    <p style="margin:0">会清空全部 <b>${als.length}</b> 条合并别名${nos.length?`和 <b>${nos.length}</b> 条“不是同一个”记录`:''}，让所有地点恢复独立显示，方便标完坐标后再统一重新合并。</p>
    <p class="small" style="margin:6px 0 0"><b>不会删除任何已标好的地图坐标，也不会改资料里写的字。</b>清错了也能点顶部“撤销”退回。</p>
    ${als.length?`<ul class="bclist" style="margin-top:8px">${als.map(([k,v])=>`<li>${esc(k.slice(1))} → ${esc(v)}</li>`).join('')}</ul>`:''}`,
    '<button class="btn ghost" id="cmNo">取消</button><button class="btn acc" id="cmYes">确认清空</button>');
  $('cmNo').onclick=close;
  $('cmYes').onclick=()=>{
    close();
    plDo(`清空了 ${als.length} 条地点合并${nos.length?`与 ${nos.length} 条排除记录`:''}`,()=>{
      const o={...(S.places||{})};
      for(const k of Object.keys(o))if(/^[≈≠]/.test(k))delete o[k];
      S.places=o;
    });
  };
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
    const da=shDist(a),db=shDist(b);if(da&&db&&da!==db)continue;
    const na=plNorm(a),nb=plNorm(b),ca=plCoord(a),cb=plCoord(b);
    const shortL=Math.min(na.length,nb.length),longL=Math.max(na.length,nb.length);
    const subHit=shortL>=3&&shortL/longL>=0.5&&(na.includes(nb)||nb.includes(na));
    const sim=(na&&na===nb)||subHit||(ca&&cb&&plDist(ca,cb)<300);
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
  if(t.dataset.mpick){startMapPick(t.dataset.mpick);return}
  if(t.id==='mpFlyGo'){mpFlySearch();return}
  if(t.id==='mpApply'){
    const raw=($('mpCoord')&&$('mpCoord').value||'').trim(),crs=($('mpCrs')&&$('mpCrs').value)||'gcj';
    S.mpCoord=raw;S.mpCrs=crs;
    const c=parseCoordInput(raw,crs);
    if(!c){toast('没认出经纬度，请粘贴像 121.4512,31.1756 或 31.1756,121.4512 这样的数字');return}
    if(LMAP){LMAP.setView(c,15);setDraftPin(LMAP,c)}
    toast(`已落点预览（${crs==='wgs'?'WGS-84 原样':'已自动纠偏至 OSM 坐标'}），确认位置后点“标在这里”`);return;
  }
  if(t.id==='mpSave'){
    if(!S.mapPick||!S.mapDraft)return;
    const p=S.mapPick,c=[...S.mapDraft],old=plCoord(p);
    S.mapPick=null;S.mapDraft=null;S.mapView={c,z:15};
    plDo(old?`改了「${p}」的位置`:`把「${p}」标上地图`,()=>{S.places={...(S.places||{}),[plAlias(p)]:c}});return;
  }
  if(t.id==='mpX'){S.mapPick=null;S.mapDraft=null;render();return}
  if(t.dataset.mfly){const c=plCoord(t.dataset.mfly);if(c&&LMAP){LMAP.setView(c,16);document.getElementById('lmap')?.scrollIntoView({block:'center'})}return}
  if(t.dataset.mdel){const p=t.dataset.mdel;sheet(`去掉「${p}」在地图上的位置？`,'<p style="margin:0">只是地图上不再标出来，资料本身不受影响。去错了可以点“撤销”。</p>','<button class="btn ghost" id="plNo">取消</button><button class="btn acc" id="plYes">去掉位置</button>');$('plNo').onclick=close;$('plYes').onclick=()=>{close();setPlace(p,null)};return}
  if(t.dataset.mren){plRename(t.dataset.mren);return}
  if(t.dataset.munal){const a=t.dataset.munal,m=plAlias(a);sheet(`不再把「${a}」算成「${m}」？`,'<p style="margin:0">取消以后它会单独列出来。</p>','<button class="btn ghost" id="plNo">取消</button><button class="btn acc" id="plYes">取消别名</button>');$('plNo').onclick=close;$('plYes').onclick=()=>{close();plDo(`取消了别名「${a}」`,()=>{const o={...(S.places||{})};delete o['≈'+a];o['≠'+[a,m].sort().join('|')]=1;S.places=o})};return}
  if(t.dataset.msim!==undefined){const g=plSimilar()[+t.dataset.msim];if(!g)return;const r=document.querySelector(`input[name="sim${t.dataset.msim}"]:checked`);plMerge(g,r?r.value:g[0]);return}
  if(t.dataset.mnot!==undefined){const g=plSimilar()[+t.dataset.mnot];if(!g)return;plDo(`记下了${g.map(n=>'「'+n+'」').join('、')}不是同一个地方`,()=>{const o={...(S.places||{})};for(let i=0;i<g.length;i++)for(let j=i+1;j<g.length;j++)o['≠'+[g[i],g[j]].sort().join('|')]=1;S.places=o});return}
  if(t.dataset.mapl){const L=mapLayers(),k=t.dataset.mapl;L[k]=!L[k];if(!MAP_LAYERS.some(([x])=>L[x]))L[k]=true;render();return}
  if(t.id==='mapClr'){S.mapYr='';S.mapSp='';S.mapNoCheck=false;render();return}
  if(t.id==='geoAll'){geoAll();return}
  if(t.id==='bcOpen'){batchCoordSheet();return}
  if(t.id==='plClrMerge'){plClearMerges();return}
  if(t.id==='plUndo'){plUndo();return}});
document.addEventListener('keydown',e=>{
  if(e.key!=='Enter'||!e.target)return;
  if(e.target.id==='mpFlyQ'){e.preventDefault();mpFlySearch()}
  else if(e.target.id==='mpCoord'){e.preventDefault();$('mpApply')?.click()}
});
document.addEventListener('change',e=>{const t=e.target;if(!t)return;
  if(t.id==='mapYr'){S.mapYr=t.value;render()}
  else if(t.id==='mapSp'){S.mapSp=t.value;render()}
  else if(t.id==='mapNC'){S.mapNoCheck=t.checked;render()}
  else if(t.id==='mpCrs'){S.mpCrs=t.value}});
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

