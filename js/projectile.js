// ════════════════════════════════
// SYSTEM: Weapon System
// FILE: js/projectile.js
// RESPONSIBLE FOR:
//   - Projectile rendering and physics
//   - Weapon firing logic (standard, homing, drones)
//   - Collision with asteroids and chain reactions
// DEPENDS ON: Ship, AsteroidManager, Camera, Particles, Audio, CONFIG
// EXPOSES TO: All systems (ProjectileManager)
// LAST MODIFIED: 2026-03-16
// ════════════════════════════════

const ProjectileManager = (() => {
    const projectiles = [];
    let fireTimer = 0;
    let p2FireTimer = 0.5;
    let droneFireTimer = 0;
    let p2DroneFireTimer = 0;

    function spawnProjectile(wx, wy, angle, speed, explosive, pierce, isPlasma, sizeMultiplier, damage) {
        projectiles.push({
            worldX: wx,
            worldY: wy,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            life: isPlasma ? 1.5 : CONFIG.PROJECTILE_LIFETIME,
            explosive: explosive || 0,
            pierce: pierce || 0,
            isPlasma: !!isPlasma,
            isRocket: false,
            size: sizeMultiplier || 1,
            damage: damage || 1.0,
            hitAsteroids: new Set(), // Track hit asteroids to avoid multi-hitting same asteroid per frame
        });
    }

    function spawnRocket(wx, wy, angle, speed, isHoming, isCluster) {
        projectiles.push({
            worldX: wx,
            worldY: wy,
            baseAngle: angle,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            speed: speed,
            life: 4.0,
            explosive: 2,
            pierce: 0,
            isPlasma: false,
            isRocket: true,
            isHoming: !!isHoming,
            isCluster: !!isCluster, // Cluster Demolition evolution
            size: 2,
            wobbleOffset: Math.random() * Math.PI * 2,
            hitAsteroids: new Set(),
            chainReaction: false,
        });
    }

    function spawnPlasmaDrop(wx, wy, level) {
        const radius = 5 + level * 5;
        spawnProjectile(wx, wy, 0, 0, 0, 999, true, level); // Plasma has high pierce, doesn't move
    }

    function fireFromShip(shipObj) {
        const count = shipObj.stats.projectileCount;
        const angle = shipObj.angle;
        const speed = CONFIG.PROJECTILE_SPEED;
        const noseX = shipObj.worldX + Math.cos(angle) * 22;
        const noseY = shipObj.worldY + Math.sin(angle) * 22;
        const explosive = shipObj.stats.explosiveRounds;
        const pierce = shipObj.stats.piercing;

        let dmg = shipObj.stats.damageMult || 1.0;
        let size = (shipObj.stats.damageMult > 1.3) ? 1.5 : 1.0;

        // Overcharge: every 5th shot = 3x damage + explosion
        shipObj.stats.shotCounter = (shipObj.stats.shotCounter || 0) + 1;
        let isOvercharge = false;
        if (shipObj.stats.overcharge && shipObj.stats.shotCounter % 5 === 0) {
            isOvercharge = true;
            dmg *= 3;
            size *= 1.8;
        }

        // baseWeaponRank: 0 (default), 1 (double), 2 (double+piercing), 3 (triple+spread)
        const wRank = shipObj.stats.baseWeaponRank || 0;
        
        let actualCount = count;
        let pPierce = pierce;
        let isTriple = false;
        
        if (wRank >= 1) actualCount = count + 1; // baseline double shot
        if (wRank >= 2) pPierce += 1;
        if (wRank >= 3) {
            actualCount = count + 2; // triple shot
            isTriple = true;
        }

        // Evolution of Twin Blaster (A9) -> Explosive Payload
        // To check evolution we need Abilities instance, but we can easily set a flag on the ship in abilities.js or check here
        // Since Abilties is global:
        let isExplosiveTwinBlaster = false;
        if (shipObj.id === 1 && typeof Abilities !== 'undefined' && Abilities.isEvolved('A9')) isExplosiveTwinBlaster = true;
        if (shipObj.id === 2 && typeof Abilities2 !== 'undefined' && Abilities2.isEvolved('A9')) isExplosiveTwinBlaster = true;

        const effectiveExplosive = isOvercharge ? 1 : (explosive || (isExplosiveTwinBlaster ? 1 : 0));

        if (actualCount === 1) {
            spawnProjectile(noseX, noseY, angle, speed, effectiveExplosive, pPierce, false, size, dmg);
        } else if (actualCount === 2) {
            const offset = (isTriple || actualCount > 2) ? 0.08 : 0; // If just double, shoot parallel-ish. If more, spread.
            // For twin blaster, shooting two projectiles parallel, we offset their origin slightly sideways
            const sideDist = 6;
            const ortho = angle + Math.PI / 2;
            const nx1 = noseX + Math.cos(ortho) * sideDist;
            const ny1 = noseY + Math.sin(ortho) * sideDist;
            const nx2 = noseX - Math.cos(ortho) * sideDist;
            const ny2 = noseY - Math.sin(ortho) * sideDist;
            spawnProjectile(nx1, ny1, angle, speed, effectiveExplosive, pPierce, false, size, dmg);
            spawnProjectile(nx2, ny2, angle, speed, effectiveExplosive, pPierce, false, size, dmg);
        } else {
            // Triple or more = spread
            for (let i = 0; i < actualCount; i++) {
                const spread = (i - (actualCount - 1) / 2) * 0.1;
                spawnProjectile(noseX, noseY, angle + spread, speed, effectiveExplosive, pPierce, false, size, dmg);
            }
        }
        
        if (isOvercharge) {
            Particles.flash([255, 200, 50], 0.1);
        }
        Audio.shoot();
    }

    function fireDrones(shipObj) {
        if (!shipObj || shipObj.dead || shipObj.stats.dronesCount <= 0) return;
        const count = shipObj.stats.dronesCount;
        const speed = CONFIG.PROJECTILE_SPEED * 0.8; // drone shots slightly slower
        const explosive = shipObj.stats.explosiveRounds;

        // Find nearest asteroid to fire at
        let target = null;
        let minDist = 400 * 400; // max range
        for (let j = 0; j < AsteroidManager.asteroids.length; j++) {
            const ast = AsteroidManager.asteroids[j];
            const dx = ast.worldX - shipObj.worldX;
            const dy = ast.worldY - shipObj.worldY;
            const d2 = dx * dx + dy * dy;
            if (d2 < minDist) {
                minDist = d2;
                target = ast;
            }
        }

        if (target) {
            for (let i = 0; i < count; i++) {
                const ang = shipObj.droneAngle + (i / count) * Math.PI * 2;
                const dX = shipObj.worldX + Math.cos(ang) * 40;
                const dY = shipObj.worldY + Math.sin(ang) * 40;

                // Aim somewhat at target with slight inaccuracy
                const aimAngle = Math.atan2(target.worldY - dY, target.worldX - dX) + (Math.random() - 0.5) * 0.2;
                
                // Drone Swarm evolution: shoot mini-lasers
                const isDroneSwarm = (shipObj.id === 1 && typeof Abilities !== 'undefined' && Abilities.isEvolved('A5')) ||
                                     (shipObj.id === 2 && typeof Abilities2 !== 'undefined' && Abilities2.isEvolved('A5'));
                
                if (isDroneSwarm) {
                    // Deal instant damage to target
                    if (AsteroidManager.damage(target, 0.5, target.worldX, target.worldY)) {
                        shipObj.extraScore = (shipObj.extraScore || 0) + target.score;
                    }
                    // Visual laser beam
                    Particles.createExplosion(target.worldX, target.worldY, 5, [150, 220, 255], [255, 255, 255], [0.5, 1.2], [40, 80], 0.2);
                } else {
                    spawnProjectile(dX, dY, aimAngle, speed, explosive, 0, false, 0.6); // smaller projectile, no pierce
                }
            }
            // Small sound for drones? Just use normal shoot but maybe play it less or trust it blends in
        }
    }

    function update(dt, gameState) {
        if (gameState !== 'PLAYING') return 0;

        let scoreGained = 0;

        // Auto-fire P1
        fireTimer -= dt;
        if (fireTimer <= 0 && !Ship.dead) {
            fireFromShip(Ship);
            fireTimer = Ship.stats.fireInterval;
        }

        // Drones P1
        if (!Ship.dead && Ship.stats.dronesCount > 0) {
            droneFireTimer -= dt;
            if (droneFireTimer <= 0) {
                fireDrones(Ship);
                droneFireTimer = 1.0; // Drones fire every 1 second
            }
        }

        // P2 Auto-fire
        if (typeof Ship2 !== 'undefined' && Ship2 && !Ship2.dead) {
            p2FireTimer -= dt;
            if (p2FireTimer <= 0) {
                fireFromShip(Ship2);
                p2FireTimer = Ship2.stats.fireInterval;
            }

            // Drones P2
            if (Ship2.stats.dronesCount > 0) {
                p2DroneFireTimer -= dt;
                if (p2DroneFireTimer <= 0) {
                    fireDrones(Ship2);
                    p2DroneFireTimer = 1.0;
                }
            }
        }

        // Update projectiles
        for (let i = projectiles.length - 1; i >= 0; i--) {
            const p = projectiles[i];

            if (p.isRocket) {
                if (p.isHoming) {
                    let target = null;
                    let minDist2 = 600 * 600;
                    for (let k = 0; k < AsteroidManager.asteroids.length; k++) {
                        const ast = AsteroidManager.asteroids[k];
                        const dx = ast.worldX - p.worldX;
                        const dy = ast.worldY - p.worldY;
                        const d2 = dx * dx + dy * dy;
                        if (d2 < minDist2 && d2 > 50 * 50) {
                            minDist2 = d2;
                            target = ast;
                        }
                    }
                    if (target) {
                        const dx = target.worldX - p.worldX;
                        const dy = target.worldY - p.worldY;
                        const wantAngle = Math.atan2(dy, dx);
                        const currentAngle = Math.atan2(p.vy, p.vx);
                        let turn = wantAngle - currentAngle;
                        while (turn > Math.PI) turn -= Math.PI * 2;
                        while (turn < -Math.PI) turn += Math.PI * 2;
                        const turnRate = 5 * dt;
                        const newAngle = currentAngle + Math.max(-turnRate, Math.min(turnRate, turn));
                        const spd = p.speed || Math.sqrt(p.vx * p.vx + p.vy * p.vy);
                        p.vx = Math.cos(newAngle) * spd;
                        p.vy = Math.sin(newAngle) * spd;
                    }
                    p.worldX += p.vx * dt;
                    p.worldY += p.vy * dt;
                } else {
                    const t = 3.0 - p.life;
                    const wobble = Math.sin(t * 10 + p.wobbleOffset) * 120;
                    const currentAngle = Math.atan2(p.vy, p.vx);
                    const orthAngle = currentAngle + Math.PI / 2;
                    p.worldX += (p.vx + Math.cos(orthAngle) * wobble) * dt;
                    p.worldY += (p.vy + Math.sin(orthAngle) * wobble) * dt;
                }

                if (Math.random() < 0.15) {
                    Particles.createSparkle(p.worldX, p.worldY, 3, [255, 120, 60]);
                }
            } else {
                p.worldX += p.vx * dt;
                p.worldY += p.vy * dt;
                
                // Ultra rare trail particles for regular projectiles
                if (Math.random() < 0.02) {
                    const color = p.pierce > 0 ? [200, 100, 255] : [255, 255, 150];
                    Particles.createSparkle(p.worldX, p.worldY, 1 * p.size, color);
                }
            }

            p.life -= dt;

            if (p.life <= 0) {
                if (p.isRocket) {
                    // Explode on expiration
                    Particles.createExplosion(p.worldX, p.worldY, 60, [255, 100, 50], [255, 50, 0], [2, 5], [100, 200], 0.5);
                    for (let k = AsteroidManager.asteroids.length - 1; k >= 0; k--) {
                        const other = AsteroidManager.asteroids[k];
                        const dx = other.worldX - p.worldX, dy = other.worldY - p.worldY;
                        if (dx * dx + dy * dy < 150 * 150) {
                            if (AsteroidManager.damage(other, 3, p.worldX, p.worldY)) scoreGained += other.score;
                        }
                    }
                    Audio.explosion();
                }
                projectiles.splice(i, 1);
                continue;
            }

            // Clear hit set every frame for plasma to allow continuous dmg? No, plasma ticks.
            // Actually plasma just hits once per asteroid per drop.

            // Check collision with asteroids
            let hitAsteroid = false;
            for (let j = AsteroidManager.asteroids.length - 1; j >= 0; j--) {
                const ast = AsteroidManager.asteroids[j];

                // Allow plasma drops to hit multiple asteroids over their life, but standard projectiels hit once
                if (p.hitAsteroids.has(ast.id || ast)) continue; // Use object ref if id not present

                const hitRadius = p.isPlasma ? (p.size * 10) : 4;

                if (AsteroidManager.circleHit(ast, p.worldX, p.worldY, hitRadius)) {
                    p.hitAsteroids.add(ast);

                    // Cluster Demolition: split rocket into 3 mini-bombs
                    if (p.isRocket && p.isCluster) {
                        const clusterRadius = 200; // localized, not screen-wide
                        Particles.createExplosion(p.worldX, p.worldY, 40,
                            [255, 150, 50], [255, 80, 0], [2, 5], [80, clusterRadius * 0.7], 0.5);
                        
                        // Spawn 3 mini-bomb explosions in triangle pattern
                        for (let ci = 0; ci < 3; ci++) {
                            const cAngle = (ci / 3) * Math.PI * 2 + Math.random() * 0.5;
                            const cDist = 50 + Math.random() * 40;
                            const cx = p.worldX + Math.cos(cAngle) * cDist;
                            const cy = p.worldY + Math.sin(cAngle) * cDist;
                            
                            Particles.createExplosion(cx, cy, 25,
                                [255, 200, 50], [255, 100, 0], [1, 4], [40, 100], 0.3);
                            
                            // Damage asteroids near each mini-bomb
                            for (let mk = AsteroidManager.asteroids.length - 1; mk >= 0; mk--) {
                                const mAst = AsteroidManager.asteroids[mk];
                                const mdx = mAst.worldX - cx, mdy = mAst.worldY - cy;
                                if (mdx * mdx + mdy * mdy < 100 * 100) {
                                    if (AsteroidManager.damage(mAst, 2, cx, cy)) {
                                        scoreGained += mAst.score;
                                    }
                                }
                            }
                        }
                        Audio.explosion();
                        Camera.shake(8, 0.3);
                        projectiles.splice(i, 1);
                        break;
                    }

                    // Explosive rounds and regular Rockets
                    if ((p.explosive > 0 && !p.isPlasma) || p.isRocket) {
                        const radius = p.isRocket ? 150 : [0, 40, 70, 110][p.explosive];
                        const dmg = p.isRocket ? 3 : 1;
                        Particles.createExplosion(p.worldX, p.worldY, p.isRocket ? 60 : (30 + p.explosive * 15),
                            [255, 200, 50], [255, 80, 0], [2, 5], [50, p.isRocket ? 250 : 200], 0.4);
                        if (p.isRocket) Audio.explosion();

                        for (let k = AsteroidManager.asteroids.length - 1; k >= 0; k--) {
                            const other = AsteroidManager.asteroids[k];
                            const dx = other.worldX - p.worldX, dy = other.worldY - p.worldY;
                            if (dx * dx + dy * dy < radius * radius) {
                                if (AsteroidManager.damage(other, dmg, p.worldX, p.worldY)) {
                                    scoreGained += other.score;
                                }
                            }
                        }
                    } else {
                        // Chain Reaction: if the projectile kills an asteroid, the asteroid explodes
                        const wasKilled = AsteroidManager.damage(ast, p.isPlasma ? 1 : p.damage, p.worldX, p.worldY);
                        if (wasKilled) {
                            scoreGained += ast.score;
                            if (p.chainReaction) {
                                // Trigger chain explosion
                                Particles.createExplosion(ast.worldX, ast.worldY, 30,
                                    [255, 255, 100], [255, 150, 0], [2, 5], [60, 150], 0.4);
                                for (let ck = AsteroidManager.asteroids.length - 1; ck >= 0; ck--) {
                                    const cAst = AsteroidManager.asteroids[ck];
                                    const cdx = cAst.worldX - ast.worldX;
                                    const cdy = cAst.worldY - ast.worldY;
                                    if (cdx * cdx + cdy * cdy < 120 * 120) {
                                        AsteroidManager.damage(cAst, 2, ast.worldX, ast.worldY);
                                    }
                                }
                            }
                        }
                    }

                    hitAsteroid = true;
                    if (!p.isPlasma) {
                        if (p.pierce > 0 && !p.isRocket) {
                            p.pierce--;
                        } else {
                            projectiles.splice(i, 1);
                            break;
                        }
                    }
                }
            }
        }

        return scoreGained;
    }

    function draw(ctx) {
        projectiles.forEach(p => {
            const sx = Camera.toScreenX(p.worldX);
            const sy = Camera.toScreenY(p.worldY);
            if (sx < -100 || sx > CONFIG.SCREEN_W + 100 || sy < -100 || sy > CONFIG.SCREEN_H + 100) return;

            if (p.isPlasma) {
                const alpha = (p.life / 1.5) * 0.8;
                const grad = ctx.createRadialGradient(sx, sy, 0, sx, sy, p.size * 12);
                grad.addColorStop(0, `rgba(255, 255, 200, ${alpha})`);
                grad.addColorStop(0.3, `rgba(255, 150, 50, ${alpha * 0.8})`);
                grad.addColorStop(1, `rgba(255, 50, 0, 0)`);
                
                ctx.beginPath();
                ctx.arc(sx, sy, p.size * 12, 0, Math.PI * 2);
                ctx.fillStyle = grad;
                ctx.fill();
                
                // Pulsing inner core
                const pulse = Math.sin(p.life * 10) * 2;
                ctx.beginPath();
                ctx.arc(sx, sy, p.size * (4 + pulse), 0, Math.PI * 2);
                ctx.fillStyle = `rgba(255, 255, 255, ${alpha * 0.5})`;
                ctx.fill();
            } else if (p.isRocket) {
                ctx.save();
                ctx.translate(sx, sy);
                const angle = Math.atan2(p.vy, p.vx);
                ctx.rotate(angle);

                // Rocket Flame (small version of ship engine)
                const flicker = Math.sin(p.life * 40) * 0.3 + 0.7;
                ctx.fillStyle = `rgba(255, 100, 0, ${0.6 * flicker})`;
                ctx.beginPath();
                ctx.moveTo(-4, -3);
                ctx.lineTo(-4, 3);
                ctx.lineTo(-4 - 12 * flicker, 0);
                ctx.fill();

                // Rocket body
                ctx.fillStyle = '#f44';
                ctx.beginPath();
                ctx.moveTo(8, 0);
                ctx.lineTo(-4, -5);
                ctx.lineTo(-2, 0);
                ctx.lineTo(-4, 5);
                ctx.closePath();
                ctx.fill();
                
                // Nose glow
                ctx.fillStyle = '#fff';
                ctx.beginPath();
                ctx.arc(8, 0, 2.5, 0, Math.PI * 2);
                ctx.fill();

                ctx.restore();
            } else {
                const angle = Math.atan2(p.vy, p.vx);
                const speed = Math.sqrt(p.vx * p.vx + p.vy * p.vy);
                const trailLen = Math.min(speed * 0.02 * p.size, 20);

                ctx.save();
                ctx.translate(sx, sy);
                ctx.rotate(angle);

                // Motion Trail (more subtle)
                const trailGrad = ctx.createLinearGradient(0, 0, -trailLen, 0);
                const color = p.pierce > 0 ? '180, 100, 255' : '255, 255, 150';
                trailGrad.addColorStop(0, `rgba(${color}, 0.5)`);
                trailGrad.addColorStop(1, `rgba(${color}, 0)`);
                
                ctx.strokeStyle = trailGrad;
                ctx.lineWidth = 2 * p.size;
                ctx.lineCap = 'round';
                ctx.beginPath();
                ctx.moveTo(0, 0);
                ctx.lineTo(-trailLen, 0);
                ctx.stroke();

                // Glowing Core (Scaled)
                ctx.beginPath();
                ctx.arc(0, 0, 4 * p.size, 0, Math.PI * 2);
                ctx.fillStyle = p.pierce > 0 ? '#d4f' : '#ff5';
                ctx.fill();

                // Bright center
                ctx.beginPath();
                ctx.arc(0, 0, 2 * p.size, 0, Math.PI * 2);
                ctx.fillStyle = '#fff';
                ctx.fill();

                ctx.restore();
            }
        });
    }

    // P2 auto-fire now integrated in update()
    function updateP2AutoFire(dt, ship2) {
        // Obsolete, left empty for compatibility if called from outside, though we integrated it.
    }

    function clear() {
        projectiles.length = 0;
        fireTimer = 0.5;
        p2FireTimer = 0.5;
        droneFireTimer = 1.0;
        p2DroneFireTimer = 1.0;
    }

    return {
        projectiles,
        update,
        draw,
        clear,
        spawnProjectile,
        spawnRocket,
        spawnPlasmaDrop,
        updateP2AutoFire,
        resetFireTimer() { fireTimer = 0; },
    };
})();

console.log('[PROJECTILE] Projectile module loaded (with piercing, plasma, drones)');
