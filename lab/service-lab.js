// All turns and tool responses are fictional. Only the input and the plan go into the planner payload.
(() => {
  'use strict';
  const {contract, validate, route} = window.servicePlanner;
  const payParams = {
    交易场景: '顾客购买抖音团购',
    不可用支付方式: ['微信支付', '支付宝支付'],
    商家行业: '宠物店',
    商家城市: '南京市'
  };
  const pay = {
    domain: '资金结算',
    need: '支付渠道开通与异常（微信/支付宝/月付）'
  };
  const cases = [
    {
      id: 'payment', label: '团购支付异常', title: '两种支付方式都选不了，要改门店设置吗？',
      turns: [
        {
          ...pay,
          label: '首次咨询',
          question: '我在南京开宠物店。顾客买抖音团购时，微信和支付宝都选不了。店里需要开通吗？怎么设置？',
          reason: '商家询问团购支付受限的原因和设置方法，需要核对适用规则与渠道状态。',
          intent: '查明微信和支付宝支付不可用的原因，了解如何配置',
          summary: '顾客在团购结账页无法选择两种支付方式，商家希望确认门店是否需要操作。',
          params: payParams, investigation: true,
          objective: '核对两种支付方式的适用条件和当前状态，给出有依据的设置或排查建议。',
          steps: [
            '检索团购收银台的支付规则，核对微信支付和支付宝的适用范围、开通条件与设置说明。',
            '根据已查到的规则和回执给出操作建议，分开核对商品、订单、顾客账号和支付渠道。',
            '若仍无法使用或无法定位，再确认影响范围，询问报错原文或已遮挡隐私的支付页截图。'
          ],
          directive: '先查团购支付规则，直接给出可执行的排查方法。没有渠道回执时，保留对门店开通状态的判断。',
          context: '城市和行业来自商家自述。月付属于问题分类，本次只核对微信和支付宝。',
          query: '抖音团购  顾客支付  微信支付  支付宝  无法选择  设置方法',
          evidence: [
            ['商家反馈','结账时两种支付方式都不可选。'],
            ['模拟知识检索','可按商品范围、下单入口、订单提示与渠道开通记录逐项核对。'],
            ['模拟渠道查询','未返回这家门店的开通记录。']
          ],
          boundary: '两种方式不可选是顾客看到的现象，门店是否开通仍待核实。',
          next: '先核对同一张券、同一入口的付款表现。仍无法使用时再补充报错和影响范围。',
          answer: '目前还不能确定是否需要改门店设置。请先核对这张券的支付说明，再看同一入口购买其他团购券时，两种方式能否选择。\n\n如果只有这一张券受影响，先核对商品和本次订单的提示。如果多张券、多个顾客都遇到同样情况，再分别核对门店的微信和支付宝开通记录。'
        },
        {
          ...pay,
          label: '补充反馈',
          question: '还是刚才那张券。另一位顾客能付款，最先那位按你说的试了还是选不了。',
          reason: '同一商品出现不同支付结果，需核实成功渠道和原顾客的报错。',
          intent: '缩小本次支付异常的排查范围',
          summary: '原顾客重试仍受阻，另一位顾客购买同一张券成功，成功支付的渠道未知。',
          params: {...payParams, 同商品对照: '另一位顾客可付款，渠道未知', 重试结果: '原顾客仍不可选'},
          investigation: true,
          objective: '区分商品共性问题与个别订单现象，核对两次交易可比的条件。',
          steps: ['沿用同一团购券及两种支付方式。','对照两次下单入口、实际付款渠道和已有状态记录。','对比条件不全时，只追问成功渠道和失败环节的提示。'],
          directive: '保留上一轮的场景和渠道。只补充仍缺少的信息，暂不建议修改整店配置。',
          context: '“刚才那张券”承接上轮。新增事实是另一位顾客能付款，原顾客重试仍失败。',
          query: '同商品支付结果对照  成功渠道  失败环节',
          evidence: [['商家反馈','另一位顾客购买同一商品成功。'],['模拟订单对照','缺少成功订单的付款渠道，也未取得原顾客的报错。']],
          boundary: '一次成功付款无法证明微信和支付宝均可用，也无法确定是顾客账号的问题。',
          next: '追问另一位顾客用了哪种支付方式，以及原顾客在哪一步看到什么提示。',
          answer: '先保留现有门店设置。另一位顾客能付款，但还不知道他用的是哪种方式。能确认一下他用了微信、支付宝，还是其他方式吗？\n\n也请告诉我原顾客是在选择渠道时，还是确认付款后遇到问题。发提示原文就可以，若用截图，请遮住姓名、电话和付款信息。'
        },
        {
          domain: '资金结算', need: '支付异常信息收集', label: '改问清单',
          question: '先不用查原因了，我让同事记录一下。应该问清楚哪几项？',
          reason: '商家把查因请求改成了信息收集，现有对话足以列出清单。',
          intent: '整理给门店同事的反馈清单',
          summary: '暂停支付查因，只需要整理反馈项。',
          params: {交易场景:payParams.交易场景, 涉及渠道:payParams.不可用支付方式, 当前目标:'收集信息'},
          investigation: false,
          objective: '给出可以直接转给同事的排查信息清单。',
          steps: ['沿用团购券和两种支付渠道。','列出需要记录的差异和隐私遮挡要求。'],
          directive: '直接整理清单，暂停查询订单与渠道状态。',
          context: '支付场景保留，上一轮的查因任务到此暂停。',
          evidence: [['历史对话','已知交易场景、两种支付方式和同商品对照情况。'],['本轮要求','只整理信息，不继续查因。']],
          boundary: '收集信息不代表故障已定位，渠道状态仍未知。',
          next: '按现场可记录的顺序列出项目，提醒同事遮挡个人信息。',
          answer: '请同事记下这四项。\n① 团购券名称和下单入口。\n② 哪些支付方式不可选，卡在哪一步。\n③ 页面提示原文。\n④ 同一张券是否还有人遇到问题，成功时用了哪种方式。\n\n截图请先遮住姓名、电话和支付信息。'
        }
      ]
    },
    {
      id:'product', label:'商品修改与送审', title:'主图换了，怎么确认新版已送审？',
      turns:[
        {
          label:'询问方法', question:'我改了商品主图，怎样确认自己有没有把新版提交审核？',
          answer:'先核对当前修改稿的版本，再看有没有同一版本的提交回执或审核记录。能看到新图片说明编辑内容变了，还要核对提交记录才能确认是否送审。',
          domain:'商品管理',need:'商品变更流程',intent:'了解如何核对送审状态',
          summary:'商家在询问通用核对方法，未要求查询某件商品。',
          params:{修改内容:'商品主图',问题类型:'流程咨询'},investigation:false,
          objective:'说明如何比对修改稿与送审回执。',
          steps:['区分通用方法和具体商品查询。','说明如何核对版本号和提交记录。'],
          directive:'直接说明核对方法，保留对实际送审状态的判断。',
          context:'当前没有指定商品和修改版本。', reason:'通用流程说明可以回答本轮问题。',
          evidence:[['模拟流程说明','编辑版本和提交回执可以按版本标识核对。']],
          boundary:'没有读取某一商品的送审记录。', next:'指出核对版本和回执的顺序。'
        },
        {
          label:'核对版本', question:'那帮我看看这个演示商品吧，新图是第二版。它有回执了吗？',
          answer:'演示商品的第二版主图已保存。提交记录里只有第一版的回执，暂未查到第二版回执。请先核对第二版修改稿的提交状态，再决定是否需要提交。',
          domain:'商品管理',need:'商品修改送审状态',intent:'查询第二版主图的提交回执',
          summary:'商家指定了演示商品和新版主图，需要核对提交历史。',
          params:{商品:'演示商品',查询版本:'第二版',修改内容:'商品主图'},investigation:true,
          objective:'按版本关联提交回执和当前修改稿。',
          steps:['恢复上轮的主图修改诉求。','读取演示商品的修改稿和提交历史。','核对回执对应版本。'],
          directive:'只报告实际匹配的版本，不从缺少回执推断审核结果。',
          context:'“新图”指上轮所说的主图，具体版本由本轮补充。',
          reason:'问题从询问方法转为核对指定版本，需要读取回执记录。',
          query:'演示商品  主图第二版  提交回执',
          evidence:[['模拟商品修改稿','第二版主图已保存。'],['模拟提交历史','只查到第一版的回执。']],
          boundary:'未查到第二版回执，不能推断审核已被拒绝。', next:'先说明匹配到的版本，再建议核对第二版的提交状态。'
        }
      ]
    }
  ];

  // The alternate result affects only the first turn's business response. Planner has no access to it.
  const withReceipt = {
    evidence: [...cases[0].turns[0].evidence.slice(0, 2),
      ['模拟渠道查询','微信支付回执为「待开通」。支付宝未返回状态。']],
    answer: '查到的门店记录显示微信支付待开通。请先核对门店主体，按微信支付开通页的提示完成申请，收到开通成功的回执后再试。\n\n支付宝还没有返回状态，需要单独核对它的开通记录和这张券的支付说明。微信的回执无法解释支付宝为什么不可选。',
    boundary: '微信支付有待开通回执。支付宝状态未知，两者不能合并归因。',
    next: '分渠道给出建议。微信支付可核对开通流程，支付宝仍需独立查证。'
  };
  const roleNames = {planner:'Planner',business:'Business Agent',speaker:'Speaker'};
  const safe = value => String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const list = rows => '<ol>'+rows.map(row=>'<li>'+safe(row)+'</li>').join('')+'</ol>';
  const block = (key,val) => '<div class="svl-fact"><dt>'+safe(key)+'</dt><dd>'+safe(val)+'</dd></div>';
  const factList = items => '<dl>'+items.map(pair=>block(...pair)).join('')+'</dl>';
  const tip = (title,desc) => '<div class="svl-tip"><b>'+safe(title)+'</b><p>'+safe(desc)+'</p></div>';

  window.serviceExampleContract = () => contract(cases[0].turns[0]);
  window.serviceLab = function(root) {
    const panel = document.createElement('section');
    panel.className = 'svl';
    panel.setAttribute('aria-label','商家服务多轮案例');
    panel.innerHTML = `
      <div class="svl-banner">
        <div><span>会话回放</span><h3 data-svl-title></h3></div>
        <label>切换案例<select data-svl-case aria-label="选择商家会话"></select></label>
      </div>
      <nav class="svl-turns" aria-label="切换对话轮次"></nav>
      <div class="svl-grid">
        <section class="svl-dialog">
          <div class="svl-kicker"><h4>商家与助手</h4><span>模拟会话</span></div>
          <div data-svl-dialog></div>
          <div class="svl-compare">
            <div class="svl-kicker"><strong>切换模拟回执</strong><small>仅对照首轮</small></div>
            <div role="group" aria-label="选择一组模拟证据">
              <button type="button" data-svl-proof="empty">未查到记录</button>
              <button type="button" data-svl-proof="wechat">微信待开通</button>
            </div>
            <p data-svl-impact></p>
          </div>
          <div class="svl-bubble svl-reply"><small>助手回复</small><p data-svl-answer aria-live="polite"></p></div>
          <div class="svl-boundary"></div>
        </section>
        <section class="svl-inspect">
          <div class="svl-kicker"><h4>执行路径</h4><span data-svl-investigate></span><button type="button" class="svl-show" data-svl-open>查看 JSON</button></div>
          <div class="svl-route" role="group" aria-label="查看节点输出"></div>
          <div class="svl-observe"></div>
        </section>
      </div>
      <details class="svl-contract">
        <summary>查看本轮 Planner JSON <span data-svl-validation></span></summary>
        <div class="svl-toolbar"><p>仅包含取证前可见的信息。thinking 为业务意图摘要。</p><button type="button" data-svl-copy>复制 JSON</button></div>
        <pre data-svl-json tabindex="0" aria-label="本轮任务 JSON"></pre>
        <span data-svl-copy-status role="status"></span>
      </details>
      <div class="svl-pager">
        <button type="button" data-svl-prev>上一轮</button>
        <button type="button" data-svl-next>下一轮</button>
        <span data-svl-status role="status"></span>
      </div>`;
    root.prepend(panel);
    const $ = sel=>panel.querySelector(sel);
    const selector = $('[data-svl-case]');
    for (const c of cases) selector.add(new Option(c.label, c.id));
    let entry=cases[0], index=0, role='planner', receipt=false, plan;

    function inspect(t) {
      panel.querySelectorAll('[data-svl-role]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.svlRole===role)));
      const topic = plan.主需问题列表[0];
      const request = topic.用户诉求[0];
      const guide = request.planner_react_guide;
      let contents;
      if(role==='planner') {
        const params = Object.entries(request.关键参数).map(([k,v])=>[k,Array.isArray(v)?v.join('、'):v]);
        contents='<h5>意图识别</h5><p>'+safe(plan.thinking)+'</p>'+
          factList([['业务域',topic.业务域],['主需问题',topic.主需问题],['诉求',request.诉求]])+
          '<h5>关键参数</h5>'+factList(params)+
          '<div class="svl-context">'+safe(t.context)+'</div>'+
          '<h5>取证与答复计划</h5><p>'+safe(guide.objective)+'</p>'+list(guide.steps);
      } else if(role==='business') {
        contents='<h5>检索任务</h5><p>'+safe(guide.objective)+'</p>'+
          '<div class="svl-query">'+safe(t.query)+'</div><h5>返回的证据</h5>'+
          factList(t.evidence)+tip('能确认到哪一步',t.boundary);
      } else {
        contents='<h5>回复约束</h5><p>'+safe(plan.planner_directive)+'</p>'+
          '<h5>采用的依据</h5>'+factList(t.evidence)+tip('如何答复',t.next);
      }
      $('.svl-observe').innerHTML=contents;
    }

    function result() {
      const turn=entry.turns[index];
      const t=receipt?{...turn,...withReceipt}:turn;
      panel.querySelectorAll('[data-svl-proof]').forEach(b=>b.setAttribute('aria-pressed',String((b.dataset.svlProof==='wechat')===receipt)));
      $('[data-svl-impact]').textContent=receipt?'只有微信返回待开通，支付宝仍需单独核对。':'没有开通回执，先给出可执行的排查方法。';
      $('[data-svl-answer]').textContent=t.answer;
      $('.svl-boundary').innerHTML=tip('答复边界',t.boundary);
      inspect(t);
    }

    function render() {
      const t=entry.turns[index];
      plan=contract(t);
      const roles=route(plan);
      role='planner';
      receipt=false;
      $('[data-svl-title]').textContent=entry.title;
      $('.svl-turns').innerHTML=entry.turns.map((step,i)=>
        '<button type="button" data-svl-turn="'+i+'"'+(i===index?' aria-current="step"':'')+'><small>0'+(i+1)+'</small>'+safe(step.label)+'</button>'
      ).join('');
      const earlier=entry.turns.slice(0,index);
      const history=earlier.length?'<details class="svl-history"><summary>查看前 '+earlier.length+' 轮对话</summary>'+earlier.map(old=>'<p><b>商家</b> '+safe(old.question)+'</p><p><b>助手</b> '+safe(old.answer)+'</p>').join('')+'</details>':'';
      $('[data-svl-dialog]').innerHTML=history+'<div class="svl-bubble svl-merchant"><small>商家提问</small><p>'+safe(t.question)+'</p></div>';
      $('.svl-compare').hidden=entry.id!=='payment'||index!==0;
      $('[data-svl-investigate]').textContent=plan.requires_further_investigation?'需要业务取证':'依据已有信息直答';
      $('.svl-route').innerHTML=roles.map(r=>'<button type="button" data-svl-role="'+r+'">'+roleNames[r]+'</button>').join('<span aria-hidden="true">→</span>');
      $('[data-svl-json]').textContent=JSON.stringify(plan,null,2);
      const issues=validate(plan);
      $('[data-svl-validation]').textContent=issues.length?'请检查 '+issues.join('、'):'字段校验通过';
      $('[data-svl-copy-status]').textContent='';
      $('[data-svl-prev]').disabled=index===0;
      $('[data-svl-next]').disabled=index===entry.turns.length-1;
      $('[data-svl-status]').textContent='第 '+(index+1)+' 轮 / 共 '+entry.turns.length+' 轮';
      result();
    }

    async function copyPlan() {
      const pre=$('[data-svl-json]');
      const current=pre.textContent;
      try {
        await navigator.clipboard.writeText(current);
        if (current===pre.textContent) $('[data-svl-copy-status]').textContent='已复制本轮 JSON';
      } catch {
        if (current!==pre.textContent) return;
        const range=document.createRange();
        range.selectNodeContents(pre);
        const selected=window.getSelection();
        selected.removeAllRanges();
        selected.addRange(range);
        $('[data-svl-copy-status]').textContent='已选中内容，请手动复制';
      }
    }
    selector.addEventListener('change',()=>{entry=cases.find(c=>c.id===selector.value);index=0;render();});
    panel.addEventListener('click',event=>{
      const b=event.target.closest('button');
      if(!b||!panel.contains(b)||b.disabled)return;
      if(b.hasAttribute('data-svl-copy'))return copyPlan();
      if(b.hasAttribute('data-svl-open')){
        $('.svl-contract').open=true;
        $('.svl-contract summary').focus({preventScroll:true});
        $('.svl-contract').scrollIntoView({block:'start',behavior:'instant'});
        return;
      }
      if(b.dataset.svlRole){role=b.dataset.svlRole;result();return;}
      if(b.dataset.svlProof){receipt=b.dataset.svlProof==='wechat';result();return;}
      const fromTurn=b.hasAttribute('data-svl-turn');
      if(fromTurn) index=Number(b.dataset.svlTurn);
      else if(b.hasAttribute('data-svl-next')) index++;
      else if(b.hasAttribute('data-svl-prev')) index--;
      else return;
      render();
      const selected=$('[data-svl-turn][aria-current="step"]');
      selected.focus({preventScroll:true});
      if(!fromTurn) $('.svl-turns').scrollIntoView({block:'start',behavior:'instant'});
    });
    render();
  };
})();
