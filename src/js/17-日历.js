/* ===== 放生日历：真正的月历（手机上按周看）、农历和常见放生日、重复规律自动算、图层、去年同期、导出到手机日历 =====
   农历以内置的 1900–2100 数据表为准（不联网）；超出范围才退回浏览器自带的 Intl 农历 */
const CN_NUM='〇一二三四五六七八九十';
const LMON={'正':1,'一':1,'二':2,'三':3,'四':4,'五':5,'六':6,'七':7,'八':8,'九':9,'十':10,'冬':11,'十一':11,'腊':12,'十二':12};
const LDAY=d=>d<=10?'初'+(d===10?'十':CN_NUM[d]):d<20?'十'+CN_NUM[d-10]:d===20?'二十':d<30?'廿'+CN_NUM[d-20]:'三十';
const LMNAME=m=>['','正月','二月','三月','四月','五月','六月','七月','八月','九月','十月','冬月','腊月'][m];
/* 农历数据表 1900–2100：每年一个数，低 4 位是闰几月，0x10000 是闰月大小（1=30天），
   0x8000…0x10 依次是正月到腊月的大小（1=30天）。通用的权威农历数据，
   比浏览器自带的 Intl 农历准（Intl 在 2027 年把正月初一算到 2 月 7 日，实际是 2 月 6 日）。 */
const LUNAR_INFO=[
  0x4bd8,0x4ae0,0xa570,0x54d5,0xd260,0xd950,0x16554,0x56a0,0x9ad0,0x55d2,0x4ae0,0xa5b6,
  0xa4d0,0xd250,0x1d255,0xb540,0xd6a0,0xada2,0x95b0,0x14977,0x4970,0xa4b0,0xb4b5,0x6a50,
  0x6d40,0x1ab54,0x2b60,0x9570,0x52f2,0x4970,0x6566,0xd4a0,0xea50,0x6e95,0x5ad0,0x2b60,
  0x186e3,0x92e0,0x1c8d7,0xc950,0xd4a0,0x1d8a6,0xb550,0x56a0,0x1a5b4,0x25d0,0x92d0,0xd2b2,
  0xa950,0xb557,0x6ca0,0xb550,0x15355,0x4da0,0xa5b0,0x14573,0x52b0,0xa9a8,0xe950,0x6aa0,
  0xaea6,0xab50,0x4b60,0xaae4,0xa570,0x5260,0xf263,0xd950,0x5b57,0x56a0,0x96d0,0x4dd5,
  0x4ad0,0xa4d0,0xd4d4,0xd250,0xd558,0xb540,0xb6a0,0x195a6,0x95b0,0x49b0,0xa974,0xa4b0,
  0xb27a,0x6a50,0x6d40,0xaf46,0xab60,0x9570,0x4af5,0x4970,0x64b0,0x74a3,0xea50,0x6b58,
  0x5ac0,0xab60,0x96d5,0x92e0,0xc960,0xd954,0xd4a0,0xda50,0x7552,0x56a0,0xabb7,0x25d0,
  0x92d0,0xcab5,0xa950,0xb4a0,0xbaa4,0xad50,0x55d9,0x4ba0,0xa5b0,0x15176,0x52b0,0xa930,
  0x7954,0x6aa0,0xad50,0x5b52,0x4b60,0xa6e6,0xa4e0,0xd260,0xea65,0xd530,0x5aa0,0x76a3,
  0x96d0,0x4afb,0x4ad0,0xa4d0,0x1d0b6,0xd250,0xd520,0xdd45,0xb5a0,0x56d0,0x55b2,0x49b0,
  0xa577,0xa4b0,0xaa50,0x1b255,0x6d20,0xada0,0x14b63,0x9370,0x49f8,0x4970,0x64b0,0x168a6,
  0xea50,0x6b20,0x1a6c4,0xaae0,0x92e0,0xd2e3,0xc960,0xd557,0xd4a0,0xda50,0x5d55,0x56a0,
  0xa6d0,0x55d4,0x52d0,0xa9b8,0xa950,0xb4a0,0xb6a6,0xad50,0x55a0,0xaba4,0xa5b0,0x52b0,
  0xb273,0x6930,0x7337,0x6aa0,0xad50,0x14b55,0x4b60,0xa570,0x54e4,0xd160,0xe968,0xd520,
  0xdaa0,0x16aa6,0x56d0,0x4ae0,0xa9d4,0xa4d0,0xd150,0xf252,0xd520
];
const LUNAR_BASE=1900;
const lLeapMonth=y=>LUNAR_INFO[y-LUNAR_BASE]&0xf;
const lLeapDays=y=>{const v=LUNAR_INFO[y-LUNAR_BASE];return (v&0xf)?(v&0x10000?30:29):0};
const lMonthDays=(y,m)=>(LUNAR_INFO[y-LUNAR_BASE]&(0x10000>>m))?30:29;
const lYearDays=y=>{const v=LUNAR_INFO[y-LUNAR_BASE];let s=348;for(let f=0x8000;f>0x8;f>>=1)if(v&f)s++;return s+lLeapDays(y)};
/* 公历（y,m,d，都是数字）→ 农历 {y,m,d,leap}；超出 1900–2100 返回 null */
function solarToLunar(y,m,d){
  if(y<1900||y>2100)return null;
  let offset=Math.round((Date.UTC(y,m-1,d)-Date.UTC(1900,0,31))/864e5);
  if(offset<0)return null;
  let i,temp=0;
  for(i=1900;i<2101&&offset>0;i++){temp=lYearDays(i);offset-=temp}
  if(offset<0){offset+=temp;i--}
  const lY=i,leap=lLeapMonth(lY);let isLeap=false;temp=0;
  for(i=1;i<13&&offset>0;i++){
    if(leap>0&&i===leap+1&&!isLeap){--i;isLeap=true;temp=lLeapDays(lY)}
    else{temp=lMonthDays(lY,i)}
    if(isLeap&&i===leap+1)isLeap=false;
    offset-=temp;
  }
  if(offset===0&&leap>0&&i===leap+1){if(isLeap){isLeap=false}else{isLeap=true;--i}}
  if(offset<0){offset+=temp;--i}
  return {y:lY,m:i,d:offset+1,leap:isLeap};
}
let LFMT=null;try{LFMT=new Intl.DateTimeFormat('zh-CN-u-ca-chinese',{year:'numeric',month:'numeric',day:'numeric',timeZone:'Asia/Shanghai'})}catch(e){LFMT=null}
const LCACHE={};
/* 公历日期（2026-05-24）→ 农历 {m:4, d:8, leap:false}；优先查内置表，超出 1900–2100 才用 Intl */
function lunarOf(ds){if(LCACHE[ds])return LCACHE[ds];
  const p=ds.split('-');let r=null;
  if(p.length===3){const t=solarToLunar(+p[0],+p[1],+p[2]);if(t)r={m:t.m,d:t.d,leap:t.leap}}
  if(!r){if(!LFMT)return null;
    let q;try{q=LFMT.formatToParts(new Date(ds+'T12:00:00+08:00'))}catch(e){return null}
    const mp=(q.find(x=>x.type==='month')||{}).value||'',dp=+((q.find(x=>x.type==='day')||{}).value||0);
    const leap=/闰/.test(mp);let mm=mp.replace(/闰|月/g,'');let m=/^\d+$/.test(mm)?+mm:LMON[mm]||0;
    r={m,d:dp,leap}}
  LCACHE[ds]=r;return r}
const ymdOf=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const addDays=(ds,n)=>{const d=new Date(ds+'T12:00:00');d.setDate(d.getDate()+n);return ymdOf(d)};
/* 某一年里所有日期的农历，按“月-日”找公历日期（只认非闰月） */
const LYEAR={};
function lunarIndex(y){if(LYEAR[y])return LYEAR[y];const idx={};let ds=y+'-01-01';
  for(let i=0;i<400;i++){const l=lunarOf(ds);if(l&&!l.leap){const k=l.m+'-'+l.d;(idx[k]||(idx[k]=[])).push(ds)}ds=addDays(ds,1);if(ds>(y+1)+'-01-31')break}
  LYEAR[y]=idx;return idx}
/* 农历某月最后一天（小月没有三十，就用廿九） */
function lunarToSolar(y,m,d){const idx=lunarIndex(y);let r=idx[m+'-'+d]||[];if(!r.length&&d===30)r=idx[m+'-29']||[];return r.filter(x=>x.startsWith(String(y))||x.startsWith(String(y+1)))}
/* 节气（清明、冬至、立春），按通用的寿星公式算，误差最多一天 */
const TERM={'立春':[2,3.87],'清明':[4,4.81],'冬至':[12,21.94]};
function termDate(y,n){const [m,C]=TERM[n],Y=y%100;const d=Math.floor(Y*0.2422+C)-Math.floor((Y-1)/4);return y+'-'+String(m).padStart(2,'0')+'-'+String(d).padStart(2,'0')}

/* 常见放生日（农历） */
const FEST=[['观音圣诞',2,19,/观音(菩萨)?(圣诞|诞辰)|观音诞/],['观音成道',6,19,/观音(菩萨)?成道/],['观音出家',9,19,/观音(菩萨)?出家/],
  ['佛诞',4,8,/佛诞|浴佛|释迦(牟尼佛)?圣诞/],['文殊圣诞',4,4,/文殊/],['普贤圣诞',2,21,/普贤/],['地藏圣诞',7,30,/地藏/],['药师圣诞',9,30,/药师/],
  ['准提圣诞',3,16,/准提/],['盂兰盆',7,15,/盂兰盆|中元/],['腊八',12,8,/腊八|释迦成道|佛成道/],['弥勒圣诞',1,1,/弥勒/],['阿弥陀佛圣诞',11,17,/阿弥陀/],['大势至圣诞',7,13,/大势至/]];
const FEST_SHOW=FEST.filter(f=>['观音圣诞','观音成道','观音出家','佛诞','文殊圣诞','普贤圣诞','地藏圣诞','药师圣诞','盂兰盆','腊八'].includes(f[0]));
const cnNum=s=>{s=String(s).trim();if(/^\d+$/.test(s))return +s;if(s==='十')return 10;if(s.startsWith('廿'))return 20+(cnNum(s.slice(1))||0);if(s.startsWith('三十'))return 30;
  if(s.startsWith('初'))return cnNum(s.slice(1));if(s.startsWith('十'))return 10+(CN_NUM.indexOf(s[1])||0);if(s.length===2&&s[1]==='十')return CN_NUM.indexOf(s[0])*10;
  if(s.length===3&&s[1]==='十')return CN_NUM.indexOf(s[0])*10+CN_NUM.indexOf(s[2]);return CN_NUM.indexOf(s)>0?CN_NUM.indexOf(s):0};
const DTOK='初[一二三四五六七八九十]|十[一二三四五六七八九]?|二十[一二三四五六七八九]?|廿[一二三四五六七八九]?|三十|\\d{1,2}';
/* 把“重复规律”的文字读成能算的规则；读不懂的部分原样列出来 */
function parseRepeat(t){t=String(t||'').trim();const rules=[],unknown=[];if(!t)return {rules,unknown};
  const tmOf=x=>((x.match(/(\d{1,2}[:：]\d{2}(?:\s*[—–~～-]+\s*\d{1,2}[:：]\d{2})?)/)||[])[1]||'').replace(/\s+/g,'');
  const parts=t.split(/[；;]/).map(x=>x.trim()).filter(Boolean);
  for(const part of parts){const time=tmOf(part);
    /* 每月……：初一、十五 / 农历初八 */
    /* 每周几（公历） */
    if(/每周|每星期|每礼拜|每個?禮拜/.test(part)){const W={'日':0,'天':0,'一':1,'二':2,'三':3,'四':4,'五':5,'六':6};const ws=[...new Set([...part.replace(/每周|每星期|每礼拜|每個?禮拜/g,' ').matchAll(/[日天一二三四五六]/g)].map(m=>W[m[0]]))];
      if(ws.length){rules.push({k:'wk',days:ws,name:'每周'+ws.map(d=>'日一二三四五六'[d]).join('、'),time});continue}unknown.push(part);continue}
    /* 每月1日、每月15号：没写“农历”的阿拉伯数字加日/号，按公历 */
    if(/每月/.test(part)&&!/农历/.test(part)&&/\d{1,2}\s*[日号]/.test(part)){const ds=[...part.matchAll(/(\d{1,2})\s*[日号]/g)].map(m=>+m[1]).filter(d=>d>=1&&d<=31);
      if(ds.length){rules.push({k:'smon',days:[...new Set(ds)],name:'每月公历'+ds.join('、')+'日',time});continue}}
    /* 每年5月1日：没写“农历”的阿拉伯数字月日，按公历 */
    if(/每年/.test(part)&&!/农历/.test(part)){const m=part.match(/(\d{1,2})\s*月\s*(\d{1,2})\s*[日号]?/);if(m&&+m[1]>=1&&+m[1]<=12&&+m[2]>=1&&+m[2]<=31){rules.push({k:'yr',m:+m[1],d:+m[2],name:`每年公历${+m[1]}月${+m[2]}日`,time});continue}}
    if(/每月/.test(part)){const ds=[...part.matchAll(new RegExp(DTOK,'g'))].map(m=>cnNum(m[0])).filter(d=>d>=1&&d<=30);
      if(ds.length){rules.push({k:'mon',days:[...new Set(ds)],name:'每月农历'+ds.map(LDAY).join('、'),time});continue}
      unknown.push(part);continue}
    const frags=part.split(/[、，,\/]|暨|及/).map(x=>x.trim()).filter(Boolean);
    let subj='';
    for(let fr of frags){let hit=false;const time=tmOf(fr);
      /* “观音圣诞、成道、出家”这种，后面省掉了“观音” */
      const sm=fr.match(/(观音|文殊|普贤|地藏|药师|准提|弥勒|阿弥陀|大势至)/);if(sm)subj=sm[1];else if(subj&&/^(圣诞|成道|出家)/.test(fr))fr=subj+fr;
      /* 括号里写了农历日子：（二月十九）（七月十五 8:00） */
      const md=[...fr.matchAll(new RegExp('(正|[一二三四五六七八九十]{1,2}|冬|腊)月('+DTOK+')','g'))];
      const named=FEST.filter(f=>f[3].test(fr));
      if(md.length){md.forEach(m=>{const mm=LMON[m[1]]||cnNum(m[1]);const dd=cnNum(m[2]);if(mm&&dd){rules.push({k:'lun',m:mm,d:dd,name:(named[0]?named[0][0]:LMNAME(mm)+LDAY(dd)),time});hit=true}})}
      else if(named.length){const ap=/法会|前后|最后一天|圆满/.test(fr)&&!/诞|成道|出家|盂兰盆|腊八/.test(fr)||/最后一天|圆满/.test(fr);named.forEach(f=>rules.push({k:'lun',m:f[1],d:f[2],name:f[0]+(ap?'（法会多在这天前后）':''),time,approx:ap}));hit=true}
      const tm=Object.keys(TERM).find(n=>fr.includes(n));
      if(tm&&!/水陆|法会期间|前后/.test(fr)){rules.push({k:'term',n:tm,name:tm,time});hit=true}
      else if(tm&&/前后/.test(fr)){rules.push({k:'term',n:tm,name:tm+'前后',time,approx:true});hit=true}
      if(!hit)unknown.push(fr.replace(/^[（(]|[)）]$/g,''))}}
  /* 同一天只留一条 */
  const seen2=new Set(),out=rules.filter(r=>{const k=r.k+(r.m||'')+'-'+(r.d||'')+(r.n||'')+(r.days||[]).join(',');if(seen2.has(k))return false;seen2.add(k);return true});
  return {rules:out,unknown:[...new Set(unknown)].filter(x=>!/^[\s\d:：（）()—-]*$/.test(x))}}
/* 某条日历在一个日期范围里的所有日子：写明的日期（实线）+ 按规律算出来的（虚线） */
function calOcc(it,from,to){const out=[];
  const {rules}=parseRepeat(it.ex&&it.ex.repeat);
  if(it.d1){
    let a=it.d1,b=it.d2&&it.d2>=it.d1?it.d2:it.d1,n=0;
    /* 写明了起止的一段日期：带重复规律（如「每月十五」）或跨度超过两周的，不是天天都有活动，
       只算首、末两天，中间交给重复规律推算，免得一条“全年 12 场”在日历里天天出现 */
    if(b>a&&(rules.length||(new Date(b+'T12:00:00')-new Date(a+'T12:00:00'))/864e5>14)){[a,b].forEach(d=>{if(d>=from&&d<=to)out.push({ds:d,it,src:'set'})});a=b+1}
    while(a<=b&&n++<60){if(a>=from&&a<=to)out.push({ds:a,it,src:'set'});a=addDays(a,1)}}
  if(!rules.length)return out;
  const y1=+from.slice(0,4),y2=+to.slice(0,4);
  for(let y=y1-1;y<=y2;y++)for(const r of rules){let ds=[];
    if(r.k==='lun')ds=lunarToSolar(y,r.m,r.d);
    else if(r.k==='term')ds=y>=y1?[termDate(y,r.n)]:[];
    else if(r.k==='mon')for(let m=1;m<=12;m++)r.days.forEach(d=>ds.push(...lunarToSolar(y,m,d)));
    else if(r.k==='smon')for(let m=1;m<=12;m++)r.days.forEach(d=>{const last=new Date(y,m,0).getDate();if(d<=last)ds.push(`${y}-${String(m).padStart(2,'0')}-${String(d).padStart(2,'0')}`)});
    else if(r.k==='yr'){const last=new Date(y,r.m,0).getDate();if(r.d<=last)ds.push(`${y}-${String(r.m).padStart(2,'0')}-${String(r.d).padStart(2,'0')}`)}
    else if(r.k==='wk'&&y===y1){let a=from,n=0;while(a<=to&&n++<800){if(r.days.includes(new Date(a+'T12:00:00').getDay()))ds.push(a);a=addDays(a,1)}}
    ds.filter(d=>d>=from&&d<=to&&!out.some(o=>o.ds===d)).forEach(d=>out.push({ds:d,it,src:'calc',rule:r}))}
  return out}

/* 图层：放生日历（默认开）、放生记录（过去的，灰色）、待办截止日、田野调查 */
const CAL_L={cal:['放生日历','开'],tl:['放生记录（过去的）','灰'],todo:['待办截止日',''],field:['田野调查','']};
const calOn=k=>{const L=S.calL||(S.calL={cal:true});return !!L[k]};
function calEvents(from,to){const ev=[];const all=seen();
  if(calOn('cal'))all.filter(i=>i.sec==='calendar').forEach(i=>ev.push(...calOcc(i,from,to).map(o=>({...o,L:'cal'}))));
  if(calOn('tl'))all.filter(i=>i.sec==='timeline'&&i.d1).forEach(i=>{if(i.d1>=from&&i.d1<=to)ev.push({ds:i.d1,it:i,src:'set',L:'tl'})});
  if(calOn('todo'))all.filter(i=>i.sec==='todo'&&i.ex&&i.ex.due).forEach(i=>{if(i.ex.due>=from&&i.ex.due<=to)ev.push({ds:i.ex.due,it:i,src:'set',L:'todo'})});
  if(calOn('field'))all.filter(i=>i.sec==='field'&&i.d1).forEach(i=>{if(i.d1>=from&&i.d1<=to)ev.push({ds:i.d1,it:i,src:'set',L:'field'})});
  return ev}
/* 去年同期：去年这个农历日子（前后一天）有放生记录的 */
function lastYearHits(ds){const l=lunarOf(ds);if(!l)return [];const cands=new Set();
  /* 往回找大约一年前、农历月份相同、日子差一天以内的那几天（农历年和公历年不对齐，所以按天数找） */
  for(let k=325;k<=395;k++){const d=addDays(ds,-k),x=lunarOf(d);if(x&&x.m===l.m&&!x.leap&&Math.abs(x.d-l.d)<=1)cands.add(d)}
  return seen().filter(i=>i.sec==='timeline'&&i.d1&&cands.has(i.d1))}
const festOf=ds=>{const l=lunarOf(ds);if(!l||l.leap)return '';const nx=lunarOf(addDays(ds,1));const endM=nx&&nx.d===1;
  const f=FEST_SHOW.find(f=>f[1]===l.m&&(f[2]===l.d||(f[2]===30&&l.d===29&&endM)));
  if(f)return f[0];if(l.d===1)return '初一';if(l.d===15)return '十五';return ''};

/* 接下来最近的一场（写明的和推算的都算） */
function calNext(){const t=today(),ev=seen().filter(i=>i.sec==='calendar').flatMap(i=>calOcc(i,t,addDays(t,120))).sort((a,b)=>a.ds.localeCompare(b.ds));if(!ev.length)return '';const e=ev[0],d=Math.round((new Date(e.ds+'T12:00:00')-new Date(t+'T12:00:00'))/864e5);
  return `<div class="calnext"><button type="button" class="calnext-b" data-cday="${e.ds}" title="点开看这一天"><span class="cn-k">最近一场</span><span class="cn-t">${esc(e.it.title)}</span><span class="cn-d">${esc(e.ds.slice(5).replace('-','/'))}${e.src==='calc'?' 推算':''}</span><span class="cn-n${d===0?' today':''}">${d===0?'今天':d===1?'明天':'还有 '+d+' 天'}</span></button></div>`}
/* 一天的详情 */
function calDay(ds){const ev=calEvents(ds,ds),l=lunarOf(ds),ly=lastYearHits(ds),f=festOf(ds);
  const row=e=>{const it=e.it,L=e.L;
    return `<div class="place" style="margin-top:8px"><div class="small">${esc(CAL_L[L][0])}${e.src==='calc'?` · 按“${esc(e.rule.name)}”推算${e.rule.approx?'（大概）':''}，去之前最好再确认`:''}${e.rule&&e.rule.time?' · '+esc(e.rule.time):''}</div>
      <h2 style="margin:2px 0"><button class="exp" data-goto="${it.id}" style="font-size:inherit;text-align:left">${esc(it.title)}</button></h2>
      ${(it.ex&&it.ex.site)||plc(it)?`<div class="small">地点：${esc((it.ex&&it.ex.site)||plc(it))}</div>`:''}</div>`};
  sheet(`${+ds.slice(5,7)} 月 ${+ds.slice(8)} 日${l?' · 农历'+(l.leap?'闰':'')+LMNAME(l.m)+LDAY(l.d):''}`,
    `${f?`<div class="note">${esc(f)}${['初一','十五'].includes(f)?'：很多寺庙这天有放生':'：常见的放生日'}</div>`:''}
    ${ly.length?`<div class="note" style="margin-top:8px"><b>去年同期</b>：去年这个农历日子前后有 ${ly.length} 条放生记录${ly.slice(0,5).map(i=>`<div><button class="exp" data-goto="${i.id}">${esc(i.d1)} ${esc(i.title)}</button></div>`).join('')}</div>`:''}
    ${ev.length?ev.map(row).join(''):'<p class="small">这天没有安排。</p>'}`,
    '<button class="btn ghost" id="cdNo">关闭</button>');$('cdNo').onclick=close}

/* 日历本体：电脑上月视图，手机上默认按周看（也能切） */
function calView(){if(!LFMT)return '<div class="note">这个浏览器算不了农历，日历只能按列表看。换新一点的浏览器就好。</div>';
  const mode=S.calMode||(isPhone()?'week':'month');const t=today();const base=S.calAt||t;
  let from,to,title;
  if(mode==='month'){const y=+base.slice(0,4),m=+base.slice(5,7);from=`${y}-${String(m).padStart(2,'0')}-01`;const last=new Date(y,m,0).getDate();to=`${y}-${String(m).padStart(2,'0')}-${last}`;title=`${y} 年 ${m} 月`}
  else{const d=new Date(base+'T12:00:00'),wd=(d.getDay()+6)%7;from=addDays(base,-wd);to=addDays(from,6);title=`${+from.slice(5,7)}月${+from.slice(8)}日 — ${+to.slice(5,7)}月${+to.slice(8)}日`}
  const ev=calEvents(mode==='month'?addDays(from,-7):from,mode==='month'?addDays(to,7):to),by={};ev.forEach(e=>(by[e.ds]||(by[e.ds]=[])).push(e));
  const unk=seen().filter(i=>i.sec==='calendar'&&i.ex&&i.ex.repeat).map(i=>[i,parseRepeat(i.ex.repeat)]).filter(([i,p])=>p.unknown.length);
  const cell=ds=>{const l=lunarOf(ds),f=festOf(ds),es=by[ds]||[],ly=calOn('ly')?lastYearHits(ds).length:0,out=ds.slice(0,7)!==from.slice(0,7)&&mode==='month',big=!!f&&!['初一','十五'].includes(f);
    const lab=l?(l.d===1?(l.leap?'闰':'')+LMNAME(l.m):LDAY(l.d)):'';
    const cap=mode==='month'?3:20;
    return `<button type="button" class="cd${ds===t?' today':''}${out?' out':''}${f?' fest':''}${big?' big':''}" data-cday="${ds}" aria-label="${ds}${f?'，'+esc(f):''}${es.length?'，'+es.length+' 项':''}">
      <span class="cdtop"><span class="cdn">${+ds.slice(8)}</span>${ds===t?'<em class="cdtoday">今天</em>':''}${ly?`<em class="cly" title="去年同期有放生记录">去年 ${ly}</em>`:''}</span><span class="cdl" title="${esc(f||lab)}">${esc(f||lab)}</span>
      <span class="cde">${es.slice(0,cap).map(e=>`<i class="ev ev-${e.L}${e.src==='calc'?' calc':''}" title="${esc(e.L==='cal'?((e.it.ex&&e.it.ex.site)||e.it.title):e.it.title)}${e.src==='calc'?'（推算）':''}">${esc(e.L==='cal'?((e.it.ex&&e.it.ex.site)||e.it.title):e.it.title)}</i>`).join('')}${es.length>cap?`<i class="ev more">还有 ${es.length-cap} 项</i>`:''}</span></button>`};
  let grid='';
  if(mode==='month'){const d0=new Date(from+'T12:00:00'),wd=(d0.getDay()+6)%7;let ds=addDays(from,-wd);const cells=[];do{cells.push(ds);ds=addDays(ds,1)}while(ds<=to||cells.length%7);grid=`<div class="cgrid">${['一','二','三','四','五','六','日'].map(w=>`<div class="cw">${w}</div>`).join('')}${cells.map(cell).join('')}</div>`}
  else{const cells=[];for(let k=0;k<7;k++)cells.push(addDays(from,k));grid=`<div class="cweek">${cells.map(ds=>`<div class="cwrow"><div class="cwd">周${'一二三四五六日'[(new Date(ds+'T12:00:00').getDay()+6)%7]}<b>${+ds.slice(5,7)}/${+ds.slice(8)}</b></div>${cell(ds)}</div>`).join('')}</div>`}
  return `<div class="calbox${mode==='week'?' weekmode':''}">
    <div class="calbar"><button type="button" class="btn ghost calnav" data-cnav="-1" aria-label="上一${mode==='month'?'个月':'周'}">‹</button><b>${title}</b><button type="button" class="btn ghost calnav" data-cnav="1" aria-label="下一${mode==='month'?'个月':'周'}">›</button>
      <button type="button" class="btn ghost caltoday" data-cnav="0">今天</button><span class="ac-sp"></span>
      <div class="chips calmode" style="margin:0"><button type="button" data-cmode="month" aria-pressed="${mode==='month'}">月</button><button type="button" data-cmode="week" aria-pressed="${mode==='week'}">周</button></div></div>
    <div class="chips calleg">${Object.entries(CAL_L).map(([k,[n]])=>`<button type="button" data-clay="${k}" aria-pressed="${calOn(k)}"><i class="dotl ev-${k}"></i>${n}</button>`).join('')}<button type="button" data-clay="ly" aria-pressed="${calOn('ly')}">去年同期</button></div>
    ${grid}
    <p class="small calnote">实线＝写明的日期，虚线＝按重复规律推算（去之前最好再确认）。点一天看详情。</p>
    <div class="chips calics"><button type="button" class="btn ghost" data-ics="1">导出到手机日历（.ics）</button></div>
    ${unk.length?`<details class="fold"${S.calUnk?' open':''} id="calUnk"><summary>有 ${unk.length} 条的重复规律有一部分算不出日子（比如水陆法会、日期见公告），要手填</summary><div class="fkids">${unk.map(([i,p])=>`<div class="place"><b>${esc(i.title)}</b><div class="small">算不出来的部分：${p.unknown.map(esc).join('、')}${p.rules.length?`；算得出来的：${p.rules.map(r=>esc(r.name)).join('、')}`:''}</div><div class="chips" style="margin-top:4px"><button type="button" data-edit="${i.id}">填日期</button></div></div>`).join('')}</div></details>`:''}
  </div>`}
if(typeof document!=='undefined'){
  document.addEventListener('click',e=>{const b=e.target.closest('[data-cnav],[data-cmode],[data-clay],[data-cday],[data-ics]');if(!b)return;
    if(b.dataset.cnav!==undefined){const n=+b.dataset.cnav,mode=S.calMode||(isPhone()?'week':'month');const base=S.calAt||today();
      if(n===0)S.calAt=today();else if(mode==='month'){const d=new Date(base.slice(0,7)+'-01T12:00:00');d.setMonth(d.getMonth()+n);S.calAt=ymdOf(d)}else S.calAt=addDays(base,7*n);render();return}
    if(b.dataset.cmode){S.calMode=b.dataset.cmode;render();return}
    if(b.dataset.clay){const L=S.calL||(S.calL={cal:true});L[b.dataset.clay]=!L[b.dataset.clay];render();return}
    if(b.dataset.cday){calDay(b.dataset.cday);return}
    if(b.dataset.ics){calICS();return}});
  document.addEventListener('toggle',e=>{if(e.target.id==='calUnk')S.calUnk=e.target.open},true)}

/* 导出 .ics：今天起一年内的放生日历（写明的和推算的），全天事件，提前一天提醒；活动改了要重新导一次 */
function calICS(){const from=today(),to=addDays(from,365),ev=seen().filter(i=>i.sec==='calendar').flatMap(i=>calOcc(i,from,to));
  if(!ev.length){toast('接下来一年里没有能导出的日子');return}
  const esc2=s=>String(s||'').replace(/\\/g,'\\\\').replace(/[,;]/g,m=>'\\'+m).replace(/\r?\n/g,'\\n');
  const fold=l=>{const out=[];let s=l;while(new TextEncoder().encode(s).length>73){let k=Math.min(s.length,60);while(new TextEncoder().encode(s.slice(0,k)).length>73)k--;if(/[\uD800-\uDBFF]/.test(s[k-1]||''))k--;out.push(s.slice(0,k));s=' '+s.slice(k)}out.push(s);return out.join('\r\n')};
  const st=new Date().toISOString().replace(/[-:]/g,'').replace(/\.\d+/,'');
  const L=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//xiaoniao//bird82//ZH','CALSCALE:GREGORIAN','X-WR-CALNAME:小鸟重案组 放生日历','X-WR-TIMEZONE:Asia/Shanghai'];
  ev.forEach(e=>{const it=e.it,d=e.ds.replace(/-/g,''),d2=addDays(e.ds,1).replace(/-/g,''),site=(it.ex&&it.ex.site)||plc(it)||'';
    L.push('BEGIN:VEVENT',`UID:bird82-${it.id}-${d}@xiaoniao`,`DTSTAMP:${st}`,`DTSTART;VALUE=DATE:${d}`,`DTEND;VALUE=DATE:${d2}`,
      fold('SUMMARY:'+esc2((e.src==='calc'?'（推算）':'')+it.title)),...(site?[fold('LOCATION:'+esc2(site))]:[]),
      fold('DESCRIPTION:'+esc2((e.src==='calc'?'按“'+e.rule.name+'”推算，去之前最好再确认。':'')+(it.ex&&it.ex.repeat?'重复规律：'+it.ex.repeat+'。':'')+(e.rule&&e.rule.time?'时间：'+e.rule.time+'。':''))),
      'BEGIN:VALARM','ACTION:DISPLAY','TRIGGER:-PT12H',fold('DESCRIPTION:'+esc2('明天：'+it.title)),'END:VALARM','END:VEVENT')});
  L.push('END:VCALENDAR');saveBlob(`小鸟重案组_放生日历_${today()}.ics`,new Blob([L.join('\r\n')+'\r\n'],{type:'text/calendar;charset=utf-8'}));
  toast(`导出了 ${ev.length} 个日子。用手机打开这个文件就能加进日历；活动改了要重新导一次`)}
