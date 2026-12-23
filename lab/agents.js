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
    ['团购支付', '南京市的宠物店，顾客买抖音团购时微信和支付宝都选不了，怎么设置？'],
    ['补充反馈', '顾客按提示重试后，买团购时月付还是不可用。'],
    ['流程问答', '商家如何处理退款申请？'],
    ['查询物流', '帮我查一下订单 DY-1001 的物流进度。'],
    ['查询退款', '订单 DY-1002 的退款到哪一步了？'],
    ['无记录', '查询订单 DY-9999 的状态。']
  ];

  // This local demonstration extracts only explicit mentions; it has no merchant profile.
  function paymentPlan(text) {
    const methods = [['微信', '微信支付'], ['支付宝', '支付宝支付'], ['月付', '月付']];
    const reported = methods.filter(([name]) => text.includes(name));
    const problem = /(?:不能|不可以|无法|不让)(?:选|付|支付|使用|用)|选不了|不可选|选不上|灰色|置灰|用不了|付不了|不可用|不支持|失败|异常|不显示|没有.{0,5}选项/.test(text);
    const setup = /设置|配置|开通|启用/.test(text);
    if ((!problem && !setup) || (!reported.length && !/支付|付款|收银/.test(text)) || /退款|退货/.test(text)) return null;

    const group = /团购/.test(text);
    const retried = problem && /重试后|试过|操作后|已按|按.{0,8}(?:操作|指引|提示).{0,6}(?:后|仍|还是)|(?:仍然?|依然|还是)(?:不|没|无法|用不了|选不了|付不了)/.test(text);
    const channels = reported.filter(([name]) => {
      const after = text.split(name)[1];
      return !/^(?:支付)?(?:是)?(?:正常|可以用|能用|可用|能付|可以支付|能支付|没问题)/.test(after);
    }).map(([, label]) => label);
    const params = {};
    if (group) params['交易场景'] = text.includes('抖音') ? '顾客购买抖音团购' : '团购结账';
    if (channels.length) params[problem ? '不可用支付方式' : '咨询支付方式'] = channels;
    const industry = text.match(/宠物店|餐饮店|美发店|咖啡店|水果店|便利店|花店/);
    const city = text.match(/(?:位于|在|来自|城市是|我是|我们是)([\u4e00-\u9fa5]{2,5}?市)/) ||
      text.match(/(?:^|[，。、：,:;\s])([\u4e00-\u9fa5]{2,5}?市)(?=的|一家|开|[，。、：,:;\s]|$|宠物店|餐饮店|美发店|咖啡店|水果店|便利店|花店)/);
    if (industry) params['商家行业'] = industry[0];
    if (city) params['商家城市'] = city[1];
    else {
      const local = text.match(/在([\u4e00-\u9fa5]{2,4}?)开(?:了|一家|店|宠物店|餐饮店|美发店|咖啡店|水果店|便利店|花店)/);
      if (local) params['商家城市'] = local[1];
    }
    const subject = channels.join('、') || '支付方式';
    const scene = params['交易场景'] || '支付场景待确认';
    const issue = problem ? subject + (retried ? '重试后仍不可用' : '不可用') : subject + '的开通条件';
    const intent = problem ? '排查' + issue + '的原因' + (setup ? '并了解设置方法' : '') : '了解' + subject + '的设置方法';
    const query = [scene, subject, problem ? '无法使用' : '', '适用条件', setup ? '设置方法' : ''].filter(Boolean).join(' ');
    return {
      retried, subjects: subject,
      route: group ? '模拟支付取证' : '补充支付场景',
      domain: '资金结算',
      need: '支付渠道开通与异常（微信/支付宝/月付）',
      intent, summary: scene + '，商家希望' + intent + '。', params,
      reason: group ? '商家咨询团购结账时' + issue + '，需要核实渠道适用条件。' : '商家咨询支付渠道，尚未说明是否在团购收银台遇到问题。',
      objective: group ? '核实' + subject + '的适用条件和当前状态，给出有依据的处理建议。' : '先确认交易发生在哪个页面。',
      investigation: group,
      steps: group ? [
        '检索本地支付指引，关键词为「' + query + '」。',
        '区分商品、订单、顾客账号和支付渠道，先说明已知条件与可操作的排查方法。',
        retried ? '已反馈重试无效，确认影响范围与提示原文，提醒商家遮蔽个人信息。' : '仅在商家反馈操作后仍有问题时，补充核对提示原文和影响范围。'
      ] : ['确认交易场景，再选择对应的支付指引。'],
      directive: !group ? '只澄清交易场景，暂不判断渠道状态。' :
        retried ? '沿用重试结果，询问影响范围与脱敏后的页面提示。' : '先查团购支付指引，再给商家可操作的建议。没有渠道状态记录时不判断是否开通。'
    };
  }

  function servicePlan(question) {
    const normalized = question.normalize('NFKC').trim();
    const payment = paymentPlan(normalized);
    if (payment) return payment;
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
    const lookup = ['退款进度查询', '物流进度查询', '订单状态查询'].includes(intent);
    const supported = intent !== '超出演示范围' && intent !== '待澄清';
    const route = !supported ? '范围确认' : lookup && !orderId ? '补充参数' : lookup ? '模拟订单取证' : '直接回复';
    const reason = !normalized ? '尚未输入商家问题。' : {
      '模拟订单取证': '商家询问特定订单的处理进度，已有模拟订单号。',
      '直接回复': '这是通用操作咨询，无需调取单笔订单。',
      '补充参数': '查询具体业务进度还缺少模拟订单号。',
      '范围确认': intent === '待澄清' ? '尚不清楚商家想查退款进度还是了解流程。' : '当前输入没有匹配到演示支持的查询。'
    }[route];
    const steps = {
      '模拟订单取证': ['按模拟订单号读取本地记录。', '只返回与本轮诉求对应的字段，未命中时提示核对编号。'],
      '直接回复': ['读取对应的本地操作说明。', '说明操作步骤，不推断具体订单状态。'],
      '补充参数': ['向商家索取模拟订单号，确认后再查。'],
      '范围确认': [intent === '待澄清' ? '确认是咨询办理方法还是查询进度。' : '说明本地演示范围，提供可用样例。']
    }[route];
    return {
      route, reason,
      domain: supported || intent === '待澄清' ? '商家订单与售后' : '待确认',
      need: intent, intent, summary: normalized || '尚未输入问题。',
      params: orderId ? {'模拟订单号': orderId} : {},
      objective: supported ? intent : '确认商家需要的帮助',
      investigation: route === '模拟订单取证', steps,
      directive: steps[steps.length - 1]
    };
  }

  function serviceRun(question) {
    const {route, retried, subjects, ...task} = servicePlan(question);
    const id = task.params['模拟订单号'];
    const trace = ['Planner · ' + task.reason];
    let answer;
    if (!question.trim()) {
      answer = '请输入商家问题，或选择上方的样例。';
    } else if (route === '模拟支付取证') {
      trace.push('Business Agent · 本地指引列出了商品、订单、顾客账号和渠道四个排查方向。没有门店开通记录和当笔订单状态。');
      answer = '先核对团购商品的支付说明和结算页中' + subjects + '的提示，再对比其他顾客购买同一商品时的情况。' +
        '现有信息无法确认门店是否需要开通或调整设置。' +
        (retried ? '既然重试后仍有问题，请说明影响一位还是多位顾客，并提供提示原文或遮住姓名、手机号及付款信息的页面截图。' : '');
    } else if (route === '补充支付场景') {
      answer = '你说的是顾客购买团购时的结算页，还是其他付款页面？确认场景后才能核对对应的适用条件。';
    } else if (route === '范围确认') {
      answer = task.intent === '待澄清'
        ? '你想了解退款办理流程，还是想查询某笔订单的退款进度？后者需要模拟订单号。'
        : '本地演示支持团购支付异常排查、订单状态、物流和退款。可以试试“团购时微信和支付宝都选不了”或输入模拟订单号。';
    } else if (route === '补充参数') {
      answer = '请提供模拟订单号以查询这笔业务，例如 DY-1002。';
    } else if (route === '直接回复') {
      const guides = {
        '退款流程说明': '演示流程：在售后列表找到退款申请，查看申请原因和凭证，按审核结果处理并跟进退款状态。',
        '物流查询指引': '演示流程：在订单列表打开对应订单，查看发货信息和物流节点。要在这里查询，可输入模拟订单号。',
        '订单查询指引': '演示流程：在订单列表按订单号筛选，打开详情查看状态；在此演示中输入模拟订单号即可查询。'
      };
      answer = guides[task.intent];
    } else {
      const evidence = orders[id];
      trace.push('Business Agent · 以 ' + id + ' 查询本地模拟订单表，' + (evidence ? '命中 1 条记录。' : '命中 0 条记录。'));
      if (!evidence) {
        answer = '模拟订单表中没有 ' + id + '。请核对订单号，或改用 DY-1001、DY-1002、DY-1003。';
      } else {
        const key = task.intent === '物流进度查询' ? 'logistics' : task.intent === '退款进度查询' ? 'refund' : 'status';
        answer = id + ' 的' + ({logistics: '物流进度', refund: '退款状态', status: '订单状态'})[key] + '：' + evidence[key] + '。';
      }
    }
    trace.push('Speaker · ' + (['模拟订单取证','模拟支付取证'].includes(route) ? '按查证结果组织答复。' : route === '直接回复' ? '根据本地流程说明直接答复。' : '说明范围或补充信息要求。'));
    return {route, contract: window.servicePlanner.contract(task), trace, answer};
  }

  demos.service = function (root) {
    const panel = el('section', 'demo-panel');
    const samples = el('div', 'demo-controls');
    const form = el('form', 'demo-controls');
    const {field, input} = textField('商家问题', questions[0][1], '试试团购支付、物流查询或退款流程', 'service-query');
    const go = el('button', 'demo-btn', '运行客服分流');
    go.type = 'submit';
    go.dataset.action = 'service-run';
    const result = el('div', 'demo-result');
    result.dataset.view = 'service-result';
    result.setAttribute('aria-live', 'polite');
    function render() {
      const {route, contract, trace, answer} = serviceRun(input.value);
      const reply = el('p', '', answer);
      reply.dataset.view = 'service-answer';
      const chip = el('span', 'demo-chip', route);
      chip.dataset.view = 'service-route';
      const list = el('ol', 'demo-trace');
      trace.forEach(step => list.append(el('li', '', step)));
      const code = el('pre', 'demo-code', JSON.stringify(contract, null, 2));
      code.dataset.view = 'service-contract';
      result.replaceChildren(chip, reply, list, disclosure('查看本轮 Planner JSON', code));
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
      el('p', 'demo-note', '本地规则演示。可改动渠道、场景或订单号，对比取证路径。仅使用模拟记录，请勿输入真实订单或个人信息。'),
      samples, form, result
    );
    root.replaceChildren(panel);
    render();
  };
}());
