/* =====================================================================
   That's So Craven Quiz — shared core
   ---------------------------------------------------------------------
   Sets up the Supabase client and exposes window.QuizCore: thin helpers
   for reading/writing game state, answers, scores and live subscriptions.
   Every quiz page loads this after supabase-js + quiz-config + quiz-content.

   Realtime is used where available; a gentle polling fallback runs
   alongside it so the show keeps working even if the realtime publication
   isn't switched on.
   ===================================================================== */
(function () {
  const cfg = window.QUIZ_CONFIG;
  if (!cfg) { console.error('[quiz] config missing'); return; }

  const QID = cfg.QUIZ_ID;
  // If supabase-js didn't load we still build QuizCore in a degraded,
  // read-only-default mode so the pages render instead of throwing.
  const online = !!(window.supabase && window.supabase.createClient);
  const sb = online ? window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_KEY) : null;
  if (!online) console.warn('[quiz] Supabase unavailable — running offline. Live sync is disabled.');
  const nowISO = () => new Date().toISOString();
  const POLL_MS = 2500;

  // Which v2 schema bits are present. Optimistic; downgraded automatically if a
  // write hits a missing column, so an un-migrated DB never bricks the basics.
  const caps = { extra: true, ord: true, buzz: true };
  const colMissing = (error, col) => error && new RegExp(col, 'i').test(error.message || '');

  /* ---- low-level read/write -------------------------------------- */

  const DEFAULT_STATE = { quiz_id: QID, stage_id: 'intro', revealed: false, clue_step: 0, extra: {} };

  async function getState() {
    if (!sb) return DEFAULT_STATE;
    const { data, error } = await sb.from('quiz_state')
      .select('*').eq('quiz_id', QID).maybeSingle();
    if (error) console.warn('[quiz] getState', error.message);
    if (!data) return DEFAULT_STATE;
    if (data.extra == null) data.extra = {};
    return data;
  }

  async function setState(patch) {
    if (!sb) return Object.assign({}, DEFAULT_STATE, patch);
    const cur = await getState();
    const row = {
      quiz_id: QID,
      stage_id: cur.stage_id,
      revealed: cur.revealed,
      clue_step: cur.clue_step || 0,
      extra: cur.extra || {},
      ...patch,
      updated_at: nowISO(),
    };
    if (!caps.extra) delete row.extra;
    let { error } = await sb.from('quiz_state').upsert(row, { onConflict: 'quiz_id' });
    if (colMissing(error, 'extra')) {   // DB not migrated — keep the basics working
      caps.extra = false; delete row.extra;
      ({ error } = await sb.from('quiz_state').upsert(row, { onConflict: 'quiz_id' }));
    }
    if (error) console.warn('[quiz] setState', error.message);
    return row;
  }

  // Merge a partial object into state.extra (host-only, so no write contention).
  async function patchExtra(obj) {
    const cur = await getState();
    return setState({ extra: Object.assign({}, cur.extra || {}, obj) });
  }

  async function getTeams() {
    if (!sb) return [];
    const { data } = await sb.from('quiz_teams').select('*').eq('quiz_id', QID);
    return data || [];
  }
  async function setTeamName(team_id, name) {
    if (!sb) return;
    const { error } = await sb.from('quiz_teams')
      .upsert({ quiz_id: QID, team_id, name, updated_at: nowISO() }, { onConflict: 'quiz_id,team_id' });
    if (error) console.warn('[quiz] setTeamName', error.message);
  }
  // Create the config default teams once, without clobbering any already present.
  async function seedDefaultTeams() {
    if (!sb) return;
    let rows = (cfg.TEAMS || []).map((t, i) => ({ quiz_id: QID, team_id: t.id, name: t.defaultName, ord: i, updated_at: nowISO() }));
    if (!rows.length) return;
    if (!caps.ord) rows = rows.map((r) => { const { ord, ...x } = r; return x; });
    let { error } = await sb.from('quiz_teams').upsert(rows, { onConflict: 'quiz_id,team_id', ignoreDuplicates: true });
    if (colMissing(error, 'ord')) {
      caps.ord = false; rows = rows.map((r) => { const { ord, ...x } = r; return x; });
      await sb.from('quiz_teams').upsert(rows, { onConflict: 'quiz_id,team_id', ignoreDuplicates: true });
    }
  }
  async function createTeam(name, ord) {
    if (!sb) return null;
    const id = 'team_' + Math.random().toString(36).slice(2, 8);
    const row = { quiz_id: QID, team_id: id, name: name || '', ord: ord || 0, updated_at: nowISO() };
    if (!caps.ord) delete row.ord;
    let { error } = await sb.from('quiz_teams').upsert(row, { onConflict: 'quiz_id,team_id' });
    if (colMissing(error, 'ord')) {
      caps.ord = false; delete row.ord;
      ({ error } = await sb.from('quiz_teams').upsert(row, { onConflict: 'quiz_id,team_id' }));
    }
    if (error) { console.warn('[quiz] createTeam', error.message); return null; }
    return id;
  }
  async function removeTeam(team_id) {
    if (!sb) return;
    for (const t of ['quiz_answers', 'quiz_scores', 'quiz_buzz', 'quiz_teams']) {
      await sb.from(t).delete().eq('quiz_id', QID).eq('team_id', team_id);
    }
  }

  async function getAnswers() {
    if (!sb) return [];
    const { data } = await sb.from('quiz_answers').select('*').eq('quiz_id', QID);
    return data || [];
  }
  async function submitAnswers(stage_id, team_id, payload, submitted) {
    if (!sb) return false;
    const { error } = await sb.from('quiz_answers').upsert({
      quiz_id: QID, stage_id, team_id, payload, submitted: !!submitted, updated_at: nowISO(),
    }, { onConflict: 'quiz_id,stage_id,team_id' });
    if (error) console.warn('[quiz] submitAnswers', error.message);
    return !error;
  }
  async function clearAnswers(stage_id, team_id) {
    if (!sb) return;
    await sb.from('quiz_answers').delete().eq('quiz_id', QID).eq('stage_id', stage_id).eq('team_id', team_id);
  }

  async function getScores() {
    if (!sb) return [];
    const { data } = await sb.from('quiz_scores').select('*').eq('quiz_id', QID);
    return data || [];
  }
  async function setScore(stage_id, team_id, points) {
    if (!sb) return;
    const { error } = await sb.from('quiz_scores')
      .upsert({ quiz_id: QID, stage_id, team_id, points }, { onConflict: 'quiz_id,stage_id,team_id' });
    if (error) console.warn('[quiz] setScore', error.message);
  }

  async function publishReveal(stage_id, answers) {
    if (!sb) return;
    const { error } = await sb.from('quiz_reveal')
      .upsert({ quiz_id: QID, stage_id, answers, updated_at: nowISO() }, { onConflict: 'quiz_id,stage_id' });
    if (error) console.warn('[quiz] publishReveal', error.message);
  }
  async function getReveal(stage_id) {
    if (!sb) return null;
    const { data } = await sb.from('quiz_reveal')
      .select('answers').eq('quiz_id', QID).eq('stage_id', stage_id).maybeSingle();
    return data ? data.answers : null;
  }

  /* ---- buzz-in (Who Am I) ---------------------------------------- */

  async function buzzIn(stage_id, player_idx, team_id) {
    if (!sb) return;
    // ignoreDuplicates so a team's first buzz (and any lockout) is preserved.
    // created_at is left to the DB default now() so first-press ordering uses
    // a single server clock rather than each device's clock.
    await sb.from('quiz_buzz').upsert(
      { quiz_id: QID, stage_id, player_idx, team_id, status: 'in' },
      { onConflict: 'quiz_id,stage_id,player_idx,team_id', ignoreDuplicates: true });
  }
  async function setBuzzStatus(stage_id, player_idx, team_id, status) {
    if (!sb) return;
    await sb.from('quiz_buzz').upsert(
      { quiz_id: QID, stage_id, player_idx, team_id, status },
      { onConflict: 'quiz_id,stage_id,player_idx,team_id' });
  }
  async function getBuzzes() {
    if (!sb) return [];
    const { data } = await sb.from('quiz_buzz').select('*').eq('quiz_id', QID);
    return data || [];
  }
  async function clearBuzzes(stage_id, player_idx) {
    if (!sb) return;
    let q = sb.from('quiz_buzz').delete().eq('quiz_id', QID).eq('stage_id', stage_id);
    if (player_idx != null) q = q.eq('player_idx', player_idx);
    await q;
  }

  async function resetAll() {
    if (!sb) return;
    for (const t of ['quiz_answers', 'quiz_scores', 'quiz_reveal', 'quiz_buzz', 'quiz_teams', 'quiz_state']) {
      await sb.from(t).delete().eq('quiz_id', QID);
    }
  }
  // Wipe scores/answers/progress and return to the intro, but KEEP the teams.
  async function resetScores() {
    if (!sb) return;
    const cur = await getState();
    for (const t of ['quiz_answers', 'quiz_scores', 'quiz_reveal', 'quiz_buzz']) {
      await sb.from(t).delete().eq('quiz_id', QID);
    }
    await setState({ stage_id: 'intro', revealed: false, clue_step: 0, extra: { teamsManaged: !!(cur.extra && cur.extra.teamsManaged) } });
  }

  // Reports which v2 schema bits are missing so the Control Room can prompt a
  // re-run of supabase-setup.sql. Also primes `caps` so writes adapt immediately.
  async function checkSchema() {
    if (!sb) return { ok: true, missing: [] };
    const t = await sb.from('quiz_teams').select('ord').limit(1);
    const s = await sb.from('quiz_state').select('extra').limit(1);
    const z = await sb.from('quiz_buzz').select('quiz_id').limit(1);
    const missing = [];
    if (t.error) { missing.push('quiz_teams.ord'); caps.ord = false; }
    if (s.error) { missing.push('quiz_state.extra'); caps.extra = false; }
    if (z.error) { missing.push('quiz_buzz'); caps.buzz = false; }
    return { ok: missing.length === 0, missing };
  }

  /* ---- live subscriptions (realtime + polling fallback) ---------- */

  function live(table, fetchFn, cb) {
    let last = null;
    let dead = false;
    async function tick() {
      if (dead) return;
      try {
        const v = await fetchFn();
        const key = JSON.stringify(v);
        if (key !== last) { last = key; cb(v); }
      } catch (e) { /* keep polling */ }
    }
    tick();
    if (!sb) return () => { dead = true; };   // offline: render once, no live sync
    const ch = sb.channel('q_' + table + '_' + Math.random().toString(36).slice(2))
      .on('postgres_changes',
        { event: '*', schema: 'public', table, filter: 'quiz_id=eq.' + QID },
        tick)
      .subscribe();
    const iv = setInterval(tick, POLL_MS);
    return () => { dead = true; clearInterval(iv); try { sb.removeChannel(ch); } catch (e) {} };
  }

  const onState   = (cb) => live('quiz_state',   getState,   cb);
  const onTeams   = (cb) => live('quiz_teams',   getTeams,   cb);
  const onAnswers = (cb) => live('quiz_answers', getAnswers, cb);
  const onScores  = (cb) => live('quiz_scores',  getScores,  cb);
  const onBuzz    = (cb) => live('quiz_buzz',    getBuzzes,  cb);
  const onReveal  = (cb) => live('quiz_reveal',
    async () => (await sb.from('quiz_reveal').select('*').eq('quiz_id', QID)).data || [], cb);

  /* ---- answers (Control Room only) ------------------------------- */

  function decodeAnswers() {
    if (!window.QUIZ_ANSWERS_B64) return null;
    try {
      const bin = atob(window.QUIZ_ANSWERS_B64);
      const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
      return JSON.parse(new TextDecoder().decode(bytes));
    } catch (e) {
      console.error('[quiz] could not decode answers', e);
      return null;
    }
  }

  /* ---- helpers --------------------------------------------------- */

  const PALETTE = ['#ff3b67', '#6ec3d4', '#d4af6e', '#9d8bff', '#6ee89a', '#ff9f43', '#4dd0e1', '#f78fb3'];

  // The live, ordered team list. Sourced from quiz_teams rows; falls back to
  // the config defaults before any row exists. Colours come from the palette.
  function teamList(teamRows) {
    const rows = (teamRows || []).slice();
    if (!rows.length) {
      return (cfg.TEAMS || []).map((t, i) => ({
        id: t.id, name: t.defaultName, accent: t.accent || PALETTE[i % PALETTE.length], ord: i,
      }));
    }
    rows.sort((a, b) => ((a.ord ?? 0) - (b.ord ?? 0)) || String(a.team_id).localeCompare(String(b.team_id)));
    return rows.map((r, i) => ({
      id: r.team_id,
      name: (r.name && r.name.trim()) ? r.name.trim() : ('Team ' + (i + 1)),
      accent: PALETTE[(r.ord ?? i) % PALETTE.length],
      ord: r.ord ?? i,
    }));
  }
  function teamName(team_id, teamRows) {
    const t = teamList(teamRows).find((x) => x.id === team_id);
    if (t) return t.name;
    const m = /^team_?(\d+)$/.exec(team_id || '');
    return m ? ('Team ' + m[1]) : (team_id || 'Team');
  }
  function teamAccent(team_id, teamRows) {
    const t = teamList(teamRows).find((x) => x.id === team_id);
    return t ? t.accent : PALETTE[0];
  }
  function escapeHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function totals(scoreRows, teamRows) {
    const t = {};
    teamList(teamRows).forEach((tm) => { t[tm.id] = 0; });
    (scoreRows || []).forEach((r) => {
      t[r.team_id] = (t[r.team_id] || 0) + Number(r.points || 0);
    });
    return t;
  }

  window.QuizCore = {
    sb, QID, online,
    config: cfg,
    content: window.QUIZ_CONTENT,
    flow: window.QUIZ_CONTENT.flow,
    stages: window.QUIZ_CONTENT.stages,
    // returns the stage with its id attached (content stores them keyed, without an id field)
    stage: (id) => { const s = window.QUIZ_CONTENT.stages[id]; return s ? Object.assign({ id }, s) : null; },
    // state
    getState, setState, patchExtra,
    // teams
    getTeams, setTeamName, seedDefaultTeams, createTeam, removeTeam, teamList,
    // answers
    getAnswers, submitAnswers, clearAnswers,
    // scores
    getScores, setScore,
    // reveal
    publishReveal, getReveal,
    // buzz
    buzzIn, setBuzzStatus, getBuzzes, clearBuzzes,
    // admin
    resetAll, resetScores, decodeAnswers, checkSchema,
    // live
    onState, onTeams, onAnswers, onScores, onBuzz, onReveal,
    // helpers
    teamName, teamAccent, escapeHtml, totals,
  };
})();
