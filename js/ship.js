// =============================================================================
// ship.js — Ship class: procedural graphics, physics, flame, lives
// Supports multiple instances for local multiplayer
// =============================================================================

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
            damageMult: 1.0, // NEW
            projectileCount: 1,
            piercing: 0,           // Piercing Rounds upgrades
            dronesCount: 0,        // Orbiting Drones upgrades
            plasmaTrail: 0,        // Plasma Trail upgrades
            luckyDrop: 0,          // Lucky Drops upgrades
            explosiveRounds: 0,
            magnetRadius: CONFIG.CRYSTAL_BASE_MAGNET,
            magnetBonus: 0,
            magnetExplosion: 0,    // Explosion upon crystal collection
            extraInvincibility: 0,
            explosiveAsteroids: 0,
            extraFriction: 0, // NEW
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

        // Plasma trail
        if (this.stats.plasmaTrail > 0 && speed > 50) {
            this.plasmaTimer -= dt;
            if (this.plasmaTimer <= 0) {
                this.plasmaTimer = 0.2; // Drop trail every 0.2s
                ProjectileManager.spawnPlasmaDrop(this.worldX, this.worldY, this.stats.plasmaTrail);
            }
        }

        // Atmospheric Speed Trails (the "odlesk")
        if (speed > 250 && Math.random() < 0.3) {
            const tx = this.worldX - Math.cos(this.angle) * 15;
            const ty = this.worldY - Math.sin(this.angle) * 15;
            // Soft violet/blue trail glow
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
                const dX = Math.cos(ang) * 40;
                const dY = Math.sin(ang) * 40;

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

        // Fire Rate Milestone 5 Glow
        if (this.stats.fireInterval < CONFIG.BASE_FIRE_INTERVAL * 0.7) { // ~Level 5
            ctx.shadowBlur = 15;
            ctx.shadowColor = `rgba(${r},${g},${b},0.6)`;
        }

        // Speed Milestone 10: Light Trail (drawn further back)
        if (this.stats.thrustMult >= 1.45 && this.thrusting) { // Level 10
            ctx.save();
            ctx.globalAlpha = 0.3;
            ctx.translate(-10, 0); // Ghost slightly behind
            ctx.stroke();
            ctx.restore();
        }

        // Ship body
        ctx.fillStyle = `rgb(${r},${g},${b})`;
        ctx.beginPath();
        ctx.moveTo(20, 0);
        ctx.lineTo(-12, -14);
        ctx.lineTo(-8, 0);
        ctx.lineTo(-12, 14);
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
        const flameLen = 25 * power + Math.random() * 8;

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
            { x: this.worldX + cos * 20, y: this.worldY + sin * 20 },
            { x: this.worldX + Math.cos(this.angle + 2.4) * 16, y: this.worldY + Math.sin(this.angle + 2.4) * 16 },
            { x: this.worldX + Math.cos(this.angle - 2.4) * 16, y: this.worldY + Math.sin(this.angle - 2.4) * 16 },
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
