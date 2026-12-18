/* AutoMap — views: home, search, ask, solutions, library, video page. */
(function () {
  const { $, $$, esc, ts, fmtDur, fmtDate, icon, poster, highlight } = UI;

  const topicChips = (active, hrefBase) => DS.topics.map(x =>
    `<a class="chip ${x.slug === active ? 'on' : ''}" href="${hrefBase}${esc(x.slug)}">${esc(DS.topicName(x.slug))} <span class="faint">${fmtNum(x.video_count)}</span></a>`
  ).join('');

  /* ------------------------------------------------------------------ home */
  async function home(el) {
    const s = DS.stats;
    const last = Store.last();
    const lastV = last && DS.videoById.get(last.id);
    const latest = DS.videos.slice().sort((a, b) => (a.published < b.published ? 1 : -1)).slice(0, 6);
    const feat = DS.paths.slice(0, 3);
    const savedCount = Store.saved('videos').length + Store.saved('plans').length + Store.saved('solutions').length;
    const doneCount = Object.keys(Store.get().videos || {}).length;

    el.innerHTML = `
      <section class="card hero">
        <h1>${esc(t('home.hero.t'))}</h1>
        <p>${esc(I18N.lang === 'en' ? t('home.hero.p.en') : t('home.hero.p'))}</p>
        <form class="searchbox" id="hform" role="search">
          <div class="sb-in">${icon('search')}
            <input type="search" id="hq" placeholder="${esc(t('home.search.ph'))}" autocomplete="off" aria-label="${esc(t('search.ph'))}">
          </div>
          <button class="btn" type="submit">${icon('search')} ${esc(t('common.search'))}</button>
        </form>
        <div class="quick">
          <span class="faint small" style="align-self:center">${esc(t('home.try'))}</span>
          ${['webhook', 'AI agent', 'google sheets', 'error handling', 'RAG'].map(q => `<a class="chip" href="#/search?q=${encodeURIComponent(q)}">${esc(q)}</a>`).join('')}
          <a class="chip acc" href="#/ask">${icon('sparkles')} ${esc(t('home.ask.t'))}</a>
        </div>
      </section>

      <div class="grid g4" style="margin-top:14px">
        <div class="kpi"><span>${esc(t('home.stats.videos'))}</span><b>${fmtNum(s.videos)}</b><small>${fmtNum(s.with_transcript)} ${esc(t('videos.hasTranscript'))}</small></div>
        <div class="kpi"><span>${esc(t('home.stats.segments'))}</span><b>${fmtNum(s.transcript_segments)}</b><small>${esc(t('common.words'))} ${fmtNum(s.transcript_words)}</small></div>
        <div class="kpi"><span>${esc(t('home.stats.timestamps'))}</span><b>${fmtNum(s.timestamps)}</b><small>${fmtNum(s.videos_with_chapters)} ${esc(t('common.video'))}</small></div>
        <div class="kpi"><span>${esc(t('home.stats.plans'))}</span><b>${fmtNum(DS.plans.length)}</b><small>${fmtNum(DS.topics.length)} ${esc(t('common.topic'))} · ${fmtNum(DS.paths.length)} ${esc(t('common.path'))}</small></div>
      </div>

      ${lastV ? `<div class="card" style="margin-top:14px">
        <div class="card-h"><h2>${esc(t('home.continue'))}</h2><span class="pill">${esc(t('home.continueAt'))} ${ts(last.t)}</span></div>
        ${UI.videoRow(lastV, { t: last.t, html: esc(lastV.title) })}
        <div class="row" style="margin-top:8px">
          <a class="btn sm" href="#/v/${esc(lastV.video_id)}/${last.t}">${icon('play')} ${esc(t('home.continue'))}</a>
          <span class="faint small">${esc(fmtDate(new Date(last.at).toISOString().slice(0, 10)))}</span>
        </div>
      </div>` : ''}

      <div class="grid g2" style="margin-top:14px">
        <div class="card">
          <div class="card-h"><h2>${esc(t('home.paths'))}</h2><a class="chip" href="#/paths">${esc(t('common.viewAll'))}</a></div>
          <div class="stack" style="gap:10px">
            ${feat.map(p => {
              const steps = DS.pathSteps[p.slug] || [];
              const done = steps.filter(x => Store.isVideoDone(x.video_id)).length;
              return `<a href="#/path/${esc(p.slug)}" style="text-decoration:none;color:inherit">
                <div class="row" style="justify-content:space-between"><b style="font-size:14px">${esc(DS.pathName(p))}</b><span class="faint small">${done}/${steps.length}</span></div>
                <div class="muted small" style="margin:2px 0 6px">${esc(DS.pathGoal(p))}</div>
                ${UI.progressBar(done, steps.length)}
              </a>`;
            }).join('')}
          </div>
        </div>
        <div class="card">
          <div class="card-h"><h2>${esc(t('home.quick'))}</h2></div>
          <div class="stack" style="gap:8px">
            <a class="qa" href="#/solutions">${icon('sparkles')}<span><b>${esc(t('home.q.solutions'))}</b><span>${esc(t('home.q.solutions.d'))}</span></span></a>
            <a class="qa" href="#/plans">${icon('plans')}<span><b>${esc(t('home.q.plans'))}</b><span>${esc(t('home.q.plans.d'))}</span></span></a>
            <a class="qa" href="#/map">${icon('map')}<span><b>${esc(t('home.q.map'))}</b><span>${esc(t('home.q.map.d'))}</span></span></a>
            <a class="qa" href="#/roi">${icon('roi')}<span><b>${esc(t('home.q.roi'))}</b><span>${esc(t('home.q.roi.d'))}</span></span></a>
          </div>
          ${doneCount || savedCount ? `<p class="note">${fmtNum(doneCount)} ${esc(t('common.video'))} ${esc(t('common.done'))} · ${fmtNum(savedCount)} ${esc(t('common.saved'))}</p>` : ''}
        </div>
      </div>

      <div class="card" style="margin-top:14px">
        <div class="card-h"><h2>${esc(t('home.latest'))}</h2><a class="chip" href="#/videos">${esc(t('common.viewAll'))}</a></div>
        <div class="list">${latest.map(v => UI.videoRow(v)).join('')}</div>
      </div>`;

    const form = $('#hform');
    form.addEventListener('submit', e => {
      e.preventDefault();
      const q = $('#hq').value.trim();
      if (q) location.hash = '#/search?q=' + encodeURIComponent(q);
    });
    $('#hq').focus({ preventScroll: true });
  }

  /* ---------------------------------------------------------------- search */
  async function search(el, ctx) {
    const q0 = (ctx.query.get('q') || '').trim();
    let type = ctx.query.get('type') || 'all';
    el.innerHTML = `
      <div class="card">
        <div class="searchbox" style="margin-top:0">
          <div class="sb-in">${icon('search')}
            <input type="search" id="sq" value="${esc(q0)}" placeholder="${esc(t('search.ph'))}" autocomplete="off" aria-label="${esc(t('search.ph'))}">
          </div>
          <a class="btn ghost" href="#/ask" style="height:52px;border-radius:14px">${icon('sparkles')} ${esc(t('home.ask.t'))}</a>
        </div>
        <div class="row" style="margin-top:10px" id="sfilter">
          ${['all', 'videos', 'chapters', 'segments'].map(k => `<button class="chip btn ${type === k ? 'on' : ''}" data-type="${k}">${esc(t(k === 'all' ? 'search.all' : k === 'videos' ? 'search.titles' : k === 'chapters' ? 'search.chapters' : 'search.transcript'))}</button>`).join('')}
        </div>
      </div>
      <div id="res" style="margin-top:14px"></div>`;
    const input = $('#sq'), res = $('#res');
    if (q0) input.value = q0;

    let seq = 0;
    async function run(q) {
      const mine = ++seq;
      if (!q.trim()) {
        res.innerHTML = `<div class="card"><p class="muted">${esc(t('search.hint'))}</p>
          <div class="row" style="margin-top:8px">${['webhook', 'AI agent', 'n8n cloud', 'sub-workflow', 'google sheets', 'error handling'].map(x => `<a class="chip" href="#/search?q=${encodeURIComponent(x)}">${esc(x)}</a>`).join('')}</div></div>`;
        return;
      }
      res.innerHTML = `<div class="card"><p class="muted">${esc(t('common.loading'))}</p></div>`;
      const out = await DS.searchAll(q);
      if (mine !== seq) return;
      const toks = DS.expandTokens(DS.tokenize(q));
      const total = out.videos.length + out.chapters.length + out.segments.length;
      if (!total) {
        res.innerHTML = `<div class="empty"><b>${esc(t('search.empty.t'))} «${esc(q)}»</b>${esc(t('search.empty.d'))}
          <div class="row" style="justify-content:center;margin-top:12px"><a class="btn sm ghost" href="#/solutions">${icon('sparkles')} ${esc(t('sol.t'))}</a></div></div>`;
        return;
      }
      const showV = type === 'all' || type === 'videos';
      const showC = type === 'all' || type === 'chapters';
      const showS = type === 'all' || type === 'segments';
      res.innerHTML = `
        ${showV && out.videos.length ? `<div class="card" style="margin-bottom:12px">
          <div class="card-h"><h2>${esc(t('search.titles'))}</h2><span class="pill">${fmtNum(out.videos.length)}</span></div>
          <div class="list">${out.videos.map(r => UI.videoRow(r.video, { html: highlight(r.video.title, toks) })).join('')}</div>
        </div>` : ''}
        ${showC && out.chapters.length ? `<div class="card" style="margin-bottom:12px">
          <div class="card-h"><h2>${esc(t('search.chapters'))}</h2><span class="pill">${fmtNum(out.chapters.length)}</span></div>
          <div class="list">${out.chapters.map(r => `<a class="vrow" href="#/v/${esc(r.video.video_id)}/${r.chapter.t}">
            <span class="thumb"><img src="${poster(r.video.video_id, r.chapter.t)}" alt="" loading="lazy"></span>
            <span class="body"><span class="t">${highlight(r.chapter.title, toks)}</span>
              <span class="m"><span class="ts-badge">${ts(r.chapter.t)}</span><span>${esc(r.video.title)}</span></span></span></a>`).join('')}</div>
        </div>` : ''}
        ${showS && out.segments.length ? `<div class="card">
          <div class="card-h"><h2>${esc(t('search.transcript'))}</h2><span class="pill">${fmtNum(out.segments.length)}</span></div>
          <div class="list">${out.segments.map(r => `<a class="vrow" href="#/v/${esc(r.video.video_id)}/${r.t}">
            <span class="thumb"><img src="${poster(r.video.video_id, r.t)}" alt="" loading="lazy"></span>
            <span class="body"><span class="t">${esc(r.video.title)}</span>
              <span class="m"><span class="ts-badge">${ts(r.t)}</span><span>${esc(DS.topicName(r.video.primary_topic))}</span></span>
              <span class="snip">${highlight(r.text, toks)}</span></span></a>`).join('')}</div>
          <p class="note">${esc(t('search.hint'))}</p>
        </div>` : ''}`;
    }

    let timer;
    input.addEventListener('input', () => {
      const q = input.value;
      clearTimeout(timer);
      timer = setTimeout(() => {
        const h = '#/search?q=' + encodeURIComponent(q) + (type !== 'all' ? '&type=' + type : '');
        history.replaceState(null, '', h);
        run(q);
      }, 220);
    });
    $('#sfilter').addEventListener('click', e => {
      const b = e.target.closest('[data-type]');
      if (!b) return;
      type = b.dataset.type;
      $$('#sfilter .chip').forEach(c => c.classList.toggle('on', c === b));
      const h = '#/search?q=' + encodeURIComponent(input.value) + (type !== 'all' ? '&type=' + type : '');
      history.replaceState(null, '', h);
      run(input.value);
    });
    run(q0);
    if (!q0) input.focus({ preventScroll: true });
  }

  /* ------------------------------------------------------------------- ask */
  async function ask(el, ctx) {
    const q0 = (ctx.query.get('q') || '').trim();
    el.innerHTML = `
      <div class="card">
        <div class="card-h"><h2>${esc(t('search.askTitle'))}</h2><span class="pill">${esc(t('common.optional'))}</span></div>
        <form id="aform" class="searchbox" style="margin-top:0">
          <div class="sb-in">${icon('sparkles')}
            <input type="search" id="aq" value="${esc(q0)}" placeholder="${esc(t('search.askPh'))}" autocomplete="off">
          </div>
          <button class="btn" type="submit">${esc(t('search.askBtn'))}</button>
        </form>
        <p class="note">${esc(t('search.askHint'))}</p>
      </div>
      <div id="ares" style="margin-top:14px"></div>`;
    const res = $('#ares');
    async function run(q) {
      if (!q.trim()) { res.innerHTML = ''; return; }
      res.innerHTML = `<div class="card"><p class="muted">${esc(t('common.loading'))}</p></div>`;
      const rows = await DS.searchTranscript(q, 12);
      if (!rows.length) {
        res.innerHTML = `<div class="empty"><b>${esc(t('search.empty.t'))} «${esc(q)}»</b>${esc(t('search.empty.d'))}</div>`;
        return;
      }
      const toks = DS.expandTokens(DS.tokenize(q));
      res.innerHTML = `<div class="card">
        <div class="card-h"><h2>${esc(t('search.best'))}</h2><span class="pill">${fmtNum(rows.length)}</span></div>
        <div class="list">${rows.map((r, i) => `<a class="vrow" href="#/v/${esc(r.video.video_id)}/${r.t}">
          <span class="thumb"><img src="${poster(r.video.video_id, r.t)}" alt="" loading="lazy"></span>
          <span class="body">
            <span class="m"><span class="ts-badge">${ts(r.t)}</span><span>${esc(r.video.title)}</span></span>
            <span class="snip" style="-webkit-line-clamp:4;margin-top:6px;color:var(--text)">${highlight(r.text, toks)}</span>
          </span></a>`).join('')}</div>
        <p class="note">${esc(t('search.askHint'))}</p>
      </div>`;
    }
    $('#aform').addEventListener('submit', e => {
      e.preventDefault();
      const q = $('#aq').value.trim();
      if (q) { history.replaceState(null, '', '#/ask?q=' + encodeURIComponent(q)); run(q); }
    });
    if (q0) run(q0); else $('#aq').focus({ preventScroll: true });
  }

  /* ------------------------------------------------------------- solutions */
  async function solutions(el) {
    const examples = ['sol.examples'].length ? [t('sol.examples')] : [];
    el.innerHTML = `
      <div class="card">
        <label class="fld"><span>${esc(t('sol.label'))}</span>
          <textarea id="pq" placeholder="${esc(t('sol.ph'))}"></textarea>
        </label>
        <div class="row">
          <button class="btn" id="pgo">${icon('sparkles')} ${esc(t('sol.btn'))}</button>
          <span class="faint small">${esc(t('sol.try'))}</span>
        </div>
        <div class="row" style="margin-top:8px" id="pex">
          ${['العملاء المحتملين بيسيبوا رسالة ومحدش بيتابعهم', 'الفواتير بتتأخر ومحدش فاكر يتابع', 'محتاج أرد على الإيميلات في دقايق بدل أيام', 'التقارير الأسبوعية بتاخد يوم كامل', 'مش عارف الأتمتة وقعت امتى غير لما العميل يشتكي'].map(x => `<button class="chip btn" data-ex="${esc(x)}">${esc(x)}</button>`).join('')}
        </div>
      </div>
      <div id="pout" style="margin-top:14px"></div>`;
    const out = $('#pout');
    function run() {
      const q = $('#pq').value.trim();
      if (!q) { $('#pq').focus(); return; }
      const rows = DS.findSolutions(q);
      if (!rows.length) {
        out.innerHTML = `<div class="empty"><b>${esc(t('sol.empty'))}</b>
          <div class="row" style="justify-content:center;margin-top:12px"><a class="btn sm ghost" href="#/search?q=${encodeURIComponent(q)}">${icon('search')} ${esc(t('common.search'))}</a></div></div>`;
        return;
      }
      out.innerHTML = rows.map((r, i) => {
        const plan = r.plan;
        const sol = r.sol;
        return `<div class="card" style="margin-bottom:12px">
          <div class="card-h">
            <span class="pill">${i === 0 ? esc(t('sol.best')) : esc(t('sol.near'))}</span>
            <h2>${esc(plan ? L(plan, 'title') : sol.problem_ar)}</h2>
            <span class="pill">${esc(t('sol.match'))} ${r.pct}%</span>
          </div>
          <p class="muted">${esc(plan ? L(plan, 'pain') : sol.problem_ar)}</p>
          <div class="bar acc" style="margin:6px 0 12px"><i style="width:${r.pct}%"></i></div>
          <div class="row">
            ${plan ? `<a class="btn sm" href="#/plan/${esc(plan.slug)}">${esc(t('sol.openPlan'))}</a>` : ''}
            <span class="chip">${esc(t('common.level'))}: ${esc(t('common.' + (plan ? plan.difficulty : 'intermediate')))}</span>
            ${plan ? `<span class="chip">${plan.steps.length} ${esc(t('plans.steps_count'))}</span>` : ''}
            <span class="chip">${fmtNum(sol.video_count)} ${esc(t('common.video'))}</span>
            <button class="chip btn" data-save="${esc(sol.slug)}">${icon('saved')} ${esc(Store.isSaved('solutions', sol.slug) ? t('common.saved') : t('common.save'))}</button>
          </div>
          <div style="margin-top:12px" class="list">
            ${(sol.videos || []).slice(0, 4).map(v => {
              const vid = DS.videoById.get(v.video_id);
              return vid ? UI.videoRow(vid) : '';
            }).join('')}
          </div>
        </div>`;
      }).join('') + `<p class="note">${esc(t('sol.note'))}</p>`;
      out.querySelectorAll('[data-save]').forEach(b => b.addEventListener('click', () => {
        const on = Store.toggleSave('solutions', b.dataset.save);
        b.innerHTML = `${icon('saved')} ${esc(on ? t('common.saved') : t('common.save'))}`;
        UI.toast(on ? t('toast.saved') : t('toast.removed'));
      }));
    }
    $('#pgo').addEventListener('click', run);
    $('#pex').addEventListener('click', e => {
      const b = e.target.closest('[data-ex]');
      if (b) { $('#pq').value = b.dataset.ex; run(); }
    });
  }

  /* -------------------------------------------------------------- library */
  async function videos(el, ctx) {
    const st = {
      topic: ctx.query.get('topic') || '',
      level: ctx.query.get('level') || '',
      sort: ctx.query.get('sort') || 'new',
      q: ctx.query.get('q') || '',
      tr: ctx.query.get('tr') || '',
      entity: ctx.query.get('entity') || '',
      limit: 48,
    };
    el.innerHTML = `
      <div class="card">
        <div class="row" style="gap:10px">
          <div style="flex:1;min-width:200px"><input type="search" id="vq" value="${esc(st.q)}" placeholder="${esc(t('search.ph'))}"></div>
          <select id="vt" style="width:auto;min-width:150px">
            <option value="">${esc(t('videos.allTopics'))}</option>
            ${DS.topics.map(x => `<option value="${esc(x.slug)}" ${x.slug === st.topic ? 'selected' : ''}>${esc(DS.topicName(x.slug))}</option>`).join('')}
          </select>
          <select id="vl" style="width:auto;min-width:130px">
            <option value="">${esc(t('videos.allLevels'))}</option>
            ${['beginner', 'intermediate', 'advanced'].map(l => `<option value="${l}" ${l === st.level ? 'selected' : ''}>${esc(t('common.' + l))}</option>`).join('')}
          </select>
          <select id="vs" style="width:auto;min-width:120px">
            ${[['new', 'videos.sortNew'], ['old', 'videos.sortOld'], ['long', 'videos.sortLong'], ['short', 'videos.sortShort']].map(([k, key]) => `<option value="${k}" ${k === st.sort ? 'selected' : ''}>${esc(t(key))}</option>`).join('')}
          </select>
        </div>
        ${st.entity ? `<div class="row" style="margin-top:10px"><span class="chip on">${esc(st.entity)}</span><a class="chip" href="#/videos">${icon('x')} ${esc(t('common.clear'))}</a></div>` : ''}
      </div>
      <div class="row" style="margin:12px 0 4px" id="vcount"></div>
      <div class="card"><div class="list" id="vlist"></div></div>`;

    function rows() {
      let out = DS.videos.slice();
      if (st.topic) out = out.filter(v => v.primary_topic === st.topic);
      if (st.level) out = out.filter(v => v.level === st.level);
      if (st.tr === '1') out = out.filter(v => v.has_transcript);
      if (st.entity) out = out.filter(v => {
        const info = DS.videoInfo(v.video_id);
        return (info.e || []).some(e => e[0] === st.entity) || (v.title || '').toLowerCase().includes(st.entity.toLowerCase());
      });
      if (st.q) {
        const toks = DS.expandTokens(DS.tokenize(st.q));
        out = out.filter(v => {
          const hay = DS.norm(v.title + ' ' + (v.description || '') + ' ' + (v.chapters || []).map(c => c.title).join(' '));
          return toks.every(tk => hay.includes(tk));
        });
      }
      const cmp = {
        new: (a, b) => (a.published < b.published ? 1 : -1),
        old: (a, b) => (a.published > b.published ? 1 : -1),
        long: (a, b) => (b.duration || 0) - (a.duration || 0),
        short: (a, b) => (a.duration || 0) - (b.duration || 0),
      }[st.sort];
      return out.sort(cmp);
    }
    function paint() {
      const all = rows();
      const shown = all.slice(0, st.limit);
      $('#vcount').innerHTML = `<span class="pill">${fmtNum(all.length)} ${esc(t('videos.count'))}</span>
        ${all.length > shown.length ? `<button class="chip btn" id="more">${esc(t('search.more'))}</button>` : ''}`;
      $('#vlist').innerHTML = shown.length ? shown.map(v => UI.videoRow(v)).join('') : `<div class="empty"><b>${esc(t('common.noResults'))}</b></div>`;
      const more = $('#more');
      if (more) more.onclick = () => { st.limit += 48; paint(); };
    }
    const sync = () => {
      const p = new URLSearchParams();
      if (st.q) p.set('q', st.q);
      if (st.topic) p.set('topic', st.topic);
      if (st.level) p.set('level', st.level);
      if (st.sort !== 'new') p.set('sort', st.sort);
      if (st.entity) p.set('entity', st.entity);
      if (st.tr) p.set('tr', st.tr);
      history.replaceState(null, '', '#/videos' + (p.toString() ? '?' + p : ''));
    };
    let timer;
    $('#vq').addEventListener('input', e => {
      clearTimeout(timer);
      timer = setTimeout(() => { st.q = e.target.value.trim(); st.limit = 48; sync(); paint(); }, 220);
    });
    $('#vt').addEventListener('change', e => { st.topic = e.target.value; st.limit = 48; sync(); paint(); });
    $('#vl').addEventListener('change', e => { st.level = e.target.value; st.limit = 48; sync(); paint(); });
    $('#vs').addEventListener('change', e => { st.sort = e.target.value; sync(); paint(); });
    paint();
  }

  /* ------------------------------------------------------------ video page */
  async function video(el, ctx) {
    const id = ctx.params[0];
    const startAt = ctx.params[1] != null ? parseInt(ctx.params[1], 10) : null;
    const v = DS.videoById.get(id);
    if (!v) { el.innerHTML = `<div class="empty"><b>404</b></div>`; return; }
    const info = DS.videoInfo(id);
    const planHits = DS.plansForVideo(id);
    const pathHits = DS.pathsForVideo(id);
    const related = (info.r || []).map(x => DS.videoById.get(x)).filter(Boolean);
    const done = Store.isVideoDone(id);
    const saved = Store.isSaved('videos', id);

    el.innerHTML = `
      <a class="chip" href="#/videos" style="margin-bottom:12px">${icon('arrow')} ${esc(t('videos.t'))}</a>
      <div class="vhead">
        <div>
          <div class="card" style="padding:14px">
            <div class="player" id="player">
              <img src="${poster(id, startAt != null ? startAt : 0, true)}" alt="">
              <button class="play" id="playBtn" aria-label="${esc(t('common.watch'))}"><span>${icon('play')}</span></button>
            </div>
            <div class="row" style="margin-top:10px">
              <button class="btn sm ${done ? 'ghost' : ''}" id="doneBtn">${icon('check')} ${esc(done ? t('common.done') : t('common.markDone'))}</button>
              <button class="btn sm ghost" id="saveBtn">${icon('saved')} ${esc(saved ? t('common.saved') : t('common.save'))}</button>
              <button class="btn sm ghost" id="shareBtn">${icon('link')} ${esc(t('common.copyLink'))}</button>
              <a class="btn sm ghost" href="https://www.youtube.com/watch?v=${esc(id)}${startAt != null ? '&t=' + startAt + 's' : ''}" target="_blank" rel="noopener">${esc(t('videos.open'))} ↗</a>
            </div>
          </div>
          <div style="margin-top:14px">
            <h1 style="font-size:22px;margin-bottom:8px">${esc(v.title)}</h1>
            <div class="row" style="margin-bottom:10px">
              ${v.primary_topic ? `<a class="chip acc" href="#/videos?topic=${esc(v.primary_topic)}">${esc(DS.topicName(v.primary_topic))}</a>` : ''}
              <span class="chip">${esc(t('common.' + (v.level || 'intermediate')))}</span>
              <span class="chip">${icon('clock')} ${esc(fmtDur(v.duration))}</span>
              <span class="chip">${esc(fmtDate(v.published))}</span>
              ${v.has_transcript ? `<span class="chip">${fmtNum(v.transcript_words)} ${esc(t('common.words'))}</span>` : ''}
            </div>
            ${(info.e || []).length ? `<div class="row" style="margin-bottom:10px">${info.e.map(([name, n]) => `<a class="chip" href="#/videos?entity=${encodeURIComponent(name)}">${esc(name)} <span class="faint">${fmtNum(n)}</span></a>`).join('')}</div>` : ''}
            <p class="muted" style="font-size:13.5px">${esc((v.description || '').replace(/https?:\/\/\S+/g, '').replace(/\s+/g, ' ').trim()).slice(0, 420)}</p>
          </div>
        </div>

        <div class="stack">
          <div class="card pad-sm">
            <div class="card-h"><h2>${esc(t('common.chapters'))}</h2><span class="pill">${fmtNum((v.chapters || []).length)}</span></div>
            <ul class="tl">${(v.chapters || []).length ? v.chapters.map(c => `<li><a class="ts" href="#/v/${esc(id)}/${c.t}" data-jump="${c.t}">${ts(c.t)}</a><span class="tx">${esc(c.title)}</span></li>`).join('')
              : `<li class="muted">${esc(t('videos.noTranscriptNote'))}</li>`}</ul>
            <p class="note">${esc(t('videos.chaptersNote'))}</p>
          </div>

          ${planHits.length ? `<div class="card pad-sm">
            <div class="card-h"><h2>${esc(t('videos.inPlans'))}</h2><span class="pill">${fmtNum(planHits.length)}</span></div>
            <div class="stack" style="gap:6px">
              ${planHits.slice(0, 6).map(h => `<a href="#/plan/${esc(h.plan.slug)}/${h.step.n}" style="font-size:13px">${esc(L(h.plan, 'title'))} <span class="faint">· ${esc(t('common.step'))} ${h.step.n}</span></a>`).join('')}
            </div></div>` : ''}

          ${pathHits.length ? `<div class="card pad-sm">
            <div class="card-h"><h2>${esc(t('videos.inPaths'))}</h2></div>
            <div class="stack" style="gap:6px">${pathHits.map(p => `<a href="#/path/${esc(p.slug)}" style="font-size:13px">${esc(DS.pathName(p))}</a>`).join('')}</div>
          </div>` : ''}

          ${related.length ? `<div class="card pad-sm">
            <div class="card-h"><h2>${esc(t('videos.related'))}</h2></div>
            <div class="list">${related.slice(0, 4).map(r => UI.videoRow(r)).join('')}</div>
          </div>` : ''}
        </div>
      </div>

      <div class="card" style="margin-top:14px">
        <div class="card-h"><h2>${esc(t('videos.transcript'))}</h2>
          <input type="search" id="tq" placeholder="${esc(t('search.inTranscript'))}" style="max-width:260px">
          <span class="pill" id="tcount"></span></div>
        <ul class="tl transcript" id="tr"></ul>
      </div>`;

    /* player facade -> youtube embed */
    $('#playBtn').addEventListener('click', () => {
      const t = startAt || 0;
      $('#player').innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?start=${t}&autoplay=1&rel=0" title="${esc(v.title)}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; picture-in-picture" allowfullscreen loading="lazy"></iframe>`;
      Store.touch(id, t);
    });

    $('#doneBtn').addEventListener('click', () => {
      const now = !Store.isVideoDone(id);
      Store.setVideoDone(id, now);
      $('#doneBtn').innerHTML = `${icon('check')} ${esc(now ? t('common.done') : t('common.markDone'))}`;
      $('#doneBtn').classList.toggle('ghost', !now);
      UI.toast(now ? t('toast.done') : t('toast.undone'));
    });
    $('#saveBtn').addEventListener('click', () => {
      const on = Store.toggleSave('videos', id);
      $('#saveBtn').innerHTML = `${icon('saved')} ${esc(on ? t('common.saved') : t('common.save'))}`;
      UI.toast(on ? t('toast.saved') : t('toast.removed'));
    });
    $('#shareBtn').addEventListener('click', () => {
      UI.copyLink(UI.absLink('#/v/' + id + (startAt != null ? '/' + startAt : '')));
    });

    /* transcript */
    const trBox = $('#tr'), tq = $('#tq'), tcount = $('#tcount');
    let segs = [];
    const renderTr = (filter) => {
      const toks = filter ? DS.expandTokens(DS.tokenize(filter)) : [];
      const list = toks.length ? segs.filter(s => { const n = DS.norm(s[1]); return toks.some(tk => n.includes(tk)); }) : segs;
      tcount.textContent = fmtNum(list.length) + ' ' + t('common.of') + ' ' + fmtNum(segs.length);
      const focusIdx = startAt != null ? segs.findIndex(s => s[0] >= startAt) : -1;
      trBox.innerHTML = list.map(s => {
        const hit = focusIdx >= 0 && s[0] === segs[focusIdx][0];
        return `<li class="${hit ? 'hit' : ''}" data-t="${s[0]}"><a class="ts" href="#/v/${esc(id)}/${s[0]}" data-jump="${s[0]}">${ts(s[0])}</a><span class="tx ${toks.length && !toks.some(tk => DS.norm(s[1]).includes(tk)) ? 'dim' : ''}">${highlight(s[1], toks)}</span></li>`;
      }).join('') || `<li class="muted">${esc(t('videos.noTranscriptNote'))}</li>`;
      if (focusIdx >= 0 && !toks.length) {
        const node = trBox.querySelector('.hit');
        if (node) node.scrollIntoView({ block: 'center' });
      }
    };
    segs = await DS.loadSeg(id);
    renderTr('');
    let timer;
    tq.addEventListener('input', e => { clearTimeout(timer); timer = setTimeout(() => renderTr(e.target.value.trim()), 180); });

    /* clicking a timestamp jumps the player and remembers the spot */
    el.addEventListener('click', e => {
      const a = e.target.closest('[data-jump]');
      if (!a) return;
      const t = +a.dataset.jump;
      e.preventDefault();
      Store.touch(id, t);
      history.replaceState(null, '', '#/v/' + id + '/' + t);
      const player = $('#player');
      player.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?start=${t}&autoplay=1&rel=0" title="${esc(v.title)}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; picture-in-picture" allowfullscreen loading="lazy"></iframe>`;
      player.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
    if (startAt != null) Store.touch(id, startAt);
  }

  window.VIEWS = { home, search, ask, solutions, videos, video };
  window.topicChips = topicChips;
})();
