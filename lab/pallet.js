(() => {
  'use strict';

  const deckTitles = [
    '叉车托盘识别算法介绍', '托盘识别与测量流程', '基于 YOLOv8 的托盘识别模型训练',
    '托盘前沿与脚块分组', '三维坐标与直线距离', '托盘水平偏角的计算',
    '脚块与前沿的尺寸测量', '叉孔净宽与净高', '实测、估算与不可用状态',
    '标准样图识别结果', '现场托盘识别结果', '相关结果演示', '相关结果演示'
  ];
  const chapters = [
    { at: 31, time: '00:31', label: '近距离观察' },
    { at: 46, time: '00:46', label: '镜头拉远' },
    { at: 108, time: '01:48', label: '远处托盘' }
  ];

  window.palletExcerpt = {
    caption: 'pallet_opening_geometry.py · support_depth_mm。读取脚块中心区域的有效深度，样本足够时取中位数，单位为毫米。',
    code: [
      'roi = depth_mm[top:bottom, left:right]',
      'valid = roi[np.isfinite(roi) & (roi > 0)]',
      'if valid.size < max(5, int(np.ceil(roi.size * 0.25))):',
      '    return None',
      'return float(np.median(valid))'
    ].join('\n')
  };

  let players = [];
  function stopIfHidden() {
    for (const player of players) {
      if (!player.isConnected || !/^#project\/pallet(?:\/demo)?\/?$/.test(location.hash)) player.pause();
    }
    players = players.filter(player => player.isConnected);
  }
  window.addEventListener('hashchange', stopIfHidden);
  window.addEventListener('pagehide', () => players.forEach(player => player.pause()));

  function attachVideo(panel, base) {
    const video = panel.querySelector('video');
    video.src = base + 'field.mp4';
    video.poster = base + 'field-poster.webp';
    const download = panel.querySelector('[data-pv-file]');
    download.href = video.src;
    const buttons = Array.from(panel.querySelectorAll('[data-pv-at]'));
    let pending = null;
    function seek() {
      if (pending === null || video.readyState < 1 || !Number.isFinite(video.duration)) return;
      video.currentTime = Math.min(pending, video.duration);
      pending = null;
    }
    function markCurrent() {
      const index = chapters.findLastIndex(chapter => chapter.at <= video.currentTime + 0.15);
      buttons.forEach((button, i) => {
        if (i === index) button.setAttribute('aria-current', 'time');
        else button.removeAttribute('aria-current');
      });
    }
    for (const button of buttons) {
      button.addEventListener('click', () => {
        pending = Number(button.dataset.pvAt);
        seek();
      });
    }
    video.addEventListener('loadedmetadata', seek);
    video.addEventListener('canplay', seek);
    video.addEventListener('timeupdate', markCurrent);
    video.addEventListener('seeked', markCurrent);
    video.addEventListener('error', () => {
      panel.querySelector('[data-pv-error]').hidden = false;
    });
  }

  function attachDeck(panel, base) {
    const image = panel.querySelector('[data-pv-slide]');
    const full = panel.querySelector('[data-pv-full]');
    const select = panel.querySelector('select');
    const caption = panel.querySelector('[data-pv-caption]');
    const clip = panel.querySelector('[data-pv-clip]');
    const toggle = panel.querySelector('[data-pv-play]');
    const clipError = panel.querySelector('[data-pv-clip-error]');
    const clipFile = panel.querySelector('[data-pv-clip-file]');
    const previous = panel.querySelector('[data-pv-prev]');
    const next = panel.querySelector('[data-pv-next]');
    panel.querySelector('[data-pv-download]').href = base + 'pallet-brief.pptx';
    for (const [index, title] of deckTitles.entries()) {
      select.add(new Option(String(index + 1).padStart(2, '0') + '　' + title, index));
    }
    let index = 0;
    function showSlide() {
      clip.pause();
      if (clip.hasAttribute('src')) {
        clip.removeAttribute('src');
        clip.load();
      }
      clip.hidden = true;
      clipError.hidden = true;
      full.hidden = false;
      toggle.textContent = '播放本页演示';
      toggle.setAttribute('aria-expanded', 'false');
    }
    toggle.addEventListener('click', () => {
      if (!clip.hidden) return showSlide();
      const filename = index === 11 ? 'clip-12.mp4' : 'clip-13.mp4';
      clip.src = base + filename;
      clipFile.href = clip.src;
      clip.poster = image.src;
      clip.hidden = false;
      full.hidden = true;
      toggle.setAttribute('aria-expanded', 'true');
      toggle.textContent = '返回本页幻灯片';
      const playback = clip.play();
      if (playback) playback.catch(() => {});
    });
    clip.addEventListener('error', () => { if (!clip.hidden) clipError.hidden = false; });
    function show(page) {
      showSlide();
      index = Math.max(0, Math.min(deckTitles.length - 1, page));
      const number = index + 1;
      const name = deckTitles[index];
      const src = base + 'slide-' + String(number).padStart(2, '0') + '.webp';
      image.src = src;
      image.alt = '第 ' + number + ' 页，' + name;
      full.href = src;
      full.setAttribute('aria-label', '在新标签中查看第 ' + number + ' 页原图');
      caption.textContent = number + ' / ' + deckTitles.length + '　' + name;
      select.selectedIndex = index;
      toggle.hidden = number < 12;
      previous.disabled = index === 0;
      next.disabled = index === deckTitles.length - 1;
    }
    select.addEventListener('change', () => show(select.selectedIndex));
    previous.addEventListener('click', () => show(index - 1));
    next.addEventListener('click', () => show(index + 1));
    panel.addEventListener('keydown', event => {
      if (event.altKey || event.metaKey || event.ctrlKey || event.target.tagName === 'SELECT') return;
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      event.preventDefault();
      show(index + (event.key === 'ArrowLeft' ? -1 : 1));
    });
    show(0);
  }

  window.demos = window.demos || {};
  window.demos.pallet = mount => {
    const base = window.palletMediaBase || 'pallet-media/';
    mount.innerHTML = `
      <div class="pv-lab">
        <section class="pv-panel" aria-labelledby="pv-film-title" data-pv-film>
          <header class="pv-head">
            <div><h3 id="pv-film-title">现场识别录像</h3>
              <p>左侧是相机画面，右侧是识别结果。可暂停查看前沿轮廓、三个脚块和叉孔读数。</p></div>
            <button class="pv-link" type="button" data-pv-jump>查看项目 PPT <span aria-hidden="true">↓</span></button>
          </header>
          <div class="pv-player"><video controls playsinline preload="metadata" aria-label="托盘识别与叉孔定位现场录像"></video></div>
          <p data-pv-error hidden>当前浏览器未能载入录像，可打开视频文件观看。</p>
          <div class="pv-film-foot">
            <div class="pv-chapters" role="group" aria-label="跳至录像片段">
              ${chapters.map(c => '<button type="button" data-pv-at="'+c.at+'"><span>'+c.time+'</span>'+c.label+'</button>').join('')}
            </div>
            <a class="pv-link" data-pv-file target="_blank" rel="noopener">打开视频文件 ↗</a>
          </div>
        </section>
        <section class="pv-panel pv-deck" aria-labelledby="pv-deck-title" data-pv-deck>
          <header class="pv-head">
            <div><h3 id="pv-deck-title" tabindex="-1">项目汇报 PPT</h3>
              <p>13 页，从托盘部件识别、相机坐标计算到叉孔测量与现场验证。</p></div>
            <a class="pv-download" data-pv-download download="托盘识别与叉孔定位-媒体压缩版.pptx">下载 PPTX<span>媒体压缩版</span></a>
          </header>
          <div class="pv-deck-nav">
            <label>跳至页面 <select aria-label="跳至幻灯片"></select></label>
            <div class="pv-pager" role="group" aria-label="翻页">
              <button type="button" data-pv-prev>上一页</button><button type="button" data-pv-next>下一页</button>
            </div>
          </div>
          <figure class="pv-figure">
            <video class="pv-slide-player" id="pv-slide-clip" data-pv-clip controls playsinline preload="none" aria-label="本页 PPT 内嵌演示录像" hidden></video>
            <a class="pv-sheet" data-pv-full target="_blank" rel="noopener"><img data-pv-slide loading="lazy" decoding="async" alt=""></a>
            <figcaption><span data-pv-caption aria-live="polite" aria-atomic="true"></span><span>点击幻灯片可查看原图</span></figcaption>
          </figure>
          <button type="button" class="pv-clip-toggle" data-pv-play aria-controls="pv-slide-clip" aria-expanded="false" hidden>播放本页演示</button>
          <p data-pv-clip-error hidden>当前浏览器未能播放本页片段。<a class="pv-link" data-pv-clip-file target="_blank" rel="noopener">打开视频文件</a></p>
        </section>
      </div>`;
    const film = mount.querySelector('[data-pv-film]');
    const deck = mount.querySelector('[data-pv-deck]');
    players.forEach(player => player.pause());
    players = Array.from(mount.querySelectorAll('video'));
    for (const player of players) {
      player.addEventListener('play', () => {
        for (const other of players) if (other !== player) other.pause();
      });
    }
    attachVideo(film, base);
    attachDeck(deck, base);
    film.querySelector('[data-pv-jump]').addEventListener('click', () => {
      const heading = deck.querySelector('h3');
      heading.focus({ preventScroll:true });
      heading.scrollIntoView({ block:'start' });
    });
  };
})();
