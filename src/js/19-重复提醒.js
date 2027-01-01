/* ===== 添加 / 导入时的静默防重复提醒 =====
   只提醒，不自动改。认重复靠三样：网页链接相同、附件相同（文件名和大小都一样）、同一个栏目里标题很像。
   侧栏独立的「疑似重复」页面已移除；此处保留手动添加与批量导入时的即时提醒。 */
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
