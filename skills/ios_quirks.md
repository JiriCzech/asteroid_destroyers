# iOS / Safari Quirks & Fixes

Reference this file when targeting Safari on iPhone/iPad.

---

## 1. Viewport height: `100vh` is broken on iOS Safari

Safari calculates `100vh` including the address bar, so the page is taller than the visible area.

**Fix:**
```css
/* Use dvh (dynamic viewport height) — supported in iOS 16+ */
html, body, #game-container, canvas {
  height: 100dvh;  /* preferred */
  height: 100vh;   /* fallback */
}
```

Or JS fix for older iOS:
```js
function setVh() {
  document.documentElement.style.setProperty('--vh', `${window.innerHeight * 0.01}px`);
}
window.addEventListener('resize', setVh);
setVh();
```
```css
canvas { height: calc(var(--vh, 1vh) * 100); }
```

---

## 2. Audio: must be triggered by user gesture

iOS Safari blocks audio until a user interaction. Fix:

```js
// Unlock audio context on first touch
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

document.addEventListener('touchstart', function unlock() {
  audioCtx.resume();
  // Play a silent buffer to fully unlock
  const buf = audioCtx.createBuffer(1, 1, 22050);
  const src = audioCtx.createBufferSource();
  src.buffer = buf;
  src.connect(audioCtx.destination);
  src.start(0);
  document.removeEventListener('touchstart', unlock);
}, { once: true });
```

---

## 3. `requestFullscreen` not supported on iOS

iOS Safari doesn't support the Fullscreen API (`requestFullscreen`). Instead, users must manually use "Add to Home Screen" — once installed, the app launches fullscreen.

**Workaround:** Show a banner on iOS guiding the user to install:

```js
const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
const isStandalone = window.navigator.standalone === true;

if (isIOS && !isStandalone) {
  document.getElementById('ios-install-hint')?.classList.remove('hidden');
}
```

```html
<div id="ios-install-hint" class="hidden install-hint">
  📲 To install: tap <strong>Share</strong> → <strong>Add to Home Screen</strong>
</div>
```

---

## 4. Prevent scroll bounce ("rubber banding")

```js
document.body.addEventListener('touchmove', e => e.preventDefault(), { passive: false });
```

Or CSS (less aggressive):
```css
body { overscroll-behavior: none; }
```

---

## 5. Double-tap zoom on iOS

The viewport meta tag with `user-scalable=no` handles this on most browsers, but as a belt-and-suspenders fix:

```css
* { touch-action: manipulation; }
/* Override for game area: */
#gameCanvas, #game-container { touch-action: none; }
```

---

## 6. `beforeinstallprompt` not fired on iOS

iOS doesn't fire `beforeinstallprompt` — the install button trick (Step 9 in SKILL.md) only works on Android/Chrome.

Always show a separate iOS-specific install hint (see #3 above) instead.

---

## 7. Canvas performance on iOS

- Avoid using `ctx.save()` / `ctx.restore()` in tight loops (slow on older iPhones)
- Prefer `ctx.setTransform()` directly over repeated save/restore
- Use `offscreenCanvas` or pre-render static backgrounds to a second canvas
- Keep canvas size ≤ device screen size; avoid 2x overdraw

---

## 8. `screen.orientation.lock()` not supported on iOS

```js
// Only call if supported:
if (screen.orientation?.lock) {
  screen.orientation.lock('landscape').catch(() => {});
}
```

On iOS, the rotate prompt (Step 10 in SKILL.md) is the best alternative.

---

## 9. Text rendering: `-webkit-font-smoothing`

```css
body {
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}
```

---

## 10. Safe areas (notch, Dynamic Island, home indicator)

Already covered in SKILL.md Step 3, but a reminder:

```css
padding: env(safe-area-inset-top) env(safe-area-inset-right)
         env(safe-area-inset-bottom) env(safe-area-inset-left);
```

Ensure the `<meta name="viewport">` includes `viewport-fit=cover`:
```html
<meta name="viewport" content="width=device-width, initial-scale=1,
  maximum-scale=1, user-scalable=no, viewport-fit=cover" />
```