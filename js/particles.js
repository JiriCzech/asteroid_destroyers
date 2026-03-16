// ════════════════════════════════
// SYSTEM: Particle System
// FILE: js/particles.js
// RESPONSIBLE FOR:
//   - Particle effects: explosions, sparks, trails
//   - Screen flash effects
// DEPENDS ON: Camera, CONFIG
// EXPOSES TO: All systems (Particles object)
// LAST MODIFIED: 2026-03-16
// ════════════════════════════════

const Particles = (() => {
    const systems = [];

    // Create a circular explosion of colored particles at given world coordinates
    function createExplosion(wx, wy, count, color1, color2, sizeRange, speedRange, duration) {
        count = count || 60;
        color1 = color1 || [255, 100, 0];
        color2 = color2 || [255, 50, 0];
        sizeRange = sizeRange || [1.5, 5];
        speedRange = speedRange || [60, 300];
        duration = duration || 0.8;

        const particles = [];
        for (let i = 0; i < count; i++) {
            const angle = Math.random() * Math.PI * 2;
            const speed = Math.random() * (speedRange[1] - speedRange[0]) + speedRange[0];
            const sz = Math.random() * (sizeRange[1] - sizeRange[0]) + sizeRange[0];
            const isSpark = Math.random() < 0.25;
            const color = Math.random() > 0.5 ? color1 : color2;

            particles.push({
                isSpark,
                x: wx,
                y: wy,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                size: sz,
                r: color[0],
                g: color[1],
                b: color[2],
                alpha: 1.0,
                life: duration * (isSpark ? 1.4 : 1.0),
                maxLife: duration * (isSpark ? 1.4 : 1.0),
                history: isSpark ? [] : null
            });
        }
        systems.push({ particles });
    }

    // Create a small sparkle effect for crystal collection or minor impacts
    function createSparkle(wx, wy, count, color) {
        color = color || [100, 255, 230];
        createExplosion(wx, wy, count || 20, color, [255, 255, 255], [1.5, 4], [50, 220], 0.5);
    }

    let flashAlpha = 0;
    let flashColor = [255, 255, 255];
    let flashDuration = 0;
    let flashTimer = 0;

    // Trigger a fullscreen color flash effect (e.g., when taking damage or upgrading)
    function flash(color, duration) {
        flashColor = color || [255, 255, 255];
        flashDuration = duration || 0.2;
        flashTimer = flashDuration;
        flashAlpha = 0.4;
    }

    // Update all active particle physics and lifetimes
    function update(dt) {
        for (let i = systems.length - 1; i >= 0; i--) {
            const sys = systems[i];
            for (let j = sys.particles.length - 1; j >= 0; j--) {
                const p = sys.particles[j];
                p.x += p.vx * dt;
                p.y += p.vy * dt;
                p.vx *= Math.pow(0.95, dt * 60);
                p.vy *= Math.pow(0.95, dt * 60);
                p.life -= dt;
                p.alpha = Math.max(0, p.life / p.maxLife);
                
                if (p.isSpark && p.history) {
                    p.history.push({ x: p.x, y: p.y });
                    if (p.history.length > 5) p.history.shift();
                }

                if (p.life <= 0) {
                    sys.particles.splice(j, 1);
                }
            }
            if (sys.particles.length === 0) systems.splice(i, 1);
        }

        if (flashTimer > 0) {
            flashTimer -= dt;
            flashAlpha = 0.4 * (flashTimer / flashDuration);
        } else {
            flashAlpha = 0;
        }
    }

    // Render all active particles based on current camera transform
    function draw(ctx) {
        systems.forEach(sys => {
            sys.particles.forEach(p => {
                const sx = Camera.toScreenX(p.x);
                const sy = Camera.toScreenY(p.y);
                if (sx < -50 || sx > CONFIG.SCREEN_W + 50 || sy < -50 || sy > CONFIG.SCREEN_H + 50) return;

                if (p.isSpark && p.history && p.history.length > 1) {
                    ctx.beginPath();
                    ctx.moveTo(Camera.toScreenX(p.history[0].x), Camera.toScreenY(p.history[0].y));
                    for (let k = 1; k < p.history.length; k++) {
                        ctx.lineTo(Camera.toScreenX(p.history[k].x), Camera.toScreenY(p.history[k].y));
                    }
                    ctx.strokeStyle = `rgba(${p.r},${p.g},${p.b},${(p.alpha * 0.5).toFixed(2)})`;
                    ctx.lineWidth = p.size * 1.5;
                    ctx.stroke();
                }

                ctx.beginPath();
                ctx.arc(sx, sy, Math.max(0.5, p.size), 0, Math.PI * 2);
                ctx.fillStyle = `rgba(${p.r},${p.g},${p.b},${p.alpha.toFixed(2)})`;
                ctx.fill();
            });
        });
    }

    // Render the fullscreen flash overlay
    function drawFlash(ctx) {
        if (flashAlpha > 0.01) {
            ctx.fillStyle = `rgba(${flashColor[0]},${flashColor[1]},${flashColor[2]},${flashAlpha.toFixed(2)})`;
            ctx.fillRect(0, 0, CONFIG.SCREEN_W, CONFIG.SCREEN_H);
        }
    }

    // Remove all particles and cancel flash instantly
    function clear() {
        systems.length = 0;
        flashAlpha = 0;
    }

    return {
        createExplosion,
        createSparkle,
        flash,
        update,
        draw,
        drawFlash,
        clear,
    };
})();

console.log('[PARTICLES] Particles module loaded');
