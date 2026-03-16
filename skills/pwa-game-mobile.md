---
name: pwa-game-mobile
description: >
  Convert any browser game (HTML/CSS/JS) into a fully mobile-optimized Progressive Web App (PWA).
  Use this skill whenever a user wants to: make a game mobile-friendly, add PWA support, add touch
  controls or a virtual joystick, make a game installable from the browser, fix canvas/viewport on
  mobile, add a fullscreen mode, improve mobile performance of a game, or says things like "my game
  doesn't work on phone", "add touch support", "make it a PWA", "add to home screen", "add joystick",
  or "optimize for mobile". Triggers for both new game generation AND retrofitting existing games.
  Always use this skill — even partially — when any game-related mobile/PWA requirement is mentioned.
---

# PWA Game Mobile Skill

Convert desktop browser games into production-quality mobile PWAs with touch controls, virtual
joystick, FPS optimization, and full installability. Supports both **canvas-based** and **DOM-based** games.

---

## STEP 0 — Auto-detect Game Type

Before doing anything else, inspect the provided game code and answer:

| Question | Why it matters |
|---|---|
| Does it use `<canvas>`? | Canvas needs dynamic resize + pixel ratio fix |
| Does it use DOM elements for rendering? | DOM games need CSS touch-action rules instead |
| What input does it currently use? | mouse? keyboard? both? |
| Does it have a game loop (`requestAnimationFrame`)? | Needed for FPS throttling |
| Does it have a UI overlay (score, menu)? | Must not block touch controls |

Write a one-line summary: `"Canvas game, mouse input, rAF loop, DOM overlay"` — then proceed with the matching path below.

---

## STEP 1 — HTML `<head>` Setup

Replace or augment the `<head>` with:

```html
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0,
      maximum-scale=1.0, user-scalable=no, viewport-fit=cover" />
<meta name="theme-color" content="#1a1a2e" />
<meta name="mobile-web-app-capable" content="yes" />
<meta name="apple-mobile-web-app-capable" content="yes" />
<meta name="apple-mobile-web-app-status-bar-style" content="black-fullscreen" />
<meta name="apple-mobile-web-app-title" content="GAME_NAME" />
<link rel="manifest" href="manifest.json" />
<link rel="apple-touch-icon" href="icons/icon-192.png" />
```

---

## STEP 2 — manifest.json

Create `manifest.json` in project root:

```json
{
  "name": "GAME_FULL_NAME",
  "short_name": "GAME_SHORT",
  "description": "GAME_DESCRIPTION",
  "start_url": "./",
  "display": "fullscreen",
  "orientation": "landscape",
  "theme_color": "#1a1a2e",
  "background_color": "#0d0d1a",
  "icons": [
    { "src": "icons/icon-192.png", "sizes": "192x192", "type": "image/png", "purpose": "any maskable" },
    { "src": "icons/icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "any maskable" }
  ],
  "screenshots": [],
  "categories": ["games", "entertainment"]
}
```

> For portrait games change `"orientation"` to `"portrait"`.
> For games that work both ways use `"any"`.

---

## STEP 3 — Core Mobile CSS

Add to the game's CSS (or `<style>` block):

```css
/* === PWA MOBILE BASE === */
*, *::before, *::after { box-sizing: border-box; }

html, body {
  margin: 0; padding: 0;
  width: 100%; height: 100%;
  overflow: hidden;
  background: #0d0d1a;
  touch-action: none;          /* prevents scroll during gameplay */
  -webkit-tap-highlight-color: transparent;
  -webkit-user-select: none;
  user-select: none;
}

/* Safe areas (iPhone notch / home indicator) */
body {
  padding-top: env(safe-area-inset-top);
  padding-bottom: env(safe-area-inset-bottom);
  padding-left: env(safe-area-inset-left);
  padding-right: env(safe-area-inset-right);
}

/* Portrait warning overlay */
#rotate-prompt {
  display: none;
  position: fixed; inset: 0; z-index: 9999;
  background: #0d0d1a;
  color: #fff;
  font-size: clamp(1rem, 4vw, 1.5rem);
  align-items: center; justify-content: center;
  text-align: center; flex-direction: column; gap: 1rem;
}
@media (orientation: portrait) and (max-width: 900px) {
  #rotate-prompt { display: flex; }
}
```

---

## STEP 4A — Canvas Game Resize (if canvas detected)

Replace any fixed canvas size with dynamic resize. Inject this JS:

```js
// === CANVAS MOBILE RESIZE ===
const canvas = document.getElementById('gameCanvas'); // adjust selector
const ctx = canvas.getContext('2d');

function resizeCanvas() {
  const dpr = window.devicePixelRatio || 1;
  const w = window.innerWidth;
  const h = window.innerHeight;
  canvas.width  = w * dpr;
  canvas.height = h * dpr;
  canvas.style.width  = w + 'px';
  canvas.style.height = h + 'px';
  ctx.scale(dpr, dpr);
  // If game stores GAME_W / GAME_H constants, update them here:
  // GAME_W = w; GAME_H = h;
}

window.addEventListener('resize', resizeCanvas);
screen.orientation?.addEventListener('change', () => setTimeout(resizeCanvas, 200));
resizeCanvas();
```

Add to canvas CSS:
```css
#gameCanvas {
  display: block;
  width: 100vw;
  height: 100vh;
  position: fixed;
  top: 0; left: 0;
  touch-action: none;
}
```

---

## STEP 4B — DOM Game Resize (if DOM-based rendering)

```css
#game-container {
  width: 100vw;
  height: 100vh;
  position: relative;
  overflow: hidden;
  touch-action: none;
}
```

Use CSS transforms or `vw`/`vh` units for all element sizes instead of fixed `px`.

---

## STEP 5 — Touch Input Translation

Map mouse events → touch events. Add this unified input handler:

```js
// === UNIFIED INPUT (mouse + touch) ===
function getPos(e, canvas) {
  const rect = canvas?.getBoundingClientRect() || { left: 0, top: 0 };
  const src  = e.touches ? e.touches[0] : e;
  return {
    x: src.clientX - rect.left,
    y: src.clientY - rect.top
  };
}

// Wrapper: call this instead of adding raw listeners
function addPointerListeners(el, { onDown, onMove, onUp } = {}) {
  if (onDown) {
    el.addEventListener('mousedown',  e => onDown(getPos(e, el), e));
    el.addEventListener('touchstart', e => { e.preventDefault(); onDown(getPos(e, el), e); },
      { passive: false });
  }
  if (onMove) {
    el.addEventListener('mousemove',  e => onMove(getPos(e, el), e));
    el.addEventListener('touchmove',  e => { e.preventDefault(); onMove(getPos(e, el), e); },
      { passive: false });
  }
  if (onUp) {
    el.addEventListener('mouseup',   e => onUp(getPos(e, el), e));
    el.addEventListener('touchend',  e => onUp(getPos(e, el), e));
    el.addEventListener('touchcancel', e => onUp(getPos(e, el), e));
  }
}
```

Replace existing `addEventListener('mousedown', ...)` calls with `addPointerListeners(...)`.

---

## STEP 6 — Virtual Joystick (directional games)

> **Use when**: the game needs WASD / arrow key movement, or continuous directional input.
> **Skip when**: the game uses only click/tap to interact.

See `references/joystick.md` for the full implementation.

Quick summary of what gets injected:
- A floating `#joystick-zone` div covering the left 45% of screen
- An `#action-btn` on the right for fire/jump/interact
- Emits a normalized `{ dx, dy }` vector read by the game loop
- Automatically hidden on desktop (pointer: fine)
- Z-index above canvas, below menus

**Integration into game loop:**
```js
// In your update() / game loop:
const { dx, dy } = joystick.getVector(); // values -1..1
player.vx = dx * player.speed;
player.vy = dy * player.speed;
```

---

## STEP 7 — FPS Optimization for Mobile

```js
// === MOBILE FPS CAP ===
const TARGET_FPS = /Mobi|Android|iPhone/i.test(navigator.userAgent) ? 30 : 60;
const FRAME_MS   = 1000 / TARGET_FPS;

let lastTime = 0;
function gameLoop(ts) {
  requestAnimationFrame(gameLoop);
  if (ts - lastTime < FRAME_MS) return;   // skip frame if too soon
  const dt = Math.min((ts - lastTime) / 1000, 0.05); // delta in seconds, capped at 50ms
  lastTime = ts;
  update(dt);
  render();
}
requestAnimationFrame(gameLoop);
```

> Always pass `dt` (delta time) to `update()`. Do not use frame-count-based physics — it breaks at 30 FPS.

Additional mobile perf tips:
- Use `ctx.clearRect` only on dirty regions when possible
- Avoid creating objects inside the game loop (reuse pools)
- Use `will-change: transform` on animated DOM elements
- Prefer `transform: translate()` over `top`/`left` for DOM animation

---

## STEP 8 — Fullscreen API

```js
// === FULLSCREEN ON FIRST TAP ===
function tryFullscreen() {
  const el = document.documentElement;
  const req = el.requestFullscreen || el.webkitRequestFullscreen || el.mozRequestFullscreen;
  if (req) req.call(el).catch(() => {});
  document.removeEventListener('touchstart', tryFullscreen);
  document.removeEventListener('click', tryFullscreen);
}
document.addEventListener('touchstart', tryFullscreen, { once: true });
document.addEventListener('click',      tryFullscreen, { once: true });
```

---

## STEP 9 — PWA Install Button

Show an "Add to Home Screen" button when the browser fires `beforeinstallprompt`:

```js
// === PWA INSTALL PROMPT ===
let _installPrompt = null;

window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault();
  _installPrompt = e;
  document.getElementById('install-btn')?.classList.remove('hidden');
});

document.getElementById('install-btn')?.addEventListener('click', async () => {
  if (!_installPrompt) return;
  const { outcome } = await _installPrompt.prompt();
  if (outcome === 'accepted') {
    document.getElementById('install-btn')?.classList.add('hidden');
  }
});

window.addEventListener('appinstalled', () => {
  document.getElementById('install-btn')?.classList.add('hidden');
});
```

Add the button HTML (inside game UI, e.g. pause/main menu):

```html
<button id="install-btn" class="hidden ui-btn" aria-label="Install game">
  📲 Install
</button>
```

CSS:
```css
#install-btn.hidden { display: none; }
.ui-btn {
  font-size: clamp(0.9rem, 3vw, 1.2rem);
  padding: 0.6em 1.2em;
  border-radius: 8px;
  min-height: 44px;          /* iOS touch target minimum */
  cursor: pointer;
}
```

---

## STEP 10 — Portrait Rotate Prompt

Add to HTML (before closing `</body>`):

```html
<div id="rotate-prompt" role="alert" aria-live="polite">
  <span style="font-size:3rem">📱</span>
  <p>Please rotate your device to landscape mode</p>
</div>
```

The CSS from Step 3 automatically shows/hides this via media query.

---

## STEP 11 — Icons

If icons don't exist, generate placeholder icons programmatically:

```js
// Run once in Node or browser console to generate icon PNGs
// Or use a canvas to draw and export
function makeIcon(size, label = '🎮') {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const x = c.getContext('2d');
  x.fillStyle = '#1a1a2e';
  x.fillRect(0, 0, size, size);
  x.font = `${size * 0.55}px serif`;
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillText(label, size / 2, size / 2);
  return c.toDataURL('image/png');
}
```

Save as `icons/icon-192.png` and `icons/icon-512.png`.

Minimum: 192×192 and 512×512. Maskable safe zone = center 80%.

---

## STEP 12 — Final Checklist

Before handing back the code, verify:

- [ ] `manifest.json` linked in `<head>`
- [ ] viewport meta tag present with `user-scalable=no`
- [ ] `<canvas>` or game container fills `100vw × 100vh`
- [ ] `devicePixelRatio` applied to canvas (if canvas game)
- [ ] Touch events added alongside mouse events
- [ ] `touch-action: none` on canvas/game container
- [ ] Virtual joystick added (if directional game)
- [ ] FPS cap with delta-time game loop
- [ ] Install button with `beforeinstallprompt`
- [ ] Portrait rotate prompt visible on phone
- [ ] Safe-area insets applied (`env(safe-area-inset-*)`)
- [ ] Icons in `icons/` folder (192 + 512)
- [ ] Desktop version still works (test `pointer: fine` media query)

---

## STEP 13 — Output File Structure

Ensure the final deliverable has this structure:

```
project/
├── index.html          ← updated head, rotate prompt, install button
├── manifest.json       ← new
├── game.js             ← updated: touch input, resize, FPS loop
├── style.css           ← updated: mobile CSS, safe areas
└── icons/
    ├── icon-192.png
    └── icon-512.png
```

If the original is a single HTML file, keep it single-file — embed manifest as inline JSON is NOT possible, so still create `manifest.json` + `icons/` alongside.

---

## Reference Files

- `references/joystick.md` — Full virtual joystick implementation (read when Step 6 applies)
- `references/ios-quirks.md` — Safari/iOS-specific fixes (read when Safari compatibility issues arise)