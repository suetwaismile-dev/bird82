/* 划线 */
let pend=null;
function checkSel(){
  const b=$('hlBtn'),sel=getSelection();
  if(!member()||!sel.rangeCount||sel.isCollapsed){b.style.display='none';return}
  const r=sel.getRangeAt(0),box=r.commonAncestorContainer.nodeType===1?r.commonAncestorContainer.closest('[data-body]'):r.commonAncestorContainer.parentElement?.closest('[data-body]');
  if(!box){b.style.display='none';return}
  const pre=document.createRange();pre.selectNodeContents(box);pre.setEnd(r.startContainer,r.startOffset);
  const s=pre.toString().length,q=r.toString();if(!q.trim()){b.style.display='none';return}
  pend={id:+box.dataset.body,f:box.dataset.f||'body',s,e:s+q.length,q};
  const rc=r.getBoundingClientRect();
  b.style.display='block';b.style.left=Math.max(8,Math.min(innerWidth-150,rc.left))+'px';b.style.top=(rc.bottom+8>innerHeight-60?rc.top-52:rc.bottom+8)+'px';
}
document.addEventListener('toggle',e=>{const d=e.target;if(d&&d.dataset&&d.dataset.fk!==undefined&&!(S.q||'').trim())(S.fdOpen||(S.fdOpen={}))[d.dataset.fk]=d.open},true);
let st;document.addEventListener('selectionchange',()=>{clearTimeout(st);st=setTimeout(checkSel,250)});
$('hlBtn').addEventListener('mousedown',e=>e.preventDefault());
$('hlBtn').onclick=()=>{
  if(!pend)return;const p=pend,it=find(p.id);$('hlBtn').style.display='none';
  sheet('划线写备注',`<div class="note"><q>${esc(p.q)}</q></div>
  <label>类型<select id="nK"><option>备注</option><option>修改意见</option><option>疑问</option></select></label>
  <label>写点什么<textarea id="nT" rows="4"></textarea></label>`,`<button class="btn ghost" id="nC">取消</button><button class="btn acc" id="nOk">保存</button>`);
  $('nC').onclick=close;
  $('nOk').onclick=()=>{const t=$('nT').value.trim();if(!t){toast('空白卷宗不收哦，写点内容再保存');return}
    const at=nowStr();it.notes.push({id:S.nextId++,f:p.f,s:p.s,e:p.e,q:p.q,by:S.me,at,k:$('nK').value,t,rep:[]});S.hideHL=false;close();getSelection().removeAllRanges();render();toast('划线备注已保存，大家都能看到并回复')};
};

document.addEventListener('click',e=>{
  if(e.target.closest('#acct,[data-login]')){acctSheet();return}
  const mk=e.target.closest('mark[data-note]');
  if(mk){const [i,n]=mk.dataset.note.split(':'),el=$('note-'+i+'-'+n);if(el){el.scrollIntoView({block:'center'});el.classList.add('flash');setTimeout(()=>el.classList.remove('flash'),1500)}return}
  const cut=e.target.closest('[data-cut]');
  if(cut&&member()){const [a,b]=cut.dataset.cut.split('-').map(Number),A=find(a),B=find(b);if(!A||!B){toast('这条资料已经不在了');return}sheet('剪断这根红线？',`<p style="margin:0">《${esc(A.title)}》和《${esc(B.title)}》之间的关联会去掉，两边的“相关资料”里也不再显示。</p>`,'<button class="btn ghost" id="cNo">留着</button><button class="btn acc" id="cYes">剪断</button>');$('cNo').onclick=close;$('cYes').onclick=()=>{A.links=A.links.filter(x=>x!==b);B.links=B.links.filter(x=>x!==a);A.hist.push({by:S.me,at:nowStr(),w:'在线索板上剪断和《'+B.title+'》的红线'});close();render();toast('咔嚓，红线剪断了')};return}
  const pn=e.target.closest('[data-pin]');
  if(pn&&!e.target.closest('button')&&S.page==='board'&&S.bmode==='link'&&member()){const id=+pn.dataset.pin;if(!S.bpick){S.bpick=id;render()}else if(S.bpick===id){S.bpick=0;render()}else{bLinkPair(S.bpick,id);S.bpick=0;render()}return}
  const t=e.target.closest('button');if(!t)return;
  if(t.dataset.del){const it=find(t.dataset.del);if(!canMng(it)){toast('只有发布人和管理员能删除这条');return}sheet('删除这条？',`<p style="margin:0">《${esc(it.title)}》会放进回收站，30 天内你（如果是你发的）和管理员都能恢复。</p>`,'<button class="btn ghost" id="dNo">取消</button><button class="btn acc" id="dYes">移到回收站</button>');$('dNo').onclick=close;$('dYes').onclick=()=>{const at=nowStr();it.del={by:S.me,at};it.hist.push({by:S.me,at,w:'移到回收站'});delete S.sel[it.id];close();render();toast('已送进证物暂存室，30 天内能捞回来')};return}
  if(t.dataset.undel){const it=find(t.dataset.undel);it.del=null;it.hist.push({by:S.me,at:nowStr(),w:'从回收站恢复'});(S.undone||(S.undone=[])).unshift(it.id);render();toast('已恢复，回到「'+SEC[it.sec].n+'」了，点上面的“去看看”就能跳过去');return}
  if(t.dataset.goitem){gotoItem(find(t.dataset.goitem));return}
  if(t.dataset.purge){const it=find(t.dataset.purge);sheet('彻底删除？',`<p style="margin:0">《${esc(it.title)}》会从 app 里彻底删掉，不能在回收站恢复了。之前的每日备份里还留着。</p>`,'<button class="btn ghost" id="pNo">取消</button><button class="btn acc" id="pYes">彻底删除</button>');$('pNo').onclick=close;$('pYes').onclick=()=>{S._purge.push(it.id);S.items=S.items.filter(i=>i!==it);close();render();save();toast('已彻底删除')};return}
  if(t.dataset.tview){const it=find(t.dataset.tview);sheet('回收站里的内容',`<p style="margin:0"><b>${esc(it.title)}</b></p><div class="small">${esc(SEC[it.sec].n)} · ${esc(author(it))} 添加于 ${esc(it.at)}</div>${it.sum?`<p style="margin:0">${esc(it.sum)}</p>`:''}${it.body?`<div class="txt note">${esc(it.body)}</div>`:''}${it.files.length?`<div class="small">附件：${it.files.map(f=>esc(f.name)).join('、')}</div>`:''}`,`<button class="btn ghost" id="tvX">关闭</button><button class="btn acc" data-undel="${it.id}" id="tvR">恢复</button>`);$('tvX').onclick=close;$('tvR').onclick=()=>close();return}
  if(t.dataset.tr){const id=+t.dataset.tr,it=find(id);if(!it)return;const runTr=()=>{S.tr[id]=true;it.tr='翻译中……';render();translate(it).then(x=>{if(!x){it.tr='';S.tr[id]=false;render();toast('没翻译出来，稍后再试');return}it.tr=x;render()},err=>{it.tr='';S.tr[id]=false;render();toast(err?.message||'翻译服务连不上，稍后再试')})};if(S.tr[id]){S.tr[id]=false;render();return}if(it.tr){S.tr[id]=true;render();return}if(it.vis!=='public'){sheet('用外部服务翻译？','<p style="margin:0">这条资料是「只给组内」的。点翻译会把摘要和正文发给免费的第三方机器翻译接口（MyMemory，可能留存公开语料）。</p><p class="small" style="margin:8px 0 0">如果里面有受访者信息、访谈原话或敏感内容，请不要用这个按钮；公开论文、法规原文等可以放心翻译。</p>','<button class="btn ghost" id="trNo">取消</button><button class="btn acc" id="trGo">不含敏感信息，翻译</button>');$('trNo').onclick=close;$('trGo').onclick=()=>{close();runTr()};return}runTr();return}
  if(t.id==='rCopy'){clip(reportText()).then(()=>toast('已复制，可以粘贴到 Word'),()=>toast('这个浏览器不让复制'));return}
  if(t.id==='rWord'&&S.ratt&&repFiles(report().its).length){repZip(t);return}
  if(t.id==='rWord'){try{saveBlob(S.rtitle+'.docx',reportDocx());toast('Word 文件下载好了，每条资料都有脚注')}catch(e){console.error(e);toast('生成 Word 出错：'+(e.message||e))}return}
  if(t.id==='rClear'){S.sel={};render();return}
  if(t.dataset.blk){S.fold[t.dataset.blk]=!S.fold[t.dataset.blk];render();return}
  if(t.id==='bMove'||t.id==='bLink'){S.bmode=t.id==='bMove'?'move':'link';S.bpick=0;render();return}
  if(t.id==='bZi'||t.id==='bZo'){S.bz=Math.min(1.5,Math.max(.4,+(S.bz+(t.id==='bZi'?.1:-.1)).toFixed(2)));render();return}
  if(t.id==='bFit'){const w=$('board').clientWidth||800;S.bz=Math.max(.4,Math.min(1,+(w/BW).toFixed(2)));render();return}
  if(t.id==='bAdd'||t.id==='bAdd2'){const bd=curBoard();sheet('钉哪些资料上来？',`<input id="bQ" type="search" placeholder="搜标题、地点、标签" style="width:100%;margin-bottom:8px"><div class="pick" id="bList"></div>`,'<button class="btn acc" id="bDone">好了</button>');
    const draw=()=>{const q=($('bQ').value||'').trim().toLowerCase(),on=new Set(bd.on),rs=seen().filter(i=>!q||[i.title,i.place,i.sum,(i.tags||[]).join(' '),SEC[i.sec].n].join(' ').toLowerCase().includes(q)).slice(0,80);$('bList').innerHTML=rs.length?rs.map(i=>`<button data-bon="${i.id}" aria-pressed="${on.has(i.id)}"${on.has(i.id)?' style="border-color:var(--acc)"':''}><b>${on.has(i.id)?'✓ ':''}${esc(i.title)}</b><span>${esc(SEC[i.sec].n)}${i.place?' · '+esc(i.place):''}${(()=>{const n=i.links.length+seen().filter(x=>x.links.includes(i.id)).length;return n?' · 有 '+n+' 条关联':''})()}</span></button>`).join(''):'<p class="small">没找到。</p>'};
    draw();$('bQ').oninput=draw;$('shB').onclick=e=>{const b=e.target.closest('[data-bon]');if(!b)return;const id=+b.dataset.bon,k=bd.on.indexOf(id);k<0?bd.on.push(id):bd.on.splice(k,1);draw();save()};$('bDone').onclick=()=>{close();render()};return}
  if(t.dataset.boff){const bd=curBoard(),id=+t.dataset.boff;bd.on=bd.on.filter(x=>x!==id);render();save();toast('拿下来了，资料本身和红线都还在');return}
  if(t.dataset.bsel){S.bcur=+t.dataset.bsel;S.bpick=0;render();save();return}
  if(t.id==='bNew'||t.id==='bRen'){const isNew=t.id==='bNew',bd=curBoard();sheet(isNew?'新开一块板':'给这块板改名',`<input id="bN" type="text" style="width:100%" maxlength="20" placeholder="比如：龙华寺" value="${isNew?'':esc(bd.n)}">`,'<button class="btn acc" id="bNok">好</button>');$('bNok').onclick=()=>{const n=$('bN').value.trim()||'新板';if(isNew){const id=-Date.now();S.boards.push({id,n,by:S.me,on:[],pos:{},_new:true,_keep:true});S.bcur=id}else bd.n=n;close();render();save()};return}
  if(t.id==='bDel'){const bd=curBoard();sheet('删掉这块板？',`<p style="margin:0">「${esc(bd.n)}」这块板会删掉。板上的资料和红线（关联）都不会删。</p>`,'<button class="btn" id="bDx">算了</button><button class="btn acc" id="bDok">删掉</button>');$('bDx').onclick=close;$('bDok').onclick=()=>{if(bd.id>0)(S._delBoards||(S._delBoards=[])).push(bd.id);S.boards=S.boards.filter(b=>b.id!==bd.id);S.bcur=S.boards[0].id;close();render();save()};return}
  if(t.dataset.theme){const k=t.dataset.theme;(S.th||(S.th={}))[S.me]=k;if(k==='custom'){S.cust=S.cust||{};S.cust[S.me]=Object.assign({},CUST0,S.cust[S.me])}render();save();toast(k==='custom'?'调色盘打开了，挑你喜欢的颜色':'换上「'+THEMES[k].n+'」了');return}
  if(t.dataset.ccreset){S.cust[S.me]=Object.assign({},CUST0);render();save();toast('颜色恢复成默认了');return}
  if(t.dataset.mode){(S.mode||(S.mode={}))[S.me]=t.dataset.mode;render();return}
  if(t.dataset.p){if(t.dataset.maptl)S.mapMode='tl';go(t.dataset.p);return}
  if(t.dataset.addto){close();form(t.dataset.addto,null);return}
  if(t.id==='fab'||t.id==='fab2'){if(t.id==='fab'&&SEC[S.page])form(S.page,null);else sheet('添加到哪里？',`<div class="pick"><button data-addinbox="1" class="pickin"><b>丢进待整理</b><span>不用选栏目，链接、照片、文件、一段话都行，以后有人整理</span></button>${BLOCKS.map((b,bi)=>`<h3>${b}</h3>`+SECS.filter(s=>s.b===bi).map(s=>`<button data-addto="${s.id}"><b>${s.n}</b><span>${s.d}</span></button>`).join('')).join('')}</div>`,'');return}
  if(t.dataset.goto){gotoItem(find(t.dataset.goto));return}
  if(t.dataset.fadd!==undefined){e.preventDefault();S._preFolder=t.dataset.fadd;form('files',null);S._preFolder='';return}
  if(t.dataset.stby){S.stBy=t.dataset.stby;S.stAll=false;render();return}
  if(t.dataset.stall){S.stAll=!S.stAll;render();return}
  if(t.dataset.gapx){gapExport(t.dataset.gapx);return}
  if(t.dataset.case){S.caseId=+t.dataset.case;S.caseSec='';render();scrollTo(0,0);return}
  if(t.id==='caseBack'){S.caseId=0;render();return}
  if(t.id==='caseNew'){caseEdit(null);return}
  if(t.dataset.caseedit){caseEdit((S.cases||[]).find(x=>x.id===+t.dataset.caseedit));return}
  if(t.dataset.casesec!==undefined){S.caseSec=t.dataset.casesec;render();return}
  if(t.id==='caseRep'){const c=(S.cases||[]).find(x=>x.id===S.caseId);if(!c)return;S.sel={};caseItems(c).forEach(([it])=>S.sel[it.id]=true);go('report');return}
  if(t.dataset.cite){const it=find(t.dataset.cite),c=citeOf(it)+(it.src?`（来源：${it.src}）`:'');clip(c).then(()=>toast('引用已复制，去粘贴吧'),()=>sheet('复制这段引用',`<textarea rows="6" style="width:100%" readonly>${esc(c)}</textarea>`,''));return}
  if(t.dataset.lawall){lawSearch(S.q);return}
  if(t.dataset.lawq){const [,f]=LAWQ[t.dataset.lawq];window.open(f((S.q||'').trim()),'_blank','noopener');return}
  if(t.dataset.snapnow){snapPage(find(t.dataset.snapnow));return}
  if(t.dataset.snap){const it=find(t.dataset.snap),sn=it.snap;sheet('网页存档',`<p style="margin:0"><b>${esc(sn.title||it.title)}</b></p><p class="small" style="margin:0">原网页：${/^https?:\/\/[^\s]+$/i.test(String(sn.url||it.src||'').trim())?`<a href="${esc(String(sn.url||it.src).trim())}" target="_blank" rel="noopener noreferrer">${esc(sn.url||it.src)}</a>`:`<span>${esc(sn.url||it.src)}</span>`}<br>存于 ${esc(sn.at)}</p><div id="snapBox" class="small" style="border:1px solid var(--line);border-radius:10px;overflow:hidden;min-height:120px">打开存档中……</div>`,'<button class="btn" id="snapDl">下载存档</button><button class="btn acc" id="shX2">关闭</button>');$('shX2').onclick=close;let html='';const box=$('snapBox');snapHTML(sn.a).then(h=>{html=h;box.innerHTML='';const f=document.createElement('iframe');f.setAttribute('sandbox','allow-popups allow-popups-to-escape-sandbox');f.setAttribute('referrerpolicy','no-referrer');f.style.cssText='width:100%;height:60vh;border:0;background:#fff';f.srcdoc=h;box.appendChild(f)},e=>{box.innerHTML=`<p style="margin:8px">${esc(e.message||e)}</p>${sn.text?`<div style="margin:8px;white-space:pre-wrap">${esc(sn.text)}</div>`:''}`});$('snapDl').onclick=()=>{if(!html){toast('存档还没打开');return}saveBlob(`网页存档_${(it.title||'资料').slice(0,40)}.html`,new Blob([html],{type:'text/html'}))};return}
  if(t.dataset.relall){const id=+t.dataset.relall,r=S.relAll||(S.relAll={});r[id]=!r[id];render();return}
  if(t.dataset.tog){const id=+t.dataset.tog;S.open[id]=!S.open[id];if(!S.open[id]){if(S.full)delete S.full[id];if(S.relAll)delete S.relAll[id]}render();return}
  if(t.dataset.hidehl){S.hideHL=!S.hideHL;render();return}
  if(t.dataset.mem){const k=t.dataset.mem,i=S.mem.indexOf(k),fx=S.fx||(S.fx={}),m=fx.mem||(fx.mem={});if(i>=0){S.mem.splice(i,1);m[k]=-1}else if(m[k]<0){delete m[k]}else S.mem.push(k);render();return}
  if(t.dataset.act){const k=t.dataset.act,i=S.act.indexOf(k);i<0?S.act.push(k):S.act.splice(i,1);render();return}
  if(t.dataset.topic!==undefined){S.topic=t.dataset.topic;render();return}
  if(t.dataset.clear){S.mem=[];S.act=[];S.stF=null;S.fx={};S.place='';S.from='';S.to='';S.topic='';render();return}
  if(t.dataset.col!==undefined){S.col=t.dataset.col;render();return}
  if(t.dataset.edit){const it=find(t.dataset.edit);form(it.sec,it);return}
  if(t.dataset.done){const it=find(t.dataset.done);it.ex.done=it.ex.done?'':'是';it.ed=nowStr();it.hist.push({by:S.me,at:it.ed,w:it.ex.done?'标记完成':'标为未完成'});render();toast(it.ex.done?'划掉一件，好耶':'已改回未完成');return}
  if(t.dataset.star){const id=+t.dataset.star,a=S.stars[S.me]||(S.stars[S.me]=[]),k=a.indexOf(id);k<0?a.push(id):a.splice(k,1);if(k<0)S.pop=id;render();toast(k<0?'已收进口袋，首页能找到':'已取消收藏');return}
  if(t.dataset.pin){const a=S.pins[S.me]||(S.pins[S.me]=[]),k=a.indexOf(t.dataset.pin);k<0?a.push(t.dataset.pin):a.splice(k,1);render();toast(k<0?'已置顶到首页':'已取消置顶');return}
  if(t.dataset.dl1){const it=find(t.dataset.dl1),f=it&&it.files[0];if(f){toast('下载中：'+f.name);downloadFile(f).catch(err=>toast(f.name+' 下载失败：'+(err.message||err)))}return}
  if(t.dataset.dl){dlSheet(find(t.dataset.dl));return}
  if(t.id==='expBtn'){expSheet();return}
  if(t.id==='add'){form(S.page,null);return}
  if(t.id==='menu'||t.id==='tabMenu'){$('side').classList.toggle('on');$('scrim').classList.toggle('on',$('side').classList.contains('on'));return}
  if(t.id==='tabSearch'){scrollTo(0,0);$('gq').focus();return}
  if(t.id==='shX'){close();return}
  if(t.dataset.ne){const [iid,nid]=t.dataset.ne.split(':'),it=find(iid),n=it&&it.notes.find(x=>String(x.id)===nid);if(!n)return;sheet('修改这条划线',`<p class="small" style="margin:0">「${esc(n.q.slice(0,60))}」</p><label>类型<select id="neK">${['备注','修改意见','疑问'].map(k=>`<option${k===n.k?' selected':''}>${k}</option>`).join('')}</select></label><label>内容<textarea id="neT" rows="4">${esc(n.t)}</textarea></label>`,'<button class="btn ghost" id="neNo">取消</button><button class="btn acc" id="neOk">保存</button>');$('neNo').onclick=close;$('neOk').onclick=()=>{const v=$('neT').value.trim();if(!v){toast('内容不能空着');return}n.t=v;n.k=$('neK').value;close();render();save();toast('改好了')};return}
  if(t.dataset.ce||t.dataset.cd){const [iid,cid]=(t.dataset.ce||t.dataset.cd).split(':'),it=find(iid),c=it&&it.cmts.find(x=>String(x.id)===cid);if(!c)return;
    if(t.dataset.cd){sheet('删除这条留言？',`<p style="margin:0">「${esc(c.t.slice(0,60))}」会删掉，不能恢复。</p>`,'<button class="btn ghost" id="cdNo">取消</button><button class="btn acc" id="cdYes">删除</button>');$('cdNo').onclick=close;$('cdYes').onclick=()=>{it.cmts=it.cmts.filter(x=>x!==c);if(c.id&&c.id>0)(S._delCmts||(S._delCmts=[])).push(c.id);close();render();save();toast('留言删掉了')};return}
    sheet('修改留言',`<textarea id="ceT" rows="4" style="width:100%">${esc(c.t)}</textarea>`,'<button class="btn ghost" id="ceNo">取消</button><button class="btn acc" id="ceOk">保存</button>');$('ceNo').onclick=close;$('ceOk').onclick=()=>{const v=$('ceT').value.trim();if(!v){toast('留言不能空着');return}c.t=v;c.ed=true;close();render();save();toast('改好了')};return}
  if(t.dataset.dn){const [iid,nid]=t.dataset.dn.split(':'),it=find(iid),n=it&&it.notes.find(x=>String(x.id)===nid);if(!n)return;sheet('删除这条划线？',`<p style="margin:0">「${esc(n.q.slice(0,60))}」上的${esc(n.k||'备注')}和它下面的回复会一起删掉，不能恢复。</p>`,'<button class="btn ghost" id="dnNo">取消</button><button class="btn acc" id="dnYes">删除</button>');$('dnNo').onclick=close;$('dnYes').onclick=()=>{it.notes=it.notes.filter(x=>x!==n);if(n._s&&n.id)(S._delNotes||(S._delNotes=[])).push(n.id);close();render();save();toast('划线删掉了')};return}
  if(t.id==='admBtn'){adminSheet();return}
  if(t.id==='impBtn'){importSheet();return}
  if(t.id==='rstBtn'){restoreSheet();return}
  if(t.id==='outBtn'){doLogout();return}
  if(t.id==='rename'){sheet('改名字',`<label>你的名字（你写过的所有内容会一起改）<input type="text" id="rn" value="${esc(nm(S.me))}"></label>`,'<button class="btn acc" id="rnOk">保存</button>');$('rnOk').onclick=async()=>{const v=$('rn').value.trim().slice(0,40);if(!v)return;const {error}=await sb.from('profiles').update({name:v}).eq('id',ME.id);if(error){toast('没改成：'+error.message);return}S.people[S.me]=v;ME.name=v;close();render();toast('名字改好了')};return}
});
$('scrim').onclick=()=>{close();$('side').classList.remove('on')};
addEventListener('keydown',e=>{if(e.key==='Escape'){close();$('side').classList.remove('on')}});
const M=$('main');
M.addEventListener('change',e=>{
  const t=e.target;
  if(t.dataset.cc){render();save();return}
  if(t.dataset.sel){S.sel[+t.dataset.sel]=t.checked;render();return}
  if(t.dataset.nv){const [id,fi]=t.dataset.nv.split(':').map(Number),it=find(id),f=t.files[0];if(!f)return;t.value='';toast('上传中：'+f.name);uploadFile(id,f,it.files[fi].clean).then(up=>{const at=nowStr();it.files[fi].vers.unshift({...up,at,by:S.me});it.files[fi]._src=f;it.files[fi].txtst='';it.files[fi].name=f.name;it.ed=at;it.hist.push({by:S.me,at,w:'上传新版本'});render();queueSync();toast('新版本已替换，旧版本还在')},err=>toast('上传失败：'+(err.message||err)));return}
  if(t.id==='sort'){S.sort=t.value;render();return}
  if(t.id==='rTpl'){S.rtpl=t.value;render();return}
  if(t.id==='rTitle'){S.rtitle=t.value.trim()||'上海放生调查资料汇编';render();return}
  if(t.id==='fPlace'){S.place=t.value;render();return}
  if(t.id==='fFrom'){S.from=t.value;render();return}
  if(t.id==='fTo'){S.to=t.value;render();return}
});
document.addEventListener('toggle',e=>{if(e.target.id==='fold')S.fopen=e.target.open;if(e.target.id==='repPick')S.repOpen=e.target.open},true);
let _pqT=0,_gqT=0;
M.addEventListener('input',e=>{if(e.target.dataset.cc){const c=S.cust[S.me];c[e.target.dataset.cc]=e.target.value;applyTheme();const T=custTheme(c),a=$('cadj');if(a)a.textContent=T.adj.length?'为了字看得清，我自动调了：'+T.adj.join('；')+'。':'这组颜色字都看得清，没有改动。';const sm=e.target.parentNode.querySelector('small');if(sm)sm.textContent=e.target.value;return}if(e.target.id==='pq'){if(e.isComposing)return;S.q=e.target.value;const page=S.page;clearTimeout(_pqT);_pqT=setTimeout(()=>{if(S.page!==page)return;const cur=$('pq'),p=cur?cur.selectionStart:S.q.length;render();const n=$('pq');if(n){n.focus();try{n.setSelectionRange(p,p)}catch{}}},160)}});
M.addEventListener('submit',e=>{e.preventDefault();const f=e.target;
  if(f.dataset.cm){const id=+f.dataset.cm,it=find(id),v=$('cm-'+id).value.trim();if(!v)return;it.cmts.push({by:S.me,at:nowStr(),t:v});render();$('cm-'+id)?.focus();return}
  if(f.dataset.rp){const [id,nid]=f.dataset.rp.split(':'),it=find(id),n=it&&it.notes.find(x=>String(x.id)===nid),inp=$('rp-'+id+'-'+nid),v=inp&&inp.value.trim();if(!n||!v)return;n.rep.push({by:S.me,at:nowStr(),t:v});render();toast('已回复')}
});
let drag=null,_bRaf=0;
document.addEventListener('pointerdown',e=>{const pn=e.target.closest('[data-pin]');if(!pn||e.target.closest('button')||S.page!=='board'||S.bmode!=='move'||!member())return;const id=+pn.dataset.pin,p=S.pos[id];drag={id,el:pn,sx:e.clientX,sy:e.clientY,x:p.x,y:p.y,moved:false};pn.setPointerCapture(e.pointerId);pn.classList.add('lift')});
document.addEventListener('pointermove',e=>{if(!drag)return;const dx=(e.clientX-drag.sx)/S.bz,dy=(e.clientY-drag.sy)/S.bz;if(Math.abs(dx)+Math.abs(dy)>3)drag.moved=true;const x=Math.max(0,Math.min(BW-PW,drag.x+dx)),y=Math.max(0,Math.min(BH-120,drag.y+dy));S.pos[drag.id]={x,y};drag.el.style.left=x+'px';drag.el.style.top=y+'px';if(!_bRaf)_bRaf=requestAnimationFrame(()=>{_bRaf=0;const sv=$('bsv');if(sv)sv.innerHTML=boardSVG()})});
['pointerup','pointercancel'].forEach(k=>document.addEventListener(k,()=>{if(!drag)return;if(_bRaf){cancelAnimationFrame(_bRaf);_bRaf=0;const sv=$('bsv');if(sv)sv.innerHTML=boardSVG()}drag.el.classList.remove('lift');drag=null;save()}));
/* 中文输入法：打拼音时不刷新页面，选好字再搜 */
document.addEventListener('compositionend',e=>{if(e.target&&(e.target.id==='pq'||e.target.id==='gq'))e.target.dispatchEvent(new Event('input',{bubbles:true}))},true);
$('gq').addEventListener('input',e=>{if(e.isComposing)return;S.gq=e.target.value;const page=S.page;clearTimeout(_gqT);_gqT=setTimeout(()=>{if(S.page!==page&&S.page!=='search')return;if(S.gq.trim()){S.page='search';render();const g=$('gq');if(g)g.focus()}else go('home')},160)});
