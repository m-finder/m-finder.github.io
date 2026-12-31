(() => {
  document.addEventListener('contextmenu', event => event.preventDefault(), { capture: true });
  const photoMetadataUrl = new URL('vendor/exifr-lite-7.1.3.js', document.currentScript.src).href;
  const codeHighlighterUrl = new URL('vendor/highlight-11.11.1.min.js', document.currentScript.src).href;
  const root = document.documentElement;
  const toggle = document.getElementById('theme-toggle');
  const media = window.matchMedia('(prefers-color-scheme: dark)');
  const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
  const swatches = Array.from(document.querySelectorAll('.particle-swatch'));
  const validColor = value => /^#[0-9a-f]{6}$/i.test(value || '');
  let particleColors;
  function syncPalette() {
    const style = getComputedStyle(root);
    particleColors = ['--theme-from', '--theme-to'].flatMap(property => {
      const color = style.getPropertyValue(property).trim();
      return [1, 3, 5].map(index => parseInt(color.slice(index, index + 2), 16));
    });
    swatches.forEach(item => item.setAttribute('aria-pressed', String(item.dataset.particleName === root.dataset.particle)));
    window.dispatchEvent(new Event('giorgio-particle-change'));
  }
  syncPalette();
  swatches.forEach(swatch => swatch.addEventListener('click', () => {
    const { particleName, particleFrom, particleTo } = swatch.dataset;
    if (!validColor(particleFrom) || !validColor(particleTo)) return;
    root.dataset.particle = particleName;
    root.style.setProperty('--theme-from', particleFrom);
    root.style.setProperty('--theme-to', particleTo);
    syncPalette();
    try { localStorage.setItem('giorgio-particle', particleName); } catch (_) {}
  }));
  const currentMode = () => root.dataset.mode === 'auto' ? (media.matches ? 'dark' : 'light') : root.dataset.mode;
  function syncTheme() {
    toggle.querySelector('.theme-icon').innerHTML = currentMode() === 'dark' ? '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"/>' : '<path d="M20.5 14.3A8.5 8.5 0 0 1 9.7 3.5 8.5 8.5 0 1 0 20.5 14.3Z"/>';
    toggle.title = currentMode() === 'dark' ? '切换为浅色背景' : '切换为深色背景';
    const giscus = document.querySelector('iframe.giscus-frame');
    if (giscus && giscus.contentWindow) giscus.contentWindow.postMessage({giscus:{setConfig:{theme:currentMode()}}}, 'https://giscus.app');
    window.dispatchEvent(new Event('giorgio-theme-change'));
  }
  let themeTransition;
  toggle.addEventListener('click', async () => {
    if (themeTransition) return;
    const mode = currentMode() === 'dark' ? 'light' : 'dark';
    const applyMode = () => {
      root.dataset.mode = mode;
      try { localStorage.setItem('giorgio-mode', mode); } catch (_) {}
      syncTheme();
    };
    if (!document.startViewTransition || motionPreference.matches) {
      applyMode();
      return;
    }
    const bounds = toggle.getBoundingClientRect();
    const x = mode === 'dark' ? innerWidth - bounds.left - bounds.width / 2 : bounds.left + bounds.width / 2;
    const y = mode === 'dark' ? innerHeight - bounds.top - bounds.height / 2 : bounds.top + bounds.height / 2;
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    root.classList.add('is-theme-revealing');
    try {
      themeTransition = document.startViewTransition(applyMode);
      await themeTransition.ready;
      await root.animate({ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] }, {
        duration: 560, easing: 'cubic-bezier(.2,.7,.25,1)', pseudoElement: '::view-transition-new(root)'
      }).finished;
    } catch (_) {
      applyMode();
    } finally {
      await themeTransition?.finished.catch(() => {});
      root.classList.remove('is-theme-revealing');
      themeTransition = null;
    }
  });
  media.addEventListener('change', syncTheme);
  syncTheme();
  const backToTop = document.getElementById('back-to-top');
  const header = document.querySelector('.site-header');
  if (header) {
    const syncHeader = () => header.classList.toggle('is-scrolled', window.scrollY > 8);
    window.addEventListener('scroll', syncHeader, { passive: true });
    syncHeader();
  }
  if (backToTop) {
    let leafFlight;
    const syncBackToTop = () => backToTop.classList.toggle('is-visible', window.scrollY > 400);
    window.addEventListener('scroll', syncBackToTop, { passive: true });
    backToTop.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: motionPreference.matches ? 'instant' : 'smooth' });
      if (motionPreference.matches || leafFlight) return;
      backToTop.classList.add('is-leaf-flying');
      leafFlight = backToTop.querySelector('.back-top-leaf').animate([
        { transform: 'translate(0,0) rotate(-15deg) scale(.65)', opacity: 0 },
        { transform: 'translate(-3px,-10px) rotate(12deg) scale(1)', opacity: 1, offset: .22 },
        { transform: 'translate(8px,-37px) rotate(-22deg) scale(.9)', opacity: .8, offset: .65 },
        { transform: 'translate(-8px,-72px) rotate(-55deg) scale(.6)', opacity: 0 }
      ], { duration: 850, easing: 'ease-out' });
      leafFlight.finished.catch(() => {}).finally(() => {
        backToTop.classList.remove('is-leaf-flying');
        leafFlight = null;
      });
    });
    motionPreference.addEventListener('change', () => { if (motionPreference.matches) leafFlight?.cancel(); });
    syncBackToTop();
  }

  const dots = document.querySelector('.background-dots');
  if (dots && dots.getContext && window.matchMedia('(pointer: fine)').matches) {
    const context = dots.getContext('2d', { alpha: true });
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const radius = 270;
    let width = 0, height = 0, ratio = 1, frame = 0;
    let pointerX = -radius, pointerY = -radius, pointerVisible = false;
    let scrollPosition = window.scrollY;
    function resizeDots() {
      ratio = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      dots.width = Math.round(width * ratio);
      dots.height = Math.round(height * ratio);
      dots.style.width = `${width}px`;
      dots.style.height = `${height}px`;
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      paintDots();
    }
    function paintDots() {
      frame = 0;
      context.clearRect(0, 0, width, height);
      if (!pointerVisible) return;
      const spacing = 11;
      const shift = motion.matches ? 0 : scrollPosition * 0.18;
      const dark = currentMode() === 'dark';
      const left = Math.max(0, Math.floor((pointerX - radius) / spacing) * spacing);
      const right = Math.min(width, pointerX + radius);
      const top = Math.max(0, Math.floor((pointerY - radius) / spacing) * spacing);
      const bottom = Math.min(height, pointerY + radius);
      for (let y = top; y <= bottom; y += spacing) {
        for (let x = left; x <= right; x += spacing) {
          const distance = Math.hypot(x - pointerX, y - pointerY);
          if (distance >= radius) continue;
          const fade = Math.pow(1 - distance / radius, 1.6);
          const wave = 0.78 + 0.22 * Math.sin(x * 0.03 + y * 0.018 + shift * 0.012);
          const blend = Math.max(0, Math.min(1, (x - pointerX + radius) / (radius * 2)));
          const color = [0, 1, 2].map(index => Math.round(particleColors[index] * (1 - blend) + particleColors[index + 3] * blend)).join(',');
          context.fillStyle = `rgba(${color},${(fade * wave * (dark ? 0.38 : 0.45)).toFixed(3)})`;
          context.beginPath();
          context.arc(x, y, 1.15, 0, Math.PI * 2);
          context.fill();
        }
      }
    }
    function scheduleDots() {
      if (!frame) frame = requestAnimationFrame(paintDots);
    }
    window.addEventListener('resize', resizeDots, { passive: true });
    window.addEventListener('pointermove', event => {
      pointerX = event.clientX;
      pointerY = event.clientY;
      pointerVisible = true;
      scheduleDots();
    }, { passive: true });
    document.addEventListener('pointerleave', () => {
      pointerVisible = false;
      scheduleDots();
    });
    window.addEventListener('scroll', () => {
      scrollPosition = window.scrollY;
      if (!motion.matches) scheduleDots();
    }, { passive: true });
    media.addEventListener('change', scheduleDots);
    window.addEventListener('giorgio-particle-change', scheduleDots);
    motion.addEventListener('change', scheduleDots);
    window.addEventListener('giorgio-theme-change', scheduleDots);
    resizeDots();
  }

  const menu = document.getElementById('site-nav');
  const mobileToggle = document.querySelector('.mobile-menu-toggle');
  const drawer = document.getElementById('nav-drawer');
  const mobileNav = window.matchMedia('(max-width: 850px)');
  const groupToggles = menu.querySelectorAll('.nav-group-toggle');
  const navIndicator = document.createElement('span');
  navIndicator.className = 'nav-indicator';
  navIndicator.setAttribute('aria-hidden', 'true');
  menu.prepend(navIndicator);
  function syncNavIndicator(target = menu.querySelector('.nav-link.is-active')) {
    if (!target || mobileNav.matches) {
      navIndicator.hidden = true;
      return;
    }
    const bounds = target.getBoundingClientRect();
    const parent = menu.getBoundingClientRect();
    navIndicator.hidden = false;
    navIndicator.style.width = `${bounds.width}px`;
    navIndicator.style.height = `${bounds.height}px`;
    navIndicator.style.transform = `translate(${bounds.left - parent.left}px,${bounds.top - parent.top}px)`;
    menu.classList.add('has-nav-indicator');
  }
  const highlightNav = event => {
    const target = event.target.closest('.nav-link') || event.target.closest('.nav-group')?.querySelector('.nav-link');
    if (target) syncNavIndicator(target);
  };
  menu.addEventListener('pointerover', highlightNav);
  menu.addEventListener('focusin', highlightNav);
  menu.addEventListener('pointerleave', () => syncNavIndicator());
  menu.addEventListener('focusout', () => { if (!menu.matches(':hover')) syncNavIndicator(); });
  new ResizeObserver(() => syncNavIndicator()).observe(menu);
  document.fonts.ready.then(() => syncNavIndicator());
  function syncNavLayout() {
    if (mobileNav.matches) {
      drawer.append(menu);
    } else if (drawer.contains(menu)) {
      drawer.close();
      groupToggles.forEach(button => button.removeAttribute('aria-expanded'));
      toggle.before(menu);
    }
    syncNavIndicator();
  }
  mobileNav.addEventListener('change', syncNavLayout);
  syncNavLayout();
  mobileToggle.addEventListener('click', () => {
    groupToggles.forEach(button => button.setAttribute('aria-expanded', String(button.classList.contains('is-active'))));
    drawer.showModal();
    menu.scrollTop = 0;
    mobileToggle.setAttribute('aria-expanded', 'true');
  });
  drawer.addEventListener('close', () => mobileToggle.setAttribute('aria-expanded', String(drawer.open)));
  drawer.addEventListener('click', event => {
    const button = event.target.closest('.nav-group-toggle');
    if (button) {
      button.setAttribute('aria-expanded', String(button.getAttribute('aria-expanded') !== 'true'));
    } else if (event.target === drawer || event.target.closest('.nav-drawer-close, a[href]')) {
      drawer.close();
    }
  });
  document.querySelectorAll('.nav-group').forEach(group => {
    group.addEventListener('pointerleave', () => group.classList.remove('is-navigated'));
    group.addEventListener('pointerenter', () => group.classList.remove('is-navigated'));
  });

  const glow = document.querySelector('.cursor-glow');
  if (glow && window.matchMedia('(pointer:fine)').matches) {
    let x = 0, y = 0, raf = 0;
    document.addEventListener('pointermove', event => {
      x = event.clientX; y = event.clientY;
      document.body.classList.add('has-pointer');
      if (!raf) raf = requestAnimationFrame(() => { glow.style.left = `${x}px`; glow.style.top = `${y}px`; raf = 0; });
    }, {passive:true});
    document.addEventListener('pointerleave', () => document.body.classList.remove('has-pointer'));
  }

  function initPhotoBrushes(signal) {
    const pool = [];
    const recent = [];
    document.querySelectorAll('.album-cover-main img, .gallery-content img, .about-page .prose img, .shuo-card .prose img, .article-main article .prose img').forEach(image => {
      if (!pool.length) pool.push(0, 1, 2, 3, 4, 5, 6, 7);
      const choices = pool.filter(brush => !recent.includes(brush));
      const brush = choices[Math.floor(Math.random() * choices.length)];
      pool.splice(pool.indexOf(brush), 1);
      recent.push(brush);
      if (recent.length > 3) recent.shift();

      const target = image.closest('.gallery-thumb, .album-cover-main') || image;
      target.classList.add('photo-brush');
      target.style.setProperty('--brush-x', `${(brush % 4) * 100 / 3}%`);
      target.style.setProperty('--brush-y', brush < 4 ? '0%' : '100%');
      const sizeBrush = () => {
        const width = image.naturalWidth || Number(image.getAttribute('width'));
        const height = image.naturalHeight || Number(image.getAttribute('height'));
        if (!width || !height) return;
        target.classList.toggle('brush-wide', width >= height * 1.5);
        if (image.closest('.article-main')) image.style.setProperty('--photo-ratio', width / height);
      };
      sizeBrush();
      if (!image.complete) image.addEventListener('load', sizeBrush, { once: true, signal });
    });
  }

  function initMasonry(container, items, signal) {
    let layoutFrame = 0;
    let layoutWidth = 0;
    const layout = () => {
      layoutFrame = 0;
      if (signal.aborted || !container.isConnected) return;
      layoutWidth = container.getBoundingClientRect().width;
      if (!layoutWidth) return;
      const style = getComputedStyle(container);
      const columns = style.gridTemplateColumns.split(' ').length;
      const gap = parseFloat(style.columnGap) || 0;
      const width = (layoutWidth - gap * (columns - 1)) / columns;
      const heights = Array(columns).fill(0);
      items.forEach(item => { item.style.width = `${width}px`; });
      const itemHeights = items.map(item => item.getBoundingClientRect().height);
      items.forEach((item, index) => {
        const column = heights.indexOf(Math.min(...heights));
        item.style.left = `${column * (width + gap)}px`;
        item.style.top = `${heights[column]}px`;
        heights[column] += itemHeights[index] + gap;
      });
      container.style.height = `${Math.max(0, Math.max(...heights) - gap)}px`;
    };
    container.classList.add('is-masonry');
    layout();
    const observer = new ResizeObserver(entries => {
      if (!layoutFrame && entries.some(entry => entry.target !== container || entry.contentRect.width !== layoutWidth)) {
        layoutFrame = requestAnimationFrame(layout);
      }
    });
    observer.observe(container);
    items.forEach(item => observer.observe(item));
    signal.addEventListener('abort', () => {
      observer.disconnect();
      cancelAnimationFrame(layoutFrame);
    }, { once: true });
  }

  async function prepareAlbumCovers(albums, signal) {
    const covers = Array.from(albums.querySelectorAll('.album-cover-main img')).slice(0, 2);
    if (!covers.length) return;
    root.dataset.albumLoading = 'true';
    covers.forEach(image => {
      image.loading = 'eager';
      image.fetchPriority = 'high';
    });
    await Promise.allSettled(covers.map(image => image.decode()));
    if (signal.aborted) return;
    const masks = new Set(covers.map(image => {
      const style = getComputedStyle(image.closest('.album-cover-main'));
      return (style.maskImage || style.webkitMaskImage || '').match(/^url\(["']?(.+?)["']?\)$/)?.[1];
    }).filter(Boolean));
    await Promise.allSettled(Array.from(masks, source => {
      const mask = new Image();
      mask.src = source;
      return mask.decode();
    }));
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    if (!signal.aborted) delete root.dataset.albumLoading;
  }

  const imageStates = new WeakMap();
  const imageSource = image => [image.getAttribute('src'), image.getAttribute('srcset'), ...Array.from(image.closest('picture')?.querySelectorAll('source') || [], source => source.getAttribute('srcset'))].join('\n');
  function trackImage(image) {
    if (image.closest('#lightbox, .leaflet-container')) return;
    const source = imageSource(image);
    if (!source.trim() || imageStates.get(image)?.source === source) return;
    const size = image.getAttribute('title')?.match(/^width=(\d+)$/);
    if (size && Number(size[1]) > 0) {
      image.style.width = `${size[1]}px`;
      image.removeAttribute('title');
    }
    imageStates.set(image, { source });
    image.classList.remove('image-reveal');
    if (!image.hasAttribute('decoding')) image.decoding = 'async';
    if (!image.hasAttribute('loading')) image.loading = image.closest('main') && !image.classList.contains('home-avatar') ? 'lazy' : 'eager';
    if (image.complete) {
      image.dataset.imageState = image.naturalWidth ? 'loaded' : 'error';
      image.removeAttribute('aria-busy');
    } else {
      image.dataset.imageState = 'loading';
      image.setAttribute('aria-busy', 'true');
    }
  }
  function finishImage(image, failed = false) {
    trackImage(image);
    const state = imageStates.get(image);
    if (!state || (!failed && !image.complete)) return;
    const finish = () => {
      if (imageStates.get(image) !== state || !image.isConnected) return;
      const broken = failed || !image.naturalWidth;
      if (!broken && image.dataset.imageState === 'loading' && !image.closest('.album-cover-main')) image.classList.add('image-reveal');
      image.dataset.imageState = broken ? 'error' : 'loaded';
      image.removeAttribute('aria-busy');
    };
    if (!failed && image.naturalWidth && typeof image.decode === 'function') image.decode().catch(() => {}).then(finish);
    else finish();
  }
  function trackImages(container) {
    if (container.nodeType !== 1) return;
    if (container.matches('img')) trackImage(container);
    container.querySelectorAll('img').forEach(trackImage);
  }
  document.addEventListener('load', event => {
    if (event.target instanceof HTMLImageElement) finishImage(event.target);
  }, true);
  document.addEventListener('error', event => {
    if (event.target instanceof HTMLImageElement) finishImage(event.target, true);
  }, true);
  const imageObserver = new MutationObserver(mutations => {
    mutations.forEach(mutation => {
      if (mutation.type === 'childList') mutation.addedNodes.forEach(trackImages);
      else if (mutation.target.matches('img')) trackImage(mutation.target);
      else if (mutation.target.matches('source')) {
        const image = mutation.target.closest('picture')?.querySelector('img');
        if (image) trackImage(image);
      }
    });
  });
  imageObserver.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['src', 'srcset'] });
  trackImages(document.body);

  const archiveCache = new Map();
  function initArchive(signal) {
    const main = document.querySelector('[data-archive-page]');
    if (!main) return;
    const timeline = main.querySelector('[data-archive-list]');
    const pagination = main.querySelector('[data-archive-pagination]');
    const status = main.querySelector('[data-archive-status]');
    const sentinel = main.querySelector('[data-archive-sentinel]');
    if (!timeline || !pagination || !status || !sentinel) return;
    const start = Number(pagination.dataset.current) || 1;
    const total = Number(pagination.dataset.total) || 1;
    const key = main.dataset.archivePage;
    const signature = [start, total, ...Array.from(timeline.querySelectorAll('[data-post-url]'), entry => entry.dataset.postUrl)].join('|');
    const cached = archiveCache.get(key);
    let current = start, loading = false, paused = false, observer;
    const visited = new Set([new URL(location.pathname + location.search, location.href).href]);
    const nextLink = () => pagination.querySelector('a[rel="next"]');
    const updateCount = () => {
      const count = pagination.querySelector('[data-archive-count]');
      if (count) count.textContent = `${start === current ? current : `${start}–${current}`} / ${total}`;
      pagination.dataset.current = String(current);
    };
    if (cached?.signature === signature) {
      timeline.innerHTML = cached.html;
      current = cached.current;
      cached.visited.forEach(url => visited.add(url));
      if (cached.next && nextLink()) nextLink().href = cached.next;
      else nextLink()?.remove();
      updateCount();
    }
    if (!nextLink()) {
      status.hidden = false;
      status.dataset.state = 'complete';
      status.textContent = '已全部加载';
    }
    const save = () => {
      archiveCache.delete(key);
      archiveCache.set(key, { signature, html: timeline.innerHTML, current, next: nextLink()?.href || '', visited: Array.from(visited) });
      if (archiveCache.size > 6) archiveCache.delete(archiveCache.keys().next().value);
    };
    const loadNext = async (manual = false) => {
      const link = nextLink();
      if (!link || loading || signal.aborted || (paused && !manual)) return;
      loading = true;
      paused = false;
      status.hidden = false;
      status.dataset.state = 'loading';
      status.textContent = '正在加载下一页…';
      timeline.setAttribute('aria-busy', 'true');
      link.setAttribute('aria-disabled', 'true');
      try {
        const url = new URL(link.href, location.href);
        url.hash = '';
        if (url.origin !== location.origin || visited.has(url.href)) throw new Error('Invalid archive page');
        const response = await fetch(url.href, { signal, headers: { 'X-Requested-With': 'Giorgio-Archive' } });
        if (!response.ok || !response.headers.get('content-type')?.includes('text/html')) throw new Error('Archive unavailable');
        const next = new DOMParser().parseFromString(await response.text(), 'text/html');
        if (signal.aborted || !timeline.isConnected) return;
        const nextTimeline = next.querySelector('[data-archive-list]');
        const nextPagination = next.querySelector('[data-archive-pagination]');
        const nextCurrent = Number(nextPagination?.dataset.current);
        if (!nextTimeline || nextCurrent !== current + 1) throw new Error('Invalid archive content');
        const following = nextPagination.querySelector('a[rel="next"]');
        const followingURL = following ? new URL(following.getAttribute('href'), url.href) : null;
        if (followingURL && (followingURL.origin !== location.origin || followingURL.href === url.href || visited.has(followingURL.href))) throw new Error('Invalid archive pagination');
        const seen = new Set(Array.from(timeline.querySelectorAll('[data-post-url]'), entry => entry.dataset.postUrl));
        let added = 0;
        const groups = Array.from(nextTimeline.children).filter(group => group.matches('.timeline-year[data-year]')).map(group => {
          const copy = document.importNode(group, true);
          copy.querySelectorAll('.timeline-entry[data-post-url]').forEach(entry => {
            if (seen.has(entry.dataset.postUrl)) entry.remove();
            else { seen.add(entry.dataset.postUrl); added++; }
          });
          return copy;
        }).filter(group => group.querySelector('.timeline-entry'));
        if (!added) throw new Error('No new archive entries');
        const years = new Map(Array.from(timeline.children, group => [group.dataset.year, group]));
        groups.forEach(group => {
          const existing = years.get(group.dataset.year);
          if (existing) existing.querySelector('.timeline-entries').append(...group.querySelector('.timeline-entries').children);
          else { timeline.appendChild(group); years.set(group.dataset.year, group); }
        });
        current = nextCurrent;
        visited.add(url.href);
        if (followingURL) link.href = followingURL.href;
        else link.remove();
        updateCount();
        status.dataset.state = followingURL ? 'ready' : 'complete';
        status.textContent = followingURL ? `已追加 ${added} 篇文章` : '已全部加载';
        save();
      } catch (error) {
        if (error.name === 'AbortError' || signal.aborted) return;
        paused = true;
        status.dataset.state = 'error';
        status.textContent = '加载失败，点击“下一页”重试';
      } finally {
        loading = false;
        if (!signal.aborted) {
          timeline.removeAttribute('aria-busy');
          link.removeAttribute('aria-disabled');
          if (!nextLink()) observer?.disconnect();
          else if (!paused && observer) { observer.unobserve(sentinel); observer.observe(sentinel); }
        }
      }
    };
    pagination.addEventListener('click', event => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      if (!event.target.closest('a[rel="next"]')) return;
      event.preventDefault();
      loadNext(true);
    }, { signal });
    if ('IntersectionObserver' in window && nextLink()) {
      observer = new IntersectionObserver(entries => {
        if (entries.some(entry => entry.isIntersecting)) loadNext();
      }, { rootMargin: '0px 0px 180px 0px' });
      observer.observe(sentinel);
      signal.addEventListener('abort', () => observer.disconnect(), { once: true });
    }
  }

  function initLinkInfo(signal) {
    const button = document.querySelector('[data-copy-site-info]');
    if (!button) return;
    const feedback = button.closest('.link-info').querySelector('[data-copy-site-status]');
    let feedbackTimer;
    signal.addEventListener('abort', () => clearTimeout(feedbackTimer), { once: true });
    button.addEventListener('click', async () => {
      const text = button.dataset.copySiteInfo;
      let copied = false;
      try {
        if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(text);
          copied = true;
        }
      } catch (_) {}
      if (!copied && !signal.aborted) {
        const focused = document.activeElement;
        const input = document.createElement('textarea');
        input.value = text;
        input.readOnly = true;
        input.style.cssText = 'position:fixed;left:-9999px;top:0';
        document.body.appendChild(input);
        input.select();
        try { copied = document.execCommand('copy'); } catch (_) {}
        input.remove();
        if (focused?.isConnected) focused.focus({ preventScroll: true });
      }
      if (signal.aborted || !button.isConnected) return;
      feedback.textContent = copied ? '已复制' : '复制失败，请手动选择内容';
      button.classList.toggle('is-copied', copied);
      clearTimeout(feedbackTimer);
      feedbackTimer = setTimeout(() => {
        feedback.textContent = '';
        button.classList.remove('is-copied');
      }, 2500);
    }, { signal });
  }

  let pageController;
  let commentsObserver;
  let codeHighlighterScript;
  function syncReadingProgress() {
    const article = document.querySelector('.article-main');
    document.body.classList.toggle('is-reading-article', !!article);
    if (!article) {
      root.style.setProperty('--reading-progress', '0');
      return;
    }
    const bounds = article.getBoundingClientRect();
    const start = bounds.top + window.scrollY;
    const end = Math.max(start, bounds.bottom + window.scrollY - window.innerHeight);
    const amount = end === start ? Number(window.scrollY >= start) : Math.max(0, Math.min(1, (window.scrollY - start) / (end - start)));
    root.style.setProperty('--reading-progress', String(amount));
  }
  window.addEventListener('scroll', syncReadingProgress, { passive: true });
  window.addEventListener('resize', syncReadingProgress, { passive: true });
  function initCodeBlocks() {
    if (!window.hljs && !codeHighlighterScript && document.querySelector('.prose pre')) {
      codeHighlighterScript = document.createElement('script');
      codeHighlighterScript.src = codeHighlighterUrl;
      codeHighlighterScript.addEventListener('load', initCodeBlocks, { once: true });
      document.head.append(codeHighlighterScript);
    }
    window.hljs?.configure({ classPrefix: '' });
    const aliases = new Map([['vue', 'xml'], ['env', 'ini'], ['shell', 'bash']]);
    document.querySelectorAll('.prose pre').forEach(pre => {
      if (pre.closest('td.gutter')) return;
      const code = pre.querySelector('code') || pre;
      let figure = pre.closest('figure.highlight');
      const languageClass = [code, pre].flatMap(element => Array.from(element.classList)).find(name => /^(?:language|lang)-/.test(name));
      const language = code.dataset.language || pre.dataset.language || figure?.dataset.language || languageClass?.replace(/^(?:language|lang)-/, '') ||
        (figure && Array.from(figure.classList).find(name => !['highlight', 'scroll-reveal', 'is-visible'].includes(name)));
      const syntaxLanguage = aliases.get(language?.toLowerCase()) || language;
      if (syntaxLanguage && window.hljs?.getLanguage(syntaxLanguage) && !code.querySelector('span')) {
        code.innerHTML = window.hljs.highlight(code.textContent, { language: syntaxLanguage, ignoreIllegals: true }).value;
      }
      if (!figure) {
        figure = document.createElement('figure');
        figure.className = 'highlight';
        const table = document.createElement('table');
        const row = table.insertRow();
        const cell = row.insertCell();
        cell.className = 'code';
        pre.replaceWith(figure);
        cell.append(pre);
        figure.append(table);
      }
      if (!figure.querySelector('td.gutter')) {
        const gutter = document.createElement('td');
        gutter.className = 'gutter';
        gutter.setAttribute('aria-hidden', 'true');
        const numbers = document.createElement('pre');
        const lineCount = code.querySelectorAll(':scope > .line').length || code.textContent.replace(/\r\n?/g, '\n').replace(/\n$/, '').split('\n').length;
        numbers.innerHTML = Array.from({ length: lineCount }, (_, index) => `<span class="line">${index + 1}</span><br>`).join('');
        gutter.append(numbers);
        figure.querySelector('tr').prepend(gutter);
      }
      if (language && !figure.querySelector('.code-language')) {
        const label = document.createElement('span');
        label.className = 'code-language';
        label.textContent = language;
        figure.append(label);
      }
    });
  }
  function initArticleExtras(signal) {
    const article = document.querySelector('.article-main article');
    const prose = article?.querySelector('.prose');
    const toc = article?.querySelector('.article-toc');
    if (!prose) return;
    const headings = Array.from(prose.querySelectorAll('h2, h3, h4'));
    if (toc && headings.length) {
      const usedIds = new Set();
      const slugify = value => {
        const base = value.toLowerCase().trim().replace(/[^\w\u4e00-\u9fff -]/g, '').replace(/[\s-]+/g, '-').replace(/^-+|-+$/g, '') || 'section';
        let id = base;
        let index = 2;
        while (usedIds.has(id) || (document.getElementById(id) && document.getElementById(id).closest('.prose') !== prose)) id = `${base}-${index++}`;
        usedIds.add(id);
        return id;
      };
      const list = document.createElement('ol');
      headings.forEach(heading => {
        const id = heading.id || slugify(heading.textContent || 'section');
        usedIds.add(id);
        heading.id = id;
        const item = document.createElement('li');
        item.className = `article-toc-level-${heading.tagName.slice(1)}`;
        const link = document.createElement('a');
        link.href = `#${id}`;
        link.textContent = heading.textContent.trim();
        item.append(link);
        list.append(item);
      });
      toc.append(list);
      toc.hidden = false;
      if ('IntersectionObserver' in window) {
        const links = new Map(headings.map((heading, index) => [heading.id, list.children[index].querySelector('a')]));
        const observer = new IntersectionObserver(entries => {
          entries.forEach(entry => links.get(entry.target.id)?.classList.toggle('is-active', entry.isIntersecting));
        }, { rootMargin: '-18% 0px -68% 0px', threshold: 0 });
        headings.forEach(heading => observer.observe(heading));
        signal.addEventListener('abort', () => observer.disconnect(), { once: true });
      }
    }
    prose.querySelectorAll('pre').forEach(pre => {
      const container = pre.closest('figure.highlight') || pre;
      if (container.querySelector('.code-copy')) return;
      const code = container.querySelector('td.code pre, pre code') || pre;
      const codeText = code.textContent;
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'code-copy';
      button.setAttribute('aria-label', '复制代码');
      button.textContent = '复制';
      container.append(button);
      let feedbackTimer;
      const copy = async () => {
        let copied = false;
        try {
          if (navigator.clipboard?.writeText) {
            await navigator.clipboard.writeText(codeText);
            copied = true;
          }
        } catch (_) {}
        if (!copied && !signal.aborted) {
          const input = document.createElement('textarea');
          input.value = codeText;
          input.readOnly = true;
          input.style.cssText = 'position:fixed;left:-9999px;top:0';
          document.body.append(input);
          input.select();
          try { copied = document.execCommand('copy'); } catch (_) {}
          input.remove();
        }
        if (signal.aborted || !button.isConnected) return;
        button.textContent = copied ? '已复制' : '复制失败';
        button.classList.toggle('is-copied', copied);
        clearTimeout(feedbackTimer);
        feedbackTimer = setTimeout(() => {
          button.textContent = '复制';
          button.classList.remove('is-copied');
        }, 2200);
      };
      button.addEventListener('click', copy, { signal });
      signal.addEventListener('abort', () => clearTimeout(feedbackTimer), { once: true });
    });
  }
  function initPage() {
    if (pageController) pageController.abort();
    delete root.dataset.albumLoading;
    if (commentsObserver) commentsObserver.disconnect();
    pageController = new AbortController();
    const pageSignal = pageController.signal;
    syncReadingProgress();
    initCodeBlocks();
    initArticleExtras(pageSignal);
    document.querySelectorAll('.brand>span, .page-heading h1, .article-header h1, .home-profile h1').forEach(heading => {
      if (heading.querySelector('.title-brush')) return;
      heading.insertAdjacentHTML('beforeend', '<svg class="title-brush" viewBox="0 0 120 14" aria-hidden="true"><path d="M4 9Q48 2 115 6" pathLength="1"/><path d="M9 12Q55 7 104 9" pathLength="1"/></svg>');
    });
    const profileTitle = document.querySelector('.home-title-replay');
    if (profileTitle) profileTitle.addEventListener('click', () => {
      if (motionPreference.matches) return;
      const brush = profileTitle.parentElement.querySelector('.title-brush');
      if (brush) brush.replaceWith(brush.cloneNode(true));
    }, { signal: pageSignal });
    if (!motionPreference.matches && 'IntersectionObserver' in window) {
      const revealItems = Array.from(document.querySelectorAll('.home-profile, .home-search, .home-category, .home-posts, .post-row, .article-header, .prose > *, .taxonomy-card, .taxonomy-tag, .timeline-entry, .project-card'));
      if (revealItems.length) {
        const isHome = !!document.querySelector('.home-main');
        const revealObserver = new IntersectionObserver(entries => {
          entries.forEach(entry => {
            if (!entry.isIntersecting) {
              if (isHome) entry.target.classList.add('scroll-reveal');
              return;
            }
            entry.target.classList.add('is-visible');
            revealObserver.unobserve(entry.target);
          });
        }, isHome ? {} : { threshold: 0.08, rootMargin: '0px 0px -24px 0px' });
        revealItems.forEach((item, index) => {
          if (!isHome) item.classList.add('scroll-reveal');
          item.style.setProperty('--reveal-delay', `${Math.min(index % 6, 5) * 45}ms`);
          revealObserver.observe(item);
        });
        pageSignal.addEventListener('abort', () => revealObserver.disconnect(), { once: true });
      }
    }
    if (window.matchMedia('(hover: hover) and (pointer: fine)').matches && !motionPreference.matches) {
      document.querySelectorAll('.timeline-card, .project-card, .taxonomy-card').forEach(card => {
        card.classList.add('tilt-card');
        card.addEventListener('pointermove', event => {
          const bounds = card.getBoundingClientRect();
          const x = (event.clientX - bounds.left) / bounds.width - 0.5;
          const y = (event.clientY - bounds.top) / bounds.height - 0.5;
          card.style.setProperty('--tilt-x', `${-y * 7}deg`);
          card.style.setProperty('--tilt-y', `${x * 7}deg`);
        }, { signal: pageSignal, passive: true });
        card.addEventListener('pointerleave', () => {
          card.style.removeProperty('--tilt-x');
          card.style.removeProperty('--tilt-y');
        }, { signal: pageSignal });
      });
    }
    if (window.giorgioFootprints) window.giorgioFootprints(pageSignal);
    initArchive(pageSignal);
    initLinkInfo(pageSignal);
  const comments = document.querySelector('.comments');
  if (comments) {
    const attachGiscus = () => {
      const frame = comments.querySelector('iframe.giscus-frame');
      if (!frame) return false;
      frame.addEventListener('load', syncTheme, { signal: pageSignal });
      syncTheme();
      return true;
    };
    if (!attachGiscus()) {
      commentsObserver = new MutationObserver(() => {
        if (attachGiscus()) commentsObserver.disconnect();
      });
      commentsObserver.observe(comments, { childList: true, subtree: true });
    }
  }

  const backLink = document.querySelector('.article-header .back-link');
  if (backLink) backLink.addEventListener('click', event => {
    if (window.history.length > 1) {
      event.preventDefault();
      window.history.back();
    }
  }, { signal: pageSignal });

  const searchInput = document.getElementById('site-search-input');
  const searchResults = document.getElementById('site-search-results');
  if (searchInput && searchResults) {
    let indexPromise;
    let queryToken = 0;
    const loadIndex = () => indexPromise || (indexPromise = fetch(searchInput.dataset.searchIndex)
      .then(response => {
        if (!response.ok) throw new Error('search index unavailable');
        return response.json();
      }).catch(() => { indexPromise = null; return null; }));
    function closeSearch() {
      searchResults.hidden = true;
      searchInput.setAttribute('aria-expanded', 'false');
    }
    function showMessage(message) {
      searchResults.replaceChildren();
      const item = document.createElement('p');
      item.className = 'search-message';
      item.textContent = message;
      searchResults.append(item);
      searchResults.hidden = false;
      searchInput.setAttribute('aria-expanded', 'true');
    }
    async function search() {
      const term = searchInput.value.trim().toLocaleLowerCase();
      const token = ++queryToken;
      if (!term) { closeSearch(); return; }
      const index = await loadIndex();
      if (token !== queryToken) return;
      if (!index) { showMessage('搜索暂时不可用。'); return; }
      const words = term.split(/\s+/).filter(Boolean);
      const matches = index.filter(item => {
        const haystack = [item.title, item.text, ...(item.categories || []), ...(item.tags || [])].join(' ').toLocaleLowerCase();
        return words.every(word => haystack.includes(word));
      }).slice(0, 8);
      if (!matches.length) { showMessage('没有找到相关文章。'); return; }
      searchResults.replaceChildren();
      matches.forEach(item => {
        const link = document.createElement('a');
        link.className = 'search-result';
        link.href = item.url;
        const title = document.createElement('strong');
        title.textContent = item.title;
        const date = document.createElement('time');
        date.textContent = item.date;
        link.append(title, date);
        searchResults.append(link);
      });
      searchResults.hidden = false;
      searchInput.setAttribute('aria-expanded', 'true');
    }
    searchInput.addEventListener('input', search, { signal: pageSignal });
    searchInput.closest('form').addEventListener('submit', event => {
      event.preventDefault();
      const first = searchResults.querySelector('a');
      if (first) first.click();
    }, { signal: pageSignal });
    document.addEventListener('keydown', event => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        searchInput.focus();
      } else if (event.key === 'Escape') {
        closeSearch();
        searchInput.blur();
      }
    }, { signal: pageSignal });
    document.addEventListener('click', event => {
      if (!event.target.closest('.home-search')) closeSearch();
    }, { signal: pageSignal });
  }

  const albums = document.querySelector('.album-grid');

  const gallery = document.querySelector('.gallery-content, .article-main article .prose, .footprints-page');
  const lightbox = document.getElementById('lightbox');
  if (gallery && lightbox) {
    const isGallery = gallery.classList.contains('gallery-content');
    const isFootprints = gallery.classList.contains('footprints-page');
    const isZoomable = isGallery || isFootprints;
    lightbox.classList.toggle('is-zoomable', isZoomable);
    lightbox.classList.toggle('is-gallery', isGallery);
    let images = Array.from(gallery.querySelectorAll('img'));
    images.forEach((image, index) => {
      if (!isGallery) return;
      const media = image.closest('picture') || image;
      let link = media.closest('a');
      if (!link) {
        link = document.createElement('a');
        link.href = image.currentSrc || image.src;
        media.replaceWith(link);
        link.appendChild(media);
      }
      if (media.closest('.gallery-thumb')) return;
      const thumb = document.createElement('span');
      thumb.className = 'gallery-thumb';
      media.replaceWith(thumb);
      thumb.appendChild(media);
      const loading = document.createElement('span');
      loading.className = 'gallery-loading';
      loading.setAttribute('aria-hidden', 'true');
      loading.textContent = '原图加载中…';
      thumb.appendChild(loading);
      const caption = image.title || image.alt || link.title;
      if (caption) {
        const label = document.createElement('span');
        label.className = 'gallery-caption';
        label.setAttribute('aria-hidden', 'true');
        const text = document.createElement('span');
        text.className = 'gallery-caption-text';
        text.textContent = caption;
        label.appendChild(text);
        thumb.appendChild(label);
      }
      if (!link.hasAttribute('aria-label')) link.setAttribute('aria-label', caption || `查看图片 ${index + 1}`);
    });
    if (isGallery) {
      initMasonry(gallery, images.map(image => image.closest('a')), pageSignal);
      const priorityObserver = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
        entries.forEach(({ target, isIntersecting }) => {
          if (!isIntersecting) return;
          target.loading = 'eager';
          if (target.fetchPriority !== 'high') target.fetchPriority = 'auto';
          priorityObserver.unobserve(target);
        });
      }, { rootMargin: '200px 0px' }) : null;
      const visible = images.map(image => {
        const bounds = image.getBoundingClientRect();
        return bounds.top < window.innerHeight && bounds.bottom > 0;
      });
      images.forEach((image, index) => {
        image.decoding = 'async';
        image.loading = visible[index] ? 'eager' : 'lazy';
        image.fetchPriority = visible[index] ? (index === 0 ? 'high' : 'auto') : (priorityObserver ? 'low' : 'auto');
        if (!visible[index] && priorityObserver) priorityObserver.observe(image);
      });
      if (priorityObserver) pageSignal.addEventListener('abort', () => priorityObserver.disconnect(), { once: true });
    }
    let current = 0;
    let previewVersion = 0;
    let scale = 1, offsetX = 0, offsetY = 0;
    let baseWidth = 0, baseHeight = 0;
    let drag = null;
    const metadataCache = new Map();
    const preview = lightbox.querySelector('img');
    const previewFrame = preview.parentElement;
    const status = lightbox.querySelector('.lightbox-status');
    const info = lightbox.querySelector('.lightbox-info');
    const infoToggle = lightbox.querySelector('.lightbox-info-toggle');
    const counter = lightbox.querySelector('.lightbox-counter');
    const ambient = lightbox.querySelector('.lightbox-ambient');
    const thumbnails = lightbox.querySelector('.lightbox-thumbnails');
    let openingOrigin = null;
    let photoAnimation = null;
    let closing = false;
    let infoOpen = isGallery;
    lightbox.querySelector('.lightbox-label').textContent = document.querySelector('.page-heading h1, .article-header h1')?.textContent || '图片预览';
    infoToggle.hidden = !isGallery;
    infoToggle.setAttribute('aria-expanded', String(infoOpen));
    const stopDragging = () => {
      if (!drag) return;
      const pointerId = drag.pointerId;
      drag = null;
      lightbox.classList.remove('is-dragging');
      if (preview.hasPointerCapture(pointerId)) preview.releasePointerCapture(pointerId);
    };
    const resetPreviewSize = () => {
      baseWidth = baseHeight = 0;
      previewFrame.style.width = previewFrame.style.height = '';
      previewFrame.style.removeProperty('transform');
      ['width', 'height', 'max-width', 'max-height', 'transform'].forEach(property => preview.style.removeProperty(property));
    };
    const cancelPhotoAnimation = () => {
      const animation = photoAnimation;
      photoAnimation = null;
      animation?.cancel();
      lightbox.classList.remove('is-photo-transition', 'is-photo-closing');
      closing = false;
    };
    const animatePhoto = (from, to, close = false) => {
      lightbox.classList.add('is-photo-transition');
      if (close) lightbox.classList.add('is-photo-closing');
      const bounds = preview.getBoundingClientRect();
      if (!bounds.width || !bounds.height) {
        cancelPhotoAnimation();
        if (close) lightbox.close();
        return;
      }
      const transform = rect => `translate(${rect.left - bounds.left}px,${rect.top - bounds.top}px) scale(${rect.width / bounds.width},${rect.height / bounds.height})`;
      const animation = preview.animate([
        { transform: transform(from), borderRadius: close ? '0px' : '10px' },
        { transform: transform(to), borderRadius: close ? '10px' : '0px' }
      ], { duration: close ? 320 : 430, easing: 'cubic-bezier(.22,.75,.25,1)', fill: 'both' });
      photoAnimation = animation;
      animation.finished.then(() => {
        if (close && photoAnimation === animation) lightbox.close();
      }).catch(() => {}).finally(() => {
        if (photoAnimation === animation) cancelPhotoAnimation();
      });
    };
    const closePreview = () => {
      if (!lightbox.open || closing) return;
      const from = preview.getBoundingClientRect();
      const target = images[current].getBoundingClientRect();
      openingOrigin = null;
      cancelPhotoAnimation();
      stopDragging();
      if (motionPreference.matches || !preview.complete || !preview.naturalWidth || lightbox.matches('.is-loading,.is-error') || target.bottom <= 0 || target.top >= innerHeight || !target.width || !target.height) {
        lightbox.close();
        return;
      }
      closing = true;
      scale = 1;
      offsetX = offsetY = 0;
      lightbox.classList.remove('is-zoomed');
      resetPreviewSize();
      animatePhoto(from, target, true);
    };
    lightbox.addEventListener('cancel', event => {
      event.preventDefault();
      closePreview();
    }, { signal: pageSignal });
    lightbox.addEventListener('close', () => {
      openingOrigin = null;
      cancelPhotoAnimation();
    }, { signal: pageSignal });
    pageSignal.addEventListener('abort', cancelPhotoAnimation, { once: true });
    motionPreference.addEventListener('change', () => {
      if (!motionPreference.matches) return;
      if (closing) lightbox.close();
      cancelPhotoAnimation();
    }, { signal: pageSignal });
    const updateTransform = () => {
      if (!baseWidth) {
        const bounds = preview.getBoundingClientRect();
        baseWidth = bounds.width;
        baseHeight = bounds.height;
        previewFrame.style.width = `${baseWidth}px`;
        previewFrame.style.height = `${baseHeight}px`;
      }
      const width = baseWidth * scale, height = baseHeight * scale;
      const maxX = Math.max(0, (width - baseWidth) / 2);
      const maxY = Math.max(0, (height - baseHeight) / 2);
      offsetX = Math.max(-maxX, Math.min(maxX, offsetX));
      offsetY = Math.max(-maxY, Math.min(maxY, offsetY));
      preview.style.maxWidth = preview.style.maxHeight = 'none';
      preview.style.width = `${baseWidth}px`;
      preview.style.height = `${baseHeight}px`;
      previewFrame.style.transform = `translate(${offsetX}px, ${offsetY}px) scale(${scale})`;
      lightbox.classList.toggle('is-zoomed', scale > 1);
      if (scale <= 1) stopDragging();
    };
    const updateInfo = async (loaded = true) => {
      if (!isGallery) return;
      const version = previewVersion;
      const image = images[current];
      const url = new URL(preview.src);
      let filename = url.pathname.split('/').pop();
      try { filename = decodeURIComponent(filename); } catch (_) {}
      const title = image.title || image.alt || image.closest('a')?.title || filename.replace(/\.[^.]+$/, '');
      const details = [];
      const renderInfo = () => {
        const caption = document.createElement('div');
        caption.className = 'lightbox-caption';
        const label = document.createElement('span');
        label.className = 'lightbox-kicker';
        label.textContent = `照片 / ${String(current + 1).padStart(2, '0')}`;
        const heading = document.createElement('h2');
        heading.textContent = title;
        heading.title = filename;
        const summary = document.createElement('div');
        summary.className = 'lightbox-summary';
        const format = filename.match(/\.([a-z0-9]+)$/i)?.[1];
        if (format) {
          const badge = document.createElement('span');
          badge.className = 'lightbox-filetype';
          badge.textContent = format.toUpperCase();
          summary.appendChild(badge);
        }
        if (loaded) {
          const dimensions = document.createElement('span');
          dimensions.textContent = `${preview.naturalWidth} × ${preview.naturalHeight}`;
          summary.appendChild(dimensions);
        }
        caption.append(label, heading, summary);
        info.replaceChildren(caption);
        if (details.length) {
          const list = document.createElement('dl');
          list.className = 'lightbox-details';
          details.forEach(([name, value]) => {
            const item = document.createElement('div');
            const term = document.createElement('dt');
            const description = document.createElement('dd');
            term.textContent = name;
            description.textContent = value;
            item.append(term, description);
            list.appendChild(item);
          });
          info.appendChild(list);
        }
        info.hidden = !infoOpen;
      };
      renderInfo();
      if (!loaded || !/\.(jpe?g|heic|heif)$/i.test(url.pathname)) return;
      if (!metadataCache.has(url.href)) {
        metadataCache.set(url.href, import(photoMetadataUrl)
          .then(exifr => exifr.parse(url.href, { gps: false, xmp: false, reviveValues: false }))
          .catch(() => null));
      }
      const metadata = await metadataCache.get(url.href);
      if (!metadata || version !== previewVersion || pageSignal.aborted) return;
      const date = metadata.DateTimeOriginal || metadata.CreateDate;
      if (date) details.push(['拍摄时间', String(date).replace(/^(\d{4}):(\d{2}):(\d{2})/, '$1-$2-$3')]);
      if (metadata.Model || metadata.Make) details.push(['设备', metadata.Model || metadata.Make]);
      if (metadata.FocalLength) details.push(['焦距', `${Number(metadata.FocalLength.toFixed(1))} mm`]);
      if (metadata.FNumber) details.push(['光圈', `f/${Number(metadata.FNumber.toFixed(1))}`]);
      if (metadata.ExposureTime > 0) details.push(['快门', metadata.ExposureTime < 1 ? `1/${Math.round(1 / metadata.ExposureTime)} s` : `${metadata.ExposureTime} s`]);
      if (metadata.ISO) details.push(['感光度', `ISO ${metadata.ISO}`]);
      renderInfo();
      resetPreviewSize();
      if (scale !== 1) updateTransform();
    };
    preview.addEventListener('load', () => {
      lightbox.classList.remove('is-loading', 'is-error');
      status.textContent = '';
      updateInfo();
      if (openingOrigin && lightbox.open && !motionPreference.matches) {
        animatePhoto(openingOrigin, preview.getBoundingClientRect());
      }
      openingOrigin = null;
    }, { signal: pageSignal });
    preview.addEventListener('error', () => {
      lightbox.classList.remove('is-loading');
      lightbox.classList.add('is-error');
      status.textContent = '图片加载失败';
      openingOrigin = null;
    }, { signal: pageSignal });
    const scrollToActiveThumbnail = (behavior = motionPreference.matches ? 'auto' : 'smooth') => {
      if (!lightbox.open || thumbnails.hidden) return;
      const active = thumbnails.querySelector('.lightbox-thumbnail.is-active');
      if (!active) return;
      const bounds = active.getBoundingClientRect();
      const listBounds = thumbnails.getBoundingClientRect();
      const left = thumbnails.scrollLeft + bounds.left - listBounds.left - (thumbnails.clientWidth - bounds.width) / 2;
      thumbnails.scrollTo({ left, behavior });
    };
    const display = index => {
      if (closing) return;
      openingOrigin = null;
      cancelPhotoAnimation();
      current = (index + images.length) % images.length;
      if (isGallery || isFootprints) {
        Array.from(thumbnails.children).forEach((button, buttonIndex) => {
          const active = buttonIndex === current;
          button.classList.toggle('is-active', active);
          button.setAttribute('aria-current', active ? 'true' : 'false');
        });
        scrollToActiveThumbnail();
      }
      previewVersion++;
      stopDragging();
      lightbox.classList.remove('is-zoomed');
      scale = 1;
      offsetX = offsetY = 0;
      resetPreviewSize();
      info.hidden = true;
      info.replaceChildren();
      lightbox.classList.remove('is-error');
      lightbox.classList.add('is-loading');
      status.textContent = '图片加载中…';
      preview.src = isFootprints ? images[current].dataset.original : isGallery ? (images[current].closest('a')?.href || images[current].currentSrc || images[current].src) : (images[current].currentSrc || images[current].src);
      preview.alt = images[current].alt || `相册图片 ${current + 1}`;
      if (isFootprints) {
        const pathname = images[current].dataset.original?.split(/[?#]/)[0] || '';
        const filename = pathname.split('/').pop();
        if (filename) {
          try { lightbox.querySelector('.lightbox-label').textContent = decodeURIComponent(filename); } catch (_) { lightbox.querySelector('.lightbox-label').textContent = filename; }
        }
      }
      counter.textContent = `${String(current + 1).padStart(2, '0')} / ${String(images.length).padStart(2, '0')}`;
      ambient.style.backgroundImage = isGallery ? `url(${JSON.stringify(images[current].currentSrc || images[current].src)})` : '';
      lightbox.style.setProperty('--photo-progress', `${(current + 1) / images.length * 100}%`);
      updateInfo(false);
      if (isFootprints) {
        if (preview.complete && preview.naturalWidth) {
          lightbox.classList.remove('is-loading');
          status.textContent = '';
        }
        if (images.length > 1) [1, -1].forEach(offset => {
          const image = images[(current + offset + images.length) % images.length];
          if (image.getAttribute('src')) return;
          image.loading = 'eager';
          image.fetchPriority = 'low';
          image.src = image.dataset.original;
        });
      }
    };
    const openPreview = (image, collection, label) => {
      if (!image || !collection.length) return;
      const index = collection.indexOf(image);
      if (index < 0) return;
      images = collection;
      current = index;
      const hasThumbnails = isGallery || isFootprints;
      thumbnails.hidden = !hasThumbnails || images.length < 2;
      if (hasThumbnails) {
        thumbnails.replaceChildren(...images.map((item, itemIndex) => {
          const button = document.createElement('button');
          button.type = 'button';
          button.className = 'lightbox-thumbnail';
          const title = item.title || item.alt || item.closest('a')?.title;
          button.setAttribute('aria-label', `查看图片 ${itemIndex + 1}${title ? `：${title}` : ''}`);
          const thumbnail = document.createElement('img');
          thumbnail.src = isFootprints ? (item.dataset.original || item.currentSrc || item.src) : (item.closest('a')?.href || item.currentSrc || item.src);
          thumbnail.alt = '';
          thumbnail.loading = 'lazy';
          thumbnail.decoding = 'async';
          button.appendChild(thumbnail);
          button.addEventListener('click', () => display(itemIndex), { signal: pageSignal });
          return button;
        }));
      }
      if (label) lightbox.querySelector('.lightbox-label').textContent = label;
      lightbox.querySelector('.lightbox-prev').hidden = images.length < 2;
      lightbox.querySelector('.lightbox-next').hidden = images.length < 2;
      display(index);
      openingOrigin = motionPreference.matches ? null : image.getBoundingClientRect();
      lightbox.classList.toggle('has-photo-motion', !motionPreference.matches);
      lightbox.showModal();
      scrollToActiveThumbnail('auto');
    };
    if (isFootprints) {
      document.addEventListener('click', event => {
        const button = event.target.closest('.footprint-info-image');
        if (!button) return;
        const detail = button.closest('.footprint-info-entry');
        const image = button.querySelector('img');
        const collection = detail ? Array.from(detail.querySelectorAll('.footprint-info-image img')) : [image];
        event.preventDefault();
        openPreview(image, collection);
      }, { signal: pageSignal });
    } else {
      gallery.addEventListener('click', event => {
        const image = event.target.closest('img') || (isGallery && event.target.closest('a')?.querySelector('img'));
        if (!image) return;
        event.preventDefault();
        openPreview(image, images);
      }, { signal: pageSignal });
    }
    lightbox.querySelector('.lightbox-close').addEventListener('click', closePreview, { signal: pageSignal });
    lightbox.querySelector('.lightbox-prev').addEventListener('click', () => display(current - 1), { signal: pageSignal });
    lightbox.querySelector('.lightbox-next').addEventListener('click', () => display(current + 1), { signal: pageSignal });
    infoToggle.addEventListener('click', () => {
      if (closing) return;
      cancelPhotoAnimation();
      infoOpen = !infoOpen;
      info.hidden = !infoOpen;
      infoToggle.setAttribute('aria-expanded', String(infoOpen));
      resetPreviewSize();
      if (scale !== 1) updateTransform();
    }, { signal: pageSignal });
    if (isZoomable) lightbox.addEventListener('wheel', event => {
      if (event.target.closest('button, .lightbox-info')) return;
      event.preventDefault();
      if (closing) return;
      cancelPhotoAnimation();
      if (!preview.complete || !preview.naturalWidth || !event.deltaY) return;
      const delta = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? lightbox.clientHeight : 1);
      const nextScale = Math.min(5, Math.max(.25, scale * Math.exp(-Math.max(-100, Math.min(100, delta)) * .002)));
      const bounds = preview.getBoundingClientRect();
      const ratio = nextScale / scale;
      offsetX -= (event.clientX - bounds.left - bounds.width / 2) * (ratio - 1);
      offsetY -= (event.clientY - bounds.top - bounds.height / 2) * (ratio - 1);
      scale = nextScale;
      updateTransform();
    }, { passive: false, signal: pageSignal });
    if (isZoomable) {
      window.addEventListener('resize', () => {
        if (closing) lightbox.close();
        cancelPhotoAnimation();
        if (!lightbox.open || !baseWidth) return;
        resetPreviewSize();
        updateTransform();
      }, { signal: pageSignal });
      preview.addEventListener('pointerdown', event => {
        if (event.button !== 0 || !event.isPrimary || scale <= 1) return;
        event.preventDefault();
        drag = { pointerId: event.pointerId, x: event.clientX, y: event.clientY };
        preview.setPointerCapture(event.pointerId);
        lightbox.classList.add('is-dragging');
      }, { signal: pageSignal });
      preview.addEventListener('pointermove', event => {
        if (!drag || event.pointerId !== drag.pointerId) return;
        offsetX += event.clientX - drag.x;
        offsetY += event.clientY - drag.y;
        drag.x = event.clientX;
        drag.y = event.clientY;
        updateTransform();
      }, { signal: pageSignal });
      ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(type => {
        preview.addEventListener(type, event => {
          if (drag?.pointerId === event.pointerId) stopDragging();
        }, { signal: pageSignal });
      });
      lightbox.addEventListener('close', stopDragging, { signal: pageSignal });
      pageSignal.addEventListener('abort', stopDragging, { once: true });
    }
    lightbox.addEventListener('selectstart', event => event.preventDefault(), { signal: pageSignal });
    lightbox.addEventListener('click', event => { if (event.target === lightbox || event.target.classList.contains('lightbox-stage')) closePreview(); }, { signal: pageSignal });
    document.addEventListener('keydown', event => {
      if (!lightbox.open) return;
      if (event.key === 'ArrowLeft') display(current - 1);
      if (event.key === 'ArrowRight') display(current + 1);
    }, { signal: pageSignal });
  }
  initPhotoBrushes(pageSignal);
  if (albums) return prepareAlbumCovers(albums, pageSignal);
  }
  const initialPageReady = initPage();
  const initialPageSignal = pageController.signal;
  Promise.resolve(initialPageReady).then(() => {
    if (!initialPageSignal.aborted && navigationId === 0) root.classList.remove('page-loading');
  });

  const progress = document.getElementById('page-progress');
  let navigationController;
  let progressTimer;
  let loaderTimer;
  let navigationId = 0;
  history.scrollRestoration = 'manual';
  history.replaceState({ scrollX: window.scrollX, scrollY: window.scrollY }, '', location.href);
  function startProgress() {
    if (!progress) return;
    clearTimeout(loaderTimer);
    loaderTimer = setTimeout(() => root.classList.add('page-loading'), 180);
    clearInterval(progressTimer);
    progress.classList.remove('is-done');
    progress.classList.add('is-loading');
    progress.style.transform = 'scaleX(.08)';
    let amount = .08;
    progressTimer = setInterval(() => {
      amount = Math.min(.88, amount + (1 - amount) * .14);
      progress.style.transform = `scaleX(${amount})`;
    }, 180);
  }
  function finishProgress() {
    if (!progress) return;
    clearTimeout(loaderTimer);
    root.classList.remove('page-loading');
    clearInterval(progressTimer);
    progress.style.transform = 'scaleX(1)';
    progress.classList.add('is-done');
    progress.classList.remove('is-loading');
  }
  window.addEventListener('pageshow', event => {
    if (event.persisted) finishProgress();
  });
  function restoreScroll(x, y) {
    const behavior = root.style.scrollBehavior;
    root.style.scrollBehavior = 'auto';
    window.scrollTo(x, y);
    root.style.scrollBehavior = behavior;
  }
  function runPageScripts(container) {
    container.querySelectorAll('script').forEach(oldScript => {
      const script = document.createElement('script');
      for (const attribute of oldScript.attributes) script.setAttribute(attribute.name, attribute.value);
      if (oldScript.src) script.async = true;
      else script.textContent = oldScript.textContent;
      oldScript.replaceWith(script);
    });
  }
  async function navigate(url, options = {}) {
    if (drawer.open) drawer.close();
    const id = ++navigationId;
    if (navigationController) navigationController.abort();
    navigationController = new AbortController();
    startProgress();
    try {
      const response = await fetch(url, { signal: navigationController.signal, headers: { 'X-Requested-With': 'Giorgio-PJAX' } });
      if (!response.ok || !response.headers.get('content-type')?.includes('text/html')) throw new Error('Page unavailable');
      const next = new DOMParser().parseFromString(await response.text(), 'text/html');
      const nextMain = next.querySelector('main');
      const currentMain = document.querySelector('main');
      if (!nextMain || !currentMain || !next.querySelector('.site-header')) throw new Error('Page unavailable');
      if (id !== navigationId) return;
      if (!options.pop) history.replaceState({ scrollX: window.scrollX, scrollY: window.scrollY }, '', location.href);
      if (lightbox?.open) lightbox.close();
      currentMain.replaceWith(nextMain);
      document.title = next.title;
      for (const name of ['description', 'keywords']) {
        const current = document.querySelector(`meta[name="${name}"]`);
        const updated = next.querySelector(`meta[name="${name}"]`);
        if (current && updated) current.content = updated.content;
      }
      const nextLinks = next.querySelectorAll('#site-nav .nav-link, #site-nav .nav-submenu a');
      const currentLinks = document.querySelectorAll('#site-nav .nav-link, #site-nav .nav-submenu a');
      currentLinks.forEach((link, index) => {
        const updated = nextLinks[index];
        if (!updated) return;
        link.classList.toggle('is-active', updated.classList.contains('is-active'));
        if (updated.hasAttribute('aria-current')) link.setAttribute('aria-current', updated.getAttribute('aria-current'));
        else link.removeAttribute('aria-current');
      });
      const nextGroups = next.querySelectorAll('#site-nav .nav-group');
      document.querySelectorAll('#site-nav .nav-group').forEach((group, index) => {
        group.classList.toggle('is-current', !!nextGroups[index]?.classList.contains('is-current'));
        group.classList.toggle('is-navigated', group.matches(':hover'));
      });
      if (document.activeElement?.closest('#site-nav')) document.activeElement.blur();
      syncNavIndicator();
      if (!options.pop) history.pushState({ scrollX: 0, scrollY: 0 }, '', url);
      const destination = new URL(url, location.href);
      requestAnimationFrame(() => {
        if (destination.hash) document.getElementById(decodeURIComponent(destination.hash.slice(1)))?.scrollIntoView();
        else restoreScroll(options.scrollX || 0, options.scrollY || 0);
      });
      const pageReady = initPage();
      runPageScripts(nextMain);
      syncTheme();
      if (pageReady) await pageReady;
      if (id !== navigationId) return;
      finishProgress();
    } catch (error) {
      if (error.name === 'AbortError' || id !== navigationId) return;
      finishProgress();
      location.assign(url);
    }
  }
  document.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest('a[href]');
    if (!link || link.closest('.gallery-content, .google-ad, .original-ad') || link.hasAttribute('download') || (link.target && link.target !== '_self')) return;
    const url = new URL(link.href, location.href);
    if (!['http:', 'https:'].includes(url.protocol) || url.origin !== location.origin) return;
    if (/\.[^/]+$/.test(url.pathname) && !/\.html?$/i.test(url.pathname)) return;
    if (url.pathname === location.pathname && url.search === location.search) return;
    if (/^\/(books|movies|games)\/(?:index\.html)?$/.test(url.pathname)) {
      startProgress();
      return;
    }
    event.preventDefault();
    if (url.href !== location.href) navigate(url.href);
  });
  window.addEventListener('popstate', event => {
    navigate(location.href, { pop: true, scrollX: event.state?.scrollX, scrollY: event.state?.scrollY });
  });
})();
