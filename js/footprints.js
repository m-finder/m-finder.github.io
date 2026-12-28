(() => {
  let sdkPromise;
  const typeColors = new Map([
    ['生活', '#497c6d'],
    ['短居', '#8757a6'],
    ['工作', '#386eae'],
    ['路过', '#777f89'],
    ['旅游', '#b66a32'],
    ['实习', '#26818b']
  ]);
  const colorForType = type => {
    if (!type) return 'var(--accent-strong)';
    if (!typeColors.has(type)) {
      let hash = 0;
      for (const character of type) hash = (hash * 31 + character.codePointAt(0)) >>> 0;
      typeColors.set(type, 'hsl(' + hash % 360 + ', 55%, 42%)');
    }
    return typeColors.get(type);
  };

  function loadMapSdk(config) {
    if (window.AMap && window.AMap.Map) return Promise.resolve(window.AMap);
    if (sdkPromise) return sdkPromise;
    sdkPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      const callback = 'giorgioFootprintsMapLoaded';
      let finished = false;
      const timer = setTimeout(() => finish(new Error('Map loading timed out')), 15000);
      const finish = error => {
        if (finished) return;
        finished = true;
        clearTimeout(timer);
        script.onerror = null;
        if (error) {
          sdkPromise = null;
          script.remove();
          window[callback] = () => {};
          reject(error);
        } else {
          delete window[callback];
          resolve(window.AMap);
        }
      };
      window[callback] = () => finish(window.AMap && window.AMap.Map ? null : new Error('Map unavailable'));
      window._AMapSecurityConfig = Object.assign({}, window._AMapSecurityConfig, { securityJsCode: config.securityJsCode || '' });
      script.async = true;
      script.src = 'https://webapi.amap.com/maps?v=2.0&key=' + encodeURIComponent(config.key) + '&callback=' + callback;
      script.onerror = () => finish(new Error('Map unavailable'));
      document.head.appendChild(script);
    });
    return sdkPromise;
  }

  window.giorgioFootprints = function (pageSignal) {
    const container = document.querySelector('[data-footprints]');
    if (!container || pageSignal.aborted) return;
    const mapElement = container.querySelector('[data-footprints-map]');
    const status = container.querySelector('[data-footprints-status]');
    const timeline = container.querySelector('[data-footprints-timeline]');
    const timelineScroll = container.querySelector('[data-footprints-timeline-scroll]');
    const timelineButtons = Array.from(container.querySelectorAll('[data-footprint-index]'));
    const playButton = container.querySelector('[data-footprints-play]');
    const previousButton = container.querySelector('[data-footprints-previous]');
    const nextButton = container.querySelector('[data-footprints-next]');
    const timelineToggle = container.querySelector('[data-footprints-toggle]');
    const resetButton = container.querySelector('[data-footprints-reset]');
    let config;
    let entries;
    try {
      config = JSON.parse(container.dataset.config || '{}');
      entries = JSON.parse(container.dataset.entries || '[]');
      if (!Array.isArray(entries)) throw new Error('Invalid entries');
    } catch (_) {
      if (status) (status.querySelector('span') || status).textContent = '地图暂时无法加载';
      return;
    }
    const locatedEntries = entries.map((entry, index) => ({ entry, index })).filter(({ entry }) => typeof entry.longitude === 'number' && Number.isFinite(entry.longitude) && typeof entry.latitude === 'number' && Number.isFinite(entry.latitude));
    let map;
    let infoWindow;
    let selected = -1;
    let playbackTimer = null;
    let mapTimer;
    let observer;
    let resizeObserver;
    let resizeFrame;
    let groups = [];
    let failed = false;
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const root = document.documentElement;
    const setStatus = text => {
      if (!status) return;
      status.hidden = !text;
      (status.querySelector('span') || status).textContent = text;
    };
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const pausePlayback = () => {
      clearInterval(playbackTimer);
      playbackTimer = null;
      if (!playButton) return;
      playButton.setAttribute('aria-pressed', 'false');
      playButton.setAttribute('aria-label', '播放足迹');
      playButton.title = '播放足迹';
    };
    const resizeMap = () => {
      cancelAnimationFrame(resizeFrame);
      resizeFrame = requestAnimationFrame(() => {
        if (!map || pageSignal.aborted) return;
        if (typeof map.resize === 'function') map.resize();
        else window.dispatchEvent(new Event('resize'));
        if (selected < 0) fitMap();
        else if (groups.some(group => group.indices.includes(selected))) map.setCenter([entries[selected].longitude, entries[selected].latitude], true);
      });
    };
    const fitMap = () => {
      if (!map || !groups.length || failed) return;
      const inset = timeline && getComputedStyle(timeline).position === 'absolute' ? timeline.offsetWidth + 40 : 48;
      map.setFitView(groups.map(group => group.marker), true, [64, 48, 48, inset], 12);
    };
    const select = (index, scrollTimeline = false) => {
      const entry = entries[index];
      if (!entry || pageSignal.aborted) return;
      selected = index;
      timelineButtons.forEach(button => {
        const active = Number(button.dataset.footprintIndex) === index;
        button.classList.toggle('is-active', active);
        button.setAttribute('aria-pressed', String(active));
        if (active && scrollTimeline && timelineScroll && !timeline.classList.contains('is-collapsed')) {
          const offset = button.getBoundingClientRect().top - timelineScroll.getBoundingClientRect().top;
          timelineScroll.scrollBy({ top: offset - timelineScroll.clientHeight / 2 + button.offsetHeight / 2, behavior: reducedMotion.matches ? 'instant' : 'smooth' });
        }
      });
      const activeGroup = groups.find(group => group.indices.includes(index));
      groups.forEach(group => {
        const active = group === activeGroup;
        if (active && group.element.classList.contains('is-active')) {
          group.element.classList.remove('is-active');
          void group.element.offsetWidth;
        }
        group.element.classList.toggle('is-active', active);
        group.marker.setzIndex(active ? 100 : 10);
      });
      if (!map || !activeGroup || failed) {
        if (infoWindow) infoWindow.close();
        return;
      }
      const content = document.createElement('div');
      content.className = 'footprint-info';
      const renderEntry = entryIndex => {
        const item = entries[entryIndex];
        const detail = document.createElement('div');
        detail.className = 'footprint-info-entry';
        const location = document.createElement('strong');
        location.className = 'footprint-info-location';
        location.textContent = [item.province, item.city !== item.province ? item.city : '', ...(Array.isArray(item.district) ? item.district : [])].filter(Boolean).join(' · ');
        detail.appendChild(location);
        if (item.type) {
          const type = document.createElement('span');
          type.className = 'footprint-info-type';
          type.style.setProperty('--footprint-color', colorForType(item.type));
          type.textContent = item.type;
          detail.appendChild(type);
        }
        const meta = document.createElement('time');
        meta.className = 'footprint-info-meta';
        meta.dateTime = item.date_start || item.date;
        meta.textContent = item.date;
        detail.appendChild(meta);
        if (Array.isArray(item.spots) && item.spots.length) {
          const spots = document.createElement('div');
          spots.className = 'footprint-info-spots';
          item.spots.forEach(name => {
            if (typeof name !== 'string' || !name.trim()) return;
            const spot = document.createElement('span');
            spot.className = 'footprint-info-spot';
            spot.textContent = name;
            spots.appendChild(spot);
          });
          if (spots.childElementCount) detail.appendChild(spots);
        }
        if (item.description) {
          const description = document.createElement('p');
          description.textContent = item.description;
          detail.appendChild(description);
        }
        const imageSources = Array.isArray(item.images) ? item.images.filter(src => typeof src === 'string' && src.trim()) : [];
        if (imageSources.length) {
          detail.dataset.province = item.province || '';
          detail.dataset.city = item.city || '';
          detail.dataset.districts = Array.isArray(item.district) ? item.district.join('、') : '';
          detail.dataset.spots = Array.isArray(item.spots) ? item.spots.join('、') : '';
          const imageList = document.createElement('div');
          imageList.className = 'footprint-info-images';
          imageSources.forEach((src, imageIndex) => {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'footprint-info-image';
            button.hidden = imageIndex > 0;
            button.setAttribute('aria-label', `查看${item.city || item.province || '足迹'}图片${imageSources.length > 1 ? `，共 ${imageSources.length} 张` : ''}`);
            button.title = '放大查看';
            const image = document.createElement('img');
            image.dataset.original = src;
            image.alt = `${item.city || item.province || '足迹'}图片 ${imageIndex + 1}`;
            image.decoding = 'async';
            if (imageIndex === 0) {
              image.width = 540;
              image.height = 304;
              image.loading = 'eager';
              image.addEventListener('error', () => {
                if (image.getAttribute('src') !== src) image.src = src;
              }, { once: true });
              image.src = src;
            }
            button.appendChild(image);
            if (imageIndex === 0 && imageSources.length > 1) {
              const count = document.createElement('span');
              count.className = 'footprint-info-image-count';
              count.setAttribute('aria-hidden', 'true');
              count.innerHTML = '<svg viewBox="0 0 24 24"><rect x="7" y="7" width="14" height="14" rx="3"/><path d="M16 3H6a3 3 0 0 0-3 3v10"/></svg>';
              count.appendChild(document.createTextNode(String(imageSources.length)));
              button.appendChild(count);
            }
            imageList.appendChild(button);
          });
          if (imageList.childElementCount) detail.appendChild(imageList);
        } else {
          const placeholder = document.createElement('div');
          placeholder.className = 'footprint-info-empty-image';
          placeholder.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/></svg><span>暂无图片</span>';
          detail.appendChild(placeholder);
        }
        return detail;
      };
      if (activeGroup.indices.length > 1) {
        content.classList.add('is-carousel');
        const carousel = document.createElement('div');
        carousel.className = 'footprint-info-carousel';
        const previous = document.createElement('button');
        previous.type = 'button';
        previous.className = 'footprint-info-carousel-button';
        previous.setAttribute('aria-label', '上一个足迹');
        previous.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>';
        previous.addEventListener('click', () => {
          const current = activeGroup.indices.indexOf(selected);
          select(activeGroup.indices[(current - 1 + activeGroup.indices.length) % activeGroup.indices.length], true);
        });
        const card = document.createElement('div');
        card.className = 'footprint-info-carousel-card';
        card.appendChild(renderEntry(index));
        const next = document.createElement('button');
        next.type = 'button';
        next.className = 'footprint-info-carousel-button';
        next.setAttribute('aria-label', '下一个足迹');
        next.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>';
        next.addEventListener('click', () => {
          const current = activeGroup.indices.indexOf(selected);
          select(activeGroup.indices[(current + 1) % activeGroup.indices.length], true);
        });
        carousel.append(previous, card, next);
        content.appendChild(carousel);
        const counter = document.createElement('div');
        counter.className = 'footprint-info-carousel-counter';
        counter.textContent = `${activeGroup.indices.indexOf(index) + 1} / ${activeGroup.indices.length}`;
        content.appendChild(counter);
      } else {
        content.appendChild(renderEntry(index));
      }
      infoWindow.setContent(content);
      map.setZoomAndCenter(12, [entry.longitude, entry.latitude]);
      map.panBy(0, 90);
      infoWindow.open(map, [entry.longitude, entry.latitude]);
    };
    timelineButtons.forEach(button => button.addEventListener('click', () => {
      pausePlayback();
      select(Number(button.dataset.footprintIndex));
    }, { signal: pageSignal }));
    if (playButton && entries.length) {
      playButton.hidden = false;
      playButton.addEventListener('click', () => {
        if (playbackTimer !== null) {
          pausePlayback();
          return;
        }
        if (selected < 0) select(0, true);
        playButton.setAttribute('aria-pressed', 'true');
        playButton.setAttribute('aria-label', '暂停播放');
        playButton.title = '暂停播放';
        playbackTimer = setInterval(() => select((selected + 1) % entries.length, true), 5000);
      }, { signal: pageSignal });
    }
    const stepSelected = delta => {
      if (!entries.length) return;
      pausePlayback();
      const current = selected < 0 ? (delta > 0 ? -1 : 0) : selected;
      select((current + delta + entries.length) % entries.length, true);
    };
    if (previousButton && entries.length) {
      previousButton.hidden = false;
      previousButton.addEventListener('click', () => stepSelected(-1), { signal: pageSignal });
    }
    if (nextButton && entries.length) {
      nextButton.hidden = false;
      nextButton.addEventListener('click', () => stepSelected(1), { signal: pageSignal });
    }
    if (timelineToggle && timeline && timelineScroll) {
      timelineToggle.hidden = false;
      timelineToggle.addEventListener('click', () => {
        const collapsed = timeline.classList.toggle('is-collapsed');
        timelineScroll.hidden = collapsed;
        timelineToggle.setAttribute('aria-expanded', String(!collapsed));
        timelineToggle.setAttribute('aria-label', collapsed ? '展开时间线' : '收起时间线');
        timelineToggle.title = collapsed ? '展开时间线' : '收起时间线';
      }, { signal: pageSignal });
    }
    if (resetButton) resetButton.addEventListener('click', () => {
      pausePlayback();
      selected = -1;
      timelineButtons.forEach(button => {
        button.classList.remove('is-active');
        button.setAttribute('aria-pressed', 'false');
      });
      groups.forEach(group => {
        group.element.classList.remove('is-active');
        group.marker.setzIndex(10);
      });
      if (infoWindow) infoWindow.close();
      fitMap();
    }, { signal: pageSignal });
    const syncStyle = () => {
      if (!map || pageSignal.aborted) return;
      const dark = root.dataset.mode === 'dark' || (root.dataset.mode !== 'light' && media.matches);
      map.setMapStyle(dark ? 'amap://styles/dark' : 'amap://styles/normal');
    };
    const fail = () => {
      if (pageSignal.aborted || failed) return;
      failed = true;
      clearTimeout(mapTimer);
      container.classList.remove('is-map-ready');
      if (resetButton) resetButton.hidden = true;
      setStatus('地图暂时无法加载');
      if (infoWindow) infoWindow.close();
      if (map) map.destroy();
      map = null;
      groups = [];
    };
    pageSignal.addEventListener('abort', () => {
      pausePlayback();
      clearTimeout(mapTimer);
      cancelAnimationFrame(resizeFrame);
      if (observer) observer.disconnect();
      if (resizeObserver) resizeObserver.disconnect();
      if (infoWindow) infoWindow.close();
      if (map) map.destroy();
      map = null;
      groups = [];
    }, { once: true });
    if (!locatedEntries.length) {
      setStatus('暂无足迹');
      return;
    }
    if (!config.key || !String(config.key).trim()) {
      setStatus('地图尚未配置');
      return;
    }
    if (!mapElement) return;
    setStatus('地图加载中…');
    loadMapSdk(config).then(AMap => {
      if (pageSignal.aborted) return;
      try {
        map = new AMap.Map(mapElement, { viewMode: '2D', resizeEnable: true, zoom: 4, center: [104.195397, 35.86166], scrollWheel: true });
        infoWindow = new AMap.InfoWindow({ offset: new AMap.Pixel(0, -30), autoMove: false, closeWhenClickMap: !window.matchMedia('(hover: none) and (pointer: coarse)').matches });
        const coordinates = new Map();
        locatedEntries.forEach(({ entry, index }) => {
          const key = entry.longitude + ',' + entry.latitude;
          if (!coordinates.has(key)) coordinates.set(key, { entry, indices: [] });
          coordinates.get(key).indices.push(index);
        });
        groups = Array.from(coordinates.values()).map((group, index) => {
          const element = document.createElement('span');
          element.className = 'footprint-marker';
          element.style.setProperty('--marker-delay', `${Math.min(index, 12) * 65}ms`);
          const colors = [...new Set(group.indices.map(index => colorForType(entries[index].type)))];
          element.style.setProperty('--footprint-color', colors.length === 1 ? colors[0] : 'conic-gradient(' + colors.map((color, index) => color + ' ' + index * 100 / colors.length + '% ' + (index + 1) * 100 / colors.length + '%').join(', ') + ')');
          element.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></svg>';
          element.title = group.entry.province + (group.indices.length > 1 ? ' · ' + group.indices.length + ' 次足迹' : '');
          const marker = new AMap.Marker({ map, position: [group.entry.longitude, group.entry.latitude], anchor: 'bottom-center', content: element, zIndex: 10 });
          marker.on('click', () => {
            pausePlayback();
            select(group.indices[0], true);
          });
          return { indices: group.indices, marker, element };
        });
        syncStyle();
        observer = new MutationObserver(syncStyle);
        observer.observe(root, { attributes: true, attributeFilter: ['data-mode'] });
        media.addEventListener('change', syncStyle, { signal: pageSignal });
        mapTimer = setTimeout(fail, 15000);
        map.on('complete', () => {
          if (pageSignal.aborted || failed) return;
          clearTimeout(mapTimer);
          setStatus('');
          container.classList.add('is-map-ready');
          if (resetButton) resetButton.hidden = false;
        });
        if (typeof ResizeObserver === 'function') {
          resizeObserver = new ResizeObserver(resizeMap);
          resizeObserver.observe(mapElement);
        }
        fitMap();
        if (selected >= 0) select(selected);
      } catch (_) {
        fail();
      }
    }).catch(fail);
  };
})();
