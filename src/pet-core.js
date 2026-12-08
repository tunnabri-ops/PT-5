'use strict';
/* PT-5 pet core — pure, dependency-free state machine shared by the
   browser widget, the CLI, the MCP server and the tests. */

const PERSONALITIES = {
  cheerful: {
    label: 'Cheerful',
    lines: {
      idle: ['Nice page you have here.', 'I polished my pixels for you.', 'What are we building today?', 'Hydrate. I insist.'],
      hungry: ['My tummy is doing a drum solo.', 'Snack o\u2019clock?', 'I could eat a whole sprite sheet.'],
      sleepy: ['Eyelids: heavy. Spirits: high.', 'Five more minutes\u2026', 'Dreaming of bigger viewports.'],
      fed: ['Yum! Five stars.', 'That hit the spot.', 'Chef\u2019s kiss. Literally.'],
      played: ['Again! Again!', 'Best. Day. Ever.', 'I am speed.'],
      petted: ['Purr mode: on.', 'Right there. Perfect.', 'You are my favourite human.'],
      focus: ['Focus mode. I will guard the tab.', 'Deep work. I believe in you.', 'Timer running. No doomscrolling.'],
      done: ['Session complete! Stretch time.', 'You did it. I witnessed greatness.', 'Break earned.'],
    },
  },
  calm: {
    label: 'Calm',
    lines: {
      idle: ['All is well here.', 'Breathe in. Breathe out.', 'A quiet moment is a good moment.'],
      hungry: ['A small snack would be welcome.', 'Energy is running low.'],
      sleepy: ['Rest is part of the work.', 'Time to dim the lights.'],
      fed: ['Thank you. That helps.', 'Nourished and grateful.'],
      played: ['That was pleasant.', 'Gentle joy.'],
      petted: ['Warmth received.', 'Steady now.'],
      focus: ['One thing at a time.', 'Begin when ready.'],
      done: ['Well done. Rest now.', 'Complete. Let it settle.'],
    },
  },
  snarky: {
    label: 'Snarky',
    lines: {
      idle: ['Yes, I live here now. Rent is due in snacks.', 'Nice tabs. All 47 of them.', 'I saw that typo.'],
      hungry: ['Starving. Dramatically.', 'Feed me or I unionise.'],
      sleepy: ['I am not tired, you are tired.', 'Wake me when the build passes.'],
      fed: ['Acceptable. Barely.', 'Fine, you may keep me.'],
      played: ['I let you win.', 'Cardio? In this economy?'],
      petted: ['I tolerate this. Continue.', 'Do not tell the other pets.'],
      focus: ['Focus. I will judge silently.', 'Timer on. Excuses off.'],
      done: ['Done already? Show-off.', 'Break. You have earned my respect. Briefly.'],
    },
  },
};

const COLORS = {
  mint:  { body: '#34d399', belly: '#d1fae5', cheek: '#fda4af', ear: '#059669' },
  peach: { body: '#fbbf24', belly: '#fef3c7', cheek: '#fb7185', ear: '#d97706' },
  sky:   { body: '#38bdf8', belly: '#e0f2fe', cheek: '#fda4af', ear: '#0284c7' },
  grape: { body: '#a78bfa', belly: '#ede9fe', cheek: '#f9a8d4', ear: '#7c3aed' },
  rose:  { body: '#fb7185', belly: '#ffe4e6', cheek: '#fda4af', ear: '#e11d48' },
};

const clamp = (v, lo = 0, hi = 100) => Math.min(hi, Math.max(lo, v));
const round2 = (v) => Math.round(v * 100) / 100;

function defaultState(now = Date.now()) {
  return {
    name: 'Pixel', personality: 'cheerful', color: 'mint',
    hunger: 80, energy: 85, happiness: 75, xp: 0,
    sleeping: false, bornAt: now, lastTick: now,
    stats: { fed: 0, played: 0, petted: 0, focusSessions: 0, focusMinutes: 0 },
  };
}

function validateConfig(cfg = {}) {
  const errors = [];
  if (cfg.name !== undefined && (typeof cfg.name !== 'string' || !cfg.name.trim() || cfg.name.length > 24))
    errors.push('name must be 1-24 characters');
  if (cfg.personality !== undefined && !PERSONALITIES[cfg.personality])
    errors.push(`personality must be one of: ${Object.keys(PERSONALITIES).join(', ')}`);
  if (cfg.color !== undefined && !COLORS[cfg.color])
    errors.push(`color must be one of: ${Object.keys(COLORS).join(', ')}`);
  if (cfg.position !== undefined && !['bottom-right', 'bottom-left'].includes(cfg.position))
    errors.push('position must be bottom-right or bottom-left');
  if (cfg.roam !== undefined && typeof cfg.roam !== 'boolean')
    errors.push('roam must be a boolean');
  return errors;
}

function createPet(cfg = {}, now = Date.now()) {
  const errors = validateConfig(cfg);
  if (errors.length) throw new Error(errors.join('; '));
  const s = defaultState(now);
  if (cfg.name) s.name = cfg.name.trim();
  if (cfg.personality) s.personality = cfg.personality;
  if (cfg.color) s.color = cfg.color;
  return s;
}

function levelOf(xp) { return Math.floor(Math.sqrt(Math.max(0, xp) / 50)) + 1; }
function xpForLevel(level) { return 50 * (level - 1) * (level - 1); }

function moodOf(s) {
  if (s.sleeping) return 'sleeping';
  if (s.hunger < 25) return 'hungry';
  if (s.energy < 25) return 'sleepy';
  if (s.happiness >= 80) return 'joyful';
  if (s.happiness < 35) return 'gloomy';
  return 'content';
}

/* Advance time. Rates per hour: hunger -6, happiness drifts toward the
   average of hunger/energy; sleeping restores energy +25/h, awake -4/h.
   Capped at 72h so a long absence never zeroes the pet unfairly. */
function tick(s, now = Date.now()) {
  const hours = Math.min(72, Math.max(0, (now - s.lastTick) / 3600000));
  if (hours === 0) return { ...s, lastTick: now };
  const hunger = clamp(s.hunger - 6 * hours);
  const energy = clamp(s.energy + (s.sleeping ? 25 : -4) * hours);
  const target = (hunger + energy) / 2;
  const happiness = clamp(s.happiness + (target - s.happiness) * Math.min(1, hours / 6));
  return { ...s, hunger: round2(hunger), energy: round2(energy),
           happiness: round2(happiness), lastTick: now };
}

const ACTIONS = {
  feed:  { hunger: +35, happiness: +6,  energy: +2,  xp: 5,  stat: 'fed',    line: 'fed' },
  play:  { hunger: -8,  happiness: +18, energy: -12, xp: 10, stat: 'played', line: 'played' },
  pet:   { hunger: 0,   happiness: +10, energy: +1,  xp: 3,  stat: 'petted', line: 'petted' },
};

function act(s, action, now = Date.now()) {
  let state = tick(s, now);
  if (action === 'sleep') {
    if (state.sleeping) return { state, line: null, note: 'already sleeping' };
    return { state: { ...state, sleeping: true }, line: lineFor(state, 'sleepy'), note: 'went to sleep' };
  }
  if (action === 'wake') {
    if (!state.sleeping) return { state, line: null, note: 'already awake' };
    return { state: { ...state, sleeping: false }, line: lineFor(state, 'idle'), note: 'woke up' };
  }
  const a = ACTIONS[action];
  if (!a) throw new Error(`unknown action: ${action} (use feed, play, pet, sleep, wake)`);
  if (state.sleeping) return { state, line: null, note: 'sleeping — wake first' };
  if (action === 'play' && state.energy < 15)
    return { state, line: lineFor(state, 'sleepy'), note: 'too tired to play' };
  if (action === 'feed' && state.hunger > 95)
    return { state, line: lineFor(state, 'fed'), note: 'already full' };
  state = {
    ...state,
    hunger: clamp(state.hunger + a.hunger),
    energy: clamp(state.energy + a.energy),
    happiness: clamp(state.happiness + a.happiness),
    xp: state.xp + a.xp,
    stats: { ...state.stats, [a.stat]: state.stats[a.stat] + 1 },
  };
  return { state, line: lineFor(state, a.line), note: 'ok' };
}

/* Deterministic line pick (seeded) so tests and CLI output are stable. */
function lineFor(s, kind, seed) {
  const p = PERSONALITIES[s.personality] || PERSONALITIES.cheerful;
  const pool = p.lines[kind] || p.lines.idle;
  const n = seed === undefined
    ? Math.floor(Math.random() * pool.length)
    : Math.abs(Math.floor(seed)) % pool.length;
  return pool[n];
}

function ambientLine(s, seed) {
  const m = moodOf(s);
  const kind = m === 'hungry' ? 'hungry' : (m === 'sleepy' || m === 'sleeping') ? 'sleepy' : 'idle';
  return lineFor(s, kind, seed);
}

/* Focus (pomodoro) session bookkeeping. */
function completeFocus(s, minutes, now = Date.now()) {
  if (!(minutes > 0) || minutes > 480) throw new Error('minutes must be 1-480');
  const state = tick(s, now);
  return {
    state: { ...state, sleeping: false, xp: state.xp + Math.round(minutes),
      happiness: clamp(state.happiness + 8),
      stats: { ...state.stats, focusSessions: state.stats.focusSessions + 1,
               focusMinutes: state.stats.focusMinutes + minutes } },
    line: lineFor(state, 'done'),
  };
}

function summary(s, now = Date.now()) {
  const t = tick(s, now);
  const level = levelOf(t.xp);
  return {
    name: t.name, personality: t.personality, color: t.color,
    mood: moodOf(t), sleeping: t.sleeping,
    hunger: Math.round(t.hunger), energy: Math.round(t.energy),
    happiness: Math.round(t.happiness),
    level, xp: t.xp, xpIntoLevel: t.xp - xpForLevel(level),
    xpToNextLevel: xpForLevel(level + 1) - t.xp,
    ageDays: Math.max(0, Math.floor((now - t.bornAt) / 86400000)),
    stats: { ...t.stats },
  };
}

/* The copy-paste embed snippet for any website. */
function embedSnippet(cfg = {}, src = 'https://cdn.jsdelivr.net/gh/tunnabri-ops/PT-5@main/src/pet.js') {
  const errors = validateConfig(cfg);
  if (errors.length) throw new Error(errors.join('; '));
  const attrs = [];
  if (cfg.name) attrs.push(`data-name="${escapeAttr(cfg.name)}"`);
  if (cfg.personality) attrs.push(`data-personality="${cfg.personality}"`);
  if (cfg.color) attrs.push(`data-color="${cfg.color}"`);
  if (cfg.position) attrs.push(`data-position="${cfg.position}"`);
  if (cfg.roam === false) attrs.push('data-roam="false"');
  return `<script src="${src}"${attrs.length ? ' ' + attrs.join(' ') : ''} defer></script>`;
}

function escapeAttr(v) {
  return String(v).replace(/&/g, '&amp;').replace(/"/g, '&quot;')
    .replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/* Simulate care over N days with a simple routine, for planning/CLI. */
function simulate(cfg = {}, days = 7) {
  if (!(days >= 1) || days > 365) throw new Error('days must be 1-365');
  let s = createPet(cfg, 0);
  for (let d = 0; d < days; d++) {
    const base = d * 86400000;
    s = act(s, 'wake', base + 8 * 3600000).state;
    s = act(s, 'feed', base + 9 * 3600000).state;
    s = act(s, 'play', base + 13 * 3600000).state;
    s = act(s, 'feed', base + 19 * 3600000).state;
    s = act(s, 'pet', base + 21 * 3600000).state;
    s = act(s, 'sleep', base + 23 * 3600000).state;
  }
  return summary(s, days * 86400000);
}

const api = { PERSONALITIES, COLORS, createPet, validateConfig, tick, act,
  moodOf, lineFor, ambientLine, completeFocus, summary, embedSnippet,
  simulate, levelOf, xpForLevel, clamp };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
if (typeof window !== 'undefined') window.PT5Core = api;
