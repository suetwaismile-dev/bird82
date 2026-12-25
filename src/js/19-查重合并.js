/* ===== 查重和合并：同一份资料被不同的人各自找到、各自加进来时，提醒一下，可以合成一条 =====
   只提醒，不自动合并。认重复靠三样：网页链接相同、附件相同（文件名和大小都一样）、同一个栏目里标题很像。
   不用 AI，也不联网。微信压缩过的图和原图算不同的文件，只能靠标题提示。 */
const dupTitle=t=>String(t||'').toLowerCase().replace(/[\s\p{P}\p{S}]/gu,'').replace(/^(关于|有关)/,'');
const dupBig=s=>{const m=new Map();for(let i=0;i<s.length-1;i++){const b=s.slice(i,i+2);m.set(b,(m.get(b)||0)+1)}return m};
/* 两个标题像不像：0 到 1。数字不一样（比如年份、日期不同）的当成两件事 */
function dupSim(a,b,A,B){const da=a.replace(/\D/g,''),db=b.replace(/\D/g,'');if(da&&db&&da!==db)return 0;if(a===b)return 1;if(Math.min(a.length,b.length)>=6&&(a.includes(b)||b.includes(a)))return .9;return dupDice(a,b,A,B)}
function dupDice(a,b,A,B){if(!a||!b)return 0;if(a===b)return 1;if(a.length<2||b.length<2)return 0;A=A||dupBig(a);B=B||dupBig(b);let n=0;for(const [k,v] of A)n+=Math.min(v,B.get(k)||0);return 2*n/(a.length+b.length-2)}
/* 网页链接：去掉 http/https、www、结尾的斜杠和分享用的尾巴，只留能认出是哪一页的部分 */
const DUP_KEEP=/^(id|p|v|aid|tid|article_?id|noteid|__biz|mid|idx|sn|t)$/i;
function dupUrl(u){try{const x=new URL(String(u).trim());if(x.pathname.replace(/\/+$/,'')===''&&!x.search)return '';const h=x.hostname.toLowerCase().replace(/^(www|m)\./,'');const q=[...x.searchParams].filter(([k])=>DUP_KEEP.test(k)).sort((a,b)=>a[0].localeCompare(b[0])).map(([k,v])=>k+'='+v).join('&');
  return h+x.pathname.replace(/\/+$/,'')+(q?'?'+q:'')}catch(e){return ''}}
const dupUrls=it=>String(it.src||'').split(/\s+/).filter(x=>/^https?:\/\//i.test(x)).map(dupUrl).filter(Boolean);
const DUPFN={};const dupFiles=it=>(it.files||[]).map(f=>{const n=(f.vers&&f.vers[0]&&f.vers[0].n)||0;if(!n)return '';const k=String(f.name||'').toLowerCase()+'|'+n;DUPFN[k]=f.name;return k}).filter(Boolean);
const dupKey=(a,b)=>a<b?a+'|'+b:b+'|'+a;
const dupNotSet=()=>new Set(S.dupNot||[]);
/* 找出一对对可能重复的资料；资料没变就不重算 */
const DUPC={key:'',pairs:[]};
function dupPairs(){const list=seen().filter(i=>i.id>0);
  const key=list.map(i=>i.id+'\u0001'+i.title+'\u0001'+i.src+'\u0001'+i.files.length+'\u0001'+i.links.join(',')).join('\u0002')+'\u0003'+(S.dupNot||[]).join(',');
  if(key===DUPC.key)return DUPC.pairs;
  const not=dupNotSet(),P=new Map(),add=(a,b,why,w)=>{if(a.id===b.id)return;const k=dupKey(a.id,b.id);if(not.has(k))return;if(a.links.includes(b.id)||b.links.includes(a.id))return;
    const p=P.get(k)||{a:a.id<b.id?a:b,b:a.id<b.id?b:a,why:[],score:0};if(!p.why.includes(why)){p.why.push(why);p.score+=w}P.set(k,p)};
  const by=(f,why,w,max,same)=>{const m=new Map();list.forEach(i=>f(i).forEach(k=>{(m.get(k)||m.set(k,[]).get(k)).push(i)}));for(const [k,g] of m){if(g.length<2||g.length>max)continue;for(let x=0;x<g.length;x++)for(let y=x+1;y<g.length;y++)if(!same||g[x].sec===g[y].sec)add(g[x],g[y],typeof why==='function'?why(k):why,w)}};
  /* 网页链接：很多条资料的“来源”是同一篇报道（比如一篇文章提到好几家医院），所以只认同一个栏目里、只有两条用同一个链接的 */
  by(dupUrls,'网页链接相同',3,2,true);
  by(dupFiles,k=>'附件相同：'+(DUPFN[k]||k.split('|')[0]),3,3,false);
  const T=list.map(i=>{const t=dupTitle(i.title);return {i,t,B:t.length>=4?dupBig(t):null}}).filter(x=>x.B);
  for(let x=0;x<T.length;x++)for(let y=x+1;y<T.length;y++){const A=T[x],B=T[y];if(A.i.sec!==B.i.sec)continue;
    const d=dupSim(A.t,B.t,A.B,B.B);
    if(d>=.88)add(A.i,B.i,d>=1?'标题一样':'标题很像（'+Math.round(d*100)+'%）',d)}
  DUPC.key=key;DUPC.pairs=[...P.values()].sort((p,q)=>q.score-p.score||q.b.id-p.b.id);return DUPC.pairs}
const dupCount=()=>member()?dupPairs().length:0;
/* 添加新资料时：和已有的比一比（还没存，所以拿表单里填的） */
function dupFor(sec,v,pf){const t=dupTitle(v.title),TB=t.length>=4?dupBig(t):null,us=dupUrls({src:v.src}),fs=(pf||[]).map(f=>f.file?String(f.name||'').toLowerCase()+'|'+f.file.size:'').filter(Boolean),out=[];
  for(const i of seen()){if(!(i.id>0))continue;const why=[];
    if(us.length&&i.sec===sec&&dupUrls(i).some(u=>us.includes(u)))why.push('网页链接相同');
    const f=dupFiles(i).find(k=>fs.includes(k));if(f)why.push('附件相同：'+(DUPFN[f]||f.split('|')[0]));
    if(TB&&i.sec===sec){const it=dupTitle(i.title);const d=dupSim(t,it,TB);if(d>=.88)why.push(d>=1?'标题一样':'标题很像（'+Math.round(d*100)+'%）')}
    if(why.length)out.push({i,why})}
  return out.sort((a,b)=>b.why.length-a.why.length).slice(0,5)}
/* 表单里提醒：第一次点“添加”时有可能重复的，就先在表单底下列出来，再点一次才真的添加 */
function dupCheckForm(sec,v,pf){if(S._dupOk)return true;const c=dupFor(sec,v,pf);if(!c.length)return true;
  const box=$('fDup')||($('shB').insertAdjacentHTML('beforeend','<div id="fDup"></div>'),$('fDup'));
  box.innerHTML=`<div class="note dupw"><b>可能已经有人加过了</b><div class="small" style="margin:2px 0 6px">下面这些和你填的很像。确定不是同一份的话，点“照样添加”。</div>${c.map(({i,why})=>`<div class="dupc"><a href="#/item/${i.id}" target="_blank" rel="noopener">《${esc(i.title)}》</a><div class="small">${esc(SEC[i.sec].n)} · No.${String(i.id).padStart(4,'0')} · ${esc(anm(i.by,i))} · ${esc(i.at)} · ${why.map(esc).join('、')}</div><div class="dupbtns"><button type="button" class="btn ghost" data-dupadd="${i.id}">添加后合并到这条</button></div></div>`).join('')}
    <div class="dupbtns"><button type="button" class="btn" id="dupGo">照样添加</button></div></div>`;
  box.scrollIntoView({block:'center'});
  const go=m=>{S._dupOk=true;S._mergeAfter=m||0;$('fOk').click()};
  $('dupGo').onclick=()=>go(0);box.querySelectorAll('[data-dupadd]').forEach(b=>b.onclick=()=>go(+b.dataset.dupadd));
  return false}

/* 匿名：合并的人正好是其中一条的匿名发布人，就不写他的名字 */
const mergeWho=(by,...its)=>its.some(it=>it&&isAnonBy(by,it))?'匿名发布人':nm(by);
function anonAct(a){if(isAnonBy(a.by,a.it))return true;if(a.t!=='merge')return false;const n=+((String(a.w).match(/No\.(\d+)/)||[])[1]||0);return !!n&&isAnonBy(a.by,find(n))}
/* 疑似重复页 */
let MERGES=null;
async function mergesLoad(){try{const r=await sb.from('item_merges').select('*').order('id',{ascending:false}).limit(100);if(r.error)throw r.error;MERGES=r.data||[]}catch(e){MERGES=false}if(S.page==='dups'||S.page==='trash')render()}
const canUnmerge=g=>{const o=S.items.find(i=>i.id===g.other_id);return !g.undone_at&&(Date.now()-new Date(g.merged_at).getTime()<30*864e5)&&(g.merged_by===S.me||(o&&o.by===S.me)||ADMIN.includes(S.me))};
function dupsPage(){if(!member())return '<div class="empty">只有组员能看</div>';if(MERGES===null)mergesLoad();
  const ps=dupPairs(),card=(it,why)=>`<div class="dupi"><div class="small">${esc(SEC[it.sec].n)} · No.${String(it.id).padStart(4,'0')}</div><button type="button" class="exp dupt" data-goto="${it.id}">${esc(it.title)}</button><div class="small">${esc(anm(it.by,it))} · ${esc(it.at)}${it.files.length?' · 附件 '+it.files.length:''}${it.cmts.length?' · 留言 '+it.cmts.length:''}</div>${it.sum?`<div class="small dups">${esc(it.sum.slice(0,80))}</div>`:''}</div>`;
  const recent=(MERGES||[]).filter(g=>!g.undone_at).slice(0,10);
  return `<div class="ph"><h1>疑似重复</h1><p class="desc">大家分开找资料，难免有人加了同一份。这里把可能是同一份的两条配成一对：是同一份就合并，不是就点“不是重复”，以后不再提醒。</p><div class="zz">合并会把两边的附件、留言、划线、标签和关联都留下，另一条进回收站，30 天内能撤销。</div></div>
  ${ps.length?`<p class="small">找到 ${ps.length} 对。</p>`:'<div class="empty"><b>没有发现重复。</b><br>网页链接、附件和标题都对不上。</div>'}
  <div class="list">${ps.slice(0,60).map((p,k)=>`<div class="item dupp"><div class="dupwhy">${p.why.map(w=>`<span class="tag">${esc(w)}</span>`).join('')}</div><div class="dupab">${card(p.a)}${card(p.b)}</div>
    <div class="dupbtns"><button type="button" class="btn acc" data-dupm="${p.a.id}|${p.b.id}">看看怎么合并</button><button type="button" class="btn ghost" data-dupnot="${p.a.id}|${p.b.id}">不是重复</button></div></div>`).join('')}</div>
  ${ps.length>60?`<p class="small">先显示 60 对，处理完会再出来。</p>`:''}
  ${recent.length?`<h2 style="margin-top:22px">最近合并的</h2><div class="list">${recent.map(g=>{const m=S.items.find(i=>i.id===g.main_id),o=S.items.find(i=>i.id===g.other_id);return `<div class="item"><div>${esc(mergeWho(g.merged_by,o,m))} 把《${esc(o?o.title:'No.'+g.other_id)}》合进了《${esc(m?m.title:'No.'+g.main_id)}》</div><div class="small">${esc(fmt(g.merged_at))}</div>${canUnmerge(g)?`<div class="dupbtns"><button type="button" class="btn ghost" data-unmerge="${g.id}">撤销合并</button></div>`:''}</div>`}).join('')}</div>`:''}`}

/* 合并：两条并排看，选一条为主 */
function mergeSheet(aId,bId,mainId){const A=find(aId),B=find(bId);if(!A||!B){toast('这条资料已经不在了');return}
  const size=it=>(it.body||'').length+it.files.length*500+it.cmts.length*200+it.notes.length*200;
  const M=find(mainId||(size(B)>size(A)?bId:aId)),O=M===A?B:A;
  const col=(it,main)=>`<div class="mcol${main?' mmain':''}"><div class="small">${main?'留下（主条目）':'合进去后放进回收站'}</div><b>${esc(it.title)}</b><div class="small">${esc(SEC[it.sec].n)} · ${esc(anm(it.by,it))} · ${esc(it.at)}</div>
    <div class="small">${it.vis==='public'?'公开':'只给组内'}${it.anon?' · 匿名发布':''} · 附件 ${it.files.length} · 留言 ${it.cmts.length} · 划线 ${it.notes.length} · 标签 ${it.tags.length}</div>${it.sum?`<p class="small" style="margin:4px 0 0">${esc(it.sum.slice(0,120))}</p>`:''}${it.body?`<p class="small mbody">${esc(it.body.slice(0,160))}${it.body.length>160?'……':''}</p>`:''}</div>`;
  const vn=v=>v==='public'?'公开':'只给组内';
  const visNote=M.vis!==O.vis?`<div class="mvis">· “谁能看”不一样：《${esc(M.vis==='group'?M.title:O.title)}》只给组内。合并后《${esc(M.title)}》会是“只给组内”（原来是${vn(M.vis)}），免得组内的内容变成公开。撤销合并会改回来</div>`:'';
  sheet('把这两条合成一条',`<div class="mgrid">${col(M,true)}${col(O,false)}</div>
    <div class="note" style="margin-top:10px">合并以后：
      <div>· 《${esc(O.title)}》的附件、留言、划线、标签、关联都搬到《${esc(M.title)}》里</div>
      <div>· 它的摘要和正文接在《${esc(M.title)}》正文后面，写明合并自谁的哪一条${O.anon?'（它是匿名发布的，不写名字）':''}</div>${visNote}
      <div>· 指向它的关联、线索板上的卡片、大家的收藏都改成指向《${esc(M.title)}》</div>
      <div>· 它本身放进回收站。合错了，30 天内你、它的发布人或管理员都能撤销合并</div></div>`,
    `<button class="btn ghost" id="mgSw">换一下主条目</button><button class="btn ghost" id="mgNo">取消</button><button class="btn acc" id="mgOk">合并</button>`);
  $('mgNo').onclick=close;$('mgSw').onclick=()=>mergeSheet(aId,bId,O.id);
  $('mgOk').onclick=async()=>{const b=$('mgOk');b.disabled=true;b.textContent='合并中……';
    try{if(typeof flushThenLoad==='function'){await runSync()}
      const r=await sb.rpc('merge_items',{main_id:M.id,other_id:O.id});if(r.error)throw r.error;
      close();MERGES=null;if(typeof flushThenLoad==='function')await flushThenLoad();render();mergeDone(r.data,M.id,O.title)}
    catch(e){b.disabled=false;b.textContent='合并';const m=String(e.message||e);toast(/merge_items|function|schema cache/i.test(m)?'合并功能还没开通，请告诉管理员':'没合并成：'+zhErr(m))}}}
function mergeDone(gid,mainId,oTitle){const m=find(mainId);sheet('合并好了',`<p style="margin:0">《${esc(oTitle)}》已经合进《${esc(m?m.title:'')}》，它本身在回收站里。</p><p class="small">合错了现在就能撤销；以后也可以在“疑似重复”最下面或回收站里撤销（30 天内）。</p>`,
  `<button class="btn ghost" id="mdUn">撤销合并</button><button class="btn acc" id="mdGo">去看看</button>`);
  $('mdGo').onclick=()=>{close();const it=find(mainId);if(it)gotoItem(it)};$('mdUn').onclick=()=>unmerge(gid)}
async function unmerge(gid){if(!gid){toast('找不到这次合并');return}
  try{const r=await sb.rpc('unmerge_items',{merge_id:+gid});if(r.error)throw r.error;close();MERGES=null;await flushThenLoad();render();toast(r.data?'已经撤销。'+r.data:'已经撤销合并，两条都回来了')}
  catch(e){toast('没撤销成：'+zhErr(String(e.message||e)))}}
async function dupNot(a,b){const k=dupKey(+a,+b);S.dupNot=[...new Set([...(S.dupNot||[]),k])];render();
  try{const r=await sb.rpc('list_patch',{k:'dupNot',setv:[k],delv:[]});if(r.error)throw r.error;if(Array.isArray(r.data))S.dupNot=r.data;toast('好的，这两条以后不再提醒')}
  catch(e){toast('先记下了，但刷新后会再出现；要全组都记住，请告诉管理员开通')}}
if(typeof document!=='undefined')document.addEventListener('click',e=>{const b=e.target.closest('[data-dupm],[data-dupnot],[data-unmerge]');if(!b)return;
  if(b.dataset.dupm){const [a,c]=b.dataset.dupm.split('|');mergeSheet(+a,+c);return}
  if(b.dataset.dupnot){const [a,c]=b.dataset.dupnot.split('|');dupNot(a,c);return}
  if(b.dataset.unmerge){b.disabled=true;unmerge(b.dataset.unmerge)}});
