# PT-5 — a pet for your website

[![tests](https://github.com/tunnabri-ops/PT-5/actions/workflows/test.yml/badge.svg)](https://github.com/tunnabri-ops/PT-5/actions/workflows/test.yml)
![license](https://img.shields.io/badge/license-MIT-green)
![dependencies](https://img.shields.io/badge/dependencies-0-blue)

One script tag adds a living companion to any web page. It gets hungry, sleepy
and happy in real time, levels up when you care for it, roams along the bottom
of the screen, guards your 25-minute focus sessions, and remembers everything
in the visitor's `localStorage`. Zero dependencies, no build step, no tracking.

**Live demo / customiser:** open [`index.html`](index.html) (or serve this repo
with any static host / GitHub Pages) — the pet in the corner is the real widget.

## Quick start

Paste this before `</body>` on any site:

```html
<script src="https://cdn.jsdelivr.net/gh/tunnabri-ops/PT-5@main/src/pet.js" data-name="Pixel" data-color="mint" defer></script>
```

That's it. Click the pet for the care panel (feed / play / pet / sleep / focus),
drag it anywhere, or just let it wander and comment on your page.

### Options (data attributes)

| Attribute | Values | Default |
|---|---|---|
| `data-name` | any text, up to 24 chars | `Pixel` |
| `data-personality` | `cheerful` · `calm` · `snarky` | `cheerful` |
| `data-color` | `mint` · `peach` · `sky` · `grape` · `rose` | `mint` |
| `data-position` | `bottom-right` · `bottom-left` | `bottom-right` |
| `data-roam` | `true` · `false` | `true` |

Self-hosting works too: copy `src/pet.js` **and** `src/pet-core.js` side by side
(the widget loads the core from its own directory) and point the tag at your copy.

### JavaScript API

```js
PT5.act('feed');            // feed | play | pet | sleep | wake | focus
PT5.say('Deploy succeeded!');
PT5.state();                // { name, mood, hunger, energy, happiness, level, xp, stats, … }
PT5.reset();                // forget saved state, start a fresh pet
```

## How the pet works

- **Real state machine** (`src/pet-core.js`, pure and unit-tested): hunger decays
  6/hour, energy 4/hour awake and restores 25/hour asleep, happiness drifts toward
  how fed and rested the pet is. Time away is applied on return, capped at 72 hours
  so a holiday never zeroes your pet.
- **Moods** — sleeping, hungry, sleepy, joyful, gloomy, content — drive the SVG face,
  the energy ring around the pet, and which speech lines it picks.
- **Three personalities** with their own lines for idling, hunger, sleep, feeding,
  playing, petting, focus and finishing a session.
- **Levels** follow a square-root XP curve (level 2 at 50 XP, 3 at 200, 4 at 450…).
  Care actions and completed focus sessions earn XP.
- **Focus guard:** a 25-minute pomodoro in the care panel; the pet cheers you on
  and banks the XP when you finish.
- **Private by design:** state lives only in `localStorage` on the visitor's device.
  After the two script files load, PT-5 makes no network calls at all.

## CLI

```bash
node bin/pt5.js snippet --name Mochi --personality snarky --color rose --no-roam
node bin/pt5.js validate examples/config.json
node bin/pt5.js simulate --days 30        # a month of daily care, summarised
node bin/pt5.js say hungry --seed 1       # deterministic speech line
node bin/pt5.js demo                      # a scripted day in the terminal
```

## MCP server (for coding agents)

```bash
node src/mcp-server.js   # newline-delimited JSON-RPC 2.0 over stdio
```

Tools: `pt5_snippet`, `pt5_validate`, `pt5_simulate`, `pt5_line` — so an agent
can add a correctly configured pet to your site without guessing the attributes.
See [`SKILL.md`](SKILL.md) for agent-facing instructions.

## Development

```bash
npm test        # node:test suite for the pet core (no install needed)
npm run demo
```

Requires Node.js 18+ for the CLI/tests; the browser widget needs nothing but a
modern browser.

## Honest limits

- One pet per site origin — pages on the same domain share it; there is no
  cross-device or cross-site sync (that would need a server and accounts).
- The pet is an original inline-SVG character with mood faces, not a large
  pre-rendered animation pack.
- Speech is canned lines per personality, not an LLM — deliberately: it works
  offline, costs nothing, and never says anything off-brand on your site.

## Inspired by

The desktop-pet wave on GitHub — e.g.
[OrangeOrcaDraws/gemini-chan-antigravity-pet](https://github.com/OrangeOrcaDraws/gemini-chan-antigravity-pet),
a sidebar pet for an AI IDE. PT-5 takes the idea to the open web: any site, one
script tag, original code and artwork.

## License

MIT — see [LICENSE](LICENSE).
