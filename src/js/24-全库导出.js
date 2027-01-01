/* ===== 导出全库（给 AI / 总表）：纯前端，按实际分类去重（31 处官方适宜水域独立分节）、硬性剥离私人联系方式 ===== */
{
  const AE_OFF=new Set(['todo','feedback','inbox']);
  const AE_FM=['Markdown','Excel','Word','PDF','CSV'];
  const AE_WATER_SEC={id:'waters',b:1,n:'官方适宜放生水域',ex:[['folder','文件夹'],['cat','类别']]};
  const aeSecOf=i=>(typeof isWaterSite==='function'&&isWaterSite(i))?'waters':i.sec;
  const aeSecs=()=>{
    const out=[];
    for(const s of SECS){
      out.push(s);
      if(s.id==='timeline')out.push(AE_WATER_SEC);
    }
    if(SEC.inbox)out.push(SEC.inbox);
    return out;
  };
  const aeSecMeta=id=>id==='waters'?AE_WATER_SEC:(SEC[id]||{id,n:id,ex:[]});
  const aeNo=id=>id>0?'No.'+String(id).padStart(4,'0'):'待上传';
  const aeDate=i=>[i.d1,i.d2].filter(Boolean).join(' 至 ');
  const aeJoin=arr=>(arr||[]).map(x=>String(x||'').trim()).filter(Boolean).join('；');
  const aeCases=i=>aeJoin(((i.ex&&Array.isArray(i.ex.cases))?i.ex.cases:[]).map(id=>(S.cases||[]).find(c=>c.id===id)?.n));
  const aeAlso=i=>aeJoin(((i.ex&&Array.isArray(i.ex.also))?i.ex.also:[]).filter(k=>k!==i.sec&&SEC[k]).map(k=>SEC[k].n));
  const aeSp=i=>{
    if(i.sec!=='timeline')return '';
    const rs=spRows(i);
    if(rs.length)return rs.map(r=>`${r.n}${r.c!=null?' '+r.c+(r.u||''):''}${r.note?'（'+r.note+'）':''}`).join('；');
    return String((i.ex&&i.ex.species)||'').trim();
  };
  const aeFiles=i=>aeJoin((i.files||[]).map(f=>f.name+(f.cap?'（'+f.cap+'）':'')));
  const aeExPairs=i=>{
    const s=SEC[i.sec]||{ex:[]},ex=i.ex||{},out=[];
    for(const [k,l] of (s.ex||[])){
      if(k==='priv')continue; /* 任何模式下绝对不导出私人联系方式 */
      if(i.sec==='timeline'&&k==='species'){
        const sp=aeSp(i);if(sp)out.push([l,sp]);continue;
      }
      if(i.sec==='timeline'&&k==='count'){
        const tot=spTotal(i);if(tot!=null)out.push([l,String(tot)]);else if(ex.count)out.push([l,String(ex.count)]);continue;
      }
      if(k==='done'){out.push([l,ex.done?'已完成':'未完成']);continue}
      const v=String(ex[k]??'').trim();
      if(v)out.push([l,v]);
    }
    return out;
  };
  const aeNotes=i=>(i.notes||[]).slice().sort((a,b)=>(a.s||0)-(b.s||0)).map(n=>{
    const reps=(n.rep||[]).map(r=>`${anm(r.by,i)}：${r.t}`).join(' / ');
    return `「${n.q||''}」[${n.k||'备注'}] ${anm(n.by,i)}（${n.at||''}）：${n.t||''}${reps?' ｜ 回复：'+reps:''}`;
  });
  const aeCmts=i=>(i.cmts||[]).map(c=>`${anm(c.by,i)}（${c.at||''}）：${c.t||''}`);
  const aeFlat=s=>String(s??'').replace(/\r\n/g,'\n').replace(/\n+/g,' ').trim();
  const aeCell=s=>{
    const v=String(s??'');
    return v.length>32000?v.slice(0,32000)+'\n……（超出 Excel 单元格字数上限，完整全文请看 Markdown 版）':v;
  };
  const aeSheetName=(n,used)=>{
    let base=String(n||'表').replace(/[\\/?*\[\]:]/g,'').slice(0,28)||'表',name=base,k=2;
    while(used.has(name))name=(base.slice(0,26)+'_'+k++);
    used.add(name);return name;
  };
  const aeFmtChars=n=>n>=10000?(n/10000).toFixed(1)+' 万字':n.toLocaleString()+' 字';

  function aeCollect(opt){
    const pick=new Set(opt.secs);
    const items=S.items.filter(i=>!i.del&&pick.has(aeSecOf(i))&&(opt.scope!=='public'||i.vis==='public'))
      .sort((a,b)=>(a.id||0)-(b.id||0));
    const groups=aeSecs().filter(s=>pick.has(s.id)).map(s=>({
      sec:s,
      items:items.filter(i=>aeSecOf(i)===s.id)
    })).filter(g=>g.items.length);
    return {items,groups};
  }

  function aeBuildMarkdown(data,opt){
    const day=today(),full=opt.mode==='full';
    const title=`小鸟重案组资料库 · ${full?'全库完整版':'全库目录'}`;
    const dist=data.groups.map(g=>`${g.sec.n} ${g.items.length}`).join('、');
    const scopeTxt=opt.scope==='public'?`仅公开资料，共 ${data.items.length} 条`:`全库有效资料共 ${data.items.length} 条`;
    const lines=[
      `# ${title}`,
      '',
      '> **给 AI 的说明**',
      `> - 导出日期：${day} ｜ 范围：${scopeTxt}`,
      `> - 栏目分布：${dist||'无'}`,
      '> - 编号规则：`No.xxxx` 为全库唯一编号（对应主站 `#/item/数字`），跨挂专栏已标在字段内。',
      '> - **广撒网多渠道检索**：帮我找资料时请放开思路，从任何渠道、任何方向、任何方式跨语种充分检索（政府公告/文书、中外论文、NGO报告、宗教公告、新闻、社媒/论坛/短视频、市场供应链线索等，宗教与非宗教及跨学科角度不限）；哪怕是零散或非正式线索，只要有价值就照收并标明出处，拿不准处注【待核对】，不要轻易舍弃。',
      '> - **拓展关键词与多语种检索**：不要局限于“放生”二字，主动扩展同义词、行业/社媒暗语（如护生、随喜、代放、结缘、放生团、野放、弃养、功德鱼、祈福鸽、活体寄递、河道死鱼打捞）及外文术语（prayer/mercy/life release、tshe thar、hōjō-e、ceremonial dove/butterfly release、pet/aquarium dumping、catch and release mortality）。',
      '> - **上下游与二跳深挖**：不只搜放生瞬间，同步关注上游供应链（养殖/花鸟市场/电商/物流）与下游后果（救护年报/打捞与市政善后成本/疫病流调/生态评估）及多方立场；遇到二手报道或论文时，尽量顺藤摸瓜追查一手官方公告、文书、法规原文或引文链。',
      '> - **查重与更新规则**：输出前请先按链接、DOI、法规文号和事件时间地点对照本目录查重——已收录的直接跳过；若发现已有编号（`No.xxxx`）的新进展、生效新版或原文补全，请勿重复新建行，在交回清单中单列「建议更新旧条目（附 No.xxxx）」。',
      '> - **填表联动与半成品保留**：若本次同时附带了《小鸟重案组_资料导入模板》，请先阅读其中的「给AI的说明」和「允许值」，按内容自行选择最合适的非【组内自用】栏目回填并完成自检；报道、社媒、官网、论文与文书中的人名、账号、机构、联系方式和报道说法照原文保留在详细内容里，无需脱敏；但「地点」列按统一格式写（省级+市/区+点位，如 上海市徐汇区龙华寺，多条用；每条带全前缀，全国性写 全国，不分国别的全球性资料写 全球），「标签」的地域只打一层（上海条目打 上海+所在区；外省只到省；境外只到国家；全国性资料打 中国；全球性资料打 全球），案例「地区」列填省级（全国性写 全国、全球性写 全球）。对打不开链接、仅有线索或值得继续追查的方向，勿直接丢弃，统一记入交回清单的「待深挖线索与下轮建议词」。',
      ''
    ];
    for(const g of data.groups){
      lines.push(`## ${g.sec.n}（${g.items.length} 条）`,'');
      for(const i of g.items){
        const no=aeNo(i.id),ex=i.ex||{};
        const cols=aeJoin(i.cols),also=aeAlso(i),cs=aeCases(i),dt=aeDate(i),pl=plc(i),tags=aeJoin(i.tags),fs=aeFiles(i),sp=aeSp(i);
        if(!full){
          lines.push(`- **${no}**｜${aeFlat(i.title||'（无标题）')}`);
          if(i.sum)lines.push(`  - 摘要：${aeFlat(i.sum)}`);
          const meta=[];
          if(dt)meta.push(`日期:${dt}`);
          if(pl)meta.push(`地点:${aeFlat(pl)}`);
          if(i.sec==='timeline'&&ex.who)meta.push(`谁放的:${aeFlat(ex.who)}`);
          if(sp)meta.push(`物种:${aeFlat(sp)}`);
          if(i.sec==='law'&&ex.article)meta.push(`条款:${aeFlat(ex.article)}`);
          if(i.sec==='species'&&ex.alien)meta.push(`外来种:${aeFlat(ex.alien)}`);
          if(i.sec==='species'&&ex.risk)meta.push(`生态风险:${aeFlat(ex.risk)}`);
          if(cols)meta.push(`专栏:${cols}`);
          if(also)meta.push(`跨挂:${also}`);
          if(cs)meta.push(`案件:${cs}`);
          if(tags)meta.push(`标签:${tags}`);
          if(fs)meta.push(`附件:${fs}`);
          if(meta.length)lines.push(`  - 元数据：${meta.join(' ｜ ')}`);
          if(i.src)lines.push(`  - 链接：${aeFlat(i.src)}`);
        }else{
          lines.push(`### ${no} ${i.title||'（无标题）'}`);
          const meta=[];
          if(cols)meta.push(`- **专栏**：${cols}`);
          if(also)meta.push(`- **跨挂栏目**：${also}`);
          if(i.sum)meta.push(`- **摘要**：${aeFlat(i.sum)}`);
          if(dt)meta.push(`- **日期**：${dt}`);
          if(pl)meta.push(`- **地点**：${pl}`);
          if(cs)meta.push(`- **关联案件**：${cs}`);
          if(tags)meta.push(`- **标签**：${tags}`);
          if(i.src)meta.push(`- **原始链接**：${aeFlat(i.src)}`);
          if(fs)meta.push(`- **附件**：${fs}`);
          meta.push(`- **可见范围**：${i.vis==='public'?'公开':'只给组内'}`);
          meta.push(`- **发布人**：${anm(i.by,i)}`);
          if(i.at)meta.push(`- **添加时间**：${i.at}${i.ed&&i.ed!==i.at?'（最后修改：'+i.ed+'）':''}`);
          if(i.topic&&g.sec.b===0)meta.push(`- **主题**：${i.topic}`);
          for(const [l,v] of aeExPairs(i))meta.push(`- **${l}**：${aeFlat(v)}`);
          lines.push(...meta);
          const body=String(i.body||'').trim();
          if(body)lines.push('',`#### ${g.sec.bodyLabel||'正文'}`,'',body);
          const ns=aeNotes(i);
          if(ns.length)lines.push('','#### 划线笔记','', ...ns.map(x=>`- ${x}`));
          const cm=aeCmts(i);
          if(cm.length)lines.push('','#### 留言','', ...cm.map(x=>`- ${x}`));
          lines.push('');
        }
      }
      if(!full)lines.push('');
    }
    return lines.join('\n');
  }

  /* 全库汇总目录最右两列（只追加在最右侧，不改原有列顺序）：
     所属板块 = 6 大板块名称（复用 getDisplayModule）；核心理由 = 26-核心说明.js 里 CORE_REASONS 对应文本，没有则留空 */
  const aeModName=i=>{const m=typeof getDisplayModule==='function'?getDisplayModule(i):0;return (m&&typeof MODS!=='undefined'&&MODS[m-1])?m+'. '+MODS[m-1].n:''};
  const aeReason=i=>typeof coreReasonOf==='function'?(coreReasonOf(i)||''):'';
  function aeCatalogRows(items,full){
    const head=full
      ?['编号','栏目','专栏','跨挂栏目','标题','一句话摘要','日期','地点','关联案件','标签','原始链接','附件名列表','可见范围','发布人','添加时间','专属字段','划线笔记','留言','正文','所属板块','核心理由']
      :['编号','栏目','专栏','跨挂栏目','标题','一句话摘要','日期','地点','物种与数量','关联案件','标签','原始链接','附件名列表','所属板块','核心理由'];
    const rows=items.map(i=>{
      const s=aeSecMeta(aeSecOf(i));
      const base=[aeNo(i.id),s.n,aeJoin(i.cols),aeAlso(i),i.title||'',i.sum||'',aeDate(i),plc(i)];
      if(!full)return [...base,aeSp(i),aeCases(i),aeJoin(i.tags),i.src||'',aeFiles(i),aeModName(i),aeReason(i)];
      const exTxt=aeExPairs(i).map(([l,v])=>`${l}：${v}`).join('\n');
      return [
        ...base,aeCases(i),aeJoin(i.tags),i.src||'',aeFiles(i),
        i.vis==='public'?'公开':'只给组内',anm(i.by,i),i.at||'',
        exTxt,aeNotes(i).join('\n'),aeCmts(i).join('\n'),i.body||'',aeModName(i),aeReason(i)
      ];
    });
    return {head,rows};
  }

  function aeSecRows(g,full){
    const s=g.sec,exCols=full?(s.ex||[]).filter(([k])=>k!=='priv'):[];
    const head=full
      ?['编号','标题','一句话摘要','日期','地点','专栏','跨挂栏目','关联案件','标签','原始链接',...exCols.map(([,l])=>l),...(s.b===0?['主题']:[]),'可见范围','发布人','添加时间','最后修改','附件名列表','划线笔记','留言',s.bodyLabel||'正文']
      :['编号','标题','一句话摘要','日期','地点','专栏','跨挂栏目',...(s.id==='timeline'?['谁放的','物种与数量']:s.id==='law'?['条款']:s.id==='species'?['是否外来物种','生态风险']:[]),'关联案件','标签','原始链接','附件名列表'];
    const rows=g.items.map(i=>{
      const ex=i.ex||{};
      if(!full){
        const mid=s.id==='timeline'?[ex.who||'',aeSp(i)]:s.id==='law'?[ex.article||'']:s.id==='species'?[ex.alien||'',ex.risk||'']:[];
        return [aeNo(i.id),i.title||'',i.sum||'',aeDate(i),plc(i),aeJoin(i.cols),aeAlso(i),...mid,aeCases(i),aeJoin(i.tags),i.src||'',aeFiles(i)];
      }
      const exMap=Object.fromEntries(aeExPairs(i));
      return [
        aeNo(i.id),i.title||'',i.sum||'',aeDate(i),plc(i),aeJoin(i.cols),aeAlso(i),aeCases(i),aeJoin(i.tags),i.src||'',
        ...exCols.map(([,l])=>exMap[l]||''),
        ...(s.b===0?[i.topic||'']:[]),
        i.vis==='public'?'公开':'只给组内',anm(i.by,i),i.at||'',i.ed||'',aeFiles(i),
        aeNotes(i).join('\n'),aeCmts(i).join('\n'),i.body||''
      ];
    });
    return {head,rows};
  }

  function aeBuildHTML(data,opt){
    const day=today(),full=opt.mode==='full';
    const title=`小鸟重案组资料库 · ${full?'全库完整版':'全库目录'}（${day}）`;
    const dist=data.groups.map(g=>`${esc(g.sec.n)} ${g.items.length}`).join('、');
    const head=`<p class="f">导出日期：${day} · 范围：${opt.scope==='public'?'仅公开资料':'全部资料（组内 + 公开）'} · 共 ${data.items.length} 条（${data.groups.length} 个栏目：${dist}）</p>`;
    const parts=data.groups.map(g=>`<h2>${esc(g.sec.n)}（${g.items.length} 条）</h2>`+g.items.map(i=>{
      const ex=i.ex||{},rows=[];
      const add=(k,v)=>{if(v)rows.push(`<p class="f"><b>${esc(k)}</b>：${esc(v)}</p>`)};
      add('专栏',aeJoin(i.cols));add('跨挂栏目',aeAlso(i));add('摘要',i.sum);add('日期',aeDate(i));add('地点',plc(i));
      if(!full){
        if(i.sec==='timeline')add('谁放的',ex.who);
        add('物种与数量',aeSp(i));
        if(i.sec==='law')add('条款',ex.article);
        if(i.sec==='species'){add('是否外来物种',ex.alien);add('生态风险',ex.risk)}
      }
      add('关联案件',aeCases(i));add('标签',aeJoin(i.tags));add('原始链接',i.src);add('附件',aeFiles(i));
      if(full){
        add('可见范围',i.vis==='public'?'公开':'只给组内');add('发布人',anm(i.by,i));
        for(const [l,v] of aeExPairs(i))add(l,v);
      }
      let extra='';
      if(full){
        if(i.body)extra+=mdToHTML(i.body);
        const ns=aeNotes(i);if(ns.length)extra+=`<p class="f"><b>划线笔记</b></p>`+ns.map(x=>`<p class="f">· ${esc(x)}</p>`).join('');
        const cm=aeCmts(i);if(cm.length)extra+=`<p class="f"><b>留言</b></p>`+cm.map(x=>`<p class="f">· ${esc(x)}</p>`).join('');
      }
      return `<h3>${esc(aeNo(i.id)+' '+(i.title||'（无标题）'))}</h3>`+rows.join('')+extra;
    }).join('')).join('');
    return docHTML(title,head+parts);
  }

  /* 多个文件不再连续触发多次下载（浏览器会拦住第二个），统一打成一个 zip 只下一次 */
  async function aeRunExport(opt,pw){
    const data=aeCollect(opt);
    if(!data.items.length){toast('当前筛选下没有可导出的资料');return false}
    const day=today(),full=opt.mode==='full',tag=full?'全库全文':'全库目录';
    const out=[];let printHTML='',tplMiss=false;
    for(const f of opt.fm){
      if(f==='Markdown'){
        const md=aeBuildMarkdown(data,opt);
        out.push([`小鸟重案组_${tag}_${day}.md`,new Blob([md],{type:'text/markdown;charset=utf-8'})]);
      }else if(f==='Excel'){
        await loadScript('vendor/xlsx.full.min.js');
        const wb=XLSX.utils.book_new(),used=new Set();
        const sum=aeCatalogRows(data.items,false);
        const info=[
          ['小鸟重案组全库导出',full?'含正文完整版':'轻量全库目录','导出日期：'+day,'共 '+data.items.length+' 条'],
          ['说明','按实际分类去重输出（31 处官方适宜放生水域单独成表），跨挂专栏/栏目已标注；私人联系方式已剥离；仅列附件文件名；摘要采用「事实——用处」写法，已标注所属板块、核心（54）/侦探室物证（26）标签及核心理由。'],
          []
        ];
        const wsAll=XLSX.utils.aoa_to_sheet([...info,sum.head,...sum.rows.map(r=>r.map(aeCell))]);
        XLSX.utils.book_append_sheet(wb,wsAll,aeSheetName('全库汇总目录',used));
        for(const g of data.groups){
          const sr=aeSecRows(g,full);
          const ws=XLSX.utils.aoa_to_sheet([sr.head,...sr.rows.map(r=>r.map(aeCell))]);
          XLSX.utils.book_append_sheet(wb,ws,aeSheetName(g.sec.n,used));
        }
        const buf=XLSX.write(wb,{bookType:'xlsx',type:'array'});
        out.push([`小鸟重案组_全库总表_${day}.xlsx`,new Blob([buf],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})]);
      }else if(f==='Word'){
        out.push([`小鸟重案组_${tag}_${day}.doc`,new Blob(['\ufeff'+aeBuildHTML(data,opt)],{type:'application/msword'})]);
      }else if(f==='PDF'){
        printHTML=aeBuildHTML(data,opt);
      }else if(f==='CSV'){
        const all=aeCatalogRows(data.items,full);
        out.push([`小鸟重案组_${tag}_${day}.csv`,new Blob([csvOf([all.head,...all.rows])],{type:'text/csv;charset=utf-8'})]);
      }
    }
    if(opt.tpl&&typeof IM_TPL!=='undefined'){
      try{
        const r=await fetch(IM_TPL.file);if(!r.ok)throw new Error('HTTP '+r.status);
        out.push([IM_TPL.name,await r.blob()]);
      }catch(e){tplMiss=true}
    }
    let zipped=false;
    if(out.length===1)saveBlob(out[0][0],out[0][1]);
    else if(out.length>1){
      const files=[];
      for(const [nm,bl] of out)files.push([nm,new Uint8Array(await bl.arrayBuffer())]);
      saveBlob(`小鸟重案组_全库导出_${day}.zip`,zipBin(files));
      zipped=true;
    }
    if(printHTML){
      if(pw){pw.document.open();pw.document.write(printHTML);pw.document.close();setTimeout(()=>pw.print(),400)}
      else toast('浏览器拦住了 PDF 打印窗口，请允许弹出窗口后再试');
    }
    if(tplMiss){
      await new Promise(r=>setTimeout(r,300));
      const a=document.createElement('a');a.href=IM_TPL.file;a.download=IM_TPL.name;document.body.appendChild(a);a.click();a.remove();
      toast('模板没打进压缩包，已单独开始下载');
    }
    return {zipped,count:out.length};
  }

  function exportAllSheet(){
    if(!member()){toast('只有登录组员能导出全库');return}
    const allSecs=aeSecs();
    const st={
      tpl:true,
      mode:'catalog',
      scope:'all',
      secs:new Set(allSecs.map(s=>s.id).filter(id=>!AE_OFF.has(id))),
      fm:new Set(['Markdown'])
    };
    sheet('导出全库','',
      '<button class="btn ghost" id="aeNo">取消</button><button class="btn lineb" id="aeCopy">复制 Markdown</button><button class="btn acc" id="aeGo">导出</button>');

    const draw=()=>{
      const cntBy={};
      S.items.forEach(i=>{if(!i.del&&(st.scope!=='public'||i.vis==='public')){const k=aeSecOf(i);cntBy[k]=(cntBy[k]||0)+1}});
      const data=aeCollect(st);
      const mdLen=data.items.length?aeBuildMarkdown(data,st).length:0;
      const hasTpl=typeof IM_TPL!=='undefined';
      const tplHTML=hasTpl?`<div class="ae-grp">
        <div class="ae-hd">
          <div class="sec" style="margin:0">1. AI 导入模板</div>
          <a class="btn ghost ae-tpl-dl" href="${IM_TPL.file}" download="${IM_TPL.name}">单独下载</a>
        </div>
        <label class="ae-rad${st.tpl?' on':''}">
          <span><b>附带下载《AI 导入模板》（.xlsx）</b><br><span class="small">让 AI 整理资料：下载《小鸟重案组_资料导入模板》（需查重时一并导出《小鸟重案组_全库目录》），一起发给任意 AI 说明需求即可。</span></span>
          <input type="checkbox" id="aeTpl"${st.tpl?' checked':''}>
        </label>
      </div>`:'';
      const n=hasTpl?1:0;
      $('shB').innerHTML=`<div class="ae-box">
        ${tplHTML}
        <div class="ae-grp">
          <div class="sec" style="margin:0">${n+1}. 导出模式</div>
          <label class="ae-rad${st.mode==='catalog'?' on':''}"><span><b>轻量全库目录</b>（推荐给 AI 查重 / 找缺口）<br><span class="small">紧凑 2–3 行格式，含编号、摘要、日期、地点、高价值专属字段、专栏/案件、标签、链接、附件名</span></span><input type="radio" name="aeMode" value="catalog"${st.mode==='catalog'?' checked':''}></label>
          <label class="ae-rad${st.mode==='full'?' on':''}"><span><b>含正文完整版</b>（给 AI 深读 / 分析 / 写稿）<br><span class="small">在目录基础上，带完整正文/法条原文、全部专属字段、划线笔记与留言</span></span><input type="radio" name="aeMode" value="full"${st.mode==='full'?' checked':''}></label>
        </div>
        <div class="ae-hd">
          <div class="sec" style="margin:0">${n+2}. 可见范围</div>
          <div class="chips">
            <button type="button" data-aescope="all" aria-pressed="${st.scope==='all'}">全部资料（组内 + 公开）</button>
            <button type="button" data-aescope="public" aria-pressed="${st.scope==='public'}">仅公开资料</button>
          </div>
        </div>
        <div class="ae-grp">
          <div class="ae-hd">
            <div class="sec" style="margin:0">${n+3}. 包含栏目</div>
            <div class="chips">
              <button type="button" data-aesel="biz">业务栏目</button>
              <button type="button" data-aesel="all">全选</button>
              <button type="button" data-aesel="none">全不选</button>
            </div>
          </div>
          <div class="ae-grid">${allSecs.map(s=>`<label class="ae-sec"><input type="checkbox" data-aesec="${s.id}"${st.secs.has(s.id)?' checked':''}><span>${esc(s.n)}</span><small>${cntBy[s.id]||0}</small></label>`).join('')}</div>
        </div>
        <div class="ae-grp">
          <div class="sec" style="margin:0">${n+4}. 文件格式（可多选）</div>
          <div class="chips">${AE_FM.map(f=>`<button type="button" data-aefm="${f}" aria-pressed="${st.fm.has(f)}">${f}${f==='Markdown'?' · 推荐给 AI':f==='Excel'?' · 分表总表':''}</button>`).join('')}</div>
        </div>
        <div class="ae-stat">
          当前选中 <b>${data.items.length}</b> 条（${data.groups.length} 个栏目）· 预计 Markdown 约 <b>${aeFmtChars(mdLen)}</b><br>
          <span class="small">自动跳过回收站、按实际分类去重、硬性剥离私人联系方式，仅列附件文件名。</span>
        </div>
      </div>`;
      if($('aeCopy'))$('aeCopy').disabled=!data.items.length;
      if($('aeGo')){
        $('aeGo').disabled=!data.items.length||!st.fm.size;
        const lbl=[...st.fm,...(st.tpl&&typeof IM_TPL!=='undefined'?['模板']:[])].join(' + ');
        $('aeGo').textContent=st.fm.size?`导出（${lbl}）`:'导出';
      }
    };
    draw();
    $('shB').onchange=e=>{
      const t=e.target;if(!t)return;
      if(t.id==='aeTpl'){st.tpl=t.checked;draw();return}
      if(t.name==='aeMode'){st.mode=t.value;draw();return}
      if(t.dataset&&t.dataset.aesec){const id=t.dataset.aesec;t.checked?st.secs.add(id):st.secs.delete(id);draw()}
    };
    $('shB').onclick=e=>{
      const sc=e.target.closest('[data-aescope]');if(sc){st.scope=sc.dataset.aescope;draw();return}
      const sl=e.target.closest('[data-aesel]');
      if(sl){
        const k=sl.dataset.aesel;
        if(k==='biz')st.secs=new Set(allSecs.map(s=>s.id).filter(id=>!AE_OFF.has(id)));
        else if(k==='all')st.secs=new Set(allSecs.map(s=>s.id));
        else st.secs=new Set();
        draw();return;
      }
      const fm=e.target.closest('[data-aefm]');
      if(fm){const f=fm.dataset.aefm;st.fm.has(f)?st.fm.delete(f):st.fm.add(f);if(!st.fm.size)st.fm.add(f);draw()}
    };
    $('aeNo').onclick=close;
    $('aeCopy').onclick=()=>{
      const data=aeCollect(st);if(!data.items.length)return;
      const md=aeBuildMarkdown(data,st);
      clip(md).then(()=>toast(`已复制 ${data.items.length} 条（约 ${aeFmtChars(md.length)}），可直接粘贴给 AI`),()=>toast('浏览器不让直接复制，请点右侧导出 Markdown 文件'));
    };
    $('aeGo').onclick=async()=>{
      const btn=$('aeGo');btn.disabled=true;btn.textContent='正在生成…';
      const pw=st.fm.has('PDF')?window.open('','_blank'):null; /* 打印窗要在点击当下同步打开，等异步生成完再开会被告拦截 */
      try{
        const ok=await aeRunExport(st,pw);
        if(ok){
          close();
          const nPdf=st.fm.has('PDF')?1:0;
          const nTpl=(st.tpl&&typeof IM_TPL!=='undefined')?1:0;
          const nFile=st.fm.size-nPdf+nTpl;
          const lbl=[...st.fm,...(nTpl?['AI导入模板']:[])].join('、');
          toast(nFile>1?`导出好了：${lbl} 已合并成一个 zip 下载${nPdf?'（PDF 另开打印窗）':''}`:`导出好了：${lbl}${nPdf&&!nFile?'':'（PDF 另开打印窗）'}`);
        }else{draw();if(pw)pw.close()}
      }catch(err){if(pw)pw.close();toast('导出失败：'+(err.message||err));draw()}
    };
  }

  document.addEventListener('click',e=>{
    const b=e.target.closest('#allExpBtn,#repAllExp');
    if(b)exportAllSheet();
  });
}
