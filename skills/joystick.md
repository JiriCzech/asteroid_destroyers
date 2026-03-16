# Virtual Joystick — Full Implementation

Use this when the game needs continuous directional input (movement, steering, aiming).

---

## HTML

Add before `</body>`:

```html
<!-- VIRTUAL JOYSTICK ZONE -->
<div id="joystick-zone" aria-hidden="true">
  <div id="joystick-base">
    <div id="joystick-thumb"></div>
  </div>
</div>

<!-- ACTION BUTTON (right side) -->
<button id="action-btn" aria-label="Action">●</button>
```

---

## CSS

```css
/* === VIRTUAL JOYSTICK === */
#joystick-zone {
  position: fixed;
  left: 0; bottom: 0;
  width: 45vw;
  height: 45vh;
  z-index: 100;
  touch-action: none;
}

#joystick-base {
  position: absolute;
  bottom: clamp(20px, 5vh, 60px);
  left: clamp(20px, 5vw, 60px);
  width: clamp(80px, 18vw, 140px);
  height: clamp(80px, 18vw, 140px);
  border-radius: 50%;
  background: rgba(255,255,255,0.08);
  border: 2px solid rgba(255,255,255,0.2);
  display: flex;
  align-items: center;
  justify-content: center;
}

#joystick-thumb {
  width: 45%;
  height: 45%;
  border-radius: 50%;
  background: rgba(255,255,255,0.5);
  box-shadow: 0 0 10px rgba(255,255,255,0.3);
  pointer-events: none;
  transition: transform 0.05s;
}

/* Action button */
#action-btn {
  position: fixed;
  right: clamp(20px, 6vw, 60px);
  bottom: clamp(20px, 5vh, 60px);
  width: clamp(60px, 14vw, 100px);
  height: clamp(60px, 14vw, 100px);
  border-radius: 50%;
  font-size: clamp(1.2rem, 4vw, 2rem);
  border: 2px solid rgba(255,255,255,0.3);
  background: rgba(255,80,80,0.25);
  color: #fff;
  z-index: 100;
  touch-action: none;
  cursor: pointer;
}

/* Hide on desktop */
@media (pointer: fine) {
  #joystick-zone, #action-btn { display: none; }
}
```

---

## JavaScript

```js
// === VIRTUAL JOYSTICK CONTROLLER ===
const Joystick = (() => {
  const zone  = document.getElementById('joystick-zone');
  const base  = document.getElementById('joystick-base');
  const thumb = document.getElementById('joystick-thumb');

  let active = false;
  let startX = 0, startY = 0;
  let dx = 0, dy = 0;

  const MAX_DIST = base.offsetWidth * 0.5 * 0.7; // 70% of radius

  function getBaseCenter() {
    const r = base.getBoundingClientRect();
    return { cx: r.left + r.width / 2, cy: r.top + r.height / 2 };
  }

  function onStart(e) {
    e.preventDefault();
    active = true;
    const t = e.touches ? e.touches[0] : e;
    startX = t.clientX;
    startY = t.clientY;
  }

  function onMove(e) {
    if (!active) return;
    e.preventDefault();
    const t = e.touches ? e.touches[0] : e;
    const rawDx = t.clientX - startX;
    const rawDy = t.clientY - startY;
    const dist  = Math.hypot(rawDx, rawDy);
    const clamp = Math.min(dist, MAX_DIST);
    const angle = Math.atan2(rawDy, rawDx);

    dx = Math.cos(angle) * (clamp / MAX_DIST);
    dy = Math.sin(angle) * (clamp / MAX_DIST);

    // Move thumb visually
    thumb.style.transform = `translate(${dx * MAX_DIST}px, ${dy * MAX_DIST}px)`;
  }

  function onEnd(e) {
    active = false;
    dx = 0; dy = 0;
    thumb.style.transform = 'translate(0,0)';
  }

  zone.addEventListener('touchstart',  onStart, { passive: false });
  zone.addEventListener('touchmove',   onMove,  { passive: false });
  zone.addEventListener('touchend',    onEnd);
  zone.addEventListener('touchcancel', onEnd);

  // Also support mouse (for desktop testing)
  zone.addEventListener('mousedown', onStart);
  window.addEventListener('mousemove', e => onMove(e));
  window.addEventListener('mouseup',   e => onEnd(e));

  return {
    getVector() { return { dx, dy }; },
    isActive()  { return active; }
  };
})();

// === ACTION BUTTON ===
const ActionBtn = (() => {
  const btn = document.getElementById('action-btn');
  let pressed = false;

  btn?.addEventListener('touchstart', e => { e.preventDefault(); pressed = true; }, { passive: false });
  btn?.addEventListener('touchend',   () => { pressed = false; });
  btn?.addEventListener('mousedown',  () => { pressed = true; });
  window.addEventListener('mouseup',  () => { pressed = false; });

  return { isPressed() { return pressed; } };
})();
```

---

## Integration Example

```js
function update(dt) {
  // Joystick
  const { dx, dy } = Joystick.getVector();
  if (dx !== 0 || dy !== 0) {
    player.x += dx * player.speed * dt;
    player.y += dy * player.speed * dt;
  }

  // Keyboard fallback (desktop still works)
  if (keys['ArrowLeft'] || keys['a']) player.x -= player.speed * dt;
  if (keys['ArrowRight']|| keys['d']) player.x += player.speed * dt;
  if (keys['ArrowUp']   || keys['w']) player.y -= player.speed * dt;
  if (keys['ArrowDown'] || keys['s']) player.y += player.speed * dt;

  // Action button
  if (ActionBtn.isPressed() || keys[' ']) {
    player.shoot();
  }
}
```

---

## Multi-touch: separate joystick and action button

If both joystick and action button need to work simultaneously, track by `touch.identifier`:

```js
// In touchstart:
// Store the identifier of the touch that started on the joystick zone
// Ignore that identifier on the action button's zone
// This allows one finger on joystick + one on action at the same time
```

Full multi-touch tracking is optional for most casual games; the above single-touch implementation handles the common case cleanly.