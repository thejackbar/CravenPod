/* =====================================================================
   That's So Craven Quiz — content (questions only, NO answers)
   ---------------------------------------------------------------------
   This file ships to every page, including the team pages, so it must
   never contain the correct answers. The answers live in quiz-answers.js,
   which is only loaded by the (passcode-locked) Control Room and is only
   pushed to the screen/team pages at the moment you click "Reveal".
   ===================================================================== */
window.QUIZ_CONTENT = {

  /* The order the night runs in. */
  flow: [
    'intro',
    'round-1', 'minigame-1',
    'round-2', 'minigame-2',
    'round-3', 'minigame-3',
    'round-4', 'minigame-4',
    'round-5',
    'finale',
  ],

  stages: {

    /* ---------------------------------------------------------------- */
    'round-1': {
      kind: 'round',
      label: 'Round One',
      title: 'Statistics',
      blurb: 'Five questions on the cold, hard numbers of the season just gone.',
      format: 'list',
      questions: [
        { n: 1, text: 'Fulham finished 11th in the Premier League for the second season running. How many points did we end on?' },
        { n: 2, text: 'After Bernd Leno, who played the most minutes for Fulham this season (all competitions)?' },
        { n: 3, text: 'How many players did Fulham use in the Premier League this season?' },
        { n: 4, text: 'Who was subbed on the most this season in all competitions?' },
        { n: 5, text: 'We beat Wycombe on penalties in the FA Cup 5–4. Name the two players who missed penalties for Fulham.' },
      ],
    },

    /* ---------------------------------------------------------------- */
    'minigame-1': {
      kind: 'minigame',
      label: 'Mini Game One',
      title: 'Transfermarkt Player Values',
      blurb: 'Closest to the market gets the points.',
      instructions: 'Give the current Transfermarkt value for each of the five players. The quizmaster adds up how far each team is off across all five — the closest total scores 5 points, the next 3 points, and last place 1 point.',
      format: 'players',
      questions: [
        { n: 1, text: 'Emile Smith Rowe' },
        { n: 2, text: 'Joachim Andersen' },
        { n: 3, text: 'Josh King' },
        { n: 4, text: 'Kenny Tete' },
        { n: 5, text: 'Harrison Reed' },
      ],
      inputs: [
        { key: 'p1', label: 'Emile Smith Rowe', placeholder: 'e.g. €18m' },
        { key: 'p2', label: 'Joachim Andersen', placeholder: 'e.g. €18m' },
        { key: 'p3', label: 'Josh King',        placeholder: 'e.g. €18m' },
        { key: 'p4', label: 'Kenny Tete',       placeholder: 'e.g. €18m' },
        { key: 'p5', label: 'Harrison Reed',    placeholder: 'e.g. €18m' },
      ],
    },

    /* ---------------------------------------------------------------- */
    'round-2': {
      kind: 'round',
      label: 'Round Two',
      title: 'Moments',
      blurb: 'The season in five turning points.',
      format: 'list',
      questions: [
        { n: 1, text: 'Marco Silva managed his final Fulham game on the final day. How many games did he take charge of across his five years? (Bonus point for the exact W–D–L record.)' },
        { n: 2, text: 'Apart from Fulham and Benfica, name at least three clubs Marco Silva previously managed.' },
        { n: 3, text: 'Fulham Women went the entire league season unbeaten. How many points did they drop?' },
        { n: 4, text: 'Name at least three sides Fulham played in pre-season.' },
        { n: 5, text: 'Who was named Scholar of the Year?' },
      ],
    },

    /* ---------------------------------------------------------------- */
    'minigame-2': {
      kind: 'minigame',
      label: 'Mini Game Two',
      title: 'Starting XI',
      blurb: 'Fulham vs Chelsea — Craven Cottage, January 2026.',
      instructions: 'Taking turns, name the starting XI from both teams in any order. Get one wrong and you’re out; your teammate continues. Name a player who only came off the bench and you earn another guess. Jot your line-ups below if it helps.',
      context: 'Fulham vs Chelsea — Craven Cottage, January 2026',
      format: 'startingXI',
      questions: [
        { n: 1, text: 'Name the Fulham starting XI' },
        { n: 2, text: 'Name the Chelsea starting XI' },
      ],
      inputs: [
        { key: 'fulham',  label: 'Fulham XI',  placeholder: 'One name per line…', type: 'textarea' },
        { key: 'chelsea', label: 'Chelsea XI', placeholder: 'One name per line…', type: 'textarea' },
      ],
    },

    /* ---------------------------------------------------------------- */
    'round-3': {
      kind: 'round',
      label: 'Round Three',
      title: 'Anagrams',
      blurb: 'Five scrambled Cottagers. Unscramble the names.',
      format: 'anagrams',
      questions: [
        { n: 1, text: 'Bay Van Slice' },
        { n: 2, text: 'Cory Inmate' },
        { n: 3, text: 'Casual Ski' },
        { n: 4, text: 'Adore Shriner' },
        { n: 5, text: 'Wax Boilie' },
      ],
      inputs: [
        { key: 'q1', label: 'Bay Van Slice',  placeholder: 'Who is it?' },
        { key: 'q2', label: 'Cory Inmate',    placeholder: 'Who is it?' },
        { key: 'q3', label: 'Casual Ski',     placeholder: 'Who is it?' },
        { key: 'q4', label: 'Adore Shriner',  placeholder: 'Who is it?' },
        { key: 'q5', label: 'Wax Boilie',     placeholder: 'Who is it?' },
      ],
    },

    /* ---------------------------------------------------------------- */
    'minigame-3': {
      kind: 'minigame',
      label: 'Mini Game Three',
      title: 'FFC Algebra',
      blurb: 'One long equation. One number at the end.',
      instructions: 'Each clue below has a numerical answer. Work down the equation in order (top to bottom — not normal maths precedence) to reach a final number. Every player works it out individually; the team’s two answers are added together and divided by two for your team total.',
      format: 'algebra',
      equation: [
        { line: 'Number of points Fulham ended the season on', op: '' },
        { line: 'Issa Diop’s shirt number', op: '−' },
        { line: 'Ryan Sessegnon’s league goals', op: '+' },
        { line: 'FA Cup goals scored by Kevin', op: '÷' },
        { line: 'Sasa Lukic’s yellow cards', op: '×' },
        { line: 'Sub appearances by Oscar Bobb', op: '−' },
      ],
      questions: [
        { n: 1, text: 'Work through the equation above and give your final number.' },
      ],
      inputs: [
        { key: 'final', label: 'Your final answer', placeholder: 'A single number', type: 'number' },
      ],
    },

    /* ---------------------------------------------------------------- */
    'round-4': {
      kind: 'round',
      label: 'Round Four',
      title: 'Odd One Out',
      blurb: 'Three belong together. One doesn’t. Spot it.',
      format: 'oddoneout',
      questions: [
        { n: 1, text: 'Fulham Managers',                            options: ['Alfred Burns', 'Harry Bradshaw', 'Phil Kelso', 'Joe Bradshaw'] },
        { n: 2, text: 'Most Expensive Transfers',                   options: ['Kevin', 'Aleksandar Mitrović', 'Calvin Bassey', 'Steve Marlet'] },
        { n: 3, text: 'Player of the Season',                       options: ['Tim Ream', 'Callum Chambers', 'Ryan Sessegnon', 'Ashkan Dejagah'] },
        { n: 4, text: '100+ Fulham Goals',                          options: ['Johnny Haynes', 'Les Barrett', 'Bedford Jezzard', 'Aleksandar Mitrović'] },
        { n: 5, text: 'Never Missed a Fulham Premier League Penalty', options: ['Raúl Jiménez', 'Heidar Helguson', 'Andreas Pereira', 'Collins John'] },
      ],
      inputs: [
        { key: 'q1', label: 'Fulham Managers',                            type: 'select', from: 0 },
        { key: 'q2', label: 'Most Expensive Transfers',                   type: 'select', from: 1 },
        { key: 'q3', label: 'Player of the Season',                       type: 'select', from: 2 },
        { key: 'q4', label: '100+ Fulham Goals',                          type: 'select', from: 3 },
        { key: 'q5', label: 'Never Missed a Fulham Premier League Penalty', type: 'select', from: 4 },
      ],
    },

    /* ---------------------------------------------------------------- */
    'minigame-4': {
      kind: 'minigame',
      label: 'Mini Game Four',
      title: 'Who Am I?',
      blurb: 'Three mystery Cottagers, five clues each.',
      instructions: 'Identify the Fulham player, past or present, from the clues. Guess after clue 1 for 5 points, after clue 2 for 4 points, and so on down to 1 point. Guess wrong and you’re out for that player.',
      format: 'whoami',
      players: [
        {
          label: 'Player One',
          clues: [
            { pts: 5, text: 'I was born in Derby in the late 1960s.' },
            { pts: 4, text: 'I began my career at Doncaster Rovers.' },
            { pts: 3, text: 'I then spent seven seasons at QPR.' },
            { pts: 2, text: 'A left-back, I made nearly 500 appearances but never won an international cap.' },
            { pts: 1, text: 'I was Fulham’s first-choice from 1998–2003, winning the 2001 First Division title and the 2002 Intertoto Cup.' },
          ],
        },
        {
          label: 'Player Two',
          clues: [
            { pts: 5, text: 'I was born in Portugal.' },
            { pts: 4, text: 'I joined Fulham from Balham FC.' },
            { pts: 3, text: 'I won the German Super Cup with RB Leipzig.' },
            { pts: 2, text: 'I am a traitor and plied my trade at Brentford.' },
            { pts: 1, text: 'I came through Fulham’s academy and scored 11 in our 2021–22 title win before joining Liverpool for £5m.' },
          ],
        },
        {
          label: 'Player Three',
          clues: [
            { pts: 5, text: 'I am not known by my birth name.' },
            { pts: 4, text: 'I have family members who are also professional footballers.' },
            { pts: 3, text: 'I hold a Guinness World Record — fastest to hit both posts and the crossbar (7.75 seconds).' },
            { pts: 2, text: 'I was the first player born in the 2000s to score in English football, before a £25m move to Spurs.' },
            { pts: 1, text: 'A left-back who came through Fulham’s academy, left for Tottenham, and has since returned to the Cottage.' },
          ],
        },
      ],
      questions: [
        { n: 1, text: 'Player One' },
        { n: 2, text: 'Player Two' },
        { n: 3, text: 'Player Three' },
      ],
      inputs: [
        { key: 'g1', label: 'Player One',   placeholder: 'Your guess' },
        { key: 'g2', label: 'Player Two',   placeholder: 'Your guess' },
        { key: 'g3', label: 'Player Three', placeholder: 'Your guess' },
      ],
    },

    /* ---------------------------------------------------------------- */
    'round-5': {
      kind: 'round',
      label: 'Round Five',
      title: 'General Knowledge',
      blurb: 'A little bit of everything to finish.',
      format: 'list',
      questions: [
        { n: 1, text: 'What year was Fulham FC founded?' },
        { n: 2, text: 'Name the three players inducted into Forever Fulham this season.' },
        { n: 3, text: 'How many Champions Leagues has Álvaro Arbeloa won?' },
        { n: 4, text: 'How many players who were at Fulham at the time were selected for the Qatar 2022 World Cup?' },
        { n: 5, text: 'By what percentage did Fulham raise season-ticket prices for 2026/27?' },
      ],
    },
  },
};
