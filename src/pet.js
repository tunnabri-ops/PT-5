/* PT-5 embeddable web pet. One script tag, zero dependencies.
   <script src=".../src/pet.js" data-name="Pixel" data-color="mint" defer></script>
   Loads pet-core.js from the same directory, draws an original SVG pet,
   persists state in localStorage, and exposes window.PT5. */
(function () {
  'use strict';
  var script = document.currentScript;
  var base = script && script.src ? script.src.replace(/pet\.js(\?.*)?$/, '') : 'src/';
  var cfg = {
    name: (script && script.dataset.name) || 'Pixel',
    personality: (script && script.dataset.personality) || 'cheerful',
    color: (script && script.dataset.color) || 'mint',
    position: (script && script.dataset.position) || 'bottom-right',
    roam: !(script && script.dataset.roam === 'false'),
  };
  var KEY = 'pt5-pet-v1';

  function boot(core) {
    if (document.getElementById('pt5-root')) return;
    var state;
    try {
      var saved = JSON.parse(localStorage.getItem(KEY) || 'null');
      state = saved && saved.name ? core.tick(saved) : core.createPet(cfg);
      if (cfg.name !== 'Pixel' || !saved) { state.name = cfg.name; state.personality = cfg.personality; state.color = cfg.color; }
    } catch (e) { state = core.createPet(cfg); }

    var root = document.createElement('div');
    root.id = 'pt5-root';
    root.setAttribute('aria-label', state.name + ', your PT-5 web pet');
    var side = cfg.position === 'bottom-left' ? 'left:18px' : 'right:18px';
    root.style.cssText = 'position:fixed;bottom:14px;' + side + ';z-index:2147483000;' +
      'font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;user-select:none;' +
      'transition:left 2.4s ease-in-out,right 2.4s ease-in-out;touch-action:none;cursor:grab';
    root.innerHTML =
      '<div id="pt5-bubble" style="max-width:210px;margin:0 auto 6px;background:#fff;color:#1f2937;' +
      'border:2px solid #1f2937;border-radius:14px;padding:7px 10px;font-size:13px;line-height:1.35;' +
      'box-shadow:3px 3px 0 rgba(0,0,0,.18);opacity:0;transition:opacity .25s"></div>' +
      '<div id="pt5-stage" style="position:relative;width:104px;height:104px;margin:0 auto"></div>' +
      '<div id="pt5-panel" style="display:none;width:212px;background:#fff;color:#1f2937;border:2px solid #1f2937;' +
      'border-radius:14px;padding:10px;box-shadow:3px 3px 0 rgba(0,0,0,.18);font-size:13px"></div>';
    document.body.appendChild(root);

    var bubble = root.querySelector('#pt5-bubble');
    var stage = root.querySelector('#pt5-stage');
    var panel = root.querySelector('#pt5-panel');
    var bubbleTimer = null, focusTimer = null, focusLeft = 0;

    function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }
    function say(text, ms) {
      bubble.textContent = text; bubble.style.opacity = '1';
      clearTimeout(bubbleTimer);
      bubbleTimer = setTimeout(function () { bubble.style.opacity = '0'; }, ms || 4200);
    }
    function ring(cx, pct, color, label) {
      var r = 46, c = 2 * Math.PI * r;
      return '<circle cx="' + cx + '" cy="52" r="' + r + '" fill="none" stroke="#e5e7eb" stroke-width="5"/>' +
        '<circle cx="' + cx + '" cy="52" r="' + r + '" fill="none" stroke="' + color + '" stroke-width="5" ' +
        'stroke-linecap="round" stroke-dasharray="' + (c * pct / 100).toFixed(1) + ' ' + c.toFixed(1) + '" ' +
        'transform="rotate(-90 ' + cx + ' 52)"><title>' + label + ' ' + Math.round(pct) + '%</title></circle>';
    }
    function draw() {
      var c = core.COLORS[state.color] || core.COLORS.mint;
      var mood = core.moodOf(state);
      var eyes = mood === 'sleeping' || mood === 'sleepy'
        ? '<path d="M38 52 q5 4 10 0 M58 52 q5 4 10 0" stroke="#1f2937" stroke-width="3" fill="none" stroke-linecap="round"/>'
        : '<circle cx="43" cy="50" r="4" fill="#1f2937"/><circle cx="63" cy="50" r="4" fill="#1f2937"/>' +
          '<circle cx="44.5" cy="48.5" r="1.4" fill="#fff"/><circle cx="64.5" cy="48.5" r="1.4" fill="#fff"/>';
      var mouth = mood === 'joyful' ? '<path d="M46 60 q7 7 14 0" stroke="#1f2937" stroke-width="3" fill="none" stroke-linecap="round"/>'
        : mood === 'gloomy' || mood === 'hungry' ? '<path d="M47 64 q6 -5 12 0" stroke="#1f2937" stroke-width="3" fill="none" stroke-linecap="round"/>'
        : '<path d="M48 61 q5 4 10 0" stroke="#1f2937" stroke-width="3" fill="none" stroke-linecap="round"/>';
      stage.innerHTML =
        '<svg width="104" height="104" viewBox="0 0 104 104" role="img" aria-label="' + state.name + ' the pet, mood ' + mood + '">' +
        ring(52, state.energy, '#38bdf8', 'Energy') +
        '<g><path d="M34 30 L28 12 L46 22 Z" fill="' + c.ear + '"/><path d="M72 30 L78 12 L60 22 Z" fill="' + c.ear + '"/>' +
        '<ellipse cx="53" cy="56" rx="30" ry="28" fill="' + c.body + '"/>' +
        '<ellipse cx="53" cy="68" rx="17" ry="13" fill="' + c.belly + '"/>' +
        '<circle cx="33" cy="60" r="5" fill="' + c.cheek + '" opacity=".75"/>' +
        '<circle cx="73" cy="60" r="5" fill="' + c.cheek + '" opacity=".75"/>' +
        eyes + mouth +
        '<ellipse cx="40" cy="85" rx="7" ry="4" fill="' + c.ear + '"/><ellipse cx="66" cy="85" rx="7" ry="4" fill="' + c.ear + '"/></g>' +
        (mood === 'sleeping' ? '<text x="80" y="26" font-size="15" fill="#64748b" font-weight="700">z z</text>' : '') +
        '</svg>' +
        '<div style="text-align:center;font-size:12px;font-weight:700;color:#1f2937;background:rgba(255,255,255,.85);' +
        'border-radius:999px;padding:1px 8px;width:max-content;margin:-8px auto 0">' + escapeHtml(state.name) +
        ' · Lv ' + core.levelOf(state.xp) + '</div>';
      renderPanel();
    }
    function escapeHtml(v) { return String(v).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]; }); }
    function bar(label, pct, color) {
      return '<div style="display:flex;align-items:center;gap:6px;margin:3px 0"><span style="width:62px">' + label +
        '</span><span style="flex:1;height:8px;background:#e5e7eb;border-radius:99px;overflow:hidden">' +
        '<span style="display:block;height:100%;width:' + Math.round(pct) + '%;background:' + color + '"></span></span>' +
        '<b>' + Math.round(pct) + '</b></div>';
    }
    function renderPanel() {
      var s = core.summary(state);
      panel.innerHTML =
        '<div style="font-weight:800;margin-bottom:4px">' + escapeHtml(s.name) + ' — ' + s.mood +
        ' · Level ' + s.level + '</div>' +
        bar('Hunger', s.hunger, '#f59e0b') + bar('Energy', s.energy, '#38bdf8') +
        bar('Happy', s.happiness, '#fb7185') +
        '<div style="color:#64748b;margin:4px 0">XP ' + s.xp + ' · ' + s.xpToNextLevel + ' to next level · ' +
        s.stats.focusSessions + ' focus sessions</div>' +
        '<div style="display:flex;flex-wrap:wrap;gap:5px;margin-top:6px">' +
        ['feed', 'play', 'pet', state.sleeping ? 'wake' : 'sleep'].map(function (a) {
          return '<button data-act="' + a + '" style="border:2px solid #1f2937;background:#fff;border-radius:99px;' +
            'padding:3px 10px;font-weight:700;cursor:pointer;text-transform:capitalize">' + a + '</button>';
        }).join('') +
        '<button data-act="focus" style="border:2px solid #1f2937;background:#d1fae5;border-radius:99px;' +
        'padding:3px 10px;font-weight:700;cursor:pointer">' +
        (focusTimer ? 'Focus ' + Math.ceil(focusLeft / 60) + 'm…' : 'Focus 25m') + '</button></div>';
      panel.querySelectorAll('button').forEach(function (b) {
        b.addEventListener('click', function (ev) { ev.stopPropagation(); doAction(b.dataset.act); });
      });
    }
    function doAction(action) {
      if (action === 'focus') return toggleFocus();
      var r = core.act(state, action);
      state = r.state; save(); draw();
      say(r.line || r.note);
      bounce();
    }
    function toggleFocus() {
      if (focusTimer) { clearInterval(focusTimer); focusTimer = null; say('Focus paused. No judgement.'); draw(); return; }
      focusLeft = 25 * 60;
      say(core.lineFor(state, 'focus'), 6000); draw();
      focusTimer = setInterval(function () {
        focusLeft -= 1;
        if (focusLeft % 60 === 0) draw();
        if (focusLeft <= 0) {
          clearInterval(focusTimer); focusTimer = null;
          var r = core.completeFocus(state, 25);
          state = r.state; save(); draw(); say(r.line, 8000); bounce();
        }
      }, 1000);
    }
    function bounce() {
      stage.animate(
        [{ transform: 'translateY(0)' }, { transform: 'translateY(-14px) scale(1.04)' }, { transform: 'translateY(0)' }],
        { duration: 420, easing: 'ease-out' });
    }

    var downAt = 0, moved = false, startX = 0, startY = 0;
    stage.addEventListener('pointerdown', function (e) {
      downAt = Date.now(); moved = false; startX = e.clientX; startY = e.clientY;
      stage.setPointerCapture(e.pointerId);
    });
    stage.addEventListener('pointermove', function (e) {
      if (!downAt) return;
      if (Math.abs(e.clientX - startX) + Math.abs(e.clientY - startY) > 6) moved = true;
      if (moved) {
        root.style.left = Math.max(4, Math.min(innerWidth - 120, e.clientX - 52)) + 'px';
        root.style.right = 'auto';
        root.style.bottom = Math.max(4, innerHeight - e.clientY - 52) + 'px';
      }
    });
    stage.addEventListener('pointerup', function () {
      if (!moved) {
        panel.style.display = panel.style.display === 'none' ? 'block' : 'none';
        if (panel.style.display === 'block') say(core.ambientLine(state));
        bounce();
      }
      downAt = 0;
    });

    setInterval(function () { state = core.tick(state); save(); draw(); }, 60000);
    if (cfg.roam) setInterval(function () {
      if (state.sleeping || panel.style.display !== 'none' || document.hidden) return;
      var max = Math.max(20, innerWidth - 150);
      root.style.right = 'auto';
      root.style.left = Math.round(10 + Math.random() * max) + 'px';
      if (Math.random() < 0.35) say(core.ambientLine(state));
    }, 45000);

    draw(); save();
    setTimeout(function () { say(core.ambientLine(state)); }, 900);
    window.PT5 = {
      act: doAction,
      say: say,
      state: function () { return core.summary(state); },
      reset: function () { localStorage.removeItem(KEY); state = core.createPet(cfg); save(); draw(); },
    };
  }

  if (window.PT5Core) boot(window.PT5Core);
  else {
    var s = document.createElement('script');
    s.src = base + 'pet-core.js';
    s.onload = function () { boot(window.PT5Core); };
    s.onerror = function () { console.warn('[PT-5] could not load pet-core.js from ' + base); };
    document.head.appendChild(s);
  }
})();
