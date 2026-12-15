(function () {
  'use strict';

  const demos = window.demos = window.demos || {};

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function button(text, className, action, onClick) {
    const node = el('button', className, text);
    node.type = 'button';
    node.dataset.action = action;
    node.addEventListener('click', onClick);
    return node;
  }

  function textField(label, value, placeholder, action) {
    const field = el('label', 'demo-field');
    const input = el('input');
    input.type = 'text';
    input.value = value;
    input.placeholder = placeholder;
    input.autocomplete = 'off';
    input.maxLength = 240;
    input.dataset.field = action;
    field.append(el('span', '', label), input);
    return {field, input};
  }

  function disclosure(label, content) {
    const details = el('details');
    details.append(el('summary', '', label), content);
    return details;
  }

  const orders = {
    'DY-1001': {status: '已发货', logistics: '包裹已到达模拟中转站', refund: '未申请退款'},
    'DY-1002': {status: '售后处理中', logistics: '模拟仓库已签收退件', refund: '商家已收到退件，退款审核中'},
    'DY-1003': {status: '待发货', logistics: '模拟仓库正在备货', refund: '未申请退款'}
  };

  const questions = [
    ['流程问答', '商家如何处理退款申请？'],
    ['查询订单', '帮我查一下订单 DY-1001 的物流进度。'],
    ['查询退款', '订单 DY-1002 的退款到哪一步了？'],
    ['无记录', '查询订单 DY-9999 的状态。'],
    ['团购支付', '顾客购买团购时，微信和支付宝都选不了，应该怎么设置？']
  ];

  function servicePlan(question) {
    const normalized = question.normalize('NFKC').trim();
    const channels = ['微信','支付宝'].filter(name => normalized.includes(name));
    const paymentProblem = /选不了|无法选择|不能选|不可选|选不上|灰色|置灰|用不了|无法支付|无法使用|不能使用|失败|异常|不显示|没有.{0,5}选项/.test(normalized);
    if (paymentProblem && (/支付|付款|收银/.test(normalized) || channels.length) && !/退款|退货/.test(normalized)) {
      const groupBuying=/团购/.test(normalized);
      return {
        business_domain:'资金结算与支付', main_request:'确认支付渠道不可用的原因', merchant_goal:'恢复顾客正常结账',
        objective:'核实当前交易场景的渠道适用条件与可用状态',
        parameters:{scene:groupBuying?'团购结账':null,channels}, requires_further_investigation:true,
        route:groupBuying?'模拟支付取证':'补充支付场景',
        steps:groupBuying?['查询场景适用条件','核对渠道可用状态','按已有证据回答，按需追问']:['确认交易发生在哪个页面或场景']
      };
    }
    const match = normalized.match(/\bDY[\s-]?(\d{4,10})\b/i);
    const orderId = match ? 'DY-' + match[1] : null;
    const refund = /退款|退货|售后/.test(normalized);
    const logistics = /物流|快递|包裹|发货|配送|运输/.test(normalized);
    const order = /订单/.test(normalized) || Boolean(orderId);
    const guide = /如何|怎么|怎样|流程|步骤|哪里|在哪|规定|规则|入口|办法/.test(normalized);
    const progress = /进度|状态|到哪|现在|目前|到没|何时|什么时候|多久|查一下|帮我查|查询|帮我看/.test(normalized);
    const otherTask = /天气|开票|发票|取消订单|改价|修改地址|改地址|改收货|赔偿|优惠券|退差价|下单|创建订单|删除订单|库存|投诉/.test(normalized);
    const guideQuestion = guide && /如何|怎么|怎样|流程|步骤|规则|入口/.test(normalized) &&
      !/进度|到哪|现在|目前|到没|何时|什么时候|多久/.test(normalized);
    let intent = '超出演示范围';
    if (!otherTask && (refund || logistics || order)) {
      if (orderId || (!guideQuestion && (progress || (!guide && (logistics || order))))) {
        intent = refund ? '退款进度查询' : logistics ? '物流进度查询' : '订单状态查询';
      } else if (guide) {
        intent = refund ? '退款流程说明' : logistics ? '物流查询指引' : '订单查询指引';
      } else if (refund) {
        intent = '待澄清';
      }
    }
    const lookup = intent === '退款进度查询' || intent === '物流进度查询' || intent === '订单状态查询';
    const supported = intent !== '超出演示范围' && intent !== '待澄清';
    const route = !supported ? '范围确认' : lookup && !orderId ? '补充参数' : lookup ? '模拟订单取证' : '直接回复';
    const steps = route === '模拟订单取证' ? ['规划', '查询模拟订单', '整理答复'] :
      route === '直接回复' ? ['规划', '按流程指引答复'] : ['规划', '请求澄清'];
    return {
      business_domain: supported ? '商家订单与售后' : null,
      objective: intent,
      parameters: {order_id: orderId},
      requires_further_investigation: lookup,
      route,
      steps
    };
  }

  function serviceRun(question) {
    const plan = servicePlan(question);
    const id = plan.parameters.order_id;
    const trace = ['Planner · ' + plan.objective + (id ? '，提取订单号 ' + id + '。' : '。')];
    let answer;
    if (!question.trim()) {
      answer = '请输入一个商家订单或售后问题，也可以选择上方样例。';
    } else if (plan.route === '模拟支付取证') {
      const reported=plan.parameters.channels.join('、') || '支付渠道';
      trace.push('Business Agent · 查阅演示排查说明，核对可用状态。当前样例没有这家店的渠道配置或交易状态记录。');
      answer='你反馈的是团购结账时'+reported+'不可选。可以先确认换一个团购商品时是否也出现，再核对两次打开的是不是同一个结算页面。若仍无法选择，请把报错原文和受影响的商品范围发来，以便判断要查商品配置还是支付渠道状态。';
    } else if (plan.route === '补充支付场景') {
      answer='你是在顾客购买团购时的结算页，还是其他支付页面看到这个问题？确认场景后才能继续核对渠道的适用条件。';
    } else if (plan.route === '范围确认') {
      answer = plan.objective === '待澄清'
        ? '你想了解退款办理流程，还是想查询某笔订单的退款进度？后者需要模拟订单号。'
        : '本地演示支持团购支付异常排查、订单状态、物流和退款。可以试试“团购时微信和支付宝都选不了”或输入模拟订单号。';
    } else if (plan.route === '补充参数') {
      answer = '请提供模拟订单号以查询这笔业务，例如 DY-1002。';
    } else if (plan.route === '直接回复') {
      const guides = {
        '退款流程说明': '演示流程：在售后列表找到退款申请，查看申请原因和凭证，按审核结果处理并跟进退款状态。',
        '物流查询指引': '演示流程：在订单列表打开对应订单，查看发货信息和物流节点。要在这里查询，可输入模拟订单号。',
        '订单查询指引': '演示流程：在订单列表按订单号筛选，打开详情查看状态；在此演示中输入模拟订单号即可查询。'
      };
      answer = guides[plan.objective];
    } else {
      const evidence = orders[id];
      trace.push('Business Agent · 以 ' + id + ' 查询本地模拟订单表，' + (evidence ? '命中 1 条记录。' : '命中 0 条记录。'));
      if (!evidence) {
        answer = '模拟订单表中没有 ' + id + '。请核对订单号，或改用 DY-1001、DY-1002、DY-1003。';
      } else {
        const key = plan.objective === '物流进度查询' ? 'logistics' : plan.objective === '退款进度查询' ? 'refund' : 'status';
        answer = id + ' 的' + ({logistics: '物流进度', refund: '退款状态', status: '订单状态'})[key] + '：' + evidence[key] + '。';
      }
    }
    trace.push('Speaker · ' + (['模拟订单取证','模拟支付取证'].includes(plan.route) ? '按查证结果组织答复。' : plan.route === '直接回复' ? '根据本地流程说明直接答复。' : '说明范围或补充信息要求。'));
    return {plan, trace, answer};
  }

  demos.service = function (root) {
    const panel = el('section', 'demo-panel');
    const samples = el('div', 'demo-controls');
    const form = el('form', 'demo-controls');
    const {field, input} = textField('商家问题', questions[0][1], '输入流程问题或带订单号的查询', 'service-query');
    const go = el('button', 'demo-btn', '运行客服分流');
    go.type = 'submit';
    go.dataset.action = 'service-run';
    const result = el('div', 'demo-result');
    result.dataset.view = 'service-result';
    result.setAttribute('aria-live', 'polite');
    function render() {
      const {plan, trace, answer} = serviceRun(input.value);
      const reply = el('p', '', answer);
      reply.dataset.view = 'service-answer';
      const route = el('span', 'demo-chip', plan.route);
      route.dataset.view = 'service-route';
      const list = el('ol', 'demo-trace');
      trace.forEach(step => list.append(el('li', '', step)));
      const code = el('pre', 'demo-code', JSON.stringify(plan, null, 2));
      code.dataset.view = 'service-contract';
      result.replaceChildren(route, reply, list, disclosure('查看本轮 JSON 契约', code));
    }
    questions.forEach(([label, text], index) => {
      samples.append(button(label, 'demo-btn secondary', 'service-sample-' + index, function () {
        input.value = text;
        render();
      }));
    });
    form.append(field, go);
    form.addEventListener('submit', event => { event.preventDefault(); render(); });
    panel.append(
      el('p', 'demo-note', '本地规则演示。订单和流程均为模拟数据，输入仅在本页处理。'),
      samples, form, result
    );
    root.replaceChildren(panel);
    render();
  };
}());
