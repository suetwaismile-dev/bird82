/* ===== 重整工具：5 专栏平滑迁移、管理员无损移栏目、按编号批量更新旧条目、官方水域抽屉交互 ===== */
const NEW_COLS=['宗教与护生','生态与保育','城市与栖息地','疫病与健康','动物与市场'];
const COL_MIG={'宗教相关':'宗教与护生','保育相关':'生态与保育','栖息地相关':'城市与栖息地'};

function colMigInfo(){
  const oldInList=(S.colList||[]).filter(c=>c in COL_MIG);
  const missNew=NEW_COLS.filter(c=>!(S.colList||[]).includes(c));
  const oldItems=S.items.filter(i=>!i.del&&(i.cols||[]).some(c=>c in COL_MIG));
  return {need:oldInList.length>0||missNew.length>0||oldItems.length>0,oldInList,missNew,oldItems};
}
function runColMigrate(){
  if(!ADMIN.includes(S.me))return;
  const info=colMigInfo();if(!info.need){toast('专栏已经是新版 5 专栏了');return}
  const custom=(S.colList||[]).filter(c=>!(c in COL_MIG)&&!NEW_COLS.includes(c));
  S.colList=[...NEW_COLS,...custom];
  const at=nowStr();
  info.oldItems.forEach(it=>{
    const prev=[...(it.cols||[])];
    it.cols=[...new Set(prev.map(c=>COL_MIG[c]||c))];
    it.ed=at;
    it.hist.push({by:S.me,at,w:'专栏升级：'+prev.join('、')+' → '+it.cols.join('、')});
  });
  queueSync();render();
  toast(`专栏已升级为 5 个，同步迁移了 ${info.oldItems.length} 条专栏资料`);
}
HOOK.settings.push(()=>{
  if(!ME||!ADMIN.includes(ME.id))return '';
  const info=colMigInfo();if(!info.need)return '';
  return `<section class="place" style="margin-top:16px">
    <h2 style="margin:0">专栏体系升级为 5 个（管理员）</h2>
    <div class="small">会把专栏名单更新为「${NEW_COLS.join('、')}」，并把现有 ${info.oldItems.length} 条旧专栏平滑迁过去（宗教相关→宗教与护生、保育相关→生态与保育、栖息地相关→城市与栖息地），避免筛选条里新旧名字并存。迁完后这张卡片会自动消失。</div>
    <div><button type="button" class="btn acc" id="colMigGo">一键平滑升级</button></div>
  </section>`;
});

/* ---------- 管理员「移到别的栏目」（无损搬家） ---------- */
function moveItemsSheet(rawIts){
  if(!ADMIN.includes(S.me)){toast('只有管理员能移动栏目');return}
  const its=(rawIts||[]).filter(i=>i&&!i.del&&i.id>0);
  if(!its.length)return;
  const sameSec=its.every(i=>i.sec===its[0].sec)?its[0].sec:'';
  const defaultSec=(SECS.find(s=>s.id!==sameSec)||SECS[0]).id;
  const hasPriv=its.filter(i=>i.sec==='contacts'&&i.ex&&i.ex.priv);
  sheet(`移到别的栏目（${its.length} 条）`,
    `<p class="small" style="margin:0">保留原编号、附件、留言、划线备注、关联链接和案件归属，只改变所在栏目。</p>
     <label>目标栏目<select id="mvSec">${SECS.map(s=>`<option value="${s.id}"${s.id===defaultSec?' selected':''}>${esc(s.n)}${s.id===sameSec?'（当前）':''}</option>`).join('')}</select></label>
     <label class="chk"><input type="checkbox" id="mvKeep" checked>把目标栏目用不到的旧专属字段内容附到正文末尾（保留信息不丢失；文件夹路径不写入正文）</label>
     ${hasPriv.length?`<div class="note" style="color:var(--acc)">注意：选中条目里有 ${hasPriv.length} 条包含「私人联系方式」。搬出「联系人和组织」会清空该条的私人联系方式（每日备份里仍有留底），且绝不会写入正文。</div>`:''}
     <div class="small" style="white-space:pre-wrap;max-height:180px;overflow:auto;border:1px solid var(--line);border-radius:10px;padding:8px">${its.slice(0,30).map(i=>`· No.${String(i.id).padStart(4,'0')} [${esc((SEC[i.sec]||{n:i.sec}).n)}] ${esc(i.title)}`).join('\n')}${its.length>30?`\n……还有 ${its.length-30} 条`:''}</div>`,
    `<button type="button" class="btn ghost" id="mvNo">取消</button><button type="button" class="btn acc" id="mvGo">确认移动</button>`);
  $('mvNo').onclick=close;
  $('mvGo').onclick=()=>{
    const to=$('mvSec').value,keepEx=!!$('mvKeep')?.checked;
    if(!SEC[to])return;
    const toKeys=new Set((SEC[to].ex||[]).map(([k])=>k));
    const keepSys=new Set(['cases','drop','dupNot','also']);
    const at=nowStr();let moved=0;
    its.forEach(it=>{
      if(it.sec===to)return;
      const fromSec=it.sec,fromName=(SEC[fromSec]||{n:fromSec}).n,toName=SEC[to].n;
      const fromLabels=Object.fromEntries(((SEC[fromSec]&&SEC[fromSec].ex)||[]).map(([k,l])=>[k,l]));
      const oldEx=it.ex||{},newEx={},extraLines=[];
      for(const [k,v] of Object.entries(oldEx)){
        if(k==='priv'){if(to==='contacts')newEx.priv=v;continue}
        if(keepSys.has(k)||toKeys.has(k)){newEx[k]=v;continue}
        if(k==='folder'||k==='sp'||k==='done')continue;
        if(keepEx&&v!=null&&String(v).trim()){extraLines.push(`${fromLabels[k]||k}：${v}`)}
      }
      if(Array.isArray(newEx.also)){
        newEx.also=newEx.also.filter(x=>x!==to);
        if(!newEx.also.length)delete newEx.also;
      }
      if(extraLines.length){
        it.body=((it.body||'')+`\n\n—— 迁移自「${fromName}」的原有字段 ——\n`+extraLines.join('\n')).trim();
      }
      it.sec=to;it.ex=newEx;it.ed=at;
      it.hist.push({by:S.me,at,w:`从「${fromName}」移到「${toName}」`});
      moved++;
    });
    close();
    if(!moved){toast('选中的条目本来就在这个栏目里');return}
    if(S.selMode){its.forEach(i=>delete S.sel[i.id])}
    queueSync();render();
    toast(`已把 ${moved} 条无损移到「${SEC[to].n}」`);
  };
}

/* ---------- 管理员「按编号批量更新旧条目」（适合补原文、补字段，只改非空列） ---------- */
const UPD_HEADS={'标题':'title','一句话摘要':'sum','详细内容':'body','法条原文':'body','原始网页或文件链接':'src','地点':'place','开始日期':'d1','结束日期':'d2','主题':'topic','标签':'tags','移除标签':'rmTags','放进哪些专栏':'cols','专栏':'cols','案件':'cases','关联':'links','法规名称':'statute','条款':'article','整体修改意见':'suggest','相关法条':'related','地区':'region','类别':'cat','文件夹':'folder','线索类型':'kind','同去组员':'people','身份':'role','所属机构':'org','是否外来物种':'alien','生态风险':'risk','地点/寺庙':'site','放生地点':'site','重复规律':'repeat','预计物种':'species','思路来源':'origin','各方看法':'views','进度':'status','类型':'kind','公开联系方式':'pub','负责人':'who','截止日期':'due','谁放的':'who','动物从哪来':'from','物种':'species','数量':'count'};

async function batchUpdRead(file){
  const wb=xlDates(await readBook(file));
  let a=null,hi=-1;
  for(const sn of wb.SheetNames){
    const ws=wb.Sheets[sn];if(!ws)continue;
    const rows=XLSX.utils.sheet_to_json(ws,{header:1,defval:'',raw:false});
    const idx=rows.findIndex(r=>{const h=r.map(x=>nfc(x).replace(/\*$/,''));return h.includes('编号')||h.includes('标题')});
    if(idx>=0){a=rows;hi=idx;break}
  }
  if(hi<0)throw new Error('表里没找到「编号」列（支持 No.0165 或 165），也没找到「标题」列');
  const H=a[hi].map(x=>nfc(x).replace(/\*$/,''));
  return a.slice(hi+1).map((r,k)=>{const o={};H.forEach((h,j)=>{if(h)o[h]=nfc(r[j])});o._ln=hi+k+2;return o}).filter(o=>o['编号']||o['标题']);
}
function batchUpdPlan(rows){
  return rows.map(o=>{
    /* 先按编号找；没填编号（或编号没找到）时按「标题」在这一条上兜底找，标题要与站内完全一致 */
    const id=tdyNum(o['编号']),ti=nfc(o['标题']||'');
    let it=id?S.items.find(x=>x.id===id&&!x.del):null,by='id';
    const block=[],changes=[];
    if(!it&&ti){const m=S.items.filter(x=>!x.del&&nfc(x.title)===ti);
      if(m.length===1){it=m[0];by='title'}
      else if(m.length>1)block.push('同标题有 '+m.length+' 条，请改用编号');
      else if(!id)block.push('按标题没找到这条（标题要与站内完全一致）');
    }
    if(!it&&!block.length)block.push(id?'找不到这条资料（或已在回收站）':'编号格式不对');
    if(it){
      const exKeys=new Set(((SEC[it.sec]&&SEC[it.sec].ex)||[]).map(([k])=>k));
      for(const [h,raw] of Object.entries(o)){
        if(h==='编号'||h==='_ln'||!raw)continue;
        if(h==='标题'&&by==='title')continue;/* 标题只是用来找条目，不当作“改标题” */
        const k=UPD_HEADS[h];if(!k)continue;
        if(['title','sum','body','src','place','topic'].includes(k))changes.push({k,h,v:raw});
        else if(k==='d1'||k==='d2'){const d=ymd(raw);if(d)changes.push({k,h,v:d})}
        else if(k==='tags'||k==='rmTags'||k==='cols')changes.push({k,h,v:splitL(raw)});
        else if(k==='cases')changes.push({k,h,v:matchCases(raw)});
        else if(k==='links')changes.push({k,h,v:splitL(raw)});
        else if(exKeys.has(k)){if(k==='due'){const d=ymd(raw);if(d)changes.push({k:'ex:due',h,v:d})}else changes.push({k:'ex:'+k,h,v:raw})}
      }
      if(!changes.length)block.push('这一行没有可更新的非空列');
    }
    return {id:it?it.id:(id||0),it,by,o,block,changes,chk:!block.length};
  });
}
function batchUpdPreview(plan){
  const n=plan.filter(p=>p.chk).length;
  sheet('批量更新旧条目预览',
    `<p class="small" style="margin:0 0 8px">只更新表里非空的列，空白列保持原样；如果更新了正文且原条带有「待补原文」标签，会自动移除「待补原文」。每次更新都会在数据库里留旧版本，随时可退回。</p>
     <div class="tdyrows">${plan.map((p,k)=>`<label class="tdyrow${p.block.length?' bad':''}"><input type="checkbox" data-bupk="${k}"${p.chk?' checked':''}${p.block.length?' disabled':''}><span><b>${p.it?'No.'+String(p.it.id).padStart(4,'0'):'第 '+p.o._ln+' 行'}</b>${p.it?' · '+esc(p.it.title)+(p.by==='title'?'（按标题匹配）':''):''}<br><span class="small">${p.block.length?p.block.map(esc).join('；'):'将更新：'+p.changes.map(c=>esc(c.h)+(c.k==='body'?`（${c.v.length} 字）`:'')).join('、')}</span></span></label>`).join('')}</div>`,
    `<button type="button" class="btn ghost" id="bupNo">取消</button><button type="button" class="btn acc" id="bupGo"${n?'':' disabled'}>更新勾上的 ${n} 条</button>`);
  $('bupNo').onclick=close;
  $('shB').onchange=e=>{const t=e.target;if(t.dataset&&t.dataset.bupk!==undefined){const p=plan[+t.dataset.bupk];if(p)p.chk=t.checked;const c=plan.filter(x=>x.chk).length,b=$('bupGo');if(b){b.disabled=!c;b.textContent=`更新勾上的 ${c} 条`}}};
  $('bupGo').onclick=()=>{
    const picked=plan.filter(p=>p.chk&&!p.block.length);if(!picked.length)return;
    $('bupGo').disabled=true;
    try{
    const at=nowStr();const live=seen(),byTitle={},byId=new Set();live.forEach(i=>{byTitle[i.title]=i.id;byId.add(i.id)});
    picked.forEach(({it,changes:changes_})=>{
      const labels=[];
      /* 不管表里「标签」「移除标签」谁在前，都先删后加，免得把刚加上的又删掉 */
      const changes=[...changes_.filter(c=>c.k==='rmTags'),...changes_.filter(c=>c.k!=='rmTags')];
      changes.forEach(c=>{
        labels.push(c.h);
        if(c.k==='title')it.title=c.v.slice(0,300);
        else if(['sum','body','src','place','topic','d1','d2'].includes(c.k)){
          it[c.k]=c.k==='body'?c.v.replace(/\r\n?/g,'\n'):c.v;
          if(c.k==='body'&&c.v.length>80&&(it.tags||[]).includes('待补原文'))it.tags=it.tags.filter(t=>t!=='待补原文');
        }else if(c.k==='tags'){it.tags=[...new Set([...(it.tags||[]),...c.v])]}
        else if(c.k==='rmTags'){it.tags=(it.tags||[]).filter(t=>!c.v.includes(t))}
        else if(c.k==='cols'){it.cols=[...new Set([...(it.cols||[]),...c.v])];c.v.forEach(x=>{if(!S.colList.includes(x))S.colList.push(x)})}
        else if(c.k==='cases'){if(c.v.ids.length)it.ex={...(it.ex||{}),cases:[...new Set([...((it.ex&&it.ex.cases)||[]),...c.v.ids])]};if(c.v.unknown.length)it.tags=[...new Set([...(it.tags||[]),...c.v.unknown])]}
        else if(c.k==='links'){const ids=c.v.map(t=>{const num=tdyNum(t);return (/^no\.?\s*\d+$/i.test(t)||/^\d+$/.test(t))?num:byTitle[t]}).filter(x=>x&&x!==it.id&&byId.has(x));it.links=[...new Set([...(it.links||[]),...ids])]}
        else if(c.k.startsWith('ex:')){const ek=c.k.slice(3);it.ex={...(it.ex||{}),[ek]:c.v};if(it.sec==='timeline'&&(ek==='species'||ek==='count'))delete it.ex.sp}
      });
      if(it.notes&&it.notes.length){it.notes.forEach(n=>{const f=nf(n),txt=f==='body'?it.body:f==='sum'?it.sum:(it.ex||{})[f.slice(3)];if(typeof txt!=='string')return;const p=txt.indexOf(n.q);if(p>=0){n.s=p;n.e=p+n.q.length}})}
      it.ed=at;
      it.hist.push({by:S.me,at,w:'按编号批量更新了'+[...new Set(labels)].join('、')});
    });
    }catch(err){$('bupGo').disabled=false;toast('更新没成功：'+(err.message||err));return}
    close();queueSync();render();
    toast(`已更新 ${picked.length} 条旧条目，正在同步`);
  };
}
HOOK.backup.push(()=>{
  if(!ADMIN.includes(S.me))return '';
  return `<section class="place" style="margin-top:16px">
    <h2 style="margin:0">按编号批量更新旧条目（管理员）</h2>
    <div class="small">适合给已有条目批量补原文（如 #165–#169 待补原文）、补摘要、加/删标签或补字段。准备一张带「编号」列的 Excel 或 CSV（只填要改的列，空白列不动），导入前可预览确认。忘了编号时可以用「标题」列代替（写和站里完全一样的标题，按标题匹配的那一行不会改标题本身）。</div>
    <div><label class="btn ghost" style="display:inline-flex;align-items:center">选更新表（.xlsx / .csv）<input type="file" id="bupIn" accept=".xlsx,.xls,.csv" hidden></label></div>
  </section>`;
});

if(typeof document!=='undefined'){
  document.addEventListener('click',e=>{
    const b=e.target.closest('[data-mv],#colMigGo,[data-wdist]');
    if(!b)return;
    if(b.dataset.mv){const it=find(+b.dataset.mv);if(it)moveItemsSheet([it]);return}
    if(b.id==='colMigGo'){runColMigrate();return}
    if(b.dataset.wdist!==undefined){S.waterDist=b.dataset.wdist;S.waterOpen=true;render();return}
  });
  const bupPick=f=>{if(!f)return;batchUpdRead(f).then(rows=>batchUpdPreview(batchUpdPlan(rows))).catch(err=>toast('没读懂这个表：'+zhErr(err.message||err)))};
  /* 直接绑在框上：页面被后台同步重绘换掉这个框时，选好的文件照样能收到 */
  HOOK.afterRender.push(()=>{bindFile($('bupIn'),fs=>bupPick(fs[0]))});
  document.addEventListener('change',e=>{
    if(e.target&&e.target.id==='bupIn'&&!e.target._fbound){
      const f=e.target.files[0];e.target.value='';bupPick(f);
    }
  });
  document.addEventListener('toggle',e=>{
    if(e.target&&e.target.id==='waterFold')S.waterOpen=e.target.open;
  },true);
}
