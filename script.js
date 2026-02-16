const STORAGE_KEY = 'padel-score-keeper';
const POINTS = [0, 15, 30, 40];
const GAMES_TO_WIN_SET = 6;
const GAMES_LEAD_TO_WIN_SET = 2;
const TIEBREAK_POINTS_TO_WIN = 7;
const TIEBREAK_LEAD = 2;
const SETS_TO_WIN_MATCH = 2;

// Confetti colors for match-win celebration
const CONFETTI_COLORS = ['#ff6b6b', '#ffd93d', '#6bcb77', '#4d96ff', '#9b59b6', '#e67e22', '#1abc9c', '#e74c3c'];

const SOUND_STORAGE_KEY = STORAGE_KEY + '-sound';
let soundOn = true;
let audioCtx = null;
function getAudioContext() {
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  return audioCtx;
}

function playPop() {
  if (!soundOn) return;
  try {
    const ctx = getAudioContext();
    if (ctx.state === 'suspended') ctx.resume();
    const t0 = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(480, t0);
    osc.frequency.setValueAtTime(120, t0 + 0.03);
    osc.frequency.setValueAtTime(220, t0 + 0.05);
    osc.frequency.setValueAtTime(80, t0 + 0.08);
    gain.gain.setValueAtTime(0.2, t0);
    gain.gain.setValueAtTime(0.15, t0 + 0.03);
    gain.gain.setValueAtTime(0.08, t0 + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.1);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + 0.11);
  } catch (e) {}
}

function playSwoosh() {
  if (!soundOn) return;
  try {
    const ctx = getAudioContext();
    if (ctx.state === 'suspended') ctx.resume();
    const t0 = ctx.currentTime;
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();
    osc1.type = 'sine';
    osc2.type = 'triangle';
    osc1.frequency.setValueAtTime(392, t0);
    osc2.frequency.setValueAtTime(523, t0);
    osc1.frequency.exponentialRampToValueAtTime(262, t0 + 0.12);
    osc2.frequency.exponentialRampToValueAtTime(349, t0 + 0.12);
    osc1.frequency.exponentialRampToValueAtTime(180, t0 + 0.28);
    osc2.frequency.exponentialRampToValueAtTime(240, t0 + 0.28);
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(0.22, t0 + 0.02);
    gain.gain.setValueAtTime(0.22, t0 + 0.1);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.3);
    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(ctx.destination);
    osc1.start(t0);
    osc2.start(t0);
    osc1.stop(t0 + 0.32);
    osc2.stop(t0 + 0.32);
  } catch (e) {}
}

function playApplause() {
  if (!soundOn) return;
  try {
    const ctx = getAudioContext();
    if (ctx.state === 'suspended') ctx.resume();
    const t0 = ctx.currentTime;
    const notes = [523, 659, 784, 1047];
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, t0);
    gain.connect(ctx.destination);
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      osc.connect(gain);
      const start = t0 + i * 0.08;
      osc.start(start);
      osc.stop(start + 0.2);
    });
    gain.gain.linearRampToValueAtTime(0.28, t0 + 0.02);
    gain.gain.setValueAtTime(0.28, t0 + 0.25);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.38);
    const burstLen = Math.floor(0.04 * ctx.sampleRate);
    const buffer = ctx.createBuffer(1, burstLen, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < burstLen; i++) {
      const t = i / burstLen;
      data[i] = (Math.random() * 2 - 1) * Math.sin(t * Math.PI) * 0.5;
    }
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1600;
    filter.Q.value = 0.6;
    const clapGain = ctx.createGain();
    clapGain.gain.value = 0.45;
    filter.connect(clapGain);
    clapGain.connect(ctx.destination);
    for (let b = 0; b < 18; b++) {
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.connect(filter);
      const when = t0 + 0.35 + (b / 16) * 1.2 + (Math.random() - 0.5) * 0.05;
      src.start(when);
      src.stop(when + 0.05);
    }
  } catch (e) {}
}

// Emoji by score: 15 → 🎉, 30 → 🔥, 40 (and above) → 🏆
function getEmojiForPoints(points) {
  if (points === 1) return '🎉';
  if (points === 2) return '🔥';
  return '🏆';
}

function triggerFloatingEmojis(team, pointsValue) {
  const count = 18;
  const duration = 1800;
  const container = document.createElement('div');
  container.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:9998';
  document.body.appendChild(container);

  const btn = team === 'team1' ? document.getElementById('team-1-point') : document.getElementById('team-2-point');
  const rect = btn ? btn.getBoundingClientRect() : null;
  const centerX = rect ? rect.left + rect.width / 2 : window.innerWidth / 2 + (team === 'team1' ? -80 : 80);
  const baseY = rect ? rect.top + rect.height / 2 : window.innerHeight - 80;

  const emoji = getEmojiForPoints(pointsValue);

  const emojis = [];
  for (let i = 0; i < count; i++) {
    const el = document.createElement('span');
    el.textContent = emoji;
    el.style.cssText = 'position:absolute;font-size:32px;opacity:1;transition:none';
    const x = centerX + (Math.random() - 0.5) * 140;
    el.style.left = x + 'px';
    el.style.top = baseY + 'px';
    container.appendChild(el);
    emojis.push({
      el,
      startX: x,
      startY: baseY,
      vx: (Math.random() - 0.5) * 90,
      vy: -140 - Math.random() * 100
    });
  }

  const start = performance.now();
  function tick(now) {
    const t = (now - start) / duration;
    if (t >= 1) {
      if (container.parentNode) document.body.removeChild(container);
      return;
    }
    const ease = 1 - t * t;
    for (const e of emojis) {
      const dx = e.vx * t;
      const dy = e.vy * t * ease;
      e.el.style.transform = `translate(${dx}px, ${dy}px)`;
      e.el.style.opacity = String(1 - t);
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}

function triggerSetWinConfetti() {
  const particleCount = 200;
  const duration = 3200;
  const gravity = 0.18;
  const container = document.createElement('div');
  container.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:9999;overflow:hidden';
  document.body.appendChild(container);

  const canvas = document.createElement('canvas');
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  container.appendChild(canvas);
  const ctx = canvas.getContext('2d');

  const centerX = canvas.width / 2;
  const centerY = canvas.height / 2;
  const particles = [];
  for (let i = 0; i < particleCount; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 5 + Math.random() * 10;
    particles.push({
      x: centerX,
      y: centerY,
      w: 8 + Math.random() * 10,
      h: 8 + Math.random() * 8,
      vx: speed * Math.cos(angle),
      vy: speed * Math.sin(angle),
      color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
      rotation: Math.random() * 360,
      rotationSpeed: (Math.random() - 0.5) * 15
    });
  }

  function onResize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  window.addEventListener('resize', onResize);

  const start = performance.now();
  function tick(now) {
    const elapsed = now - start;
    if (elapsed > duration) {
      window.removeEventListener('resize', onResize);
      if (container.parentNode) document.body.removeChild(container);
      return;
    }
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const p of particles) {
      p.vy += gravity;
      p.x += p.vx;
      p.y += p.vy;
      p.rotation += p.rotationSpeed;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate((p.rotation * Math.PI) / 180);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}

// DOM elements
let team1NameEl, team2NameEl;
let team1GameScoreEl, team2GameScoreEl;
let setScoreDisplayEl, currentSetLabelEl, tiebreakDisplayEl, team1TbEl, team2TbEl;
let team1PointBtn, team2PointBtn, resetBtn, matchWinnerEl, setsHistoryEl;

// Match state
let state = {
  team1Name: '',
  team2Name: '',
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
  playSwoosh();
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

  triggerSetWinConfetti();

  const setsWon1 = state.sets.filter(s => s.team1 > s.team2).length;
  const setsWon2 = state.sets.filter(s => s.team2 > s.team1).length;
  if (setsWon1 >= SETS_TO_WIN_MATCH || setsWon2 >= SETS_TO_WIN_MATCH) {
    state.matchWinner = setsWon1 >= SETS_TO_WIN_MATCH ? 'team1' : 'team2';
    playApplause();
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

    triggerSetWinConfetti();

    const setsWon1 = state.sets.filter(s => s.team1 > s.team2).length;
    const setsWon2 = state.sets.filter(s => s.team2 > s.team1).length;
    if (setsWon1 >= SETS_TO_WIN_MATCH || setsWon2 >= SETS_TO_WIN_MATCH) {
      state.matchWinner = setsWon1 >= SETS_TO_WIN_MATCH ? 'team1' : 'team2';
      playApplause();
    }
  }
  render();
}

function awardPoint(team) {
  if (state.matchWinner) return;

  playPop();

  if (!state.inTiebreak) {
    const nextTeam1 = state.team1Points + (team === 'team1' ? 1 : 0);
    const nextTeam2 = state.team2Points + (team === 'team2' ? 1 : 0);
    const gameWon = gameWonBy(nextTeam1, nextTeam2) === team;
    if (!gameWon) {
      const pointsValue = team === 'team1' ? nextTeam1 : nextTeam2;
      triggerFloatingEmojis(team, pointsValue);
    }
  } else {
    const pointsValue = team === 'team1' ? state.team1Tb + 1 : state.team2Tb + 1;
    triggerFloatingEmojis(team, pointsValue);
  }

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
    const name = state.matchWinner === 'team1'
      ? (state.team1Name || 'Team 1')
      : (state.team2Name || 'Team 2');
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
  try {
    const s = localStorage.getItem(SOUND_STORAGE_KEY);
    if (s !== null) soundOn = s === 'true';
  } catch (e) {}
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

let soundCheckboxEl = null;

function setupListeners() {
  soundCheckboxEl = document.getElementById('sound-checkbox');
  const soundIconEl = document.querySelector('.sound-toggle-icon');
  if (soundCheckboxEl) {
    soundCheckboxEl.checked = soundOn;
    soundCheckboxEl.setAttribute('aria-checked', String(soundOn));
    if (soundIconEl) soundIconEl.textContent = soundOn ? '🔊' : '🔇';
    soundCheckboxEl.addEventListener('change', () => {
      soundOn = soundCheckboxEl.checked;
      soundCheckboxEl.setAttribute('aria-checked', String(soundOn));
      if (soundIconEl) soundIconEl.textContent = soundOn ? '🔊' : '🔇';
      try { localStorage.setItem(SOUND_STORAGE_KEY, String(soundOn)); } catch (e) {}
    });
  }
  if (team1NameEl) {
    team1NameEl.addEventListener('change', () => { state.team1Name = team1NameEl.value.trim() || 'Team 1'; saveState(); });
    team1NameEl.addEventListener('blur', () => { state.team1Name = team1NameEl.value.trim() || 'Team 1'; saveState(); });
  }
  if (team2NameEl) {
    team2NameEl.addEventListener('change', () => { state.team2Name = team2NameEl.value.trim() || 'Team 2'; saveState(); });
    team2NameEl.addEventListener('blur', () => { state.team2Name = team2NameEl.value.trim() || 'Team 2'; saveState(); });
  }

  // Point buttons: add one point to the selected team
  document.body.addEventListener('click', (e) => {
    const id = e.target && e.target.id;
    if (id === 'team-1-point') incrementTeamA();
    else if (id === 'team-2-point') incrementTeamB();
  });
  if (resetBtn) resetBtn.addEventListener('click', resetMatch);
}

bindElements();
loadState();
setupListeners();
