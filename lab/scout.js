/* Inspect saved search trajectories. Navigation reads the recorded tool inputs
   and paper IDs for a step and leaves the experiment data unchanged. */
(() => {
  'use strict';
  window.demos = window.demos || {};
  const labels = {search:'关键词检索', expand:'引用扩展', stop:'停止检索'};
  const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({
    '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
  }[ch]));
  const link = (url, title) => /^https?:\/\//i.test(url || '')
    ? '<a href="' + esc(url) + '" target="_blank" rel="noopener noreferrer">' + esc(title) + '</a>'
    : esc(title);
  const number = n => String(n).padStart(2, '0');
  const venueNames = [
    [/Conference on Computer Vision and Pattern Recognition/i,'CVPR'],
    [/International Conference on Computer Vision/i,'ICCV'],
    [/International Conference on Learning Representations/i,'ICLR'],
    [/International Conference on Machine Learning/i,'ICML'],
    [/Conference on Empirical Methods in Natural Language Processing/i,'EMNLP'],
    [/Association for Computational Linguistics\. Meeting/i,'ACL'],
    [/neural information processing systems/i,'NeurIPS']
  ];
  const shortVenue = name => venueNames.find(([pattern]) => pattern.test(name || ''))?.[1] || name;

  window.demos.search = function(root) {
    const data = window.scoutStudy;
    if (!data || !data.papers || !data.cases?.length || data.cases.some(c => !c.steps?.length)) {
      root.innerHTML = '<p role="alert">检索记录未能载入，请重新打开作品集。</p>';
      return;
    }
    const panel = document.createElement('section');
    panel.className = 'scout';
    panel.setAttribute('aria-label','多步学术检索轨迹');
    root.replaceChildren(panel);
    panel.innerHTML =
      '<div class="scout-case"><label>选择检索课题<select data-scout-case></select></label><div class="scout-question"></div></div>' +
      '<div class="scout-layout"><nav class="scout-trace" aria-label="选择查看的检索轮次"><h3>检索轨迹</h3><ol></ol></nav>' +
      '<div class="scout-detail"><div data-scout-current></div><div class="scout-controls" role="group" aria-label="轨迹回放">' +
      '<button type="button" data-scout-prev>上一步</button><button type="button" data-scout-next>下一步</button>' +
      '<button type="button" data-scout-final>查看最终结果</button><button type="button" data-scout-reset>回到起点</button></div></div></div>' +
      '<section class="scout-pool" data-scout-pool aria-label="累计论文池"></section><footer class="scout-sources"></footer>' +
      '<p class="scout-announce" aria-live="polite" aria-atomic="true"></p>';
    const el = selector => panel.querySelector(selector);
    const select = el('[data-scout-case]');
    select.innerHTML = data.cases.map((entry,i) => '<option value="' + i + '">' + esc(entry.label) + '</option>').join('');
    let currentCase, stepIndex = 0;

    function paper(id) { return data.papers[id] || {title:id}; }
    function paperLink(id) { const p = paper(id); return link(p.url,p.title); }
    function paperRows(ids, added = []) {
      const fresh = new Set(added);
      return ids.map(id => {
        const p = paper(id);
        const info = [p.year,shortVenue(p.venue)].filter(Boolean).map(esc).join(' · ');
        return '<li data-paper-id="' + esc(id) + '"><div><span class="scout-paper-title">' + paperLink(id) + '</span>' +
          (info ? '<small title="' + esc(p.venue) + '">' + info + '</small>' : '') + '</div>' +
          (fresh.has(id) ? '<span class="scout-new">本轮新增</span>' : '') + '</li>';
      }).join('');
    }
    function listView(ids, added, count = 4) {
      if (!ids.length) return '<p class="scout-empty">本轮没有返回论文。</p>';
      const top = '<ul class="scout-papers">' + paperRows(ids.slice(0,count), added) + '</ul>';
      if (ids.length <= count) return top;
      return top + '<details class="scout-more"><summary>展开其余 ' + (ids.length-count) +
        ' 篇</summary><ul class="scout-papers">' + paperRows(ids.slice(count),added) + '</ul></details>';
    }
    function edgesView(step) {
      if (!step.edges?.length) return '';
      return '<details class="scout-edges"><summary>查看 ' + step.edges.length + ' 条引用关系</summary><ul>' +
        step.edges.map(e => '<li><span>' + paperLink(e.from) + '</span><small>引用了</small><span>' + paperLink(e.to) + '</span>' +
          (e.url ? '<small>' + link(e.url,'核对引用来源') + '</small>' : '') + '</li>').join('') + '</ul></details>';
    }
    function selectCase(i) {
      currentCase = data.cases[i]; select.value = String(i);
      el('.scout-question').innerHTML = '<h3>' + esc(currentCase.question) + '</h3>';
      el('.scout-trace ol').innerHTML = currentCase.steps.map((step,j) =>
        '<li><button type="button" data-scout-step="' + j + '"><i aria-hidden="true"></i>' +
        '<span><small>第 ' + (j + 1) + ' 步</small><b>' + esc(labels[step.action] || step.action) + '</b></span></button></li>').join('');
      const source = data.source || {};
      el('.scout-sources').innerHTML = '<strong>轨迹来源</strong><span>' +
        link(currentCase.sourceUrl || source.url,currentCase.sourceLabel || source.label || '实验记录') +
        (source.description ? ' · ' + esc(source.description) : '') + '</span>';
      selectStep(0);
    }
    function selectStep(next) {
      if (!Number.isInteger(next) || next < 0 || next >= currentCase.steps.length) return;
      stepIndex = next;
      const step = currentCase.steps[next];
      const stop = step.action === 'stop';
      const name = labels[step.action] || step.action;
      const added = step.added || [], returned = step.returned || [], pool = step.pool || [];
      const steps = panel.querySelectorAll('[data-scout-step]');
      steps.forEach((b,i) => {
        if(i === next) b.setAttribute('aria-current','step');
        else b.removeAttribute('aria-current');
        b.classList.toggle('is-past', i < next);
      });
      const rail = el('.scout-trace ol');
      if (rail.scrollWidth > rail.clientWidth) {
        const offset = steps[next].getBoundingClientRect().left - rail.getBoundingClientRect().left;
        rail.scrollLeft += offset - (rail.clientWidth - steps[next].offsetWidth) / 2;
      }
      const cards = [[returned.length,'本轮返回'],[added.length,'新入池'],[returned.length-added.length,'去重条数'],[pool.length,'累计论文']];
      const oneSeed = step.seedIds?.length === 1 && step.input === paper(step.seedIds[0]).title;
      const seeds = step.seedIds?.length && !oneSeed
        ? '<div class="scout-seeds"><b>起始文献</b><ul>' + step.seedIds.map(id => '<li>' + paperLink(id) + '</li>').join('') + '</ul></div>' : '';
      el('[data-scout-current]').innerHTML =
        '<div class="scout-step-heading"><span>第 ' + number(next+1) + ' / ' + number(steps.length) + ' 步</span><h3>' +
        esc(name) + '</h3></div>' +
        (step.input ? '<div class="scout-input"><b>' + (stop ? '停止条件' : step.action==='search' ? '检索输入' : oneSeed ? '引用扩展的起始文献' : '扩展输入') +
        '</b><p>' + (oneSeed ? paperLink(step.seedIds[0]) : esc(step.input)) + '</p></div>' : '') + seeds +
        (step.note ? '<p class="scout-note">' + esc(step.note) + '</p>' : '') +
        (currentCase.id==='region' && step.action==='search' && added.some(id=>paper(id).title.startsWith('Knowledge Guided Text Retrieval')) ? '<p class="scout-note"><strong>这一步找到相关文献了吗？</strong> 两篇目标检测论文已在池中。唯一新增的论文研究开放域问答，它与查询共享了 knowledge 一词。</p>' : '') +
        '<dl class="scout-stats">' + cards.map(([n,label]) => '<div><dt>' + label + '</dt><dd>' + esc(n) + '</dd></div>').join('') + '</dl>' +
        (stop && !returned.length ? '' : '<section class="scout-hits"><h4>本轮检索结果</h4>' + listView(returned,added,3) + '</section>') + edgesView(step);
      const gold = new Set(currentCase.targetIds || []);
      const found = pool.filter(id => gold.has(id)).length;
      el('[data-scout-pool]').innerHTML =
        '<div class="scout-pool-head"><div><small>' + (stop ? '检索已结束' : '截至第 '+(next+1)+' 步') + '</small>' +
        '<h3>' + (stop ? '最终论文池' : '累计论文池') + '</h3></div><span>' + pool.length + ' 篇</span></div>' +
        (gold.size ? '<p>已找到标注文献 ' + found + ' / ' + gold.size + ' 篇。</p>' : '') +
        (pool.length ? listView(pool,added) : '<p class="scout-empty">论文池目前为空。</p>');
      el('[data-scout-prev]').disabled = el('[data-scout-reset]').disabled = next === 0;
      el('[data-scout-next]').disabled = el('[data-scout-final]').disabled = next === steps.length-1;
      el('.scout-announce').textContent = '当前第 '+(next+1)+' 步，'+name+'，累计 '+pool.length+' 篇。';
    }
    select.addEventListener('change', () => selectCase(select.selectedIndex));
    panel.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b || b.disabled || !panel.contains(b)) return;
      if (b.hasAttribute('data-scout-step')) selectStep(Number(b.dataset.scoutStep));
      if (b.hasAttribute('data-scout-prev')) selectStep(stepIndex-1);
      if (b.hasAttribute('data-scout-next')) selectStep(stepIndex+1);
      if (b.hasAttribute('data-scout-final')) selectStep(currentCase.steps.length-1);
      if (b.hasAttribute('data-scout-reset')) selectStep(0);
    });
    selectCase(0);
  };
})();
