/* AutoMap — boot, router, theme, service worker and offline download. */
(function () {
  const { $, $$, esc, icon } = UI;
  const V = { ...window.VIEWS, ...window.VIEWS2 };

  /* --------------------------------------------------------------- theme */
  function initTheme() {
    let th = null;
    try { th = (JSON.parse(localStorage.getItem('am.v1') || '{}') || {}).theme; } catch (e) {}
    if (!th) th = 'dark';
    document.documentElement.dataset.theme = th;
  }

  /* --------------------------------------------------------------- route */
  const META = {
    home: ['nav.home', 'sub.home', 'home'],
    search: ['nav.search', 'sub.search', 'search'],
    ask: ['search.askTitle', 'search.askHint', 'search'],
    solutions: ['nav.solutions', 'sub.solutions', 'solutions'],
    plans: ['nav.plans', 'sub.plans', 'plans'],
    plan: ['nav.plans', 'sub.plan', 'plans'],
    paths: ['nav.paths', 'sub.paths', 'paths'],
    path: ['nav.paths', 'sub.path', 'paths'],
    compare: ['paths.compare', 'sub.compare', 'paths'],
    videos: ['nav.videos', 'sub.videos', 'videos'],
    video: ['nav.videos', 'sub.video', 'videos'],
    map: ['nav.map', 'sub.map', 'map'],
    intel: ['nav.intel', 'sub.intel', 'intel'],
    roi: ['nav.roi', 'sub.roi', 'roi'],
    saved: ['nav.saved', 'sub.saved', 'saved'],
    print: ['nav.plans', 'sub.print', 'plans'],
  };

  function parse() {
    const raw = (location.hash || '#/').replace(/^#\/?/, '');
    const qi = raw.indexOf('?');
    const path = qi >= 0 ? raw.slice(0, qi) : raw;
    const query = new URLSearchParams(qi >= 0 ? raw.slice(qi + 1) : '');
    const parts = path.split('/').filter(Boolean);
    return { parts, query };
  }

  function resolve(parts) {
    const p = parts[0] || 'home';
    if (p === 'plan') return { view: 'plan', params: parts.slice(1) };
    if (p === 'print') return { view: 'print', params: parts.slice(1) };
    if (p === 'path') return { view: 'path', params: parts.slice(1) };
    if (p === 'v') return { view: 'video', params: parts.slice(1) };
    if (V[p]) return { view: p, params: parts.slice(1) };
    return { view: 'home', params: [] };
  }

  async function render() {
    const { parts, query } = parse();
    const r = resolve(parts);
    const meta = META[r.view] || META.home;
    const title = t(meta[0]);
    const sub = t(meta[1]);
    UI.renderSide(meta[2]);
    UI.renderTabs(meta[2]);
    UI.renderTopbar(title, sub, { search: !['home', 'search', 'ask'].includes(r.view) });
    UI.renderFoot();
    const el = $('#view');
    el.innerHTML = '';
    window.scrollTo({ top: 0 });
    try {
      if (r.view === 'print') {
        if (r.params[0] === 'plan') await V.printPlan(el, { params: r.params.slice(1), query });
        else if (r.params[0] === 'path') await V.printPath(el, { params: r.params.slice(1), query });
        else el.innerHTML = `<div class="empty"><b>404</b></div>`;
        return;
      }
      await V[r.view](el, { params: r.params, query });
    } catch (err) {
      console.error(err);
      el.innerHTML = `<div class="empty"><b>${esc(t('common.tryAgain'))}</b><div class="mono small" style="margin-top:8px">${esc(err && err.message || err)}</div>
        <div class="row" style="justify-content:center;margin-top:12px"><button class="btn sm" onclick="location.reload()">${esc(t('common.tryAgain'))}</button></div></div>`;
    }
  }
  window.__rerender = render;

  /* ----------------------------------------------------------- offline */
  const Offline = (() => {
    const KEY = 'am.offline.v1';
    let state = { done: 0, total: 0, ready: false, running: false };
    try { state = Object.assign(state, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}

    function paint() {
      const chip = document.getElementById('offChip');
      const pct = state.total ? Math.round((state.done / state.total) * 100) : 0;
      if (chip) {
        chip.classList.toggle('ready', state.ready);
        chip.innerHTML = state.ready
          ? `<i></i><span>${esc(t('offline.ready'))}</span>`
          : `<i></i><span>${esc(t('offline.progress'))} ${pct}%</span>`;
      }
    }
    async function start(force) {
      if (state.running) return;
      if (state.ready && !force) return;
      state.running = true;
      try {
        if ('serviceWorker' in navigator) await navigator.serviceWorker.ready.catch(() => null);
        const list = await fetch('data/files.json', { cache: 'no-cache' }).then(r => r.json());
        const files = list.files || list;
        state.total = files.length;
        state.done = 0;
        paint();
        let i = 0, failed = 0;
        const worker = async () => {
          while (i < files.length) {
            const f = files[i++];
            try { await fetch(f, { cache: 'force-cache' }); } catch (e) { failed++; }
            state.done++;
            if (state.done % 25 === 0 || state.done === state.total) {
              paint();
              try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}
            }
          }
        };
        await Promise.all(Array.from({ length: 6 }, worker));
        state.ready = failed < files.length * 0.02;
        state.running = false;
        try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}
        paint();
        if (state.ready) UI.toast(t('toast.offlineReady'));
      } catch (e) {
        state.running = false;
        paint();
      }
    }
    function status() { return state; }
    return { start, status, paint };
  })();
  window.Offline = Offline;

  /* ---------------------------------------------------------------- boot */
  function boot() {
    initTheme();
    I18N.setLang(I18N.lang);

    document.addEventListener('click', e => {
      const a = e.target.closest('#tabbar a[href="#more"]');
      if (a) { e.preventDefault(); UI.openSheet(); }
      const sh = e.target.closest('#sheetwrap [data-close]');
      if (sh) UI.closeSheet();
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') UI.closeSheet();
      if (e.key === '/' && !/input|textarea|select/i.test(document.activeElement.tagName)) {
        const q = $('#tbq') || $('#sq') || $('#hq');
        if (q) { e.preventDefault(); q.focus(); }
      }
    });

    window.addEventListener('hashchange', render);
    render();

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('sw.js').then(() => {
        Offline.paint();
        setTimeout(() => Offline.start(false), 1200);
      }).catch(() => {});
    } else {
      Offline.paint();
    }
    window.addEventListener('online', () => Offline.paint());
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
