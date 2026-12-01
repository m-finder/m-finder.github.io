(() => {
  let sdkPromise;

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
    let mapTimer;
    let observer;
    let groups = [];
    let failed = false;
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const root = document.documentElement;
    const setStatus = text => {
      if (!status) return;
      status.hidden = !text;
      (status.querySelector('span') || status).textContent = text;
    };
    const select = index => {
      const entry = entries[index];
      if (!entry || pageSignal.aborted) return;
      selected = index;
      const activeGroup = groups.find(group => group.indices.includes(index));
      groups.forEach(group => {
        const active = group === activeGroup;
        group.element.classList.toggle('is-active', active);
        group.marker.setzIndex(active ? 100 : 10);
      });
      if (!map || !activeGroup || failed) {
        if (infoWindow) infoWindow.close();
        return;
      }
      const content = document.createElement('div');
      content.className = 'footprint-info';
      const heading = document.createElement('strong');
      heading.textContent = entry.place;
      content.appendChild(heading);
      if (entry.type) {
        const type = document.createElement('span');
        type.className = 'footprint-info-type';
        type.textContent = entry.type;
        content.appendChild(type);
      }
      const meta = document.createElement('time');
      meta.className = 'footprint-info-meta';
      meta.dateTime = entry.date_start || entry.date;
      meta.textContent = [entry.date, entry.city].filter(Boolean).join(' · ');
      content.appendChild(meta);
      if (entry.description) {
        const description = document.createElement('p');
        description.textContent = entry.description;
        content.appendChild(description);
      }
      infoWindow.setContent(content);
      map.setZoomAndCenter(12, [entry.longitude, entry.latitude], true);
      infoWindow.open(map, [entry.longitude, entry.latitude]);
    };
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
      setStatus('地图暂时无法加载');
      if (infoWindow) infoWindow.close();
      if (map) map.destroy();
      map = null;
      groups = [];
    };
    pageSignal.addEventListener('abort', () => {
      clearTimeout(mapTimer);
      if (observer) observer.disconnect();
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
        map = new AMap.Map(mapElement, { viewMode: '2D', resizeEnable: true, zoom: 4, center: [104.195397, 35.86166], scrollWheel: false });
        infoWindow = new AMap.InfoWindow({ offset: new AMap.Pixel(0, -30), closeWhenClickMap: true });
        const coordinates = new Map();
        locatedEntries.forEach(({ entry, index }) => {
          const key = entry.longitude + ',' + entry.latitude;
          if (!coordinates.has(key)) coordinates.set(key, { entry, indices: [] });
          coordinates.get(key).indices.push(index);
        });
        groups = Array.from(coordinates.values()).map(group => {
          const element = document.createElement('span');
          element.className = 'footprint-marker';
          element.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></svg>';
          element.title = group.entry.place + (group.indices.length > 1 ? ' · ' + group.indices.length + ' 次足迹' : '');
          const marker = new AMap.Marker({ map, position: [group.entry.longitude, group.entry.latitude], anchor: 'bottom-center', content: element, zIndex: 10 });
          marker.on('click', () => {
            const current = group.indices.indexOf(selected);
            select(group.indices[(current + 1) % group.indices.length]);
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
        });
        map.setFitView(groups.map(group => group.marker), true, [48, 48, 48, 48], 12);
        if (selected >= 0) select(selected);
      } catch (_) {
        fail();
      }
    }).catch(fail);
  };
})();
