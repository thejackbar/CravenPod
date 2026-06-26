# That's So Craven Quiz — live quiz engine

A self-contained, static, live quiz show that runs on top of the Cravenpod
site. Five rounds + four mini games, three teams answering in real time, a
host control room, and a big-screen presentation view. Backed by the same
Supabase project the rest of the site uses.

## Pages

| Page | Path | Who it's for |
|------|------|--------------|
| Hub / setup | `/quiz/` | You — launch pad + one-time setup |
| Control Room | `/quiz/host/` | You (passcode-locked) — drive the show, see answers, score |
| Big Screen | `/quiz/screen/` | Share this to the stream — questions & reveals |
| Team Room | `/quiz/play/?team=1` (…2, …3) | Each team — collaborative answer sheet |

## Files

- `quiz-config.js` — Supabase creds, host passcode, team list, `QUIZ_ID`. **The only file you normally edit.**
- `quiz-content.js` — questions / instructions / inputs (no answers — ships to every page).
- `quiz-answers.js` — base64-obfuscated answers, loaded **only** by the Control Room.
- `quiz-core.js` — Supabase client + state/answers/scores helpers + realtime (with polling fallback). Degrades to offline-render if Supabase can't load.
- `quiz-render.js` — shared presentation helpers for every stage format.
- `quiz.css` — shared styling, matched to the blog.
- `supabase-setup.sql` — run once to create the tables, RLS policies and realtime publication.

## How the live sync works

The Control Room writes a single `quiz_state` row (`stage_id`, `revealed`,
`clue_step`). The Big Screen and every Team Room subscribe to it, so opening a
round, revealing answers and stepping clues all happen everywhere at once.
Teams write their answers to `quiz_answers`; those stream straight onto the
Control Room. Scores live in `quiz_scores`; running totals update live on every
screen. Correct answers are only pushed into `quiz_reveal` at the moment you
hit *Reveal*, so they never reach a team's device early.

## Teams of two (or more)

Each team's page is a **shared answer sheet**: multiple devices can open the
same `?team=…` link and edit together. A teammate's edits sync into your sheet
live, and a field you're actively typing in is never overwritten. A presence
badge shows how many devices are on the sheet. Teams can also **clear** their
answers for a round.

## Managing teams

Teams are dynamic. In the Control Room you can **add, rename and remove** teams
and copy each one's link. The three defaults are seeded once on first load
(removing one won't bring it back). Everything — submissions, scoreboard,
play links — follows the live team list.

## The two interactive mini games

- **Starting XI** — players are hidden on the big screen until you click them in
  the Control Room, revealing the line-ups one name at a time.
- **Who Am I?** — three players, each its own mini-round. You reveal clues
  5pts → 1pt; teams hit a big **BUZZ** button; the Control Room shows who buzzed
  first. Mark them right (auto-awards the points for the current clue level) or
  wrong (locks them out of that player). State lives in `quiz_state.extra` and
  buzzes in the `quiz_buzz` table.

> After pulling updates, re-run `supabase-setup.sql` — it's idempotent and adds
> any new columns/tables (e.g. `extra`, `ord`, `quiz_buzz`) without touching data.

## Fairness note

Team pages never load the answer file and only see a round once you've opened
it. The Control Room's answer file is lightly obfuscated (base64), not truly
secret — so keep the Control Room link private. For a friendly three-team game
that's plenty.

## Reset / re-run

Use *Reset entire game* in the Control Room, or bump `QUIZ_ID` in
`quiz-config.js` for a completely clean slate without touching old data.
