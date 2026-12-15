(() => {
  'use strict';
  const ns = 'http://www.w3.org/2000/svg';

  function element(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text) el.textContent = text;
    return el;
  }

  function svgElement(tag, attributes) {
    const el = document.createElementNS(ns, tag);
    for (const [key, value] of Object.entries(attributes)) el.setAttribute(key, value);
    return el;
  }

  function choices(className, label, options, change) {
    const bar = element('div', className);
    bar.setAttribute('role', 'group');
    bar.setAttribute('aria-label', label);
    options.forEach((option, index) => {
      const button = element('button', '', option);
      button.type = 'button';
      button.setAttribute('aria-pressed', String(index === 0));
      button.addEventListener('click', () => {
        for (const other of bar.children) other.setAttribute('aria-pressed', String(other === button));
        change(index);
      });
      bar.append(button);
    });
    return bar;
  }

  // Column order determines the direction of each link, including feedback loops.
  function connections(chart) {
    const edges = new Map();
    const stages = new Map();
    chart.columns.forEach((column, stage) => column.forEach(([id]) => stages.set(id, stage)));
    chart.cases.forEach(({paths}, index) => {
      for (const path of paths) {
        const ids = path.split(' ');
        for (let i = 1; i < ids.length; i++) {
          const from = ids[i - 1];
          const to = ids[i];
          const key = from + ':' + to;
          if (!edges.has(key)) {
            edges.set(key, {from, to, back: stages.get(from) > stages.get(to), cases: new Set()});
          }
          edges.get(key).cases.add(index);
        }
      }
    });
    return Array.from(edges.values());
  }

  function lineBetween(a, b, vertical, back, bounds) {
    if (back && vertical) {
      const x = bounds.width - 9;
      return 'M ' + a.right + ' ' + a.cy + ' H ' + x + ' V ' + b.cy + ' H ' + (b.right + 2);
    }
    if (back) {
      const y = bounds.height - 10;
      return 'M ' + a.cx + ' ' + a.bottom + ' V ' + y + ' H ' + b.cx + ' V ' + (b.bottom + 2);
    }
    if (vertical) {
      const y = (a.bottom + b.top) / 2;
      return 'M ' + a.cx + ' ' + a.bottom + ' C ' + a.cx + ' ' + y + ' ' + b.cx + ' ' + y + ' ' + b.cx + ' ' + (b.top - 2);
    }
    const x = (a.right + b.left) / 2;
    return 'M ' + a.right + ' ' + a.cy + ' C ' + x + ' ' + a.cy + ' ' + x + ' ' + b.cy + ' ' + (b.left - 2) + ' ' + b.cy;
  }

  window.mountProjectFlow = (host, id) => {
    const charts = window.portfolioFlows[id];
    if (!charts?.length) return;
    const section = element('section', 'pf-flow');
    const header = element('div', 'pf-header');
    const heading = element('h3', '', charts.length > 1 ? '项目流程图' : charts[0].title + '流程图');
    header.append(heading);
    section.setAttribute('aria-label', heading.textContent);
    const board = element('div', 'pf-board');
    const controls = element('div', 'pf-controls');
    const diagram = element('div', 'pf-diagram');
    const wires = svgElement('svg', {'aria-hidden':'true', class:'pf-wires'});
    const note = element('p', 'pf-note');
    note.setAttribute('aria-live', 'polite');
    const narration = element('span', 'pf-reader');
    const nodes = new Map();
    let edges = [];
    let selected = 0;

    function draw() {
      const rect = diagram.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const vertical = getComputedStyle(diagram).flexDirection === 'column';
      const layout = new Map();
      for (const [name, node] of nodes) {
        const box = node.getBoundingClientRect();
        const left = box.left - rect.left;
        const top = box.top - rect.top;
        layout.set(name, {
          left, top, right: left + box.width, bottom: top + box.height,
          cx: left + box.width / 2, cy: top + box.height / 2
        });
      }
      const defs = svgElement('defs', {});
      for (const tone of ['active','idle']) {
        const marker = svgElement('marker', {
          id: 'pf-tip-' + tone, markerWidth: '8', markerHeight: '8', refX: '7', refY: '4',
          markerUnits: 'userSpaceOnUse', orient: 'auto'
        });
        marker.append(svgElement('path', {d:'M 0 0 L 8 4 L 0 8 Z', class:'pf-tip-' + tone}));
        defs.append(marker);
      }
      const paths = edges.map(edge => {
        const tone = edge.cases.has(selected) ? 'active' : 'idle';
        return svgElement('path', {
          'class':'pf-link pf-link-' + tone + (edge.back ? ' pf-back' : ''),
          'marker-end':'url(#pf-tip-' + tone + ')',
          d:lineBetween(layout.get(edge.from), layout.get(edge.to), vertical, edge.back, rect)
        });
      });
      // Active branches pass over unused links where the paths cross.
      paths.sort((a, b) => Number(a.classList.contains('pf-link-active')) - Number(b.classList.contains('pf-link-active')));
      wires.replaceChildren(defs, ...paths);
    }

    function showChart(index) {
      const chart = charts[index];
      edges = connections(chart);
      nodes.clear();
      diagram.classList.toggle('pf-loop', edges.some(edge => edge.back));
      diagram.replaceChildren(wires);
      for (const column of chart.columns) {
        const group = element('div', 'pf-stage');
        for (const [name, title, subtitle] of column) {
          const node = element('div', 'pf-node');
          node.append(element('strong', '', title), element('span', '', subtitle));
          nodes.set(name, node);
          group.append(node);
        }
        diagram.append(group);
      }
      function selectCase(caseIndex) {
        selected = caseIndex;
        const choice = chart.cases[selected];
        const routes = choice.paths.map(path => path.split(' '));
        const active = new Set(routes.flat());
        for (const [name, node] of nodes) node.classList.toggle('pf-active', active.has(name));
        const spoken = routes.map(route => route.map(name => nodes.get(name).firstChild.textContent).join(' → '));
        narration.textContent = spoken.join('。') + '。';
        note.replaceChildren(narration, document.createTextNode(choice.note));
        draw();
      }
      controls.replaceChildren(
        element('span', 'pf-prompt', '切换场景'),
        choices('pf-cases', chart.title + '场景', chart.cases.map(item => item.label), selectCase)
      );
      selectCase(0);
    }

    if (charts.length > 1) {
      header.append(choices('pf-chart-tabs', '选择流程图', charts.map(item => item.title), showChart));
    }
    board.append(controls, diagram, note);
    section.append(header, board);
    host.prepend(section);
    showChart(0);
    const observer = new ResizeObserver(draw);
    observer.observe(diagram);
    return () => observer.disconnect();
  };
})();
