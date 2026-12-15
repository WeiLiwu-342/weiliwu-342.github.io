(() => {
  'use strict';

  const firstQuestion = '看看江畔站近7天的发电量';
  const stationQuestion = '江畔站近3天的发电量';
  const deviceQuestion = '江畔站3号逆变器近3天的日均直流电压';
  const allQuestion = '所有电站近3天的发电量';
  const metricTitles = {generation:'发电量', revenue:'收益', charge:'储能充电量', discharge:'储能放电量', voltage:'3 号逆变器日均直流电压'};
  const fields = ['scope','range','metric'];
  const empty = () => ({scope:null, range:null, metric:null});
  const esc = v => String(v ?? '').replace(/[&<>"']/g, s => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[s]));
  const fmt = (n, digits) => n.toLocaleString('zh-CN', {minimumFractionDigits:digits,maximumFractionDigits:digits});
  const digits = {'一':'1','两':'2','二':'2','三':'3','七':'7'};
  const decimal = t => digits[t] || t;
  const cnDigits = '零一二三四五六七八九';
  function dateNumber(value) {
    if (/^\d+$/.test(value)) return Number(value);
    const s=value.replace(/〇/g,'零').replace(/两/g,'二');
    if (s.includes('十')) {
      const [tens,units]=s.split('十');
      return (tens?cnDigits.indexOf(tens):1)*10+(units?cnDigits.indexOf(units):0);
    }
    return Number(Array.from(s,c=>cnDigits.indexOf(c)).join(''));
  }
  const yearPart='(\\d{4}|[〇零一二三四五六七八九]{4})年';
  const dayPart='(\\d{1,2}|[一二三]?十[一二三四五六七八九]?|[一二两三四五六七八九])';
  const monthDay='(?:'+yearPart+')?'+dayPart+'月'+dayPart+'[日号]';
  const dateBoundary='(?<![\\d〇零一二两三四五六七八九十])';
  const calendarSpan=new RegExp('(?:从|自)?'+dateBoundary+monthDay+'(?:至|到|~|—|–|-)'+
    '(?:(?:'+yearPart+')?'+dayPart+'月)?'+dayPart+'[日号]','g');
  const calendarDay=new RegExp(dateBoundary+monthDay,'g');
  const isoDay=(year,month,day)=>[year,month,day].map((x,i)=>String(dateNumber(x)).padStart(i?2:4,'0')).join('-');
  const button = (question, label) => '<button type="button" class="eq-choice" data-eq-question="'+esc(question)+'">'+esc(label||question)+'</button>';

  function interpret(text, data, prior, pending) {
    const q = text.normalize('NFKC').toLowerCase().replace(/\s/g,'');
    let rest = q;
    const seen = empty();
    const errors = [];
    function consume(pattern) {
      const matches = [...rest.matchAll(pattern)];
      rest = rest.replace(pattern,' ');
      return matches;
    }
    function reject(message, slot, choices) { errors.push({message,slot,choices}); }
    const scopes = [];
    for (const [key,station] of Object.entries(data.stations)) {
      const names=[station.name.replace(/站$/,'电站'),station.name,station.id.toLowerCase()];
      for (const name of names) {
        if (!rest.includes(name)) continue;
        scopes.push(key);
        rest=rest.split(name).join(' ');
      }
    }
    const allowed = Object.keys(data.stations).filter(k => data.stations[k].allowed);
    const stationChoices = allowed.map(k=>data.stations[k].name);
    const denied = scopes.find(k=>!data.stations[k].allowed);
    if (denied) return {kind:'denied',message:data.stations[denied].name+'不在演示账号的授权范围内。本轮已在查询前停止。',choices:[stationQuestion,allQuestion]};
    const all = consume(/(?:所有|全部|各个|每个|全部的|所有的)(?:已授权的?|授权的?|有权(?:限)?的?|可访问的?)?(?:电站|站点|站)|(?:已授权|可访问|有权限|有权)的?(?:全部)?(?:电站|站点)|全站|全部/g).length;
    const distinct = [...new Set(scopes)];
    if (distinct.length+Number(Boolean(all))>1) reject('问题里有多个站点范围。请选择一个电站，或查看全部已授权电站的合计。','scope',[...stationChoices,'所有电站']);
    else if (all) seen.scope='all';
    else if (distinct.length) seen.scope=distinct[0];
    if (/站/.test(rest.replace(/电站|站点|本站/g,''))) reject('没有匹配到这个电站。该样例可以查询东湖站或江畔站。','scope',stationChoices);

    const requestedDates=[];
    function addDate(range,label) {
      const resolved=data.resolveRange(range);
      requestedDates.push(resolved ? {start:resolved.start,end:resolved.end,label} : null);
    }
    const baseYear=data.days[data.days.length-1].slice(0,4);
    for (const [,y,m,d,endYear,endMonth,endDay] of consume(calendarSpan)) {
      const start=isoDay(y||baseYear,m,d), end=isoDay(endYear||y||baseYear,endMonth||m,endDay);
      addDate({start,end},start+' 至 '+end);
    }
    for (const [,y,m,d] of consume(calendarDay)) {
      const day=isoDay(y||baseYear,m,d);
      addDate({start:day,end:day},day);
    }
    const explicitPairs=consume(/(?:从|自)?(?<!\d)(\d{4}-\d{2}-\d{2})(?:至|到|~|—|–|\.\.|-)(\d{4}-\d{2}-\d{2})(?!\d)/g);
    for (const [,start,end] of explicitPairs) addDate({start,end},start+' 至 '+end);
    const explicitDays=consume(/(?<!\d)(\d{4}-\d{2}-\d{2})(?!\d)/g);
    for (const [,day] of explicitDays) addDate({start:day,end:day},day);
    const offsets={'今天':0,'今日':0,'当天':0,'昨天':1,'昨日':1,'前天':2,'前日':2};
    for (const [label] of consume(/今天|今日|当天|昨天|昨日|前天|前日/g)) {
      const date=data.days[data.days.length-1-offsets[label]];
      addDate({start:date,end:date},label+'（'+date+'）');
    }
    if (consume(/最近一周|近一周|过去一周|最近一星期|近一星期|本周|这周/g).length) addDate('7','近 7 天');
    const periods=consume(/(?:最近|过去|近|这)?([0-9]+|[零〇一二两三四五六七八九十]+)(?:个)?[天日]/g);
    for (const m of periods) { const count=decimal(m[1]); addDate(count,'近 '+count+' 天'); }
    const unsupportedDate=/年|月|星期|上礼拜|明天|本日|小时|季度|年度|旬|周|[0-9]+[-/.][0-9]+|[之以][前后]|[天日][前后]|开始|结束|从|截至|至|截止|到|[~—–]/.test(rest);
    if (unsupportedDate || requestedDates.some(r=>!r) || requestedDates.length>1) {
      reject('时间范围需要确认。样例覆盖 '+data.days[0]+' 至 '+data.days[data.days.length-1]+'；起始日期需早于或等于结束日期。可输入“6月9日到11日”或完整 ISO 日期。','range',['昨天','前天','近3天']);
    } else if (requestedDates.length===1) {
      seen.range=requestedDates[0];
    }

    const metricNames=[];
    if (consume(/(?:储能(?:系统)?)?充[、和与或]?放电量/g).length) metricNames.push('charge','discharge');
    if (consume(/(?:储能(?:系统)?)?充电量/g).length) metricNames.push('charge');
    if (consume(/(?:储能(?:系统)?)?放电量/g).length) metricNames.push('discharge');
    if (consume(/发电收益|总?收益|收入/g).length) metricNames.push('revenue');
    if (consume(/总?发电量|发了多少(?:度)?电|发多少(?:度)?电|发电/g).length) metricNames.push('generation');
    const hasVoltage=consume(/日均直流电压|平均直流电压|直流电压|日均电压|平均电压|电压/g).length;
    const device=consume(/(?:第)?([0-9]+|[一二三四五六七八九十]+)(?:号|#)(?:逆变器)?|逆变器(?:编号)?([0-9]+)(?:号)?/g);
    const wrongDevice=device.some(m=>decimal(m[1]||m[2])!=='3');
    const deviceMention = /逆变器|测点|设备/.test(rest) || device.length>0;
    if (hasVoltage || deviceMention) {
      if (!wrongDevice&&hasVoltage&&device.length) metricNames.push('voltage');
      else reject('设备样例收录了 3 号逆变器的日均直流电压。请确认设备和测点后再查询。','metric',[metricTitles.voltage]);
    }
    if (metricNames.length===1) seen.metric=metricNames[0];
    if (metricNames.length>1) reject('一次可核对一个指标。想先看哪一项？','metric',[...new Set(metricNames)].map(k=>metricTitles[k]));
    const isFollow=/^(那|那么|再|换|改|继续|只|还是|沿用|同一)|呢[?？。!！]*$|上一轮|刚才|同一个|同一站|这个站|这些站/.test(q);
    const base=pending || (isFollow && prior) || empty();
    const plan=Object.fromEntries(fields.map(key=>[key,seen[key]||base[key]||null]));
    const inherited=fields.filter(key=>!seen[key]&&base[key]);
    if (/同比|环比|比较|对比|相比|最大|最小|最高|最低|峰值|排名|排行|每小时|实时|预测|为什么|原因/.test(q))
      return {kind:'unsupported',message:'这个样例支持区间合计、设备日均电压和逐日明细。比较、归因、预测和实时统计需要其他查询能力。',choices:[stationQuestion,deviceQuestion]};
    if (errors.length) {
      for (const e of errors) plan[e.slot]=null;
      return {kind:'clarify',plan,message:errors.map(e=>e.message).join(' '),choices:errors[0].choices};
    }
    // Only interpret the supported local grammar. Unrecognized qualifiers must not silently change a query.
    rest=rest.replace(/请问|帮我|麻烦|我想|想知道|能不能|可以|查询|查看|看一下|看看|查一下|看下|查下|查|看|告诉我|是多少|有多少|多少|怎么样|如何|情况|数据|指标|逐日|每天|趋势|合计|总计|总共|一共|汇总|统计|区间|电站|站点|本站|那么|上一轮|刚才|继续|沿用|同一个|同一站|这个站|这些站|改成|换成|改为|换为|换下|再查|那|改|换|只|再|还是|请|我|的|呢|吗|吧|啊|和|及|与|到|至|、|[?？。!！，,；;：:\s]/g,'');
    if (rest || fields.every(k=>!seen[k])) return {kind:'unsupported',message:'暂时无法把这句话确定为一个支持的查询。可以试试“江畔站近3天的发电量”，再追问“那收益呢？”。',choices:[stationQuestion,deviceQuestion,allQuestion]};
    if (!plan.scope) return {kind:'clarify',plan,message:'想查哪座电站？也可以选择全部已授权电站。',choices:[...stationChoices,'所有电站']};
    if (!plan.range) return {kind:'clarify',plan,message:'想查哪天或哪个区间？样例从 2026-06-08 到 2026-06-14。',choices:['昨天','近3天','近7天']};
    if (!plan.metric) return {kind:'clarify',plan,message:'想看哪项站级指标？如果要查设备，也可以指定逆变器和测点。',choices:Object.values(metricTitles)};
    if (plan.scope==='all'&&plan.metric==='voltage') return {kind:'clarify',plan:{...plan,scope:null},message:'3 号逆变器属于具体电站。请指定要查看哪座电站的设备。',choices:stationChoices};
    return {kind:'ready',plan,explicit:seen,inherited};
  }

  function execute(plan,data) {
    const keys=plan.scope==='all' ? Object.keys(data.stations).filter(k=>data.stations[k].allowed) : [plan.scope];
    if (!keys.length||keys.some(key=>!data.stations[key]?.allowed)) return null;
    const details=keys.map(k=>data.query(k,plan.metric,plan.range));
    if (details.some(r=>r.denied)) return null;
    const first=details[0], digits=first.metric.digits;
    const val=details.reduce((n,r)=>n+r.value,0);
    const daily=first.rows.map((row,i)=>({day:row.day,value:details.reduce((n,r)=>n+r.rows[i].value,0)}));
    return {details,first,digits,val,daily};
  }

  function resultMarkup(out,parsed) {
    const {details,first,digits,val,daily}=out, {plan,inherited}=parsed;
    const fieldsShown={scope:'站点',range:'日期范围',metric:'指标'};
    const scope=plan.scope==='all'?'全部已授权电站':first.station.name;
    const params={scope:details.map(x=>x.station.name),metric:metricTitles[plan.metric],start_date:first.start,end_date:first.end};
    if (plan.metric==='voltage') params.inverter_no=3;
    const intent=plan.metric==='voltage'?'设备测点优先进入 Text2SQL':'标准电站指标优先走业务 API';
    const routes=details.map(r=>'<li><strong>'+esc(r.station.name)+'</strong> '+esc(r.route)+'<br><span>'+esc(r.trace[1])+'</span></li>').join('');
    const evidence=daily.map(row=>'<tr><td>'+esc(row.day)+'</td>'+details.map(r=>'<td>'+fmt(r.rows.find(x=>x.day===row.day).value,digits)+'</td>').join('')+(details.length>1?'<td>'+fmt(row.value,digits)+'</td>':'')+'</tr>').join('');
    return '<section class="eq-answer" data-eq-status="ready"><p class="eq-label">查询结果</p><div class="eq-number" data-eq-value>'+fmt(val,digits)+' <small>'+esc(first.metric.unit)+'</small></div>'+
      '<p class="eq-answer-meaning">'+esc(scope+' · '+metricTitles[plan.metric]+' · '+first.meaning)+'</p>'+
      '<p>'+esc(first.start===first.end?first.start:first.start+' 至 '+first.end)+'，共 '+daily.length+' 天。'+(plan.scope==='all'?'范围已收敛到 '+esc(details.map(x=>x.station.name).join('、'))+'。':'')+'</p>'+
      '<div class="eq-trace"><div><h4>问题解析</h4><p>'+esc(scope)+' · '+esc(plan.range.label)+' · '+esc(metricTitles[plan.metric])+'</p><small>'+esc(inherited.length?'沿用上文的'+inherited.map(k=>fieldsShown[k]).join('、'):'本轮明确给出查询条件')+'</small></div>'+
      '<div><h4>初始路由</h4><p>'+intent+'</p><small>'+(plan.metric==='voltage'?'同时出现电站和设备时，站名限定设备范围。':'执行前核对站点授权，随后检查日期覆盖。')+'</small></div>'+
      '<div><h4>实际取数</h4><ul>'+routes+'</ul></div></div>'+
      '<details class="eq-evidence"><summary>核对逐日数据与模拟查询参数</summary><div class="eq-scroll"><table><thead><tr><th>日期</th>'+
      details.map(r=>'<th>'+esc(r.station.name)+'（'+esc(first.metric.unit)+'）</th>').join('')+(details.length>1?'<th>合计</th>':'')+'</tr></thead><tbody>'+evidence+'</tbody></table></div>'+
      '<pre>'+esc(JSON.stringify(params,null,2))+'</pre></details></section>';
  }

  window.mountEnergyChat=function(root,data) {
    const panel=document.createElement('section');
    panel.className='eq-chat';panel.setAttribute('aria-label','自然语言问数工作台');
    panel.innerHTML='<header><h3>向电站数据提问</h3><p>用一句话查指标，再追问另一个时间或测点。本地模拟日表覆盖 2026-06-08 至 06-14；例如，“昨天”指 06-13。</p></header>'+
      '<div class="eq-examples" aria-label="查询示例">'+button(stationQuestion,'站级指标 · 近 3 天')+button(deviceQuestion,'同站设备 · 近 3 天')+button(allQuestion,'全部有权电站')+button(firstQuestion,'接口缺两天')+'</div>'+
      '<div class="eq-history"></div><form class="eq-form"><label>你的问题<input type="text" name="energy-question" data-eq-input maxlength="180" autocomplete="off" placeholder="例如：江畔站近3天的收益"></label><button type="submit" data-eq-run>发送问题</button></form>'+
      '<div class="eq-current" aria-live="polite"></div><div class="eq-actions"><div class="eq-followups"></div><button type="button" data-eq-reset>新会话</button></div>';
    root.prepend(panel);
    const current=panel.querySelector('.eq-current'),follow=panel.querySelector('.eq-followups'),input=panel.querySelector('[data-eq-input]'),history=panel.querySelector('.eq-history');
    let prior=null,pending=null,turns=[];
    function run(value) {
      const question=value.trim();if(!question){input.focus();return;}
      const parsed=interpret(question,data,prior,pending);
      const ans=parsed.kind==='ready'?execute(parsed.plan,data):null;
      let answer,desc;
      if (ans) {
        prior={...parsed.plan};pending=null;
        answer=resultMarkup(ans,parsed);
        desc=fmt(ans.val,ans.digits)+' '+ans.first.metric.unit;
      } else {
        pending=parsed.kind==='clarify'?{...parsed.plan}:null;prior=null;
        const status=parsed.kind==='clarify'?'需要确认':parsed.kind==='denied'?'权限检查已阻止查询':'未执行查询';
        desc=status;
        answer='<section class="eq-answer eq-prompt" data-eq-status="'+esc(parsed.kind)+'"><h4>'+status+'</h4><p>'+esc(parsed.message||'当前站点未通过授权核验。')+'</p></section>';
      }
      history.innerHTML=turns.length?'<details><summary>查看此前 '+turns.length+' 轮问答</summary><ol>'+turns.map(t=>'<li>'+esc(t.question)+'<br><span>'+esc(t.desc)+'</span></li>').join('')+'</ol></details>':'';
      turns.push({question,desc});if(turns.length>10)turns.shift();
      current.innerHTML='<p class="eq-question"><span>本轮提问</span> '+esc(question)+'</p>'+answer;
      const next=ans?[parsed.plan.metric==='revenue'?'那发电量呢？':'那收益呢？',parsed.plan.metric==='discharge'?'那充电量呢？':'那放电量呢？','改为近3天']:parsed.choices||[stationQuestion];
      follow.innerHTML=next.map(q=>button(q)).join('');
      input.value='';
    }
    panel.querySelector('form').addEventListener('submit',e=>{e.preventDefault();run(input.value)});
    panel.addEventListener('click',e=>{
      const b=e.target.closest('button');if(!b)return;
      if (b.hasAttribute('data-eq-question'))run(b.dataset.eqQuestion);
      if (b.hasAttribute('data-eq-reset')){
        prior=null;pending=null;turns=[];input.value='';history.replaceChildren();follow.replaceChildren();
        current.innerHTML='<p class="eq-empty">可以从上方示例开始，也可以直接输入一个电站问题。</p>';input.focus();
      }
    });
    run(firstQuestion);
    return panel;
  };
})();
