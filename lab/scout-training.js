(() => {
  'use strict';

  const gamma = .99;
  const penalty = .5;
  const threshold = .01;
  const topK = 3;
  const format = number => (Math.abs(number) < .0005 ? 0 : number).toFixed(3);

  function estimate(relevance, lambda, repeated) {
    const steps = [
      {action:'关键词检索', scores:[.74,.42,.16,.08], value:1.55, repeats:0},
      {action:'引用扩展', scores:[relevance,.18], value:.60, repeats:Number(repeated)},
      {action:'结束检索', scores:[], value:.10, repeats:0}
    ];
    let nextValue = 0;
    let nextAdvantage = 0;
    for (let i = steps.length - 1; i >= 0; i--) {
      const step = steps[i];
      const accepted = step.scores.filter(score => score >= threshold);
      const highest = accepted.sort((a,b) => b-a).slice(0,topK);
      step.reward = highest.reduce((sum,score) => sum+score,0) - penalty*step.repeats;
      step.error = step.reward + gamma*nextValue - step.value;
      step.advantage = step.error + gamma*lambda*nextAdvantage;
      nextValue = step.value;
      nextAdvantage = step.advantage;
    }
    return steps;
  }

  window.scoutTraining = function(root) {
    const section = document.createElement('section');
    section.className = 'tech-section scout-training';
    section.innerHTML = `
      <h3>一次引用扩展，怎样影响前一轮检索？</h3>
      <p>PSPO 用一轮完整的模型回复作为一个动作。下面的三轮算例可以调整论文相关性，观察奖励如何通过序列级 GAE 传回先前的动作。相关性与 Critic 估值均为教学设定。</p>
      <div class="sct-console">
        <div class="sct-controls">
          <label><span>第二轮首篇候选的相关性 <output data-sct-output="relevance">0.80</output></span>
            <input type="range" min="0" max="1" step="0.01" value="0.80" data-sct-input="relevance" aria-label="第二轮首篇候选的相关性">
          </label>
          <label><span>优势回传系数 λ <output data-sct-output="lambda">0.95</output></span>
            <input type="range" min="0" max="1" step="0.05" value="0.95" data-sct-input="lambda" aria-label="优势回传系数 lambda">
          </label>
        </div>
        <label class="sct-repeat"><input type="checkbox" data-sct-input="repeat">第二轮同时重复一次历史工具调用（扣 0.50）</label>
        <div class="sct-table"><table>
          <caption>各轮动作的即时奖励与优势</caption>
          <thead><tr><th scope="col">动作</th><th scope="col">奖励 r</th><th scope="col">估值 V</th><th scope="col">误差 δ</th><th scope="col">优势 A</th></tr></thead>
          <tbody></tbody>
        </table></div>
        <p class="sct-result" aria-live="polite"></p>
        <button type="button" class="sct-reset">恢复初始值</button>
      </div>
      <details class="sct-details"><summary>展开输入与计算公式</summary>
        <p>第一轮找到四篇新论文，相关性为 0.74、0.42、0.16、0.08。第二轮找到两篇候选，第一篇取滑块数值，第二篇固定为 0.18。最后一轮直接结束。每轮先排除已入池的论文和相关性低于 0.01 的候选，再把相关性最高的三篇相加，每次历史重复调用扣 0.50。</p>
        <p>Critic 在动作开始前估计剩余回报。这里依次给定 V 为 1.55、0.60、0.10，终止后的 V 和 A 均为 0。固定折扣因子 γ = 0.99，初始 λ = 0.95。</p>
        <div class="sct-equations"><code>δₜ = rₜ + γ Vₜ₊₁ − Vₜ</code><code>Aₜ = δₜ + γλ Aₜ₊₁</code></div>
        <p>λ 为零时，每轮优势取本轮误差。提高 λ 会增加后续各轮误差的权重。Actor 使用完整动作在新旧策略下的概率比，配合该轮优势进行裁剪更新。</p>
      </details>
      <details class="sct-details"><summary>查看已发表的区域识别检索案例</summary>
        <p>作者让 PaperScout 寻找利用 CLIP 做区域识别的研究，并给出 ViLD 和 RegionCLIP 两个线索。从论文附录 E 的工具记录，可以看到检索如何随论文池变化。</p>
        <ul class="sct-case"><li><b>第一轮</b> 同时搜索 CLIP 视觉定位、ViLD 模型和 RegionCLIP 模型。</li><li><b>第二轮</b> 以 RegionCLIP、ViLD 和 RegionBLIP 为种子，读取三篇论文的参考文献。</li><li><b>第四轮</b> 补搜视觉语言模型的细粒度区域理解，同时展开 FILIP 和 BLIP-2 的参考文献。</li></ul>
        <p>第三轮及第四轮之后的部分过程在原文中以省略号代替。<a href="https://aclanthology.org/2026.findings-emnlp.1743.pdf#page=16" target="_blank" rel="noopener noreferrer">查看附录 E 原始记录（PDF 第 16–17 页）</a></p>
      </details>
      <p class="sct-sources">公式取自 PaperScout 第 3.3 节，默认参数见附录 A。<a href="https://aclanthology.org/2026.findings-emnlp.1743/" target="_blank" rel="noopener noreferrer">论文与正式版本</a> · <a href="https://github.com/AgentR1/PaperScout" target="_blank" rel="noopener noreferrer">作者代码</a> · <a href="https://github.com/AgentR1/PaperScout/blob/main/arft/core_algos.py" target="_blank" rel="noopener noreferrer">按动作计算优势的实现</a></p>`;
    root.append(section);
    const relevance = section.querySelector('[data-sct-input="relevance"]');
    const lambda = section.querySelector('[data-sct-input="lambda"]');
    const repeated = section.querySelector('[data-sct-input="repeat"]');
    const body = section.querySelector('tbody');
    function render() {
      const steps = estimate(relevance.valueAsNumber,lambda.valueAsNumber,repeated.checked);
      for (const input of [relevance, lambda]) {
        const output = section.querySelector('[data-sct-output="' + input.dataset.sctInput + '"]');
        output.textContent = input.valueAsNumber.toFixed(2);
      }
      body.innerHTML = steps.map(step =>
        '<tr><th scope="row">'+ step.action +'</th><td>'+format(step.reward)+'</td><td>'+
        format(step.value)+'</td><td>'+format(step.error)+'</td><td><strong>'+
        format(step.advantage)+'</strong></td></tr>'
      ).join('');
      section.querySelector('.sct-result').textContent = '第二轮奖励为 '+format(steps[1].reward)+
        '，第一轮的优势由本轮误差 '+format(steps[0].error)+' 加上后续传回的 '+
        format(gamma*lambda.valueAsNumber*steps[1].advantage)+' 得到。';
    }
    section.addEventListener('input',render);
    section.querySelector('.sct-reset').addEventListener('click',() => {
      relevance.value = '.80';
      lambda.value = '.95';
      repeated.checked = false;
      render();
    });
    render();
  };
})();
