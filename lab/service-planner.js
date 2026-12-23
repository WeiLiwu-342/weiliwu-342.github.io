// Public, illustrative data contract. "thinking" is a short intent label with its rationale.
(() => {
  'use strict';

  function contract(turn) {
    const request = {
      诉求: turn.intent,
      概述: turn.summary,
      关键参数: turn.params,
      planner_react_guide: {
        objective: turn.objective,
        steps: turn.steps
      }
    };
    return {
      thinking: turn.reason,
      主需问题列表: [{
        业务域: turn.domain,
        主需问题: turn.need,
        用户诉求: [request]
      }],
      requires_further_investigation: turn.investigation,
      planner_directive: turn.directive
    };
  }

  function validate(plan) {
    const errors = [];
    const text = v => typeof v === 'string' && !!v.trim();
    const nonempty = v => Array.isArray(v) && v.length > 0;
    function fields(obj, names, path = '') {
      for (const name of names) if (!text(obj?.[name])) errors.push(path + name);
    }
    fields(plan, ['thinking','planner_directive']);
    if (typeof plan?.requires_further_investigation !== 'boolean') errors.push('requires_further_investigation');
    if (!nonempty(plan?.主需问题列表)) return [...errors, '主需问题列表'];
    plan.主需问题列表.forEach((topic, i) => {
      const root = '主需问题列表[' + i + '].';
      fields(topic, ['业务域','主需问题'], root);
      if (!nonempty(topic?.用户诉求)) return errors.push(root + '用户诉求');
      topic.用户诉求.forEach((item, j) => {
        const path = root + '用户诉求[' + j + '].';
        fields(item, ['诉求','概述'], path);
        const params = item?.关键参数;
        if (!params || typeof params !== 'object' || Array.isArray(params)) errors.push(path+'关键参数');
        const guide = item?.planner_react_guide;
        fields(guide, ['objective'], path+'planner_react_guide.');
        if (!nonempty(guide?.steps) || !guide.steps.every(text)) errors.push(path+'planner_react_guide.steps');
      });
    });
    return errors;
  }

  function route(plan) {
    return plan.requires_further_investigation
      ? ['planner', 'business', 'speaker']
      : ['planner', 'speaker'];
  }
  window.servicePlanner = Object.freeze({contract, validate, route});
})();
