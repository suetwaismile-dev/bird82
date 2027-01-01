/* ===== 丢进来 + 待整理 =====
   组员只管把资料丢进来（链接、文字、照片、文件、AI 的回答都行），不选栏目、不填表。
   丢进来的先存成“待整理”（sec = inbox），只给组内看；不算进各栏目的数量和报告，但搜索搜得到。
   管理员导出整包给 AI 整理，整理好后交回一张“整理结果”表，导入时按编号填回原来那条（附件、丢的人、日期都不变）。
   不用跑 SQL：待整理就是普通资料，只是栏目叫 inbox。 */
SEC.inbox={id:'inbox',b:-1,n:'待整理',d:'丢进来、还没整理的资料',z:'',ex:[]};
const TDY_PART=28*1048576;        /* 聊天里一个文件最大 30 MB，留点余量 */
const TDY_URL=/https?:\/\/[^\s<>"'，。；、）)】]+/gi;
const tdyItems=()=>S.items.filter(i=>i.sec==='inbox'&&!i.del&&i.id>0).sort((a,b)=>b.id-a.id);
const tdyNo=id=>'No.'+String(id).padStart(4,'0');
const tdyVer=it=>String(it._edAt||it.ed||it.at||'');
function tdyTitle(note,text,links,files){const l=String(text||'').split('\n').map(x=>x.replace(TDY_URL,'').trim()).find(x=>x.length>=2);
  if(note)return note.slice(0,60);if(l)return l.slice(0,40);if(links[0]){try{const u=new URL(links[0]);return '链接：'+u.hostname.replace(/^www\./,'')+u.pathname.slice(0,24)}catch(e){}}
  if(files.length)return files.length>1?files[0].name+' 等 '+files.length+' 个文件':files[0].name;return '丢进来的资料'}
/* 疑似重复：网页链接或附件（文件名+大小）和库里、或别的待整理一样 */
function tdyDup(src,fileKeys,selfId){const us=dupUrls({src}),out=[];
  for(const i of seenAll()){if(!(i.id>0)||i.id===selfId)continue;const why=[];
    if(us.length&&dupUrls(i).some(u=>us.includes(u)))why.push('网页链接相同');
    const f=dupFiles(i).find(k=>fileKeys.includes(k));if(f)why.push('附件相同');
    if(why.length)out.push({i,why})}
  return out.slice(0,4)}
const tdyKeys=it=>dupFiles(it);

/* ---------- 丢进来 ---------- */
function dropState(){return S.drop||(S.drop={text:'',note:'',files:[],split:false})}
function dropPlan(){const d=dropState(),links=[...new Set((d.text.match(TDY_URL)||[]))],files=d.files.filter(f=>!f._tpl);
  const rest=d.text.replace(TDY_URL,'').trim();
  if(!d.split||links.length+files.length<=1)return [{text:d.text.trim(),links,files}].filter(e=>e.text||e.links.length||e.files.length);
  return [...files.map(f=>({text:'',links:[],files:[f]})),...links.map(l=>({text:'',links:[l],files:[]})),...(rest?[{text:rest,links:[],files:[]}]:[])]}
function dropDynHTML(compact){const d=dropState(),plan=dropPlan(),n=plan.length,many=d.files.filter(f=>!f._tpl).length+((d.text.match(TDY_URL)||[]).length)>1;
  return `${n?`<div class="dpplan"><span>会存成 <b>${n}</b> 条</span>${many?`<label class="chk"><input type="checkbox" id="dpSp"${d.split?' checked':''}>每个文件、每个链接各存一条</label>`:''}</div>
      ${n>1?`<ol class="dplist">${plan.map(e=>`<li>${esc(tdyTitle('',e.text,e.links,e.files))}</li>`).join('')}</ol>`:''}
      ${plan.map(e=>tdyDup(e.links.join('\n'),e.files.map(f=>String(f.name).toLowerCase()+'|'+f.size),0)).flat().slice(0,3).map(x=>`<div class="dpdup">可能已经有了：<a href="#/item/${x.i.id}" target="_blank" rel="noopener">《${esc(x.i.title)}》</a><span class="small">（${esc(SEC[x.i.sec].n)} · ${tdyNo(x.i.id)} · ${x.why.join('、')}）</span></div>`).join('')}`:''}
    <div class="aibtns"><button type="button" class="btn acc" id="dpGo"${n&&!DROP.busy?'':' disabled'}>${DROP.busy?esc(DROP.busy):'丢进待整理'}</button>${compact?`<button type="button" class="btn ghost" data-p="tidy">看待整理（${tdyItems().length}）</button>`:''}</div>`}
function dropBox(compact){const d=dropState(),tpl=d.files.filter(f=>f._tpl);
  return `<div class="dropz${compact?' dropc':''}" id="dropZ"><div class="dph"><b>丢进来</b><span class="small">链接、一段话、AI 的回答、照片、文件都行，不用选栏目，丢完就走。</span></div>
    <textarea id="dpT" rows="${compact?2:3}" placeholder="把链接或文字贴在这里，也可以把文件拖进这个框">${esc(d.text)}</textarea>
    ${d.files.length?`<div class="dpf">${d.files.map((f,k)=>`<span class="dpchip${f._tpl?' tpl':''}">${/^image\//.test(f.type)?'🖼':'📄'} ${esc(f.name)} <span class="small">${size(f.size)}</span><button type="button" class="exp" data-dprm="${k}" aria-label="去掉">✕</button></span>`).join('')}</div>`:''}
    ${tpl.length?`<div class="note dptpl">${tpl.map(f=>esc(f.name)).join('、')} 是我们的导入模板，用“导入资料”导进去更快。<button type="button" class="btn ghost" id="dpTpl">去导入</button></div>`:''}
    <div class="dpbar"><label class="btn ghost dpbtn">📎 照片或文件<input type="file" id="dpIn" multiple hidden></label><input type="text" id="dpN" placeholder="一句话说明（可以不填）" value="${esc(d.note)}"></div>
    <div id="dpDyn" data-c="${compact?1:0}">${dropDynHTML(compact)}</div></div>`}
async function dropAdd(list){const d=dropState();for(const f of list){if(!f||!f.size&&!f.name)continue;if(f.size>100*1048576){toast(f.name+' 超过 100 MB，传不上去');continue}
    if(/\.xlsx$/i.test(f.name)){try{await loadScript('vendor/xlsx.full.min.js');const wb=XLSX.read(await f.arrayBuffer(),{type:'array',bookSheets:true});if(wb.SheetNames.some(n=>IMAP[n]))f._tpl=true}catch(e){}}
    d.files.push(f)}render();setTimeout(()=>{const t=$('dpT');if(t&&!t.value)t.focus()},30)}
/* 正在存的时候页面会被别的更新重画：按钮跟着显示“正在存”，也不能再点一次（不然会存两份） */
const DROP={busy:'',cid:{}};
const dropSig=e=>[e.text,...e.links,...e.files.map(f=>f.name+':'+f.size)].join('\u0000');
async function dropGo(){if(DROP.busy)return;const d=dropState(),plan=dropPlan();if(!plan.length)return;let made=0,bad=[];const keep=[],note=d.note,split=d.split;
  const setB=t=>{DROP.busy=t;const b=$('dpGo');if(b){b.disabled=true;b.textContent=t}};
  try{for(const [k,e] of plan.entries()){setB(plan.length>1?`正在存第 ${k+1} 条，共 ${plan.length} 条……`:'正在存……');
    const title=tdyTitle(d.note.trim(),e.text,e.links,e.files);
    const n=I('inbox',{title,sum:d.note.trim(),body:e.text,src:e.links.join('\n'),vis:'group',anon:false,ex:{drop:{note:d.note.trim()}},files:[],cmts:[],notes:[],hist:[],links:[],tags:[],by:ME.id});
    /* 同一份东西再丢一次（上次网断了、不知道存上没有）用同一个记号：服务器上已经有了就直接用那条，不会多出一条 */
    const sig=dropSig(e);n._cid=DROP.cid[sig]||(DROP.cid[sig]=newCid());
    let q;try{q=await insOne('items',{...rowOf(n),author:ME.id},n,'*')}catch(x){q={error:x}}if(q.error){bad.push(title+'：'+(isNetErr(q.error)?'连不上服务器，没存上':zhErr(q.error.message||q.error)));keep.push(e);continue}delete DROP.cid[sig];
    n.id=q.data.id;n.at=fmt(q.data.created_at);n._row=rowOf(n);n._del=false;n._priv='{}';n._files={};S.items.push(n);made++;
    for(const file of e.files){setB(`正在传 ${file.name}……`);
      try{const u=await uploadFile(n.id,file,/^image\//.test(file.type),v=>{setB(`正在传 ${file.name}（${Math.round((v||0)*100)}%）`)});
        const fr={name:nfc(file.name),cap:'',clean:false,blur:false,vers:[{...u,at:nowStr(),by:ME.id}],_src:file};
        const r=await sb.from('files').insert({item_id:n.id,...fileRow(fr)}).select('id').single();if(r.error)throw r.error;fr.id=r.data.id;n.files.push(fr);n._files[fr.id]=JSON.stringify(fileRow(fr))}
      catch(x){bad.push(`${file.name}：${zhErr(x.message||x)}（那条已经存上了，打开 ${tdyNo(n.id)} 再补传这个文件）`)}}}}
  finally{DROP.busy=''}
  /* 没存上的留在框里，不用重新贴一遍 */
  S.drop={text:keep.map(e=>[e.text,...e.links.filter(l=>!e.text.includes(l))].filter(Boolean).join('\n')).filter(Boolean).join('\n\n'),note:keep.length?note:'',files:keep.flatMap(e=>e.files),split:keep.length?split:false};render();setTimeout(textWorker,500);
  if(bad.length)sheet('有些没存上',`<p class="small" style="margin:0">存好了 ${made} 条。下面这些没成功${keep.length?'，没存上的还留在“丢进来”的框里，网好了再点一次就行':''}：</p><p class="small">${bad.map(esc).join('<br>')}</p>`,'<button class="btn acc" id="dpOk">好的</button>'),$('dpOk').onclick=close;
  else toast(made>1?`丢进来了 ${made} 条，等整理`:'丢进来了，等整理')}

/* ---------- 待整理页 ---------- */
function tdyCard(it){const mine=it.by===S.me,adm=ADMIN.includes(S.me),dup=tdyDup(it.src,tdyKeys(it),it.id),ask=it.ex&&it.ex.ask,links=String(it.src||'').split('\n').filter(Boolean);
  const note=it.ex&&it.ex.drop&&it.ex.drop.note;
  return `<div class="item tdy${S.tdyFocus===it.id?' on':''}" id="tdy-${it.id}"><div class="tdyh">${adm?`<input type="checkbox" class="tdyck" data-tdsel="${it.id}"${(S.tdySel||[]).includes(it.id)?' checked':''} aria-label="选中">`:''}<span class="small">${tdyNo(it.id)} · ${esc(nm(it.by))} · ${esc(it.at)}</span>${dup.length?'<span class="tag aist-dup">疑似重复</span>':''}${ask?'<span class="tag aist-dup">等回答</span>':''}</div>
    <b class="tdyt">${esc(it.title)}</b>${note&&note!==it.title?`<div class="small">说明：${esc(note)}</div>`:''}
    ${(()=>{let t=String(it.body||'').replace(TDY_URL,'').trim();if(t.startsWith(it.title))t=t.slice(it.title.length).trim();return t?`<div class="tdyb">${esc(t.slice(0,240))}</div>`:''})()}
    ${links.length?`<div class="tdyl">${links.map(l=>/^https?:\/\//i.test(l)?`<a href="${esc(l)}" target="_blank" rel="noopener noreferrer">${esc(l.length>60?l.slice(0,60)+'…':l)}</a>`:esc(l)).join('<br>')}</div>`:''}
    ${it.files.length?`<div class="dpf">${it.files.map(f=>`<span class="dpchip">${/\.(jpe?g|png|gif|webp|heic)$/i.test(f.name)?'🖼':'📄'} ${esc(f.name)}${f.vers&&f.vers[0]&&f.vers[0].s?` <span class="small">${esc(f.vers[0].s)}</span>`:''}</span>`).join('')}</div>`:''}
    ${dup.length?`<div class="dpdup">像这些：${dup.map(x=>`<a href="#/item/${x.i.id}" target="_blank" rel="noopener">《${esc(x.i.title)}》</a><span class="small">（${esc(SEC[x.i.sec].n)} · ${tdyNo(x.i.id)} · ${x.why.join('、')}）</span>`).join('、')}</div>`:''}
    ${ask?`<div class="tdyask"><b>整理时想问：</b>${esc(ask)}${it.cmts.filter(c=>/^回答：/.test(c.t)).map(c=>`<div class="small">${esc(nm(c.by))}：${esc(c.t.slice(3))}</div>`).join('')}${member()?`<div class="tdyar"><input type="text" id="tda-${it.id}" placeholder="回答一句"><button type="button" class="btn ghost" data-tdans="${it.id}">回答</button></div>`:''}</div>`:''}
    <div class="aibtns">${mine||adm?`<button type="button" class="btn ghost" data-tdnote="${it.id}">补一句</button><button type="button" class="btn ghost" data-del="${it.id}">删除</button>`:''}</div></div>`}
function tidyPage(){if(!member())return '<div class="empty">只有组员能看</div>';const all=tdyItems(),adm=ADMIN.includes(S.me),f=S.tdyF||'all';
  const list=f==='mine'?all.filter(i=>i.by===S.me):f==='ask'?all.filter(i=>i.ex&&i.ex.ask):all;const sel=(S.tdySel||[]).filter(id=>all.some(i=>i.id===id));
  const undo=adm&&tdyUndoGet();
  return `<div class="ph"><h1>待整理</h1><p class="desc">大家丢进来的资料先放这里。整理好了会放进对应的栏目，附件、丢的人和日期都不变。</p><div class="zz">只给组内看；不算进各栏目的数量和报告，但搜索搜得到。</div></div>
  ${dropBox(false)}
  <div class="tools tdytools"><div class="chips">${[['all','全部',all.length],['mine','我丢的',all.filter(i=>i.by===S.me).length],['ask','等回答',all.filter(i=>i.ex&&i.ex.ask).length]].map(([k,l,c])=>`<button type="button" data-tdf="${k}" aria-pressed="${f===k}">${l} ${c}</button>`).join('')}</div>
    ${adm?`<div class="aibtns"><button type="button" class="btn ghost" id="tdAll">${sel.length&&sel.length===all.length?'全不选':'全选'}</button><button type="button" class="btn acc" id="tdExp"${sel.length?'':' disabled'}>导出整包（${sel.length} 条）</button><label class="btn ghost">导入整理结果<input type="file" id="tdImp" accept=".xlsx,.xls,.csv" hidden></label>${undo?`<button type="button" class="btn ghost" id="tdUndo">撤回上次整理导入（${undo.n} 条）</button>`:''}</div>`:''}</div>
  <div class="list">${list.map(tdyCard).join('')||'<div class="empty"><b>都整理完了。</b><br>有新资料就丢进上面的框。</div>'}</div>`}

/* ---------- 导出整包（只给管理员） ---------- */
/* 打包用 16-多选.js 里的 zipBin（只存不压缩，文件名 UTF-8） */
const tdyZip=files=>zipBin(files.map(f=>[f.name,f.data]));
const tdyCsvCell=v=>{v=String(v==null?'':v);return /[",\n\r]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};
const tdyCsv=rows=>'\ufeff'+rows.map(r=>r.map(tdyCsvCell).join(',')).join('\r\n');
const tdyU8=s=>new TextEncoder().encode(s);
const tdySafe=s=>String(s).replace(/[\\/:*?"<>|\u0000-\u001f]/g,'_').slice(0,80);
/* 整理结果表：一行一条。按“编号”填回原来那条 */
const TDY_HEAD0=['编号','处理','并入到','栏目','标题','一句话摘要','详细内容','原始网页或文件链接','地点','开始日期','结束日期','主题','标签','案件','关联','谁能看','原文语言'];
const TDY_HEAD1=['私人联系方式','附件','要问的','版本','整理说明'];
const TDY_LANG={'中文':'zh','英文':'en','日文':'ja','其他外文':'other'};
const TDY_ACT=['收入','拆分','并入','重复','不收','先问'];
function tdyExtraHeads(){const s=new Set(TDY_HEAD0.concat(TDY_HEAD1)),out=[];Object.values(IMAP).forEach(m=>Object.keys(m.h).forEach(h=>{const k=m.h[h];if(!s.has(h)&&!['sum','body','src','place','d1','d2','tags','links','lang','vis','anon','files','blur','snap','by','at','cases','title','topic','priv'].includes(k)){s.add(h);out.push(h)}}));return out}
const TDY_DOC=()=>`整理结果表的写法（一行一条，按“编号”填回待整理里原来那条）
- 编号：待整理那条的编号，比如 No.0123 或 123。必填。只能填还在待整理里的编号；已经在正式栏目里的旧条目不会导入（补旧条目以后另外做）。
- 处理：收入（默认，放进栏目）／拆分（一条拆成几条：同一个编号写几行，第一行改原来那条，其余新加）／并入（“详细内容”、“原始网页或文件链接”和附件并进“并入到”那条，原来那条进回收站；详细内容请写整理过的话，空着就会把原来丢进来的话原样贴进去）／重复（和“并入到”那条重复，原来那条进回收站）／不收（进回收站）／先问（留在待整理，等丢的人回答“要问的”）。
- 并入到：并入、重复时写目标的编号。
- 栏目：${SECS.map(s=>s.n).join('、')}。收入、拆分必填。
- 标题、一句话摘要、详细内容、原始网页或文件链接、地点、开始日期（2026-12-13）、结束日期、主题、标签（；分开）、案件（案件名，；分开）、关联（标题或编号，；分开）、谁能看（只给组内／公开，空着＝只给组内）、原文语言（中文／英文／日文／其他外文，空着＝中文）。详细内容空着就保留原来丢进来的文字。案件名或关联对不上时，导入前那页会用红字写出来，那一行默认不勾。
- 各栏目自己的字段，列名和原来的导入模板一样：${tdyExtraHeads().join('、')}。
- 私人联系方式：只在“联系人和组织”栏目用，和 app 里一样只给组员看；别的栏目填了会忽略。不要写进详细内容。
- 附件：拆分时，这一行要哪些附件（文件名，；分开）。没写的留在第一行。
- 要问的：拿不准的问题。导入后显示在那条上，并提醒原来丢资料的人（拆出来的新条目也提醒原来丢的人）。
- 版本：导出时 app 填的，不要改。导入时用它发现“导出以后有人改过”。
- 整理说明：给自己看的，不导入。`;
async function tdyExport(){const ids=(S.tdySel||[]).slice(),its=ids.map(find).filter(x=>x&&x.sec==='inbox'&&!x.del);if(!its.length)return;
  sheet('正在打包……','<p id="tdxP" class="small" style="margin:0">正在准备清单……</p>','');const say=t=>{const e=$('tdxP');if(e)e.textContent=t};
  await loadScript('vendor/xlsx.full.min.js');const day=nowStr().slice(0,10),stamp=day+'_'+nowStr().slice(11,16).replace(':','');
  const files=[],skipped=[],failed=[];let k=0;
  for(const it of its)for(const f of it.files){k++;say(`正在取附件 ${k}：${f.name}`);const n=(f.vers&&f.vers[0]&&f.vers[0].n)||0;const fn=`附件/${tdyNo(it.id).replace('.','')}_${tdySafe(f.name)}`;
    if(n>TDY_PART){skipped.push({it,f,fn});continue}
    try{const b=await vBlob(f);files.push({it,f,fn,data:new Uint8Array(await b.arrayBuffer())})}catch(e){failed.push({it,f,err:zhErr(e.message||e)})}}
  const fileNote=(it,f)=>{const s=skipped.find(x=>x.f===f);if(s)return `${f.name}（太大没放进包${f.txt?'，文字在 附件文字/ 里':''}）`;const x=failed.find(y=>y.f===f);if(x)return `${f.name}（没取到：${x.err}）`;return f.name};
  const list=[['编号','谁丢的','时间','说明','文字','链接','附件','疑似重复','版本']].concat(its.map(it=>[tdyNo(it.id),nm(it.by),it.at,(it.ex.drop&&it.ex.drop.note)||'',it.body||'',it.src||'',it.files.map(f=>fileNote(it,f)).join('；'),tdyDup(it.src,tdyKeys(it),it.id).map(x=>tdyNo(x.i.id)+' '+x.i.title).join('；'),tdyVer(it)]));
  const lib=[['编号','栏目','标题','原始网页或文件链接','案件','日期','地点']].concat(seen().filter(i=>i.id>0&&i.sec!=='inbox').map(i=>[tdyNo(i.id),SEC[i.sec].n,i.title,i.src||'',((i.ex&&i.ex.cases)||[]).map(c=>((S.cases||[]).find(x=>x.id===c)||{}).n).filter(Boolean).join('；'),i.d1||'',i.place||'']));
  const cases=[['案件','别名']].concat((S.cases||[]).map(c=>[c.n,(c.al||[]).join('、')]));
  const heads=TDY_HEAD0.concat(tdyExtraHeads(),TDY_HEAD1),wb=XLSX.utils.book_new();
  const ws=XLSX.utils.aoa_to_sheet([heads].concat(its.map(it=>heads.map(h=>h==='编号'?tdyNo(it.id):h==='版本'?tdyVer(it):''))));XLSX.utils.book_append_sheet(wb,ws,'整理结果');
  XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(TDY_DOC().split('\n').map(l=>[l])),'怎么填');
  const xl=new Uint8Array(XLSX.write(wb,{type:'array',bookType:'xlsx'}));
  const readme=`小鸟重案组 · 待整理导出（${nowStr()}，共 ${its.length} 条）

⚠ 里面有组内资料（文字、照片、附件），只给负责整理的人，不要转发，也不要发给别的 AI 或公开的地方。

文件说明
- 清单.csv：每条待整理的编号、谁丢的、时间、说明、文字、链接、附件、疑似重复、版本。
- 附件/：附件原文件，文件名前面是编号。${skipped.length?`\n- 附件文字/：太大没放进包的附件，有抽到的文字就放这里。`:''}
- 库里已有.csv：库里已经有的资料（编号、栏目、标题、链接、案件、日期、地点），用来查重、填关联和案件。
- 案件名单.csv：现有的案件和别名。
- 整理结果.xlsx：要交回的表，编号和版本已经填好；“怎么填”那页有每一列的写法。

${TDY_DOC()}
`;
  const base=[{name:'说明.txt',data:tdyU8(readme)},{name:'清单.csv',data:tdyU8(tdyCsv(list))},{name:'库里已有.csv',data:tdyU8(tdyCsv(lib))},{name:'案件名单.csv',data:tdyU8(tdyCsv(cases))},{name:'整理结果.xlsx',data:xl}]
    .concat(skipped.filter(x=>x.f.txt).map(x=>({name:`附件文字/${tdyNo(x.it.id).replace('.','')}_${tdySafe(x.f.name)}.txt`,data:tdyU8(x.f.txt)})));
  /* 分包：第 1 包放清单和表，附件按大小往后装 */
  const packs=[base.slice()];let cur=packs[0],sz=base.reduce((a,b)=>a+b.data.length,0);
  for(const f of files){if(sz+f.data.length>TDY_PART&&cur.length){cur=[];packs.push(cur);sz=0}cur.push({name:f.fn,data:f.data});sz+=f.data.length}
  const N=packs.length;say('正在打包……');
  const blobs=packs.map((p,i)=>({name:`小鸟待整理_${stamp}_${N>1?`第${i+1}包共${N}包`:'整包'}.zip`,blob:tdyZip(N>1&&i>0?[{name:`这是第${i+1}包共${N}包.txt`,data:tdyU8(`第 ${i+1} 包，共 ${N} 包。清单和整理表在第 1 包。\n⚠ 里面有组内资料，不要转发。`)}].concat(p):p)}));
  TDY_LAST=blobs;
  sheet('整包好了',`<p style="margin:0">${its.length} 条，${N>1?`分成 ${N} 包（每包不超过 28 MB）`:'一个包'}。下载后发给 AI 整理。</p>
    <div class="note" style="margin-top:8px">⚠ 包里有组内资料，只发给负责整理的对话，不要转发。</div>
    ${skipped.length?`<p class="small">${skipped.length} 个附件太大没放进包，清单里写了文件名和编号${skipped.some(x=>x.f.txt)?'，有文字的放在“附件文字”里':''}。</p>`:''}${failed.length?`<p class="small" style="color:var(--acc)">${failed.length} 个附件没取到，清单里写了。</p>`:''}
    <div class="aibtns">${blobs.map((b,i)=>`<button type="button" class="btn ${i?'ghost':'acc'}" data-tddl="${i}">下载${N>1?`第 ${i+1} 包`:''}（${size(b.blob.size)}）</button>`).join('')}</div>`,'<button class="btn ghost" id="tdxOk">关掉</button>');$('tdxOk').onclick=close}
let TDY_LAST=[];
function tdyDownload(i){const b=TDY_LAST[i];if(!b)return;saveBlob(b.name,b.blob)}

/* ---------- 导入整理结果（只给管理员） ---------- */
const tdyNum=v=>{const m=String(v||'').match(/(\d+)/);return m?+m[1]:0};
async function tdyReadFile(file){await loadScript('vendor/xlsx.full.min.js');const wb=xlDates(XLSX.read(await file.arrayBuffer(),{type:'array',cellNF:true}));
  const ws=wb.Sheets['整理结果']||wb.Sheets[wb.SheetNames[0]];const a=XLSX.utils.sheet_to_json(ws,{header:1,defval:'',raw:false});
  const hi=a.findIndex(r=>r.map(x=>nfc(x)).includes('编号'));if(hi<0)throw new Error('表里没有“编号”这一列');const H=a[hi].map(x=>nfc(x).replace(/\*$/,''));
  return a.slice(hi+1).map((r,k)=>{const o={};H.forEach((h,j)=>{if(h)o[h]=nfc(r[j])});o._ln=hi+k+2;return o}).filter(o=>o['编号']||o['标题'])}
function tdyPlanOf(rows){const out=[],seenNo={};
  for(const o of rows){const id=tdyNum(o['编号']),it=id?S.items.find(i=>i.id===id):null,act=o['处理']||'收入',secN=o['栏目'],sec=(SECS.find(s=>s.n===secN)||{}).id||(secN==='国外外地案例'?'cases':''),w=[],block=[];
    const first=!seenNo[id];seenNo[id]=(seenNo[id]||0)+1;
    if(!id)block.push('没写编号');else if(!it)block.push('找不到这个编号');else if(it.del)block.push('这条已经在回收站');else if(it.sec!=='inbox'&&!(act==='拆分'&&!first&&it.ex&&it.ex.drop))block.push('这条已经不在待整理（在「'+(SEC[it.sec]?SEC[it.sec].n:it.sec)+'」），不会导入。补旧条目以后另外做');
    /* 上次导入停在半路：原来那条整理好了，但后面拆出来的几行还没加，这次照常补上 */
    else if(it.sec!=='inbox')w.push('原来那条已经整理过了，这一行只会新加一条');
    if(!TDY_ACT.includes(act))block.push('“处理”只能写：'+TDY_ACT.join('、'));
    if(['收入','拆分'].includes(act)&&!sec)block.push(secN?'栏目“'+secN+'”不对':'没写栏目');
    let tgt=null;if(['并入','重复'].includes(act)){const t=tdyNum(o['并入到']);tgt=t?S.items.find(i=>i.id===t&&!i.del):null;if(!tgt)block.push('“并入到”找不到');else if(tgt.id===id)block.push('不能并入自己')}
    /* 上次导入到一半停了：已经拆出来的那几行，这次不再多加一条 */
    if(it&&act==='拆分'&&!first){const done=S.items.find(i=>i.ex&&i.ex.drop&&i.ex.drop.no===id&&i.title===String(o['标题']||'').slice(0,300));if(done)block.push(done.del?'这一行上次拆出来的那条在回收站，不会再加一条':'这一行上次已经拆出来了（'+tdyNo(done.id)+'），不会再加一条')}
    if(act==='拆分'&&!first)w.push('拆出来的新条目发布人记成你，正文最后会写明原来是谁丢的');else if(act!=='拆分'&&!first)block.push('同一个编号写了好几行，只有“拆分”可以这样');
    if(it&&o['版本']&&tdyVer(it)&&o['版本']!==tdyVer(it))w.push('导出以后有人改过这条，导入会盖掉那次修改');
    ['开始日期','结束日期'].forEach(h=>{if(o[h]&&!ymd(o[h]))w.push(h+'写法不对，会空着')});
    const bad=[];if(sec&&['收入','拆分'].includes(act)){const {v}=tdyFields(o,sec,it);(v.badLinks||[]).forEach(t=>bad.push('关联“'+t+'”对不上，会丢掉'));(v.badCases||[]).forEach(t=>bad.push('案件“'+t+'”对不上，会变成标签'))}
    if(act==='并入'&&it&&!String(o['详细内容']||'').trim())bad.push('详细内容空着，会把原来丢进来的话原样贴进去');
    if(o['私人联系方式']&&sec!=='contacts')w.push('私人联系方式只在「联系人和组织」里存，这里会忽略');
    out.push({o,id,it,act,sec,tgt,first,w,block,bad,chk:!block.length&&!bad.length&&!w.some(x=>/改过/.test(x))})}
  return out}
function tdyFields(o,sec,it){const m=IMAP[SEC[sec].n]||{h:{}},ex={},v={};for(const [h,k] of Object.entries(m.h)){const x=o[h];if(x==null||x==='')continue;
    if(['title','sum','body','src','place','topic'].includes(k))v[k]=x;else if(k==='d1'||k==='d2')v[k]=ymd(x);else if(k==='tags')v.tags=splitL(x);else if(k==='links')v.links=splitL(x);else if(k==='vis')v.vis=x==='公开'?'public':'group';
    else if(k==='lang')v.lang=TDY_LANG[x]||'zh';else if(k==='priv')v.priv=x;
    else if(k==='cases'){const cz=matchCases(x);v.cases=cz.ids;v.badCases=cz.unknown;if(cz.unknown.length)v.tags=[...(v.tags||[]),...cz.unknown]}else if((SEC[sec].ex||[]).some(([e])=>e===k))ex[k]=k==='done'?x==='是':(k==='due'?ymd(x):x)}
  /* 通用列：标题、正文这些各栏目名字不一样时，用通用名字补上 */
  const g={'标题':'title','一句话摘要':'sum','详细内容':'body','原始网页或文件链接':'src','地点':'place'};for(const [h,k] of Object.entries(g))if(o[h]&&v[k]==null)v[k]=o[h];
  if(o['开始日期']&&v.d1==null)v.d1=ymd(o['开始日期']);if(o['结束日期']&&v.d2==null)v.d2=ymd(o['结束日期']);if(o['标签']&&!v.tags)v.tags=splitL(o['标签']);if(o['案件']&&!v.cases){const cz=matchCases(o['案件']);v.cases=cz.ids;v.badCases=cz.unknown;if(cz.unknown.length)v.tags=[...(v.tags||[]),...cz.unknown]}
  if(o['原文语言']&&v.lang==null)v.lang=TDY_LANG[o['原文语言']]||'zh';if(o['主题']&&v.topic==null)v.topic=o['主题'];if(o['私人联系方式']&&v.priv==null&&sec==='contacts')v.priv=o['私人联系方式'];
  if(o['关联']&&!v.links)v.links=splitL(o['关联']);if(o['谁能看']&&!v.vis)v.vis=o['谁能看']==='公开'?'public':'group';
  if(v.links){const bad=[];v.links=v.links.map(t=>{const n=tdyNum(t);const x=(/^no\.?\s*\d+$/i.test(t)||/^\d+$/.test(t))?S.items.find(i=>i.id===n&&!i.del):S.items.find(i=>i.title===t&&!i.del);if(!x)bad.push(t);return x?x.id:0}).filter(Boolean);v.badLinks=bad}
  return {v,ex}}
function tdyPreview(plan){S.tdyPlan=plan;const n=plan.filter(p=>p.chk).length;
  const before=p=>p.it?`${esc(SEC[p.it.sec]?SEC[p.it.sec].n:p.it.sec)}《${esc(p.it.title)}》`:'';
  const after=p=>{const t=p.o['标题']||(p.it&&p.it.title)||'';if(p.act==='收入'||p.act==='拆分')return `${esc(SEC[p.sec]?SEC[p.sec].n:'?')}《${esc(t)}》${p.act==='拆分'&&!p.first?'（新加一条）':''}`;
    if(p.act==='并入')return p.tgt?`并进 ${esc(SEC[p.tgt.sec].n)}《${esc(p.tgt.title)}》，原来那条进回收站`:'';if(p.act==='重复')return p.tgt?`和《${esc(p.tgt.title)}》重复，原来那条进回收站`:'';if(p.act==='不收')return '进回收站';return '留在待整理，先问丢的人'};
  sheet('导入前看一眼',`<p class="small" style="margin:0 0 8px">表里 ${plan.length} 行。勾上的才会导入；导入以后可以在“待整理”页整批撤回。</p>
    <div class="tdyrows">${plan.map((p,k)=>`<label class="tdyrow${p.block.length?' bad':''}"><input type="checkbox" data-tdpk="${k}"${p.chk?' checked':''}${p.block.length?' disabled':''}><span><b>${p.id?tdyNo(p.id):'第 '+p.o._ln+' 行'}</b> · ${esc(p.act)}${p.o['要问的']?' · 有要问的':''}<br><span class="small">${before(p)} → ${after(p)}</span>${p.block.concat(p.bad||[]).map(x=>`<br><span class="aib">${esc(x)}</span>`).join('')}${p.w.map(x=>`<br><span class="aiwn">${esc(x)}</span>`).join('')}</span></label>`).join('')}</div>`,
    `<button class="btn ghost" id="tdpNo">取消</button><button class="btn acc" id="tdpGo"${n?'':' disabled'}>导入勾上的 ${n} 行</button>`);
  $('tdpNo').onclick=close;$('tdpGo').onclick=()=>tdyApply()}
const TDY_UNDO='bird82.tidyUndo';
const tdyUndoGet=()=>{try{const u=JSON.parse(localStorage.getItem(TDY_UNDO)||'null');return u&&u.n?u:null}catch(e){return null}};
async function tdyApply(){const plan=(S.tdyPlan||[]).filter(p=>p.chk&&!p.block.length);if(!plan.length)return;const b=$('tdpGo');if(b){b.disabled=true;b.textContent='正在导入……'}
  const at=nowStr(),snap={},made=[],moves=[],cids=[],touched=new Set(),err=[];let doneN=0;
  /* 撤回记录一开始就换成这一次的，每处理一行就存一次：中途关掉网页或出错，“撤回”也只撤这一次已经做了的，不会撤到上一次 */
  try{localStorage.removeItem(TDY_UNDO)}catch(e){}
  const saveU=()=>{try{localStorage.setItem(TDY_UNDO,JSON.stringify({at,n:doneN,snap,made,moves,cids}))}catch(e){}};const keep=it=>{if(!snap[it.id])snap[it.id]={row:rowOf(it),del:it.del||null,cmts:it.cmts.length,hist:it.hist.length}};
  const dropper=it=>nm(it.by),origin=it=>`待整理 ${tdyNo(it.id)}（${dropper(it)}，${String(it.at).slice(0,10)}）`;
  const moveFile=async(f,from,to)=>{const r=await sb.from('files').update({item_id:to.id}).eq('id',f.id);if(r.error)throw r.error;from.files=from.files.filter(x=>x!==f);to.files.push(f);const s=(from._files||{})[f.id];if(s){delete from._files[f.id];(to._files||(to._files={}))[f.id]=s}moves.push({fid:f.id,from:from.id,to:to.id})};
  const ask=(it,o,who)=>{if(!o['要问的'])return;const w=who||it.by;/* 同一个问题已经问过（比如同一张表导了两次），不再留第二条 */if(it.ex&&it.ex.ask===o['要问的'])return;it.ex={...it.ex,ask:o['要问的'],askWho:w};const c={by:S.me,at,t:`【整理时想问】${o['要问的']} @${nm(w)}`};cids.push(cidOf(c));it.cmts.push(c)};
  for(const p of plan){const it=p.it,o=p.o;try{
    if(p.act==='收入'||(p.act==='拆分'&&p.first)){keep(it);const {v,ex}=tdyFields(o,p.sec,it);const old=it.ex||{};
      it.sec=p.sec;it.title=(v.title||it.title).slice(0,300);if(v.sum!=null)it.sum=v.sum;if(v.body!=null&&v.body.trim())it.body=v.body;['src','place','topic','d1','d2','lang'].forEach(k=>{if(v[k]!=null)it[k]=v[k]});
      if(v.tags)it.tags=[...new Set([...(it.tags||[]),...v.tags])];if(v.links)it.links=[...new Set([...(it.links||[]),...v.links])];if(v.vis)it.vis=v.vis;
      it.ex={...ex,...(v.cases&&v.cases.length?{cases:v.cases}:{}),drop:old.drop||{},...(old.dupNot?{dupNot:old.dupNot}:{}),...(v.priv&&p.sec==='contacts'?{priv:v.priv}:{})};
      it.hist.push({by:S.me,at,w:'整理好了：从待整理放进「'+SEC[p.sec].n+'」'});ask(it,o);touched.add(it.id)}
    else if(p.act==='拆分'){const {v,ex}=tdyFields(o,p.sec,it);const n=I(p.sec,{title:(v.title||it.title).slice(0,300),sum:v.sum||'',body:((v.body||'')+'\n\n—— 由 '+anm(it.by,it)+' 丢进来（'+String(it.at).slice(0,10)+'），拆自待整理 '+tdyNo(it.id)).trim(),src:v.src||'',place:v.place||'',d1:v.d1||'',d2:v.d2||'',topic:v.topic||'',lang:v.lang||'zh',tags:v.tags||[],links:v.links||[],vis:v.vis||'group',anon:false,ex:{...ex,...(v.cases&&v.cases.length?{cases:v.cases}:{}),drop:{from:it.by,at:it.at,no:it.id},...(v.priv&&p.sec==='contacts'?{priv:v.priv}:{})},files:[],cmts:[],notes:[],hist:[],by:ME.id});
      const q=await sb.from('items').insert({...rowOf(n),author:ME.id}).select('*').single();if(q.error)throw q.error;n.id=q.data.id;n.at=fmt(q.data.created_at);n._row=rowOf(n);n._del=false;n._priv='{}';n._files={};S.items.push(n);made.push(n.id);
      if(n.ex.priv){const pr=await sb.from('item_private').upsert({item_id:n.id,data:{priv:n.ex.priv}});if(!pr.error)n._priv=JSON.stringify({priv:n.ex.priv})}
      const want=splitL(o['附件']);for(const f of it.files.filter(f=>want.includes(f.name)))await moveFile(f,it,n);ask(n,o,it.by);touched.add(n.id)}
    else if(p.act==='并入'){keep(it);keep(p.tgt);const t=p.tgt,mine=String(o['详细内容']||'').trim(),txt=mine||[it.body&&it.body.trim(),(it.ex.drop&&it.ex.drop.note)||''].filter(Boolean).join('\n');
      /* 先搬附件，搬完了再补正文：搬到一半断网，再导一次不会把同一段话补两遍 */
      for(const f of it.files.slice())await moveFile(f,it,t);
      t.body=(t.body||'')+`\n\n—— 补充，来自${origin(it)} ——\n`+txt;const ls=String(o['原始网页或文件链接']||it.src||'').split(/\n|；|;/).map(x=>x.trim()).filter(Boolean);if(ls.length)t.src=[...new Set([...String(t.src||'').split('\n').filter(Boolean),...ls])].join('\n');
      t.hist.push({by:S.me,at,w:'整理时并进了'+origin(it)});it.del={by:S.me,at};it.hist.push({by:S.me,at,w:'整理时并进了《'+t.title+'》（'+tdyNo(t.id)+'）'});touched.add(t.id)}
    else if(p.act==='重复'){keep(it);it.del={by:S.me,at};it.hist.push({by:S.me,at,w:'整理时认作重复：和《'+p.tgt.title+'》（'+tdyNo(p.tgt.id)+'）一样'})}
    else if(p.act==='不收'){keep(it);it.del={by:S.me,at};it.hist.push({by:S.me,at,w:'整理时没有收'})}
    else if(p.act==='先问'){keep(it);ask(it,o);if(!o['要问的'])p.w.push('“先问”但没写要问的')}
  }catch(e){err.push((p.id?tdyNo(p.id):'第 '+p.o._ln+' 行')+'：'+zhErr(e.message||e))}doneN++;saveU()}
  if(!Object.keys(snap).length&&!made.length)try{localStorage.removeItem(TDY_UNDO)}catch(e){}
  queueSync();close();render();
  sheet('导入好了',`<p style="margin:0">处理了 ${plan.length-err.length} 行${made.length?`，拆出来新加 ${made.length} 条`:''}。</p>${err.length?`<p class="small" style="color:var(--acc)">没成功的：<br>${err.map(esc).join('<br>')}</p>`:''}<p class="small">弄错了可以在“待整理”页点“撤回上次整理导入”。</p>`,'<button class="btn acc" id="tdOk">好的</button>');$('tdOk').onclick=close}
async function tdyUndo(){const u=tdyUndoGet();if(!u)return;
  for(const m of u.moves.slice().reverse()){const f=S.items.flatMap(i=>i.files).find(x=>x.id===m.fid),to=find(m.to),from=find(m.from);if(!f||!to||!from)continue;const r=await sb.from('files').update({item_id:from.id}).eq('id',f.id);if(r.error)continue;to.files=to.files.filter(x=>x!==f);from.files.push(f);const s=(to._files||{})[f.id];if(s){delete to._files[f.id];(from._files||(from._files={}))[f.id]=s}}
  /* 只拿掉那次导入自己留的“整理时想问”，别人后来的留言不动；已经存上的也从服务器删掉 */
  const cs=new Set(u.cids||[]);
  for(const [id,s] of Object.entries(u.snap)){const it=find(+id);if(!it)continue;putRow(it,s.row);it.del=s.del;it.cmts=it.cmts.filter(c=>{if(!(c._cid&&cs.has(c._cid)))return true;if(c.id)(S._delCmts||(S._delCmts=[])).push(c.id);return false});it.hist.push({by:S.me,at:nowStr(),w:'撤回了整理导入'})}
  for(const id of u.made){const it=find(id);if(it)it.cmts=it.cmts.filter(c=>{if(!(c._cid&&cs.has(c._cid)))return true;if(c.id)(S._delCmts||(S._delCmts=[])).push(c.id);return false})}
  for(const id of u.made){const it=find(id);if(it&&!it.del){it.del={by:S.me,at:nowStr()};it.hist.push({by:S.me,at:nowStr(),w:'撤回整理导入：拆出来的这条移到回收站'})}}
  localStorage.removeItem(TDY_UNDO);queueSync();render();toast('撤回好了')}

if(typeof document!=='undefined'){
  /* 收件箱的「照片或文件」和待整理的导入表两个选文件框：直接绑在框上，后台同步重绘把框换掉也照样能收到（见 02 的 bindFile） */
  const dpPick=fs=>{if(fs.length)dropAdd(fs)};
  const tdPick=fs=>{const f=fs[0];if(!f)return;tdyReadFile(f).then(rows=>tdyPreview(tdyPlanOf(rows))).catch(x=>toast('没读懂这个表：'+zhErr(x.message||x)))};
  if(typeof HOOK!=='undefined'&&HOOK.afterRender)HOOK.afterRender.push(()=>{bindFile($('dpIn'),dpPick);bindFile($('tdImp'),tdPick)});
  document.addEventListener('click',e=>{const b=e.target.closest('[data-dprm],#dpGo,#dpTpl,[data-tdf],[data-tdnote],[data-tdans],#tdAll,#tdExp,[data-tddl],#tdUndo,[data-addinbox]');if(!b)return;
    if(b.dataset.dprm!==undefined){dropState().files.splice(+b.dataset.dprm,1);render();return}
    if(b.id==='dpGo'){dropGo();return}
    if(b.id==='dpTpl'){dropState().files=dropState().files.filter(f=>!f._tpl);render();if(typeof importSheet==='function')importSheet();return}
    if(b.dataset.addinbox!==undefined){close();go('tidy');setTimeout(()=>{const t=$('dpT');if(t)t.focus()},80);return}
    if(b.dataset.tdf){S.tdyF=b.dataset.tdf;render();return}
    if(b.dataset.tdnote){const it=find(+b.dataset.tdnote);if(!it)return;const old=(it.ex.drop&&it.ex.drop.note)||'';sheet('补一句',`<label>说明<input type="text" id="tdN" value="${esc(old)}" style="width:100%"></label>`,'<button class="btn ghost" id="tdNno">取消</button><button class="btn acc" id="tdNok">好了</button>');$('tdNno').onclick=close;
      $('tdNok').onclick=()=>{const v=$('tdN').value.trim();it.ex={...it.ex,drop:{...(it.ex.drop||{}),note:v}};if(v&&(!old||it.title===old||/^(链接：|丢进来的资料)/.test(it.title)))it.title=v.slice(0,60);it.sum=v;queueSync();close();render()};return}
    if(b.dataset.tdans){const it=find(+b.dataset.tdans),v=($('tda-'+b.dataset.tdans)||{}).value;if(!it||!v||!v.trim())return;it.cmts.push({by:S.me,at:nowStr(),t:'回答：'+v.trim()});queueSync();render();toast('回答好了');return}
    if(b.id==='tdAll'){const all=tdyItems().map(i=>i.id),s=S.tdySel||[];S.tdySel=s.length===all.length?[]:all;render();return}
    if(b.id==='tdExp'){tdyExport().catch(x=>{close();toast('没打包成：'+zhErr(x.message||x))});return}
    if(b.dataset.tddl!==undefined){tdyDownload(+b.dataset.tddl);return}
    if(b.id==='tdUndo'){sheet('撤回上次整理导入？','<p style="margin:0">会把那次导入改过的资料改回去，拆出来的新条目移到回收站。</p>','<button class="btn ghost" id="tuNo">取消</button><button class="btn acc" id="tuGo">撤回</button>');$('tuNo').onclick=close;$('tuGo').onclick=()=>{close();tdyUndo()}}});
  document.addEventListener('input',e=>{const t=e.target;if(!t)return;if(t.id==='dpT'){if(e.isComposing)return;dropState().text=t.value;tdyLater()}else if(t.id==='dpN')dropState().note=t.value});
  document.addEventListener('compositionend',e=>{if(e.target&&e.target.id==='dpT'){dropState().text=e.target.value;tdyLater()}},true);
  document.addEventListener('change',e=>{const t=e.target;if(!t)return;
    if(t.id==='dpIn'){if(!t._fbound){dpPick([...t.files]);t.value=''}return}
    if(t.id==='dpSp'){dropState().split=t.checked;const box=$('dpDyn');if(box)box.innerHTML=dropDynHTML(box.dataset.c==='1');else render();return}
    if(t.dataset&&t.dataset.tdsel){const id=+t.dataset.tdsel,s=new Set(S.tdySel||[]);t.checked?s.add(id):s.delete(id);S.tdySel=[...s];render();return}
    if(t.id==='tdImp'){if(!t._fbound){const f=t.files[0];t.value='';if(f)tdPick([f])}return}
    if(t.dataset&&t.dataset.tdpk!==undefined){const p=S.tdyPlan[+t.dataset.tdpk];if(p)p.chk=t.checked;const n=S.tdyPlan.filter(p=>p.chk).length,g=$('tdpGo');if(g){g.textContent=`导入勾上的 ${n} 行`;g.disabled=!n}}});
  document.addEventListener('dragover',e=>{if(e.target.closest&&e.target.closest('#dropZ')){e.preventDefault();e.target.closest('#dropZ').classList.add('over')}});
  document.addEventListener('dragleave',e=>{const z=e.target.closest&&e.target.closest('#dropZ');if(z)z.classList.remove('over')});
  document.addEventListener('drop',e=>{const z=e.target.closest&&e.target.closest('#dropZ');if(!z)return;e.preventDefault();z.classList.remove('over');const fs=[...(e.dataTransfer.files||[])];if(fs.length)dropAdd(fs);else{const t=e.dataTransfer.getData('text');if(t){dropState().text=(dropState().text?dropState().text+'\n':'')+t;render()}}});
  document.addEventListener('paste',e=>{if(!(e.target&&e.target.id==='dpT'))return;const fs=[...(e.clipboardData&&e.clipboardData.files||[])];if(fs.length){e.preventDefault();dropAdd(fs)}});
}
let _tdyT=0;function tdyLater(){clearTimeout(_tdyT);_tdyT=setTimeout(()=>{const box=$('dpDyn');if(box)box.innerHTML=dropDynHTML(box.dataset.c==='1')},300)}
