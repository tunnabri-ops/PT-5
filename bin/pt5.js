#!/usr/bin/env node
'use strict';
const fs = require('fs');
const core = require('../src/pet-core.js');

const [cmd, ...args] = process.argv.slice(2);
function flag(name, fallback) {
  const i = args.indexOf('--' + name);
  return i >= 0 && args[i + 1] !== undefined ? args[i + 1] : fallback;
}
function cfgFromFlags() {
  return {
    name: flag('name', undefined),
    personality: flag('personality', undefined),
    color: flag('color', undefined),
    position: flag('position', undefined),
    roam: args.includes('--no-roam') ? false : undefined,
  };
}
const clean = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined));

try {
  if (cmd === 'snippet') {
    console.log(core.embedSnippet(clean(cfgFromFlags()), flag('src', undefined)));
  } else if (cmd === 'validate') {
    const file = args[0];
    if (!file) throw new Error('usage: pt5 validate <config.json>');
    const cfg = JSON.parse(fs.readFileSync(file, 'utf8'));
    const errors = core.validateConfig(cfg);
    if (errors.length) { console.error('invalid:\n- ' + errors.join('\n- ')); process.exit(1); }
    console.log('valid config:', JSON.stringify(cfg));
    console.log(core.embedSnippet(cfg));
  } else if (cmd === 'simulate') {
    const days = Number(flag('days', '7'));
    console.log(JSON.stringify(core.simulate(clean(cfgFromFlags()), days), null, 2));
  } else if (cmd === 'say') {
    const pet = core.createPet(clean(cfgFromFlags()));
    console.log(`${pet.name}: ${core.lineFor(pet, args[0] || 'idle', flag('seed', undefined))}`);
  } else if (cmd === 'demo') {
    let pet = core.createPet(clean(cfgFromFlags()), 0);
    for (const [action, hour] of [['feed', 9], ['play', 13], ['pet', 15], ['sleep', 23], ['wake', 32]]) {
      const r = core.act(pet, action, hour * 3600000);
      pet = r.state;
      console.log(`${action.padEnd(6)} ${r.note.padEnd(22)} ${r.line || ''}`);
    }
    console.log(JSON.stringify(core.summary(pet, 32 * 3600000), null, 2));
  } else {
    console.log(`PT-5 — embeddable web pet

Usage:
  pt5 snippet [--name Pixel] [--personality cheerful|calm|snarky]
              [--color mint|peach|sky|grape|rose]
              [--position bottom-right|bottom-left] [--no-roam] [--src URL]
  pt5 validate <config.json>     check a config and print its snippet
  pt5 simulate [--days 7]        simulate a daily care routine
  pt5 say [idle|hungry|sleepy|fed|played|petted|focus|done] [--seed N]
  pt5 demo                       run a scripted day in the terminal`);
    if (cmd && cmd !== 'help' && cmd !== '--help') process.exit(1);
  }
} catch (err) {
  console.error('error:', err.message);
  process.exit(1);
}
