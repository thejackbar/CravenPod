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

  /* ---- low-level read/write -------------------------------------- */

  const DEFAULT_STATE = { quiz_id: QID, stage_id: 'intro', revealed: false, clue_step: 0 };

  async function getState() {
    if (!sb) return DEFAULT_STATE;
    const { data, error } = await sb.from('quiz_state')
      .select('*').eq('quiz_id', QID).maybeSingle();
    if (error) console.warn('[quiz] getState', error.message);
    return data || DEFAULT_STATE;
  }

  async function setState(patch) {
    if (!sb) return Object.assign({}, DEFAULT_STATE, patch);
    const cur = await getState();
    const row = {
      quiz_id: QID,
      stage_id: cur.stage_id,
      revealed: cur.revealed,
      clue_step: cur.clue_step || 0,
      ...patch,
      updated_at: nowISO(),
    };
    const { error } = await sb.from('quiz_state').upsert(row, { onConflict: 'quiz_id' });
    if (error) console.warn('[quiz] setState', error.message);
    return row;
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

  async function resetAll() {
    if (!sb) return;
    for (const t of ['quiz_answers', 'quiz_scores', 'quiz_reveal', 'quiz_teams', 'quiz_state']) {
      await sb.from(t).delete().eq('quiz_id', QID);
    }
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

  function teamName(team_id, teamRows) {
    const row = (teamRows || []).find((r) => r.team_id === team_id);
    if (row && row.name && row.name.trim()) return row.name.trim();
    const def = (cfg.TEAMS || []).find((t) => t.id === team_id);
    return def ? def.defaultName : team_id;
  }
  function teamAccent(team_id) {
    const def = (cfg.TEAMS || []).find((t) => t.id === team_id);
    return def ? def.accent : '#ff3b67';
  }
  function escapeHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function totals(scoreRows) {
    const t = {};
    (cfg.TEAMS || []).forEach((tm) => { t[tm.id] = 0; });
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
    getState, setState,
    // teams
    getTeams, setTeamName,
    // answers
    getAnswers, submitAnswers,
    // scores
    getScores, setScore,
    // reveal
    publishReveal, getReveal,
    // admin
    resetAll, decodeAnswers,
    // live
    onState, onTeams, onAnswers, onScores, onReveal,
    // helpers
    teamName, teamAccent, escapeHtml, totals,
  };
})();
