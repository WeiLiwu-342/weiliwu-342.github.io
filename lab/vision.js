/* Interactive viewer for measured image/text scores. All inference runs are
   read from fgStudy; the magnifier changes only the displayed photograph. */
(() => {
  'use strict';
  window.demos = window.demos || {};
  const modes = ['name', 'attribute'];
  const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({
    '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
  }[c]));
  const bounded = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
  const scoreText = value => Number(value).toFixed(4);
  const isWebLink = value => typeof value === 'string' && /^https?:\/\//i.test(value);
  const external = (url, txt) => isWebLink(url)
    ? '<a href="' + escape(url) + '" target="_blank" rel="noopener noreferrer">' + escape(txt) + '</a>'
    : escape(txt);
  const photo = img => window.studyOfflineImages?.[img.path] || img.path;
  const originalObjectUrls = new Map();
  function originalPhotoLink(img) {
    const url = img.originalUrl;
    if (!url || !/^fg-images\/originals\/[\w.-]+\.jpe?g$/i.test(url)) return '';
    let href = url;
    if (window.studyOfflineImages) {
      const data = window.studyOfflineImages[url];
      if (!data?.startsWith('data:image/jpeg;base64,')) return '';
      if (!originalObjectUrls.has(url)) {
        const bytes = Uint8Array.from(atob(data.split(',')[1]), c => c.charCodeAt(0));
        originalObjectUrls.set(url, URL.createObjectURL(new Blob([bytes], {type:'image/jpeg'})));
      }
      href = originalObjectUrls.get(url);
    }
    return '<a href="' + escape(href) +
      '" target="_blank" rel="noopener noreferrer">原始 JPEG</a>';
  }

  function validStudy(study) {
    if (!study?.dataset?.name || !study.model?.name || !study.protocol?.scoreLabel ||
        !study.classes || !Array.isArray(study.samples) || !study.samples.length) return false;
    return study.samples.every(sample => {
      if (!sample?.image?.path || !study.classes[sample.truth] || !sample.id) return false;
      if (!modes.every(mode => Array.isArray(sample[mode]) && sample[mode].length > 1)) return false;
      const names = new Set(sample.name.map(row => String(row.class_id)));
      if (names.size !== sample.name.length || !names.has(String(sample.truth)) ||
          names.size !== sample.attribute.length) return false;
      return modes.every(mode => new Set(sample[mode].map(row => String(row.class_id))).size === names.size &&
        sample[mode].every((row, i, rows) => study.classes[row.class_id]?.name &&
          names.has(String(row.class_id)) && Number.isFinite(row.score) && (!i || rows[i-1].score >= row.score)));
    });
  }

  window.demos.vision = function(root) {
    const study = window.fgStudy;
    if (!validStudy(study)) {
      root.innerHTML = '<div class="fgv-error" role="alert"><b>视觉评分记录未能载入</b><p>请重新打开包含样本照片和实验数据的完整作品集。</p></div>';
      return;
    }
    const {dataset, model, protocol, classes, samples} = study;
    const panel = document.createElement('section');
    panel.className = 'fgv';
    panel.setAttribute('aria-label', '细粒度识别照片与候选评分');
    root.replaceChildren(panel);
    let index = 0;
    let mode = 'name';
    let other = '';
    let zoom = 1, focusX = .5, focusY = .5;
    const cname = id => classes[id].name;
    const $ = sel => panel.querySelector(sel);

    function thumbnails() {
      return samples.map((sample,i) =>
        '<button class="fgv-thumb" type="button" data-sample="' + i +
        '" aria-pressed="' + (i === index) + '" aria-label="' +
        escape('查看测试照片 ' + (i + 1) + '，' + cname(sample.truth)) + '">' +
        '<img loading="lazy" alt="" src="' + escape(photo(sample.image)) + '"><span>' +
        String(i + 1).padStart(2,'0') + '</span></button>').join('');
    }

    panel.innerHTML =
      '<div class="fgv-selection"><div class="fgv-head"><h3>测试照片</h3><span class="fgv-count"></span></div>' +
      '<div class="fgv-film" role="group" aria-label="选择测试照片">' + thumbnails() + '</div></div>' +
      '<div class="fgv-grid"><figure class="fgv-figure"><div class="fgv-view">' +
      '<button type="button" class="fgv-stage" aria-label="查看照片局部，放大后可用方向键移动"><img class="fgv-main-img" alt=""></button>' +
      '<div class="fgv-image-error" role="status" hidden>这张照片未能载入。</div></div>' +
      '<div class="fgv-zoom"><span>局部放大</span><div role="group" aria-label="照片放大倍数">' +
      [1,2,3].map(z => '<button type="button" data-zoom="' + z + '">' + (z === 1 ? '原图' : z + '×') + '</button>').join('') +
      '</div><small>点按照片定位，方向键移动</small></div><figcaption class="fgv-caption"></figcaption></figure>' +
      '<section class="fgv-right"><div class="fgv-head"><h3>OpenCLIP 类别评分</h3></div>' +
      '<div class="fgv-switch" role="group" aria-label="按哪种提示的得分排序">' +
      '<button type="button" data-mode="name">类别名</button><button type="button" data-mode="attribute">类别名＋属性</button></div>' +
      '<div class="fgv-outcome" aria-live="polite"></div><div class="fgv-results"></div></section></div><div data-fg-vlm></div>' +
      '<section class="fgv-compare"><div class="fgv-head"><h3>对照外观属性</h3></div><div class="fgv-comparison"></div></section>' +
      '<details class="fgv-method"><summary>模型、计分与数据来源</summary><div class="fgv-method-text"></div></details>';

    const stage = $('.fgv-stage'), image = $('.fgv-main-img');
    const sensitiveStageKeys = new Set(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Escape']);

    function changeZoom(value, x = focusX, y = focusY) {
      zoom = value;
      focusX = value === 1 ? .5 : bounded(x);
      focusY = value === 1 ? .5 : bounded(y);
      image.style.transformOrigin = (focusX * 100) + '% ' + (focusY * 100) + '%';
      image.style.transform = 'scale(' + zoom + ')';
      stage.dataset.magnified = String(zoom > 1);
      stage.setAttribute('aria-label', zoom === 1
        ? '查看原图；点按局部或按回车放大'
        : zoom + '倍放大；点按或按方向键移动，按 Esc 回到原图');
      panel.querySelectorAll('[data-zoom]').forEach(b => b.setAttribute('aria-pressed', String(Number(b.dataset.zoom) === zoom)));
    }
    function aimAt(x, y) {
      // Convert the click on the already scaled picture back to its original
      // coordinate, then choose the nearest in-bounds origin centering it.
      const px = (x + (zoom - 1) * focusX) / zoom;
      const py = (y + (zoom - 1) * focusY) / zoom;
      const z = zoom === 1 ? 2 : zoom;
      changeZoom(z, (z * px - .5) / (z - 1), (z * py - .5) / (z - 1));
    }
    stage.addEventListener('click', event => {
      if (event.detail === 0) { changeZoom(zoom === 1 ? 2 : 1); return; }
      const b = stage.getBoundingClientRect();
      aimAt((event.clientX - b.left) / b.width, (event.clientY - b.top) / b.height);
    });
    stage.addEventListener('keydown', event => {
      if (!sensitiveStageKeys.has(event.key) || zoom === 1) return;
      event.preventDefault();
      if (event.key === 'Escape') changeZoom(1);
      else changeZoom(zoom, focusX + ({ArrowLeft:-.12,ArrowRight:.12}[event.key] || 0),
        focusY + ({ArrowUp:-.12,ArrowDown:.12}[event.key] || 0));
    });
    image.addEventListener('error', () => {
      $('.fgv-image-error').hidden = false; stage.hidden = true;
    });
    image.addEventListener('load', () => {
      $('.fgv-image-error').hidden = true; stage.hidden = false;
    });

    function attributeCard(id, heading, sample) {
      const item = classes[id];
      const attributes = Array.isArray(item.attributes) ? item.attributes : [];
      const english = item.english && item.english.toLocaleLowerCase() !== item.name.toLocaleLowerCase()
        ? '<small lang="en">' + escape(item.english) + '</small>' : '';
      const prompt = item.attributePrompt
        ? '<details class="fgv-prompt"><summary>实际英文提示</summary>' +
          (item.namePrompt ? '<p><b>类别名</b><span lang="en">' + escape(item.namePrompt) + '</span></p>' : '') +
          '<p><b>类别名＋属性</b><span lang="en">' + escape(item.attributePrompt) + '</span></p></details>' : '';
      const isReference = sample && sample.id !== samples[index].id;
      const picture = sample ? '<figure class="fgv-attribute-picture"><img loading="lazy" src="' +
        escape(photo(sample.image)) + '" alt="' + escape(item.name + (isReference ? '对照照片' : '当前测试照片')) +
        '"><figcaption>' + (isReference ? '供肉眼对照的同类样本' : '当前评分使用的照片') +
        ' · ' + escape(sample.image.originalId || sample.id) + '</figcaption></figure>' : '';
      return '<article class="fgv-attribute"><div class="fgv-attribute-label">' + escape(heading) +
        '</div><h4>' + escape(item.name) + english + '</h4>' + picture +
        (attributes.length ? '<ul>' + attributes.map(a => '<li>' + escape(a) + '</li>').join('') + '</ul>' : '') +
        prompt + (isWebLink(item.sourceUrl || item.source) ? '<a class="fgv-source-link" target="_blank" rel="noopener noreferrer" href="' +
          escape(item.sourceUrl || item.source) + '">属性资料 ↗</a>' : '') + '</article>';
    }

    function comparison() {
      const sample = samples[index];
      const options = sample[mode].map(r => String(r.class_id)).filter(id => id !== String(sample.truth));
      $('.fgv-comparison').innerHTML =
        '<label class="fgv-compare-select">选择对照类别<select data-compare>' +
        options.map(id => '<option value="' + escape(id) + '"' + (id === other ? ' selected' : '') + '>' + escape(cname(id)) + '</option>').join('') +
        '</select></label><div class="fgv-attrs">' + attributeCard(sample.truth, '照片标注类别', sample) +
        comparisonCard() + '</div>';
    }

    function comparisonCard() {
      return attributeCard(other, '对照候选', samples.find(s => String(s.truth) === other));
    }

    function ranking() {
      const sample = samples[index], list = sample[mode], winner = list[0];
      const isRight = String(winner.class_id) === String(sample.truth);
      other = String(list.find(row => String(row.class_id) !== String(sample.truth)).class_id);
      panel.querySelectorAll('[data-mode]').forEach(b => b.setAttribute('aria-pressed',String(b.dataset.mode === mode)));
      $('.fgv-outcome').innerHTML = '<div><span>模型首选</span><strong>' + escape(cname(winner.class_id)) +
        '</strong></div><div><span>照片标注</span><b>' + escape(cname(sample.truth)) +
        '</b></div><em class="' + (isRight ? 'fgv-hit' : 'fgv-miss') + '">' + (isRight ? '命中' : '未命中') + '</em>';
      const scores = Object.fromEntries(modes.map(k => [k, new Map(sample[k].map(r => [String(r.class_id),r.score]))]));
      const header = (k,label) => '<th scope="col" class="' + (mode === k ? 'fgv-active' : '') + '">' + label + '</th>';
      const nameChoice = sample.name[0].class_id, attributeChoice = sample.attribute[0].class_id;
      const change = nameChoice === attributeChoice ? '' : '<p class="fgv-prediction-change">只用类别名时首选' +
        escape(cname(nameChoice)) + '。加上外观描述后，首选变为' + escape(cname(attributeChoice)) +
        '，与标注' + (attributeChoice === sample.truth ? '一致' : '不同') + '。</p>';
      $('.fgv-results').innerHTML = change + '<div class="fgv-rank-wrap"><table><caption>候选排序 · ' + escape(protocol.scoreLabel) +
        '</caption><thead><tr><th scope="col">候选类别</th>' + header('name','类别名') + header('attribute','类别名＋属性') +
        '</tr></thead><tbody>' + list.map((r,i) => {
          const id = String(r.class_id);
          const cell = k => '<td class="' + (mode === k ? 'fgv-active' : '') + '">' + scoreText(scores[k].get(id)) + '</td>';
          return '<tr><th scope="row"><span class="fgv-place">' + String(i+1).padStart(2,'0') + '</span>' +
            escape(cname(id)) + '</th>' + cell('name') + cell('attribute') + '</tr>';
        }).join('') + '</tbody></table></div>' +
        '<p class="fgv-hint">' + escape(protocol.scoreDescription || '') + '</p>';
      comparison();
    }

    function selectSample(i) {
      index = i;
      const sample = samples[index], img = sample.image;
      $('.fgv-count').textContent = String(index + 1).padStart(2,'0') + ' / ' + String(samples.length).padStart(2,'0');
      panel.querySelectorAll('[data-sample]').forEach(b => b.setAttribute('aria-pressed',String(Number(b.dataset.sample) === index)));
      image.alt = img.alt || ('测试照片 · ' + cname(sample.truth));
      stage.hidden = false; $('.fgv-image-error').hidden = true;
      image.src = photo(img);
      $('.fgv-caption').innerHTML = '<div><b>' + escape(cname(sample.truth)) + '</b> <code>' +
        escape(img.originalId || sample.id) + '</code></div><span>' +
        [escape(img.credit || ''), external(img.sourceUrl,'图像出处'), originalPhotoLink(img), external(img.licenseUrl || dataset.licenseUrl,img.license || dataset.license || '')]
        .filter(Boolean).join(' · ') + '</span>';
      changeZoom(1);
      ranking();
      const vlm = $('[data-fg-vlm]');
      vlm.dataset.sampleId = sample.id;
      vlm.dispatchEvent(new CustomEvent('fg:select',{bubbles:true,detail:{id:sample.id}}));
    }
    panel.addEventListener('click', event => {
      const b = event.target.closest('button');
      if (!b || !panel.contains(b)) return;
      if (b.dataset.sample !== undefined) selectSample(Number(b.dataset.sample));
      else if (modes.includes(b.dataset.mode)) { mode = b.dataset.mode; ranking(); }
      else if (b.dataset.zoom) changeZoom(Number(b.dataset.zoom));
    });
    panel.addEventListener('change', event => {
      if (!event.target.matches('[data-compare]')) return;
      other = event.target.value;
      const right = $('.fgv-attrs').children[1];
      right.outerHTML = comparisonCard();
    });
    $('.fgv-method-text').innerHTML = '<p>模型使用 ' + external(model.url,model.name) + '。两列分数来自同一张照片和两组文本提示。</p>' +
      [protocol.nameDescription,protocol.attributeDescription].filter(Boolean).map(s => '<p>' + escape(s) + '</p>').join('') +
      '<p>数据来源 · ' + external(dataset.url,dataset.name) +
      (dataset.license ? ' · ' + external(dataset.licenseUrl,dataset.license) : '') + '</p>' +
      (isWebLink(protocol.detailsUrl) ? '<p>' + external(protocol.detailsUrl,'实验说明') + '</p>' : '');
    selectSample(0);
  };
})();
