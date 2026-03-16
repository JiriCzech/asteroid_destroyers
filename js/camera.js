// ════════════════════════════════
// SYSTEM: Camera System
// FILE: js/camera.js
// RESPONSIBLE FOR:
//   - Tracking player ship viewport
//   - Creating parallax background effect
//   - Applying screen shake
// DEPENDS ON: None
// EXPOSES TO: All systems (Camera object)
// LAST MODIFIED: 2026-03-16
// ════════════════════════════════

const Camera = (() => {
    let x = 0, y = 0;
    let shakeIntensity = 0, shakeDuration = 0, shakeTimer = 0;
    let offsetX = 0, offsetY = 0;

    // Parallax star layers
    const starLayers = [
        { count: 150, speed: 0.05, size: 0.8, alpha: 0.3, stars: [] },
        { count: 100, speed: 0.15, size: 1.2, alpha: 0.5, stars: [] },
        { count: 50, speed: 0.4, size: 1.8, alpha: 0.8, stars: [] },
    ];

    // Initialize the parallax star layers
    function initStars() {
        const W = CONFIG.SCREEN_W * 2;
        const H = CONFIG.SCREEN_H * 2;
        
        starLayers.forEach(layer => {
            layer.stars = [];
            for (let i = 0; i < layer.count; i++) {
                const colors = [
                    '#ffffff', '#ffffff', '#ffffff', // pure white
                    '#ffffd0', '#d0f0ff', '#ffd0d0'  // yellowish, bluish, reddish
                ];
                layer.stars.push({
                    x: Math.random() * W - W / 2,
                    y: Math.random() * H - H / 2,
                    twinklePhase: Math.random() * Math.PI * 2,
                    twinkleSpeed: 0.5 + Math.random() * 1.5,
                    color: colors[Math.floor(Math.random() * colors.length)]
                });
            }
        });

        console.log('[CAMERA] Atmosphere initialized: Stars');
    }

    // Start a screen shake effect with given intensity and duration
    function shake(intensity, duration) {
        shakeIntensity = intensity;
        shakeDuration = duration;
        shakeTimer = duration;
        console.log('[CAMERA] Screen shake: intensity=' + intensity + ' duration=' + duration);
    }

    // Update camera position to follow target and process screen shake
    function update(dt, shipX, shipY) {
        x = shipX;
        y = shipY;

        if (shakeTimer > 0) {
            shakeTimer -= dt;
            const factor = shakeTimer / shakeDuration;
            offsetX = (Math.random() * 2 - 1) * shakeIntensity * factor;
            offsetY = (Math.random() * 2 - 1) * shakeIntensity * factor;
        } else {
            offsetX = 0;
            offsetY = 0;
        }
    }

    // Convert world X coordinate to screen X coordinate
    function toScreenX(wx) {
        return wx - x + CONFIG.SCREEN_W / 2 + offsetX;
    }

    // Convert world Y coordinate to screen Y coordinate
    function toScreenY(wy) {
        return wy - y + CONFIG.SCREEN_H / 2 + offsetY;
    }

    // Apply camera translation to the canvas rendering context
    function applyTransform(ctx) {
        ctx.save();
        ctx.translate(
            CONFIG.SCREEN_W / 2 - x + offsetX,
            CONFIG.SCREEN_H / 2 - y + offsetY
        );
    }

    // Restore the canvas rendering context transformation
    function restoreTransform(ctx) {
        ctx.restore();
    }

    // Draw the parallax star background
    function drawStars(ctx, time) {
        const W = CONFIG.SCREEN_W * 2;
        const H = CONFIG.SCREEN_H * 2;

        // Draw Stars
        starLayers.forEach(layer => {
            layer.stars.forEach(star => {
                const sx = star.x - x * layer.speed;
                const sy = star.y - y * layer.speed;

                let drawX = ((sx % W) + W) % W - W / 4 + CONFIG.SCREEN_W / 2 - W / 2;
                let drawY = ((sy % H) + H) % H - H / 4 + CONFIG.SCREEN_H / 2 - H / 2;

                if (drawX < -20 || drawX > CONFIG.SCREEN_W + 20 ||
                    drawY < -20 || drawY > CONFIG.SCREEN_H + 20) return;

                const twinkle = 0.6 + Math.sin(time * star.twinkleSpeed + star.twinklePhase) * 0.4;
                const alpha = layer.alpha * twinkle;

                ctx.beginPath();
                ctx.arc(drawX, drawY, layer.size, 0, Math.PI * 2);
                
                // Use star's color with alpha
                ctx.fillStyle = star.color.replace(')', `, ${alpha.toFixed(2)})`).replace('#', 'rgba(');
                // Simple conversion for hex to rgba if needed, but since we use predefined strings:
                if (star.color.startsWith('#')) {
                    const r = parseInt(star.color.slice(1, 3), 16);
                    const g = parseInt(star.color.slice(3, 5), 16);
                    const b = parseInt(star.color.slice(5, 7), 16);
                    ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(2)})`;
                }

                ctx.fill();
            });
        });
    }

    // Instantly set the camera position without interpolation
    function setPos(newX, newY) {
        x = newX;
        y = newY;
    }

    initStars();

    return {
        get x() { return x; },
        get y() { return y; },
        get offsetX() { return offsetX; },
        get offsetY() { return offsetY; },
        update,
        shake,
        toScreenX,
        toScreenY,
        applyTransform,
        restoreTransform,
        drawStars,
        initStars,
        setPos,
    };
})();

console.log('[CAMERA] Camera module loaded');
