(() => {
  'use strict';

  const cases = {
    station: {
      label:'查整站', question:'栖桐示例电站昨天发了多少电？', route:'业务 API',
      steps:[
        ['对象','“电站”指定了整站范围，问句里没有设备限定。'],
        ['指标','所需结果是单日发电量，标准站级工具就能接收站点和日期。'],
        ['交给下一步','把站点和“昨天”对应的日期交给发电量工具。先确定查询对象，再看返回值。']
      ]
    },
    device: {
      label:'查站内设备', question:'栖桐示例电站的逆变器 A 昨天发了多少电？', route:'Text2SQL',
      steps:[
        ['对象','同一个站名限定设备归属，实际要看的对象缩小到逆变器 A。'],
        ['指标','仍然问单日发电量，但整站合计不能回答一台设备的问题。'],
        ['交给下一步','设备级词优先命中，把站点、设备和日期随原问题交给问数服务。']
      ]
    },
    hybrid: {
      label:'未命中强规则', question:'昨天逐小时看，哪个时段的输出最高？', route:'混合判定',
      steps:[
        ['召回','问句没有明确的站点词或设备词。结合对话上下文，在 API 和 Text2SQL 两组能力描述里分别召回候选。'],
        ['重排与复核','比较候选与所需指标、粒度是否相符，再由模型从候选中选择。语义判定、模型选择和入选能力共同支持 API 时，才放行该路径。'],
        ['降级','重排服务不可用时沿用语义判定。模型复核不可用时仍沿用语义判定，并保留已有的重排候选。']
      ]
    }
  };
  const fields=['设备','日期','发电量（kWh）','峰值功率（kW）'];
  const values=[
    ['逆变器 A','06-08','144','31'],
    ['逆变器 B','06-08','132','29']
  ];
  const csv=[fields,...values].map(row=>row.join(',')).join('\n');
  const markdown=[fields,fields.map(()=>'---'),...values].map(row=>'| '+row.join(' | ')+' |').join('\n');
  const replies={
    csv:{label:'CSV 可读', format:'CSV', text:csv, note:'先读取 CSV，用原问题挑选输出列。'},
    markdown:{label:'CSV 读取失败', format:'Markdown 表格', text:markdown, note:'CSV 未成功读取，改用同一回执内的 Markdown 表格。'},
    none:{label:'两种表都缺失', format:'无可用表格', text:'', note:'没有可读取的结果，无法给出设备数值；保留本次查询的失败状态。'}
  };
  const metrics=[
    {label:'查发电量',question:'两台逆变器昨天各发了多少电？',column:2},
    {label:'查峰值功率',question:'两台逆变器昨天各自的峰值功率是多少？',column:3}
  ];

  function node(tag, value, className) {
    const el=document.createElement(tag);
    if(value!==undefined) el.textContent=value;
    if(className) el.className=className;
    return el;
  }
  function controls(host, label, options, attr, pick) {
    host.setAttribute('role','group');
    host.setAttribute('aria-label',label);
    const buttons=options.map(([id,text])=>{
      const b=node('button',text);
      b.type='button';
      b.setAttribute(attr,id);
      host.append(b);
      b.addEventListener('click',()=>{select(id);pick(id);});
      return b;
    });
    function select(id) {
      for(const b of buttons) b.setAttribute('aria-pressed',String(b.getAttribute(attr)===id));
    }
    select(options[0][0]);
  }

  window.energyDesign=function(root) {
    const panel=node('section',undefined,'tech-section ed-design');
    panel.setAttribute('aria-label','问数路由与结果适配');
    panel.innerHTML='<h3>问的是整座电站，还是站内的一台设备？</h3>'+
      '<p>对照下面的问句，观察哪个词改变了数据来源。站名、设备和回执均为虚构示例，浏览器在本地演示判断过程。</p>'+
      '<div class="ed-buttons" data-ed-cases></div>'+
      '<div class="ed-result" aria-live="polite"><blockquote data-ed-question></blockquote><p class="ed-route">查询路径 <strong data-ed-route></strong></p><dl data-ed-steps></dl></div>'+
      '<h4>查到表之后，怎样保留问题要的列？</h4>'+
      '<p>试着让 CSV 读取失败，再把问题从发电量换成峰值功率。比较取数来源、原始字段与最后呈现的列。</p>'+
      '<div class="ed-buttons" data-ed-sources></div><div class="ed-buttons" data-ed-metrics></div>'+
      '<div class="ed-response" aria-live="polite"><blockquote data-ed-metric-question></blockquote><p data-ed-source-note></p>'+
      '<div data-ed-output></div></div>'+
      '<details class="ed-raw"><summary>查看当前示例回执</summary><pre data-ed-raw-text></pre></details>';
    const $=selector=>panel.querySelector(selector);
    function showCase(id) {
      const entry=cases[id];
      $('[data-ed-question]').textContent=entry.question;
      $('[data-ed-route]').textContent=entry.route;
      const steps=$('[data-ed-steps]');
      steps.replaceChildren();
      for(const [term,definition] of entry.steps) steps.append(node('dt',term),node('dd',definition));
    }
    let source='csv', metric=0;
    function showReply() {
      const reply=replies[source], query=metrics[metric];
      $('[data-ed-metric-question]').textContent=query.question;
      $('[data-ed-source-note]').textContent=reply.note;
      $('[data-ed-raw-text]').textContent=reply.text||'本次没有可用的表格。';
      const host=$('[data-ed-output]');
      host.replaceChildren();
      if(!reply.text) return;
      const lines=reply.text.split('\n');
      // Both local fixtures contain simple cells without delimiters or newlines inside a value.
      const rows=source==='csv'
        ? lines.map(line=>line.split(','))
        : lines.filter((_,index)=>index!==1).map(line=>line.slice(1,-1).split('|').map(value=>value.trim()));
      const table=node('table');
      table.createCaption().textContent='从'+reply.format+'中保留的字段';
      const head=table.createTHead(), body=table.createTBody();
      rows.forEach((row,i)=>{
        const tr=(i?body:head).insertRow();
        for(const column of [0,1,query.column]) {
          const cell=node(i?'td':'th',row[column]);
          if(!i) cell.scope='col';
          tr.append(cell);
        }
      });
      host.append(table);
    }
    controls($('[data-ed-cases]'),'对照三种路由情形',Object.entries(cases).map(([id,c])=>[id,c.label]),'data-ed-case',showCase);
    controls($('[data-ed-sources]'),'选择示例回执状态',Object.entries(replies).map(([id,r])=>[id,r.label]),'data-ed-source',id=>{source=id;showReply();});
    controls($('[data-ed-metrics]'),'选择问句指标',metrics.map((item,i)=>[String(i),item.label]),'data-ed-metric',id=>{metric=Number(id);showReply();});
    showCase('station');
    showReply();
    const calendar=node('details',undefined,'ed-raw');
    calendar.append(node('summary','时间条件如何处理跨年和倒序？'));
    calendar.append(node('p','例如，2023 年 12 月到 2024 年 2 月应展开为 2023-12-01 至 2024-02-29，二月的末日按实际日历确定。'));
    calendar.append(node('p','若同年起始月份晚于结束月份，原工程的预处理会保留原表达，不会把它自动交换成一个看似有效的区间。交互演示中的日表只覆盖示例周。'));
    panel.append(calendar);
    root.prepend(panel);
  };
})();
