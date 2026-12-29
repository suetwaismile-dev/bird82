/* ===== 重复提醒：同一份资料被不同的人各自找到、各自加进来时，提醒一下 =====
   只提醒，不自动改。认重复靠三样：网页链接相同、附件相同（文件名和大小都一样）、同一个栏目里标题很像。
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
/* “不是重复”记在资料自己身上（ex.dupNot，编号小的那条记另一条的编号），全组都看得到，不用另外开数据库 */
const dupNotSet=()=>{const s=new Set();S.items.forEach(i=>{const a=i.ex&&i.ex.dupNot;if(Array.isArray(a))a.forEach(x=>s.add(dupKey(i.id,+x)))});return s};
/* 找出一对对可能重复的资料；资料没变就不重算 */
const DUPC={key:'',pairs:[],groups:[]};
function dupPairs(){const list=seen().filter(i=>i.id>0&&i.sec!=='inbox');
  const key=list.map(i=>i.id+'\u0001'+i.title+'\u0001'+i.src+'\u0001'+i.files.length+'\u0001'+i.links.join(',')).join('\u0002')+'\u0003'+[...dupNotSet()].join(',');
  if(key===DUPC.key)return DUPC.pairs;
  const not=dupNotSet(),P=new Map(),add=(a,b,why,w)=>{if(a.id===b.id)return;const k=dupKey(a.id,b.id);if(not.has(k))return;if(a.links.includes(b.id)||b.links.includes(a.id))return;
    const p=P.get(k)||{a:a.id<b.id?a:b,b:a.id<b.id?b:a,why:[],score:0};if(!p.why.includes(why)){p.why.push(why);p.score+=w}P.set(k,p)};
  const G=[];
  const by=(f,why,w,max,same)=>{const m=new Map();list.forEach(i=>f(i).forEach(k=>{(m.get(k)||m.set(k,[]).get(k)).push(i)}));for(const [k,g] of m){if(g.length<2||g.length>max)continue;for(let x=0;x<g.length;x++)for(let y=x+1;y<g.length;y++)if(!same||g[x].sec===g[y].sec)add(g[x],g[y],typeof why==='function'?why(k):why,w)}};
  /* 网页链接：同一个栏目里两条用同一个链接的算一对；三条以上的多半是一篇报道讲了几件事，归成一组提醒，可以一次点“都不是重复” */
  by(dupUrls,'网页链接相同',3,2,true);
  {const m=new Map();list.forEach(i=>dupUrls(i).forEach(k=>{const kk=i.sec+'\u0000'+k;(m.get(kk)||m.set(kk,[]).get(kk)).push(i)}));
   for(const [,g0] of m){const g=[...new Set(g0)].sort((a,b)=>a.id-b.id);if(g.length<3||g.length>12)continue;let open=false;for(let x=0;x<g.length&&!open;x++)for(let y=x+1;y<g.length;y++)if(!not.has(dupKey(g[x].id,g[y].id))){open=true;break}
     if(open&&!G.some(q=>q.items.map(i=>i.id).join()===g.map(i=>i.id).join()))G.push({items:g,why:'网页链接相同（'+g.length+' 条）'})}}
  by(dupFiles,k=>'附件相同：'+(DUPFN[k]||k.split('|')[0]),3,3,false);
  const T=list.map(i=>{const t=dupTitle(i.title);return {i,t,B:t.length>=4?dupBig(t):null}}).filter(x=>x.B);
  for(let x=0;x<T.length;x++)for(let y=x+1;y<T.length;y++){const A=T[x],B=T[y];if(A.i.sec!==B.i.sec)continue;
    const d=dupSim(A.t,B.t,A.B,B.B);
    if(d>=.88)add(A.i,B.i,d>=1?'标题一样':'标题很像（'+Math.round(d*100)+'%）',d)}
  DUPC.key=key;DUPC.groups=G;DUPC.pairs=[...P.values()].sort((p,q)=>q.score-p.score||q.b.id-p.b.id);return DUPC.pairs}
const dupGroups=()=>{dupPairs();return DUPC.groups};
const dupCount=()=>member()?dupPairs().length+DUPC.groups.length:0;
/* 添加新资料时：和已有的比一比（还没存，所以拿表单里填的） */
function dupFor(sec,v,pf){const t=dupTitle(v.title),TB=t.length>=4?dupBig(t):null,us=dupUrls({src:v.src}),fs=(pf||[]).map(f=>f.file?String(f.name||'').toLowerCase()+'|'+f.file.size:'').filter(Boolean),out=[];
  for(const i of seenAll()){if(!(i.id>0))continue;const why=[];
    if(us.length&&i.sec===sec&&dupUrls(i).some(u=>us.includes(u)))why.push('网页链接相同');
    const f=dupFiles(i).find(k=>fs.includes(k));if(f)why.push('附件相同：'+(DUPFN[f]||f.split('|')[0]));
    if(TB&&i.sec===sec){const it=dupTitle(i.title);const d=dupSim(t,it,TB);if(d>=.88)why.push(d>=1?'标题一样':'标题很像（'+Math.round(d*100)+'%）')}
    if(why.length)out.push({i,why})}
  return out.sort((a,b)=>b.why.length-a.why.length).slice(0,5)}
/* 添加时提醒：第一次点“添加”时有可能重复的，就先在表单底下列出来，再点一次“照样添加”才真的添加 */
function dupCheckForm(sec,v,pf){if(S._dupOk)return true;const c=dupFor(sec,v,pf);if(!c.length)return true;
  const box=$('fDup')||($('shB').insertAdjacentHTML('beforeend','<div id="fDup"></div>'),$('fDup'));
  box.innerHTML=`<div class="note dupw"><b>可能已经有人加过了</b><div class="small" style="margin:2px 0 6px">下面这些和你填的很像，可以先点开看看。确定不是同一份，就点“照样添加”。</div>${c.map(({i,why})=>`<div class="dupc"><a href="#/item/${i.id}" target="_blank" rel="noopener">《${esc(i.title)}》</a><div class="small">${esc(SEC[i.sec].n)} · No.${String(i.id).padStart(4,'0')} · ${esc(anm(i.by,i))} · ${esc(i.at)} · ${why.map(esc).join('、')}</div></div>`).join('')}
    <div class="dupbtns"><button type="button" class="btn" id="dupGo">照样添加</button></div></div>`;
  box.scrollIntoView({block:'center'});
  $('dupGo').onclick=()=>{S._dupOk=true;$('fOk').click()};
  return false}

/* 疑似重复页 */
function dupsPage(){if(!member())return '<div class="empty">只有组员能看</div>';
  const ps=dupPairs(),gs=DUPC.groups,card=it=>`<div class="dupi"><div class="small">${esc(SEC[it.sec].n)} · No.${String(it.id).padStart(4,'0')}</div><button type="button" class="exp dupt" data-goto="${it.id}">${esc(it.title)}</button><div class="small">${esc(anm(it.by,it))} · ${esc(it.at)}${it.files.length?' · 附件 '+it.files.length:''}${it.cmts.length?' · 留言 '+it.cmts.length:''}</div>${it.sum?`<div class="small dups">${esc(it.sum.slice(0,80))}</div>`:''}</div>`;
  const n=ps.length+gs.length;
  return `<div class="ph"><h1>疑似重复</h1><p class="desc">大家分开找资料，难免有人加了同一份。这里把可能是同一份的配成一对。</p><div class="zz">是同一份的话，点开两条，把有用的内容挪到一条里，再删掉多的那条（发布人和管理员能删）。不是的话点“不是重复”，全组以后都不再提醒。</div></div>
  ${n?`<p class="small">找到 ${n} 处。</p>`:'<div class="empty"><b>没有发现重复。</b><br>网页链接、附件和标题都对不上。</div>'}
  <div class="list">${gs.map(g=>`<div class="item dupp"><div class="dupwhy"><span class="tag">${esc(g.why)}</span></div><p class="small" style="margin:0 0 8px">同一个链接被 ${g.items.length} 条用了，常常是一篇报道讲了好几件事。</p><div class="dupab dupg">${g.items.map(card).join('')}</div>
    <div class="dupbtns"><button type="button" class="btn ghost" data-dupnotg="${g.items.map(i=>i.id).join('|')}">这几条都不是重复</button></div></div>`).join('')}
  ${ps.slice(0,60).map(p=>`<div class="item dupp"><div class="dupwhy">${p.why.map(w=>`<span class="tag">${esc(w)}</span>`).join('')}</div><div class="dupab">${card(p.a)}${card(p.b)}</div>
    <div class="dupbtns"><button type="button" class="btn ghost" data-dupnot="${p.a.id}|${p.b.id}">不是重复</button></div></div>`).join('')}</div>
  ${ps.length>60?`<p class="small">先显示 60 对，处理完会再出来。</p>`:''}`}
/* “不是重复”：编号小的那条记下另一条，跟着资料一起同步 */
function dupNot(ids){ids=ids.map(Number).sort((a,b)=>a-b);let ch=0;
  for(let x=0;x<ids.length;x++){const it=find(ids[x]);if(!it)continue;const old=Array.isArray(it.ex&&it.ex.dupNot)?it.ex.dupNot.map(Number):[];const add=ids.slice(x+1).filter(y=>!old.includes(y));if(add.length){it.ex={...it.ex,dupNot:[...old,...add]};ch++}}
  if(ch){queueSync();render();toast(ids.length>2?'好的，这几条以后不再提醒':'好的，这两条以后不再提醒')}}
if(typeof document!=='undefined')document.addEventListener('click',e=>{const b=e.target.closest('[data-dupnot],[data-dupnotg]');if(!b)return;
  dupNot((b.dataset.dupnot||b.dataset.dupnotg).split('|'))});
