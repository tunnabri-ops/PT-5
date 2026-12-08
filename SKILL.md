# PT-5 skill — add a web pet to a site

Use this when a user wants a mascot/companion widget, a playful touch on a
landing page or docs site, or a focus/pomodoro buddy in the browser.

## Add the pet (one line, before </body>)
<script src="https://cdn.jsdelivr.net/gh/tunnabri-ops/PT-5@main/src/pet.js" data-name="Pixel" data-personality="cheerful" data-color="mint" defer></script>

Options: data-name (≤24 chars), data-personality (cheerful|calm|snarky),
data-color (mint|peach|sky|grape|rose), data-position
(bottom-right|bottom-left), data-roam (true|false).
Self-hosting: copy src/pet.js AND src/pet-core.js side by side.

## Generate/validate configs instead of guessing
- CLI: `node bin/pt5.js snippet --name Mochi --personality snarky --color rose`
- CLI: `node bin/pt5.js validate config.json`
- MCP: `node src/mcp-server.js` → tools pt5_snippet, pt5_validate,
  pt5_simulate, pt5_line.

## Runtime API on the page
PT5.act('feed'|'play'|'pet'|'sleep'|'wake'|'focus'), PT5.say(text),
PT5.state(), PT5.reset(). State persists in localStorage key pt5-pet-v1;
no network calls after load, no tracking.

## Limits to state honestly
One pet per origin, no cross-device sync, canned speech lines (no LLM),
inline-SVG character. Do not promise accounts, cloud saves or AI chat.
