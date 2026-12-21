/* AFEEF STREAMINGS — app.js
 * Plain JavaScript, no build step. It reads content.json and draws the whole site.
 * To change what the site shows, edit content.json (or use admin.html). You rarely need to touch this file.
 */
(() => {
  'use strict';

  /* ---------- tiny helpers ---------- */
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const app = $('#app');
  const lc = (s) => String(s == null ? '' : s).toLowerCase();
  const esc = (v) =>
    String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const safeUrl = (u) => {
    if (!u) return '';
    try {
      const x = new URL(String(u), location.href);
      return x.protocol === 'https:' || x.protocol === 'http:' ? x.href : '';
    } catch (_) {
      return '';
    }
  };
  const safeDecode = (s) => {
    try { return decodeURIComponent(s); } catch (_) { return s; }
  };
  const store = {
    get(k, d) {
      try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (_) { return d; }
    },
    set(k, v) {
      try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) { /* private mode: ignore */ }
    }
  };
  const fmtDate = (d) => {
    const x = new Date(d);
    return isNaN(x) ? '' : x.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  };
  const daysAgo = (d) => {
    const t = new Date(d).getTime();
    return isNaN(t) ? Infinity : (Date.now() - t) / 864e5;
  };
  const newest = (a, b) => String(b.added || '').localeCompare(String(a.added || ''));

  const ICON = {
    play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>',
    pause: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/></svg>',
    vol: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3A4.5 4.5 0 0 0 14 7.97v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z"/></svg>',
    mute: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16.5 12A4.5 4.5 0 0 0 14 7.97v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51A8.8 8.8 0 0 0 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3 3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06a8.99 8.99 0 0 0 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4 9.91 6.09 12 8.18V4z"/></svg>',
    fs: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 14H5v5h5v-2H7v-3zm-2-4h2V7h3V5H5v5zm12 7h-3v2h5v-5h-2v3zM14 5v2h3v3h2V5h-5z"/></svg>',
    fsx: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 16h3v3h2v-5H5v2zm3-8H5v2h5V5H8v3zm6 11h2v-3h3v-2h-5v5zm2-11V5h-2v5h5V8h-3z"/></svg>',
    back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5V2L7 6l5 4V7a6 6 0 1 1-6 6H4a8 8 0 1 0 8-8z"/><text x="12" y="16.4" font-size="7.4" text-anchor="middle" font-family="Arial,sans-serif" font-weight="700">10</text></svg>',
    fwd: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5V2l5 4-5 4V7a6 6 0 1 0 6 6h2a8 8 0 1 1-8-8z"/><text x="12" y="16.4" font-size="7.4" text-anchor="middle" font-family="Arial,sans-serif" font-weight="700">10</text></svg>'
  };

  /* ---------- state ---------- */
  let DB = { items: [], categories: [] };
  let cleanups = [];
  let heroTimer = null;

  /* ---------- data ---------- */
  async function loadData() {
    const res = await fetch('content.json', { cache: 'no-cache' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const raw = await res.json();
    const items = (Array.isArray(raw.items) ? raw.items : []).filter(
      (it) => it && it.id && it.title && (it.source || (Array.isArray(it.episodes) && it.episodes.length))
    );
    items.forEach((it) => {
      it.id = String(it.id);
      it.type = lc(it.type) === 'series' ? 'series' : 'movie';
      it.categories = Array.isArray(it.categories) ? it.categories.map(String) : [];
    });
    const cats = [...(Array.isArray(raw.categories) ? raw.categories : []), ...items.flatMap((i) => i.categories)];
    const seen = new Set();
    const categories = cats.filter((c) => {
      const k = lc(c);
      if (!c || seen.has(k)) return false;
      seen.add(k);
      return true;
    });
    DB = { items, categories };
  }
  const inCats = (it, names) => it.categories.some((c) => names.includes(lc(c)));
  const activeCats = () =>
    DB.categories.filter((c) => DB.items.some((i) => i.categories.some((x) => lc(x) === lc(c))));

  function thumbOf(it) {
    if (it.thumbnail) return it.thumbnail;
    const e = (it.episodes || []).find((x) => x.thumbnail);
    if (e) return e.thumbnail;
    const s = it.source || (it.episodes && it.episodes[0] && it.episodes[0].source);
    if (s && lc(s.type) === 'youtube' && /^[\w-]{11}$/.test(String(s.url))) return `https://img.youtube.com/vi/${s.url}/hqdefault.jpg`;
    return '';
  }

  /* ---------- watch progress (stored only in this browser) ---------- */
  const progress = () => store.get('afeef.progress', {});
  function saveProgress(key, t, d) {
    const p = progress();
    if (isFinite(d) && d > 0 && t > 5 && t < d - 10) p[key] = { t, d, at: Date.now() };
    else delete p[key];
    store.set('afeef.progress', p);
  }
  function continueList() {
    return Object.entries(progress())
      .sort((a, b) => b[1].at - a[1].at)
      .map(([key, v]) => {
        const [id, ep] = key.split(':');
        const it = DB.items.find((i) => i.id === id);
        if (!it) return null;
        return { ...it, _ep: ep !== undefined ? parseInt(ep, 10) : null, _pct: Math.min(100, (v.t / v.d) * 100) };
      })
      .filter(Boolean)
      .slice(0, 12);
  }
  function lastEpisode(id) {
    const e = Object.entries(progress())
      .filter(([k]) => k.startsWith(id + ':'))
      .sort((a, b) => b[1].at - a[1].at)[0];
    return e ? parseInt(e[0].split(':')[1], 10) || 0 : 0;
  }

  /* ---------- building blocks ---------- */
  function card(it, o = {}) {
    const hasEp = Number.isInteger(it._ep);
    const href = '#/watch/' + encodeURIComponent(it.id) + (hasEp ? '/' + it._ep : '');
    const img = safeUrl(thumbOf(it));
    let sub;
    if (hasEp && it.episodes && it.episodes[it._ep]) sub = 'Episode ' + (it._ep + 1);
    else if (o.showDate && it.added) sub = 'Added ' + fmtDate(it.added);
    else sub = [it.year, it.episodes && it.episodes.length ? it.episodes.length + ' episodes' : it.duration].filter(Boolean).join(' · ');
    return `<a class="card" href="${href}" aria-label="${esc(it.title)}">
      <div class="thumb">
        ${img ? `<img loading="lazy" decoding="async" src="${esc(img)}" alt="">` : ''}
        ${it.type === 'series' ? '<span class="tag">Series</span>' : ''}
        <span class="play">${ICON.play}</span>
        ${it._pct ? `<span class="bar"><i style="width:${it._pct.toFixed(1)}%"></i></span>` : ''}
      </div>
      <div class="meta"><h3>${esc(it.title)}</h3><p>${esc(sub)}</p></div>
    </a>`;
  }

  function row(title, items, o = {}) {
    if (!items.length) return '';
    return `<section class="row">
      <div class="row-head"><h2>${esc(title)}</h2>${o.more ? `<a class="more" href="${o.more}">See all</a>` : ''}</div>
      <div class="row-wrap">
        <button class="arrow left" type="button" data-dir="-1" aria-label="Scroll left">&#8249;</button>
        <div class="track">${items.map((i) => card(i, o)).join('')}</div>
        <button class="arrow right" type="button" data-dir="1" aria-label="Scroll right">&#8250;</button>
      </div>
    </section>`;
  }

  function hero(items) {
    if (!items.length) return '';
    return `<section class="hero" id="hero" aria-roledescription="carousel" aria-label="Featured">
      ${items
        .map((it, i) => {
          const href = '#/watch/' + encodeURIComponent(it.id);
          const eps = it.episodes && it.episodes.length;
          const chips = [it.type === 'series' ? 'Series' : 'Movie', it.year, eps ? eps + ' episodes' : it.duration, it.rating].filter(Boolean);
          return `<article class="slide${i === 0 ? ' active' : ''}" data-bg="${esc(thumbOf(it))}">
            <div class="slide-bg"></div>
            <div class="slide-body">
              <span class="badge">Featured</span>
              <h1>${esc(it.title)}</h1>
              <p class="chips">${chips.map((c) => `<span>${esc(c)}</span>`).join('')}</p>
              <p class="desc">${esc(it.description || '')}</p>
              <div class="cta"><a class="btn primary" href="${href}">${ICON.play} Play</a></div>
            </div>
          </article>`;
        })
        .join('')}
      ${items.length > 1 ? `<div class="dots">${items.map((_, i) => `<button type="button" class="dot${i === 0 ? ' on' : ''}" data-i="${i}" aria-label="Show featured title ${i + 1}"></button>`).join('')}</div>` : ''}
    </section>`;
  }

  function initHero() {
    const h = $('#hero');
    if (!h) return;
    const slides = $$('.slide', h);
    const dots = $$('.dot', h);
    slides.forEach((s) => {
      const u = safeUrl(s.dataset.bg);
      if (u) $('.slide-bg', s).style.backgroundImage = 'url(' + JSON.stringify(u) + ')';
    });
    let i = 0;
    const show = (n) => {
      i = (n + slides.length) % slides.length;
      slides.forEach((s, k) => s.classList.toggle('active', k === i));
      dots.forEach((d, k) => d.classList.toggle('on', k === i));
    };
    const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    const stop = () => { clearInterval(heroTimer); heroTimer = null; };
    const start = () => { stop(); if (slides.length > 1 && !reduce) heroTimer = setInterval(() => show(i + 1), 7000); };
    dots.forEach((d, k) => d.addEventListener('click', () => { show(k); start(); }));
    h.addEventListener('mouseenter', stop);
    h.addEventListener('mouseleave', start);
    h.addEventListener('focusin', stop);
    h.addEventListener('focusout', start);
    let x0 = null;
    h.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; }, { passive: true });
    h.addEventListener('touchend', (e) => {
      if (x0 == null) return;
      const dx = e.changedTouches[0].clientX - x0;
      if (Math.abs(dx) > 50) { show(i + (dx < 0 ? 1 : -1)); start(); }
      x0 = null;
    });
    start();
    cleanups.push(stop);
  }

  function moviesSeries() {
    return `<section class="block" id="ms">
      <div class="row-head">
        <h2>Movies &amp; Series</h2>
        <div class="tabs" role="tablist">
          <button class="tab on" type="button" data-tab="all">All</button>
          <button class="tab" type="button" data-tab="movie">Movies</button>
          <button class="tab" type="button" data-tab="series">Series</button>
        </div>
      </div>
      <div class="grid" id="msGrid">${[...DB.items].sort(newest).slice(0, 18).map((i) => card(i)).join('')}</div>
    </section>`;
  }

  function categoryChips() {
    const cats = activeCats();
    if (!cats.length) return '';
    return `<section class="block">
      <div class="row-head"><h2>Browse by Category</h2></div>
      <div class="chips-grid">${cats
        .map((c) => {
          const n = DB.items.filter((i) => i.categories.some((x) => lc(x) === lc(c))).length;
          return `<a class="cat" href="#/category/${encodeURIComponent(c)}"><span>${esc(c)}</span><small>${n} title${n === 1 ? '' : 's'}</small></a>`;
        })
        .join('')}</div>
    </section>`;
  }

  /* ---------- views ---------- */
  function render(html, after) {
    app.innerHTML = html;
    if (after) after();
  }

  function viewHome() {
    if (!DB.items.length) {
      return render(`<section class="page"><div class="empty"><h1>Your library is empty</h1>
        <p>Add your first title to <code>content.json</code> (or use <code>admin.html</code>). See the README for the steps.</p></div></section>`);
    }
    const all = [...DB.items].sort(newest);
    const featured = DB.items.filter((i) => i.featured);
    const heroItems = (featured.length ? featured : all).slice(0, 5);
    const popular = DB.items.filter((i) => i.popular);
    const anime = all.filter((i) => inCats(i, ['anime', 'animation']));
    const recent = all.filter((i) => daysAgo(i.added) <= 30);
    render(
      hero(heroItems) +
        '<div class="rows">' +
        row('Continue Watching', continueList()) +
        row('Latest Uploads', all.slice(0, 12)) +
        row('Popular Videos', popular) +
        row('Anime & Animation', anime, { more: '#/anime' }) +
        moviesSeries() +
        row('Recently Added', recent, { showDate: true }) +
        categoryChips() +
        '</div>',
      initHero
    );
  }

  function viewList(title, items, sub) {
    render(`<section class="page">
      <div class="page-head"><h1>${esc(title)}</h1>${sub ? `<p class="muted">${esc(sub)}</p>` : ''}</div>
      ${items.length
        ? `<div class="grid">${items.map((i) => card(i)).join('')}</div>`
        : `<div class="empty"><h2>Nothing here yet</h2><p>Try another category, or <a href="#/">go back home</a>.</p></div>`}
    </section>`);
  }

  function viewSearch(q) {
    const tokens = lc(q).split(/\s+/).filter(Boolean);
    const hits = DB.items.filter((i) => {
      const hay = lc([i.title, i.description, i.type, i.year, i.categories.join(' ')].join(' '));
      return tokens.every((t) => hay.includes(t));
    });
    viewList(`Results for “${q}”`, hits, `${hits.length} title${hits.length === 1 ? '' : 's'} found`);
  }

  function viewNotFound() {
    render(`<section class="page"><div class="empty"><h1>Not found</h1><p>We couldn't find that page. <a href="#/">Back to home</a></p></div></section>`);
  }

  function relatedTo(it) {
    const cats = it.categories.map(lc);
    return DB.items
      .filter((x) => x.id !== it.id)
      .map((x) => ({ x, s: x.categories.filter((c) => cats.includes(lc(c))).length }))
      .filter((o) => o.s > 0)
      .sort((a, b) => b.s - a.s || newest(a.x, b.x))
      .slice(0, 12)
      .map((o) => o.x);
  }

  function playerHTML(src, poster, title) {
    const bad = (m) => `<div class="player failed static"><div class="p-fail"><strong>Video unavailable</strong><span>${esc(m)}</span></div></div>`;
    if (!src || !src.url) return bad('No video source is set for this title in content.json.');
    const t = lc(src.type) || 'mp4';

    if (t === 'youtube') {
      const id = String(src.url).trim();
      if (!/^[\w-]{11}$/.test(id)) return bad('The YouTube ID looks wrong — it should be 11 characters.');
      return `<div class="player embed"><iframe src="https://www.youtube-nocookie.com/embed/${id}?rel=0&modestbranding=1&playsinline=1"
        title="${esc(title)}" loading="lazy" referrerpolicy="strict-origin-when-cross-origin"
        allow="accelerometer; autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe></div>`;
    }
    const u = safeUrl(src.url);
    if (!u) return bad('The video link in content.json is not a valid web address.');
    if (t === 'embed') {
      if (!u.startsWith('https://')) return bad('Embedded pages must use https://');
      return `<div class="player embed"><iframe src="${esc(u)}" title="${esc(title)}" loading="lazy"
        allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe></div>`;
    }
    return `<div class="player paused" id="player" data-kind="video" tabindex="0" aria-label="Video player: ${esc(title)}">
      <video playsinline webkit-playsinline preload="metadata" poster="${esc(poster)}" src="${esc(u)}"></video>
      <div class="spinner" aria-hidden="true"></div>
      <button class="big-play" type="button" aria-label="Play">${ICON.play}</button>
      <div class="p-msg" role="status"></div>
      <div class="p-fail"><strong>Couldn't load this video</strong><span>The link may be broken, or the host may be blocking playback. Please try again later.</span></div>
      <div class="p-next"><p>Up next</p><a class="btn primary" data-next href="#/">${ICON.play} Play next episode</a></div>
      <div class="controls">
        <input class="seek" type="range" min="0" max="1000" step="1" value="0" aria-label="Seek">
        <div class="c-row">
          <button type="button" data-a="pp" aria-label="Play">${ICON.play}</button>
          <button type="button" class="opt" data-a="back" aria-label="Back 10 seconds">${ICON.back}</button>
          <button type="button" class="opt" data-a="fwd" aria-label="Forward 10 seconds">${ICON.fwd}</button>
          <div class="vol">
            <button type="button" data-a="mute" aria-label="Mute">${ICON.vol}</button>
            <input class="volume" type="range" min="0" max="1" step="0.05" value="1" aria-label="Volume">
          </div>
          <span class="time">0:00 / 0:00</span>
          <span class="spacer"></span>
          <select class="speed opt" aria-label="Playback speed">
            <option value="0.5">0.5×</option><option value="0.75">0.75×</option><option value="1" selected>1×</option>
            <option value="1.25">1.25×</option><option value="1.5">1.5×</option><option value="2">2×</option>
          </select>
          <button type="button" data-a="fs" aria-label="Fullscreen">${ICON.fs}</button>
        </div>
      </div>
    </div>`;
  }

  function episodesHTML(it, cur) {
    return `<section class="eps-wrap"><h2>Episodes</h2><div class="eps">${it.episodes
      .map((e, i) => {
        const img = safeUrl(e.thumbnail || thumbOf(it));
        return `<a class="ep${i === cur ? ' current' : ''}" href="#/watch/${encodeURIComponent(it.id)}/${i}">
          <div class="thumb">${img ? `<img loading="lazy" src="${esc(img)}" alt="">` : ''}<span class="play">${ICON.play}</span></div>
          <div><h3>${i + 1}. ${esc(e.title || 'Episode ' + (i + 1))}</h3>
            <p class="muted">${esc(e.duration || '')}</p><p class="clamp">${esc(e.description || '')}</p></div>
        </a>`;
      })
      .join('')}</div></section>`;
  }

  function viewWatch(id, epParam) {
    const it = DB.items.find((x) => x.id === id);
    if (!it) return viewNotFound();
    const eps = Array.isArray(it.episodes) && it.episodes.length ? it.episodes : null;
    let ei = 0;
    if (eps) {
      const n = parseInt(epParam, 10);
      ei = Number.isInteger(n) ? n : lastEpisode(it.id);
      ei = Math.min(Math.max(ei, 0), eps.length - 1);
    }
    const ep = eps ? eps[ei] : null;
    const src = ep ? ep.source : it.source;
    const poster = safeUrl((ep && ep.thumbnail) || thumbOf(it));
    const key = eps ? `${it.id}:${ei}` : it.id;
    const nextHref = eps && ei < eps.length - 1 ? `#/watch/${encodeURIComponent(it.id)}/${ei + 1}` : '';
    document.title = `${ep ? (ep.title || 'Episode ' + (ei + 1)) + ' · ' : ''}${it.title} — AFEEF STREAMINGS`;
    const chips = [it.type === 'series' ? 'Series' : 'Movie', it.year, (ep && ep.duration) || it.duration, it.rating].filter(Boolean);

    render(
      `<section class="watch">
        ${playerHTML(src, poster, ep ? ep.title || it.title : it.title)}
        <div class="watch-info" id="info">
          <h1>${esc(it.title)}</h1>
          ${ep ? `<h2 class="ep-title">Episode ${ei + 1}: ${esc(ep.title || '')}</h2>` : ''}
          <p class="chips">${chips.map((c) => `<span>${esc(c)}</span>`).join('')}</p>
          <p class="desc">${esc((ep && ep.description) || it.description || '')}</p>
          ${ep && it.description ? `<p class="desc muted">${esc(it.description)}</p>` : ''}
          ${it.credit ? `<p class="credit">${esc(it.credit)}</p>` : ''}
          <div class="tags">${it.categories.map((c) => `<a href="#/category/${encodeURIComponent(c)}">${esc(c)}</a>`).join('')}</div>
        </div>
        ${eps ? episodesHTML(it, ei) : ''}
      </section>
      <div class="rows">${row('More like this', relatedTo(it))}</div>`,
      () => {
        const box = $('#player');
        if (box && box.dataset.kind === 'video') initPlayer(box, { key, nextHref });
      }
    );
  }

  /* ---------- custom video player ---------- */
  function initPlayer(box, o) {
    const v = $('video', box);
    const q = (s) => $(s, box);
    const btnPP = q('[data-a="pp"]');
    const btnBig = q('.big-play');
    const btnMute = q('[data-a="mute"]');
    const btnFs = q('[data-a="fs"]');
    const seek = q('.seek');
    const vol = q('.volume');
    const time = q('.time');
    const speed = q('.speed');
    const msg = q('.p-msg');
    let idleT = 0;
    let msgT = 0;
    let scrubbing = false;
    let lastSave = 0;

    const fmt = (s) => {
      if (!isFinite(s) || s < 0) return '0:00';
      s = Math.floor(s);
      const h = Math.floor(s / 3600);
      const m = Math.floor((s % 3600) / 60);
      const x = String(s % 60).padStart(2, '0');
      return h ? `${h}:${String(m).padStart(2, '0')}:${x}` : `${m}:${x}`;
    };
    const paint = (r) => r.style.setProperty('--v', ((r.value - r.min) / (r.max - r.min)) * 100 + '%');
    const flash = (t) => {
      msg.textContent = t;
      msg.classList.add('show');
      clearTimeout(msgT);
      msgT = setTimeout(() => msg.classList.remove('show'), 2200);
    };
    const wake = () => {
      box.classList.remove('idle');
      clearTimeout(idleT);
      if (!v.paused) idleT = setTimeout(() => box.classList.add('idle'), 2800);
    };
    const toggle = () => {
      if (v.paused) {
        const p = v.play();
        if (p && p.catch) p.catch(() => {});
      } else v.pause();
    };
    const syncPlay = () => {
      btnPP.innerHTML = v.paused ? ICON.play : ICON.pause;
      btnPP.setAttribute('aria-label', v.paused ? 'Play' : 'Pause');
      box.classList.toggle('paused', v.paused);
      if (!v.ended) box.classList.remove('ended');
      wake();
    };
    const syncVol = () => {
      const m = v.muted || v.volume === 0;
      btnMute.innerHTML = m ? ICON.mute : ICON.vol;
      btnMute.setAttribute('aria-label', m ? 'Unmute' : 'Mute');
      vol.value = m ? 0 : v.volume;
      paint(vol);
    };
    const syncTime = () => {
      const d = v.duration || 0;
      time.textContent = fmt(v.currentTime) + ' / ' + fmt(d);
      if (!scrubbing) {
        seek.value = d ? (v.currentTime / d) * 1000 : 0;
        paint(seek);
      }
    };
    const persist = (force) => {
      const now = Date.now();
      if (force || now - lastSave > 4000) {
        lastSave = now;
        saveProgress(o.key, v.currentTime, v.duration);
      }
    };

    /* fullscreen (with iOS Safari fallback) */
    const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement;
    const toggleFs = () => {
      if (fsEl()) {
        (document.exitFullscreen || document.webkitExitFullscreen).call(document);
        return;
      }
      const req = box.requestFullscreen || box.webkitRequestFullscreen;
      if (req) {
        const p = req.call(box);
        if (p && p.catch) p.catch(() => { if (v.webkitEnterFullscreen) v.webkitEnterFullscreen(); });
      } else if (v.webkitEnterFullscreen) v.webkitEnterFullscreen();
    };
    const onFs = () => {
      const on = fsEl() === box;
      box.classList.toggle('is-fs', on);
      btnFs.innerHTML = on ? ICON.fsx : ICON.fs;
      try {
        if (screen.orientation) {
          if (on && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => {});
          else if (!on && screen.orientation.unlock) screen.orientation.unlock();
        }
      } catch (_) { /* not supported */ }
    };

    /* restore volume + resume point */
    const sv = store.get('afeef.volume', null);
    if (sv) {
      v.volume = Number.isFinite(+sv.v) ? Math.min(1, Math.max(0, +sv.v)) : 1;
      v.muted = !!sv.m;
    }
    const saved = progress()[o.key];
    v.addEventListener('loadedmetadata', () => {
      if (saved && saved.t > 5 && saved.t < v.duration - 10) {
        v.currentTime = saved.t;
        flash('Resumed at ' + fmt(saved.t));
      }
      syncTime();
    }, { once: true });

    /* controls */
    v.addEventListener('click', toggle);
    btnBig.addEventListener('click', toggle);
    btnPP.addEventListener('click', toggle);
    q('[data-a="back"]').addEventListener('click', () => { v.currentTime = Math.max(0, v.currentTime - 10); });
    q('[data-a="fwd"]').addEventListener('click', () => { v.currentTime = Math.min(v.duration || Infinity, v.currentTime + 10); });
    btnMute.addEventListener('click', () => {
      if (v.muted || v.volume === 0) { v.muted = false; if (v.volume === 0) v.volume = 0.6; }
      else v.muted = true;
    });
    vol.addEventListener('input', () => { v.volume = +vol.value; v.muted = +vol.value === 0; });
    seek.addEventListener('input', () => {
      scrubbing = true;
      paint(seek);
      if (v.duration) v.currentTime = (seek.value / 1000) * v.duration;
    });
    seek.addEventListener('change', () => { scrubbing = false; });
    speed.addEventListener('change', () => { v.playbackRate = +speed.value; });
    btnFs.addEventListener('click', toggleFs);

    /* video events */
    v.addEventListener('play', syncPlay);
    v.addEventListener('pause', () => { syncPlay(); persist(true); });
    v.addEventListener('timeupdate', () => { syncTime(); persist(false); });
    v.addEventListener('durationchange', syncTime);
    v.addEventListener('volumechange', () => { syncVol(); store.set('afeef.volume', { v: v.volume, m: v.muted }); });
    v.addEventListener('waiting', () => box.classList.add('loading'));
    ['playing', 'canplay', 'seeked'].forEach((e) => v.addEventListener(e, () => box.classList.remove('loading')));
    v.addEventListener('error', () => { box.classList.add('failed'); box.classList.remove('loading'); });
    v.addEventListener('ended', () => {
      saveProgress(o.key, 0, 0);
      if (o.nextHref) {
        $('[data-next]', box).setAttribute('href', o.nextHref);
        box.classList.add('ended');
        box.classList.remove('idle');
      }
    });
    ['mousemove', 'touchstart', 'pointerdown', 'keydown'].forEach((e) => box.addEventListener(e, wake, { passive: true }));

    /* keyboard shortcuts: space/k play, arrows seek/volume, m mute, f fullscreen */
    const onKey = (e) => {
      const t = e.target;
      if (t && /^(INPUT|SELECT|TEXTAREA)$/.test(t.tagName)) return;
      if (t && t.tagName === 'BUTTON' && (e.key === ' ' || e.key === 'Enter')) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const k = e.key.toLowerCase();
      if (k === ' ' || k === 'k') { e.preventDefault(); toggle(); }
      else if (k === 'arrowright' || k === 'l') { e.preventDefault(); v.currentTime += k === 'l' ? 10 : 5; wake(); }
      else if (k === 'arrowleft' || k === 'j') { e.preventDefault(); v.currentTime -= k === 'j' ? 10 : 5; wake(); }
      else if (k === 'arrowup') { e.preventDefault(); v.muted = false; v.volume = Math.min(1, v.volume + 0.1); wake(); }
      else if (k === 'arrowdown') { e.preventDefault(); v.volume = Math.max(0, v.volume - 0.1); wake(); }
      else if (k === 'm') v.muted = !v.muted;
      else if (k === 'f') toggleFs();
    };
    const onHide = () => persist(true);
    document.addEventListener('keydown', onKey);
    document.addEventListener('fullscreenchange', onFs);
    document.addEventListener('webkitfullscreenchange', onFs);
    window.addEventListener('pagehide', onHide);

    cleanups.push(() => {
      persist(true);
      clearTimeout(idleT);
      clearTimeout(msgT);
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('fullscreenchange', onFs);
      document.removeEventListener('webkitfullscreenchange', onFs);
      window.removeEventListener('pagehide', onHide);
      try { if (fsEl()) (document.exitFullscreen || document.webkitExitFullscreen).call(document); } catch (_) {}
      try { v.pause(); v.removeAttribute('src'); v.load(); } catch (_) {}
    });

    syncPlay();
    syncVol();
    syncTime();
    paint(seek);
  }

  /* ---------- router ---------- */
  function cleanup() {
    cleanups.forEach((fn) => { try { fn(); } catch (_) {} });
    cleanups = [];
  }

  function route(opts = {}) {
    cleanup();
    document.title = 'AFEEF STREAMINGS';
    const raw = location.hash.replace(/^#\/?/, '');
    const parts = raw ? raw.split('/').map(safeDecode) : [];
    const name = parts[0] || '';
    const input = $('#searchInput');

    $('#nav').classList.remove('open');
    $('#burger').setAttribute('aria-expanded', 'false');

    if (name === 'search') {
      if (input.value.trim() !== (parts[1] || '').trim()) input.value = parts[1] || '';
    } else if (input.value) input.value = '';

    switch (name) {
      case '':
        viewHome();
        break;
      case 'watch':
        viewWatch(parts[1], parts[2]);
        break;
      case 'category': {
        const c = parts[1] || '';
        const hits = DB.items.filter((i) => i.categories.some((x) => lc(x) === lc(c))).sort(newest);
        document.title = c + ' — AFEEF STREAMINGS';
        viewList(c, hits, `${hits.length} title${hits.length === 1 ? '' : 's'}`);
        break;
      }
      case 'type': {
        const t = parts[1] === 'series' ? 'series' : 'movie';
        viewList(t === 'series' ? 'Series' : 'Movies', DB.items.filter((i) => i.type === t).sort(newest));
        break;
      }
      case 'anime':
        viewList('Anime & Animation', DB.items.filter((i) => inCats(i, ['anime', 'animation'])).sort(newest));
        break;
      case 'search':
        viewSearch(parts[1] || '');
        break;
      default:
        viewNotFound();
    }

    const key = name === 'type' ? 'type/' + (parts[1] || '') : name;
    $$('.menu a[data-route]').forEach((a) => a.classList.toggle('active', a.dataset.route === key));
    if (!opts.keepScroll) window.scrollTo(0, 0);
  }

  /* ---------- navigation, search, global events ---------- */
  function initNav() {
    const nav = $('#nav');
    const setOpen = (o) => {
      nav.classList.toggle('open', o);
      $('#burger').setAttribute('aria-expanded', String(o));
    };
    $('#burger').addEventListener('click', () => setOpen(!nav.classList.contains('open')));
    $('#searchBtn').addEventListener('click', () => {
      setOpen(true);
      setTimeout(() => $('#searchInput').focus(), 80);
    });
    document.addEventListener('click', (e) => { if (!nav.contains(e.target)) setOpen(false); });
    window.addEventListener('scroll', () => nav.classList.toggle('solid', window.scrollY > 10), { passive: true });
    nav.classList.toggle('solid', window.scrollY > 10);

    const cats = activeCats();
    $('#catMenu').innerHTML = cats.length
      ? cats.map((c) => `<a href="#/category/${encodeURIComponent(c)}">${esc(c)}</a>`).join('')
      : '<span class="muted pad">No categories yet</span>';
  }

  function initSearch() {
    const input = $('#searchInput');
    let t = 0;
    input.addEventListener('input', () => {
      clearTimeout(t);
      t = setTimeout(() => {
        const qv = input.value.trim();
        const target = qv ? '#/search/' + encodeURIComponent(qv) : '#/';
        if (location.hash === target) return;
        if (/^#\/search\//.test(location.hash) && qv) history.replaceState(null, '', target);
        else history.pushState(null, '', target);
        route({ keepScroll: true });
      }, 180);
    });
    $('#searchForm').addEventListener('submit', (e) => { e.preventDefault(); input.blur(); });
  }

  function initGlobalEvents() {
    // broken thumbnails: hide the image so the purple placeholder shows
    app.addEventListener('error', (e) => { if (e.target && e.target.tagName === 'IMG') e.target.classList.add('broken'); }, true);

    app.addEventListener('click', (e) => {
      const arrow = e.target.closest('.arrow');
      if (arrow) {
        const track = $('.track', arrow.parentElement);
        track.scrollBy({ left: +arrow.dataset.dir * track.clientWidth * 0.85, behavior: 'smooth' });
        return;
      }
      const tab = e.target.closest('.tab');
      if (tab) {
        $$('.tab').forEach((b) => b.classList.toggle('on', b === tab));
        const type = tab.dataset.tab;
        const list = [...DB.items].sort(newest).filter((i) => type === 'all' || i.type === type).slice(0, 18);
        $('#msGrid').innerHTML = list.length
          ? list.map((i) => card(i)).join('')
          : '<p class="muted">Nothing here yet.</p>';
      }
    });
  }

  function loadError(err) {
    const local = location.protocol === 'file:';
    return `<section class="page"><div class="empty">
      <h1>Couldn't load the library</h1>
      <p>${local
        ? 'This page was opened straight from a file, and browsers block reading <code>content.json</code> that way. Publish the site (see README) or run a tiny local server.'
        : 'Make sure <code>content.json</code> is uploaded next to <code>index.html</code> and is valid JSON.'}</p>
      <p class="muted">${esc(err && err.message)}</p></div></section>`;
  }

  async function init() {
    $('#year').textContent = new Date().getFullYear();
    try {
      await loadData();
    } catch (err) {
      app.innerHTML = loadError(err);
      return;
    }
    initNav();
    initSearch();
    initGlobalEvents();
    window.addEventListener('hashchange', () => route());
    route();
  }
  init();
})();
