/* ===== 附件全文：在浏览器里把 PDF、Word、表格的字抽出来，存进附件记录，全局搜索能搜到 ===== */
const TXT_MAX=120000;
const extOf=n=>(String(n).match(/\.([A-Za-z0-9]{1,8})$/)?.[1]||'').toLowerCase();
async function unzipFiles(buf,want){const dv=new DataView(buf),u8=new Uint8Array(buf);let e=-1;for(let i=u8.length-22;i>=Math.max(0,u8.length-66000);i--)if(dv.getUint32(i,true)===0x06054b50){e=i;break}if(e<0)throw new Error('不是 zip');
  const n=dv.getUint16(e+10,true);let p=dv.getUint32(e+16,true);const out=[];const td=new TextDecoder();
  for(let k=0;k<n;k++){if(dv.getUint32(p,true)!==0x02014b50)break;const meth=dv.getUint16(p+10,true),csz=dv.getUint32(p+20,true),nl=dv.getUint16(p+28,true),xl=dv.getUint16(p+30,true),cl=dv.getUint16(p+32,true),lo=dv.getUint32(p+42,true),name=td.decode(u8.subarray(p+46,p+46+nl));p+=46+nl+xl+cl;
    if(!want(name))continue;const ln=dv.getUint16(lo+26,true),lx=dv.getUint16(lo+28,true),st=lo+30+ln+lx,data=u8.subarray(st,st+csz);let raw;
    if(meth===0)raw=data;else if(meth===8){const ds=new DecompressionStream('deflate-raw');raw=new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(ds)).arrayBuffer())}else continue;
    out.push([name,td.decode(raw)])}
  return out}
const xmlText=(x,para)=>x.replace(new RegExp(`</(${para})>`,'g'),'\n').replace(/<[^>]+>/g,'').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/&amp;/g,'&');
async function extractText(blob,name){
  const ext=extOf(name);
  if(/^(jpg|jpeg|png|gif|webp|heic|heif|bmp|tif|tiff)$/.test(ext))return {st:'image',txt:''};
  if(/^(txt|md|csv|tsv|json|html|htm|xml|srt|vtt)$/.test(ext)){let t=await blob.text();if(/^html?$/.test(ext))t=t.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi,'').replace(/<[^>]+>/g,' ');return {st:'ok',txt:t}}
  if(ext==='docx'){const f=await unzipFiles(await blob.arrayBuffer(),n=>/^word\/(document|footnotes|endnotes)\.xml$/.test(n));return {st:'ok',txt:f.map(([,x])=>xmlText(x,'w:p')).join('\n')}}
  if(ext==='pptx'){const f=await unzipFiles(await blob.arrayBuffer(),n=>/^ppt\/slides\/slide\d+\.xml$/.test(n));f.sort((a,b)=>parseInt(a[0].match(/\d+/))-parseInt(b[0].match(/\d+/)));return {st:'ok',txt:f.map(([,x])=>xmlText(x,'a:p')).join('\n')}}
  if(/^(xlsx|xls|ods)$/.test(ext)){await loadScript('vendor/xlsx.full.min.js');const wb=XLSX.read(await blob.arrayBuffer(),{type:'array'});return {st:'ok',txt:wb.SheetNames.map(n=>n+'\n'+XLSX.utils.sheet_to_csv(wb.Sheets[n])).join('\n\n')}}
  if(ext==='pdf'){await loadScript('vendor/pdfjs/pdf.min.js');const L=window.pdfjsLib;L.GlobalWorkerOptions.workerSrc='vendor/pdfjs/pdf.worker.min.js';
    const doc=await L.getDocument({data:new Uint8Array(await blob.arrayBuffer()),cMapUrl:'vendor/pdfjs/cmaps/',cMapPacked:true}).promise;let t='',len=0;
    for(let i=1;i<=doc.numPages&&len<TXT_MAX;i++){const c=await (await doc.getPage(i)).getTextContent();const s=c.items.map(x=>x.str+(x.hasEOL?'\n':'')).join('');t+=s+'\n';len+=s.length}
    const real=t.replace(/\s+/g,'').length;return {st:real<Math.max(30,doc.numPages*15)?'scan':'ok',txt:real<30?'':t}}
  return {st:'none',txt:''}}
const TXTQ={busy:false};
async function textWorker(){if(TXTQ.busy||!ME)return;TXTQ.busy=true;
  try{for(const it of S.items)for(const f of it.files){if(!f._src||!f.id||f.txtst)continue;
    try{const r=await extractText(f._src,f.name);f.txt=r.txt.slice(0,TXT_MAX);f.txtst=r.st;const u=await sb.from('files').update({txt:f.txt,txtst:f.txtst}).eq('id',f.id);if(u.error)throw u.error}catch(e){console.error(e);f.txtst=f.txtst||'err'}
    delete f._src}}
  finally{TXTQ.busy=false}}
async function backfillText(){
  const todo=[];for(const it of S.items)for(const f of it.files)if(f.id&&!f.txtst&&f.vers[0]?.a&&/^(pdf|docx|pptx|xlsx|xls|csv|txt|md|html|htm|json)$/.test(extOf(f.name)))todo.push(f);
  if(!todo.length){toast('旧附件都处理过了');return}
  let ok=0,scan=0,bad=0;for(const [k,f] of todo.entries()){toast(`正在读旧附件里的字：${k+1}/${todo.length}`);
    try{const r=await fetch(`${CFG.url}/functions/v1/files?raw=${f.vers[0].a}`,{headers:hdr()});if(!r.ok)throw new Error('下载失败 '+r.status);
      const x=await extractText(await r.blob(),f.name);f.txt=x.txt.slice(0,TXT_MAX);f.txtst=x.st;const u=await sb.from('files').update({txt:f.txt,txtst:f.txtst}).eq('id',f.id);if(u.error)throw u.error;x.st==='scan'?scan++:ok++}
    catch(e){console.error(e);bad++}}
  render();toast(`旧附件处理完了：${ok} 个能搜全文${scan?`，${scan} 个是扫描版搜不到`:''}${bad?`，${bad} 个没读成功`:''}`)}
document.addEventListener('click',e=>{const t=e.target.closest('#txtFill');if(t){t.disabled=true;backfillText().finally(()=>{t.disabled=false})}});

HOOK.backup.push(()=>(ADMIN.includes(S.me)?`<section class="place" style="margin-top:16px"><h2 style="margin:0">附件全文搜索</h2><div class="small">新上传的 PDF、Word、PPT、表格，会自动把里面的字存下来，全局搜索能搜到。之前导入的旧附件要点一次下面的按钮补上（扫描版 PDF 和图片里的字读不出来，会标出来）。</div><div><button class="btn acc" type="button" id="txtFill">给旧附件补全文</button></div></section>`:''));
/* 法律缺口对照表导出（正式版直接下载） */
gapExport=async function(kind){const d=gapTableData(),base='法律缺口对照表-'+today();
  if(kind==='excel'){await loadScript('vendor/xlsx.full.min.js');const wb=XLSX.utils.book_new(),ws=XLSX.utils.aoa_to_sheet(d);ws['!cols']=[{wch:30},{wch:50},{wch:40},{wch:40},{wch:30}];XLSX.utils.book_append_sheet(wb,ws,'对照表');XLSX.writeFile(wb,base+'.xlsx');return}
  const tb='<table border="1" cellspacing="0" cellpadding="4">'+d.map((r,i)=>'<tr>'+r.map(c=>`<${i?'td':'th'}>${esc(c).replace(/\n/g,'<br>')}</${i?'td':'th'}>`).join('')+'</tr>').join('')+'</table>';
  saveBlob(base+'.doc',new Blob(['\ufeff'+docHTML('法律缺口对照表','<h1>法律缺口对照表</h1><p>导出日期：'+today()+'</p>'+tb)],{type:'application/msword'}))};
/* 用量提示：管理员在“设置”里看；快满时在顶部提醒 */
const LIM={db:500*1024*1024,repo:1024*1024*1024};
let USAGE=(()=>{try{return JSON.parse(localStorage.getItem('bird82_usage')||'null')}catch{return null}})();
const fmtB=b=>b==null?'—':b>=1024**3?(b/1024**3).toFixed(2)+' GB':b>=1024**2?(b/1024**2).toFixed(1)+' MB':Math.max(1,Math.round(b/1024))+' KB';
async function fetchUsage(){const isA=ME&&ADMIN.includes(ME.id);if(!isA)return;
  const out={at:Date.now()};
  try{const {data,error}=await sb.rpc('db_usage');if(error)throw error;out.db=data}catch(e){out.dbErr=/db_usage/.test(String(e.message||e))?'sql':'err'}
  try{const r=await fetch(`${CFG.url}/functions/v1/files?usage=1`,{headers:hdr()});const j=await r.json().catch(()=>({}));if(!r.ok||j.error)throw new Error(j.error||r.status);out.gh=j}catch(e){out.ghErr='fn'}
  USAGE=out;try{localStorage.setItem('bird82_usage',JSON.stringify(out))}catch{}render()}
function usageWarn(){if(!USAGE||!ME||!ADMIN.includes(ME.id))return [];const w=[];
  if(USAGE.db&&USAGE.db.db>LIM.db*0.8)w.push(`数据库用了 ${fmtB(USAGE.db.db)}，免费额度是 500 MB`);
  if(USAGE.gh&&USAGE.gh.repoKB!=null&&USAGE.gh.repoKB*1024>LIM.repo*0.8)w.push(`备份仓库本身已经 ${fmtB(USAGE.gh.repoKB*1024)}，GitHub 建议在 1 GB 以内`);
  return w}
const uBar=(v,max)=>{const p=Math.min(100,Math.round(v/max*100));return `<div style="height:8px;border-radius:4px;background:var(--line);overflow:hidden;margin:4px 0"><div style="height:100%;width:${p}%;background:${p>=80?'var(--acc)':'var(--mut)'}"></div></div>`};
HOOK.settings.push(()=>{const isA=ME&&ADMIN.includes(ME.id);if(!isA)return '';const U=USAGE;
  const dbRow=U&&U.db?`<div><b>数据库</b>（文字、留言、划线、修改记录）：${fmtB(U.db.db)} / 500 MB${uBar(U.db.db,LIM.db)}<span class="small">${U.db.items} 条资料、${U.db.files} 个附件记录、${U.db.members} 个组员</span></div>`:U&&U.dbErr==='sql'?'<div class="small">数据库用量：要先在 Supabase 跑「SQL_要跑的全部」第 7 段。</div>':'';
  const g=U&&U.gh;const ghRow=g?`<div style="margin-top:10px"><b>附件</b>（存在私密仓库的 Release 里）：${g.files} 个文件，共 ${fmtB(g.bytes)}${g.snaps?`，其中网页存档 ${g.snaps} 份`:''}<div class="small">总量不限，单个文件不能超过 2 GB。GitHub 规定每批最多 1000 个文件，这一批已有 ${g.lastRelease} 个，满了会自动开下一批（现在共 ${g.releases} 批）。</div></div>
    <div style="margin-top:10px"><b>备份仓库本身</b>（每天的备份）：${fmtB((g.repoKB||0)*1024)} / 建议 1 GB 以内${uBar((g.repoKB||0)*1024,LIM.repo)}</div>`:U&&U.ghErr?'<div class="small" style="margin-top:10px">附件用量：要先把 files 函数换成最新版并 Deploy。</div>':'';
  return `<section class="place" style="margin-top:16px"><h2 style="margin:0">用量（只有管理员看得到）</h2>
  ${U?dbRow+ghRow+`<div class="small" style="margin-top:10px">每月流量（免费 5 GB）在 Supabase 后台的 Usage 页面看。上次查看：${new Date(U.at).toLocaleString('zh-CN')}</div>`:'<div class="small">还没查过。</div>'}
  <div><button class="btn lineb" id="usageGo" style="margin-top:8px">现在查一下</button></div></section>`});
document.addEventListener('click',e=>{const t=e.target.closest('#usageGo,#usageX');if(!t)return;if(t.id==='usageGo'){t.textContent='查询中…';t.disabled=true;fetchUsage()}else{try{localStorage.setItem('bird82_usage_hide',String(USAGE&&USAGE.at))}catch{};render()}});
function usageAfter(){const w=usageWarn(),old=document.getElementById('usagebar');if(!w.length||localStorage.getItem('bird82_usage_hide')===String(USAGE&&USAGE.at)){old&&old.remove();return}
  const main=document.querySelector('main');if(!main)return;const h=`<div id="usagebar" class="zz" style="margin-bottom:12px">⚠ ${w.map(esc).join('；')}。可以去“设置”里看详细用量，或者清理回收站和大文件。<button class="btn ghost" id="usageX" style="margin-left:8px">知道了</button></div>`;
  if(old)old.outerHTML=h;else main.insertAdjacentHTML('afterbegin',h)}
HOOK.afterRender.push(usageAfter);
setTimeout(()=>{if(ME&&ADMIN.includes(ME.id)&&(!USAGE||Date.now()-USAGE.at>864e5))fetchUsage()},8000);
