/* =====================================================================
   That's So Craven Quiz — configuration
   ---------------------------------------------------------------------
   This is the ONLY file you normally need to touch. Everything else is
   wired up for you.

   1. SUPABASE — already pointed at the same project the rest of the
      Cravenpod site uses. You shouldn't need to change these.
   2. HOST_PASSCODE — change this to whatever you like. It's the code
      you'll type to unlock the Control Room. Keep it to yourself.
   3. TEAMS — rename the default labels if you want; teams can also set
      their own name when they open their page.
   4. QUIZ_ID — bump this (e.g. to '2627') to start a completely fresh
      game without touching old data.
   ===================================================================== */
window.QUIZ_CONFIG = {
  /* Supabase project (shared with the main site) */
  SUPABASE_URL: 'https://tbumgokrhiwjeyszwakk.supabase.co',
  SUPABASE_KEY: 'sb_publishable__JmdWQo-Ppt1gYzT5eaf8A_rCvXm1iY',

  /* Control Room passcode — CHANGE ME before the show */
  HOST_PASSCODE: 'COYW2526',

  /* Which game these tables belong to. Bump to reset everything cleanly. */
  QUIZ_ID: '2526',

  /* The three teams. id must stay team1/team2/team3 to match the links. */
  TEAMS: [
    { id: 'team1', defaultName: 'Team One',   accent: '#ff3b67' },
    { id: 'team2', defaultName: 'Team Two',   accent: '#6ec3d4' },
    { id: 'team3', defaultName: 'Team Three', accent: '#d4af6e' },
  ],
};
