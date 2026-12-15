(() => {
  'use strict';
  const experimentGroups = [
    {id:'A', label:'单体 ReAct', path:'单体 Planner 承担规划和业务执行，再由 Speaker 组织答复。',
      question:'同一批商家问题，原链路在哪一步开始答偏？',
      check:'先核对最终答复与工具证据，再记录每条轨迹的工具次数、Token 用量和端到端延迟。'},
    {id:'B', label:'结构化拆分', path:'Planner 输出结构化任务，Business Agent 按任务取证，Speaker 汇总。',
      question:'只交接业务域、主需、参数与计划，下游能否找对技能？',
      check:'核对支付场景和渠道是否完整，Business Agent 是否围绕当前诉求查证。对照 A 组的意图判定和答复质量。'},
    {id:'C', label:'补充上下文', path:'沿用 B 组的任务契约，另传和当前诉求有关的历史事实。',
      question:'“刚才那笔”指的是哪笔交易？补充上一轮已确认的场景，会不会查错业务？',
      check:'在相同多轮样本上对照 B 组，检查历史指代能否还原、是否重复追问、证据是否仍对应本轮诉求。'},
    {id:'D', label:'简单问题直达', path:'对信息充分的轻量诉求，Planner 将答复依据交给 Speaker。',
      question:'哪些咨询可以省去业务执行，哪些仍然必须取证？',
      check:'在简单问题上核对答复质量、Token 和 P95/P99 延迟；在需要取证的问题上检查错误跳过 Business Agent 的情形。'}
  ];
  const sections = [
    ['contract','规划与取证'],['history','多轮上下文'],['training','Planner 训练样本'],['evaluation','四组离线对照']
  ];
  function lane(name, action) {
    return '<div class="svd-lane"><dt>'+name+'</dt><dd>'+action+'</dd></div>';
  }
  window.serviceDesign = function(root) {
    const panel = document.createElement('section');
    panel.className='tech-section svd';
    panel.setAttribute('aria-label','检查客服任务交接与离线对照');
    panel.innerHTML='<h3>一次支付咨询怎样交给下游</h3>'+
      '<p class="svd-intro">我参与了 Planner 的结构化交接与条件路由设计。这里用一个改写的团购支付问题，展示不同节点各自拿到什么信息。</p>'+
      '<div class="svd-switch" role="group" aria-label="选择技术视图"></div><div class="svd-body"></div>';
    const nav=panel.querySelector('.svd-switch');
    const body=panel.querySelector('.svd-body');
    let group='B', history='included';
    function addChoices(container, options, key, current, pick) {
      for(const [id,label] of options) {
        const button=document.createElement('button');
        button.type='button';
        button.dataset[key]=id;
        button.textContent=label;
        button.setAttribute('aria-pressed',String(current===id));
        button.addEventListener('click',()=>{
          container.querySelectorAll('button').forEach(item=>item.setAttribute('aria-pressed',String(item===button)));
          pick(id);
        });
        container.append(button);
      }
    }
    function showEvaluation(){
      body.innerHTML='<h4>同一批样本，改变哪项设计？</h4>'+
        '<p>997 条例行样例用于定位意图误判、技能误调和规划错误。下列四组是离线实验设计，指标列出每组要核验的问题。</p>'+
        '<div class="svd-picks" role="group" aria-label="选择离线对照组"></div><div class="svd-eval" aria-live="polite"></div>';
      const output=body.querySelector('.svd-eval');
      function select(id) {
        group=id;
        const g=experimentGroups.find(item=>item.id===id);
        output.innerHTML='<h5>'+g.id+' 组 · '+g.label+'</h5><dl>'+lane('执行方式',g.path)+lane('要回答的问题',g.question)+lane('检查方法',g.check)+'</dl>';
      }
      addChoices(body.querySelector('.svd-picks'),experimentGroups.map(g=>[g.id,g.id+' · '+g.label]),'svdGroup',group,select);
      select(group);
    }
    function showHistory(){
      body.innerHTML='<h4>“刚才那笔”需要沿用哪些信息？</h4>'+
        '<blockquote>上一轮，商家已说明是顾客在线购买团购。本轮追问：“刚才那笔换了个顾客也一样，下一步查什么？”</blockquote>'+
        '<div class="svd-picks" role="group" aria-label="选择上下文条件"></div><div class="svd-context" aria-live="polite"></div>';
      const output=body.querySelector('.svd-context');
      function select(id) {
        history=id;
        output.innerHTML=id==='included'?
          '<dl>'+lane('已知场景','顾客在线购买团购。上一轮提到的微信支付与支付宝仍是当前核查对象。')+
          lane('本轮更新','商家报告换一位顾客后仍可复现。这是商家观察，尚不能确定支付渠道的配置状态。')+
          lane('下一步','沿用已确认的场景查规则与可见状态。若结果仍不足，再确认支付页提示和影响范围。')+'</dl>':
          '<dl>'+lane('只看当前话语','只能得知另一位顾客也碰到同一现象。“刚才那笔”的交易场景和支付渠道均待确认。')+
          lane('下一步','补齐指代的交易场景与渠道，再选取证路径。可从已有记录恢复的参数，应先从记录读取。')+'</dl>';
      }
      addChoices(body.querySelector('.svd-picks'),[['current','仅本轮'],['included','本轮＋相关历史']],'svdHistory',history,select);
      select(history);
    }
    function showTraining(){
      body.innerHTML='<h4>怎样把一段客服轨迹变成 Planner 监督样本？</h4>'+
        '<p>我参与了新 Planner 的 SFT 方案设计。下面沿用同一则支付咨询，说明输入、标签和质检分别要保留什么。</p>'+
        '<dl>'+lane('训练输入','使用作出规划时已经可见的商家问题、所指交易场景和相关历史。后续工具才查到的渠道状态要留给执行阶段。')+
        lane('监督目标','从历史对话与 ReAct 轨迹反解析业务域、主需、参数、目标和浅层步骤，形成结构化标签。此例的目标是核实两种渠道的适用条件与状态。')+
        lane('人工核验','可用能力更强的模型生成候选标签，再逐项核对商家原话。把“无法选择”标成“账户未开通”引入了尚未查证的原因，应退回修正。')+'</dl>';
    }
    function showContract(){
      body.innerHTML='<h4>商家具体想解决什么？</h4><blockquote>“顾客买我们店的团购，结账时选不了微信支付和支付宝，我该怎么设置？”</blockquote>'+
        '<dl>'+lane('Planner｜确定主需','归入资金结算，提取线上团购和两种渠道，把核查适用条件与当前状态列为目标。')+
        lane('Business Agent｜取得证据','按目标选择业务技能，分别核对渠道规则和可见状态。缺少账户状态时，保留这个待核查项。')+
        lane('Speaker｜组织答复','先说明查到的适用条件和可操作的下一步。仍然无法定位，再请商家补充报错原文和影响范围。')+'</dl>'+
        '<details class="svd-json"><summary>查看这个例子的任务 JSON</summary><pre></pre></details>';
      body.querySelector('pre').textContent=JSON.stringify(window.serviceExampleContract(),null,2);
    }
    function switchView(id) {
      if(id==='evaluation')showEvaluation();
      else if(id==='history')showHistory();
      else if(id==='training')showTraining();
      else showContract();
    }
    addChoices(nav,sections,'svdView','contract',switchView);
    switchView('contract');
    root.prepend(panel);
  };
})();
