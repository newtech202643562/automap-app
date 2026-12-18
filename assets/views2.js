/* AutoMap — views: plans, paths, comparison, print sheets, map, intel, ROI, saved. */
(function () {
  const { $, $$, esc, ts, fmtDur, fmtDate, icon, poster, highlight } = UI;
  const L = (row, base) => I18N.L(row, base);

  /* ----------------------------------------------------------------- plans */
  async function plans(el) {
    el.innerHTML = `
      <div class="row" style="margin-bottom:12px">
        <span class="pill">${fmtNum(DS.plans.length)} ${esc(t('common.plan'))}</span>
        <span class="pill">${fmtNum(DS.plans.reduce((n, p) => n + p.steps.length, 0))} ${esc(t('common.step'))}</span>
        <span class="faint small">${esc(t('plans.evidenceNote'))}</span>
      </div>
      <div class="grid g3">
        ${DS.plans.map(p => {
          const done = Store.planDone(p.slug);
          const total = p.steps.length;
          return `<a class="plan-card" href="#/plan/${esc(p.slug)}">
            <div class="pc-top">
              <span class="pc-n">${String(p.order).padStart(2, '0')}</span>
              <span class="pill">${total} ${esc(t('plans.steps_count'))}</span>
              ${done ? `<span class="chip ok">${icon('check')} ${done}/${total}</span>` : ''}
            </div>
            <h3>${esc(L(p, 'title'))}</h3>
            <p class="pc-pain">${esc(L(p, 'pain'))}</p>
            ${done ? UI.progressBar(done, total, 'ok') : ''}
            <div class="pc-foot">
              <span class="chip" style="padding:2px 8px;font-size:11px">${esc(t('common.' + p.difficulty))}</span>
              <span>${esc(L(p, 'build_time'))}</span>
            </div>
          </a>`;
        }).join('')}
      </div>`;
  }

  async function plan(el, ctx) {
    const p = DS.planBySlug.get(ctx.params[0]);
    if (!p) { el.innerHTML = `<div class="empty"><b>404</b></div>`; return; }
    const focus = ctx.params[1] ? +ctx.params[1] : null;
    const done = Store.planDone(p.slug);
    const total = p.steps.length;
    const saved = Store.isSaved('plans', p.slug);

    el.innerHTML = `
      <a class="chip" href="#/plans" style="margin-bottom:12px">${icon('arrow')} ${esc(t('plans.t'))}</a>
      <div class="card">
        <div class="card-h">
          <span class="pc-n">${String(p.order).padStart(2, '0')}</span>
          <h1 style="font-size:22px;flex:1;min-width:200px">${esc(L(p, 'title'))}</h1>
          <span class="pill" id="progPill">${done}/${total} ${esc(t('plans.progressOf'))}</span>
        </div>
        <div id="progBar">${UI.progressBar(done, total, 'ok')}</div>
        <p class="muted" style="margin-top:12px">«${esc(L(p, 'pain'))}»</p>
        <div class="row" style="margin-bottom:14px">${(I18N.lang === 'en' ? p.pain_quotes_en : p.pain_quotes_ar || []).map(q => `<span class="chip">${esc(q)}</span>`).join('')}</div>
        <div class="grid g3">
          <div><div class="faint small">${esc(t('plans.audience'))}</div><div>${esc(L(p, 'audience'))}</div></div>
          <div><div class="faint small">${esc(t('plans.difficulty'))}</div><div>${esc(t('common.' + p.difficulty))} <span class="muted small">${esc(L(p, 'difficulty_note'))}</span></div></div>
          <div><div class="faint small">${esc(t('plans.build_time'))}</div><div>${esc(L(p, 'build_time'))}</div></div>
        </div>
        <div class="row" style="margin-top:16px">
          <a class="btn sm" href="#/print/plan/${esc(p.slug)}">${icon('print')} ${esc(t('plans.export'))}</a>
          <button class="btn sm ghost" id="savePlan">${icon('saved')} ${esc(saved ? t('common.saved') : t('common.save'))}</button>
          <button class="btn sm ghost" id="sharePlan">${icon('link')} ${esc(t('common.copyLink'))}</button>
          <button class="btn sm ghost" id="markAll">${icon('check')} ${esc(done === total ? t('plans.unmarkAll') : t('plans.markAll'))}</button>
        </div>
      </div>

      <div class="card" style="margin-top:14px">
        <div class="card-h"><h2>${esc(t('plans.chain'))}</h2><span class="pill">${fmtNum(p.chain.length)} ${esc(t('common.tool'))}</span></div>
        <div class="row">${p.chain.map((c, i) => `<span class="chip"><b style="color:var(--brand)">${i + 1}</b> <span class="mono">${esc(c.name)}</span> <span class="faint">${esc(L(c, 'role'))}</span></span>`).join('')}</div>
      </div>

      <div class="card" style="margin-top:14px">
        <div class="card-h"><h2>${esc(t('plans.allSteps'))}</h2><span class="pill">${fmtNum(total)}</span></div>
        <div class="steps" id="steps">
          ${p.steps.map(s => {
            const sd = Store.isStepDone(p.slug, s.n);
            const ev = s.evidence || {};
            return `<div class="step ${sd ? 'done' : ''}" id="step-${s.n}" data-step="${s.n}">
              <button class="check" data-toggle="${s.n}" aria-label="${esc(t('plans.markStep'))}">${icon('check')}</button>
              <div class="step-body">
                <div class="step-h"><span class="step-n">${s.n}</span><h3>${esc(L(s, 'title'))}</h3></div>
                <p class="muted" style="font-size:13.5px">${esc(L(s, 'what'))}</p>
                <div class="io">
                  <div><span class="io-k">${esc(t('plans.input'))}</span>${esc(L(s, 'input'))}</div>
                  <div><span class="io-k">${esc(t('plans.output'))}</span>${esc(L(s, 'output'))}</div>
                </div>
                <div class="row">${(s.nodes || []).map(n => `<span class="chip mono">${esc(n)}</span>`).join('')}</div>
                ${ev.video_id ? `<div class="ev">
                  <div class="ev-h">${esc(t('plans.evidence'))} <span class="faint">· ${esc(ev.confidence === 'strong' ? '✓✓' : ev.confidence === 'fair' ? '✓' : '~')}</span></div>
                  <div class="ev-meta">
                    ${ev.chapter_title ? `<span>${esc(t('common.chapter'))}: ${esc(ev.chapter_title)}</span>` : ''}
                    <a class="ts-badge" href="#/v/${esc(ev.video_id)}/${ev.t}">${esc(t('common.watchAt'))} ${ts(ev.t)}</a>
                  </div>
                  ${ev.quote ? `<blockquote>«${esc(ev.quote.slice(0, 260))}${ev.quote.length > 260 ? '…' : ''}»</blockquote>` : ''}
                  <div class="faint small">${esc(ev.video_title || '')}</div>
                </div>` : `<div class="ev"><div class="ev-h">${esc(t('plans.noEvidence'))}</div></div>`}
              </div>
            </div>`;
          }).join('')}
        </div>
      </div>

      <div class="card" style="margin-top:14px">
        <div class="card-h"><h2>${esc(t('plans.metric'))}</h2><span class="pill">${esc(L(p.metric, 'name'))}</span></div>
        <p>${esc(L(p.metric, 'how'))}</p>
        <div class="grid g2">
          <div class="kpi"><span>${esc(t('plans.baseline'))}</span><b style="font-size:17px">${esc(L(p.metric, 'baseline'))}</b></div>
          <div class="kpi"><span>${esc(t('plans.target'))}</span><b style="font-size:17px">${esc(L(p.metric, 'target'))}</b></div>
        </div>
      </div>

      ${p.free_variant && p.free_variant.applies ? `<div class="card" style="margin-top:14px">
        <div class="card-h"><h2>${esc(t('plans.freeVariant'))}</h2></div>
        <p class="muted">${esc(L(p.free_variant, 'note'))}</p>
        <div class="stack" style="gap:8px">
          ${p.free_variant.swaps.map(s => `<div class="row" style="justify-content:space-between;border:1px solid var(--line);border-radius:11px;padding:9px 12px">
            <span class="mono" style="font-size:12.5px">${esc(s.paid)}</span>
            <span style="color:var(--ok)">${esc(s.free)}</span>
            <span class="faint small">${esc(I18N.lang === 'en' ? s.why_en : s.why_ar)}</span>
          </div>`).join('')}
        </div>
      </div>` : ''}`;

    const refresh = () => {
      const d = Store.planDone(p.slug);
      $('#progPill').textContent = `${d}/${total} ${t('plans.progressOf')}`;
      $('#progBar').innerHTML = UI.progressBar(d, total, 'ok');
    };
    $('#steps').addEventListener('click', e => {
      const b = e.target.closest('[data-toggle]');
      if (!b) return;
      const n = +b.dataset.toggle;
      const now = !Store.isStepDone(p.slug, n);
      Store.setStepDone(p.slug, n, now);
      b.closest('.step').classList.toggle('done', now);
      refresh();
      UI.toast(now ? t('toast.stepDone') : t('toast.undone'));
    });
    $('#markAll').addEventListener('click', () => {
      const d = Store.planDone(p.slug);
      const on = d !== total;
      p.steps.forEach(s => Store.setStepDone(p.slug, s.n, on));
      $$('#steps .step').forEach(node => node.classList.toggle('done', on));
      refresh();
      $('#markAll').innerHTML = `${icon('check')} ${esc(on ? t('plans.unmarkAll') : t('plans.markAll'))}`;
    });
    $('#savePlan').addEventListener('click', () => {
      const on = Store.toggleSave('plans', p.slug);
      $('#savePlan').innerHTML = `${icon('saved')} ${esc(on ? t('common.saved') : t('common.save'))}`;
      UI.toast(on ? t('toast.saved') : t('toast.removed'));
    });
    $('#sharePlan').addEventListener('click', () => UI.copyLink(UI.absLink('#/plan/' + p.slug)));

    if (focus) {
      const node = document.getElementById('step-' + focus);
      if (node) setTimeout(() => node.scrollIntoView({ block: 'center', behavior: 'smooth' }), 60);
    }
  }

  /* ----------------------------------------------------------- print plan */
  async function printPlan(el, ctx) {
    const p = DS.planBySlug.get(ctx.params[0]);
    if (!p) { el.innerHTML = `<div class="empty"><b>404</b></div>`; return; }
    el.innerHTML = `
      <div class="row no-print" style="margin-bottom:12px">
        <button class="btn sm" id="doPrint">${icon('print')} ${esc(t('common.print'))}</button>
        <a class="chip" href="#/plan/${esc(p.slug)}">${esc(t('common.back'))}</a>
        <span class="faint small">${esc(t('sub.print'))}</span>
      </div>
      <div class="print-sheet">
        <h1 style="font-size:24px;margin-bottom:6px">${esc(L(p, 'title'))}</h1>
        <div class="pmeta">
          <span>AutoMap</span>
          <span>${esc(t('plans.difficulty'))}: ${esc(t('common.' + p.difficulty))}</span>
          <span>${esc(t('plans.build_time'))}: ${esc(L(p, 'build_time'))}</span>
          <span>${p.steps.length} ${esc(t('plans.steps_count'))}</span>
        </div>
        <p style="font-size:13.5px"><b>${esc(t('plans.pain'))}:</b> ${esc(L(p, 'pain'))}</p>
        <p style="font-size:13.5px"><b>${esc(t('plans.audience'))}:</b> ${esc(L(p, 'audience'))}</p>
        <h2 style="font-size:17px;margin:18px 0 10px">${esc(t('plans.allSteps'))}</h2>
        <ol>
          ${p.steps.map(s => `<li>
            <b>${esc(L(s, 'title'))}</b><br>
            <span style="font-size:13px">${esc(L(s, 'what'))}</span><br>
            <span style="font-size:12px;color:#444">${esc(t('plans.input'))}: ${esc(L(s, 'input'))} · ${esc(t('plans.output'))}: ${esc(L(s, 'output'))}</span>
            ${s.nodes && s.nodes.length ? `<br><span style="font-size:12px;color:#444">${s.nodes.map(esc).join(' · ')}</span>` : ''}
            ${s.evidence && s.evidence.video_id ? `<div class="pquote">${esc(s.evidence.video_title || '')} — ${ts(s.evidence.t)}${s.evidence.chapter_title ? ' · ' + esc(s.evidence.chapter_title) : ''}<br>https://www.youtube.com/watch?v=${esc(s.evidence.video_id)}&t=${s.evidence.t}s</div>` : ''}
          </li>`).join('')}
        </ol>
        <h2 style="font-size:17px;margin:18px 0 10px">${esc(t('plans.metric'))}</h2>
        <p style="font-size:13px">${esc(L(p.metric, 'name'))} — ${esc(L(p.metric, 'how'))}</p>
        <p style="font-size:12px;color:#666;margin-top:20px">AutoMap · ${esc(t('about.channel'))} · ${esc(t('about.rights'))}</p>
      </div>`;
    $('#doPrint').addEventListener('click', () => window.print());
  }

  /* ----------------------------------------------------------------- paths */
  async function paths(el) {
    el.innerHTML = `
      <div class="row" style="margin-bottom:12px">
        <span class="pill">${fmtNum(DS.paths.length)} ${esc(t('common.path'))}</span>
        <a class="chip btn" href="#/compare">${icon('grid')} ${esc(t('paths.compare'))}</a>
      </div>
      <div class="grid g2">
        ${DS.paths.map(p => {
          const steps = DS.pathSteps[p.slug] || [];
          const done = steps.filter(s => Store.isVideoDone(s.video_id)).length;
          const dur = DS.totalDuration(steps);
          return `<a class="plan-card" href="#/path/${esc(p.slug)}">
            <div class="pc-top"><span class="pill">${steps.length} ${esc(t('paths.steps'))}</span><span class="pill">${esc(fmtDur(dur))}</span>
              ${done ? `<span class="chip ok">${icon('check')} ${done}/${steps.length}</span>` : ''}</div>
            <h3>${esc(DS.pathName(p))}</h3>
            <p class="pc-pain">${esc(DS.pathGoal(p))}</p>
            ${UI.progressBar(done, steps.length, done === steps.length ? 'ok' : '')}
          </a>`;
        }).join('')}
      </div>`;
  }

  async function path(el, ctx) {
    const p = DS.pathInfo(ctx.params[0]);
    if (!p || !p.slug) { el.innerHTML = `<div class="empty"><b>404</b></div>`; return; }
    const steps = p.steps;
    const done = steps.filter(s => Store.isVideoDone(s.video_id)).length;
    el.innerHTML = `
      <a class="chip" href="#/paths" style="margin-bottom:12px">${icon('arrow')} ${esc(t('paths.t'))}</a>
      <div class="card">
        <div class="card-h"><h1 style="font-size:22px;flex:1">${esc(DS.pathName(p))}</h1>
          <span class="pill" id="pPill">${done}/${steps.length}</span></div>
        <p class="muted">${esc(DS.pathGoal(p))}</p>
        <div class="row" style="margin:10px 0 14px">
          <span class="chip">${icon('clock')} ${esc(t('paths.totalTime'))}: ${esc(fmtDur(DS.totalDuration(steps)))}</span>
          <span class="chip">${steps.length} ${esc(t('paths.steps'))}</span>
        </div>
        <div id="pBar">${UI.progressBar(done, steps.length, done === steps.length ? 'ok' : '')}</div>
        <div class="row" style="margin-top:14px">
          <a class="btn sm" href="#/v/${esc((steps.find(s => !Store.isVideoDone(s.video_id)) || steps[0]).video_id)}">${icon('play')} ${esc(t('common.next'))}</a>
          <a class="btn sm ghost" href="#/print/path/${esc(p.slug)}">${icon('print')} ${esc(t('common.print'))}</a>
          <a class="btn sm ghost" href="#/compare?a=${esc(p.slug)}">${icon('grid')} ${esc(t('paths.compare'))}</a>
          <button class="btn sm ghost" id="sharePath">${icon('link')} ${esc(t('common.copyLink'))}</button>
        </div>
      </div>
      <div class="card" style="margin-top:14px">
        <div class="card-h"><h2>${esc(t('paths.order'))}</h2><span class="pill">${fmtNum(steps.length)}</span></div>
        <div class="list">
          ${steps.map((s, i) => {
            const v = DS.videoById.get(s.video_id);
            if (!v) return '';
            const d = Store.isVideoDone(v.video_id);
            return `<div class="vrow" style="align-items:center">
              <button class="check ${d ? 'on' : ''}" data-vdone="${esc(v.video_id)}" style="${d ? 'background:var(--ok);border-color:var(--ok);color:#04170f' : ''}" aria-label="${esc(t('common.markDone'))}">${icon('check')}</button>
              <span class="step-n">${i + 1}</span>
              ${UI.videoRow(v)}
            </div>`;
          }).join('')}
        </div>
      </div>`;
    const refresh = () => {
      const d = steps.filter(s => Store.isVideoDone(s.video_id)).length;
      $('#pPill').textContent = `${d}/${steps.length}`;
      $('#pBar').innerHTML = UI.progressBar(d, steps.length, d === steps.length ? 'ok' : '');
    };
    el.addEventListener('click', e => {
      const b = e.target.closest('[data-vdone]');
      if (!b) return;
      e.preventDefault();
      const id = b.dataset.vdone;
      const now = !Store.isVideoDone(id);
      Store.setVideoDone(id, now);
      b.style.background = now ? 'var(--ok)' : '';
      b.style.borderColor = now ? 'var(--ok)' : '';
      b.style.color = now ? '#04170f' : '';
      refresh();
    });
    $('#sharePath').addEventListener('click', () => UI.copyLink(UI.absLink('#/path/' + p.slug)));
  }

  async function printPath(el, ctx) {
    const p = DS.pathInfo(ctx.params[0]);
    if (!p || !p.slug) { el.innerHTML = `<div class="empty"><b>404</b></div>`; return; }
    el.innerHTML = `
      <div class="row no-print" style="margin-bottom:12px">
        <button class="btn sm" id="doPrint">${icon('print')} ${esc(t('common.print'))}</button>
        <a class="chip" href="#/path/${esc(p.slug)}">${esc(t('common.back'))}</a>
      </div>
      <div class="print-sheet">
        <h1 style="font-size:24px;margin-bottom:6px">${esc(DS.pathName(p))}</h1>
        <div class="pmeta"><span>AutoMap</span><span>${p.steps.length} ${esc(t('paths.steps'))}</span><span>${esc(fmtDur(DS.totalDuration(p.steps)))}</span></div>
        <p style="font-size:13.5px">${esc(DS.pathGoal(p))}</p>
        <ol>
          ${p.steps.map(s => `<li><b>${esc(s.title)}</b><br>
            <span style="font-size:12px;color:#444">${esc(fmtDur(s.duration))} · ${esc(fmtDate(s.published))} · ${esc(DS.topicName(s.primary_topic))}</span><br>
            <span style="font-size:12px">https://www.youtube.com/watch?v=${esc(s.video_id)}</span></li>`).join('')}
        </ol>
        <p style="font-size:12px;color:#666;margin-top:20px">AutoMap · ${esc(t('about.channel'))}</p>
      </div>`;
    $('#doPrint').addEventListener('click', () => window.print());
  }

  /* --------------------------------------------------------------- compare */
  async function compare(el, ctx) {
    const a = ctx.query.get('a') || DS.paths[0].slug;
    const b = ctx.query.get('b') || DS.paths[1].slug;
    const pa = DS.pathInfo(a), pb = DS.pathInfo(b);
    const setA = new Set(pa.steps.map(s => s.video_id));
    const setB = new Set(pb.steps.map(s => s.video_id));
    const shared = pa.steps.filter(s => setB.has(s.video_id));
    const onlyA = pa.steps.filter(s => !setB.has(s.video_id));
    const onlyB = pb.steps.filter(s => !setA.has(s.video_id));
    const sel = (name, val) => `<select id="sel${name}">${DS.paths.map(p => `<option value="${esc(p.slug)}" ${p.slug === val ? 'selected' : ''}>${esc(DS.pathName(p))}</option>`).join('')}</select>`;
    el.innerHTML = `
      <div class="card">
        <div class="card-h"><h2>${esc(t('paths.compare'))}</h2></div>
        <p class="muted small">${esc(t('paths.compareHint'))}</p>
        <div class="grid g2">
          <label class="fld"><span>${esc(t('paths.compareA'))}</span>${sel('A', a)}</label>
          <label class="fld"><span>${esc(t('paths.compareB'))}</span>${sel('B', b)}</label>
        </div>
        <div class="grid g3">
          <div class="kpi"><span>${esc(t('paths.totalTime'))}</span><b style="font-size:18px">${esc(fmtDur(DS.totalDuration(pa.steps)))}</b><small>${pa.steps.length} ${esc(t('paths.steps'))}</small></div>
          <div class="kpi"><span>${esc(t('paths.shared'))}</span><b>${fmtNum(shared.length)}</b><small>${esc(t('common.video'))}</small></div>
          <div class="kpi"><span>${esc(t('paths.uniqueB'))}</span><b>${fmtNum(onlyB.length)}</b><small>${esc(t('common.video'))}</small></div>
        </div>
      </div>
      <div class="grid g2" style="margin-top:14px">
        <div class="card"><div class="card-h"><h2>${esc(t('paths.shared'))}</h2><span class="pill">${fmtNum(shared.length)}</span></div>
          <div class="list">${shared.length ? shared.map(s => { const v = DS.videoById.get(s.video_id); return v ? UI.videoRow(v) : ''; }).join('') : `<p class="muted">${esc(t('common.none'))}</p>`}</div></div>
        <div class="card"><div class="card-h"><h2>${esc(t('paths.uniqueA'))}</h2><span class="pill">${fmtNum(onlyA.length)}</span></div>
          <div class="list">${onlyA.length ? onlyA.map(s => { const v = DS.videoById.get(s.video_id); return v ? UI.videoRow(v) : ''; }).join('') : `<p class="muted">${esc(t('common.none'))}</p>`}</div></div>
      </div>
      <div class="card" style="margin-top:14px"><div class="card-h"><h2>${esc(t('paths.uniqueB'))}</h2><span class="pill">${fmtNum(onlyB.length)}</span></div>
        <div class="list">${onlyB.length ? onlyB.map(s => { const v = DS.videoById.get(s.video_id); return v ? UI.videoRow(v) : ''; }).join('') : `<p class="muted">${esc(t('common.none'))}</p>`}</div></div>`;
    const go = () => {
      const q = new URLSearchParams({ a: $('#selA').value, b: $('#selB').value });
      location.hash = '#/compare?' + q.toString();
    };
    $('#selA').addEventListener('change', go);
    $('#selB').addEventListener('change', go);
  }

  /* ------------------------------------------------------------------- map */
  const SHORT_TOPIC = {
    'n8n-basics': ['أساسيات n8n', 'n8n basics'], 'integrations-api': ['التكاملات', 'Integrations'],
    'ops-monitoring': ['التشغيل', 'Ops'], 'ai-agents': ['الوكلاء', 'Agents'],
    'content-social': ['المحتوى', 'Content'], 'data-pipelines': ['البيانات', 'Data'],
    'media-voice': ['الوسائط', 'Media'], 'email-ops': ['البريد', 'Email'],
    'sales-leads': ['المبيعات', 'Sales'], 'rag': ['RAG', 'RAG'],
    'chatbots': ['الشات بوت', 'Chatbots'], 'finance-ops': ['المالية', 'Finance'],
  };
  const shortTopic = slug => (SHORT_TOPIC[slug] || [DS.topicName(slug), DS.topicName(slug)])[I18N.lang === 'en' ? 1 : 0];

  async function map(el) {
    const W = 1000, H = 720, cx = W / 2, cy = H / 2 - 4;
    const g = DS.graph;
    const TOP_N = 18;
    const entities = g.entities.slice().sort((a, b) => (b.count || 0) - (a.count || 0));
    const keptEntities = entities.slice(0, TOP_N);
    const topicNodes = g.topics.map(x => ({ id: x.id, label: shortTopic(x.id), full: DS.topicName(x.id), kind: 'topic', w: x.count }));
    const entityNodes = keptEntities.map(x => ({ id: x.id, label: x.label, kind: 'entity', w: x.count || 1 }));
    const byId = new Map([...topicNodes, ...entityNodes].map(n => [n.id, n]));

    const weights = new Map();
    g.edges.forEach(e => {
      if (!byId.has(e.target) || !byId.has(e.source)) return;
      if (!weights.has(e.target)) weights.set(e.target, []);
      weights.get(e.target).push({ topic: e.source, weight: e.weight });
    });
    const load = new Map(topicNodes.map(n => [n.id, 0]));
    const dom = new Map();
    entityNodes.slice().sort((a, b) => b.w - a.w).forEach(n => {
      const opts = (weights.get(n.id) || []).slice().sort((x, y) => y.weight - x.weight);
      if (!opts.length) { dom.set(n.id, topicNodes[0].id); load.set(topicNodes[0].id, load.get(topicNodes[0].id) + 1); return; }
      const best = opts[0].weight;
      const pool = opts.filter(o => o.weight >= best * 0.45);
      pool.sort((x, y) => (load.get(x.topic) - load.get(y.topic)) || (y.weight - x.weight));
      const pick = pool[0].topic;
      dom.set(n.id, pick);
      load.set(pick, load.get(pick) + 1);
    });

    const R1 = 172;
    topicNodes.forEach((n, i) => {
      const a = -Math.PI / 2 + i * 2 * Math.PI / topicNodes.length;
      n.a = a;
      n.r = 9 + Math.sqrt(n.w) * 1.15;
      n.x = cx + Math.cos(a) * R1;
      n.y = cy + Math.sin(a) * R1 * 0.94;
      const lr = R1 + n.r + 26;
      n.lx = cx + Math.cos(a) * lr;
      n.ly = cy + Math.sin(a) * lr * 0.94 + (Math.abs(Math.cos(a)) < 0.3 ? (Math.sin(a) > 0 ? 12 : -6) : 4);
      n.anchor = Math.cos(a) > 0.25 ? 'start' : Math.cos(a) < -0.25 ? 'end' : 'middle';
    });
    const groups = new Map();
    entityNodes.forEach(n => {
      const k = dom.get(n.id) || topicNodes[0].id;
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k).push(n);
    });
    groups.forEach((list, k) => {
      const tnode = topicNodes.find(x => x.id === k) || topicNodes[0];
      list.sort((a, b) => b.w - a.w);
      const spread = Math.min(Math.PI * 0.46, 0.2 + 0.16 * list.length);
      list.forEach((n, i) => {
        const f = list.length === 1 ? 0 : (i / (list.length - 1) - 0.5) * 2;
        const a = tnode.a + f * spread;
        const r = 288 + (i % 2) * 46 + (i % 3 === 2 ? 30 : 0);
        n.x = Math.max(64, Math.min(W - 64, cx + Math.cos(a) * r));
        n.y = Math.max(36, Math.min(H - 40, cy + Math.sin(a) * r * 0.94));
      });
    });

    const MIN_E = 82, MIN_T = 96;
    for (let it = 0; it < 140; it++) {
      let moved = 0;
      for (let i = 0; i < entityNodes.length; i++) {
        const a = entityNodes[i];
        for (let j = i + 1; j < entityNodes.length; j++) {
          const b = entityNodes[j];
          let dx = b.x - a.x, dy = (b.y - a.y) * 1.35;
          let d = Math.hypot(dx, dy) || 0.01;
          if (d < MIN_E) {
            const push = (MIN_E - d) / 2;
            dx /= d; dy /= d;
            a.x -= dx * push; a.y -= dy * push * 0.74;
            b.x += dx * push; b.y += dy * push * 0.74;
            moved++;
          }
        }
        for (const tn of topicNodes) {
          const dx = a.x - tn.x, dy = (a.y - tn.y) * 1.2;
          const d = Math.hypot(dx, dy) || 0.01;
          if (d < MIN_T) {
            const push = (MIN_T - d);
            a.x += (dx / d) * push; a.y += (dy / d) * push * 0.8;
            moved++;
          }
        }
        a.x = Math.max(58, Math.min(W - 58, a.x));
        a.y = Math.max(34, Math.min(H - 36, a.y));
      }
      if (!moved) break;
    }

    const links = g.edges.filter(e => byId.has(e.source) && byId.has(e.target) && e.weight >= 4)
      .map(e => ({ s: byId.get(e.source), t: byId.get(e.target), w: e.weight }));
    const maxW = Math.max(1, ...links.map(l => l.w));
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.setAttribute('class', 'graph');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', t('map.t'));
    const mk = (tag, at) => { const n = document.createElementNS(ns, tag); for (const k in at) n.setAttribute(k, at[k]); return n; };

    [R1, 288, 334, 364].forEach(r => {
      svg.appendChild(mk('ellipse', { cx, cy, rx: r, ry: r * 0.94, fill: 'none', stroke: '#22303f', 'stroke-width': 1, 'stroke-dasharray': '2 7', opacity: .5 }));
    });
    const gL = mk('g', {}), gN = mk('g', {});
    links.forEach(l => {
      gL.appendChild(mk('line', {
        x1: l.s.x, y1: l.s.y, x2: l.t.x, y2: l.t.y,
        stroke: '#ff6d5a', 'stroke-opacity': 0.08 + 0.3 * (l.w / maxW),
        'stroke-width': 0.6 + (l.w / maxW) * 3,
      }));
    });
    topicNodes.forEach(n => {
      gL.appendChild(mk('line', { x1: n.x, y1: n.y, x2: n.lx, y2: n.ly, stroke: '#ff6d5a', 'stroke-opacity': .35, 'stroke-width': 1 }));
    });
    entityNodes.forEach(n => {
      const r = 5 + Math.sqrt(n.w) * 1.0;
      const grp = mk('g', { class: 'gnode', 'data-id': n.id, 'data-kind': 'entity', tabindex: '0' });
      const c = mk('circle', { cx: n.x, cy: n.y, r, fill: '#5b9dff', 'fill-opacity': .55, stroke: '#0a0f16', 'stroke-width': 1.3 });
      const ttl = mk('title', {}); ttl.textContent = `${n.label} · ${n.w} ${t('common.videos')}`;
      c.appendChild(ttl); grp.appendChild(c);
      const txt = mk('text', {
        x: n.x, y: n.y + r + 11, 'text-anchor': 'middle', fill: '#9fc0e2',
        'font-size': 10.5, 'font-family': 'PlexArabic,Segoe UI,Tahoma,sans-serif',
        'paint-order': 'stroke', stroke: '#0a0e13', 'stroke-width': 2.8, 'stroke-linejoin': 'round',
      });
      txt.textContent = n.label;
      grp.appendChild(txt);
      gN.appendChild(grp);
    });
    topicNodes.forEach(n => {
      const r = n.r;
      const grp = mk('g', { class: 'gnode', 'data-id': n.id, 'data-kind': 'topic', tabindex: '0' });
      const c = mk('circle', { cx: n.x, cy: n.y, r, fill: '#ff6d5a', 'fill-opacity': .92, stroke: '#ffb3a6', 'stroke-width': 1.2 });
      const ttl = mk('title', {}); ttl.textContent = `${n.full} · ${n.w} ${t('common.videos')}`;
      c.appendChild(ttl); grp.appendChild(c);
      const txt = mk('text', {
        x: n.lx, y: n.ly, 'text-anchor': n.anchor, fill: 'currentColor',
        'font-size': 12.5, 'font-weight': 700, 'font-family': 'PlexArabic,Segoe UI,Tahoma,sans-serif',
        'paint-order': 'stroke', stroke: '#0a0e13', 'stroke-width': 3.2, 'stroke-linejoin': 'round',
      });
      txt.textContent = n.label;
      grp.appendChild(txt);
      gN.appendChild(grp);
    });
    svg.appendChild(gL); svg.appendChild(gN);

    const strongest = links.slice().sort((x, y) => y.w - x.w).slice(0, 8);
    el.innerHTML = `
      <div class="card">
        <div class="card-h"><h2>${esc(t('map.t'))}</h2>
          <span class="pill">${fmtNum(g.topics.length)} ${esc(t('common.topic'))} · ${fmtNum(g.entities.length)} ${esc(t('common.tool'))}</span></div>
        <input type="search" id="mq" placeholder="${esc(t('map.filter'))}" style="max-width:320px;margin-bottom:4px">
        <div class="graphwrap" id="gw"></div>
        <div class="legend">
          <span><i style="background:#ff6d5a"></i>${esc(t('map.topics'))}</span>
          <span><i style="background:#5b9dff"></i>${esc(t('map.entities'))} (${fmtNum(TOP_N)})</span>
          <span>${esc(t('map.hint'))}</span>
        </div>
      </div>
      <div class="grid g2" style="margin-top:14px">
        <div class="card"><div class="card-h"><h2>${esc(t('map.strongest'))}</h2></div>
          <div class="stack" style="gap:6px">${strongest.map(l => `<a href="#/videos?topic=${esc(l.s.id)}" class="row" style="justify-content:space-between;font-size:13px;color:inherit">
            <span>${esc(l.s.full)} <span class="faint">→</span> ${esc(l.t.label)}</span><span class="pill">${fmtNum(l.w)}</span></a>`).join('')}</div>
        </div>
        <div class="card"><div class="card-h"><h2>${esc(t('common.tools'))}</h2><span class="pill">${fmtNum(g.entities.length)}</span></div>
          <div class="row">${entities.map(x => `<a class="chip" href="#/videos?entity=${encodeURIComponent(x.label)}">${esc(x.label)} <span class="faint">${fmtNum(x.count)}</span></a>`).join('')}</div>
        </div>
      </div>`;
    $('#gw').appendChild(svg);
    const open = grp => {
      const id = grp.dataset.id;
      if (grp.dataset.kind === 'topic') location.hash = '#/videos?topic=' + encodeURIComponent(id);
      else location.hash = '#/videos?entity=' + encodeURIComponent(id.replace(/^e:/, ''));
    };
    svg.addEventListener('click', e => { const grp = e.target.closest('.gnode'); if (grp) open(grp); });
    svg.addEventListener('keydown', e => { const grp = e.target.closest('.gnode'); if (grp && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); open(grp); } });
    const q = $('#mq');
    q.addEventListener('input', () => {
      const s = DS.norm(q.value.trim());
      svg.querySelectorAll('.gnode').forEach(grp => {
        const label = DS.norm(grp.querySelector('text').textContent);
        grp.style.opacity = !s || label.includes(s) ? 1 : .12;
      });
    });
  }

  /* ----------------------------------------------------------------- intel */
  async function intel(el) {
    const vs = DS.videos.filter(v => v.published && /^\d{4}-\d{2}-\d{2}$/.test(v.published));
    const maxDate = vs.reduce((m, v) => (v.published > m ? v.published : m), '2026-01-01');
    const qKey = d => { const [y, m] = d.split('-').map(Number); return y + 'Q' + (Math.floor((m - 1) / 3) + 1); };
    const qList = [];
    for (let y = 2019; y <= +maxDate.slice(0, 4); y++) for (let q = 1; q <= 4; q++) {
      const k = y + 'Q' + q;
      if (k < '2019Q4') continue;
      if (k > qKey(maxDate)) continue;
      qList.push(k);
    }
    const byQ = new Map(qList.map(k => [k, 0]));
    vs.forEach(v => { const k = qKey(v.published); if (byQ.has(k)) byQ.set(k, byQ.get(k) + 1); });
    const maxQ = Math.max(1, ...byQ.values());
    const w = 1000, h = 220, pad = 28;
    const bw = (w - pad * 2) / qList.length;
    const bars = qList.map((k, i) => {
      const val = byQ.get(k);
      const bh = (val / maxQ) * (h - 60);
      return `<g><rect x="${pad + i * bw + bw * .16}" y="${h - 34 - bh}" width="${bw * .68}" height="${Math.max(1, bh)}" rx="3" fill="url(#bg1)"/>
        <title>${k}: ${val}</title>
        ${i % 4 === 0 ? `<text x="${pad + i * bw + bw / 2}" y="${h - 14}" text-anchor="middle" font-size="10" fill="#7d8ea1">${k.slice(0, 4)}</text>` : ''}</g>`;
    }).join('');
    const topicStats = DS.topics.map(x => {
      const list = vs.filter(v => v.primary_topic === x.slug);
      const last = list.reduce((m, v) => (v.published > m ? v.published : m), '');
      const months = last ? Math.round((Date.parse(maxDate) - Date.parse(last)) / 2592000000) : 999;
      return { ...x, list, last, months };
    }).sort((a, b) => b.list.length - a.list.length);
    const gaps = topicStats.filter(x => x.months >= 12);
    const latest = vs.slice().sort((a, b) => (a.published < b.published ? 1 : -1)).slice(0, 8);
    const last8 = k => qList.slice(-8);

    el.innerHTML = `
      <div class="grid g4">
        <div class="kpi"><span>${esc(t('intel.total'))}</span><b>${fmtNum(DS.videos.length)}</b><small>${esc(t('intel.since'))} ${esc(DS.stats.first_published)}</small></div>
        <div class="kpi"><span>${esc(t('intel.withTr'))}</span><b>${fmtNum(DS.stats.with_transcript)}</b><small>${Math.round(DS.stats.with_transcript / vs.length * 100)}%</small></div>
        <div class="kpi"><span>${esc(t('intel.words'))}</span><b>${fmtNum(DS.stats.transcript_words)}</b><small>${fmtNum(DS.stats.transcript_segments)} ${esc(t('common.segments'))}</small></div>
        <div class="kpi"><span>${esc(t('intel.lastAdd'))}</span><b style="font-size:17px">${esc(fmtDate(maxDate))}</b><small>${fmtNum(DS.stats.videos_with_chapters)} ${esc(t('common.chapters'))}</small></div>
      </div>

      <div class="card" style="margin-top:14px">
        <div class="card-h"><h2>${esc(t('intel.quarters'))}</h2><span class="pill">${qList.length}</span></div>
        <svg class="chart" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(t('intel.quarters'))}">
          <defs><linearGradient id="bg1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff6d5a"/><stop offset="1" stop-color="#ff6d5a55"/></linearGradient></defs>
          <line x1="${pad}" y1="${h - 34}" x2="${w - pad}" y2="${h - 34}" stroke="#22303f"/>
          ${bars}
        </svg>
      </div>

      <div class="card" style="margin-top:14px">
        <div class="card-h"><h2>${esc(t('intel.coverage'))}</h2><span class="pill">${fmtNum(DS.topics.length)} ${esc(t('common.topic'))}</span></div>
        <div class="grid g3">
          ${topicStats.map(x => {
            const qs = last8().map(k => ({ k, v: x.list.filter(v => qKey(v.published) === k).length }));
            const mx = Math.max(1, ...qs.map(o => o.v));
            return `<a href="#/videos?topic=${esc(x.slug)}" style="text-decoration:none;color:inherit">
              <div class="spark">
                <div class="row" style="justify-content:space-between"><b style="font-size:13.5px">${esc(DS.topicName(x.slug))}</b><span class="faint small">${fmtNum(x.list.length)}</span></div>
                <div class="spark-bars">${qs.map(o => `<i class="${o.v ? '' : 'zero'}" style="height:${Math.max(3, (o.v / mx) * 26)}px" title="${o.k}: ${o.v}"></i>`).join('')}</div>
                <div class="faint" style="font-size:11px">${esc(t('intel.oldest'))}: ${esc(fmtDate(x.last))}</div>
              </div></a>`;
          }).join('')}
        </div>
      </div>

      <div class="grid g2" style="margin-top:14px">
        <div class="card">
          <div class="card-h"><h2>${esc(t('intel.gaps'))}</h2><span class="pill">${fmtNum(gaps.length)}</span></div>
          <p class="muted small">${esc(t('intel.gapNote'))}</p>
          <div class="stack" style="gap:8px">
            ${gaps.length ? gaps.map(x => `<div class="row" style="justify-content:space-between;border:1px solid var(--line);border-radius:10px;padding:8px 11px">
              <span>${esc(DS.topicName(x.slug))}</span>
              <span class="faint small">${esc(t('intel.oldest'))} ${esc(fmtDate(x.last))} · ${fmtNum(x.list.length)} ${esc(t('common.video'))}</span></div>`).join('')
              : `<p class="muted">${esc(t('intel.none'))}</p>`}
          </div>
        </div>
        <div class="card">
          <div class="card-h"><h2>${esc(t('intel.latest'))}</h2><a class="chip" href="#/videos?sort=new">${esc(t('common.viewAll'))}</a></div>
          <div class="list">${latest.map(v => UI.videoRow(v)).join('')}</div>
        </div>
      </div>`;
  }

  /* ------------------------------------------------------------------- roi */
  async function roi(el, ctx) {
    const num = (k, d) => { const v = ctx.query.get(k); return v != null && v !== '' ? +v : d; };
    const init = {
      tasks: num('tasks', 800), min: num('min', 6), hour: num('hour', 150),
      build: num('build', 9000), run: num('run', 600), rate: num('rate', 80),
    };
    el.innerHTML = `
      <div class="grid g2">
        <div class="card">
          <div class="card-h"><h2>${esc(t('roi.t'))}</h2><span class="pill">${esc(t('common.apply'))}</span></div>
          <label class="fld"><span>${esc(t('roi.tasks'))}</span><input type="number" id="r_tasks" min="0" step="10" value="${init.tasks}"></label>
          <label class="fld"><span>${esc(t('roi.minutes'))}</span><input type="number" id="r_min" min="0" step="0.5" value="${init.min}"></label>
          <label class="fld"><span>${esc(t('roi.hourly'))}</span><input type="number" id="r_hour" min="0" step="10" value="${init.hour}"></label>
          <label class="fld"><span>${esc(t('roi.build'))}</span><input type="number" id="r_build" min="0" step="500" value="${init.build}"></label>
          <label class="fld"><span>${esc(t('roi.run'))}</span><input type="number" id="r_run" min="0" step="50" value="${init.run}"></label>
          <label class="fld"><span>${esc(t('roi.rate'))}: <b id="r_ratev">${init.rate}%</b></span>
            <input type="range" id="r_rate" min="10" max="100" step="5" value="${init.rate}" style="padding:0"></label>
          <div class="row">
            <button class="btn sm ghost" id="r_ex">${esc(t('roi.example'))}</button>
            <button class="btn sm ghost" id="r_share">${icon('link')} ${esc(t('roi.share'))}</button>
          </div>
        </div>
        <div class="card" id="r_out"></div>
      </div>`;
    const val = id => +($('#' + id).value || 0);
    function calc() {
      const r = DS.roi({
        tasksPerMonth: val('r_tasks'), minutesPerTask: val('r_min'), hourlyCost: val('r_hour'),
        automationCost: val('r_build'), monthlyRunCost: val('r_run'), savingRate: val('r_rate') / 100,
      });
      const money = n => fmtNum(Math.round(n));
      $('#r_out').innerHTML = `
        <div class="card-h"><h2>${esc(t('roi.result'))}</h2><span class="pill">${esc(t('roi.perMonth'))}</span></div>
        <div class="grid g3" style="margin-bottom:12px">
          <div class="kpi"><span>${esc(t('roi.hours'))}</span><b>${fmtNum(Math.round(r.monthlyHours))}</b></div>
          <div class="kpi"><span>${esc(t('roi.saving'))}</span><b>${money(r.monthlySaving)}</b></div>
          <div class="kpi"><span>${esc(t('roi.payback'))}</span><b>${r.paybackMonths == null ? '—' : fmtNum(Math.round(r.paybackMonths * 10) / 10)}</b><small>${esc(t('roi.month'))}</small></div>
        </div>
        <div class="stack" style="gap:8px">
          <div class="row" style="justify-content:space-between;border-bottom:1px solid var(--line);padding-bottom:7px">
            <span class="muted">${esc(t('roi.labor'))}</span><b>${money(r.monthlyLabor)}</b></div>
          <div class="row" style="justify-content:space-between;border-bottom:1px solid var(--line);padding-bottom:7px">
            <span class="muted">${esc(t('roi.run'))}</span><b>${money(r.input.run)}</b></div>
          <div class="row" style="justify-content:space-between;border-bottom:1px solid var(--line);padding-bottom:7px">
            <span class="muted">${esc(t('roi.build'))}</span><b>${money(r.input.build)}</b></div>
          <div class="row" style="justify-content:space-between">
            <span class="muted">${esc(t('roi.year1'))}</span><b style="font-size:19px;color:${r.year1Net >= 0 ? 'var(--ok)' : 'var(--brand)'}">${money(r.year1Net)}</b></div>
        </div>
        <div class="ev" style="border-inline-start-color:${r.verdict === 'roi.verdictGood' ? 'var(--ok)' : r.verdict === 'roi.verdictOk' ? 'var(--warn)' : 'var(--brand)'}">
          <div class="ev-h">${esc(t('roi.result'))}</div>
          <div style="font-size:13.5px;margin-top:4px">${esc(t(r.verdict))}</div>
        </div>
        <p class="note">${esc(t('roi.formula'))}</p>`;
      const p = new URLSearchParams({
        tasks: val('r_tasks'), min: val('r_min'), hour: val('r_hour'),
        build: val('r_build'), run: val('r_run'), rate: val('r_rate'),
      });
      history.replaceState(null, '', '#/roi?' + p.toString());
    }
    ['r_tasks', 'r_min', 'r_hour', 'r_build', 'r_run'].forEach(id => $('#' + id).addEventListener('input', calc));
    $('#r_rate').addEventListener('input', e => { $('#r_ratev').textContent = e.target.value + '%'; calc(); });
    $('#r_ex').addEventListener('click', () => {
      $('#r_tasks').value = 1200; $('#r_min').value = 8; $('#r_hour').value = 180;
      $('#r_build').value = 12000; $('#r_run').value = 800; $('#r_rate').value = 85;
      $('#r_ratev').textContent = '85%'; calc();
    });
    $('#r_share').addEventListener('click', () => UI.copyLink(location.href));
    calc();
  }

  /* ----------------------------------------------------------------- saved */
  async function saved(el, ctx) {
    const tab = ctx.query.get('tab') || 'videos';
    const vids = Store.saved('videos').map(id => DS.videoById.get(id)).filter(Boolean);
    const pls = Store.saved('plans').map(s => DS.planBySlug.get(s)).filter(Boolean);
    const sols = Store.saved('solutions').map(s => DS.solutions.find(x => x.slug === s)).filter(Boolean);
    const doneIds = Object.keys(Store.get().videos || {});
    const doneVids = doneIds.map(id => DS.videoById.get(id)).filter(Boolean);
    const hist = Store.history().map(h => ({ v: DS.videoById.get(h.id), t: h.t })).filter(x => x.v);
    const tabBtn = (k, label, n) => `<button class="${tab === k ? 'on' : ''}" data-tab="${k}">${esc(label)} <span class="faint">${fmtNum(n)}</span></button>`;

    let body = '';
    if (tab === 'videos') {
      body = vids.length ? `<div class="card"><div class="list">${vids.map(v => UI.videoRow(v)).join('')}</div></div>`
        : `<div class="empty"><b>${esc(t('saved.empty'))}</b>${esc(t('saved.empty.d'))}</div>`;
    } else if (tab === 'plans') {
      body = pls.length ? `<div class="grid g3">${pls.map(p => `<a class="plan-card" href="#/plan/${esc(p.slug)}">
        <h3>${esc(L(p, 'title'))}</h3><p class="pc-pain">${esc(L(p, 'pain'))}</p>
        <div class="pc-foot"><span>${p.steps.length} ${esc(t('plans.steps_count'))}</span></div></a>`).join('')}</div>`
        : `<div class="empty"><b>${esc(t('saved.empty'))}</b>${esc(t('saved.empty.d'))}</div>`;
    } else if (tab === 'solutions') {
      body = sols.length ? `<div class="card"><div class="stack">${sols.map(s => {
        const p = DS.planBySlug.get(s.slug);
        return `<a href="#/plan/${esc(s.slug)}" style="color:inherit"><b>${esc(p ? L(p, 'title') : s.problem_ar)}</b>
          <div class="muted small">${esc(s.problem_ar)}</div></a>`;
      }).join('')}</div></div>` : `<div class="empty"><b>${esc(t('saved.empty'))}</b>${esc(t('saved.empty.d'))}</div>`;
    } else if (tab === 'done') {
      body = doneVids.length ? `<div class="card"><div class="list">${doneVids.map(v => UI.videoRow(v)).join('')}</div></div>`
        : `<div class="empty"><b>${esc(t('saved.empty'))}</b></div>`;
    } else {
      body = hist.length ? `<div class="card"><div class="list">${hist.map(h => UI.videoRow(h.v, { t: h.t })).join('')}</div></div>`
        : `<div class="empty"><b>${esc(t('saved.empty'))}</b></div>`;
    }

    el.innerHTML = `
      <div class="seg-tabs">
        ${tabBtn('videos', t('saved.videos'), vids.length)}
        ${tabBtn('plans', t('saved.plans'), pls.length)}
        ${tabBtn('solutions', t('saved.solutions'), sols.length)}
        ${tabBtn('done', t('saved.doneVideos'), doneVids.length)}
        ${tabBtn('history', t('saved.history'), hist.length)}
      </div>
      ${body}`;
    el.querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => {
      history.replaceState(null, '', '#/saved?tab=' + b.dataset.tab);
      window.__rerender && window.__rerender();
    }));
  }

  window.VIEWS2 = { plans, plan, printPlan, paths, path, printPath, compare, map, intel, roi, saved };
})();
