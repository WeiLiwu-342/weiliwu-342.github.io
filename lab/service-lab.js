/* Locally constructed cases. All conversation turns and evidence below are fixtures. */
(() => {
  'use strict';

  const cases = [
    {
      id: 'payment', label: '团购支付异常', title: '顾客下单时，两个支付方式都选不了',
      turns: [
        {
          label: '首次咨询', question: '顾客买团购券时，微信和支付宝都选不了。是我店里没开通吗？怎么设置？',
          answer: '你反馈的是顾客在团购收银台无法选择这两种方式。可以先核对团购商品和下单入口，并看收银台有没有提示。如果仍然不可选，麻烦告诉我提示原文，以及其他顾客购买同一商品时能否付款，再判断要从哪里排查。',
          domain: '资金结算', need: '支付渠道开通与异常', intent: '确认不可用原因，获得处理指引',
          params: {'交易场景':'团购券下单','支付方式':['微信支付','支付宝支付']}, investigation: true,
          objective: '核对适用条件和可用状态，确认哪些原因有证据支持。',
          steps: ['核对团购支付场景与适用指引','检查可用的渠道状态证据','先给可执行的检查方向，再按需澄清'],
          context: '首次提问，交易场景和两个渠道均由商家在本轮明确给出。',
          reason: '商家同时问原因和设置方法。确认门店是否需要配置，取决于业务证据。',
          evidence: [
            ['商家反馈','购买团购券时，收银台的微信和支付宝均不可选。'],
            ['模拟指引检索','排查维度包括商品、订单、顾客账号与渠道状态；当前样例没有门店配置结果。']
          ],
          boundary: '缺少报错与影响范围，无法归因到门店配置。'
        },
        {
          label: '补充影响范围', question: '还是刚才那张券。另一个顾客能付，只有最先那位一直不行。',
          answer: '你补充了同一张券有其他顾客能付款。我们可以先沿这位顾客本次下单的环节排查，暂时不用改整店设置。请把他看到的提示原文发来，并说明提示出现在选支付方式时，还是点确认支付之后。',
          domain:'资金结算', need:'支付渠道异常排查', intent:'缩小当前异常的影响范围',
          params:{'关联对象':'上一轮的团购券','影响范围':'一位顾客反馈异常','同商品其他顾客':'商家反馈可支付'}, investigation:true,
          objective:'承接同一商品，结合新反馈缩小原因范围。',
          steps:['恢复上一轮的交易场景','核对新增的同商品对照信息','询问出错环节与提示原文'],
          context:'“刚才那张券”指上一轮的团购券。同商品其他顾客可支付是本轮新增信息。',
          reason:'对象与渠道沿用上轮，影响范围已缩小；订单与渠道状态仍未知。',
          evidence:[['已知对照','商家称同商品的另一位顾客支付成功，未说明使用的是哪个渠道。'],['状态核对','样例无当笔订单的异常明细，也无法读取顾客账号状态。']],
          boundary:'一次成功支付不能证明所有渠道、所有订单或顾客账号均正常。'
        },
        {
          label:'改问如何收集信息', question:'先不用查原因了，我让同事问清楚。应该记录哪几项？',
          answer:'记录团购商品、进入收银台的路径、异常发生的环节、页面提示原文，以及同一商品是否有其他顾客遇到同样问题。如果转发截图，先遮住姓名、电话和付款信息。',
          domain:'资金结算', need:'支付异常信息收集', intent:'获得排查信息清单',
          params:{'沿用场景':'团购支付','本轮目标':'整理反馈清单'}, investigation:false,
          objective:'沿用支付场景，直接给出负责同事可以记录的字段。',
          steps:['识别诉求已从查因切换为收集信息','整理已有上下文并给出清单'],
          context:'保留团购支付这个主题；“先不用查原因”结束了上一轮的调查诉求。',
          reason:'回答信息清单即可完成本轮任务，无需读取订单或渠道状态。',
          evidence:[['会话上下文','沿用团购券与支付异常场景，用于组织清单。']],
          boundary:'只提供信息清单，当前故障原因仍待核实。'
        }
      ]
    },
    {
      id:'product', label:'商品修改与送审', title:'修改了商品图片，怎么确认新版已经提交？',
      turns:[
        {
          label:'流程咨询', question:'我改了商品主图，怎样确认自己有没有把新版提交审核？',
          answer:'可以先核对当前修改稿的版本，再查看是否有对应的提交回执或审核记录。只看到新图片，说明编辑内容有变化，还要看提交记录才能确认是否送审。',
          domain:'商品管理',need:'商品变更流程',intent:'了解如何核对送审状态',
          params:{'修改内容':'商品主图','问题类型':'流程咨询'},investigation:false,
          objective:'给出核对版本和回执的通用方法。',
          steps:['区分流程说明和查询实际商品','说明版本及提交记录的核对方法'],
          context:'商家询问核对方法，本轮未指明要查询某一商品。',
          reason:'问题可以用流程说明回答，无需调取单件商品状态。',
          evidence:[['样例流程说明','编辑版本和提交回执是两项独立记录，可用版本标识核对。']],
          boundary:'本轮未读取商品记录，答复只说明核对方法。'
        },
        {
          label:'查询当前版本', question:'那帮我看这个演示商品吧，新图是第二版。它现在有回执了吗？',
          answer:'这条演示商品记录里能看到第二版主图修改稿。提交历史只有第一版的回执，暂未查到第二版的提交回执。可以先核对第二版修改稿的提交状态，再决定是否需要提交。',
          domain:'商品管理',need:'商品修改送审状态',intent:'查询当前版本的回执',
          params:{'商品':'演示商品','查询版本':'第二版','修改内容':'商品主图'},investigation:true,
          objective:'读取当前修改稿与提交历史，按版本判断是否有匹配回执。',
          steps:['关联上轮的主图修改诉求','读取演示商品修改稿与提交历史','核对回执对应版本'],
          context:'“新图”承接上一轮的主图修改。第二版与演示商品由本轮明确指定。',
          reason:'从通用方法转为核对具体版本，需要回执记录。',
          evidence:[['模拟商品修改稿','第二版 · 主图变更已保存。'],['模拟提交历史','第一版有提交回执，第二版没有匹配记录。']],
          boundary:'只能说未查到第二版的回执；不能据此宣称审核被拒。'
        }
      ]
    }
  ];

  const roleNames={planner:'Planner',business:'Business Agent',speaker:'Speaker'};
  const safe = value => String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const list = rows => '<ul>'+rows.map(row=>'<li>'+safe(row)+'</li>').join('')+'</ul>';
  const block = (label,value) => '<div class="svl-fact"><dt>'+safe(label)+'</dt><dd>'+safe(value)+'</dd></div>';

  function contract(turn) {
    return {
      '主需问题列表': [{'业务域':turn.domain,'主需问题':turn.need,'用户诉求':[{
        '诉求':turn.intent,'关键参数':turn.params,
        '浅层规划':{'objective':turn.objective,'steps':turn.steps}
      }]}],
      requires_further_investigation:turn.investigation
    };
  }

  window.serviceExampleContract = () => contract(cases[0].turns[0]);
  window.serviceLab = function(root) {
    const panel=document.createElement('section');
    panel.className='svl';panel.setAttribute('aria-label','商家服务多轮案例');
    panel.innerHTML='<div class="svl-banner"><div><label for="svl-case">选择商家会话</label><select id="svl-case" data-svl-case></select></div><h3 data-svl-title></h3><p>按项目流程构造的离线案例。状态、回执与对话均为演示数据。</p></div>'+
      '<nav class="svl-turns" aria-label="切换对话轮次"></nav>'+
      '<div class="svl-grid"><section class="svl-dialog"><h4>商家与助手</h4><div data-svl-dialog></div></section>'+
      '<section class="svl-inspect"><h4>本轮处理链路</h4><div class="svl-route"></div><p class="svl-why"></p><div class="svl-observe"></div>'+
      '<details class="svl-contract"><summary>查看本轮 Planner JSON</summary><pre data-svl-json></pre></details></section></div>'+
      '<div class="svl-pager"><button type="button" data-svl-prev>上一轮</button><button type="button" data-svl-next>下一轮</button><span data-svl-status role="status" aria-live="polite"></span></div>';
    root.prepend(panel);
    const $=sel=>panel.querySelector(sel);
    const selector=$('[data-svl-case]');
    selector.innerHTML=cases.map(c=>'<option value="'+safe(c.id)+'">'+safe(c.label)+'</option>').join('');
    let entry=cases[0], index=0, role='planner';
    function inspect(){
      const t=entry.turns[index];
      panel.querySelectorAll('[data-svl-role]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.svlRole===role)));
      const label=role==='planner'?'意图与交接':role==='business'?'业务取证':'答复依据';
      let contents;
      if(role==='planner'){
        const params=Object.entries(t.params).map(([k,v])=>k+' · '+(Array.isArray(v)?v.join('、'):v));
        contents='<dl>'+block('业务域 / 主需',t.domain+' / '+t.need)+block('商家诉求',t.intent)+block('关键参数',params.join('　'))+block('上下文',t.context)+'</dl>';
      }else if(role==='business'){
        contents='<dl>'+t.evidence.map(([key,val])=>block(key,val)).join('')+'</dl><p class="svl-limit">'+safe(t.boundary)+'</p>';
      }else{
        contents='<dl>'+block('答复目标',t.objective)+block('结论边界',t.boundary)+'</dl><strong class="svl-handoff">本轮执行计划</strong>'+list(t.steps);
      }
      $('.svl-observe').innerHTML='<h5>'+safe(label)+'</h5>'+contents;
    }
    function render(){
      const t=entry.turns[index];
      $('[data-svl-title]').textContent=entry.title;
      $('.svl-turns').innerHTML=entry.turns.map((step,i)=>'<button type="button" data-svl-turn="'+i+'"'+(i===index?' aria-current="step"':'')+'><small>第 '+(i+1)+' 轮</small>'+safe(step.label)+'</button>').join('');
      const earlier=entry.turns.slice(0,index);
      const history=earlier.length?'<details class="svl-history"><summary>查看前 '+earlier.length+' 轮对话</summary>'+earlier.map(old=>'<p><b>商家</b> '+safe(old.question)+'</p><p><b>助手</b> '+safe(old.answer)+'</p>').join('')+'</details>':'';
      $('[data-svl-dialog]').innerHTML=history+'<div class="svl-bubble svl-merchant"><small>商家</small><p>'+safe(t.question)+'</p></div>'+
        '<div class="svl-bubble svl-reply"><small>助手</small><p data-svl-answer>'+safe(t.answer)+'</p></div>'+
        '<div class="svl-evidence"><strong>本轮可用依据</strong>'+list(t.evidence.map(row=>row.join(' · ')))+'</div>';
      const roles=t.investigation?['planner','business','speaker']:['planner','speaker'];
      $('.svl-route').innerHTML=roles.map(r=>'<button type="button" data-svl-role="'+r+'">'+roleNames[r]+'</button>').join('<span aria-hidden="true">→</span>');
      $('.svl-why').textContent=t.reason;
      $('[data-svl-json]').textContent=JSON.stringify(contract(t),null,2);
      $('[data-svl-prev]').disabled=index===0;
      $('[data-svl-next]').disabled=index===entry.turns.length-1;
      $('[data-svl-status]').textContent='当前第 '+(index+1)+' 轮，共 '+entry.turns.length+' 轮';
      inspect();
    }
    selector.addEventListener('change',()=>{entry=cases.find(c=>c.id===selector.value);index=0;role='planner';render();});
    panel.addEventListener('click',event=>{
      const button=event.target.closest('button');
      if(!button||!panel.contains(button)||button.disabled)return;
      if(button.hasAttribute('data-svl-role')){role=button.dataset.svlRole;inspect();return;}
      const turnClick=button.hasAttribute('data-svl-turn');
      if(turnClick)index=Number(button.dataset.svlTurn);
      else if(button.hasAttribute('data-svl-next'))index++;
      else if(button.hasAttribute('data-svl-prev'))index--;
      else return;
      role='planner';render();
      if(turnClick||button.disabled)$('[data-svl-turn][aria-current="step"]').focus({preventScroll:true});
    });
    render();
  };
})();
