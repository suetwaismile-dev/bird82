/* ===== 网页链接每周检查：结果列在“导入与备份”里 ===== */
HOOK.backup.push(()=>{const L=S.linkSt||{},its=seen().filter(i=>L[i.id]&&L[i.id].url===String(i.src||'').trim().split(/\s+/)[0]);
  const dead=its.filter(i=>L[i.id].st==='dead'),uns=its.filter(i=>L[i.id].st==='unsure'),ok=its.filter(i=>L[i.id].st==='ok');
  const last=Object.values(L).map(l=>l.at).sort().pop();
  const row=i=>`<li><button class="clt" data-goto="${i.id}">${esc(i.title)}</button> <span class="small">${esc(L[i.id].note)}${i.snap?' · 有网页存档':''}</span></li>`;
  return `<section class="place" style="margin-top:16px"><h2 style="margin:0">网页链接检查</h2>
  ${S.linkOK===false?`<div class="small">读不到检查结果${S.linkErr?'（'+esc(S.linkErr)+'）':''}：数据库的 link_status 表还没给登录账号读权限。请管理员在 Supabase → SQL Editor 里执行一次下面这段：<br><code>grant select on table public.link_status to authenticated;</code><br><code>alter table public.link_status enable row level security;</code><br><code>drop policy if exists link_status_read on public.link_status;</code><br><code>create policy link_status_read on public.link_status for select to authenticated using (true);</code></div>`:`<div class="small">每周一凌晨自动把所有资料的“原始来源”链接打开一遍，看还在不在。${last?'上次检查：'+esc(last)+'。':'还没检查过。'}${its.length?` 能打开 ${ok.length} 个，可能失效 ${dead.length} 个，没打开 ${uns.length} 个。`:''}</div>
  ${dead.length?`<div class="sec" style="margin-top:8px">可能失效的（${dead.length}）</div><ul style="margin:0;padding-left:18px">${dead.map(row).join('')}</ul>`:''}
  ${uns.length?`<details class="fold"><summary>自动检查没打开的（${uns.length}）：网站不让程序看，或者在国外打不开，不一定是失效了</summary><ul style="margin:0;padding-left:18px">${uns.map(row).join('')}</ul></details>`:''}
  ${ADMIN.includes(S.me)?`<div><button class="btn lineb" type="button" id="linkGo"${S.linkBusy?' disabled':''}>${S.linkBusy?'检查中…':'现在检查一遍'}</button></div>`:''}${S.linkBusy&&S.linkNote?`<div class="small" id="linkStat" style="margin-top:6px">${esc(S.linkNote)}</div>`:''}`}</section>`});
/* 点完不用手动刷新：每 15 秒读一次 link_status，页面上的状态行和结果会自己变 */
document.addEventListener('click',async e=>{
  const t=e.target.closest('#linkGo');if(!t||S.linkBusy)return;
  const re=()=>{if(S.page==='backup'&&!filePicking()&&!$('sheet').classList.contains('on'))render()};
  S.linkBusy=true;S.linkNote='已开始检查，正在等后台返回结果…';render();
  let prev='',still=0,lastN=0;
  try{const r=await fnFetch(`${CFG.url}/functions/v1/files?links=1`,{method:'POST'});const j=await r.json().catch(()=>({}));
    if(!r.ok||j.error){const m=String(j.error||('HTTP '+r.status));
      /* 旧版 files 函数没有 links 分支，POST 会被当成上传请求：报“找不到这条资料”或“只有组员能上传” */
      if(/找不到这条资料|只有组员能上传/.test(m))throw new Error('后台的 files 函数还是旧版，链接检查走不到：请管理员在 Supabase 换上最新版并 Deploy');
      if(/只给管理员/.test(m))throw new Error('只有管理员能点这个按钮：当前登录的账号不是管理员');
      throw new Error(m)}
    S.linkNote='后台已开始检查（约 2–5 分钟查完全部 '+seen().length+' 条），每 15 秒自动刷新一次结果…';re();
  }catch(err){S.linkBusy=false;S.linkNote='';re();const m=String(err.message||err);toast(/后台的|只有管理员/.test(m)?m:'没开始：'+m);return}
  for(let i=0;i<30;i++){
    await new Promise(r=>setTimeout(r,15000));
    let rows;try{rows=await fetchAll('link_status','item_id','item_id,url,st,note,checked_at')}catch(err){
      S.linkBusy=false;S.linkNote='';S.linkErr=String(err.message||err);re();
      toast('后台在检查，但这台设备读不到结果：数据库还没给登录账号读权限（见本段开头的授权 SQL）');return}
    const n=(rows||[]).length,sig=(rows||[]).map(l=>l.item_id+':'+l.st+':'+l.checked_at).join('|');
    if(n&&sig!==prev){prev=sig;lastN=n;still=0;
      S.linkOK=true;S.linkErr='';S.linkSt=Object.fromEntries(rows.map(l=>[l.item_id,{url:l.url,st:l.st,note:l.note,at:fmt(l.checked_at)}]));
      S.linkNote='已读到 '+n+' 条结果，还在继续查…';re();continue}
    if(!n){S.linkNote='已等 '+((i+1)*15)+' 秒，还没读到任何结果'+(i>=3?'（link_status 一直是空的：多半是授权 SQL 没执行，或后台函数没跑起来）':'')+'…';re();continue}
    S.linkNote='已读到 '+lastN+' 条结果，等后台收尾…';re();
    if(++still>=6){S.linkBusy=false;S.linkNote='';re();toast('检查完成，已更新 '+lastN+' 条结果');return}
  }
  S.linkBusy=false;S.linkNote='';re();toast(lastN?'检查还在后台跑，已有 '+lastN+' 条结果，过一会儿刷新这一页看剩下的':'检查还在后台跑，过一会儿刷新这一页看结果');
});
/* ===== 出错提示改成中文：常见的英文报错换成一句中文，并写上该怎么办 ===== */
const ERR_ZH=[
  [/Failed to fetch|NetworkError|Load failed|network ?error|fetch failed|ERR_INTERNET|ERR_NETWORK|ERR_CONNECTION/i,'连不上服务器。先看看网络，在上海可能要开 VPN；改动会先存在这台设备上，连上网自动补存'],
  [/JWT expired|invalid JWT|refresh[_ ]token|Auth session missing|session.{0,20}expired|not authenticated/i,'登录过期了，请点右上角重新登录'],
  [/row-level security|permission denied|insufficient_privilege|42501/i,'没有权限做这件事：一般只有发布人或管理员能改、能删'],
  [/duplicate key|23505/i,'这条已经有了，不用重复添加'],
  [/Requested function was not found|Function not found/i,'后台的 files 函数还没部署：请管理员在 Supabase 换上最新版并点 Deploy'],
  [/Could not find the (table|function|column)|does not exist|PGRST20[2-5]|42P01|42883|42703|schema cache/i,'数据库还缺一点设置，请告诉管理员'],
  [/Payload Too Large|too large|exceeds the maximum/i,'文件太大了：单个文件不能超过 2 GB，视频可以先压缩或剪短'],
  [/WORKER_LIMIT|wall ?clock|CPU time|timed? ?out|statement timeout|57014|Gateway Timeout/i,'服务器处理太久没回应：大文件可以拆小一点，或者过一会儿再试'],
  [/Email not confirmed/i,'邮箱还没确认：去邮箱点一下确认链接，再回来登录'],
  [/User already registered|already been registered/i,'这个邮箱已经注册过了，直接登录就行'],
  [/rate limit|over_email_send_rate_limit|Too Many Requests/i,'操作太频繁了：Supabase 免费版每小时只能发几封邮件，过一小时再试'],
  [/Password should be at least|weak.?password/i,'密码太简单了：至少 6 位'],
  [/Unable to validate email|invalid.{0,10}email/i,'邮箱格式不对，检查一下'],
  [/Invalid login credentials/i,'邮箱或密码不对'],
  [/QuotaExceeded|quota exceeded/i,'这台设备的存储空间满了：清一下浏览器缓存再试'],
  [/Internal Server Error|Bad Gateway|Service Unavailable|upstream/i,'服务器暂时出错了，过几分钟再试']];
const ERR_CODE=[[/^413$/,'文件太大了：单个文件不能超过 2 GB，视频可以先压缩或剪短'],[/^(401)$/,'登录过期了，请点右上角重新登录'],[/^(403)$/,'没有权限做这件事'],[/^(404)$/,'后台找不到这个功能：请管理员确认 files 函数已经换成最新版'],[/^(408|504|546)$/,'服务器处理太久没回应：大文件可以拆小一点，或者过一会儿再试'],[/^429$/,'操作太频繁了，过一会儿再试'],[/^5\d\d$/,'服务器暂时出错了，过几分钟再试']];
function zhErr(x){let s=String(x??'');
  const hit=ERR_ZH.find(([re])=>re.test(s));
  if(hit){const m=s.match(/[A-Za-z][\x20-\x7E]*/);if(m&&m[0].trim().length>=4){const a=s.slice(0,m.index),b=s.slice(m.index+m[0].length).replace(/^[\s.。]+/,'');s=a+hit[1]+(b?(/^[，。；]/.test(b)?'':'。')+b:'')}else s=hit[1];return s}
  const c=s.match(/(失败|出错|错误|没存上)[ （(]{0,2}(\d{3})(?!\d)[）)]?/);if(c){const h=ERR_CODE.find(([re])=>re.test(c[2]));if(h)return s.replace(c[0],c[1]+'：'+h[1])}
  return s}
toast=function(x){x=zhErr(x);const t=$('toast');$('toastT').textContent=x;t.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('on'),x.length>28?5500:2600)};

/* ===== 附件全文搜索：打不打开都不下载那些字，搜索时才去数据库查哪些条目的附件里有这个词 ===== */
const FT={hit:{},busy:{},t:null};
ftExtra=function(it){let o='';for(const q in FT.hit)if(FT.hit[q].has(it.id))o+=' '+q;return o};
function ftWant(){if(!ME||!SESSION)return;const qs=[S.gq,S.q].map(x=>String(x||'').trim().toLowerCase()).filter(q=>q.length>=2&&!(q in FT.hit)&&!FT.busy[q]);if(!qs.length)return;
  clearTimeout(FT.t);FT.t=setTimeout(async()=>{let got=false;for(const q of qs){if(q in FT.hit||FT.busy[q])continue;FT.busy[q]=1;
    try{const pat='%'+q.replace(/[\\%_]/g,m=>'\\'+m)+'%';const set=new Set();for(let a=0;;a+=1000){const {data,error}=await sb.from('files').select('item_id').ilike('txt',pat).order('id').range(a,a+999);
        if(error)throw error;(data||[]).forEach(r=>set.add(r.item_id));if(!data||data.length<1000||a>=50000)break}
      FT.hit[q]=set;if(FT.hit[q].size)got=true}catch(e){FT.hit[q]=new Set()}finally{delete FT.busy[q]}}
    const ks=Object.keys(FT.hit);if(ks.length>30)ks.slice(0,ks.length-30).forEach(k=>delete FT.hit[k]);
    if(got)render()},450)}
HOOK.afterRender.push(ftWant);
HOOK.afterBuild.push(()=>{for(const k in FT.hit)delete FT.hit[k]});
/* 设置页最下面写上这一版是什么时候更新的，方便确认刷新到了最新版 */
HOOK.settings.push(()=>`<div class="small" style="margin-top:14px;text-align:center">这一版更新于 __BUILD__（上海时间）。如果和别人看到的不一样，按 Cmd+Shift+R（Windows 是 Ctrl+Shift+R）强制刷新。</div>`);
/* 把上面挂的功能一次接上 */
{const run=(fs,...a)=>{for(const f of fs){try{f(...a)}catch(e){console.error(e)}}};const html=fs=>fs.map(f=>{try{return f()||''}catch(e){console.error(e);return ''}}).join('');
  const r=render;render=function(){r();run(HOOK.afterRender)};
  const sp=setPage;setPage=function(){return sp()+html(HOOK.settings)};
  const bp=backupPage;backupPage=function(){return bp()+html(HOOK.backup)};
  const b=build;build=function(R){b(R);run(HOOK.afterBuild)}}

