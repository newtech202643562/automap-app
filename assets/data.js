/* AutoMap — data layer: local dataset, instant search, solution finder, ROI. */
(function () {
  const CORE = window.AM_CORE || {};
  const VIDEOS = window.AM_VIDEOS || [];
  const VSEG = window.AM_VSEG || [];
  const VINFO = window.AM_VINFO || {};

  const videoById = new Map();
  VIDEOS.forEach(v => videoById.set(v.video_id, v));

  const segIndex = new Map();     // video_id -> {offset, count}
  VSEG.forEach(r => segIndex.set(r.id, r));
  const TOTAL_SEG = VSEG.reduce((n, r) => n + r.count, 0);

  const topics = (CORE.topics || []).slice();
  const topicBySlug = new Map(topics.map(x => [x.slug, x]));
  const plans = ((CORE.plans || {}).plans || []).slice().sort((a, b) => a.order - b.order);
  const planBySlug = new Map(plans.map(p => [p.slug, p]));
  const solutions = (CORE.solutions || []).slice();
  const paths = (CORE.paths || []).slice();
  const pathBySlug = new Map(paths.map(p => [p.slug, p]));
  const pathSteps = CORE.pathSteps || {};
  const graph = CORE.graph || { topics: [], entities: [], edges: [] };
  const coverage = CORE.coverage || {};
  const i18nCore = CORE.i18n || { topics: {}, paths: {} };

  /* ---------------------------------------------------------- names/i18n */
  function topicName(slug) {
    const x = topicBySlug.get(slug);
    if (!x) return slug || '';
    if (I18N.lang === 'en') return (i18nCore.topics[slug] || {}).name_en || x.name_ar;
    return x.name_ar;
  }
  function topicDesc(slug) {
    const x = topicBySlug.get(slug);
    if (!x) return '';
    if (I18N.lang === 'en') return (i18nCore.topics[slug] || {}).desc_en || x.desc_ar;
    return x.desc_ar;
  }
  function pathName(p) {
    if (!p) return '';
    if (I18N.lang === 'en') return (i18nCore.paths[p.slug] || {}).title_en || p.title_ar;
    return p.title_ar;
  }
  function pathGoal(p) {
    if (!p) return '';
    if (I18N.lang === 'en') return (i18nCore.paths[p.slug] || {}).goal_en || p.goal_ar;
    return p.goal_ar;
  }

  /* --------------------------------------------------------------- text */
  function norm(s) {
    return String(s || '').toLowerCase()
      .normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
      .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
      .replace(/[’'`]/g, '');
  }
  const STOP = new Set(('a an the and or of to in on at for with from by is are was were be been being it its this that these those i you he she they we me my your our their as if then than so do does did not no but about into over under can could should would will just also more most other some such only own same too very s t').split(' '));
  function tokenize(s) {
    return [...new Set(norm(s).split(/[^\p{L}\p{N}]+/u).filter(w => w.length > 1 && !STOP.has(w)))];
  }
  /* A few Arabic → English anchors so an Arabic query still reaches an English transcript. */
  const AR2EN = {
    'فيديو': 'video', 'فيديوهات': 'videos', 'ويب': 'web', 'ويب هوك': 'webhook', 'هوك': 'hook', 'خطا': 'error', 'اخطاء': 'errors',
    'بريد': 'email', 'ايميل': 'email', 'جيميل': 'gmail', 'شيت': 'sheet', 'شيتس': 'sheets', 'جدول': 'table', 'جداول': 'tables',
    'قاعده': 'database', 'بيانات': 'data', 'تقرير': 'report', 'تقارير': 'reports', 'فاتوره': 'invoice', 'فواتير': 'invoices',
    'عميل': 'customer', 'عملاء': 'customers', 'مبيعات': 'sales', 'واتساب': 'whatsapp', 'تيليجرام': 'telegram', 'سلاك': 'slack',
    'شات': 'chat', 'بوت': 'bot', 'وكيل': 'agent', 'وكلاء': 'agents', 'ذكاء': 'ai', 'اصطناعي': 'ai', 'نموذج': 'model',
    'مفكره': 'notion', 'نوشن': 'notion', 'جيت': 'git', 'جيتهاب': 'github', 'ملف': 'file', 'ملفات': 'files', 'صوره': 'image',
    'صور': 'images', 'صوت': 'audio', 'نسخ': 'transcribe', 'ترجمه': 'translate', 'بحث': 'search', 'ذاكره': 'memory',
    'مصادقه': 'auth', 'توكن': 'token', 'مفتاح': 'key', 'جدوله': 'schedule', 'وقت': 'time', 'تنبيه': 'alert', 'اشعار': 'notification',
    'مشروع': 'project', 'سيرفر': 'server', 'نشر': 'deploy', 'اختبار': 'test', 'مشكله': 'problem', 'حل': 'solution',
    'ربط': 'connect', 'تكامل': 'integration', 'تكاملات': 'integrations', 'منيو': 'menu', 'صفحه': 'page', 'موقع': 'site'
  };
  function expandTokens(toks) {
    const out = [];
    toks.forEach(tk => {
      out.push(tk);
      const en = AR2EN[tk];
      if (en) out.push(en);
    });
    return [...new Set(out)];
  }

  /* ------------------------------------------------------- index loading */
  const IX = {};             // prefix -> {token: postings}
  const shardPromises = {};
  const segPromises = {};
  function firstChar(tk) {
    const m = /^[a-z0-9]/.exec(tk);
    if (m) return m[0];
    let h = 0;
    for (let i = 0; i < tk.length; i++) h = (h * 31 + tk.charCodeAt(i)) >>> 0;
    return 'q' + (h % 64).toString(36);
  }
  function loadScript(src, target, key) {
    return new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = src; s.async = true;
      s.onload = () => res(true);
      s.onerror = () => rej(new Error('missing ' + src));
      document.head.appendChild(s);
    });
  }
  function loadShard(p) {
    if (IX[p]) return Promise.resolve(IX[p]);
    if (shardPromises[p]) return shardPromises[p];
    shardPromises[p] = loadScript('data/idx/' + p + '.js')
      .then(() => { IX[p] = (window.AM_IX || {})[p] || {}; return IX[p]; })
      .catch(() => { IX[p] = {}; return IX[p]; });
    return shardPromises[p];
  }
  function loadSeg(vid) {
    const store = window.AM_SG || {};
    if (store[vid]) return Promise.resolve(store[vid]);
    if (segPromises[vid]) return segPromises[vid];
    segPromises[vid] = loadScript('data/seg/' + vid + '.js')
      .then(() => (window.AM_SG || {})[vid] || [])
      .catch(() => []);
    return segPromises[vid];
  }
  function decode(str) {
    const out = [];
    let prev = -1;
    const parts = str.split(',');
    for (let i = 0; i < parts.length; i++) {
      prev = prev + 1 + parseInt(parts[i], 36);
      out.push(prev);
    }
    return out;
  }
  function gidInfo(gid) {
    let lo = 0, hi = VSEG.length - 1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      const r = VSEG[mid];
      if (gid < r.offset) hi = mid - 1;
      else if (gid >= r.offset + r.count) lo = mid + 1;
      else return { vid: r.id, i: gid - r.offset };
    }
    return null;
  }

  /* ------------------------------------------------------------- search */
  function searchTitles(q, limit) {
    const toks = expandTokens(tokenize(q));
    if (!toks.length) return [];
    const rows = [];
    VIDEOS.forEach(v => {
      const title = norm(v.title);
      const desc = norm(v.description || '');
      const chap = (v.chapters || []).map(c => norm(c.title)).join(' ');
      let score = 0, hit = 0;
      toks.forEach(tk => {
        const inT = title.includes(tk);
        const inC = chap.includes(tk);
        const inD = desc.includes(tk);
        if (inT || inC || inD) hit++;
        if (inT) score += 6; else if (inC) score += 3; else if (inD) score += 1;
      });
      if (!hit) return;
      if (hit === toks.length) score += 8;
      score += Math.min(4, (v.has_transcript ? 1 : 0));
      rows.push({ video: v, score, hit });
    });
    rows.sort((a, b) => b.score - a.score || (a.video.published < b.video.published ? 1 : -1));
    return rows.slice(0, limit || 24);
  }

  function searchChapters(q, limit) {
    const toks = expandTokens(tokenize(q));
    if (!toks.length) return [];
    const rows = [];
    VIDEOS.forEach(v => (v.chapters || []).forEach(c => {
      const t = norm(c.title);
      let hit = 0;
      toks.forEach(tk => { if (t.includes(tk)) hit++; });
      if (hit) rows.push({ video: v, chapter: c, score: hit * 10 + (hit === toks.length ? 5 : 0) });
    }));
    rows.sort((a, b) => b.score - a.score);
    return rows.slice(0, limit || 20);
  }

  async function searchTranscript(q, limit) {
    const toks = expandTokens(tokenize(q));
    if (!toks.length) return [];
    const prefixes = [...new Set(toks.map(firstChar))];
    await Promise.all(prefixes.map(loadShard));
    const perToken = [];
    toks.forEach(tk => {
      const shard = IX[firstChar(tk)] || {};
      let keys = [];
      if (shard[tk] != null) keys = [tk];
      else {
        const all = Object.keys(shard);
        keys = all.filter(k => k.startsWith(tk)).slice(0, 24);
      }
      if (!keys.length) return;
      const set = new Set();
      let idf = 0;
      keys.forEach(k => {
        const ids = decode(shard[k]);
        const w = Math.log(1 + TOTAL_SEG / Math.max(1, ids.length));
        if (w > idf) idf = w;
        ids.forEach(id => set.add(id));
      });
      perToken.push({ set, idf });
    });
    if (!perToken.length) return [];
    const scores = new Map(), hits = new Map();
    perToken.forEach(({ set, idf }) => {
      set.forEach(id => {
        scores.set(id, (scores.get(id) || 0) + idf);
        hits.set(id, (hits.get(id) || 0) + 1);
      });
    });
    const ranked = [...scores.entries()]
      .map(([id, s]) => ({ id, s, h: hits.get(id) }))
      .filter(r => r.h >= Math.max(1, Math.ceil(perToken.length * 0.5)))
      .sort((a, b) => b.h - a.h || b.s - a.s)
      .slice(0, limit || 30);
    return hydrate(ranked);
  }

  async function hydrate(ranked) {
    const byVid = new Map();
    ranked.forEach(r => {
      const info = gidInfo(r.id);
      if (!info) return;
      if (!byVid.has(info.vid)) byVid.set(info.vid, []);
      byVid.get(info.vid).push({ ...r, i: info.i });
    });
    const vids = [...byVid.keys()];
    await Promise.all(vids.map(loadSeg));
    const out = [];
    vids.forEach(vid => {
      const segs = (window.AM_SG || {})[vid] || [];
      const v = videoById.get(vid);
      byVid.get(vid).forEach(r => {
        const seg = segs[r.i];
        if (!seg || !v) return;
        out.push({ video: v, t: seg[0], text: seg[1], score: r.s, hits: r.h });
      });
    });
    out.sort((a, b) => b.hits - a.hits || b.score - a.score);
    return out;
  }

  async function searchAll(q) {
    const [segments] = await Promise.all([searchTranscript(q, 30)]);
    return { videos: searchTitles(q, 12), chapters: searchChapters(q, 14), segments };
  }

  /* --------------------------------------------------- solution finder */
  const AR_STOP = new Set('في من على عن الى إلى مع ان أن او أو لا ما هو هي انا أنا عايز عاوز محتاج عندي فيه فيها بي با ب بيع بتب مش مش_ بيحصل بحصل ازاي إزاي ايه إيه ده دي دا كده كدا لسه كل بعد قبل غير بين لحد لحد_ عشان علشان ممكن كان كانت يكون تكون'.split(/\s+/).filter(Boolean));
  function arTokens(s) {
    return [...new Set(norm(s).replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/)
      .filter(w => w.length > 2 && !AR_STOP.has(w)))];
  }
  function stem(w) {
    let x = w.replace(/^(وال|بال|كال|فال|لل|ال|و|ب|ك|ف|ل)/, '');
    x = x.replace(/(ها|هم|هن|كم|كن|نا|ات|ون|ين|يه|ية|ه)$/, '');
    return x.length > 2 ? x : w;
  }
  function overlapScore(qtoks, text, weight) {
    if (!text) return 0;
    const tt = arTokens(text).map(stem);
    let s = 0;
    qtoks.forEach(qt => {
      const qs = stem(qt);
      if (tt.some(x => x === qs || x === qt)) s += weight;
      else if (qs.length > 3 && tt.some(x => x.startsWith(qs) || qs.startsWith(x))) s += weight * 0.55;
    });
    return s;
  }
  function findSolutions(q) {
    const qtoks = arTokens(q);
    const enToks = tokenize(q);
    if (!qtoks.length && !enToks.length) return [];
    const rows = solutions.map(sol => {
      const plan = planBySlug.get(sol.slug);
      let score = 0;
      score += overlapScore(qtoks, sol.keywords_ar, 3.2);
      score += overlapScore(qtoks, sol.problem_ar, 1.4);
      score += overlapScore(qtoks, sol.detail_ar, 0.7);
      if (plan) {
        score += overlapScore(qtoks, plan.pain_ar, 1.1);
        score += overlapScore(qtoks, (plan.pain_quotes_ar || []).join(' '), 1.2);
        score += overlapScore(qtoks, plan.title_ar, 0.9);
      }
      if (enToks.length) {
        const hay = norm([sol.problem_ar, sol.detail_ar, sol.keywords_ar, plan ? plan.title_en + ' ' + plan.pain_en : '',
          (sol.videos || []).map(v => v.matched || '').join(' ')].join(' '));
        enToks.forEach(tk => { if (hay.includes(tk)) score += 1.6; });
      }
      return { sol, plan, score };
    }).filter(r => r.score > 0.9);
    rows.sort((a, b) => b.score - a.score);
    const top = rows.slice(0, 3);
    const max = top.length ? top[0].score : 1;
    return top.map(r => ({ ...r, pct: Math.round(Math.min(100, (r.score / max) * 96) + 4) }));
  }

  /* ---------------------------------------------------------------- roi */
  function roi(input) {
    const tasks = Math.max(0, +input.tasksPerMonth || 0);
    const minutes = Math.max(0, +input.minutesPerTask || 0);
    const hourly = Math.max(0, +input.hourlyCost || 0);
    const build = Math.max(0, +input.automationCost || 0);
    const run = Math.max(0, +input.monthlyRunCost || 0);
    const rate = Math.min(1, Math.max(0, +input.savingRate || 0));
    const monthlyHours = (tasks * minutes) / 60;
    const monthlyLabor = monthlyHours * hourly;
    const monthlySaving = monthlyLabor * rate;
    const netMonthly = monthlySaving - run;
    const paybackMonths = netMonthly > 0 ? build / netMonthly : null;
    const year1Net = netMonthly * 12 - build;
    let verdict = 'roi.verdictBad';
    if (paybackMonths != null && paybackMonths <= 6) verdict = 'roi.verdictGood';
    else if (paybackMonths != null && paybackMonths <= 13) verdict = 'roi.verdictOk';
    return {
      input: { tasks, minutes, hourly, build, run, rate },
      monthlyHours, monthlyLabor, monthlySaving, netMonthly, paybackMonths, year1Net, verdict,
    };
  }

  /* ------------------------------------------------------- misc helpers */
  function pathInfo(slug) {
    const p = pathBySlug.get(slug);
    const steps = (pathSteps[slug] || []).slice().sort((a, b) => a.position - b.position);
    return { ...p, steps };
  }
  function planSteps(slug) {
    const p = planBySlug.get(slug);
    return p ? p.steps : [];
  }
  function plansForVideo(vid) {
    const out = [];
    plans.forEach(p => p.steps.forEach(s => {
      if (s.evidence && s.evidence.video_id === vid) out.push({ plan: p, step: s });
    }));
    return out;
  }
  function pathsForVideo(vid) {
    return paths.filter(p => (pathSteps[p.slug] || []).some(s => s.video_id === vid));
  }
  function totalDuration(vids) {
    return vids.reduce((n, v) => n + (+v.duration || 0), 0);
  }

  window.DS = {
    core: CORE, videos: VIDEOS, videoById, topics, topicBySlug, plans, planBySlug,
    solutions, paths, pathBySlug, pathSteps, graph, coverage, i18nCore,
    topicName, topicDesc, pathName, pathGoal, pathInfo, planSteps, plansForVideo, pathsForVideo,
    tokenize, norm, expandTokens, firstChar,
    searchAll, searchTitles, searchChapters, searchTranscript,
    findSolutions, roi, loadSeg, loadShard, IX,
    stats: CORE.stats || {}, totalDuration, segIndex, VINFO, VSEG, TOTAL_SEG,
    videoInfo: vid => VINFO[vid] || {},
  };

  /* ------------------------------------------------------------- store */
  const KEY = 'am.v1';
  const defaults = () => ({ theme: null, videos: {}, steps: {}, saved: { videos: [], plans: [], solutions: [] }, last: null, history: [] });
  let state = null;
  function read() {
    if (state) return state;
    try { state = Object.assign(defaults(), JSON.parse(localStorage.getItem(KEY) || '{}')); }
    catch (e) { state = defaults(); }
    if (!state.saved) state.saved = { videos: [], plans: [], solutions: [] };
    return state;
  }
  function write() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}
  }
  const Store = {
    get: read,
    setTheme(th) { read().theme = th; write(); },
    setVideoDone(id, done) {
      const s = read();
      if (done) s.videos[id] = Date.now(); else delete s.videos[id];
      write();
    },
    isVideoDone: id => !!read().videos[id],
    setStepDone(slug, n, done) {
      const s = read();
      if (!s.steps[slug]) s.steps[slug] = {};
      if (done) s.steps[slug][n] = Date.now(); else delete s.steps[slug][n];
      write();
    },
    isStepDone: (slug, n) => !!(read().steps[slug] || {})[n],
    planDone(slug) { return Object.keys(read().steps[slug] || {}).length; },
    toggleSave(kind, id) {
      const s = read();
      const arr = s.saved[kind] || (s.saved[kind] = []);
      const i = arr.indexOf(id);
      if (i >= 0) { arr.splice(i, 1); write(); return false; }
      arr.unshift(id); write(); return true;
    },
    isSaved: (kind, id) => (read().saved[kind] || []).includes(id),
    saved: kind => read().saved[kind] || [],
    touch(vid, t) {
      const s = read();
      const rec = { id: vid, t: Math.round(t || 0), at: Date.now() };
      s.last = rec;
      s.history = [rec, ...(s.history || []).filter(x => x.id !== vid)].slice(0, 12);
      write();
    },
    last: () => read().last,
    history: () => read().history || [],
    clearAll() { state = defaults(); write(); },
  };
  window.Store = Store;
})();
