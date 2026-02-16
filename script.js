const STORAGE_KEY = 'padel-score-keeper';
const POINTS = [0, 15, 30, 40];
const GAMES_TO_WIN_SET = 6;
const GAMES_LEAD_TO_WIN_SET = 2;
const TIEBREAK_POINTS_TO_WIN = 7;
const TIEBREAK_LEAD = 2;
const SETS_TO_WIN_MATCH = 2;

// DOM elements
let team1NameEl, team2NameEl;
let team1GameScoreEl, team2GameScoreEl;
let setScoreDisplayEl, currentSetLabelEl, tiebreakDisplayEl, team1TbEl, team2TbEl;
let team1PointBtn, team2PointBtn, resetBtn, matchWinnerEl, setsHistoryEl;

// Match state
let state = {
  team1Name: 'Team 1',
  team2Name: 'Team 2',
  sets: [],           // [{ team1: 6, team2: 4 }, ...]
  currentSet: 0,      // 0-indexed set we're playing
  team1Games: 0,
  team2Games: 0,
  team1Points: 0,
  team2Points: 0,
  inTiebreak: false,
  team1Tb: 0,
  team2Tb: 0,
  matchWinner: null   // null | 'team1' | 'team2'
};

function getGameScoreLabel(points) {
  points = Math.max(0, points);
  if (points <= 3) return String(POINTS[points]);
  return '40';
}

function getGameScoreDisplay(p1, p2) {
  p1 = Math.max(0, p1);
  p2 = Math.max(0, p2);
  if (p1 <= 3 && p2 <= 3) return { team1: getGameScoreLabel(p1), team2: getGameScoreLabel(p2) };
  if (p1 >= 3 && p2 >= 3) {
    if (p1 === p2) return { team1: 'Deuce', team2: 'Deuce' };
    if (p1 === p2 + 1) return { team1: 'Adv', team2: '40' };
    if (p2 === p1 + 1) return { team1: '40', team2: 'Adv' };
  }
  return { team1: getGameScoreLabel(Math.min(p1, 3)), team2: getGameScoreLabel(Math.min(p2, 3)) };
}

function gameWonBy(team1Points, team2Points) {
  if (team1Points < 3 && team2Points < 3) return null;
  if (team1Points >= 4 && team1Points - team2Points >= 2) return 'team1';
  if (team2Points >= 4 && team2Points - team1Points >= 2) return 'team2';
  return null;
}

function awardGame(winner) {
  if (winner === 'team1') state.team1Games++;
  else state.team2Games++;
  state.team1Points = 0;
  state.team2Points = 0;
  checkSetComplete();
}

function checkSetComplete() {
  const { team1Games, team2Games, inTiebreak } = state;
  if (inTiebreak) return; // tiebreak handled separately

  const lead = Math.abs(team1Games - team2Games);
  const maxGames = Math.max(team1Games, team2Games);

  if (maxGames >= GAMES_TO_WIN_SET && lead >= GAMES_LEAD_TO_WIN_SET) {
    endSet();
    return;
  }
  if (team1Games === GAMES_TO_WIN_SET && team2Games === GAMES_TO_WIN_SET) {
    state.inTiebreak = true;
    state.team1Tb = 0;
    state.team2Tb = 0;
    render();
    return;
  }
  render();
}

function endSet() {
  state.sets.push({ team1: state.team1Games, team2: state.team2Games });
  state.currentSet++;
  state.team1Games = 0;
  state.team2Games = 0;
  state.inTiebreak = false;
  state.team1Tb = 0;
  state.team2Tb = 0;

  const setsWon1 = state.sets.filter(s => s.team1 > s.team2).length;
  const setsWon2 = state.sets.filter(s => s.team2 > s.team1).length;
  if (setsWon1 >= SETS_TO_WIN_MATCH || setsWon2 >= SETS_TO_WIN_MATCH) {
    state.matchWinner = setsWon1 >= SETS_TO_WIN_MATCH ? 'team1' : 'team2';
  }
  render();
}

function awardTiebreakPoint(team) {
  if (team === 'team1') state.team1Tb++;
  else state.team2Tb++;

  const { team1Tb, team2Tb } = state;
  const maxTb = Math.max(team1Tb, team2Tb);
  const lead = Math.abs(team1Tb - team2Tb);

  if (maxTb >= TIEBREAK_POINTS_TO_WIN && lead >= TIEBREAK_LEAD) {
    const tbWinner = team1Tb > team2Tb ? 'team1' : 'team2';
    state.sets.push({
      team1: state.team1Games + (tbWinner === 'team1' ? 1 : 0),
      team2: state.team2Games + (tbWinner === 'team2' ? 1 : 0)
    });
    state.currentSet++;
    state.team1Games = 0;
    state.team2Games = 0;
    state.inTiebreak = false;
    state.team1Tb = 0;
    state.team2Tb = 0;

    const setsWon1 = state.sets.filter(s => s.team1 > s.team2).length;
    const setsWon2 = state.sets.filter(s => s.team2 > s.team1).length;
    if (setsWon1 >= SETS_TO_WIN_MATCH || setsWon2 >= SETS_TO_WIN_MATCH) {
      state.matchWinner = setsWon1 >= SETS_TO_WIN_MATCH ? 'team1' : 'team2';
    }
  }
  render();
}

function awardPoint(team) {
  if (state.matchWinner) return;

  if (state.inTiebreak) {
    awardTiebreakPoint(team);
    saveState();
    return;
  }

  if (team === 'team1') state.team1Points++;
  else state.team2Points++;

  const winner = gameWonBy(state.team1Points, state.team2Points);
  if (winner) awardGame(winner);
  else render();
  saveState();
}

// Ensure no score values are ever negative.
function clampNonNegative() {
  state.team1Points = Math.max(0, state.team1Points);
  state.team2Points = Math.max(0, state.team2Points);
  state.team1Games = Math.max(0, state.team1Games);
  state.team2Games = Math.max(0, state.team2Games);
  state.team1Tb = Math.max(0, state.team1Tb);
  state.team2Tb = Math.max(0, state.team2Tb);
  state.sets = state.sets.map(s => ({
    team1: Math.max(0, s.team1),
    team2: Math.max(0, s.team2)
  }));
}

// Named functions for Team A (Team 1) and Team B (Team 2) – increment and update score divs
function incrementTeamA() {
  awardPoint('team1');
}
function incrementTeamB() {
  awardPoint('team2');
}

function render() {
  team1NameEl.value = state.team1Name;
  team2NameEl.value = state.team2Name;

  if (state.inTiebreak) {
    const tb1 = Math.max(0, state.team1Tb);
    const tb2 = Math.max(0, state.team2Tb);
    team1GameScoreEl.textContent = tb1;
    team2GameScoreEl.textContent = tb2;
    tiebreakDisplayEl.hidden = false;
    team1TbEl.textContent = tb1;
    team2TbEl.textContent = tb2;
  } else {
    const gameScore = getGameScoreDisplay(state.team1Points, state.team2Points);
    team1GameScoreEl.textContent = gameScore.team1;
    team2GameScoreEl.textContent = gameScore.team2;
    tiebreakDisplayEl.hidden = true;
  }

  setScoreDisplayEl.textContent = `${Math.max(0, state.team1Games)} - ${Math.max(0, state.team2Games)}`;
  currentSetLabelEl.textContent = `Set ${state.currentSet + 1}`;

  if (state.sets.length > 0) {
    setsHistoryEl.textContent = state.sets
      .map((s, i) => `Set ${i + 1}: ${Math.max(0, s.team1)}-${Math.max(0, s.team2)}`)
      .join('  ·  ');
    setsHistoryEl.hidden = false;
  } else {
    setsHistoryEl.hidden = true;
  }

  if (state.matchWinner) {
    const name = state.matchWinner === 'team1' ? state.team1Name : state.team2Name;
    matchWinnerEl.querySelector('p').textContent = `Match winner: ${name}`;
    matchWinnerEl.hidden = false;
    if (team1PointBtn) team1PointBtn.disabled = true;
    if (team2PointBtn) team2PointBtn.disabled = true;
  } else {
    matchWinnerEl.hidden = true;
    if (team1PointBtn) team1PointBtn.disabled = false;
    if (team2PointBtn) team2PointBtn.disabled = false;
  }
}

function resetMatch() {
  state = {
    team1Name: state.team1Name,
    team2Name: state.team2Name,
    sets: [],
    currentSet: 0,
    team1Games: 0,
    team2Games: 0,
    team1Points: 0,
    team2Points: 0,
    inTiebreak: false,
    team1Tb: 0,
    team2Tb: 0,
    matchWinner: null
  };
  render();
  saveState();
}

function saveState() {
  const data = {
    team1Name: state.team1Name,
    team2Name: state.team2Name,
    sets: state.sets,
    currentSet: state.currentSet,
    team1Games: state.team1Games,
    team2Games: state.team2Games,
    team1Points: state.team1Points,
    team2Points: state.team2Points,
    inTiebreak: state.inTiebreak,
    team1Tb: state.team1Tb,
    team2Tb: state.team2Tb,
    matchWinner: state.matchWinner
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function loadState() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const data = JSON.parse(saved);
      if (data.team1Name != null) state.team1Name = data.team1Name;
      if (data.team2Name != null) state.team2Name = data.team2Name;
      if (Array.isArray(data.sets)) state.sets = data.sets;
      if (typeof data.currentSet === 'number') state.currentSet = data.currentSet;
      if (typeof data.team1Games === 'number') state.team1Games = data.team1Games;
      if (typeof data.team2Games === 'number') state.team2Games = data.team2Games;
      if (typeof data.team1Points === 'number') state.team1Points = data.team1Points;
      if (typeof data.team2Points === 'number') state.team2Points = data.team2Points;
      if (typeof data.inTiebreak === 'boolean') state.inTiebreak = data.inTiebreak;
      if (typeof data.team1Tb === 'number') state.team1Tb = data.team1Tb;
      if (typeof data.team2Tb === 'number') state.team2Tb = data.team2Tb;
      if (data.matchWinner != null) state.matchWinner = data.matchWinner;
    }
  } catch (e) {
    console.warn('Could not load saved state:', e);
  }
  clampNonNegative();
  render();
}

function bindElements() {
  team1NameEl = document.getElementById('team-1-name');
  team2NameEl = document.getElementById('team-2-name');
  team1GameScoreEl = document.getElementById('team-1-game-score');
  team2GameScoreEl = document.getElementById('team-2-game-score');
  setScoreDisplayEl = document.getElementById('set-score-display');
  currentSetLabelEl = document.getElementById('current-set-label');
  tiebreakDisplayEl = document.getElementById('tiebreak-display');
  team1TbEl = document.getElementById('team-1-tb');
  team2TbEl = document.getElementById('team-2-tb');
  team1PointBtn = document.getElementById('team-1-point');
  team2PointBtn = document.getElementById('team-2-point');
  resetBtn = document.getElementById('reset-btn');
  matchWinnerEl = document.getElementById('match-winner');
  setsHistoryEl = document.getElementById('sets-history');
}

function setupListeners() {
  if (team1NameEl) {
    team1NameEl.addEventListener('change', () => { state.team1Name = team1NameEl.value.trim() || 'Team 1'; saveState(); });
    team1NameEl.addEventListener('blur', () => { state.team1Name = team1NameEl.value.trim() || 'Team 1'; saveState(); });
  }
  if (team2NameEl) {
    team2NameEl.addEventListener('change', () => { state.team2Name = team2NameEl.value.trim() || 'Team 2'; saveState(); });
    team2NameEl.addEventListener('blur', () => { state.team2Name = team2NameEl.value.trim() || 'Team 2'; saveState(); });
  }

  // Point buttons: add one point to the selected team
  const main = document.querySelector('main');
  if (main) {
    main.addEventListener('click', (e) => {
      const id = e.target && e.target.id;
      if (id === 'team-1-point') incrementTeamA();
      else if (id === 'team-2-point') incrementTeamB();
    });
  }
  if (resetBtn) resetBtn.addEventListener('click', resetMatch);
}

bindElements();
loadState();
setupListeners();
