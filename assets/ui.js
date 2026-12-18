/* AutoMap — UI kit: icons, chrome (sidebar / topbar / tabbar), small renderers. */
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function ts(sec) {
    sec = Math.max(0, Math.round(sec || 0));
    const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
    return h ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}` : `${m}:${String(s).padStart(2, '0')}`;
  }
  function fmtDur(sec) {
    if (!sec) return '—';
    const h = Math.floor(sec / 3600), m = Math.round((sec % 3600) / 60);
    if (I18N.lang === 'en') return h ? `${h}h ${m}m` : `${m}m`;
    return h ? `${h} س ${m} د` : `${m} د`;
  }
  function fmtDate(d) {
    if (!d) return '—';
    const dt = new Date(d + 'T00:00:00');
    if (isNaN(dt)) return d;
    return dt.toLocaleDateString(I18N.lang === 'en' ? 'en-GB' : 'ar-EG', { year: 'numeric', month: 'short', day: 'numeric' });
  }

  /* ---------------------------------------------------------------- icons */
  const I = {
    home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5.5 9.5V21h13V9.5"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    sparkles: '<path d="M12 3l1.9 4.9L19 9.8l-5.1 1.9L12 17l-1.9-5.3L5 9.8l5.1-1.9z"/><path d="M18.5 15.5l.9 2.2 2.1.8-2.1.8-.9 2.2-.9-2.2-2.1-.8 2.1-.8z"/>',
    plans: '<path d="M8 6h12M8 12h12M8 18h12"/><path d="m3 6 1.4 1.4L7 4.8"/><path d="m3 12 1.4 1.4L7 10.8"/><path d="m3 18 1.4 1.4L7 16.8"/>',
    paths: '<circle cx="6" cy="6" r="2.6"/><circle cx="18" cy="18" r="2.6"/><path d="M8.6 6H14a4 4 0 0 1 0 8H9a3 3 0 0 0 0 6h6.4"/>',
    videos: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m10.5 9.5 4.5 2.5-4.5 2.5z"/>',
    map: '<circle cx="12" cy="6" r="2.4"/><circle cx="6" cy="17" r="2.4"/><circle cx="18" cy="17" r="2.4"/><path d="M10.8 8 7.2 14.8M13.2 8l3.6 6.8M8.4 17h7.2"/>',
    intel: '<path d="M4 20V9M10 20V4M16 20v-7M22 20H2"/>',
    roi: '<rect x="5" y="3" width="14" height="18" rx="2.5"/><path d="M8.5 7.5h7M8.5 12h2M12 12h.01M15.5 12h.01M8.5 16h2M12 16h.01M15.5 16h.01"/>',
    saved: '<path d="M6 3.5h12v17l-6-4-6 4z"/>',
    more: '<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M19.1 4.9l-1.4 1.4M6.3 17.7l-1.4 1.4"/>',
    moon: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z"/>',
    globe: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.5 2.6 2.5 14.4 0 17M12 3.5c-2.5 2.6-2.5 14.4 0 17"/>',
    play: '<path d="M8 5.5v13l11-6.5z"/>',
    check: '<path d="m4.5 12.5 5 5 10-11"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    arrow: '<path d="M14 6l6 6-6 6M20 12H4"/>',
    download: '<path d="M12 3v12m0 0 4.5-4.5M12 15l-4.5-4.5"/><path d="M4 20h16"/>',
    print: '<path d="M7 8V3h10v5"/><rect x="3" y="8" width="18" height="8" rx="2"/><path d="M7 16h10v5H7z"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    link: '<path d="M10 13a5 5 0 0 0 7 0l2-2a5 5 0 0 0-7-7l-1 1"/><path d="M14 11a5 5 0 0 0-7 0l-2 2a5 5 0 0 0 7 7l1-1"/>',
    bolt: '<path d="M13 2 4 14h6l-1 8 9-12h-6z"/>',
    target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r=".6"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    wifi: '<path d="M4 9a12 12 0 0 1 16 0M7 12.5a8 8 0 0 1 10 0M10 16a4 4 0 0 1 4 0"/><circle cx="12" cy="19.5" r=".8"/>',
    grid: '<rect x="3.5" y="3.5" width="7" height="7" rx="1.6"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.6"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.6"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.6"/>',
  };
  const icon = (name, cls) => `<svg class="${cls || ''}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[name] || ''}</svg>`;

  /* ------------------------------------------------------------- poster */
  function poster(videoId, seconds, big) {
    let h = 0;
    for (let i = 0; i < videoId.length; i++) h = (h * 31 + videoId.charCodeAt(i)) % 360;
    const w = big ? 640 : 320, hh = big ? 360 : 180;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${hh}">` +
      `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">` +
      `<stop offset="0" stop-color="hsl(${h},42%,20%)"/><stop offset="1" stop-color="hsl(${(h + 46) % 360},48%,11%)"/></linearGradient></defs>` +
      `<rect width="${w}" height="${hh}" fill="url(#g)"/>` +
      `<g opacity=".18" stroke="#fff" stroke-width="1">` +
      `<path d="M0 ${hh * 0.28}H${w}M0 ${hh * 0.58}H${w}M${w * 0.3} 0V${hh}M${w * 0.7} 0V${hh}"/></g>` +
      `<circle cx="${w / 2}" cy="${hh / 2}" r="${big ? 42 : 26}" fill="#ffffff1f"/>` +
      `<path d="M${w / 2 - (big ? 10 : 6)} ${hh / 2 - (big ? 15 : 9)} L${w / 2 + (big ? 18 : 11)} ${hh / 2} L${w / 2 - (big ? 10 : 6)} ${hh / 2 + (big ? 15 : 9)} Z" fill="#ffffffdd"/>` +
      (seconds != null ? `<text x="${big ? 18 : 10}" y="${hh - (big ? 16 : 9)}" fill="#ffffffb0" font-family="monospace" font-size="${big ? 22 : 13}">${ts(seconds)}</text>` : '') +
      `</svg>`;
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }

  /* ---------------------------------------------------------- highlight */
  function highlight(text, toks) {
    const raw = String(text || '');
    if (!toks || !toks.length) return esc(raw);
    const safe = toks.filter(t => t && t.length > 1).map(t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    if (!safe.length) return esc(raw);
    const re = new RegExp('(' + safe.join('|') + ')', 'gi');
    return esc(raw).replace(re, '<mark>$1</mark>');
  }

  /* ------------------------------------------------------------- chrome */
  const NAV = [
    { id: 'home', icon: 'home', key: 'nav.home', href: '#/' },
    { id: 'search', icon: 'search', key: 'nav.search', href: '#/search' },
    { id: 'solutions', icon: 'sparkles', key: 'nav.solutions', href: '#/solutions' },
    { id: 'plans', icon: 'plans', key: 'nav.plans', href: '#/plans', count: () => DS.plans.length },
    { id: 'paths', icon: 'paths', key: 'nav.paths', href: '#/paths', count: () => DS.paths.length },
    { id: 'videos', icon: 'videos', key: 'nav.videos', href: '#/videos', count: () => DS.videos.length },
    { id: 'map', icon: 'map', key: 'nav.map', href: '#/map' },
    { id: 'intel', icon: 'intel', key: 'nav.intel', href: '#/intel' },
    { id: 'roi', icon: 'roi', key: 'nav.roi', href: '#/roi' },
    { id: 'saved', icon: 'saved', key: 'nav.saved', href: '#/saved' },
  ];
  const TABS = [
    { id: 'home', icon: 'home', key: 'nav.home', href: '#/' },
    { id: 'search', icon: 'search', key: 'nav.search', href: '#/search' },
    { id: 'plans', icon: 'plans', key: 'nav.plans', href: '#/plans' },
    { id: 'paths', icon: 'paths', key: 'nav.paths', href: '#/paths' },
    { id: 'more', icon: 'more', key: 'nav.more', href: '#more' },
  ];

  function renderSide(active) {
    const side = $('#side');
    side.innerHTML = `
      <a class="brand" href="#/" style="text-decoration:none;color:inherit">
        <img class="brand-logo" src="icons/icon-192.png" alt="" width="38" height="38">
        <span><b>AutoMap</b><span>${esc(t('brand.sub'))}</span></span>
      </a>
      <nav class="nav">${NAV.map(n => `
        <a href="${n.href}" class="${n.id === active ? 'on' : ''}">${icon(n.icon)}<span>${esc(t(n.key))}</span>
        ${n.count ? `<span class="count">${fmtNum(n.count())}</span>` : ''}</a>`).join('')}
      </nav>
      <div class="side-foot">
        <div><b>${fmtNum(DS.stats.videos)}</b> ${esc(t('common.video'))} · <b>${fmtNum(DS.stats.timestamps)}</b> ${esc(t('common.timestamps'))}</div>
        <div><b>${fmtNum(DS.stats.transcript_words)}</b> ${esc(t('common.words'))}</div>
        <div style="margin-top:6px"><span id="offChip" class="offline-chip"><i></i><span>${esc(t('common.offline'))}</span></span></div>
      </div>`;
  }

  function renderTabs(active) {
    const bar = $('#tabbar');
    bar.innerHTML = TABS.map(n => `<a href="${n.href}" class="${n.id === active ? 'on' : ''}">${icon(n.icon)}<span>${esc(t(n.key))}</span></a>`).join('');
  }

  function renderTopbar(title, sub, opts) {
    opts = opts || {};
    $('#topbar').innerHTML = `
      <div class="tb-title"><h1>${esc(title)}</h1>${sub ? `<p>${esc(sub)}</p>` : ''}</div>
      <div class="tb-tools">
        ${opts.search ? `<div class="tb-search"><input type="search" id="tbq" placeholder="${esc(t('search.ph'))}" value="${esc(opts.q || '')}" aria-label="${esc(t('search.ph'))}"></div>` : ''}
        <button class="icon-btn" id="themeBtn" title="${esc(t('common.theme'))}" aria-label="${esc(t('common.theme'))}">${icon(document.documentElement.dataset.theme === 'light' ? 'moon' : 'sun')}</button>
        <button class="icon-btn" id="langBtn" title="${esc(t('common.language'))}" aria-label="${esc(t('common.language'))}">${icon('globe')}</button>
      </div>`;
    const th = $('#themeBtn');
    if (th) th.onclick = () => {
      const next = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
      document.documentElement.dataset.theme = next;
      Store.setTheme(next);
      renderTopbar(title, sub, opts);
    };
    const lb = $('#langBtn');
    if (lb) lb.onclick = () => { I18N.setLang(I18N.lang === 'en' ? 'ar' : 'en'); window.__rerender && window.__rerender(); };
    const q = $('#tbq');
    if (q) {
      q.addEventListener('keydown', e => {
        if (e.key === 'Enter' && q.value.trim()) location.hash = '#/search?q=' + encodeURIComponent(q.value.trim());
      });
    }
  }

  function renderFoot() {
    const f = $('#foot');
    if (!f) return;
    f.innerHTML = `<div class="row" style="justify-content:space-between;gap:10px">
      <span>${esc(t('about.body'))}</span>
      <a href="https://www.youtube.com/@n8n-io/videos" target="_blank" rel="noopener">${esc(t('about.channel'))} ↗</a>
    </div>`;
  }

  function openSheet(active) {
    const wrap = $('#sheetwrap');
    const items = NAV.filter(n => !['home', 'search', 'plans', 'paths'].includes(n.id));
    $('#sheet').innerHTML = `
      <h4>${esc(t('nav.more'))}</h4>
      <div class="sheet-grid">
        ${items.map(n => `<a href="${n.href}">${icon(n.icon)}<span>${esc(t(n.key))}</span></a>`).join('')}
      </div>
      <h4>${esc(t('common.theme'))}</h4>
      <div class="row">
        <button class="chip btn" id="shTheme">${icon('sun')} ${esc(t('common.light'))} / ${esc(t('common.dark'))}</button>
        <button class="chip btn" id="shLang">${icon('globe')} English / العربية</button>
      </div>
      <h4>${esc(t('settings.t'))}</h4>
      <div class="row">
        <button class="chip btn" id="shReset">${esc(t('settings.reset'))}</button>
      </div>
      <p class="note">${esc(t('settings.resetNote'))}</p>`;
    wrap.hidden = false;
    $('#sheet .sheet-bg');
    wrap.querySelector('.sheet-bg').onclick = closeSheet;
    $('#shTheme').onclick = () => {
      const next = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
      document.documentElement.dataset.theme = next; Store.setTheme(next); closeSheet();
    };
    $('#shLang').onclick = () => { I18N.setLang(I18N.lang === 'en' ? 'ar' : 'en'); closeSheet(); window.__rerender && window.__rerender(); };
    $('#shReset').onclick = () => {
      if (confirm(t('settings.reset'))) { Store.clearAll(); closeSheet(); window.__rerender && window.__rerender(); }
    };
  }
  function closeSheet() { $('#sheetwrap').hidden = true; }

  /* -------------------------------------------------------------- toast */
  let toastTimer;
  function toast(msg) {
    const el = $('#toast');
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.hidden = true; }, 2400);
  }

  async function copyLink(url) {
    try {
      await navigator.clipboard.writeText(url);
      toast(t('common.copied'));
    } catch (e) {
      const ta = document.createElement('textarea');
      ta.value = url; document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); toast(t('common.copied')); } catch (e2) { toast(url); }
      ta.remove();
    }
  }
  function absLink(hash) {
    return location.origin + location.pathname + hash;
  }

  /* ------------------------------------------------------- small pieces */
  function videoRow(v, opt) {
    opt = opt || {};
    const info = DS.videoInfo(v.video_id);
    const topic = v.primary_topic ? DS.topicName(v.primary_topic) : '';
    return `<a class="vrow" href="#/v/${esc(v.video_id)}${opt.t != null ? '/' + opt.t : ''}">
      <span class="thumb">${opt.t != null ? `<img src="${poster(v.video_id, opt.t)}" alt="" loading="lazy">` : `<img src="${poster(v.video_id, v.duration)}" alt="" loading="lazy">`}</span>
      <span class="body">
        <span class="t">${opt.html || esc(v.title)}</span>
        <span class="m">
          ${opt.t != null ? `<span class="ts-badge">${ts(opt.t)}</span>` : ''}
          <span>${esc(fmtDate(v.published))}</span><span>·</span><span>${esc(fmtDur(v.duration))}</span>
          ${topic ? `<span>·</span><span>${esc(topic)}</span>` : ''}
          ${v.has_transcript ? '' : `<span class="chip" style="padding:2px 7px;font-size:10.5px">${esc(t('videos.noTranscript'))}</span>`}
          ${Store.isVideoDone(v.video_id) ? `<span class="chip ok" style="padding:2px 7px;font-size:10.5px">${icon('check')} ${esc(t('common.done'))}</span>` : ''}
        </span>
        ${opt.snippet ? `<span class="snip">${opt.snippet}</span>` : ''}
      </span>
    </a>`;
  }

  function progressBar(done, total, cls) {
    const pct = total ? Math.round((done / total) * 100) : 0;
    return `<div class="bar ${cls || ''}" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><i style="width:${pct}%"></i></div>`;
  }

  window.UI = {
    $, $$, esc, ts, fmtDur, fmtDate, icon, poster, highlight,
    renderSide, renderTabs, renderTopbar, renderFoot, openSheet, closeSheet,
    toast, copyLink, absLink, videoRow, progressBar, NAV,
  };
  window.$ = $; window.$$ = $$; window.esc = esc; window.ts = ts;
})();
