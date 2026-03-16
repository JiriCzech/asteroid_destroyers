// ════════════════════════════════
// SYSTEM: Player System
// FILE: js/ship.js
// RESPONSIBLE FOR:
//   - Player ship physics, rendering, bounds
//   - Input processing and state management
//   - Multiplayer ship instancing
// DEPENDS ON: Input, Camera, Particles, Audio, CONFIG
// EXPOSES TO: All systems (Ship, Ship2, createShips, getAliveShips)
// LAST MODIFIED: 2026-03-16
// ════════════════════════════════

class ShipInstance {
    constructor(id, inputBindings) {
        this.id = id;
        this.inputBindings = inputBindings; // { thrust, rotateL, rotateR }
        this.worldX = 0;
        this.worldY = 0;
        this.vx = 0;
        this.vy = 0;
        this.angle = -Math.PI / 2;
        this.colorIndex = 1;
        this.color = CONFIG.SHIP_COLORS[1].rgb;
        this.lives = CONFIG.MAX_LIVES;
        this.invincibilityTime = 1.5;
        this.visible = true;
        this.dead = false;
        this.thrusting = false;
        this.thrustPower = 0;
        this.stats = this._defaultStats();
        console.log(`[SHIP${id}] Created`);
    }

    _defaultStats() {
        return {
            thrustMult: 1.0,
            fireInterval: CONFIG.BASE_FIRE_INTERVAL,
            damageMult: 1.0,
            projectileCount: 1,
            piercing: 0,
            dronesCount: 0,
            explosiveRounds: 0,
            magnetRadius: CONFIG.CRYSTAL_BASE_MAGNET,
            magnetBonus: 0,
            magnetExplosion: 0,
            extraInvincibility: 0,
            explosiveAsteroids: 0,
            // New 5-level passive milestone flags
            overcharge: false,      // Fire Rate Lvl 5: every 5th shot = 3x + explosion
            cooldownReduction: 0,   // Cooldown: 0.0 to 0.5
            abilityEcho: false,     // Cooldown Lvl 5: double trigger / 2x duration
            flameTrail: false,      // Speed Lvl 5: burning trail behind ship
            luckyDrop: 0,           // Luck: 0.0 to 0.5 rare crystal chance
            magneticBurst: false,   // Luck Lvl 5: rare crystal explosion
            shotCounter: 0,         // For overcharge tracking
        };
    }

    reset(startX, startY) {
        this.worldX = startX || 0;
        this.worldY = startY || 0;
        this.vx = 0;
        this.vy = 0;
        this.angle = -Math.PI / 2;
        this.lives = CONFIG.MAX_LIVES;
        this.invincibilityTime = 1.5;
        this.visible = true;
        this.dead = false;
        this.deathX = 0;        // For revive beacon
        this.deathY = 0;
        this.reviveProgress = 0;// 0 to 1
        this.droneAngle = 0;    // For drone rotation
        this.plasmaTimer = 0;   // For plasma trail drops
        this.thrusting = false;
        this.thrustPower = 0;
        this.stats = this._defaultStats();
        console.log(`[SHIP${this.id}] Reset: pos=(${startX},${startY}), lives=${CONFIG.MAX_LIVES}`);
    }

    setColor(index) {
        this.colorIndex = index;
        this.color = CONFIG.SHIP_COLORS[index].rgb;
        console.log(`[SHIP${this.id}] Color set to:`, CONFIG.SHIP_COLORS[index].name);
    }

    update(dt) {
        if (this.dead) return;

        // Read input for this ship
        const thrust = this.inputBindings.isThrust();
        const rotL = this.inputBindings.isRotateL();
        const rotR = this.inputBindings.isRotateR();

        if (rotL) this.angle -= CONFIG.SHIP_ROTATION_SPEED * dt;
        if (rotR) this.angle += CONFIG.SHIP_ROTATION_SPEED * dt;

        this.thrusting = thrust;
        if (this.thrusting) {
            const power = CONFIG.SHIP_THRUST * this.stats.thrustMult;
            this.vx += Math.cos(this.angle) * power * dt;
            this.vy += Math.sin(this.angle) * power * dt;
            this.thrustPower = Math.min(this.thrustPower + dt * 5, 1.0);
        } else {
            this.thrustPower = Math.max(this.thrustPower - dt * 3, 0);
        }

        // Friction
        this.vx *= Math.pow(CONFIG.SHIP_FRICTION, dt * 60);
        this.vy *= Math.pow(CONFIG.SHIP_FRICTION, dt * 60);

        // Speed limit
        const speed = Math.sqrt(this.vx * this.vx + this.vy * this.vy);
        const maxSpeed = CONFIG.SHIP_MAX_SPEED * this.stats.thrustMult;
        if (speed > maxSpeed) {
            const scale = maxSpeed / speed;
            this.vx *= scale;
            this.vy *= scale;
        }

        this.worldX += this.vx * dt;
        this.worldY += this.vy * dt;

        if (this.invincibilityTime > 0) {
            this.invincibilityTime -= dt;
        }

        // Drones angle
        if (this.stats.dronesCount > 0) {
            this.droneAngle += dt * 2.0;
        }

        // Flame Trail (Speed Lvl 5 milestone)
        if (this.stats.flameTrail && speed > 80) {
            this.plasmaTimer -= dt;
            if (this.plasmaTimer <= 0) {
                this.plasmaTimer = 0.12; // Drop fire trail every 0.12s
                const trailX = this.worldX - Math.cos(this.angle) * 20;
                const trailY = this.worldY - Math.sin(this.angle) * 20;
                // Damage nearby asteroids with flame trail
                for (let j = AsteroidManager.asteroids.length - 1; j >= 0; j--) {
                    const ast = AsteroidManager.asteroids[j];
                    const dx = ast.worldX - trailX, dy = ast.worldY - trailY;
                    if (dx * dx + dy * dy < 60 * 60) {
                        AsteroidManager.damage(ast, 1, trailX, trailY);
                    }
                }
                // Visual fire particles
                Particles.createExplosion(trailX, trailY, 4, [255, 150, 0], [255, 80, 0], [1, 3], [20, 60], 0.4);
            }
        }

        // Atmospheric Speed Trails
        if (speed > 250 && Math.random() < 0.3) {
            const tx = this.worldX - Math.cos(this.angle) * 15;
            const ty = this.worldY - Math.sin(this.angle) * 15;
            Particles.createExplosion(tx, ty, 1, [150, 100, 255], [100, 50, 200], [2, 5], [10, 30], 0.4);
        }
    }

    takeDamage(asteroidVx, asteroidVy) {
        if (this.invincibilityTime > 0 || this.dead) return false;

        this.lives--;
        console.log(`[SHIP${this.id}] Damage taken! Lives remaining:`, this.lives);

        const knockLen = Math.sqrt(asteroidVx * asteroidVx + asteroidVy * asteroidVy);
        if (knockLen > 0) {
            this.vx = -(asteroidVx / knockLen) * CONFIG.KNOCKBACK_FORCE;
            this.vy = -(asteroidVy / knockLen) * CONFIG.KNOCKBACK_FORCE;
        }

        this.invincibilityTime = CONFIG.INVINCIBILITY_DURATION + this.stats.extraInvincibility;

        Camera.shake(8, 0.4);
        Audio.hit();
        Input.vibrate(0.8, 0.4, 0.3, this.id - 1);
        Particles.createExplosion(this.worldX, this.worldY, 60, [255, 150, 50], [255, 50, 0], [1, 4], [80, 250], 0.6);
        Particles.flash([255, 100, 0], 0.15);

        if (this.lives <= 0) {
            this.dead = true;
            this.visible = false;
            this.deathX = this.worldX;
            this.deathY = this.worldY;
            console.log(`[SHIP${this.id}] DESTROYED — no lives remaining`);
            Particles.createExplosion(this.worldX, this.worldY, 150, [255, 200, 50], [255, 0, 0], [2, 8], [50, 400], 1.2);
            Audio.explosion();
            Camera.shake(15, 0.8);
            return true;
        }
        return false;
    }

    draw(ctx, time) {
        if (this.dead) {
            // Draw revive beacon if in multiplayer
            if (GameState && GameState.multiplayer) {
                // Check if the OTHER ship is alive and has more than 1 life
                const otherShip = (this.id === 1) ? Ship2 : Ship;
                if (!otherShip || otherShip.dead || otherShip.lives <= 1) return; // No point in drawing beacon

                const sx = Camera.toScreenX(this.deathX);
                const sy = Camera.toScreenY(this.deathY);
                const pulse = Math.sin(time * 5) * 0.3 + 0.7;

                ctx.save();
                ctx.translate(sx, sy);

                // Beacon base
                ctx.fillStyle = `rgba(100, 100, 100, ${pulse.toFixed(2)})`;
                ctx.beginPath();
                ctx.arc(0, 0, 10, 0, Math.PI * 2);
                ctx.fill();

                // Cross
                ctx.fillStyle = `rgba(255, 50, 50, ${pulse.toFixed(2)})`;
                ctx.fillRect(-6, -2, 12, 4);
                ctx.fillRect(-2, -6, 4, 12);

                // Progress ring
                if (this.reviveProgress > 0) {
                    ctx.beginPath();
                    ctx.arc(0, 0, 15, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * this.reviveProgress);
                    ctx.strokeStyle = '#4f4';
                    ctx.lineWidth = 3;
                    ctx.stroke();
                }

                ctx.restore();
            }
            return;
        }

        if (this.invincibilityTime > 0) {
            if (Math.floor(time / CONFIG.BLINK_RATE) % 2 === 0) return;
        }

        const sx = Camera.toScreenX(this.worldX);
        const sy = Camera.toScreenY(this.worldY);

        ctx.save();
        ctx.translate(sx, sy);

        // Draw Drones
        if (this.stats.dronesCount > 0) {
            const drps = this.stats.dronesCount;
            for (let i = 0; i < drps; i++) {
                const ang = this.droneAngle + (i / drps) * Math.PI * 2;
                const dX = Math.cos(ang) * 50;
                const dY = Math.sin(ang) * 50;

                ctx.save();
                ctx.translate(dX, dY);
                ctx.rotate(ang + Math.PI / 2); // drones face outward

                ctx.fillStyle = '#88f';
                ctx.beginPath();
                ctx.moveTo(6, 0);
                ctx.lineTo(-4, -4);
                ctx.lineTo(-4, 4);
                ctx.closePath();
                ctx.fill();

                ctx.strokeStyle = '#cdf';
                ctx.lineWidth = 1;
                ctx.stroke();

                ctx.restore();
            }
        }

        ctx.rotate(this.angle);

        const r = Math.floor(this.color[0] * 255);
        const g = Math.floor(this.color[1] * 255);
        const b = Math.floor(this.color[2] * 255);

        // --- VISUAL MILESTONES (5-level system) ---
        const upgInst = this.id === 1 ? Upgrades : Upgrades2;
        const dmgLv = upgInst ? upgInst.getLevel('DAMAGE') : 0;
        const fireLv = upgInst ? upgInst.getLevel('FIRE_RATE') : 0;
        const speedLv = upgInst ? upgInst.getLevel('SPEED') : 0;
        const cdLv = upgInst ? upgInst.getLevel('COOLDOWN') : 0;
        const luckLv = upgInst ? upgInst.getLevel('LUCK') : 0;

        // FIRE RATE glow (level 3+)
        if (fireLv >= 3) {
            ctx.shadowBlur = 12;
            ctx.shadowColor = `rgba(${r},${g},${b},0.5)`;
        }
        // FIRE RATE Lvl 5: Overcharge pulsing glow
        if (fireLv >= 5) {
            const oPulse = Math.sin(time * 12) * 0.3 + 0.7;
            ctx.shadowBlur = 18;
            ctx.shadowColor = `rgba(255, 200, 50, ${0.6 * oPulse})`;
        }

        // DAMAGE Lvl 5: Fiery Aura (Piercing Rounds)
        if (dmgLv >= 5) {
            const auraPulse = Math.sin(time * 8) * 0.2 + 0.8;
            const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, 40);
            grad.addColorStop(0, `rgba(255, 100, 0, ${0.35 * auraPulse})`);
            grad.addColorStop(1, `rgba(255, 0, 0, 0)`);
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(0, 0, 40, 0, Math.PI * 2);
            ctx.fill();
            if (Math.random() < 0.15) {
                Particles.createSparkle(this.worldX + (Math.random()-0.5)*35, this.worldY + (Math.random()-0.5)*35, 1, [255, 120, 0]);
            }
        } else if (dmgLv >= 3) {
            ctx.shadowBlur = 12;
            ctx.shadowColor = '#f62';
        }

        // SPEED Lvl 5: Flame Trail particles around hull
        if (speedLv >= 5 && this.thrusting && Math.random() < 0.15) {
            const rx = (Math.random() - 0.5) * 25;
            const ry = (Math.random() - 0.5) * 25;
            Particles.createSparkle(this.worldX + rx, this.worldY + ry, 2, [255, 150, 0]);
        }

        // COOLDOWN Lvl 5: Subtle blue echo aura
        if (cdLv >= 5) {
            ctx.save();
            ctx.strokeStyle = `rgba(100, 200, 255, ${0.25 + Math.sin(time * 4) * 0.15})`;
            ctx.lineWidth = 2;
            ctx.setLineDash([4, 4]);
            ctx.beginPath();
            ctx.arc(0, 0, 26, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
        }

        // LUCK Lvl 5: Subtle green sparkle
        if (luckLv >= 5 && Math.random() < 0.05) {
            Particles.createSparkle(this.worldX + (Math.random()-0.5)*30, this.worldY + (Math.random()-0.5)*30, 1, [0, 255, 130]);
        }

        // Ship body (Scaled for FullHD)
        ctx.fillStyle = `rgb(${r},${g},${b})`;
        ctx.beginPath();
        ctx.moveTo(25, 0);
        ctx.lineTo(-15, -18);
        ctx.lineTo(-10, 0);
        ctx.lineTo(-15, 18);
        ctx.closePath();
        ctx.lineJoin = 'round';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.4)';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.shadowBlur = 0; // Reset for flame

        // Flame
        if (this.thrustPower > 0) {
            this._drawFlame(ctx, time);
        }

        ctx.restore();
    }

    _drawFlame(ctx, time) {
        const flicker = Math.sin(time * 30) * 0.2 + 0.8;
        const power = this.thrustPower * flicker;
        const flameLen = 32 * power + Math.random() * 10;

        // 1. Outer Atmospheric Glow (Violet/Purple)
        ctx.fillStyle = `rgba(180, 100, 255, ${(0.4 * power).toFixed(2)})`;
        ctx.beginPath();
        ctx.moveTo(-10, -8);
        ctx.lineTo(-10, 8);
        ctx.lineTo(-10 - flameLen * 1.5, 0);
        ctx.closePath();
        ctx.fill();

        // 2. Main Flame (Deep Orange/Yellow)
        const grad = ctx.createLinearGradient(-10, 0, -10 - flameLen, 0);
        grad.addColorStop(0, `rgba(255, 230, 50, ${power.toFixed(2)})`);
        grad.addColorStop(1, `rgba(255, 100, 0, 0)`);
        
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(-10, -5);
        ctx.lineTo(-10, 5);
        ctx.lineTo(-10 - flameLen, 0);
        ctx.closePath();
        ctx.fill();

        // 3. Bright Core (White/Yellow)
        ctx.fillStyle = `rgba(255, 255, 255, ${(0.9 * power).toFixed(2)})`;
        ctx.beginPath();
        ctx.moveTo(-10, -2);
        ctx.lineTo(-10, 2);
        ctx.lineTo(-10 - flameLen * 0.4, 0);
        ctx.closePath();
        ctx.fill();

        // 4. Thruster Sparks
        for (let i = 0; i < 4; i++) {
            if (Math.random() < power) {
                const sparkX = -10 - Math.random() * flameLen * 1.2;
                const sparkY = (Math.random() - 0.5) * 8 * power;
                const size = Math.random() * 2 * power;
                ctx.fillStyle = Math.random() > 0.5 ? '#fff' : '#f82';
                ctx.beginPath();
                ctx.arc(sparkX, sparkY, size, 0, Math.PI * 2);
                ctx.fill();
            }
        }
    }

    getCollisionPoints() {
        const cos = Math.cos(this.angle), sin = Math.sin(this.angle);
        return [
            { x: this.worldX + cos * 25, y: this.worldY + sin * 25 },
            { x: this.worldX + Math.cos(this.angle + 2.4) * 20, y: this.worldY + Math.sin(this.angle + 2.4) * 20 },
            { x: this.worldX + Math.cos(this.angle - 2.4) * 20, y: this.worldY + Math.sin(this.angle - 2.4) * 20 },
        ];
    }
}

// Global Ship reference (P1) — for backward compatibility with modules that reference Ship.*
let Ship = null;
let Ship2 = null;

function createShips(multiplayer) {
    Ship = new ShipInstance(1, {
        isThrust: () => Input.actions.thrust || (!multiplayer && Input.actions.p2_thrust),
        isRotateL: () => Input.actions.rotateL || (!multiplayer && Input.actions.p2_rotateL),
        isRotateR: () => Input.actions.rotateR || (!multiplayer && Input.actions.p2_rotateR),
    });
    if (multiplayer) {
        Ship2 = new ShipInstance(2, {
            isThrust: () => Input.actions.p2_thrust,
            isRotateL: () => Input.actions.p2_rotateL,
            isRotateR: () => Input.actions.p2_rotateR,
        });
    } else {
        Ship2 = null;
    }
}

function getAllShips() {
    const ships = [Ship];
    if (Ship2) ships.push(Ship2);
    return ships;
}

function getAliveShips() {
    return getAllShips().filter(s => !s.dead);
}

// Initialize default Ship for module loading
createShips(false);

console.log('[SHIP] Ship module loaded (class-based, multiplayer-ready)');
