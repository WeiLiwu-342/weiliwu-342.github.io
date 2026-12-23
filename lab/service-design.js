(() => {
  'use strict';

  const experimentGroups = [
    {id:'A', label:'单体 ReAct', path:'Planner 既判断诉求又负责查询，Speaker 组织答复。',
      question:'商家问支付设置，系统在哪一步把“不能选”当成“没开通”？',
      check:'逐项比对商家原话、工具结果与回复。记录首次出现无依据判断的节点，以及工具次数、Token 用量和端到端延迟。'},
    {id:'B', label:'结构化拆分', path:'Planner 输出结构化任务，Business Agent 按目标取证，Speaker 根据证据回答。',
      question:'拆开角色后，两种支付方式是否都能查到对应规则？',
      check:'对照 A 组，检查交易场景与渠道是否齐全、是否选对业务技能，以及答复是否区分通用规则与本店状态。'},
    {id:'C', label:'补充上下文', path:'在 B 组的任务中补充与本轮有关的历史事实。',
      question:'商家说“同一张券”，助手能否沿用上轮场景，同时保留另一位顾客付款渠道未知这一点？',
      check:'与 B 组比较指代还原、重复追问和无依据归因。重点检查有没有把一人付款成功推断为两种渠道均正常。'},
    {id:'D', label:'简单问题直达', path:'商家改问信息清单后，Planner 将已有事实交给 Speaker，跳过业务查询。',
      question:'省去一次查询，哪些答复仍然完整？',
      check:'检查清单是否遗漏关键信息，记录 Token 用量和 P95、P99 延迟。用首轮支付异常反查是否误跳过了取证。'}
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
    panel.innerHTML='<h3>从商家提问到取证计划</h3>'+
      '<p class="svd-intro">同一张团购券，首轮查规则，第二轮缩小排查范围，第三轮只需列清单。下面用模拟会话拆解分流依据。</p>'+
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
      body.innerHTML='<h4>同一批样本，怎样比较四种设计？</h4>'+
        '<p>997 条例行评测样例用于定位意图误判、技能误调和规划错误。切换对照组，查看各自的检查方法。</p>'+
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
      body.innerHTML='<h4>另一位顾客付得了，能证明什么？</h4>'+
        '<blockquote>还是刚才那张券。另一位顾客能付款，最先那位按你说的试了还是选不了。</blockquote>'+
        '<div class="svd-picks" role="group" aria-label="选择上下文条件"></div><div class="svd-context" aria-live="polite"></div>';
      const output=body.querySelector('.svd-context');
      function select(id) {
        history=id;
        output.innerHTML=id==='included'?
          '<dl>'+lane('沿用上轮','顾客购买抖音团购，微信支付和支付宝都选不了。')+
          lane('新增事实','同一张券有一人能付款，另一人重试仍失败。成功订单使用的渠道未知，无法据此判定两种渠道都正常。')+
          lane('此时再追问','确认另一位顾客用了哪种支付方式，以及原顾客在哪一步遇到了什么提示。可提供原文或遮住姓名、电话和支付信息的页面截图。')+'</dl>':
          '<dl>'+lane('本轮可见','同一张券出现两种付款结果。仅凭这句话无法还原交易入口和具体支付方式。')+
          lane('还缺什么','需要恢复上一轮的交易场景和受影响渠道，否则会重复询问商家已经提供的信息。')+'</dl>';
      }
      addChoices(body.querySelector('.svd-picks'),[['current','仅本轮'],['included','本轮＋相关历史']],'svdHistory',history,select);
      select(history);
    }
    function showTraining(){
      body.innerHTML='<h4>如何避免把事后结果写进训练标签？</h4>'+
        '<p>我参与了 Planner 的 SFT 方案设计。以首次咨询为例，把输入截在商家提问结束时。</p>'+
        '<dl>'+lane('训练输入','保留商家原话和当时已知的场景、渠道、城市与行业。第二轮才知道另一位顾客能付款，这条信息不能提前出现。')+
        lane('监督目标','从历史 ReAct 轨迹提取业务域、主需和诉求。每条诉求配上概述、关键参数和取证计划，再标记本轮是否需要继续调查。')+
        lane('人工核验','核对两种支付方式是否齐全。把“无法选择”标成“未开通”，或把“先查规则”标成“先索要截图”，都应退回修正。')+'</dl>';
    }
    function showContract(){
      const task=window.serviceExampleContract();
      const need=task['主需问题列表'][0];
      const request=need['用户诉求'][0];
      const guide=request.planner_react_guide;
      body.innerHTML='<h4>顾客选不了支付方式，门店就需要开通吗？</h4>'+
        '<blockquote>我在南京开宠物店。顾客买抖音团购时，微信和支付宝都选不了。店里需要开通吗？怎么设置？</blockquote>'+
        '<dl class="svd-fields"></dl>'+
        '<div class="svd-boundary"><strong>答复依据</strong>模拟指引列出了商品范围、下单入口、订单提示和渠道开通记录。查询没有返回门店记录，助手可以说明如何核对，无法判定门店未开通。</div>'+
        '<details class="svd-json"><summary>查看首轮 Planner JSON</summary><pre></pre></details>';
      const fields=body.querySelector('.svd-fields');
      function field(label, key, value) {
        const row=document.createElement('div');
        row.className='svd-lane';
        const title=document.createElement('dt');
        const name=document.createElement('code');
        const content=document.createElement('dd');
        name.textContent=key;
        title.append(label,name);
        content.textContent=value;
        row.append(title,content);
        fields.append(row);
        return content;
      }
      field('业务分类','主需问题列表',need['业务域']+' · '+need['主需问题']);
      field('本轮目标','用户诉求',request['诉求']);
      const params=field('商家已提供','关键参数','');
      params.className='svd-params';
      for(const [label,value] of Object.entries(request['关键参数'])){
        const item=document.createElement('span');
        item.textContent=label+' · '+(Array.isArray(value)?value.join('、'):value);
        params.append(item);
      }
      field('取证开关','requires_further_investigation',task.requires_further_investigation?
        '开启。Business Agent 先核对两种渠道的适用规则，首轮可以直接给出排查方法。':'关闭。Speaker 按已有信息答复。');
      const plan=field('执行计划','planner_react_guide',guide.objective);
      const steps=document.createElement('ol');
      for(const step of guide.steps){
        const item=document.createElement('li');
        item.textContent=step;
        steps.append(item);
      }
      plan.append(steps);
      field('答复要求','planner_directive',task.planner_directive);
      body.querySelector('pre').textContent=JSON.stringify(task,null,2);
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
