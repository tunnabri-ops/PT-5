'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const core = require('../src/pet-core.js');

const H = 3600000;

test('createPet applies defaults and config', () => {
  const p = core.createPet({}, 0);
  assert.equal(p.name, 'Pixel');
  assert.equal(p.hunger, 80);
  const q = core.createPet({ name: ' Mochi ', personality: 'snarky', color: 'rose' }, 0);
  assert.equal(q.name, 'Mochi');
  assert.equal(q.personality, 'snarky');
});

test('validateConfig catches bad values', () => {
  assert.deepEqual(core.validateConfig({ name: 'Ok', color: 'sky' }), []);
  assert.equal(core.validateConfig({ color: 'neon' }).length, 1);
  assert.equal(core.validateConfig({ personality: 'loud' }).length, 1);
  assert.equal(core.validateConfig({ name: '' }).length, 1);
  assert.throws(() => core.createPet({ color: 'neon' }), /color/);
});

test('tick decays hunger and energy while awake', () => {
  const p = core.createPet({}, 0);
  const t = core.tick(p, 10 * H);
  assert.equal(t.hunger, 20); // 80 - 6*10
  assert.equal(t.energy, 45); // 85 - 4*10
});

test('sleeping restores energy, capped at 100 and 72h', () => {
  const p = { ...core.createPet({}, 0), sleeping: true, energy: 10 };
  assert.equal(core.tick(p, 2 * H).energy, 60);
  assert.equal(core.tick(p, 500 * H).energy, 100);
  assert.equal(core.tick(p, 500 * H).hunger, 0); // decay capped, never negative
});

test('tick never goes backwards in time', () => {
  const p = core.createPet({}, 10 * H);
  const t = core.tick(p, 0);
  assert.equal(t.hunger, 80);
});

test('feed raises hunger and xp, refuses when full', () => {
  const p = { ...core.createPet({}, 0), hunger: 40 };
  const r = core.act(p, 'feed', 0);
  assert.equal(r.state.hunger, 75);
  assert.equal(r.state.xp, 5);
  assert.equal(r.state.stats.fed, 1);
  assert.ok(r.line);
  const full = core.act({ ...p, hunger: 99 }, 'feed', 0);
  assert.equal(full.note, 'already full');
  assert.equal(full.state.stats.fed, 0);
});

test('play costs energy and is refused when exhausted', () => {
  const p = core.createPet({}, 0);
  const r = core.act(p, 'play', 0);
  assert.equal(r.state.energy, 73);
  assert.equal(r.state.happiness, 93);
  const tired = core.act({ ...p, energy: 10 }, 'play', 0);
  assert.equal(tired.note, 'too tired to play');
});

test('sleep/wake transitions and sleeping guard', () => {
  const p = core.createPet({}, 0);
  const s = core.act(p, 'sleep', 0);
  assert.equal(s.state.sleeping, true);
  assert.equal(core.act(s.state, 'sleep', 0).note, 'already sleeping');
  assert.equal(core.act(s.state, 'feed', 0).note, 'sleeping — wake first');
  const w = core.act(s.state, 'wake', 8 * H);
  assert.equal(w.state.sleeping, false);
  assert.equal(w.state.energy, 100);
  assert.equal(core.act(w.state, 'wake', 8 * H).note, 'already awake');
});

test('unknown action throws', () => {
  assert.throws(() => core.act(core.createPet({}, 0), 'dance', 0), /unknown action/);
});

test('mood priority: sleeping > hungry > sleepy > joyful/gloomy', () => {
  const base = core.createPet({}, 0);
  assert.equal(core.moodOf({ ...base, sleeping: true, hunger: 0 }), 'sleeping');
  assert.equal(core.moodOf({ ...base, hunger: 10, energy: 10 }), 'hungry');
  assert.equal(core.moodOf({ ...base, energy: 10 }), 'sleepy');
  assert.equal(core.moodOf({ ...base, happiness: 95 }), 'joyful');
  assert.equal(core.moodOf({ ...base, happiness: 20 }), 'gloomy');
  assert.equal(core.moodOf(base), 'content');
});

test('levels follow the xp curve', () => {
  assert.equal(core.levelOf(0), 1);
  assert.equal(core.levelOf(49), 1);
  assert.equal(core.levelOf(50), 2);
  assert.equal(core.levelOf(200), 3);
  assert.equal(core.xpForLevel(3), 200);
});

test('seeded lines are deterministic and personality-specific', () => {
  const a = core.createPet({ personality: 'cheerful' }, 0);
  const b = core.createPet({ personality: 'snarky' }, 0);
  assert.equal(core.lineFor(a, 'idle', 1), core.lineFor(a, 'idle', 1));
  assert.notEqual(core.lineFor(a, 'idle', 0), core.lineFor(b, 'idle', 0));
  assert.ok(core.PERSONALITIES.calm.lines.done.length >= 2);
});

test('ambient line matches mood', () => {
  const hungry = { ...core.createPet({}, 0), hunger: 5 };
  assert.ok(core.PERSONALITIES.cheerful.lines.hungry.includes(core.ambientLine(hungry, 0)));
});

test('completeFocus awards xp and stats, validates minutes', () => {
  const p = core.createPet({}, 0);
  const r = core.completeFocus(p, 25, 0);
  assert.equal(r.state.xp, 25);
  assert.equal(r.state.stats.focusSessions, 1);
  assert.equal(r.state.stats.focusMinutes, 25);
  assert.throws(() => core.completeFocus(p, 0), /minutes/);
  assert.throws(() => core.completeFocus(p, 999), /minutes/);
});

test('summary reports level progress and age', () => {
  const p = { ...core.createPet({}, 0), xp: 75 };
  const s = core.summary(p, 3 * 24 * H);
  assert.equal(s.level, 2);
  assert.equal(s.xpIntoLevel, 25);
  assert.equal(s.xpToNextLevel, 125);
  assert.equal(s.ageDays, 3);
});

test('embedSnippet builds a safe one-liner', () => {
  const snip = core.embedSnippet({ name: 'A "quoted" <pet>', color: 'sky', roam: false });
  assert.ok(snip.startsWith('<script src="https://cdn.jsdelivr.net/gh/tunnabri-ops/PT-5@main/src/pet.js"'));
  assert.ok(snip.includes('data-name="A &quot;quoted&quot; &lt;pet&gt;"'));
  assert.ok(snip.includes('data-roam="false"'));
  assert.ok(snip.endsWith('defer></script>'));
  assert.throws(() => core.embedSnippet({ color: 'neon' }), /color/);
});

test('simulate a week of care keeps the pet healthy and levelling', () => {
  const s = core.simulate({ name: 'Mochi' }, 7);
  assert.equal(s.name, 'Mochi');
  assert.ok(s.level >= 2, 'level ' + s.level);
  assert.equal(s.stats.fed, 14);
  assert.equal(s.stats.played, 7);
  assert.ok(s.hunger > 0 && s.energy > 0);
  assert.throws(() => core.simulate({}, 0), /days/);
});

test('every personality has every line kind', () => {
  for (const p of Object.values(core.PERSONALITIES)) {
    for (const kind of ['idle', 'hungry', 'sleepy', 'fed', 'played', 'petted', 'focus', 'done']) {
      assert.ok(Array.isArray(p.lines[kind]) && p.lines[kind].length >= 2, kind);
    }
  }
});

test('colors are complete hex palettes', () => {
  for (const c of Object.values(core.COLORS)) {
    for (const k of ['body', 'belly', 'cheek', 'ear']) assert.match(c[k], /^#[0-9a-f]{6}$/);
  }
});
