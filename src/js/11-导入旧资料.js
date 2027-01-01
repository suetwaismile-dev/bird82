/* ===== 导入资料（所有组员都能用，在电脑上用；添加日期只有管理员导入时按表里的） ===== */
const IMAP={"文件整合": {"id": "files", "h": {"标题": "title", "一句话摘要": "sum", "详细内容": "body", "类别": "cat", "文件夹": "folder", "原始网页或文件链接": "src", "地点": "place", "开始日期": "d1", "结束日期": "d2", "主题": "topic", "标签": "tags", "关联": "links", "原文语言": "lang", "谁能看": "vis", "匿名发布": "anon", "附件": "files", "照片模糊人脸": "blur", "保存网页存档": "snap", "添加人": "by", "添加日期": "at", "案件": "cases"}}, "图片文字线索": {"id": "clues", "h": {"标题": "title", "一句话摘要": "sum", "详细内容": "body", "线索类型": "kind", "原始网页或文件链接": "src", "地点": "place", "开始日期": "d1", "结束日期": "d2", "主题": "topic", "标签": "tags", "关联": "links", "原文语言": "lang", "谁能看": "vis", "匿名发布": "anon", "附件": "files", "照片模糊人脸": "blur", "保存网页存档": "snap", "添加人": "by", "添加日期": "at", "案件": "cases"}}, "田野调查报告": {"id": "field", "h": {"标题": "title", "一句话摘要": "sum", "详细内容": "body", "同去组员": "people", "原始网页或文件链接": "src", "地点": "place", "开始日期": "d1", "结束日期": "d2", "主题": "topic", "标签": "tags", "关联": "links", "原文语言": "lang", "谁能看": "vis", "匿名发布": "anon", "附件": "files", "照片模糊人脸": "blur", "保存网页存档": "snap", "添加人": "by", "添加日期": "at", "案件": "cases"}}, "专栏": {"id": "cols", "h": {"标题": "title", "一句话摘要": "sum", "详细内容": "body", "原始网页或文件链接": "src", "地点": "place", "开始日期": "d1", "结束日期": "d2", "主题": "topic", "放进哪些专栏": "cols", "标签": "tags", "关联": "links", "原文语言": "lang", "谁能看": "vis", "匿名发布": "anon", "附件": "files", "照片模糊人脸": "blur", "保存网页存档": "snap", "添加人": "by", "添加日期": "at", "案件": "cases"}}, "人物整理": {"id": "people", "h": {"标题": "title", "一句话摘要": "sum", "详细内容": "body", "身份": "role", "所属机构": "org", "原始网页或文件链接": "src", "地点": "place", "开始日期": "d1", "结束日期": "d2", "标签": "tags", "关联": "links", "原文语言": "lang", "谁能看": "vis", "匿名发布": "anon", "附件": "files", "照片模糊人脸": "blur", "保存网页存档": "snap", "添加人": "by", "添加日期": "at", "案件": "cases"}}, "放生记录": {"id": "timeline", "h": {"标题": "title", "一句话摘要": "sum", "详细内容": "body", "放生地点": "site", "谁放的": "who", "动物从哪来": "from", "数量": "count", "物种": "species", "原始网页或文件链接": "src", "地点": "place", "开始日期": "d1", "结束日期": "d2", "标签": "tags", "关联": "links", "原文语言": "lang", "谁能看": "vis", "匿名发布": "anon", "附件": "files", "照片模糊人脸": "blur", "保存网页存档": "snap", "添加人": "by", "添加日期": "at", "案件": "cases"}}, "放生日历": {"id": "calendar", "h": {"标题": "title", "一句话摘要": "sum", "详细内容": "body", "地点/寺庙": "site", "重复规律": "repeat", "预计物种": "species", "原始网页或文件链接": "src", "地点": "place", "开始日期": "d1", "结束日期": "d2", "标签": "tags", "关联": "links", "原文语言": "lang", "谁能看": "vis", "匿名发布": "anon", "附件": "files", "照片模糊人脸": "blur", "保存网页存档": "snap", "添加人": "by", "添加日期": "at", "案件": "cases"}}, "物种记录": {"id": "species", "h": {"标题": "title", "一句话摘要": "sum", "详细内容": "body", "是否外来物种": "alien", "生态风险": "risk", "原始网页或文件链接": "src", "地点": "place", "开始日期": "d1", "结束日期": "d2", "标签": "tags", "关联": "links", "原文语言": "lang", "谁能看": "vis", "匿名发布": "anon", "附件": "files", "照片模糊人脸": "blur", "保存网页存档": "snap", "添加人": "by", "添加日期": "at", "案件": "cases"}}, "法律条文与划线意见": {"id": "law", "h": {"标题": "title", "一句话摘要": "sum", "法条原文": "body", "法规名称": "statute", "条款": "article", "整体修改意见": "suggest", "原始网页或文件链接": "src", "地点": "place", "开始日期": "d1", "结束日期": "d2", "标签": "tags", "关联": "links", "原文语言": "lang", "谁能看": "vis", "匿名发布": "anon", "附件": "files", "照片模糊人脸": "blur", "保存网页存档": "snap", "添加人": "by", "添加日期": "at", "案件": "cases"}}, "法律缺口": {"id": "gaps", "h": {"标题": "title", "一句话摘要": "sum", "详细内容": "body", "相关法条": "related", "原始网页或文件链接": "src", "地点": "place", "开始日期": "d1", "结束日期": "d2", "标签": "tags", "关联": "links", "原文语言": "lang", "谁能看": "vis", "匿名发布": "anon", "附件": "files", "照片模糊人脸": "blur", "保存网页存档": "snap", "添加人": "by", "添加日期": "at", "案件": "cases"}}, "国外外地案例": {"id": "cases", "h": {"标题": "title", "一句话摘要": "sum", "详细内容": "body", "地区": "region", "原始网页或文件链接": "src", "地点": "place", "开始日期": "d1", "结束日期": "d2", "标签": "tags", "关联": "links", "原文语言": "lang", "谁能看": "vis", "匿名发布": "anon", "附件": "files", "照片模糊人脸": "blur", "保存网页存档": "snap", "添加人": "by", "添加日期": "at", "案件": "cases"}}, "国内外案例": {"id": "cases", "h": {"标题": "title", "一句话摘要": "sum", "详细内容": "body", "地区": "region", "原始网页或文件链接": "src", "地点": "place", "开始日期": "d1", "结束日期": "d2", "标签": "tags", "关联": "links", "原文语言": "lang", "谁能看": "vis", "匿名发布": "anon", "附件": "files", "照片模糊人脸": "blur", "保存网页存档": "snap", "添加人": "by", "添加日期": "at", "案件": "cases"}}, "可行方案": {"id": "plans", "h": {"标题": "title", "一句话摘要": "sum", "详细内容": "body", "思路来源": "origin", "各方看法": "views", "进度": "status", "原始网页或文件链接": "src", "地点": "place", "开始日期": "d1", "结束日期": "d2", "标签": "tags", "关联": "links", "原文语言": "lang", "谁能看": "vis", "匿名发布": "anon", "附件": "files", "照片模糊人脸": "blur", "保存网页存档": "snap", "添加人": "by", "添加日期": "at", "案件": "cases"}}, "联系人和组织": {"id": "contacts", "h": {"标题": "title", "一句话摘要": "sum", "详细内容": "body", "类型": "kind", "公开联系方式": "pub", "私人联系方式": "priv", "原始网页或文件链接": "src", "地点": "place", "开始日期": "d1", "结束日期": "d2", "标签": "tags", "关联": "links", "原文语言": "lang", "谁能看": "vis", "匿名发布": "anon", "附件": "files", "照片模糊人脸": "blur", "保存网页存档": "snap", "添加人": "by", "添加日期": "at", "案件": "cases"}}, "待办事项": {"id": "todo", "h": {"标题": "title", "一句话摘要": "sum", "详细内容": "body", "负责人": "who", "截止日期": "due", "完成": "done", "原始网页或文件链接": "src", "地点": "place", "开始日期": "d1", "结束日期": "d2", "标签": "tags", "关联": "links", "原文语言": "lang", "谁能看": "vis", "匿名发布": "anon", "附件": "files", "照片模糊人脸": "blur", "保存网页存档": "snap", "添加人": "by", "添加日期": "at", "案件": "cases"}}};
const nfc=s=>String(s||'').normalize('NFC').trim();
const ymd=v=>{if(v==null||v==='')return '';if(v instanceof Date){const d=new Date(v.getTime()+43200000);return `${d.getUTCFullYear()}-${pad(d.getUTCMonth()+1)}-${pad(d.getUTCDate())}`}if(typeof v==='number'||/^\s*\d{5}(?:\.\d+)?\s*$/.test(String(v))){const n=Number(v);if(Number.isFinite(n)&&n>=20000&&n<=80000){const d=new Date(Date.UTC(1899,11,30)+Math.floor(n)*86400000);return `${d.getUTCFullYear()}-${pad(d.getUTCMonth()+1)}-${pad(d.getUTCDate())}`}}const m=String(v).match(/(\d{4})[-/.年](\d{1,2})[-/.月](\d{1,2})/);if(!m)return '';/* 2 月 31 日、13 月这种不存在的日子不收 */const mo=+m[2],d=+m[3],t=new Date(Date.UTC(+m[1],mo-1,d));return t.getUTCMonth()===mo-1&&t.getUTCDate()===d?`${m[1]}-${pad(mo)}-${pad(d)}`:''};
/* 表里的日期格：直接按 Excel 存的天数换成“年-月-日”，不经过手机/电脑的时区（上海、香港时区以前会早一天） */
function xlDates(wb){const d1904=!!(wb.Workbook&&wb.Workbook.WBProps&&wb.Workbook.WBProps.date1904);
  for(const n of wb.SheetNames){const ws=wb.Sheets[n];if(!ws)continue;for(const k of Object.keys(ws)){if(k[0]==='!')continue;const c=ws[k];
    if(c&&c.t==='n'&&c.z&&XLSX.SSF.is_date(c.z)){const p=XLSX.SSF.parse_date_code(c.v,{date1904:d1904});if(p&&p.y>1900){c.t='s';c.v=`${p.y}-${pad(p.m)}-${pad(p.d)}`;delete c.w}}}}
  return wb}
const splitL=v=>nfc(v).split(/[；;\n]+/).map(x=>x.trim()).filter(Boolean);
function parseFiles(v){return splitL(v).map(x=>{const m=x.match(/^(.*?)\s*[（(]([^）)]*)[）)]\s*$/);return m?{name:m[1].trim(),cap:m[2].trim()}:{name:x,cap:''}})}
/* 导入模板：换新版时改这里，文件名带日期，旧的网址也换成新内容，缓存不会给旧版 */
const IM_TPL={file:'templates/import-template-2027-01-02-v1.xlsx',name:'小鸟重案组_资料导入模板_2027-01-02.xlsx'};
function importSheet(){
  if(!ME||!member()){toast('只有组员能导入');return}
  if(IMPORT.running||IMPORT.doneLog){progSheet();return}
  sheet('导入资料',`<p style="margin:0">用整理好的导入表，一次把资料放进来。每个组员都能用，发布人记成你自己。</p>${matchMedia('(max-width:700px)').matches||('ontouchstart' in window&&!matchMedia('(pointer:fine)').matches)?'<div class="note">在手机上可以先下载模板、看说明；填表和导入请用电脑，手机上选不了文件夹，大表也容易卡住。</div>':''}
  <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><a class="btn ghost" href="${IM_TPL.file}" download="${IM_TPL.name}">下载AI模版</a><span class="small">第一次用先看下面的说明</span></div>
  <div class="small" style="margin:4px 0 6px">让 AI 整理资料：下载《小鸟重案组_资料导入模板》（需查重时一并导出《小鸟重案组_全库目录》），一起发给任意 AI 说明需求即可。</div>
  <details class="note"><summary><b>怎么填、怎么导</b></summary>
  <p style="margin:8px 0 0">下载AI模版（人手填也行），只有标题必填，出问题会转手动输入，同文件导入不会重复。附件找不到的，核对时可以在下拉框手动选。</p>
  <p style="margin:8px 0 0">导入前先点“先核对数量”：红字是表里要改的地方（选项、日期、案件、关联写错，漏了标题，列名被改等），改好再导入。直接点“开始导入”也会先核对一次。导错了，导完可以把这次新加的一起移到回收站。</p>
  </details>
  <div id="imDrop" style="border:2px dashed var(--line);border-radius:14px;padding:16px;text-align:center;margin:10px 0"><b>把导入表和附件一起拖到这里</b><div class="small">文件、文件夹都可以，混在一起也行。会自动认出哪个是导入表，其他的当附件。</div>
    <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin-top:8px"><button type="button" class="btn lineb" id="imPickF">选文件</button><button type="button" class="btn ghost" id="imPickD">选文件夹</button><button type="button" class="btn ghost" id="imClr" hidden>清空重选</button></div>
    <input type="file" id="imFs" multiple hidden><input type="file" id="imD" webkitdirectory multiple hidden>
    <div id="imSel" class="small" style="margin-top:8px"></div></div>
  <div class="small">每条都是“只给组内”（表里写了“公开”的除外），发布人写你${ADMIN.includes(S.me)?'，添加日期按表里的':'；表里的“添加人”“添加日期”只有管理员导入时才算，你导入会用今天'}。标题和栏目都一样的条目已经在 app 里的会跳过，所以同一张表导两次也不会重复。超过 100 MB 的附件先不传，导完会列出来。</div>
  <div id="imProg"></div><div id="imOut" class="small" style="white-space:pre-wrap"></div><div id="imEx"></div>`,'<button class="btn ghost" id="imNo">关闭</button><button class="btn ghost" id="imChk">先核对数量</button><button class="btn acc" id="imGo">开始导入</button>');
  $('imNo').onclick=()=>{if(IMPORT.running){IMPORT.cancel=true;$('imNo').textContent='正在停下…';$('imNo').disabled=true;return}close()};
  const ST={picks:{},rows:null,files:null};
  /* 选进来的所有文件放在一起；自动认出导入表（用模版格式的 .xlsx），其余都是附件 */
  const POOL=[],seenK=new Set();let TABLE=null;
  const addFiles=async fs=>{for(const f of fs){const k=(f.webkitRelativePath||f.name)+'|'+f.size;if(seenK.has(k)||junk(f))continue;seenK.add(k);POOL.push(f)}await detect()};
  const isBook=async f=>{if(!/\.xlsx$/i.test(f.name))return false;try{await loadScript('vendor/xlsx.full.min.js');const wb=XLSX.read(await f.arrayBuffer(),{type:'array',bookSheets:true});return wb.SheetNames.filter(n=>IMAP[nfc(n)]).length>=2}catch{return false}};
  const detect=async()=>{$('imSel').textContent='正在看选了什么……';TABLE=null;const cand=POOL.filter(f=>/\.xlsx$/i.test(f.name)).sort((a,b)=>(!!a.webkitRelativePath-!!b.webkitRelativePath)||(/导入/.test(b.name)-/导入/.test(a.name)));
    for(const f of cand){if(await isBook(f)){TABLE=f;break}}
    const n=POOL.length-(TABLE?1:0);$('imClr').hidden=!POOL.length;
    $('imSel').innerHTML=POOL.length?(TABLE?`导入表：<b>${esc(TABLE.name)}</b>`:'<span style="color:var(--acc)">还没认出导入表：要用“下载AI模版”格式的 .xlsx</span>')+`；附件 ${n} 个`:''};
  const pickFiles=()=>POOL.filter(f=>f!==TABLE);
  $('imPickF').onclick=()=>$('imFs').click();$('imPickD').onclick=()=>$('imD').click();
  $('imFs').onchange=e=>{addFiles([...e.target.files]);e.target.value=''};$('imD').onchange=e=>{addFiles([...e.target.files]);e.target.value=''};
  $('imClr').onclick=()=>{POOL.length=0;seenK.clear();TABLE=null;ST.rows=null;$('imOut').textContent='';$('imEx').innerHTML='';detect()};
  const dz=$('imDrop');dz.ondragover=e=>{e.preventDefault();dz.style.borderColor='var(--acc)'};dz.ondragleave=()=>{dz.style.borderColor=''};
  dz.ondrop=async e=>{e.preventDefault();dz.style.borderColor='';const items=[...(e.dataTransfer.items||[])].map(it=>it.webkitGetAsEntry&&it.webkitGetAsEntry()).filter(Boolean);
    if(!items.length){addFiles([...e.dataTransfer.files]);return}const out=[];
    const walk=async ent=>{if(ent.isFile){const f=await new Promise((res,rej)=>ent.file(res,rej));const rel=ent.fullPath.replace(/^\//,'');if(rel.includes('/'))Object.defineProperty(f,'webkitRelativePath',{value:rel});out.push(f)}
      else if(ent.isDirectory){const rd=ent.createReader();for(;;){const batch=await new Promise((res,rej)=>rd.readEntries(res,rej));if(!batch.length)break;for(const x of batch)await walk(x)}}};
    $('imSel').textContent='正在读拖进来的文件……';for(const it of items)await walk(it);addFiles(out)};
  const draw=()=>{const M=buildMatch(ST.rows,ST.files,ST.picks);ST.M=M;
    $('imOut').textContent='只核对，还没导入：\n'+cmpText(ST.rows,M);const wn=imWarn(ST.rows,M);
    $('imOut').insertAdjacentHTML('beforeend',wn.length?`<div class="imwarn"><b>导入前请看（${wn.length} 条）：</b>${wn.map(x=>`<div class="${x.red?'aib':'small'}">${esc(x.t)}</div>`).join('')}</div>`:'');
    $('imEx').innerHTML=(M.missing.length?`<div class="sec" style="margin-top:10px">表里写了、但没自动找到的附件（${M.missing.length} 个）：可以在右边手动选对应的文件</div>`+M.missing.map(n=>`<label style="display:grid;gap:4px;margin-top:6px"><span class="small">${esc(n)}</span><select data-pk="${esc(n)}"><option value="">（先不配）</option><option value="-2">不要这个附件</option>${M.sugg[n].map(i=>`<option value="${i}">${esc(M.use[i].webkitRelativePath||M.use[i].name)}</option>`).join('')}<optgroup label="选的全部附件">${M.use.map((f,i)=>`<option value="${i}">${esc(f.webkitRelativePath||f.name)}</option>`).join('')}</optgroup></select></label>`).join(''):'')
      +(M.extra.length?`<div class="sec" style="margin-top:10px">选的附件里有、表里没写到（${M.extra.length} 个）</div><div class="small" style="white-space:pre-wrap">${M.extra.map(f=>'· '+esc(f.webkitRelativePath||f.name)).join('\n')}</div><div class="small">配对好以后还剩下的，导完可以一键各自导成新资料。</div>`:'')
      +(M.ignored.length?`<div class="small" style="margin-top:8px">“帮助理解的聊天记录”里的 ${M.ignored.length} 张图片按你之前说的不导入。</div>`:'');
    Object.entries(ST.picks).forEach(([n,v])=>{const el=[...$('imEx').querySelectorAll('select')].find(x=>x.dataset.pk===n);if(el)el.value=String(v)})};
  $('imChk').onclick=async()=>{const xf=TABLE;if(!xf){toast('还没认出导入表：把用模版填好的 .xlsx 也一起选进来');return}const files=pickFiles();
    try{ST.rows=await parseBook(xf);ST.rowsFor=xf;ST.files=files;ST.picks={};draw()}catch(e){$('imOut').textContent=zhErr(e.message||String(e))}};
  $('shB').onchange=(e=>{const t=e.target;if(t.dataset&&t.dataset.pk!==undefined){if(t.value==='')delete ST.picks[t.dataset.pk];else ST.picks[t.dataset.pk]=+t.value;draw()}});
  const go1=async()=>{
    const xf=TABLE;if(!xf){toast('还没认出导入表：把用模版填好的 .xlsx 也一起选进来');return}
    const files=pickFiles();
    const log=t=>{IMPORT.log=t;const o=$('imOut');if(o)o.textContent=t};$('imGo').disabled=true;$('imChk').disabled=true;IMPORT.running=true;IMPORT.doneLog=null;clearInterval(IMPORT.tick);IMPORT.tick=setInterval(pillUI,700);$('imNo').textContent='取消';$('imGo').textContent='缩小，先看别的';$('imGo').disabled=false;$('imGo').onclick=()=>{close();pillUI()};$('imProg').scrollIntoView({block:'start'});pillUI();
    let extra=[];try{extra=await runImport(xf,log,files,ST.picks)}catch(e){progUI(null);log('导入停下了：'+zhErr(e.message||e)+'\n已经导入的不会丢，修好问题再导一次会接着补。')}
    IMPORT.running=false;IMPORT.extra=extra;clearInterval(IMPORT.tick);progUI(null);/* 导完了：去掉“还在导入”那行 */
    if($('imOut')&&$('imChk')){showExtra(extra);if(IMPORT.made&&IMPORT.made.length&&$('imEx')){$('imEx').insertAdjacentHTML('afterbegin',`<div style="margin-top:10px"><button type="button" class="btn ghost" id="imTrash">导错了？这次新加的 ${IMPORT.made.length} 条移到回收站</button></div>`);$('imTrash').onclick=imTrash}$('imNo').textContent='关闭';$('imNo').disabled=false;$('imChk').disabled=false;$('imGo').disabled=false;$('imGo').textContent=IMPORT.failed?'重试没成功的':'再导一次';$('imGo').onclick=go1;IMPORT.doneLog=null}
    else{IMPORT.doneLog=IMPORT.log;toast(IMPORT.failed?'导入停了，有些没成功，点右下角看看':'导入好了！')}
    pillUI();reload()};
  /* 第一次点“开始导入”：没核对过就先核对；有要看的提醒就先停在这里，再点一次才真的导入 */
  /* 核对过以后又补拖了附件、换了表：重新核对一次再导 */
  const sigOf=(xf,fs)=>[xf&&xf.name,xf&&xf.size,xf&&xf.lastModified,...fs.map(f=>(f.webkitRelativePath||f.name)+':'+f.size)].join('|');
  const go0=async()=>{const xf=TABLE;if(!xf){toast('还没认出导入表：把用模版填好的 .xlsx 也一起选进来');return}
    const fs=pickFiles(),sig=sigOf(xf,fs);
    if(ST.okFor!==sig){try{if(ST.rowsFor!==xf)ST.rows=await parseBook(xf);ST.files=fs;ST.rowsFor=xf;draw()}catch(e){$('imOut').textContent=zhErr(e.message||String(e));return}
      ST.okFor=sig;if(imWarn(ST.rows,ST.M).some(x=>x.red)){$('imGo').textContent='看过了，开始导入';const w=document.querySelector('.imwarn');if(w)w.scrollIntoView({block:'center'});return}}
    go1()};
  $('imGo').onclick=go0;
}
async function parseBook(xf){
  await loadScript('vendor/xlsx.full.min.js');
  const wb=xlDates(XLSX.read(await xf.arrayBuffer(),{type:'array',cellNF:true}));
  const rows=[],meta={otherSheets:[],badHeads:[],noTitle:[],samples:0};
  /* 模板里本来就有的说明页，不算多出来的表 */
  const KNOWN=['先看这里','给AI的说明','允许值','自检','怎么填','成员名单','案件名单'];
  wb.SheetNames.forEach(n=>{if(!IMAP[nfc(n)]&&!KNOWN.includes(nfc(n)))meta.otherSheets.push(nfc(n))});
  for(const [sn,m] of Object.entries(IMAP)){const ws=wb.Sheets[sn];if(!ws||!SEC[m.id])continue;
    const a=XLSX.utils.sheet_to_json(ws,{header:1,defval:'',raw:true});const raw=(a[1]||[]).map(h=>nfc(h).replace(/\*$/,''));const H=raw.map(h=>m.h[h]||'');
    raw.forEach((h,j)=>{if(h&&!m.h[h]&&a.slice(4).some(r=>nfc(r[j])))meta.badHeads.push(`「${sn}」的“${h}”`)});
    for(let r=4;r<a.length;r++){const o={};H.forEach((k,j)=>{if(k)o[k]=a[r][j]});const t=nfc(o.title);
      if(!t){if((a[r]||[]).some(x=>nfc(x)))meta.noTitle.push(`「${sn}」第 ${r+1} 行`);continue}
      if(t.startsWith('【示例】')){meta.samples++;continue}
      rows.push({sec:m.id,o,sn,ln:r+1})}}
  rows.meta=meta;
  rows.caseList=readCaseSheet(wb);
  if(!rows.length&&!rows.caseList.length)throw new Error('表里没找到要导入的行，确认选的是整理好的导入表');
  return rows}
/* 案件名单页（可选）：名称 / 别名 / 说明，一行一个案件。别名用顿号隔开 */
function readCaseSheet(wb){const ws=wb.Sheets['案件名单'];if(!ws)return [];const a=XLSX.utils.sheet_to_json(ws,{header:1,defval:'',raw:false});
  const hr=a.slice(0,5).findIndex(r=>r.some(c=>nfc(c).replace(/\*$/,'')==='名称'));if(hr<0)return [];const H=a[hr].map(c=>nfc(c).replace(/\*$/,''));
  const ci=k=>H.indexOf(k),out=[];
  for(let r=hr+1;r<a.length;r++){const n=nfc(a[r][ci('名称')]);if(!n||n.startsWith('【示例】')||/^（|^\(/.test(n))continue;out.push({n,al:splitCase(ci('别名')>=0?a[r][ci('别名')]:''),note:ci('说明')>=0?nfc(a[r][ci('说明')]):''})}
  return out}
const splitCase=v=>nfc(v).split(/[、；;，,\n]+/).map(x=>x.trim()).filter(Boolean);
/* 把案件名单合进全组的案件：名字或别名已经有的，补上新别名；没有的就新建 */
function mergeCases(list){let add=0,upd=0;S.cases=S.cases||[];
  for(const c of list){const names=[c.n,...c.al];let hit=S.cases.find(x=>caseNames(x).some(y=>names.includes(y)));
    if(hit){const al=[...new Set([...(hit.al||[]),...names.filter(y=>!caseNames(hit).includes(y))])];if(al.length!==(hit.al||[]).length){S.cases=S.cases.map(x=>x===hit?{...x,al}:x);upd++}}
    else{S.cases=[...S.cases,{id:Math.max(0,...S.cases.map(x=>x.id))+1,n:c.n,al:c.al.filter(y=>y!==c.n),...(c.note?{note:c.note}:{})}];add++}}
  return {add,upd}}
/* 资料里写的案件名对上全组的案件（名字或别名都行）；对不上的不偷偷建案件，先当标签，导入结果里列出来 */
function matchCases(v){const ids=[],unknown=[];for(const n of splitCase(v)){const c=(S.cases||[]).find(x=>caseNames(x).includes(n));if(c){if(!ids.includes(c.id))ids.push(c.id)}else unknown.push(n)}return {ids,unknown}}
const junk=f=>/^(\.|~\$)|^(Thumbs\.db|desktop\.ini)$/i.test(f.name);
function cmpText(rows,M){return `表里 ${rows.length} 条，写到的附件 ${M.names.length} 个；选的附件 ${M.use.length+M.ignored.length} 个。\n自动配上：${M.map.size} 个；${M.already&&M.already.length?`已经在 app 里（以前导过，不用再选）：${M.already.length} 个；`:''}没配上：${M.missing.length} 个；选了但表里没写到：${M.extra.length} 个`+(M.ignored.length?`；按你说的不导入：${M.ignored.length} 个。`:'。')}
async function runImport(xf,log,files,picks){const BEFORE=new Set(S.items.map(i=>i.id));
  /* 撤回按钮只认这一次新加的：一开始就清空，每加成功一条马上记下。中途出错停下，也不会指到上一次导入的条目 */
  IMPORT.made=[];IMPORT.failed=0;
  const rows=await parseBook(xf);const M=buildMatch(rows,files||[],picks||{});
  const LANG={'英文':'en','日文':'ja','其他外文':'other'};
  let caseMsg='';if(rows.caseList&&rows.caseList.length){if(!S.casesOK){caseMsg='案件名单页没导进去：案件名单暂时存不了，请告诉管理员。'}else{const r=mergeCases(rows.caseList);progUI({phase:'正在合并案件名单……'});log('正在合并案件名单……');try{await listSave(LISTS.cases)}catch(e){caseMsg='案件名单没存上：'+zhErr(e.message||e)+'。'}if(!caseMsg)caseMsg=`案件名单：新建 ${r.add} 个案件，给已有的 ${r.upd} 个补了别名。`}}
  const caseUnknown=new Map();let caseFilled=0;
  let done=0,skip=0,added=0,stopped=false;const missing=[],big=[],failed=[],made=[];IMPORT.cancel=false;
  const P={phase:'',i:0,n:rows.length,fi:0,fn:[...M.map.values()].reduce((a,v)=>a+v.length,0),cur:'',pct:null};const upd=()=>progUI(P);
  for(const [k,{sec,o}] of rows.entries()){
    const title=nfc(o.title).slice(0,300);
    if(IMPORT.cancel){stopped=true;break}
    P.i=k+1;P.cur='';P.pct=null;upd();log(`正在导入：${title}`);
    let n=S.items.find(i=>i.sec===sec&&i.title===title&&!i.del);
    const cz=o.cases?matchCases(o.cases):{ids:[],unknown:[]};cz.unknown.forEach(x=>caseUnknown.set(x,(caseUnknown.get(x)||0)+1));
    /* 已经导过的：不重复加，只把这次写的案件补上 */
    if(n){skip++;const old=(n.ex&&n.ex.cases)||[],nw=[...new Set([...old,...cz.ids])];if(nw.length>old.length){n.ex={...n.ex,cases:nw};n.hist.push({by:S.me,at:nowStr(),w:'导入时补上了案件'});caseFilled++}}else{
    const ex={};(SEC[sec].ex||[]).forEach(([x])=>{const v=o[x];if(v!==undefined&&v!=='')ex[x]=x==='done'?nfc(v)==='是':(x==='due'?ymd(v):nfc(v))});
    if(cz.ids.length)ex.cases=cz.ids;
    const cols=sec==='cols'?splitL(o.cols):[];cols.forEach(c=>{if(!S.colList.includes(c))S.colList.push(c)});
    n=I(sec,{title,sum:nfc(o.sum),body:String(o.body||''),src:nfc(o.src),place:nfc(o.place),d1:ymd(o.d1),d2:ymd(o.d2),topic:nfc(o.topic),tags:[...new Set([...splitL(o.tags),...cz.unknown])],cols,links:[],lang:LANG[nfc(o.lang)]||'zh',vis:nfc(o.vis)==='公开'?'public':'group',anon:nfc(o.anon)==='是',ex,files:[],cmts:[],notes:[],hist:[],by:ME.id});
    const at=ADMIN.includes(ME.id)?ymd(o.at):'',row={...rowOf(n),author:ME.id};if(at)row.created_at=at+'T12:00:00+08:00';
    let r=await sb.from('items').insert(row).select('*').single();
    if(r.error&&at){delete row.created_at;r=await sb.from('items').insert(row).select('*').single()}
    if(r.error){failed.push(title+'：'+zhErr(r.error.message));continue}
    n.id=r.data.id;n.at=fmt(r.data.created_at);n._row=rowOf(n);n._del=false;n._priv='{}';n._files={};
    if(n.ex.priv){const p=await sb.from('item_private').upsert({item_id:n.id,data:{priv:n.ex.priv}});if(!p.error)n._priv=JSON.stringify({priv:n.ex.priv})}
    S.items.push(n);made.push([n,o]);IMPORT.made.push(n.id);done++}
    const isNew=made.length&&made[made.length-1][0]===n;
    for(const f of parseFiles(o.files)){
      if(/^https?:\/\//i.test(f.name)){continue}
      const cand=M.map.get(f.name);if(!cand){if(!(M.already||[]).includes(f.name))missing.push(`${title} → ${f.name}`);continue}
      for(const file of cand){if(IMPORT.cancel){stopped=true;break}
      if(n.sec==='files'&&!(n.ex&&n.ex.folder)&&file.webkitRelativePath){const d=file.webkitRelativePath.split('/').slice(0,-1).map(nfc).filter(Boolean);if(d.length){n.ex={...(n.ex||{}),folder:d.join('/')};queueSync()}}
      if(n.files.some(x=>nfc(x.name)===nfc(file.name))){P.fi++;continue}
      if(file.size>100*1024*1024){big.push(`${file.name}（${size(file.size)}）`);continue}
      P.fi++;P.cur=file.name;P.pct=0;upd();log(`正在导入：${title}`);
      try{const isImg=/^image\//.test(file.type);const u=await uploadFile(n.id,file,isImg,v=>{P.pct=v;upd()});
        const fr={name:nfc(file.name),cap:f.cap,clean:false,blur:false,vers:[{...u,at:nowStr(),by:ME.id}],_src:file};
        const q=await sb.from('files').insert({item_id:n.id,...fileRow(fr)}).select('id').single();if(q.error)throw q.error;fr.id=q.data.id;n.files.push(fr);(n._files||(n._files={}))[fr.id]=JSON.stringify(fileRow(fr));if(!isNew)added++}
      catch(e){failed.push(`${title} 的附件 ${file.name}：${zhErr(e.message||e)}`)}}
      if(stopped)break}
    if(stopped)break}
  /* 关联：按标题连起来 */
  const byTitle={};seen().forEach(i=>{byTitle[i.title]=i.id});
  for(const [n,o] of made){const ids=splitL(o.links).map(t=>byTitle[t]).filter(x=>x&&x!==n.id);if(ids.length){n.links=ids;const r=await sb.from('items').update({links:ids}).eq('id',n.id);if(!r.error)n._row=rowOf(n)}}
  try{await listSave(LISTS.colList)}catch(e){console.error(e)}
  progUI(null);render();
  if(caseFilled){P.phase=`正在把补上的案件存进去（${caseFilled} 条），可能要一两分钟……`;progUI(P);log(P.phase);try{await runSync()}catch(e){console.error(e)}P.phase='';progUI(null)}
  log((stopped?`已经停下。到停下为止：新加 ${done} 条，已有的 ${skip} 条`:`导入好了：新加 ${done} 条，已有的 ${skip} 条`)+(added?`，给已有的补传了 ${added} 个附件`:'')+`。\n\n`+(caseMsg?caseMsg+`\n`:'')+(caseFilled?`给已经导过的 ${caseFilled} 条补上了案件。\n`:'')+(caseUnknown.size?`案件名单里没有的名字（先放进了标签，管理员在“案件”页加上以后会自动算进去）：${[...caseUnknown].map(([n,k])=>n+(k>1?'（'+k+' 条）':'')).join('、')}\n`:'')+`\n`+cmpText(rows,M)+`\n\n`+(missing.length?`\n\n选的附件里没找到的（${missing.length} 个）：\n`+missing.join('\n'):'')+(big.length?`\n\n太大先没传的附件（${big.length} 个）：\n`+big.join('\n'):'')+(failed.length?`\n\n没成功的（${failed.length} 个）：\n`+failed.join('\n'):''));
  IMPORT.made=made.map(([n])=>n.id);IMPORT.failed=failed.length;setTimeout(textWorker,500);return stopped?[]:M.extra;
}
const IMPORT={cancel:false,running:false,failed:0,made:[]};
/* 导入前的提醒：可能重复、案件和关联对不上、组员填了添加人/添加日期 */
const IM_OPT={vis:['谁能看',['只给组内','公开']],anon:['匿名发布',['是','否']],lang:['原文语言',['中文','英文','日文','其他外文']],done:['完成',['是','否']],alien:['是否外来物种',['是','否','不确定']],topic:['主题',TOPICS]};
function imWarn(rows,M){const out=[],adm=ADMIN.includes(S.me),inTable=new Set(rows.map(r=>nfc(r.o.title)));let atN=0;const meta=rows.meta||{},seenT=new Set();
  (meta.otherSheets||[]).forEach(n=>out.push({red:1,t:`表里多了一页「${n}」，app 不认识，这一页不会导入`}));
  (meta.badHeads||[]).forEach(h=>out.push({red:1,t:`${h}这一列 app 不认识（可能列名被改了），这一列不会导入`}));
  (meta.noTitle||[]).forEach(x=>out.push({red:1,t:`${x}有内容但没写标题，不会导入`}));
  if(meta.samples)out.push({t:`有 ${meta.samples} 行以“【示例】”开头，不会导入`});
  for(const {sec,o} of rows){const t=nfc(o.title).slice(0,300),tag=`《${t}》`;
    const k2=sec+'\u0000'+t;if(seenT.has(k2)){out.push({red:1,t:tag+'：同一栏目里写了两次，只会导第一条'});continue}seenT.add(k2);
    /* 已经有的条目：其他列都不会改，只补案件，所以只查案件对不对得上 */
    if(S.items.some(i=>i.sec===sec&&i.title===t&&!i.del)){out.push({t:tag+'：这个栏目已经有一样标题的条目，会跳过（只补案件）'});if(o.cases)matchCases(o.cases).unknown.forEach(x=>out.push({red:1,t:`${tag}：案件“${x}”对不上，会先放进标签`}));continue}
    for(const [k,[h,ok]] of Object.entries(IM_OPT)){const v=nfc(o[k]);if(v&&!ok.includes(v))out.push({red:1,t:`${tag}：“${h}”写了“${v}”，只能写 ${ok.join('／')}`})}
    [['d1','开始日期'],['d2','结束日期'],['at','添加日期'],['due','截止日期']].forEach(([k,h])=>{const v=o[k];if(v!=null&&nfc(v)&&!ymd(v))out.push({red:1,t:/\d{4}[-/.年]\d{1,2}[-/.月]\d{1,2}/.test(nfc(v))?`${tag}：“${h}”写的“${nfc(v)}”这一天不存在，会空着`:`${tag}：“${h}”写成“${nfc(v)}”认不出，会空着（写成 2026-12-13）`})});
    [['tags','标签'],['cols','放进哪些专栏'],['kind','类型'],['links','关联']].forEach(([k,h])=>{const v=nfc(o[k]);if(!v)return;/* 关联整串正好是一条资料的标题（标题里本来就有顿号、逗号），不算分错 */if(k==='links'&&(inTable.has(v)||S.items.some(i=>i.title===v&&!i.del)))return;if(/[、，,]/.test(v)&&!/[；;]/.test(v))out.push({red:1,t:`${tag}：“${h}”像是用顿号或逗号分开的，请用中文分号；分开`})});
    if(o.count!=null&&nfc(o.count)&&!/^\d+(\.\d+)?$/.test(nfc(o.count)))out.push({red:1,t:`${tag}：“数量”写成“${nfc(o.count)}”，只写数字，单位写在“物种”里`});
    if(o.repeat&&typeof parseRepeat==='function'){const pr=parseRepeat(nfc(o.repeat));if(pr.unknown.length)out.push({red:1,t:`${tag}：“重复规律”里“${pr.unknown.join('、')}”认不出，app 算不出日期`})}
    if(typeof dupFor!=='function'){const u=nfc(o.src).split(/\s+/)[0];if(/^https?:\/\//.test(u)){const d=S.items.find(i=>i.sec===sec&&!i.del&&String(i.src||'').split(/\s+/).includes(u));if(d)out.push({red:1,t:`${tag}：可能和已有的《${d.title}》（No.${String(d.id).padStart(4,'0')}）重复，网页链接一样`})}}
    if(typeof dupFor==='function'){const pf=parseFiles(o.files).map(f=>({name:f.name,file:((M&&M.map.get(f.name))||[])[0]}));dupFor(sec,{title:t,src:nfc(o.src)},pf).slice(0,2).forEach(c=>out.push({red:1,t:`${tag}：可能和已有的《${c.i.title}》（${SEC[c.i.sec]?SEC[c.i.sec].n:''} · No.${String(c.i.id).padStart(4,'0')}）重复，${c.why.join('、')}`}))}
    if(o.cases){const cz=matchCases(o.cases);cz.unknown.forEach(x=>out.push({red:1,t:`${tag}：案件“${x}”对不上，会先放进标签`}))}
    splitL(o.links).forEach(x=>{if(!inTable.has(x)&&!S.items.some(i=>i.title===x&&!i.del))out.push({red:1,t:`${tag}：关联“${x}”对不上，会丢掉`})});
    if(!adm&&((o.at!=null&&o.at!=='')||(o.by!=null&&o.by!=='')))atN++}
  if(atN)out.push({t:`有 ${atN} 行填了“添加人”或“添加日期”：只有管理员导入时才按表里的，你导入时发布人写你、日期用今天。`});
  /* 同一个问题出现在很多行：并成一条，列出前几行的标题 */
  const grp=new Map(),res=[];for(const x of out){const m=x.t.match(/^(《.*?》)：(.*)$/);if(!m){res.push(x);continue}const k=m[2];if(!grp.has(k)){grp.set(k,{red:x.red,ts:[]});res.push({key:k})}grp.get(k).ts.push(m[1])}
  return res.map(x=>{if(!x.key)return x;const g=grp.get(x.key);return {red:g.red,t:g.ts.length>3?`${g.ts.length} 行：${x.key}（${g.ts.slice(0,3).join('')}等）`:`${g.ts.join('')}：${x.key}`}})}
/* 一次误导很多条：这次导入新加的条目，导入的人可以一起移到回收站（发布人是自己，所以有权限） */
async function imTrash(){const ids=(IMPORT.made||[]).filter(id=>{const i=find(id);return i&&!i.del});if(!ids.length){toast('这次导入的已经都不在了');return}
  sheet('这次导入的移到回收站？',`<p style="margin:0">把这次导入新加的 ${ids.length} 条移到回收站。30 天内可以在回收站恢复。以前就有、这次只补了案件的条目不动。</p>`,'<button class="btn ghost" id="imtNo">先不要</button><button class="btn acc" id="imtGo">移到回收站</button>');
  $('imtNo').onclick=close;$('imtGo').onclick=()=>{const at=nowStr();for(const id of ids){const i=find(id);if(i&&!i.del){i.del={by:S.me,at};i.hist.push({by:S.me,at,w:'撤回导入：移到回收站'})}}
    IMPORT.made=[];IMPORT.doneLog=null;pillUI();queueSync();render();close();toast(`移到回收站了：${ids.length} 条`)}}

function showExtra(extra){
  const box=$('imEx');if(!box)return;
  if(!extra||!extra.length){box.innerHTML='';return}
  box.innerHTML=`<div class="note" style="margin-top:8px">选的附件里还有 ${extra.length} 个表里没写到。要的话可以把它们各自导成一条新资料：放进“文件整合”，标题用文件名，所在文件夹名当标签（是主题名的就当主题），只给组内。<div style="margin-top:8px"><button class="btn acc" type="button" id="imExGo">把这 ${extra.length} 个也导进来</button></div></div>`;
  $('imExGo').onclick=async()=>{const b=$('imExGo');b.disabled=true;let ok=0;const bad=[];
    for(const [k,file] of extra.entries()){b.textContent=`导入中 ${k+1}/${extra.length}……`;
      const path=(file.webkitRelativePath||file.name).split('/');const dirs=path.slice(1,-1);const title=nfc(file.name).replace(/\.[^.]+$/,'').slice(0,300);
      const topic=dirs.map(nfc).find(d=>TOPICS.includes(d))||'';
      try{const n=I('files',{title,sum:'',body:'',topic,tags:dirs.map(nfc).filter(d=>d&&d!==topic),cols:[],links:[],lang:'zh',vis:'group',anon:false,ex:{folder:path.slice(0,-1).map(nfc).join('/')},files:[],cmts:[],notes:[],hist:[],by:ME.id});
        await insertItem(n);if(file.size<=100*1024*1024){const isImg=/^image\//.test(file.type);const u=await uploadFile(n.id,file,isImg);const fr={name:nfc(file.name),cap:'',clean:false,blur:false,_src:file,vers:[{...u,at:nowStr(),by:ME.id}]};const q=await insOne('files',{item_id:n.id,...fileRow(fr)},fr,'id');if(q.error)throw q.error;fr.id=q.data.id;n.files=[fr];(n._files||(n._files={}))[fr.id]=JSON.stringify(fileRow(fr))}else bad.push(file.name+'（超过 100 MB，只建了条目没传文件）');
        S.items.push(n);ok++}catch(e){bad.push(file.name+'：'+zhErr(e.message||e))}}
    render();queueSync();box.innerHTML=`<div class="note" style="margin-top:8px">多出来的文件导进来了 ${ok} 个，在“文件整合”里。${bad.length?'<br>没成功的：<br>'+bad.map(esc).join('<br>'):''}</div>`};
}

function progUI(p){IMPORT.P=p;pillUI();const el=$('imProg');if(!el)return;if(!p){el.innerHTML=IMPORT.running?'<div class="note" style="margin-top:6px">还在导入，进度在下面这行字里。导入中请别关这个窗口，也别刷新。</div>':'';return}
  if(p.phase){el.innerHTML=`<div class="note" style="margin-top:6px"><b>${esc(p.phase)}</b><div class="small">导入中请别关这个窗口，也别刷新。</div></div>`;return}
  const bar=(v,t)=>`<div style="height:8px;border-radius:9px;background:var(--soft);overflow:hidden;border:1px solid var(--line)"><div style="height:100%;width:${t?Math.round(v/t*100):0}%;background:var(--acc);transition:width .2s"></div></div>`;
  el.innerHTML=`<div class="note" style="display:grid;gap:6px;margin-top:6px"><div><b>资料</b> 第 ${p.i} / ${p.n} 条</div>${bar(p.i,p.n)}<div><b>附件</b> 第 ${p.fi} / ${p.fn} 个${p.cur?`：${esc(p.cur)}${p.pct!=null?`（${Math.round(p.pct*100)}%）`:''}`:''}</div>${bar(p.fi-1+(p.pct||0),p.fn)}<div class="small">导入中请别关这个窗口，也别刷新。</div></div>`}

function pillUI(){let el=document.getElementById('imPill');
  const sh=$('sheet'),panelOpen=sh&&sh.classList&&sh.classList.contains&&sh.classList.contains('on')&&document.getElementById('imProg');
  if((!IMPORT.running&&!IMPORT.doneLog)||panelOpen){if(el)el.remove();return}
  if(!el){el=document.createElement('div');el.id='imPill';el.style.cssText='position:fixed;left:50%;transform:translateX(-50%);bottom:calc(76px + env(safe-area-inset-bottom,0px));z-index:8;display:flex;gap:8px;align-items:center;background:var(--sea);color:var(--sideink);border:1px solid var(--line);border-radius:999px;padding:6px 8px 6px 14px;box-shadow:0 8px 24px rgba(0,0,0,.25);font-size:14px;max-width:calc(100vw - 24px)';document.body.appendChild(el);
    el.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.pa==='open')progSheet();if(b.dataset.pa==='stop'){IMPORT.cancel=true;b.textContent='正在停…';b.disabled=true}if(b.dataset.pa==='x'){IMPORT.doneLog=null;pillUI()}})}
  const p=IMPORT.P;
  el.innerHTML=IMPORT.running?`<span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">导入中 ${p&&p.phase?'正在保存……':p?`${p.i}/${p.n} 条 · 附件 ${p.fi}/${p.fn}${p.pct!=null?` ${Math.round(p.pct*100)}%`:''}`:'……'}</span><button class="btn ghost" data-pa="open" style="padding:4px 10px">展开</button><button class="btn ghost" data-pa="stop" style="padding:4px 10px">${IMPORT.cancel?'正在停…':'取消'}</button>`
    :`<span>${IMPORT.failed?'导入停了，有些没成功':'导入好了'}</span><button class="btn ghost" data-pa="open" style="padding:4px 10px">看结果</button><button class="btn ghost" data-pa="x" style="padding:4px 10px" aria-label="关掉提示">×</button>`}
function progSheet(){
  sheet('导入资料',`<div id="imProg"></div><div id="imOut" class="small" style="white-space:pre-wrap">${esc(IMPORT.running?(IMPORT.log||''):(IMPORT.doneLog||''))}</div><div id="imEx"></div>`,
  IMPORT.running?'<button class="btn ghost" id="imStop">取消</button><button class="btn acc" id="imMin">缩小，先看别的</button>':(IMPORT.made&&IMPORT.made.length?`<button class="btn ghost" id="imTrash">这次新加的 ${IMPORT.made.length} 条移到回收站</button>`:'')+'<button class="btn ghost" id="imAgain">再导一次</button><button class="btn acc" id="imDone">好了</button>');
  if(IMPORT.running){progUI(IMPORT.P);$('imStop').onclick=()=>{IMPORT.cancel=true;$('imStop').textContent='正在停下…';$('imStop').disabled=true};$('imMin').onclick=()=>{close();pillUI()}}
  else{showExtra(IMPORT.extra);if($('imTrash'))$('imTrash').onclick=imTrash;$('imDone').onclick=()=>{IMPORT.doneLog=null;pillUI();close()};$('imAgain').onclick=()=>{IMPORT.doneLog=null;pillUI();importSheet()}}}
addEventListener('beforeunload',e=>{if(IMPORT.running||UPLOADING.n>0){e.preventDefault();e.returnValue=''}});
