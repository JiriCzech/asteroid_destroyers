// =============================================================================
// abilities.js — Aktivní schopnosti: Drone, Laser, Shield, Rockets, Nova Burst
// =============================================================================

function createAbilities(shipRef) {
    const DEFS = [
        {
            id: 'A5', icon: '🛸', name: 'Dron', isAbility: true,
            color: [150, 220, 255],
            cooldown: 0, // pasivní – přidá drona
            ranks: [
                { desc: '+1 obíhající dron', drones: 1 },
                { desc: '+2 droni', drones: 2 },
                { desc: '+3 droni', drones: 3 },
            ],
        },
        {
            id: 'A1', icon: '🌟', name: 'Nova Burst', isAbility: true,
            color: [255, 220, 80],
            cooldown: 9,
            ranks: [
                { desc: '12 proj. spirála', projCount: 12, damage: 1, spiral: true },
                { desc: '14 proj. +dmg', projCount: 14, damage: 2, spiral: true },
                { desc: '16 proj. průchozí', projCount: 16, damage: 2, piercing: true, spiral: true },
            ],
        },
        {
            id: 'A2', icon: '⚡', name: 'Laser Beam', isAbility: true,
            color: [100, 200, 255],
            cooldown: 11,
            ranks: [
                { desc: 'Trvalý paprsek 2.5s', duration: 2.5, baseDmg: 1, comboCap: 3, length: 450 },
                { desc: 'Delší + vyšší cap', duration: 3, baseDmg: 1, comboCap: 5, length: 550 },
                { desc: 'Nejsilnější', duration: 3.5, baseDmg: 2, comboCap: 6, length: 650 },
            ],
        },
        {
            id: 'A3', icon: '🛡️', name: 'Energy Shield', isAbility: true,
            color: [80, 255, 180],
            cooldown: 14,
            ranks: [
                { desc: '3s ochrana', duration: 3, damage: 0 },
                { desc: '3.5s + odražení dmg', duration: 3.5, damage: 1 },
                { desc: '4.5s + silnější odražení', duration: 4.5, damage: 2 },
            ],
        },
        {
            id: 'A7', icon: '☄️', name: 'Rocket Swarm', isAbility: true,
            color: [255, 120, 80],
            cooldown: 10,
            ranks: [
                { desc: '2 naváděné rakety', count: 2 },
                { desc: '3 naváděné rakety', count: 3 },
                { desc: '4 naváděné rakety', count: 4 },
            ],
        },
    ];

    const acquired = {};
    const cooldowns = {};
    const active = {};

    let timeWarpFactor = 1; // pro kompatibilitu (vždy 1)
    let shieldActive = false;

    let laserDamageTimer = 0;
    let laserTarget = null;
    let laserCombo = 0;
    const LASER_DAMAGE_INTERVAL = 0.12;

    // Shield pulse timer for damage
    let shieldPulseTimer = 0;

    function reset() {
        DEFS.forEach(d => {
            acquired[d.id] = -1;
            cooldowns[d.id] = 0;
            active[d.id] = null;
        });
        if (shipRef.stats) shipRef.stats.dronesCount = 0;
        shieldActive = false;
        laserDamageTimer = 0;
        laserTarget = null;
        laserCombo = 0;
        shieldPulseTimer = 0;
        console.log('[ABILITIES] Reset all abilities for Ship' + shipRef.id);
    }

    function getAvailable() {
        console.log('[ABILITIES] Ship' + shipRef.id + ' getAvailable called');
        const available = [];
        DEFS.forEach(def => {
            const rank = acquired[def.id] !== undefined ? acquired[def.id] : -1;
            const nextRank = rank + 1;
            if (nextRank < 3) {
                available.push({
                    ...def,
                    currentRank: rank,
                    nextRank,
                    rankRoman: ['I', 'II', 'III'][nextRank],
                    desc: def.ranks[nextRank].desc,
                    isAbility: true,
                });
            }
        });
        return available;
    }

    function applyUpgrade(card) {
        const def = DEFS.find(d => d.id === card.id);
        if (!def) return;
        acquired[def.id] = (acquired[def.id] || -1) + 1;
        cooldowns[def.id] = def.cooldown || 0;
        if (def.id === 'A5' && shipRef.stats) {
            const rankData = def.ranks[acquired[def.id]];
            shipRef.stats.dronesCount = rankData.drones || 0;
        }
        console.log('[ABILITIES] Ship' + shipRef.id + ' Upgraded:', def.name, 'to Rank', ['I', 'II', 'III'][acquired[def.id]]);
    }

    function pickRandom(count) {
        let available = getAvailable();
        // Shuffle and pick
        for (let i = available.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [available[i], available[j]] = [available[j], available[i]];
        }
        const picked = available.slice(0, Math.min(count, available.length));
        console.log('[ABILITIES] Ship' + shipRef.id + ' Offered cards:', picked.map(c => '[AB] ' + c.name + ' ' + c.rankRoman));
        return picked;
    }

    function activate(id) {
        const def = DEFS.find(d => d.id === id);
        if (!def) return false;
        if (id === 'A5') return false; // Drone je pasivní
        const rank = acquired[id];
        if (rank < 0) return false;
        if (cooldowns[id] > 0) return false;

        const rankData = def.ranks[rank];
        cooldowns[id] = def.cooldown;
        Audio.abilityActivate();
        Input.vibrate(0.5, 0.2, 0.2);
        console.log('[ABILITIES] Ship' + shipRef.id + ' AUTO-ACTIVATED:', def.name, 'Rank', ['I', 'II', 'III'][rank]);

        switch (id) {
            case 'A1': // Nova Burst – spirálový vzor
                const spiralOffset = (rankData.spiral ? Math.PI / rankData.projCount : 0);
                for (let i = 0; i < rankData.projCount; i++) {
                    const angle = (i / rankData.projCount) * Math.PI * 2 + spiralOffset;
                    ProjectileManager.spawnProjectile(
                        shipRef.worldX, shipRef.worldY, angle,
                        CONFIG.PROJECTILE_SPEED * 0.9, 0, rankData.piercing ? 1 : 0, false, 1.2, rankData.damage
                    );
                }
                Particles.flash([255, 230, 100], 0.25);
                Particles.createExplosion(shipRef.worldX, shipRef.worldY, 40,
                    [255, 255, 150], [255, 180, 50], [2, 5], [120, 350], 0.35);
                break;

            case 'A2': // Laser Beam
                active[id] = { timer: rankData.duration, rank };
                laserDamageTimer = 0;
                laserCombo = 0;
                break;

            case 'A3': // Energy Shield
                active[id] = { timer: rankData.duration, rank };
                shieldActive = true;
                Particles.flash([80, 255, 180], 0.2);
                break;

            case 'A7': // Rocket Swarm – naváděné
                for (let i = 0; i < rankData.count; i++) {
                    const spread = (i - (rankData.count - 1) / 2) * 0.3;
                    const angle = shipRef.angle + spread;
                    ProjectileManager.spawnRocket(
                        shipRef.worldX, shipRef.worldY, angle,
                        CONFIG.PROJECTILE_SPEED * 0.6, true
                    );
                }
                Particles.createExplosion(shipRef.worldX, shipRef.worldY, 15,
                    [255, 150, 80], [255, 80, 40], [1, 3], [40, 120], 0.2);
                break;
        }
        return true;
    }

    function update(dt) {
        let scoreGained = 0;
        const realDt = dt;

        // Update cooldowns
        DEFS.forEach(def => {
            if (cooldowns[def.id] > 0) {
                cooldowns[def.id] = Math.max(0, cooldowns[def.id] - realDt);
            }
        });

        // AUTO-ACTIVATE: fire abilities when cooldown reaches 0 (skip Drone – pasivní)
        DEFS.forEach(def => {
            if (def.id === 'A5') return;
            if (acquired[def.id] >= 0 && cooldowns[def.id] <= 0 && !shipRef.dead) {
                if (active[def.id] && active[def.id].timer > 0) return;
                activate(def.id);
            }
        });

        // --- Laser Beam ---
        if (active['A2'] && active['A2'].timer > 0) {
            active['A2'].timer -= realDt;
            laserDamageTimer -= realDt;

            const rankData = DEFS.find(d => d.id === 'A2').ranks[active['A2'].rank];
            const beamLen = rankData.length;

            if (laserDamageTimer <= 0) {
                laserDamageTimer = LASER_DAMAGE_INTERVAL;
                const angle = shipRef.angle;
                let hitThisFrame = false;
                const comboCap = rankData.comboCap || 3;
                const baseDmg = rankData.baseDmg || 1;

                for (let t = 0; t < beamLen; t += 20) {
                    const bx = shipRef.worldX + Math.cos(angle) * t;
                    const by = shipRef.worldY + Math.sin(angle) * t;

                    let targetFound = false;
                    for (let j = AsteroidManager.asteroids.length - 1; j >= 0; j--) {
                        const ast = AsteroidManager.asteroids[j];
                        if (AsteroidManager.circleHit(ast, bx, by, 22)) {
                            targetFound = true;
                            if (laserTarget === ast) {
                                laserCombo = Math.min(laserCombo + 0.4, comboCap);
                            } else {
                                laserTarget = ast;
                                laserCombo = 0.5;
                            }
                            const dmg = Math.floor(baseDmg + laserCombo);
                            if (AsteroidManager.damage(ast, dmg)) {
                                scoreGained += ast.score;
                                laserTarget = null;
                                laserCombo = 0;
                            }
                            hitThisFrame = true;
                            break;
                        }
                    }
                    if (targetFound) break;
                }
                if (!hitThisFrame) {
                    laserCombo = Math.max(0, laserCombo - 0.15);
                    if (laserCombo < 0.2) laserTarget = null;
                }
            }
            if (active['A2'].timer <= 0) {
                active['A2'] = null;
                laserTarget = null;
                laserCombo = 0;
            }
        }

        // Energy Shield
        if (active['A3'] && active['A3'].timer > 0) {
            active['A3'].timer -= realDt;
            shieldPulseTimer += realDt;
            const rankData = DEFS.find(d => d.id === 'A3').ranks[active['A3'].rank];
            let doDamage = shieldPulseTimer > 0.5;
            if (doDamage) shieldPulseTimer = 0;

            AsteroidManager.asteroids.forEach(ast => {
                const dx = ast.worldX - shipRef.worldX;
                const dy = ast.worldY - shipRef.worldY;
                const dist = Math.sqrt(dx * dx + dy * dy);
                if (dist < 80 && dist > 0) {
                    const nx = dx / dist, ny = dy / dist;
                    ast.vx = nx * 300;
                    ast.vy = ny * 300;
                    if (doDamage && rankData.damage > 0) {
                        if (AsteroidManager.damage(ast, rankData.damage)) {
                            scoreGained += ast.score;
                        }
                    }
                }
            });
            if (active['A3'].timer <= 0) {
                active['A3'] = null;
                shieldActive = false;
            }
        }

        return { scoreGained, timeWarpFactor: 1 };
    }

    function draw(ctx, time) {
        // Laser beam – vylepšený vizuál
        if (active['A2'] && active['A2'].timer > 0) {
            const angle = shipRef.angle;
            const rankData = DEFS.find(d => d.id === 'A2').ranks[active['A2'].rank];
            const length = rankData.length || 500;
            const sx = Camera.toScreenX(shipRef.worldX);
            const sy = Camera.toScreenY(shipRef.worldY);
            let targetDist = length;
            if (laserTarget) {
                const dx = laserTarget.worldX - shipRef.worldX;
                const dy = laserTarget.worldY - shipRef.worldY;
                targetDist = Math.min(Math.sqrt(dx * dx + dy * dy), length);
            }
            const ex = sx + Math.cos(angle) * targetDist;
            const ey = sy + Math.sin(angle) * targetDist;

            const beamIntensity = 0.7 + laserCombo * 0.15;

            // Vnější glow
            ctx.strokeStyle = `rgba(80, 180, 255, ${0.25 * beamIntensity})`;
            ctx.lineWidth = 24;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(sx, sy);
            ctx.lineTo(ex, ey);
            ctx.stroke();

            // Střední vrstva
            const scanLine = (time * 12) % 1;
            const grad = ctx.createLinearGradient(sx, sy, ex, ey);
            grad.addColorStop(0, `rgba(150, 220, 255, ${0.9 * beamIntensity})`);
            grad.addColorStop(0.5, `rgba(100, 200, 255, ${0.95 * beamIntensity})`);
            grad.addColorStop(1, `rgba(80, 180, 255, ${0.7 * beamIntensity})`);
            ctx.strokeStyle = grad;
            ctx.lineWidth = 6 + laserCombo * 0.8;
            ctx.beginPath();
            ctx.moveTo(sx, sy);
            ctx.lineTo(ex, ey);
            ctx.stroke();

            // Jádro paprsku
            ctx.strokeStyle = `rgba(255, 255, 255, ${0.95})`;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(sx, sy);
            ctx.lineTo(ex, ey);
            ctx.stroke();

            // Jiskry na konci při zásahu
            if (laserTarget) {
                const sparkle = Math.sin(time * 25) * 0.5 + 0.5;
                ctx.fillStyle = `rgba(200, 240, 255, ${sparkle})`;
                ctx.beginPath();
                ctx.arc(ex, ey, 8, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = `rgba(255, 255, 255, ${sparkle * 0.8})`;
                ctx.beginPath();
                ctx.arc(ex, ey, 3, 0, Math.PI * 2);
                ctx.fill();
            }
        }

        // Energy Shield – hexagonální, vrstvený vizuál
        if (shieldActive && active['A3'] && active['A3'].timer > 0) {
            const sx = Camera.toScreenX(shipRef.worldX);
            const sy = Camera.toScreenY(shipRef.worldY);
            const pulse = Math.sin(time * 10) * 0.15 + 0.7;
            const r = 78;

            // Vnější měkký glow
            const grad = ctx.createRadialGradient(sx, sy, 0, sx, sy, r * 1.8);
            grad.addColorStop(0, `rgba(80, 255, 180, ${0.15 * pulse})`);
            grad.addColorStop(0.5, `rgba(60, 220, 150, ${0.08 * pulse})`);
            grad.addColorStop(1, 'rgba(40, 180, 120, 0)');
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(sx, sy, r * 1.8, 0, Math.PI * 2);
            ctx.fill();

            // Hexagon
            ctx.strokeStyle = `rgba(100, 255, 200, ${0.5 * pulse})`;
            ctx.lineWidth = 3;
            ctx.beginPath();
            for (let i = 0; i < 6; i++) {
                const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
                const x = sx + Math.cos(a) * r;
                const y = sy + Math.sin(a) * r;
                if (i === 0) ctx.moveTo(x, y);
                else ctx.lineTo(x, y);
            }
            ctx.closePath();
            ctx.stroke();

            // Vnitřní průhledná výplň
            ctx.fillStyle = `rgba(80, 255, 180, ${0.12 * pulse})`;
            ctx.fill();

            // Sekundární hex (menší)
            const r2 = r * 0.7;
            ctx.strokeStyle = `rgba(150, 255, 220, ${0.4 * pulse})`;
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            for (let i = 0; i < 6; i++) {
                const a = (i / 6) * Math.PI * 2 - Math.PI / 2 + time * 0.5;
                const x = sx + Math.cos(a) * r2;
                const y = sy + Math.sin(a) * r2;
                if (i === 0) ctx.moveTo(x, y);
                else ctx.lineTo(x, y);
            }
            ctx.closePath();
            ctx.stroke();
        }
    }

    function getAcquiredList() {
        return DEFS.filter(d => acquired[d.id] >= 0).map(d => ({
            ...d,
            rank: acquired[d.id],
            remainingCooldown: cooldowns[d.id],
            baseCooldown: d.cooldown,
            isActive: active[d.id] && active[d.id].timer > 0,
            activeTimer: (active[d.id] ? active[d.id].timer : 0),
            maxActiveTimer: (active[d.id] ? d.ranks[active[d.id].rank].duration : 1)
        }));
    }

    reset();

    function setRank(id, rank) {
        const def = DEFS.find(d => d.id === id);
        if (!def) return;
        const r = Math.max(-1, Math.min(2, rank - 1));
        acquired[def.id] = r;
        if (def.id === 'A5' && shipRef.stats) {
            shipRef.stats.dronesCount = r >= 0 ? (def.ranks[r].drones || 0) : 0;
        }
        console.log('[ABILITIES] Ship' + shipRef.id + ' setRank debug:', def.name, rank);
    }

    return {
        DEFS,
        acquired,
        cooldowns,
        reset,
        getAvailable,
        applyUpgrade,
        pickRandom,
        setRank,
        activate,
        update,
        draw,
        getAcquiredList,
        get shieldActive() { return shieldActive; },
        get timeWarpFactor() { return 1; },
    };
}

// Global instances — created properly in initGame, but need defaults for module loading
let Abilities = createAbilities({ id: 1, worldX: 0, worldY: 0, angle: 0, dead: false, stats: {} });
let Abilities2 = null;

console.log('[ABILITIES] Abilities module loaded (per-player, auto-activate, magnet)');
