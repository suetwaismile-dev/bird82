/* 文件整合：按文件夹折叠 */
const allFolders=()=>{const o=new Set();seen().filter(i=>inSec(i,'files')&&i.ex.folder).forEach(i=>{const p=i.ex.folder.split('/').filter(Boolean);for(let k=1;k<=p.length;k++)o.add(p.slice(0,k).join('/'))});return [...o].sort((a,b)=>a.localeCompare(b,'zh'))};
/* 从别处跳到一条资料：文件整合里把它所在的每一层文件夹都打开 */
function revealItem(it){if(!it)return;S.open[it.id]=true;if(isWaterSite(it)){S.waterOpen=true;S.waterDist='';return}if(it.sec!=='files')return;const fo=S.fdOpen||(S.fdOpen={}),p=(it.ex&&it.ex.folder||'').split('/').map(x=>x.trim()).filter(Boolean);
  if(!p.length){fo['']=true;return}let k='';p.forEach(x=>{k=k?k+'/'+x:x;fo[k]=true})}
function folderTree(list){
  const root={kids:{},items:[]},none=[];
  list.forEach(it=>{const p=(it.ex.folder||'').split('/').map(x=>x.trim()).filter(Boolean);if(!p.length){none.push(it);return}let n=root;p.forEach(x=>{n=n.kids[x]||(n.kids[x]={kids:{},items:[]})});n.items.push(it)});
  const cnt=n=>n.items.length+Object.values(n.kids).reduce((a,k)=>a+cnt(k),0);
  const searching=!!(S.q||'').trim(),fo=S.fdOpen||(S.fdOpen={});
  const node=(name,n,path)=>`<details class="fold" data-fk="${esc(path)}"${searching||fo[path]?' open':''}><summary><span class="fname">📁 ${esc(name)}</span><span class="small">${cnt(n)} 条</span>${member()?`<button class="exp" type="button" data-fadd="${esc(path)}" title="在这个文件夹里添加">+ 加到这里</button>`:''}</summary><div class="fkids">${Object.keys(n.kids).sort((a,b)=>a.localeCompare(b,'zh')).map(k=>node(k,n.kids[k],path+'/'+k)).join('')}${n.items.map(itemHTML).join('')}</div></details>`;
  return Object.keys(root.kids).sort((a,b)=>a.localeCompare(b,'zh')).map(k=>node(k,root.kids[k],k)).join('')+(none.length?`<details class="fold" data-fk=""${searching||fo['']?' open':''}><summary><span class="fname">📂 还没放进文件夹</span><span class="small">${none.length} 条</span></summary><div class="fkids">${none.map(itemHTML).join('')}</div></details>`:'');
}
/* 案件：固定名单 + 别名；资料可以手动选进案件，也会按名字自动找到 */
const caseNames=c=>[c.n,...(c.al||[])].map(x=>String(x||'').trim()).filter(Boolean);
function caseHit(c,it){if(((it.ex&&it.ex.cases)||[]).includes(c.id))return 'pick';const ns=caseNames(c);if(!ns.length)return '';const hay=[it.title,it.place,it.ex&&it.ex.site,...(it.tags||[])].join(' ');return ns.some(n=>hay.includes(n))?'auto':''}
const caseItems=c=>seen().map(it=>[it,caseHit(c,it)]).filter(([,h])=>h);
const itDate=it=>it.d1||(it.at||'').slice(0,10);
function casesPage(){
  const cs=S.cases||[],c=cs.find(x=>x.id===S.caseId);
  if(!c)return `<div class="ph"><h1>案件</h1><p class="desc">每个寺庙或事件一页，自动把相关的放生记录、人物、法条、待办等收在一起，按时间排成一条线。</p></div>
  ${member()&&S.casesOK===false?'<div class="empty">案件名单暂时存不了，请告诉管理员。</div>':''}
  ${member()&&S.casesOK!==false?`<div class="tools"><button class="btn acc" id="caseNew">+ 新建案件</button><span class="small">案件名单全组共用；每个案件可以加几个别名（比如“龙华古寺”），写成别名的资料也会算进来。</span></div>`:''}
  ${cs.length?`<div class="places">${cs.map(c=>{const n=caseItems(c).length;return `<button class="place" style="text-align:left;cursor:pointer" data-case="${c.id}"><h2 style="margin:0">${esc(c.n)}</h2><div class="small">${n} 条资料${(c.al||[]).length?' · 也叫：'+c.al.map(esc).join('、'):''}</div></button>`}).join('')}</div>`:'<div class="empty"><b>还没有案件。</b><br>点“新建案件”，比如“龙华寺”。</div>'}`;
  const hits=caseItems(c),byS={};hits.forEach(([it])=>(byS[it.sec]=byS[it.sec]||[]).push(it));
  const tl=hits.map(([it,h])=>[it,h]).sort((a,b)=>itDate(b[0]).localeCompare(itDate(a[0])));
  return `<div class="ph"><button class="btn ghost" id="caseBack" style="margin-bottom:8px">← 全部案件</button><h1>${esc(c.n)}</h1><p class="desc">${hits.length} 条相关资料${(c.al||[]).length?' · 也叫：'+c.al.map(esc).join('、'):''}</p></div>
  <div class="tools">${member()?`<button class="btn lineb" data-caseedit="${c.id}">改名字和别名</button>`:''}<button class="btn lineb" id="caseRep">用这些资料生成报告</button></div>
  <div class="chips" style="margin:6px 0 14px">${SECS.filter(s=>byS[s.id]).map(s=>`<button data-casesec="${s.id}" aria-pressed="${S.caseSec===s.id}">${s.n} ${byS[s.id].length}</button>`).join('')}${S.caseSec?'<button data-casesec="">全部</button>':''}</div>
  <h2 style="margin:0 0 8px">时间线</h2>
  <div class="caseline">${tl.filter(([it])=>!S.caseSec||it.sec===S.caseSec).map(([it,h])=>`<div class="cl"><span class="cld">${esc(itDate(it))}</span><div class="clb"><button class="clt" data-goto="${it.id}">${esc(it.title)}</button><span class="small">${esc(SEC[it.sec].n)}${h==='auto'?' · 写到了名字，自动算进来':''}</span></div></div>`).join('')||'<div class="empty">还没有相关资料。</div>'}</div>`}
function caseEdit(c){const isNew=!c;c=c||{id:Math.max(0,...(S.cases||[]).map(x=>x.id),...S.items.flatMap(i=>(i.ex&&i.ex.cases)||[]).filter(Number.isFinite))+1,n:'',al:[]};
  sheet(isNew?'新建案件':'改「'+c.n+'」',`<label>名字<input type="text" id="cN" value="${esc(c.n)}" placeholder="比如：龙华寺"></label><label>别名（用顿号或逗号分开，可不填）<input type="text" id="cA" value="${esc((c.al||[]).join('、'))}" placeholder="比如：龙华古寺、龙华禅寺"></label><div class="small">资料里写到名字或任何一个别名，就会自动算进这个案件；也可以在资料的“修改”里手动选。</div>`,`${isNew?'':'<button class="btn ghost" id="cDel">删除这个案件</button>'}<button class="btn acc" id="cOk">保存</button>`);
  $('cOk').onclick=()=>{const n=$('cN').value.trim();if(!n){toast('名字要填');return}const al=$('cA').value.split(/[、，,;；\n]+/).map(x=>x.trim()).filter(x=>x&&x!==n);
    for(const w of [n,...al]){const dup=(S.cases||[]).find(x=>x.id!==c.id&&caseNames(x).includes(w));if(dup){toast('「'+w+'」已经是案件「'+dup.n+'」的名字或别名了');return}}
    c.n=n;c.al=al;if(isNew)(S.cases||(S.cases=[])).push(c);S.caseId=c.id;close();render();save();toast('案件名单更新了')};
  if(!isNew)$('cDel').onclick=()=>{S.cases=S.cases.filter(x=>x.id!==c.id);S.caseId=0;close();render();save();toast('删掉了，资料本身都还在')}}
/* 法律缺口对照表：缺口 ↔ 法条，靠“关联”和名字自动对上 */
const nsp=x=>String(x||'').replace(/\s+/g,'');
function lawKeys(l){const n=nsp((l.ex&&l.ex.statute)||l.title),ks=new Set();
  const short=n.replace(/^中华人民共和国/,'').replace(/[（(][^）)]*[）)]?$/,'').replace(/[《》“”"]/g,'');if(short.length>=4)ks.add(short);
  (n.match(/[\u4e00-\u9fa5]{1,6}〔\d{4}〕\d+号/g)||[]).forEach(k=>ks.add(k));return [...ks]}
function gapRows(){const laws=seen().filter(i=>inSec(i,'law')),gaps=seen().filter(i=>inSec(i,'gaps')),used=new Set();
  const rows=gaps.map(g=>{const txt=nsp([g.title,g.sum,g.body,g.ex&&g.ex.related].join(' '));
    const hit=laws.map(l=>{const man=g.links.includes(l.id)||l.links.includes(g.id);const auto=!man&&lawKeys(l).some(k=>txt.includes(k));return man||auto?[l,man?'pick':'auto']:null}).filter(Boolean);
    hit.forEach(([l])=>used.add(l.id));
    const plans=seen().filter(p=>inSec(p,'plans')&&(g.links.includes(p.id)||p.links.includes(g.id)));
    const sug=hit.map(([l])=>l.ex&&l.ex.suggest?(((l.ex&&l.ex.statute)||l.title)+'：'+l.ex.suggest):'').filter(Boolean);
    return {g,hit,plans,sug,related:(g.ex&&g.ex.related)||''}});
  return {rows,free:laws.filter(l=>!used.has(l.id))}}
function gapTableData(){const {rows}=gapRows();return [['法律缺口','缺口说明','相关法条和条款','修改意见','可行方案'],...rows.map(r=>[r.g.title,r.g.sum||r.g.body.slice(0,200),
  [...r.hit.map(([l])=>((l.ex&&l.ex.statute)||l.title)+(l.ex&&l.ex.article?'（'+l.ex.article+'）':'')),...(r.hit.length?[]:r.related?[r.related]:[])].join('\n'),r.sug.join('\n'),r.plans.map(p=>p.title).join('\n')])]}
function gapTablePage(){const {rows,free}=gapRows();
  return `<div class="ph"><h1>法律缺口对照表</h1><p class="desc">每个缺口对上相关法条。缺口里写到法规名字或文号，会自动对上；也可以在缺口的“修改”里用“关联”手动连上法条或可行方案。</p></div>
  <div class="tools"><button class="btn acc" data-gapx="excel">导出 Excel</button><button class="btn lineb" data-gapx="word">导出 Word</button><button class="btn ghost" data-p="gaps">← 法律缺口</button></div>
  ${rows.length?`<div class="scroll gapt"><table><tr><th>法律缺口</th><th>相关法条和条款</th><th>修改意见</th><th>可行方案</th></tr>${rows.map(r=>`<tr><td data-l="法律缺口"><button class="clt" data-goto="${r.g.id}">${esc(r.g.title)}</button><div class="small">${esc(r.g.sum||'')}</div></td>
   <td data-l="相关法条和条款">${r.hit.map(([l,h])=>`<div><button class="clt" data-goto="${l.id}">${esc((l.ex&&l.ex.statute)||l.title)}</button>${l.ex&&l.ex.article?`<span class="small">（${esc(l.ex.article)}）</span>`:''}${h==='auto'?'<span class="small" title="缺口里写到了这部法规的名字或文号"> · 自动对上</span>':''}</div>`).join('')||(r.related?`<span class="small">${esc(r.related)}（组里还没贴这部法规）</span>`:'<span class="small">还没对上</span>')}</td>
   <td data-l="修改意见">${r.sug.map(x=>`<div class="small">${esc(x)}</div>`).join('')||'<span class="small">—</span>'}</td>
   <td data-l="可行方案">${r.plans.map(p=>`<div><button class="clt" data-goto="${p.id}">${esc(p.title)}</button></div>`).join('')||'<span class="small">—</span>'}</td></tr>`).join('')}</table></div>`:'<div class="empty">还没有法律缺口。</div>'}
  ${free.length?`<h2 style="margin-top:18px">还没对上缺口的法条（${free.length}）</h2><div class="small" style="margin-bottom:6px">这些法条组里贴了，但没有哪个缺口提到它们。</div><div class="chips">${free.map(l=>`<button data-goto="${l.id}">${esc((l.ex&&l.ex.statute)||l.title)}</button>`).join('')}</div>`:''}`}
/* 放生统计：物种和数量、谁放的、动物从哪来 */
const WHO=['寺庙法会','民间自发','官方增殖放流','救助放归','放生团/代放生','宠物弃养','商业/庆典放飞','休闲钓获放流'],FROM=['花鸟市场','养殖场','野外捕捉','水产/农贸市场','网购/电商'],UNITS=['只','尾','条','头','羽','斤','笼','袋'];
function parseSp(txt){const out=[];String(txt||'').replace(/(\d)[,，](?=\d{3}(?:\D|$))/g,'$1').split(/[、，,;；]|\s和\s/).map(x=>x.trim()).filter(Boolean).forEach(p=>{
  if(/^未放/.test(p))return;const note=(p.match(/[（(]([^）)]*)[）)]/)||[])[1]||'',q=p.replace(/[（(][^）)]*[）)]/g,'').trim();
  const m=q.match(/^(.*?)\s*约?\s*([\d.]+)\s*(万)?\s*余?\s*(只|尾|条|头|羽|斤|笼|袋|个)?\s*$/);
  if(m&&m[1].trim())out.push({n:m[1].trim().replace(/约$/,''),c:Math.round(+m[2]*(m[3]?10000:1)),u:m[4]||'',note});else if(q)out.push({n:q,c:null,u:'',note})});return out}
function spRows(it){const ex=it.ex||{};if(Array.isArray(ex.sp)&&ex.sp.length)return ex.sp;const r=parseSp(ex.species);const c=+ex.count;
  if(c&&r.length===1&&r[0].c==null)r[0].c=c;return r}
const spText=rows=>rows.filter(r=>r.n).map(r=>r.n+(r.c!=null&&r.c!==''?' '+r.c+(r.u?' '+r.u:''):'')+(r.note?'（'+r.note+'）':'')).join('、');
function spTotal(it){const r=spRows(it),k=r.filter(x=>Number.isFinite(x.c));if(k.length)return k.reduce((a,x)=>a+x.c,0);return +(it.ex&&it.ex.count)||null}
const unk=v=>!v||v==='不明';
function statsBlock(){const tl=seen().filter(i=>i.sec==='timeline'),by=S.stBy||'sp';const B={},N={};
  const add=(k,v)=>{B[k]=(B[k]||0)+(v||0);N[k]=(N[k]||0)+1};
  tl.forEach(it=>{if(by==='sp'){const r=spRows(it);if(!r.length)add('不明',null);else r.forEach(x=>add(x.n,x.c))}
    else if(by==='site')add((typeof plAlias==='function'?plAlias(plc(it)):plc(it))||'不明',spTotal(it));
    else if(by==='who')add(unk(it.ex&&it.ex.who)?'不明':it.ex.who,spTotal(it));
    else if(by==='from')add(unk(it.ex&&it.ex.from)?'不明':it.ex.from,spTotal(it));
    else add((it.d1||'').slice(0,4)||'不明',spTotal(it))});
  const cnt=by==='who'||by==='from';const rows=Object.keys(N).sort((a,b)=>(a==='不明')-(b==='不明')||(by==='year'?b.localeCompare(a):(cnt?N[b]-N[a]:B[b]-B[a])||N[b]-N[a]));
  const val=k=>cnt?N[k]:B[k],mx=Math.max(1,...rows.filter(k=>k!=='不明').map(val),...(rows.length===1?rows.map(val):[]));
  const kn=tl.filter(i=>spTotal(i)!=null).length,tot=tl.reduce((a,i)=>a+(spTotal(i)||0),0);
  const tabs=[['sp','物种'],['site','地点'],['who','谁放的'],['from','动物从哪来'],['year','年份']];
  return `<div class="rank stats"><div class="sec">放生统计</div><div class="chips">${tabs.map(([k,n])=>`<button data-stby="${k}" aria-pressed="${by===k}">${n}</button>`).join('')}</div>
  <div class="small">${tl.length} 次放生记录，其中 ${kn} 次有数量，已知一共约 ${tot.toLocaleString()} 只/尾。${cnt?'下面按记录次数排。':'条长按已知数量算，右边是数量和次数。'}</div>
  ${(S.stAll?rows:rows.slice(0,12)).map(k=>{const g=k==='不明';const v=val(k),on=S.stF&&S.stF.by===by&&S.stF.k===k;return `<button type="button" class="r${g?' unk':''}${on?' on':''}" data-stf="${esc(k)}" aria-pressed="${!!on}" title="点一下，下面只看这一项的放生记录"><span title="${esc(k)}">${esc(k)}</span><div class="bar" style="width:${g?100:Math.max(2,v/mx*100).toFixed(0)}%"></div><span>${cnt?N[k]+' 次':(B[k]?B[k].toLocaleString():'数量不明')+(N[k]>1||!B[k]?' · '+N[k]+' 次':'')}</span></button>`}).join('')}
  ${rows.length>12?`<button class="btn ghost" data-stall="1">${S.stAll?'收起':'看全部 '+rows.length+' 项'}</button>`:''}
  <div class="small">“不明”是还没查到或没填的，灰色单独列出来。点任何一条，下面只列出相关的放生记录。</div></div>`}
function spEditor(d){const rows=spRows({ex:d.ex||{}});if(!rows.length)rows.push({n:'',c:null,u:'只',note:''});
  const names=[...new Set([...seen().filter(i=>i.sec==='species').map(i=>i.title),...seen().filter(i=>i.sec==='timeline').flatMap(i=>spRows(i).map(x=>x.n))].filter(Boolean))];
  const opt=(v,arr,o)=>`<option value="">${o}</option>`+arr.map(x=>`<option${x===v?' selected':''}>${x}</option>`).join('')+(v&&!arr.includes(v)&&v!=='不明'?`<option selected value="__o">其他：${esc(v)}（可在下面改）</option>`:'<option value="__o">其他（自己写）</option>');
  const sel=(k,l,arr)=>{const v=(d.ex||{})[k]||'',other=v&&!arr.includes(v)&&v!=='不明';return `<label>${l}<select id="x-${k}" data-other="${k}">${opt(v,arr,'不明')}</select><input type="text" id="x-${k}-o" placeholder="自己写" value="${other?esc(v):''}" style="margin-top:6px;${other?'':'display:none'}"></label>`};
  return `<div><div style="font-size:13px;color:var(--mut);margin-bottom:4px">物种和数量（物种从“物种记录”里选，也可以写新的；数量不知道就空着）</div><div id="spRows">${rows.map(spRow).join('')}</div><button type="button" class="btn ghost" id="spAdd">+ 再加一种</button><datalist id="spdl">${names.map(x=>`<option value="${esc(x)}">`).join('')}</datalist></div>
  ${sel('who','谁放的',WHO)}${sel('from','动物从哪来',FROM)}`}
const spRow=r=>`<div class="sprow"><input type="text" list="spdl" placeholder="物种" value="${esc(r.n||'')}" data-sp="n"><input type="number" min="0" inputmode="numeric" placeholder="数量" value="${r.c!=null?r.c:''}" data-sp="c"><select data-sp="u">${UNITS.map(u=>`<option${(r.u||'只')===u?' selected':''}>${u}</option>`).join('')}</select><input type="hidden" data-sp="note" value="${esc(r.note||'')}"><button type="button" class="btn ghost" data-sprm="1" aria-label="删掉这一种">✕</button></div>`;
function readSp(){return [...document.querySelectorAll('#spRows .sprow')].map(el=>{const g=k=>el.querySelector(`[data-sp="${k}"]`).value.trim();const c=g('c').replace(/[,，\s]/g,'');const cn=Math.round(+c);return {n:g('n'),c:c===''||!Number.isFinite(cn)?null:cn,u:g('u'),note:g('note')}}).filter(r=>r.n)}
function waterDrawerHTML(){
  const all=seen().filter(isWaterSite).sort((a,b)=>a.id-b.id);
  if(!all.length)return '';
  const dists=[...new Set(all.flatMap(i=>(i.tags||[]).filter(t=>/区$|县$/.test(t))))].sort((a,b)=>a.localeCompare(b,'zh'));
  const cur=S.waterDist||'',list=cur?all.filter(i=>(i.tags||[]).includes(cur)):all;
  return `<details class="fold water-fold" id="waterFold"${S.waterOpen?' open':''}><summary><span class="fname">上海官方适宜放生水域（${all.length} 处）</span><span class="small">速查与各区农委 · 不计入放生统计</span></summary><div class="water-in">
    <div class="small" style="margin-bottom:8px">上海市农业农村委公布的适宜放生水域。每条保留独立编号、地点和各区农委联系方式关联；可在「地点视图」与实际放生点叠图对照。</div>
    ${dists.length?`<div class="chips" style="margin-bottom:10px">${['',...dists].map(d=>`<button type="button" data-wdist="${esc(d)}" aria-pressed="${cur===d}">${d?esc(d)+' '+all.filter(i=>(i.tags||[]).includes(d)).length:'全部 '+all.length+' 处'}</button>`).join('')}</div>`:''}
    <div class="list">${list.map(itemHTML).join('')}</div>
  </div></details>`;
}
function secPage(sec){
  const s=SEC[sec],list=filtered(sec);
  const tagN=t=>seen().filter(i=>inSec(i,sec)&&(i.tags||[]).includes(t)).length,coreN=tagN('核心'),d3N=tagN('侦探室物证');
  let extra='';
  if(sec==='timeline')extra=statsBlock()+waterDrawerHTML();
  if(sec==='law'||sec==='gaps')extra=`<div class="rank"><div class="sec">法律缺口对照表</div><div class="small" style="margin-bottom:6px">每个缺口对上相关法条、条款和修改意见，一张表看完，可以导出 Excel 或 Word。</div><button class="btn lineb" data-p="gaptable">打开对照表</button></div><div class="rank"><div class="sec">去外面找法条</div><div class="small" style="margin-bottom:6px">先在上面搜索框打关键词（比如“放生”“外来物种”），再点“一起搜”：组里已有的法条和几个法规网站一次列出来。找到后把原文贴进来，就能划线写意见。</div><div class="chips"><button data-lawall="1" style="font-weight:700;background:var(--acc);color:#fff;border-color:var(--acc)">🔍 一起搜</button>${Object.entries(LAWQ).map(([k,[n]])=>`<button data-lawq="${k}">${n} ↗</button>`).join('')}</div></div>`;
  if(sec==='contacts')extra=ctTabs();
  if(sec==='cols')extra=`<div class="chips" style="margin-bottom:10px">${['',...S.colList].map(c=>`<button data-col="${esc(c)}" aria-pressed="${S.col===c}">${c?esc(c):'全部专栏'}</button>`).join('')}</div>`;
  if(sec==='calendar')extra=(typeof calView==='function'?calNext()+calView():'');
  return `<div class="ph${sec==='calendar'?' calph':''}"><div class="ph-top"><h1>${s.n}</h1>${member()?`<div class="calpin"><button class="btn ghost" data-pin="${sec}">${pinned(sec)?'★ 已置顶到首页（点一下取消）':'☆ 置顶到首页'}</button></div>`:''}</div><p class="desc">${s.d}</p><div class="zz">${s.z}</div></div>
  ${sec==='calendar'?extra:''}
  <div class="tools"><input class="grow" type="search" id="pq" placeholder="在「${s.n}」里搜索" value="${esc(S.q)}" aria-label="本页搜索">
  <select id="sort" aria-label="排序"><option value="pnew">${sec==='calendar'?'按日期（从近到远）':'最新发布'}</option><option value="pold">最旧发布</option><option value="enew">最新修改</option><option value="eold">最旧修改</option><option value="dnew">按事件日期</option></select>
  <button type="button" class="mtog" data-mcore="1" aria-pressed="${!!S.mcore}">只看核心 <span class="small">${coreN}</span></button>
  <button type="button" class="mtog" data-m3d="1" aria-pressed="${!!S.m3d}">侦探室物证 <span class="small">${d3N}</span></button>
  ${typeof filterTriggerHTML==='function'?filterTriggerHTML(sec):''}
</div>
  ${filtersHTML(sec)}${sec==='calendar'?'':extra}
  ${sec==='timeline'&&S.stF?`<div class="stfbar" id="stHit"><span>只看${ST_N[S.stF.by]||''}「${esc(S.stF.k)}」的放生记录</span><button type="button" class="btn ghost" data-stfx="1">清除</button></div>`:''}
  <div class="selbar"><span>${list.length} 条</span>${member()?`<button class="btn lineb" type="button" data-msel="1" title="手机上长按卡片标题也能进入多选">${S.selMode?'多选中':'多选'}</button>`:''}<button class="btn lineb" id="expBtn">导出</button><button class="btn lineb" data-p="report">生成报告</button></div>
  <div class="list">${(sec==='files'&&list.length?folderTree(list):list.map(itemHTML).join(''))||'<div class="empty"><b>查无此鸟。</b><br>没有符合条件的内容，换个筛选条件再审一次？</div>'}</div>`;
}

/* 回收站里的：和回收站页一样，只有发布人和管理员看得到原来在哪个栏目 */
const delSecOK=it=>S.me===it.by||ADMIN.includes(S.me);
const logRow=a=>a.t==='del'?`<button class="lr" data-p="trash"><span class="k">删除</span><b>${esc(anm(a.by,a.it))}</b> 把${delSecOK(a.it)?`「${SEC[a.it.sec].n}」的`:''}《${esc(a.it.title)}》移到了回收站<span class="small" style="display:block">${esc(a.at)}</span></button>`:`<button class="lr" data-goto="${a.it.id}"><span class="k">${ACT[a.t]}</span><b>${esc(a.t==='add'&&a.it.anon?'匿名':anm(a.by,a.it))}</b> 在「${SEC[a.it.sec].n}」${a.t==='cmt'?'留言':a.t==='add'?'添加了':'修改了'}《${esc(a.it.title)}》${a.t==='cmt'?'：'+esc(a.w.replace(/^[^：]*：/,'')):a.t==='edit'?'（'+esc(a.w)+'）':''}<span class="small" style="display:block">${esc(a.at)}</span></button>`;
function mobHomeUpcoming(){
  if(typeof calOcc!=='function'||typeof addDays!=='function')return '';
  try{
    const t0=today(),t1=addDays(t0,14),evs=[];
    seen().filter(i=>i.sec==='calendar').forEach(i=>calOcc(i,t0,t1).forEach(o=>evs.push(o)));
    evs.sort((a,b)=>a.ds.localeCompare(b.ds));
    const show=evs.slice(0,4);
    const dayTag=ds=>{const d=Math.round((new Date(ds+'T12:00')-new Date(t0+'T12:00'))/864e5);return d<=0?'今天':d===1?'明天':d+' 天后'};
    const rows=show.map(o=>{
      const sub=[plc(o.it),o.rule&&o.rule.name].filter(Boolean).join(' · ');
      return `<button type="button" class="mrow" data-goto="${o.it.id}"><span class="mdate${o.ds===t0?' hot':''}">${dayTag(o.ds)}<small>${o.ds.slice(5)}</small></span><span class="mtxt"><b>${esc(o.it.title)}</b>${sub?`<small>${esc(sub)}</small>`:''}</span></button>`;
    }).join('');
    return `<section class="mcard"><div class="mhd"><h2>近期放生日历</h2><button type="button" class="mlink" data-p="calendar">全部日历 →</button></div>${rows||'<div class="small" style="padding:2px 0">未来两周暂无已排期的放生活动。</div>'}</section>`;
  }catch(e){return ''}
}
function homePage(){
  const ps=seen(),all=seenAll(),recent=all.flatMap(i=>actions(i).map(a=>({...a,it:i}))).sort((a,b)=>b.at.localeCompare(a.at)).slice(0,4);
  const lv=S.last[S.me]||'',neu=member()?all.flatMap(i=>actions(i).map(a=>({...a,it:i}))).filter(a=>a.at>lv&&a.by!==S.me).sort((a,b)=>b.at.localeCompare(a.at)):[];
  const atme=member()?all.flatMap(i=>[...i.cmts.map(c=>({...c,it:i})),...i.notes.flatMap(n=>[{...n,it:i,_n:n.id},...n.rep.map(r=>({...r,it:i,_n:n.id}))])]).filter(c=>c.t.includes('@'+nm(S.me))).sort((a,b)=>b.at.localeCompare(a.at)):[];
  const box=member()?`<div class="places" style="margin-top:16px"><div class="place"><h2>有人 @ 你（${atme.length}）</h2>${atme.length?`<ul>${atme.map(c=>`<li><button ${c._n?`data-jn="${c.it.id}:${c._n}"`:`data-goto="${c.it.id}"`}>${esc(anm(c.by,c.it))}：${esc(c.t.slice(0,40))}</button> <span class="small">${esc(c.at.slice(5,16))}</span></li>`).join('')}</ul>`:'<div class="small">暂时没有</div>'}</div>
  <div class="place"><h2>你上次来之后（${esc(lv.slice(5,10))} 以后）有 ${neu.length} 条新动态</h2>${neu.length?`<ul>${neu.slice(0,6).map(a=>`<li><button data-goto="${a.it.id}">${esc(a.t==='add'&&a.it.anon?'匿名':anm(a.by,a.it))}${a.t==='add'?'添加了':a.t==='edit'?'修改了':'留言在'}《${esc(a.it.title)}》</button></li>`).join('')}</ul>`:'<div class="small">没有新内容</div>'}</div></div>`:'';
  const pins=(S.pins[S.me]||[]).filter(x=>SEC[x]),stars=(S.stars[S.me]||[]).map(find).filter(x=>x&&!x.del&&(member()||x.vis==='public'));
  const secCnt={};ps.forEach(i=>{if(!(i.sec==='files'&&isWaterSite(i)))secCnt[i.sec]=(secCnt[i.sec]||0)+1;if(i.sec!=='cols'&&Array.isArray(i.cols)&&i.cols.length)secCnt.cols=(secCnt.cols||0)+1;if(Array.isArray(i.ex&&i.ex.also))i.ex.also.forEach(a=>{if(a!==i.sec&&ALSO_SECS.includes(a))secCnt[a]=(secCnt[a]||0)+1})});
  const mine=member()?`<div class="places" style="margin-top:16px"><div class="place"><h2>我置顶的栏目</h2>${pins.length?`<div class="chips">${pins.map(x=>`<button data-p="${x}">${esc(SEC[x].n)} <span class="small">${secCnt[x]||0}</span></button>`).join('')}</div>`:'<div class="small">在任何栏目页点“置顶到首页”，常用的就会出现在这里。</div>'}</div><div class="place"><h2>我收藏的（${stars.length}）</h2>${stars.length?`<ul>${stars.map(x=>`<li><button data-goto="${x.id}">${esc(x.title)}</button> <span class="small">${esc(SEC[x.sec].n)}</span></li>`).join('')}</ul>`:'<div class="small">在任何条目上点“☆ 收藏”，就会出现在这里。</div>'}</div></div>`:'';
  const filesN=ps.reduce((n,i)=>n+i.files.length,0),todos=ps.filter(i=>i.sec==='todo'&&!i.ex.done);
  const tdy=member()&&typeof tdyItems==='function'?tdyItems():[],tdyAsk=tdy.filter(i=>i.ex&&i.ex.ask);
  const mAlerts=[];
  atme.slice(0,3).forEach(c=>mAlerts.push(`<button type="button" class="mrow" ${c._n?`data-jn="${c.it.id}:${c._n}"`:`data-goto="${c.it.id}"`}><span class="mbdg hot">@你</span><span class="mtxt"><b>${esc(anm(c.by,c.it))}：${esc(c.t.slice(0,34))}</b><small>${esc(c.it.title)} · ${esc(c.at.slice(5,16))}</small></span></button>`));
  tdyAsk.slice(0,3).forEach(i=>mAlerts.push(`<button type="button" class="mrow" data-goto="${i.id}"><span class="mbdg hot">等答</span><span class="mtxt"><b>${esc(i.ex.ask.slice(0,34))}</b><small>待整理 · ${esc(i.title)}</small></span></button>`));
  todos.slice(0,3).forEach(i=>mAlerts.push(`<button type="button" class="mrow" data-goto="${i.id}"><span class="mbdg">待办</span><span class="mtxt"><b>${esc(i.title)}</b><small>${esc([i.ex.who,i.ex.due?'截止 '+i.ex.due:''].filter(Boolean).join(' · ')||'点开查看')}</small></span></button>`));
  const mFeed=(neu.length?neu.slice(0,4):recent).map(a=>`<button type="button" class="mrow" data-goto="${a.it.id}"><span class="mbdg">${ACT[a.t]||'动态'}</span><span class="mtxt"><b>${esc(a.t==='add'&&a.it.anon?'匿名':anm(a.by,a.it))}${a.t==='add'?'添加了':a.t==='edit'?'修改了':'留言在'}《${esc(a.it.title)}》</b><small>${esc(SEC[a.it.sec]?.n||'')} · ${esc(String(a.at||'').slice(5,16))}</small></span></button>`).join('');
  const mapPlN=new Set(ps.filter(i=>(i.sec==='timeline'||isWaterSite(i))&&plc(i)).map(i=>typeof plAlias==='function'?plAlias(plc(i)):plc(i))).size;
  const mQuick=[['timeline','放生记录',secCnt.timeline||0],['calendar','放生日历',secCnt.calendar||0],['map','地点视图',mapPlN],['anjian','案件',(S.cases||[]).length]];
  const mc=VIEWMODE==='mod'?modCounts():null;
  const mhome=`<div class="mhome">
    ${VIEWMODE==='mod'?`<section class="mcard"><div class="mhd"><h2>六大板块</h2><button type="button" class="mlink" data-view="sec">原 14 栏目 →</button></div><div class="mgrid2 modmgrid">${MODS.map(m=>`<button type="button" data-p="mod${m.id}"><b>${m.id}. ${esc(m.n)}</b><span>${mc[m.id]||0} 条</span></button>`).join('')}</div></section>`:''}
    ${member()&&(tdy.length||pins.length)?`<div class="mchips">${tdy.length?`<button type="button" class="mchip acc" data-p="tidy">待整理 <b>${tdy.length}</b></button>`:''}${pins.map(x=>`<button type="button" class="mchip" data-p="${x}">★ ${esc(SEC[x].n)} <span>${secCnt[x]||0}</span></button>`).join('')}</div>`:''}
    ${mAlerts.length?`<section class="mcard"><div class="mhd"><h2>需要你留意</h2><button type="button" class="mlink" data-p="todo">全部待办 →</button></div>${mAlerts.join('')}</section>`:''}
    ${mobHomeUpcoming()}
    <section class="mcard"><div class="mhd"><h2>常用入口</h2><button type="button" class="mlink" data-p="report">生成报告 →</button></div><div class="mgrid">${mQuick.map(([p,n,c])=>`<button type="button" class="mtile" data-p="${p}"${p==='map'?' data-maptl="1"':''}><b>${n}</b><span>${c}</span></button>`).join('')}</div>
      ${VIEWMODE==='mod'?'':`<details class="mfold"><summary>展开全部 ${SECS.length} 个栏目</summary><div class="mall">${BLOCKS.map((b,bi)=>`<div class="mblk">${b}</div><div class="mgrid2">${SECS.filter(s=>s.b===bi).map(s=>`<button type="button" data-p="${s.id}"><span>${s.n}</span><small>${secCnt[s.id]||0}</small></button>`).join('')}</div>`).join('')}</div></details>`}</section>
    ${member()&&stars.length?`<section class="mcard"><div class="mhd"><h2>我收藏的</h2><span class="small">${stars.length} 条</span></div>${stars.slice(0,4).map(x=>`<button type="button" class="mrow" data-goto="${x.id}"><span class="mbdg">★</span><span class="mtxt"><b>${esc(x.title)}</b><small>${esc(SEC[x.sec].n)}</small></span></button>`).join('')}${stars.length>4?`<details class="mfold"><summary>还有 ${stars.length-4} 条收藏</summary>${stars.slice(4).map(x=>`<button type="button" class="mrow" data-goto="${x.id}"><span class="mbdg">★</span><span class="mtxt"><b>${esc(x.title)}</b><small>${esc(SEC[x.sec].n)}</small></span></button>`).join('')}</details>`:''}</section>`:''}
    <section class="mcard"><div class="mhd"><h2>${neu.length?`你上次来之后（${neu.length} 条新动态）`:'最近动态'}</h2><button type="button" class="mlink" data-p="log">全部动态 →</button></div>${mFeed||'<div class="small">暂时没有动态</div>'}</section>
  </div>`;
  const pchome=`<div class="pchome">${mine}${box}
  ${VIEWMODE==='mod'?`<div class="modhome-hd"><h2>六大板块</h2><button class="btn ghost" type="button" data-view="sec">切回原 14 栏目</button></div><div class="home">${MODS.map(m=>`<button data-p="mod${m.id}"><b>${m.id}. ${esc(m.n)}</b><span>${esc(m.d)}</span></button>`).join('')}</div>`
  :`<div class="home">${BLOCKS.map((b,bi)=>`<h2>${b}</h2>`+SECS.filter(s=>s.b===bi).map(s=>`<button data-p="${s.id}"><b>${s.n}</b><span>${s.d}</span></button>`).join('')).join('')}</div>`}
  <h2 style="font-size:16px;margin:20px 0 8px">最近的动态</h2><div class="log">${recent.map(logRow).join('')}</div></div>`;
  return `<div class="ph home-ph"><img class="m-logo" src="img/icon-180.png" alt="" aria-hidden="true"><div><h1>欢迎回来，${esc(nm(S.me))}</h1><p class="desc">一共 ${ps.length} 条内容、${filesN} 个文件、${todos.length} 件待办没做完。</p><div class="zz">今天也辛苦了，小鸟们会记得你。</div></div></div>${mhome}${pchome}`;
}
function logPage(){
  /* 动态：添加、修改、留言、划线、回复，还有移到回收站（回收站里的只露标题）。
     一个人几分钟内连着做了一大批同样的事（比如导入、多选删除），合成一行，点开看清单，免得把别的动态挤下去 */
  const okMem=a=>(!S.mem.length||(S.mem.includes(a.by)&&!isAnonBy(a.by,a.it)))&&(!S.act.length||S.act.includes(a.t));
  const live=seenAll().flatMap(i=>actions(i).map(a=>({...a,it:i})));
  const gone=member()?S.items.filter(i=>i.del&&i.id>0).map(i=>({t:'del',by:i.del.by,at:i.del.at||'',w:'移到回收站',it:i})):[];
  const rows=[...live,...gone].filter(okMem).sort((a,b)=>b.at.localeCompare(a.at));
  const mins=s=>{if(!/^\d{4}-\d\d-\d\d \d\d:\d\d/.test(String(s)))return NaN;const d=new Date(String(s).replace(' ','T')+':00');return isNaN(d)?NaN:d.getTime()/60000};
  const kind=a=>a.t+'|'+a.by+'|'+(a.t==='edit'?a.w.slice(0,8):'');
  const out=[];for(let k=0;k<rows.length;){const a=rows[k];if(a.it.anon&&a.by===a.it.by){out.push(a);k++;continue}
    let e=k+1;while(e<rows.length&&kind(rows[e])===kind(a)&&!(rows[e].it.anon&&rows[e].by===rows[e].it.by)&&mins(rows[e-1].at)-mins(rows[e].at)<=3)e++;
    if(e-k>=4)out.push({batch:rows.slice(k,e)});else for(let x=k;x<e;x++)out.push(rows[x]);k=e}
  return `<div class="ph"><h1>动态</h1><p class="desc">全部栏目里谁添加、修改、留言、删除了什么，最新的在上面。</p><div class="zz">大家都在努力呢。</div></div>
  <div class="tools" style="display:grid;gap:8px"><div class="chips">${Object.keys(S.people).map(k=>`<button data-mem="${k}" aria-pressed="${S.mem.includes(k)}">${dot(k)}${esc(nm(k))}</button>`).join('')}</div><div class="chips">${Object.entries(ACT).map(([k,v])=>`<button data-act="${k}" aria-pressed="${S.act.includes(k)}">${v}</button>`).join('')}</div></div>
  <div class="log">${out.slice(0,300).map(r=>r.batch?logBatch(r.batch):logRow(r)).join('')||'<div class="empty"><b>风平浪静。</b><br>没有符合条件的动态</div>'}${out.length>300?'<p class="small">只显示最近 300 条动态。</p>':''}</div>`;
}
const logBatch=g=>{const a=g[0],by={};let hid=0;g.forEach(x=>{if(x.t==='del'&&!delSecOK(x.it)){hid++;return}const n=SEC[x.it.sec].n;by[n]=(by[n]||0)+1});const last=g[g.length-1].at,bys=Object.entries(by).map(([n,c])=>esc(n)+' '+c).concat(hid&&Object.keys(by).length?['其他栏目 '+hid]:[]).join('、');const verb=a.t==='add'?'添加了':a.t==='del'?'移到回收站':a.t==='cmt'?'留言':'修改了';
  return `<details class="lr lrb"><summary><span class="k">${ACT[a.t]}</span><b>${esc(anm(a.by,a.it))}</b> 一次${verb} ${g.length} 条${a.t==='edit'?'（'+esc(a.w.replace(/\n[\s\S]*/,'').slice(0,30))+'）':''}${bys?'：'+bys:''}<span class="small" style="display:block">${esc(last)}${last!==a.at?' — '+esc(last.slice(0,10)===a.at.slice(0,10)?a.at.slice(11):a.at):''} · 点开看是哪些</span></summary>
    <div class="lrl">${g.map(x=>`<button type="button" class="exp" ${x.t==='del'?'data-p="trash"':`data-goto="${x.it.id}"`}>${x.t==='del'&&!delSecOK(x.it)?'':esc(SEC[x.it.sec].n)}《${esc(x.it.title)}》</button>`).join('')}</div></details>`};
function boardLinks(){const vis=new Set(boardItems().map(i=>i.id)),out=[],k=new Set();seen().filter(a=>vis.has(a.id)).forEach(a=>a.links.forEach(b=>{if(!vis.has(b))return;const key=[a.id,b].sort((x,y)=>x-y).join('-');if(!k.has(key)){k.add(key);out.push([a.id,b])}}));return out}
function curBoard(){if(!Array.isArray(S.boards)||!S.boards.length){S.boards=[{id:-1,n:'线索板',by:S.me,on:[...(S.bon||[])],pos:{...(S.pos||{})},_new:true}]}let b=S.boards.find(x=>x.id===S.bcur);if(!b){b=S.boards[0];S.bcur=b.id}b.pos=b.pos||{};S.pos=b.pos;return b}
const canBoard=b=>b.by===S.me||ADMIN.includes(S.me);
function boardItems(){const on=new Set(curBoard().on);return seen().filter(i=>on.has(i.id))}
const BSAMPLE=[{x:90,y:70,s:'田野调查报告',t:'龙华寺门口：周六早上一车鸟笼',m:'龙华寺 · 12-06',r:-2},{x:470,y:40,s:'人物整理',t:'放生团的“带头师兄”',m:'朋友圈截图',r:1.5},{x:860,y:110,s:'放生记录',t:'虎皮鹦鹉 204 只',m:'龙华寺 · 11-16',r:-1},{x:230,y:420,s:'图片文字线索',t:'花鸟市场的批发单据',m:'曹安花鸟市场',r:2},{x:640,y:470,s:'法律条文与划线意见',t:'生物安全法第六十条',m:'擅自释放外来物种',r:-1.8},{x:1040,y:430,s:'联系人和组织',t:'区民宗办',m:'信访窗口',r:1}];
function boardSample(){const L=[[0,1],[1,2],[0,3],[3,4],[2,4],[4,5],[1,4]];return `<div class="bsample" aria-hidden="true"><svg class="strings" viewBox="0 0 ${BW} ${BH}" width="${BW}" height="${BH}">${L.map(([a,b])=>{const A=BSAMPLE[a],B=BSAMPLE[b],x1=A.x+PW/2,y1=A.y+10,x2=B.x+PW/2,y2=B.y+10,mx=(x1+x2)/2,my=(y1+y2)/2+Math.min(60,Math.hypot(x2-x1,y2-y1)/6);return `<path d="M${x1} ${y1} Q${mx} ${my} ${x2} ${y2}" class="str"/>`}).join('')}</svg>${BSAMPLE.map(c=>`<div class="pin" style="left:${c.x}px;top:${c.y}px;--r:${c.r}deg"><i class="tack"></i><span class="psec">${c.s}</span><b>${c.t}</b><span class="pm">${c.m}</span></div>`).join('')}<div class="stamp">示例</div></div>`}
const BW=1400,BH=900,PW=172;
function bpos(it,n,i){if(!S.pos[it.id]){const cols=Math.max(3,Math.min(5,Math.ceil(Math.sqrt(n*1.4)))),r=Math.floor(i/cols),c=i%cols;S.pos[it.id]={x:50+c*255+(r%2)*110,y:50+r*230+((c*37)%46)}}return S.pos[it.id]}
function boardSVG(){return boardLinks().map(([a,b])=>{const A=S.pos[a],B=S.pos[b];if(!A||!B)return'';const x1=A.x+PW/2,y1=A.y+10,x2=B.x+PW/2,y2=B.y+10,mx=(x1+x2)/2,my=(y1+y2)/2+Math.min(60,Math.hypot(x2-x1,y2-y1)/6);return `<path d="M${x1} ${y1} Q${mx} ${my} ${x2} ${y2}" class="str"/><path d="M${x1} ${y1} Q${mx} ${my} ${x2} ${y2}" class="hit" data-cut="${a}-${b}"/>`}).join('')}
function boardPage(){
  const its=boardItems(),L=boardLinks(),ed=member();
  its.forEach((it,i)=>bpos(it,its.length,i));
  const tilt=id=>((id*53)%7-3)*.6;
  const bd=curBoard();
  return `<div class="ph"><h1>线索板</h1><p class="desc">把要用的资料钉上板，用红线连起来。可以按案子开几块板，比如“龙华寺”“玉佛寺”各一块。板是全组共用的，大家看到的是同一张图。拉一根红线，就等于给两条资料加了“关联”，两边的“相关资料”会一起更新；剪断红线也一样。</p><div class="zz">侦探标配：一面墙、一团红线、一杯放凉的咖啡。</div></div>
  <div class="btabs" role="group" aria-label="选择线索板">${S.boards.map(b=>`<button class="btn ${b.id===bd.id?'acc':'lineb'}" data-bsel="${b.id}" aria-pressed="${b.id===bd.id}">${esc(b.n)} <span class="small">${b.on.length}</span></button>`).join('')}${ed?'<button class="btn ghost" id="bNew">+ 新板</button>'+(canBoard(bd)?'<button class="btn ghost" id="bRen">改名</button>'+(S.boards.length>1?'<button class="btn ghost" id="bDel">删掉这块板</button>':''):''):''}</div>
  <div class="tools">${ed?`<div class="seg" role="group" aria-label="线索板模式"><button class="btn ${S.bmode==='move'?'acc':'lineb'}" id="bMove" aria-pressed="${S.bmode==='move'}">拖动卡片</button><button class="btn ${S.bmode==='link'?'acc':'lineb'}" id="bLink" aria-pressed="${S.bmode==='link'}">拉红线</button></div><button class="btn lineb" id="bAdd">+ 钉资料上来</button>`:''}<span class="grow"></span><button class="btn ghost" id="bZo" aria-label="缩小">−</button><span class="small">${Math.round(S.bz*100)}%</span><button class="btn ghost" id="bZi" aria-label="放大">＋</button><button class="btn ghost" id="bFit">整面墙</button></div>
  <p class="small" id="bHint" style="margin:0 0 8px">${!ed?'外面的人只能看，不能拉线。':S.bmode==='link'?(S.bpick&&find(S.bpick)?'已选中《'+esc(find(S.bpick).title)+'》，再点另一张卡片就连上红线。':'先点一张卡片，再点另一张，就拉上一根红线。点红线可以剪断。'):'按住卡片拖到你想放的位置。点卡片上的“看详情”打开那条资料。'} ${its.length} 张卡片 · ${L.length} 根红线</p>
  <div class="board" id="board"><div class="bsz" style="width:${BW*S.bz}px;height:${BH*S.bz}px"><div class="bcv" id="bcv" style="transform:scale(${S.bz})"><svg class="strings" id="bsv" viewBox="0 0 ${BW} ${BH}" width="${BW}" height="${BH}">${boardSVG()}</svg>${its.map(it=>{const p=S.pos[it.id];return `<div class="pin${S.bpick===it.id?' pick':''}" data-pin="${it.id}" style="left:${p.x}px;top:${p.y}px;--r:${tilt(it.id)}deg"><i class="tack"></i><span class="psec">${esc(SEC[it.sec].n)}</span><b>${esc(it.title)}</b><span class="pm">${esc([plc(it),it.d1].filter(Boolean).join(' · '))}</span><button class="pgo" data-goto="${it.id}">看详情</button>${ed?`<button class="px" data-boff="${it.id}" aria-label="从板上拿下来" title="从板上拿下来">×</button>`:''}</div>`}).join('')}${its.length?'':boardSample()}</div>${its.length?'':`<div class="bcta"><div><b>这块板还空着</b><br><span class="small">上面是示例。把要用的资料钉上来，再拉红线连起来。</span>${ed?'<br><button class="btn acc" id="bAdd2" style="margin-top:8px">+ 钉资料上来</button>':''}</div></div>`}</div></div>
  <p class="demo">手机上用两根手指拖动、缩放整面墙；按住卡片拖动。板、卡片位置和红线全组共用，外面的人看不到线索板。</p>`;
}
function bLinkPair(a,b){const A=find(a),B=find(b);if(!A||!B){toast('这条资料已经不在了');return}if(A.links.includes(b)||B.links.includes(a)){toast('这两条早就连上了');return}A.links.push(b);A.hist.push({by:S.me,at:nowStr(),w:'在线索板上连到《'+B.title+'》'});A.ed=nowStr();toast('红线拉好了：《'+A.title+'》↔《'+B.title+'》')}
const daysLeft=d=>{const s=String(d&&d.at||'').trim();if(!s)return 30;const iso=s.includes('T')?s:(s.replace(' ','T')+(/^\d{4}-\d\d-\d\d \d\d:\d\d$/.test(s)?':00':''));const t=Date.parse(iso);return Number.isFinite(t)?Math.max(0,30-Math.floor((Date.now()-t)/864e5)):30};
function trashPage(){
  if(!member())return '<div class="empty">只有组员能看回收站</div>';
  const del=S.items.filter(i=>i.del).sort((a,b)=>b.del.at.localeCompare(a.del.at)),adm=ADMIN.includes(S.me);
  const canOp=i=>S.me===i.by||adm,ops=del.filter(canOp),secN=s=>(SEC[s]||{n:s}).n;
  const sel=new Set((S.trSel||[]).filter(id=>ops.some(i=>i.id===id)));S.trSel=[...sel];
  const allOn=ops.length>0&&sel.size===ops.length;
  return `<div class="ph"><h1>回收站</h1><p class="desc">删掉的内容先放这里，大家都看得到标题。发布人和管理员能打开内容，30 天内能恢复，过期自动清掉。${adm?'你是管理员，可以批量恢复，也可以逐条提前彻底删除。':'你可以批量恢复自己发的内容；只有管理员能提前彻底删除。'}</p><div class="zz">手滑了也不怕，都还在。</div></div>
  ${(()=>{const back=(S.undone||[]).map(find).filter(x=>x&&!x.del).slice(0,8);return back.length?`<div class="note" style="margin-top:12px"><b>刚恢复的</b>${back.map(x=>`<div style="display:flex;gap:8px;align-items:center;justify-content:space-between;margin-top:6px"><span>${esc(secN(x.sec))} · ${esc(x.title)}</span><button class="btn acc" type="button" data-goitem="${x.id}">去看看</button></div>`).join('')}</div>`:''})()}
  ${ops.length?`<div class="trbar"><button type="button" class="btn lineb" id="trAll">${allOn?'取消全选':`全选可恢复的（${ops.length}）`}</button><button type="button" class="btn acc" id="trUndel"${sel.size?'':' disabled'}>批量恢复${sel.size?`（${sel.size}）`:''}</button></div>`:''}
  <div class="list" style="margin-top:10px">${del.map(i=>{const ok=canOp(i);return `<div class="item"><div class="ihead trh"><div class="trmain">${ok?`<input type="checkbox" class="trck" data-trck="${i.id}"${sel.has(i.id)?' checked':''} aria-label="选中 ${esc(i.title)}">`:''}<div><b>${esc(i.title)}</b><div class="meta">${ok?`<span>${esc(secN(i.sec))}</span>`:''}<span>${esc(anm(i.del.by,i))} 删除于 ${esc(i.del.at)}</span><span>还剩 ${daysLeft(i.del)} 天</span></div></div></div><div class="badges">${ok?`<button class="btn ghost" data-tview="${i.id}">看内容</button><button class="btn ghost" data-undel="${i.id}">恢复</button>`:'<span class="small">只能看标题，发布人和管理员能打开和恢复</span>'}${adm?`<button class="btn acc" data-purge="${i.id}">彻底删除</button>`:''}</div></div></div>`}).join('')||'<div class="empty"><b>这里干净得可疑。</b><br>回收站是空的</div>'}</div>
  <p class="small">过了 30 天的内容会在每天备份后自动清掉；备份里还能找回。</p>`;
}
function report(){
  const its=seen().filter(i=>S.sel[i.id]),refs=[],out=[];
  const ref=i=>{refs.push(i.src?`${i.title}。${i.src}${i.snap?'（存档 '+i.snap.at.slice(0,10)+'）':''}`:`${i.title}。组内资料，${author(i)}，${i.at.slice(0,10)}，「${SEC[i.sec].n}」栏目`);return refs.length};
  let n=0;
  SECS.forEach(s=>{const g=its.filter(i=>i.sec===s.id);if(!g.length)return;n++;
    out.push({h:`${n}. ${s.n}`,items:g.map((i,k)=>({id:i.id,t:`${n}.${k+1} ${i.title}`,p:[i.sum,...(S.rtpl==='full'?[i.body,...s.ex.filter(([x])=>x!=='priv'&&i.ex[x]).map(([x,l])=>l+'：'+i.ex[x]),...i.cmts.map(c=>'组员意见（'+anm(c.by,i)+'）：'+c.t)]:[])].filter(Boolean),r:ref(i)}))})});
  return {its,out,refs};
}
function reportText(){const {out,refs}=report();return S.rtitle+'\n\n'+out.map(g=>g.h+'\n\n'+g.items.map(i=>i.t+'\n'+i.p.join('\n')+' ['+i.r+']').join('\n\n')).join('\n\n')+'\n\n参考资料\n'+refs.map((x,k)=>`[${k+1}] ${x}`).join('\n')}
function reportPage(){
  const {its,out,refs}=report();
  const picker=`<details class="fold" id="repPick" ${(S.repOpen??!its.length)?'open':''}><summary>选资料（已选 ${its.length} 条）</summary>${repPicker()}<div style="height:8px"></div></details>`;
  return `<div class="ph"><h1>生成报告</h1><p class="desc">在下面选几条资料，就能拼成一份报告：按栏目分章节，每条写摘要和出处，最后自动列参考资料。不用 AI，内容都是大家写的原话。</p><div class="zz">写报告最累的是整理出处，这一步交给它。</div></div>
  ${member()?`<div style="margin-top:10px;display:flex;gap:8px;align-items:center;flex-wrap:wrap"><button class="btn lineb" type="button" id="repAllExp">导出全库</button><span class="small">不用逐条勾选，可一次导出全库目录或含正文完整版。</span></div>`:''}
  <div style="margin-top:14px">${picker}</div>
  ${its.length?`<div class="tools"><input class="grow" type="text" id="rTitle" value="${esc(S.rtitle)}" aria-label="报告标题"><select id="rTpl" aria-label="模板"><option value="short"${S.rtpl==='short'?' selected':''}>简洁版：摘要和出处</option><option value="full"${S.rtpl==='full'?' selected':''}>详细版：加正文、字段和组员意见</option></select></div>
  <div class="selbar"><span>已选 ${its.length} 条，来自 ${out.length} 个栏目</span><button class="btn acc" id="rWord">${S.ratt&&repFiles(its).length?'下载 Word 和附件（zip）':'下载 Word'}</button><button class="btn ghost" id="rCopy">复制全文</button><button class="btn ghost" id="rClear">清空选择</button></div>
  ${(()=>{const fs=repFiles(its);return fs.length?`<label class="ck" style="margin:6px 0 10px"><input type="checkbox" id="rAtt" ${S.ratt?'checked':''}><span>连附件一起下载：选的资料里有 ${fs.length} 个附件（${size(fs.reduce((a,[,f])=>a+((f.vers[0]||{}).n||0),0))}），会和 Word 一起打包成一个 zip，按“编号 标题”分好文件夹</span></label>`:''})()}
  <div class="item report-paper" style="padding:clamp(16px,4vw,40px);background:#fff;color:#111"><h2 style="margin:0 0 16px;font-size:22px;text-align:center">${esc(S.rtitle)}</h2>
  ${out.map(g=>`<h3 style="font-size:17px;margin:18px 0 8px">${esc(g.h)}</h3>${g.items.map(i=>`<p style="margin:0 0 4px;font-weight:700">${esc(i.t)}</p>${i.p.map(x=>`<p style="margin:0 0 6px;white-space:pre-wrap">${esc(x)}</p>`).join('')}<p style="margin:0 0 12px;color:#555;font-size:14px">出处：[${i.r}]</p>`).join('')}`).join('')}
  <h3 style="font-size:17px;margin:22px 0 8px">参考资料</h3><ol style="margin:0;padding-left:22px;font-size:14px">${refs.map(x=>`<li style="margin-bottom:4px;overflow-wrap:anywhere">${esc(x)}</li>`).join('')}</ol></div>`
  :'<div class="empty">在上面“选资料”里勾几条，报告就会出现在这里。</div>'}`;
}
function setPage(){
  return `<div class="ph"><h1>设置</h1><p class="desc">你的名字、配色和组员。</p><div class="zz">换个顺眼的颜色，查案也有劲。</div></div>
  <div class="places">
  ${member()?`<div class="place"><h2>我的名字</h2><div>${esc(nm(S.me))}</div><div class="small">改了以后，你写过的所有内容会一起改。</div><div><button class="btn ghost" id="rename">改名字</button></div></div>`:''}
  <div class="place theme-pick"><h2>配色主题</h2><div class="small">每个人可以选自己喜欢的，只改你自己看到的样子。每套都有白天和夜间。</div><div class="tps">${Object.entries(THEMES).map(([k,t])=>`<button class="tp" data-theme="${k}" aria-pressed="${((S.th&&S.th[S.me])||'heibai')===k}"><span class="tsw"><i style="background:${t.l.sea}"></i><i style="background:${t.l.bg}"></i><i style="background:${t.l.acc}"></i><i style="background:${t.l.on}"></i><i style="background:${t.d.bg}"></i></span><b>${esc(t.n)}${k==='heibai'?' · 默认':''}</b><span>${esc(THEME_NOTE[k])}</span></button>`).join('')}${custBtn()}</div>${custPanel()}<div class="small" style="margin-top:6px">白天还是夜间</div><div class="chips">${[['auto','跟着手机'],['light','白天'],['dark','夜间']].map(([m,n])=>`<button data-mode="${m}" aria-pressed="${((S.mode&&S.mode[S.me])||'auto')===m}">${n}</button>`).join('')}</div></div>
  <div class="place"><h2>组员</h2><ul>${Object.keys(S.people).map(k=>`<li>${dot(k)}${esc(nm(k))}</li>`).join('')}</ul><div class="small">新组员用邮箱注册，再输入加入码。</div>${ME&&ADMIN.includes(ME.id)?'<div><button class="btn ghost" id="admBtn">加入码和管理员</button></div>':''}</div>
  ${SESSION?'<div class="place"><h2>账号</h2><div class="small">'+esc(SESSION.user.email||'')+'</div><div><button class="btn ghost" id="outBtn">退出登录</button></div></div>':''}
  </div>`;
}
function backupPage(){
  return `<div class="ph"><h1>导入导出与备份</h1><p class="desc">资料一次导进来，随时一键导出全库给 AI 或存档，所有内容每天自动备份。</p><div class="zz">资料有备份，心里才踏实。</div></div>
  <div class="places">
  ${member()?`<div class="place"><h2>导入资料</h2><div class="small">每个组员都能用：下载AI模版，填好以后把资料和附件一次放进来。请在电脑上操作，同一张表导两次不会重复。零散的一两条，用首页的“丢进来”更快。</div><div><button class="btn ghost" id="impBtn">导入资料</button></div></div>`:''}
  ${member()?`<div class="place"><h2>导出全库</h2><div class="small">可导出「轻量全库目录」给 AI 查重找缺口，或「含正文完整版」供深读与写稿；支持 Markdown（含一键复制）、Excel 全库总表、Word、PDF、CSV，可附带下载 AI 导入模板。各栏目页右上角也可单独导出该栏。</div><div><button class="btn ghost" type="button" id="allExpBtn">导出全库</button></div></div>`:''}
  ${ADMIN.includes(S.me)?`<div class="place"><h2>从备份恢复一条</h2><div class="small">误删、彻底删除了也能找回来：在备份仓库里打开那条资料的备份，复制粘贴进来，或者下载文件再选进来，都行。步骤在“备份恢复步骤”那份说明里。</div><div><button class="btn ghost" id="rstBtn">粘贴或选备份</button></div></div>`:''}
  <div class="place"><h2>备份</h2><div class="small">每次有人发帖、留言、划线或修改，都会马上同步一份到私密仓库；每天凌晨 3 点再完整导出一次。每条内容只有一个备份文件，更新时覆盖，仓库会记下每次改了什么。文件本来就在私密仓库里。</div></div>
  <div class="place"><h2>保持在线</h2><div>每天自动访问一次</div><div class="small">免费的 Supabase 项目一周没人用会暂停。自动访问能避免这种情况；万一暂停了，在 Supabase 后台点一下就能恢复，一年内都可以。</div></div>
  ${member()?'':'<div class="place"><h2>导出</h2><div class="small">每个栏目页右上角的“导出”能把这一栏下载成 Word、PDF、Markdown、Excel 或 CSV；附件在每条资料里下载。</div></div>'}
  </div>`;
}
function searchPage(){
  const q=S.gq.trim().toLowerCase(),hits=seenAll().filter(i=>text(i).includes(q));
  return `<div class="ph"><h1>搜索「${esc(S.gq)}」</h1><p class="desc">在所有栏目里找到 ${hits.length} 条。</p></div>
  ${[...SECS,SEC.inbox].map(s=>{const h=hits.filter(i=>i.sec===s.id);return h.length?`<h2 style="font-size:16px;margin:18px 0 8px">${s.n}</h2><div class="list">${(s.id==='inbox'&&typeof tdyCard==='function'?h.map(tdyCard):h.map(itemHTML)).join('')}</div>`:''}).join('')||'<div class="empty" style="margin-top:14px">没找到，换个词试试</div>'}`;
}

function render(){
  applyTheme();
  if(typeof mapDestroy==='function'&&S.page!=='map')mapDestroy();
  $('side').innerHTML=navHTML();
  $('acct').textContent=ME?ME.name:SESSION?'加入小组':'登录';
  $('gq').value=S.gq;
  $('main').innerHTML=S.page==='report'?reportPage():S.page==='trash'?trashPage():S.page==='tidy'?tidyPage():S.page==='settings'?setPage():S.page==='backup'?backupPage():S.page==='home'?homePage():S.page==='board'?boardPage():S.page==='anjian'?casesPage():S.page==='gaptable'?gapTablePage():S.page==='map'?mapPage():S.page==='log'?logPage():S.page==='search'?searchPage():S.page==='core'?corePage():/^mod[1-6]$/.test(S.page)?modPage(+S.page.slice(3)):secPage(S.page);
  if(member()&&S.page==='home'&&typeof dropBox==='function'){const ph=$('main').querySelector('.ph');(ph||$('main')).insertAdjacentHTML(ph?'afterend':'afterbegin',dropBox(true))}
  if(!member()&&S.page==='home')$('main').insertAdjacentHTML('afterbegin',`<div class="note" style="margin-bottom:12px;display:flex;gap:10px;align-items:center;flex-wrap:wrap"><span style="flex:1 1 220px">${SESSION?'你已经登录，再输入加入码就能看到组内资料。':'你还没登录，现在只能看公开的内容。'}</span><button class="btn acc" data-login="1">${SESSION?'输入加入码':'登录或注册'}</button></div>`);
  if($('sort'))$('sort').value=S.sort;
  $('hlBtn').style.display='none';
  $('fabg').hidden=!member();
  $('fab').textContent=SEC[S.page]?'+ 添加到'+SEC[S.page].n:'+ 添加';
  document.querySelectorAll('#tabbar button').forEach(b=>b.setAttribute('aria-current',String(b.dataset.tab===S.page||(b.dataset.tab==='menu'&&(!!SEC[S.page]||/^mod[1-6]$/.test(S.page)||S.page==='core'))||(b.dataset.tab==='search'&&S.page==='search'))));
  if(S.pop){const b=document.querySelector(`[data-star="${S.pop}"]`);if(b)b.classList.add('pop');S.pop=0}
  saveDirty();
}

let tt;function toast(x){const t=$('toast');$('toastT').textContent=x;t.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('on'),2600)}
function sheet(title,body,foot){$('shB').onclick=null;$('shB').onchange=null;$('shB').oninput=null;$('shT').textContent=title;$('shB').innerHTML=body;$('shF').innerHTML=foot;$('sheet').classList.add('on');$('scrim').classList.add('on');setTimeout(()=>$('shB').querySelector('textarea,input,button')?.focus(),60)}
function close(){$('sheet').classList.remove('on');$('scrim').classList.remove('on')}
/* 「选文件」的系统窗口开着的时候，别让后台同步/实时更新去整页重绘：
   重绘会把页面里的选文件框换成新的，选完回来时文件框已经不在页面上了，change 事件传不到 document（就是“选了文件没反应”）。
   filePicking() 给 reload()/rtApply() 判断用；bindFile() 把处理直接绑在框上，就算框被换掉也能收到，双保险。 */
let FILEPICK=0;
const filePicking=()=>!!FILEPICK&&Date.now()-FILEPICK<60000;
if(typeof document!=='undefined'){
  const fclr=e=>{if(e.target&&e.target.type==='file')FILEPICK=0};
  document.addEventListener('click',e=>{if(e.target&&e.target.type==='file')FILEPICK=Date.now();else FILEPICK=0},true);
  document.addEventListener('change',fclr,true);document.addEventListener('cancel',fclr,true);
  if(typeof addEventListener==='function')addEventListener('focus',()=>{FILEPICK=0});
}
function bindFile(inp,fn){
  if(!inp||inp._fbound)return;inp._fbound=1;
  inp.addEventListener('change',()=>{const fs=inp.files?[...inp.files]:[];try{inp.value=''}catch(e){};if(fs.length)fn(fs,inp)});
}
const size=b=>b>1073741824?(b/1073741824).toFixed(2)+' GB':b>1048576?(b/1048576).toFixed(1)+' MB':Math.max(1,Math.round(b/1024))+' KB';
const go=p=>{
  /* 6 大板块视图下点到了某个原栏目的快捷入口（如置顶栏目 / 放生日历），直接打开它所在的板块；板块 6 的工具子栏目自动落到对应子 Tab */
  let _sub='';
  if(VIEWMODE==='mod'&&SEC[p]&&typeof MOD_SEC2MOD!=='undefined'&&MOD_SEC2MOD[p]){const m=MOD_SEC2MOD[p];if(m===6&&['contacts','calendar','species'].includes(p))_sub=p;if('mod'+m!==S.page)toast('6 大板块视图：已打开「'+MODS[m-1].n+'」板块');p='mod'+m}
  if(SEC[p])S.fold[SEC[p].b]=false;if(p!==S.page){S.readId=0;S.fpop=false;S.place='';S.topic='';S.stF=null;S.fx={};S.ctab='';S.from='';S.to='';S.mem=[];S.act=[];S.waterDist='';if(/^mod[1-6]$/.test(p)){S.msub=_sub;S.mfOpen=false}else{S.msp='';S.mscene=[];S.mcore=false;S.m3d=false;S.msub='';S.mfOpen=false}if(p==='core')S.coreTab='core'}if(_sub)S.msub=_sub;S.page=p;S.q='';S.col='';render();$('side').classList.remove('on');if(!$('sheet').classList.contains('on'))$('scrim').classList.remove('on');scrollTo(0,0)};
const find=id=>S.items.find(i=>i.id===+id);

function form(sec,it){
  if(sec==='inbox'){if(it)gotoItem(it);else go('tidy');return}
  const s=SEC[sec],d=it||I(sec,{by:S.me});if(!it)uid--;S._dupOk=false;
  const f=(id,l,v,t='text')=>`<label>${l}<input type="${t}" id="${id}" value="${esc(v)}"></label>`;
  sheet(it?'修改':'添加到「'+s.n+'」',`
  <div><div class="sec">附件（任何类型，可以放好几个）</div><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><label class="btn ghost" style="display:grid;place-items:center;min-height:56px;font-size:16px;color:var(--ink)">拍照<input type="file" id="fCam" accept="image/*" capture="environment" hidden></label><label class="btn ghost" style="display:grid;place-items:center;min-height:56px;font-size:16px;color:var(--ink)">选文件<input type="file" id="fF" multiple hidden></label></div>
  <div id="fList" style="display:grid;gap:6px;margin-top:8px"></div>
  <div class="small" style="margin-top:6px">每个附件可以写一句说明，比如“第一次访谈录音”。</div></div>
  ${f('fT','标题',d.title)}
  <label>一句话摘要（收起时显示）<input type="text" id="fS" value="${esc(d.sum)}" placeholder="写最重要的一点；不写的话，收起时会从正文自动挑一两句"></label>
  <div style="margin-top:-6px"><button type="button" class="exp" id="fAuto">从正文提一句</button></div>
  <label>${s.bodyLabel||'详细内容'}<textarea id="fB" rows="6">${esc(d.body)}</textarea></label>
  ${sec!=='law'&&seen().some(x=>inSec(x,'law'))?`<details id="ciBox"><summary class="small" style="cursor:pointer">插入法条引用</summary><input type="search" id="ciQ" placeholder="打几个字找法条" aria-label="找法条" style="width:100%;margin-top:6px"><div class="pick" id="ciRes" style="margin-top:6px"></div><div class="small">点一条，会在光标处插入「《法规》条款：原文」，并自动加进关联。</div></details>`:''}
  ${it&&it.notes.length?'<p class="small" style="margin:0">改了正文的话，对不上原文的划线会先隐藏，划线备注本身还留着。</p>':''}
  ${sec==='timeline'?spEditor(d):''}${s.ex.filter(([k])=>k!=='done'&&!(sec==='timeline'&&['species','count','who','from'].includes(k))).map(([k,l])=>k==='folder'?`<label>${l}（用 / 分层，比如：龙华寺资料/分项整理/事件梳理描述；可以写新的）<input type="text" id="x-folder" list="fdl" value="${esc(d.ex.folder||S._preFolder||'')}"><datalist id="fdl">${allFolders().map(x=>`<option value="${esc(x)}">`).join('')}</datalist></label>`:k==='col'?`<label>${l}<select id="x-${k}">${s.cols.map(c=>`<option${d.ex[k]===c?' selected':''}>${c}</option>`).join('')}</select></label>`:['suggest','views'].includes(k)?`<label>${l}<textarea id="x-${k}" rows="3">${esc(d.ex[k]||'')}</textarea></label>`:sec==='contacts'&&k==='kind'?(()=>{const cur=String(d.ex.kind||'').split(/[、，,;；\/|]+/).map(x=>x.trim()).filter(Boolean),opts=[...new Set(['个人','政府部门','组织','媒体','寺庙','公益组织','学校','企业','科研机构','动物医院',...seen().filter(i=>i.sec==='contacts').flatMap(i=>String(i.ex.kind||'').split(/[、，,;；\/|]+/)).map(x=>x.trim()).filter(Boolean),...cur])];
      return `<div class="ckbox"><div class="lab">${l}（可以选几个；选了“个人”会放进“联系人”，其他放进“组织和部门”，两样都选就两边都有）</div><div class="chips" style="margin:4px 0 6px">${opts.map(x=>`<button type="button" data-ckk="${esc(x)}" aria-pressed="${cur.includes(x)}">${esc(x)}</button>`).join('')}</div><label class="small">没有的类型可以直接写，用“、”隔开<input type="text" id="x-kind" value="${esc(cur.join('、'))}"></label></div>`})():k==='kind'?`<label>${l}（个人就写“个人”，会放进“联系人”；其他放进“组织和部门”）<input type="text" id="x-kind" list="ckl" value="${esc(d.ex.kind||'')}"><datalist id="ckl">${['个人','政府部门','组织','媒体','寺庙','公益组织','学校','企业','科研机构','动物医院',...new Set(seen().filter(i=>i.sec==='contacts').map(i=>i.ex.kind).filter(Boolean))].filter((x,i,a)=>a.indexOf(x)===i).map(x=>`<option value="${esc(x)}">`).join('')}</datalist></label>`:f('x-'+k,l+(k==='priv'?'（外面的人看不到）':''),d.ex[k]||'',k==='due'?'date':'text')).join('')}
  ${(S.cases||[]).length?`<div><div style="font-size:13px;color:var(--mut);margin-bottom:4px">属于哪些案件（可不填；写到案件名字的资料会自动算进去）</div><div class="chips" id="czChips"></div></div>`:''}
  <div><div style="font-size:13px;color:var(--mut);margin-bottom:4px">关联（可不填）：连到相关的人物、地点、线索、法条等</div><div class="chips" id="lkChips"></div><input type="text" id="lkQ" placeholder="打几个字找资料" aria-label="找要关联的资料" style="width:100%;margin-top:6px"><div class="pick" id="lkRes" style="margin-top:6px"></div></div>
  <label>原文语言<select id="fLang">${[['zh','中文'],['en','英文'],['ja','日文'],['other','其他外文']].map(([k,l])=>`<option value="${k}"${d.lang===k?' selected':''}>${l}</option>`).join('')}</select></label>
  ${s.b===0?`<label>主题<select id="fTop"><option value="">（不选）</option>${TOPICS.map(t=>`<option${d.topic===t?' selected':''}>${t}</option>`).join('')}</select></label>`:''}
  ${sec==='cols'?`<div><div style="font-size:13px;color:var(--mut);margin-bottom:4px">放进哪些专栏（可以多选）</div><div class="chips" id="colChips"></div><div style="display:flex;gap:6px;margin-top:6px"><input type="text" id="colNew" placeholder="开一个新专栏，比如：城市生态" style="flex:1"><button type="button" class="btn ghost" id="colAdd">添加</button></div></div>`:''}
  <details class="fold" id="xrefBox"${(sec!=='cols'&&(d.cols||[]).length)||((d.ex&&d.ex.also)||[]).length?' open':''}><summary class="small" style="padding:6px 0;min-height:36px">跨栏目 / 专栏引用显示（不复制，改一处同步）</summary><div style="display:grid;gap:10px;padding:4px 0 8px">
    ${sec!=='cols'?`<div><div style="font-size:13px;color:var(--mut);margin-bottom:4px">同时显示在哪些专栏（原条留在「${esc(s.n)}」不动）</div><div class="chips" id="colChips"></div><div style="display:flex;gap:6px;margin-top:6px"><input type="text" id="colNew" placeholder="开一个新专栏" style="flex:1"><button type="button" class="btn ghost" id="colAdd">添加</button></div></div>`:''}
    <div><div style="font-size:13px;color:var(--mut);margin-bottom:4px">同时显示在其他栏目（仅非统计栏目，改可见范围/内容同步生效）</div><div class="chips" id="alsoChips"></div></div>
  </div></details>
  ${f('fSrc','原始网页或文件链接',d.src,'url')}
  <label class="chk"><input type="checkbox" id="fSnap"${d.snap?'':' checked'}>${d.snap?'重新存一份网页存档（来源改了才需要）':'保存网页存档（原网页被删了也能看）'}</label>
  ${f('fP','地点',d.place)}
  <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,160px),1fr));gap:10px">${f('fD1','开始日期',d.d1,'date')}${f('fD2','结束日期（可不填）',d.d2,'date')}</div>
  ${f('fG','标签（逗号或空格分开）',d.tags.join('，'))}
  <label>谁能看${canMng(it)?'':'<span class="small">（只有发布人和管理员能改）</span>'}<select id="fV"${canMng(it)?'':' disabled'}><option value="group"${d.vis==='group'?' selected':''}>只给组内</option><option value="public"${d.vis==='public'?' selected':''}>公开</option></select></label>
  <label class="chk"><input type="checkbox" id="fA"${d.anon?' checked':''}${canMng(it)?'':' disabled'}>匿名发布（不显示你的名字）${canMng(it)?'':'<span class="small">（只有发布人和管理员能改）</span>'}</label>
  <p class="small" style="margin:0">${it?'保存后会记下修改日期，原始添加日期不变。':'会自动标上你的名字和今天的日期。'}</p>`,
  `<button class="btn ghost" id="fCancel">取消</button><button class="btn acc" id="fOk">${it?'保存修改':'添加'}</button>`);
  $('fCancel').onclick=close;
  let lk=[...d.links];
  const drawLk=()=>{$('lkChips').innerHTML=lk.map(id=>{const x=find(id);return x?`<button type="button" data-lkx="${id}" aria-label="去掉关联">${esc(x.title)} ×</button>`:''}).join('');};
  drawLk();
  const ciDraw=()=>{if(!$('ciRes'))return;const q=$('ciQ').value.trim().toLowerCase();$('ciRes').innerHTML=seen().filter(x=>inSec(x,'law')&&(!q||[x.title,x.ex.statute,x.ex.article,x.body].join(' ').toLowerCase().includes(q))).slice(0,8).map(x=>`<button type="button" data-cins="${x.id}"><b>${esc(x.title)}</b><span>${esc([x.ex.statute,x.ex.article].filter(Boolean).join(' '))}</span></button>`).join('')||'<div class="small">没找到</div>'};
  if($('ciQ')){$('ciQ').oninput=ciDraw;$('ciBox').ontoggle=ciDraw}
  $('fAuto').onclick=()=>{const v=autoSum($('fB').value,60);if(!v){toast('正文还空着');return}$('fS').value=v;toast('提好了，可以再改改')};
  $('lkQ').oninput=()=>{const q=$('lkQ').value.trim().toLowerCase();$('lkRes').innerHTML=q?seen().filter(x=>x.id!==d.id&&!lk.includes(x.id)&&x.title.toLowerCase().includes(q)).slice(0,5).map(x=>`<button type="button" data-lka="${x.id}"><b>${esc(x.title)}</b><span>${esc(SEC[x.sec].n)}</span></button>`).join('')||'<div class="small">没找到</div>':''};
  $('shB').onchange=e=>{const t=e.target;if(t.dataset.other){const o=$('x-'+t.dataset.other+'-o');if(o){o.style.display=t.value==='__o'?'':'none';if(t.value==='__o')o.focus()}}};
  $('shB').onclick=e=>{if(e.target.id==='spAdd'){$('spRows').insertAdjacentHTML('beforeend',spRow({n:'',c:null,u:'只',note:''}));$('spRows').lastElementChild.querySelector('input').focus();return}const sr=e.target.closest('[data-sprm]');if(sr){sr.closest('.sprow').remove();return}const rm=e.target.closest('[data-rm]'),cb=e.target.closest('[data-cs]'),al=e.target.closest('[data-also]');if(rm){pf.splice(+rm.dataset.rm,1);drawPf();return}if(cb){const c=cb.dataset.cs,k=cs.indexOf(c);k<0?cs.push(c):cs.splice(k,1);drawCs();return}if(al){const a=al.dataset.also,k=also.indexOf(a);k<0?also.push(a):also.splice(k,1);drawAlso();return}const cz=e.target.closest('[data-cz]');if(cz){const c=+cz.dataset.cz,k=czs.indexOf(c);k<0?czs.push(c):czs.splice(k,1);drawCz();return}const ci=e.target.closest('[data-cins]');if(ci){const L=find(+ci.dataset.cins),ta=$('fB'),c=citeOf(L),p0=ta.selectionStart??ta.value.length,p1=ta.selectionEnd??p0,pre=ta.value.slice(0,p0),add=(pre&&!pre.endsWith('\n')?'\n':'')+c+'\n';ta.value=pre+add+ta.value.slice(p1);try{ta.selectionStart=ta.selectionEnd=p0+add.length}catch{}if(!lk.includes(L.id)&&L.id!==d.id){lk.push(L.id);drawLk()}toast('插入了，也连上关联了');return}const a=e.target.closest('[data-lka]'),x=e.target.closest('[data-lkx]');if(a){lk.push(+a.dataset.lka);$('lkQ').value='';$('lkRes').innerHTML='';drawLk()}if(x){lk=lk.filter(i=>i!==+x.dataset.lkx);drawLk()}};
  let pf=(d.files||[]).map(f=>({...f,vers:f.vers.map(v=>({...v}))})),cs=[...(d.cols||[])],czs=[...((d.ex&&d.ex.cases)||[])],also=[...((d.ex&&d.ex.also)||[])].filter(k=>k!==sec&&ALSO_SECS.includes(k));
  const drawPf=()=>{$('fList').innerHTML=pf.map((f,i)=>`<div class="frow"><span style="font-size:14px">${esc(f.name)} · ${KIND(f.name)} · ${esc(f.vers[0].s)}${f.isNew?' · 新加':''}</span><button type="button" class="exp" data-rm="${i}">移除</button><input type="text" data-cap="${i}" value="${esc(f.cap||'')}" placeholder="说明（可不填）" aria-label="附件说明"></div>`).join('')||'<div class="small">还没有附件</div>'};
  drawPf();
  const picked=e=>{[...e.target.files].forEach(x=>pf.push({file:x,name:x.name,cap:'',isNew:true,img:/^image\//.test(x.type)||/\.(jpe?g|png|heic|webp)$/i.test(x.name),vers:[{s:size(x.size),at:'',by:S.me}]}));if(pf.length&&!$('fT').value)$('fT').value=pf[0].name.replace(/\.[^.]+$/,'');e.target.value='';drawPf()};
  $('fF').onchange=picked;$('fCam').onchange=picked;
  const drawCs=()=>{if($('colChips'))$('colChips').innerHTML=S.colList.map(c=>`<button type="button" data-cs="${esc(c)}" aria-pressed="${cs.includes(c)}">${esc(c)}</button>`).join('')};
  drawCs();
  const drawAlso=()=>{if($('alsoChips'))$('alsoChips').innerHTML=ALSO_SECS.filter(k=>k!==sec&&SEC[k]).map(k=>`<button type="button" data-also="${k}" aria-pressed="${also.includes(k)}">${esc(SEC[k].n)}</button>`).join('')};
  drawAlso();
  const drawCz=()=>{if($('czChips'))$('czChips').innerHTML=(S.cases||[]).map(c=>`<button type="button" data-cz="${c.id}" aria-pressed="${czs.includes(c.id)}">${esc(c.n)}</button>`).join('')};drawCz();
  if($('colAdd'))$('colAdd').onclick=()=>{const v=$('colNew').value.trim();if(!v)return;if(!S.colList.includes(v))S.colList.push(v);if(!cs.includes(v))cs.push(v);$('colNew').value='';drawCs();toast('新专栏「'+v+'」开好了')};
  $('shB').oninput=e=>{if(e.target.dataset.cap!==undefined)pf[+e.target.dataset.cap].cap=e.target.value};
  $('fOk').onclick=async()=>{
    if(!ME){toast('先登录并加入小组');return}
    const wantSnap=!!$('fSnap')?.checked&&!!firstUrl($('fSrc').value);
    const ups=[],files=pf.map(f=>{const g={...f};if(g.isNew){g.vers=[{...g.vers[0],at:nowStr()}];g.clean=false;g.blur=false;ups.push([g,f.file])}delete g.isNew;delete g.img;delete g.file;return g});
    const v={files,cols:cs,links:lk,lang:$('fLang').value,snap:d.snap||null,title:$('fT').value.trim(),sum:$('fS').value.trim(),body:$('fB').value,src:$('fSrc').value.trim(),place:$('fP').value.trim(),d1:$('fD1').value,d2:$('fD2').value,topic:$('fTop')?$('fTop').value:d.topic,tags:$('fG').value.split(/[,，\s]+/).filter(Boolean),vis:canMng(it)?$('fV').value:d.vis,anon:canMng(it)?$('fA').checked:!!d.anon,ex:{...d.ex}};
    s.ex.forEach(([k])=>{if($('x-'+k))v.ex[k]=$('x-'+k).value.trim()});
    if(czs.length)v.ex.cases=czs;else delete v.ex.cases;
    if(also.length)v.ex.also=also;else delete v.ex.also;
    if(sec==='timeline'){const sp=readSp();if(sp.length){v.ex.sp=sp;v.ex.species=spText(sp);const k=sp.filter(r=>r.c!=null);if(k.length)v.ex.count=String(k.reduce((a,r)=>a+r.c,0));else delete v.ex.count}else{delete v.ex.sp;v.ex.species='';delete v.ex.count}
      ['who','from'].forEach(k=>{const x=$('x-'+k);if(!x)return;v.ex[k]=x.value==='__o'?$('x-'+k+'-o').value.trim():x.value})}
    if(!v.title.trim()){toast('证物还没贴标签：标题要填');$('fT').focus();return}
    if(!it&&typeof dupCheckForm==='function'&&!dupCheckForm(sec,v,pf))return;
    const ok=$('fOk');ok.disabled=true;ok.textContent='保存中……';
    const upAll=async id=>{for(const [k,[g,file]] of ups.entries()){ok.textContent=`上传附件 ${k+1}/${ups.length}……`;const u=await uploadFile(id,file,g.clean,v=>{ok.textContent=`上传附件 ${k+1}/${ups.length}（${Math.round(v*100)}%）`});g.vers=[{...g.vers[0],...u}];g._src=file}};
    const fail=err=>{ok.disabled=false;ok.textContent=it?'保存修改':'添加';toast('没存上：'+(err.message||err))};
    const at=nowStr();
    if(it){if(it.id<0||offline()){if(ups.length)obAdd(it,ups)}else try{await upAll(it.id)}catch(err){if(isNetErr(err)){const rest=ups.filter(([g])=>!g.vers[0].a);if(rest.length)obAdd(it,rest)}else{fail(err);return}}}
    if(it){const ch=Object.keys(v).filter(k=>JSON.stringify(it[k])!==JSON.stringify(v[k]));
      if(ch.length){it.notes.forEach(n=>{const f=nf(n),txt=f==='body'?v.body:f==='sum'?v.sum:(v.ex||{})[f.slice(3)];if(typeof txt!=='string')return;const p=txt.indexOf(n.q);if(p>=0){n.s=p;n.e=p+n.q.length}});
        const was=it.files.map(f=>f.name),now=v.files.map(f=>f.name),add=now.filter(x=>!was.includes(x)),gone=was.filter(x=>!now.includes(x)),other=ch.filter(k=>k!=='files');
        const w=[other.length?'修改了'+other.flatMap(k=>k==='ex'?exNames(it.ex,v.ex,sec):[({title:'标题',sum:'摘要',body:'正文',src:'来源',place:'地点',d1:'日期',d2:'日期',tags:'标签',vis:'谁能看',anon:'匿名',ex:'字段',links:'关联',lang:'语言',topic:'主题',cols:'专栏',snap:'存档'}[k]||k)]).filter((x,i,a)=>a.indexOf(x)===i).join('、'):'',add.length?'加了附件 '+add.join('、'):'',gone.length?'移除了附件 '+gone.join('、'):'',ch.includes('files')&&!add.length&&!gone.length?'改了附件说明':''].filter(Boolean).join('；');
        Object.assign(it,v);it.ed=at;it.hist.push({by:S.me,at,w})}
      if(it.id<0)obSave();if(typeof openItemDetail==='function')openItemDetail(it.id);else S.open[it.id]=true;close();render();toast(ch.length?(it.id<0||offline()?'已保存在这台设备上，有网会自动上传':'已保存，修改日期已更新'):'没有改动');if(wantSnap)snapPage(it,true);return}
    const n=I(sec,{...v,files:[],by:S.me,at,hist:[{by:S.me,at,w:'添加'}]});
    const keepLocal=msg=>{n.files=v.files;obNew(n,ups);if(typeof openItemDetail==='function')openItemDetail(n.id);else S.open[n.id]=true;close();render();toast(msg)};
    if(offline()){keepLocal('没网：先存在这台设备上，有网会自动上传');return}
    let ins=false;try{await insertItem(n);ins=true;n.files=v.files;await upAll(n.id)}catch(err){if(isNetErr(err)){if(!ins){keepLocal('网不好：先存在这台设备上，有网会自动上传');return}n.files=v.files;const rest=ups.filter(([g])=>!g.vers[0].a);if(rest.length)obAdd(n,rest);if(!S.items.includes(n))S.items.push(n);if(typeof openItemDetail==='function')openItemDetail(n.id);else S.open[n.id]=true;close();render();queueSync();toast('资料存上了，附件等网好了自动上传');return}if(ins){n.files=v.files.filter(f=>f.vers[0].a);if(!S.items.includes(n))S.items.push(n);if(typeof openItemDetail==='function')openItemDetail(n.id);else S.open[n.id]=true;close();render();toast('资料已经存上了，但有附件没传上（'+(err.message||err)+'）。打开这条点修改，可以再加附件');return}fail(err);return}
    S.items.push(n);if(typeof openItemDetail==='function')openItemDetail(n.id);else S.open[n.id]=true;close();render();toast('证据已入档！');if(wantSnap)snapPage(n,true);
  };
}

/* 修改记录里写清楚改的是哪个字段（以前只写“字段”） */
function exNames(a,b,sec){a=a||{};b=b||{};const s=SEC[sec]||{},lab=Object.fromEntries((s.ex||[]).map(([k,l])=>[k,l]));const ks=[...new Set([...Object.keys(a),...Object.keys(b)])].filter(k=>{const n=x=>x==null||x===''||(Array.isArray(x)&&!x.length)?'':JSON.stringify(x);return n(a[k])!==n(b[k])});const ns=ks.map(k=>k==='cases'?'案件':k==='sp'?'物种':k==='also'?'跨栏目引用':lab[k]).filter(Boolean);return ns.length?[...new Set(ns)]:['字段']}

const tablesIn=b=>{const out=[];let cur=[];(b||'').split('\n').forEach(l=>{if(/^\s*\|.*\|\s*$/.test(l)){if(!/^\s*\|[\s:|-]+\|\s*$/.test(l))cur.push(l.trim().replace(/^\||\|$/g,'').split('|').map(c=>c.trim()))}else if(cur.length){out.push(cur);cur=[]}});if(cur.length)out.push(cur);return out};
function buildExport(rows,sec){
  const s=SEC[sec],ex=s.ex.filter(([k])=>!(k==='priv'&&!member()));
  const cols=['标题','日期','添加人','摘要','链接',...ex.map(x=>x[1]),...(s.b===0?['主题']:[]),...(sec==='cols'?['专栏']:[]),'地点','标签','添加时间','最后修改','附件','留言','划线备注',s.bodyLabel||'正文'];
  const data=rows.map(i=>[i.title,i.d1+(i.d2?' 至 '+i.d2:''),author(i),i.sum,i.src,...ex.map(([k])=>k==='done'?(i.ex.done?'已完成':'未完成'):(i.ex[k]||'')),...(s.b===0?[i.topic]:[]),...(sec==='cols'?[(i.cols||[]).join('、')]:[]),i.place,i.tags.join('、'),i.at,i.ed,i.files.map(f=>f.name+(f.cap?'（'+f.cap+'）':'')).join('、'),i.cmts.map(c=>anm(c.by,i)+'：'+c.t).join('；'),i.notes.map(n=>'「'+n.q+'」'+anm(n.by,i)+'：'+n.t).join('；'),i.body]);
  const tables=rows.flatMap(i=>tablesIn(i.body).map((t,k)=>({from:i.title,k:k+1,t})));
  const tsv=[cols,...data].map(r=>r.map(c=>String(c??'').replace(/[\t\n]/g,' ')).join('\t')).join('\n');
  const md='# '+s.n+'\n\n'+rows.map((i,j)=>'## '+i.title+'\n\n'+cols.slice(1,-1).map((c,k)=>data[j][k+1]?'- **'+c+'**：'+String(data[j][k+1]).replace(/\n/g,' '):'').filter(Boolean).join('\n')+(i.body?'\n\n'+i.body:'')).join('\n\n');
  return {cols,data,tsv,md,tables};
}
function expSheet(){
  const sec=S.page,list=filtered(sec),FM=['Word','PDF','Markdown','Excel','CSV'];
  const rec=rows=>{const long=rows.some(i=>(i.body||'').length>150||tablesIn(i.body).length);return long?'Word':TABLE.includes(sec)?'Excel':'Word'};
  const st={all:true,ids:new Set(),fm:new Set([rec(list)])};
  const cur=()=>st.all?list:list.filter(i=>st.ids.has(i.id));
  const draw=()=>{$('shB').innerHTML=`<div class="small">导出「${SEC[sec].n}」（按现在的筛选，共 ${list.length} 条）</div>
    <label class="ck"><input type="radio" name="er" data-er="all" ${st.all?'checked':''}>全部 ${list.length} 条</label>
    <label class="ck"><input type="radio" name="er" data-er="some" ${st.all?'':'checked'}>选一部分${st.all?'':`（已选 ${st.ids.size} 条）`}</label>
    ${st.all?'':`<div style="border-left:3px solid var(--line);padding-left:10px">${list.map(i=>`<label class="ck"><input type="checkbox" data-ei="${i.id}" ${st.ids.has(i.id)?'checked':''}>${esc(i.title)}</label>`).join('')}</div>`}
    <div class="sec" style="margin-top:6px">格式（可以多选）</div><div class="chips">${FM.map(f=>`<button type="button" data-ef="${f}" aria-pressed="${st.fm.has(f)}">${f}${rec(cur())===f?' · 推荐':''}</button>`).join('')}</div>
    <p class="small" style="margin:0">“推荐”是按你选的内容判断的：有长文字或表格推荐 Word，短条目推荐 Excel。五种都能选。Excel 和 CSV 每条一行，正文放最后一列；正文里的表格会单独放进新的工作表（CSV 是单独的文件）。Word、PDF、Markdown 里正文照原样排，表格还是表格。</p>
    <div id="eOut"></div>`};
  sheet('导出','', `<button class="btn ghost" id="eNo">取消</button><button class="btn acc" id="eGo">导出</button>`);
  draw();
  $('shB').onclick=e=>{const b=e.target.closest('[data-ef]');if(b){const f=b.dataset.ef;st.fm.has(f)?st.fm.delete(f):st.fm.add(f);if(!st.fm.size)st.fm.add(f);draw()}};
  $('shB').onchange=e=>{const t=e.target;if(t.dataset.er){st.all=t.dataset.er==='all';draw()}if(t.dataset.ei){const id=+t.dataset.ei;t.checked?st.ids.add(id):st.ids.delete(id);draw()}};
  $('eNo').onclick=close;
  $('eGo').onclick=async()=>{const rows=st.all?list:list.filter(i=>st.ids.has(i.id));if(!rows.length){toast('先选至少一条');return}
    $('eGo').disabled=true;try{const r=await doExport(rows,sec,[...st.fm]);close();toast('导出好了：'+[...st.fm].join('、')+(r&&r.zip?'（已合并成一个 zip）':''))}catch(err){toast('导出失败：'+(err.message||err));$('eGo').disabled=false}};
}
function dlSheet(it){
  sheet('下载附件',`<div class="small">《${esc(it.title)}》的附件，默认全选，不要的取消勾选。</div>${it.files.map((f,i)=>`<label class="ck"><input type="checkbox" data-dk="${i}" checked><span>${esc(f.name)} · ${KIND(f.name)} · ${esc(f.vers[0].s)}${f.cap?`<br><span class="small">${esc(f.cap)}</span>`:''}</span></label>`).join('')}`,
  `<button class="btn ghost" id="dkNo">取消</button><button class="btn acc" id="dkGo">下载所选（${it.files.length} 个）</button>`);
  const n=()=>$('shB').querySelectorAll('[data-dk]:checked').length;
  $('shB').onchange=()=>{$('dkGo').textContent='下载所选（'+n()+' 个）'};
  $('dkNo').onclick=close;$('dkGo').onclick=async()=>{const pick=[...$('shB').querySelectorAll('[data-dk]:checked')].map(x=>it.files[+x.dataset.dk]);if(!pick.length){toast('至少选一个');return}close();
    if(pick.length===1){toast('下载中：'+pick[0].name);try{await downloadFile(pick[0])}catch(err){toast(pick[0].name+' 下载失败：'+(err.message||err))}return}
    /* 多个附件打成一个 zip：连续触发多次下载只会有第一个成功 */
    const tot=pick.reduce((a,f)=>a+(((f.vers[0]||{}).n)||0),0);
    if(tot>600*1048576&&!confirm(`附件一共 ${size(tot)}，打包要下载很久，手机上可能会卡住。还要继续吗？`))return;
    const files=[],bad=[],used=new Set();
    for(const [k,f] of pick.entries()){toast(`打包 ${k+1}/${pick.length}：${f.name}`);
      try{const b=await fileBlob(f);if(!b){bad.push(f.name);continue}
        let nm=zipSafe(f.name),n=2;while(used.has(nm))nm=nm.replace(/(\.[^./]*)?$/,'_'+n+++'$1');used.add(nm);
        files.push([nm,new Uint8Array(await b.arrayBuffer())])}catch(err){bad.push(f.name+'：'+(err.message||err))}}
    if(!files.length){toast('这几个附件都没法打包下载');return}
    if(bad.length)files.push(['没打包进来的附件.txt','这些附件没打包进来，可以在 app 里单独下载：\r\n'+bad.join('\r\n')]);
    saveBlob(`附件-${today()}.zip`,zipBin(files));
    toast(`下载好了：${pick.length-bad.length} 个附件打成一个 zip`+(bad.length?`，${bad.length} 个没打包（zip 里有说明）`:''))};
}
