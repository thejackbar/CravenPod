/* =====================================================================
   That's So Craven Quiz — shared rendering
   ---------------------------------------------------------------------
   Pure presentation helpers shared by the Screen, Control Room and team
   pages. Knows how to lay out each stage's questions, fill in the correct
   answers when they're revealed, and build the team input controls.
   It never holds answers itself — answer data is always passed in.
   ===================================================================== */
(function () {
  const esc = (s) => String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

  /* ---- team input definitions ------------------------------------ */
  function inputDefs(stage) {
    if (stage.inputs) return stage.inputs;
    return (stage.questions || []).map((q) => ({
      key: 'q' + q.n, label: q.n + '. ' + q.text, placeholder: 'Your answer', type: 'text',
    }));
  }

  function inputControl(def, stage, val) {
    const v = val == null ? '' : val;
    if (def.type === 'textarea') {
      return `<textarea class="qfield" data-key="${esc(def.key)}" placeholder="${esc(def.placeholder || '')}">${esc(v)}</textarea>`;
    }
    if (def.type === 'select') {
      const opts = (stage.questions[def.from] && stage.questions[def.from].options) || [];
      return `<select class="qfield" data-key="${esc(def.key)}">
        <option value="">— choose —</option>
        ${opts.map((o) => `<option value="${esc(o)}" ${o === v ? 'selected' : ''}>${esc(o)}</option>`).join('')}
      </select>`;
    }
    const type = def.type === 'number' ? 'text' : 'text';
    const mode = def.type === 'number' ? 'inputmode="decimal"' : '';
    return `<input class="qfield" type="${type}" ${mode} data-key="${esc(def.key)}" placeholder="${esc(def.placeholder || '')}" value="${esc(v)}">`;
  }

  // Team-page fields (label + control) for the active stage.
  function fieldsHTML(stage, values) {
    values = values || {};
    return inputDefs(stage).map((def) =>
      `<div class="field"><label>${esc(def.label)}</label>${inputControl(def, stage, values[def.key])}<div class="their" data-their="${esc(def.key)}"></div></div>`
    ).join('');
  }

  function collect(stage, rootEl) {
    const out = {};
    rootEl.querySelectorAll('.qfield').forEach((el) => { out[el.dataset.key] = el.value; });
    return out;
  }

  /* ---- question display (Screen + Control Room) ------------------ */
  function stageHTML(stage, opts) {
    opts = opts || {};
    const clueStep = opts.clueStep || 0;
    const fmt = stage.format || 'list';

    if (fmt === 'algebra') {
      const lines = stage.equation.map((l, i) =>
        `<div class="alg-line"><div class="alg-op">${esc(l.op)}</div><div class="alg-txt">${esc(l.line)}</div><div class="alg-val" data-alg="${i}"></div></div>`
      ).join('');
      return `<div class="stage-render"><div class="algebra">${lines}</div>
        <div class="qrow"><div class="qnum">=</div><div class="qtext"><div class="qq">Final answer</div>
        <div class="qans" data-final><span class="lab">Final answer</span><span class="ans-val"></span></div></div></div></div>`;
    }

    if (fmt === 'startingXI') {
      return `<div class="stage-render">
        <div class="xi-cols">
          <div class="xi-col" data-team="fulham"><h4>Fulham <span class="shape mono"></span></h4><div class="xi-list"></div></div>
          <div class="xi-col" data-team="chelsea"><h4>Chelsea <span class="shape mono"></span></h4><div class="xi-list"></div></div>
        </div>
        <div class="xi-subs"></div></div>`;
    }

    if (fmt === 'whoami') {
      let flat = 0;
      const players = stage.players.map((p, pi) => {
        const clues = p.clues.map((c) => {
          const idx = flat++;
          const shown = idx < clueStep ? ' shown' : '';
          return `<div class="wa-clue${shown}" data-clue="${idx}"><div class="wa-pts">${c.pts}pt${c.pts > 1 ? 's' : ''}</div><div>${esc(c.text)}</div></div>`;
        }).join('');
        return `<div class="wa-player" data-player="${pi}">
          <h4><span>${esc(p.label)}</span><span class="wa-reveal" data-wa="${pi}"></span></h4>${clues}</div>`;
      }).join('');
      return `<div class="stage-render"><div class="whoami">${players}</div></div>`;
    }

    // list / players / anagrams / oddoneout
    const rows = (stage.questions || []).map((q, idx) => {
      const num = q.n != null ? q.n : idx + 1;
      let qq = esc(q.text);
      if (fmt === 'anagrams') qq = `<span class="mono" style="font-size:1.2rem;letter-spacing:0.04em;color:var(--aqua)">${esc(q.text)}</span>`;
      let body = `<div class="qq">${qq}</div>`;
      if (fmt === 'oddoneout') {
        body += `<div class="opt-row">${q.options.map((o) => `<span class="opt" data-opt="${esc(o)}">${esc(o)}</span>`).join('')}</div>`;
      }
      const lab = fmt === 'oddoneout' ? 'Odd one out' : 'Answer';
      body += `<div class="qans" data-ans="${idx}"><span class="lab">${lab}</span><span class="ans-val"></span></div>`;
      return `<div class="qrow"><div class="qnum">${num}</div><div class="qtext">${body}</div></div>`;
    }).join('');
    return `<div class="stage-render">${rows}</div>`;
  }

  /* ---- fill in answers + flip to revealed ------------------------ */
  function applyReveal(root, stage, answers) {
    const fmt = stage.format || 'list';
    if (!answers) return;

    if (fmt === 'algebra') {
      (answers.values || []).forEach((v, i) => {
        const el = root.querySelector(`[data-alg="${i}"]`);
        if (el) el.textContent = '= ' + v;
      });
      const f = root.querySelector('[data-final] .ans-val');
      if (f) f.textContent = answers.final;
      return;
    }
    if (fmt === 'startingXI') {
      ['fulham', 'chelsea'].forEach((side) => {
        const col = root.querySelector(`[data-team="${side}"]`);
        if (!col || !answers[side]) return;
        col.querySelector('.shape').textContent = answers[side].shape || '';
        col.querySelector('.xi-list').innerHTML = (answers[side].xi || [])
          .map((n) => `<span>${esc(n)}</span>`).join('');
      });
      const subs = root.querySelector('.xi-subs');
      if (subs) subs.textContent = answers.subs || '';
      return;
    }
    if (fmt === 'whoami') {
      (answers || []).forEach((name, pi) => {
        const el = root.querySelector(`[data-wa="${pi}"]`);
        if (el) el.textContent = '— ' + name;
      });
      return;
    }
    // list / players / anagrams / oddoneout
    (answers || []).forEach((a, idx) => {
      const slot = root.querySelector(`[data-ans="${idx}"] .ans-val`);
      if (slot) slot.textContent = a;
      if (fmt === 'oddoneout') {
        const opt = root.querySelector(`.qrow:nth-of-type(${idx + 1}) .opt[data-opt="${cssEsc(a)}"]`);
        if (opt) opt.classList.add('is-odd');
      }
    });
  }
  function cssEsc(s) { return String(s).replace(/"/g, '\\"'); }

  /* ---- standalone answers card (team page on reveal) ------------- */
  function answersHTML(stage, answers) {
    const fmt = stage.format || 'list';
    if (!answers) return '';
    let inner = '';
    if (fmt === 'algebra') {
      inner = `<div style="font-size:1.4rem;font-weight:700;color:var(--ok)">${esc(answers.final)}</div>
        <ul style="margin-top:8px;list-style:none;color:var(--ink-soft)">${(answers.working || []).map((w) => `<li>${esc(w)}</li>`).join('')}</ul>`;
    } else if (fmt === 'startingXI') {
      const side = (s, label) => `<div style="margin-bottom:8px"><strong>${label}</strong> <span class="mono muted">${esc(answers[s].shape)}</span><br>${(answers[s].xi || []).map(esc).join(' · ')}</div>`;
      inner = side('fulham', 'Fulham') + side('chelsea', 'Chelsea') + `<div class="muted" style="margin-top:6px">${esc(answers.subs)}</div>`;
    } else if (fmt === 'whoami') {
      inner = `<ol style="padding-left:18px">${(answers || []).map((a, i) => `<li>${esc(stage.players[i].label)} — <strong>${esc(a)}</strong></li>`).join('')}</ol>`;
    } else {
      inner = `<ol style="padding-left:18px">${(answers || []).map((a) => `<li style="margin:5px 0">${esc(a)}</li>`).join('')}</ol>`;
    }
    return `<div class="card" style="padding:18px;border-color:rgba(110,232,154,0.3);background:rgba(110,232,154,0.06)">
      <div class="kicker" style="margin-bottom:8px;color:var(--ok)"><span class="dot" style="background:var(--ok)"></span> The answers</div>${inner}</div>`;
  }

  window.QuizRender = { esc, inputDefs, fieldsHTML, collect, stageHTML, applyReveal, answersHTML };
})();
