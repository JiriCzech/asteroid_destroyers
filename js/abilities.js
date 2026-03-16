// ════════════════════════════════
// SYSTEM: Mechanics System
// FILE: js/abilities.js
// RESPONSIBLE FOR:
//   - Active abilities definition, ranks, cooldowns, and evolutions
//   - Triggering ability effects (projectiles, lasers, black holes)
// DEPENDS ON: Ship, ProjectileManager, AsteroidManager, Particles, Audio, CONFIG
// EXPOSES TO: All systems (Abilities, Abilities2, createAbilities)
// LAST MODIFIED: 2026-03-16
// ════════════════════════════════

function createAbilities(shipRef) {
    const DEFS = [
        // --- SAFE ---
        {
            id: 'A3', icon: '🛡️', name: 'Energy Shield', isAbility: true,
            color: [80, 255, 180], category: 'SAFE',
            cooldown: 14,
            evolutionPassive: 'SPEED', // Evolution requires Speed Lvl 5
            ranks: [
                { desc: 'Odrazí 1 ránu, malý dmg při nárazu', damage: 0.5 },
                { desc: '4s + odráží dmg', duration: 4, damage: 1 },
                { desc: '5s + shockwave při zničení', duration: 5, damage: 2, shockwave: true },
            ],
            evolution: { desc: 'Kinetický štít — náraz ničí asteroidy', name: 'Kinetic Shield' },
        },
        {
            id: 'A6', icon: '🧲', name: 'Magnet Ring', isAbility: true,
            color: [180, 80, 255], category: 'SAFE',
            cooldown: 0, // passive
            evolutionPassive: 'LUCK', // Evolution requires Luck Lvl 5
            ranks: [
                { desc: 'Přitahuje krystaly', magnetRadius: 150 },
                { desc: 'Větší dosah, rychlejší', magnetRadius: 280 },
                { desc: 'Crystal Surge — sběr krystalu = +fire rate', magnetRadius: 400, crystalSurge: true },
            ],
            evolution: { desc: 'Gravity Well — zpomaluje asteroidy', name: 'Gravity Well' },
        },
        // --- COMBO ---
        {
            id: 'A5', icon: '🛸', name: 'Drones', isAbility: true,
            color: [150, 220, 255], category: 'COMBO',
            cooldown: 0, // passive
            evolutionPassive: 'FIRE_RATE', // Evolution requires Fire Rate Lvl 5
            ranks: [
                { desc: '+1 dron', drones: 1 },
                { desc: '+2 droni', drones: 2 },
                { desc: '+3 droni, rychlejší střelba', drones: 3, fastFire: true },
            ],
            evolution: { desc: 'Drone Swarm — droni střílí lasery', name: 'Drone Swarm' },
        },
        {
            id: 'A2', icon: '⚡', name: 'Laser Beam', isAbility: true,
            color: [100, 200, 255], category: 'COMBO',
            cooldown: 8,
            evolutionPassive: 'COOLDOWN', // Evolution requires Cooldown Lvl 5
            ranks: [
                { desc: 'Burst paprsek (dmg 5)', duration: 0.3, damage: 5, length: 500, width: 20 },
                { desc: 'Silnější burst (dmg 10)', duration: 0.3, damage: 10, length: 650, width: 30 },
                { desc: 'Ultimátní burst (dmg 20)', duration: 0.4, damage: 20, length: 800, width: 45 },
            ],
            evolution: { desc: 'Rapid Beam — CD snížen na 3s', name: 'Rapid Beam', cooldownOverride: 3 },
        },
        // --- CHAOS ---
        {
            id: 'A7', icon: '☄️', name: 'Rocket Swarm', isAbility: true,
            color: [255, 120, 80], category: 'CHAOS',
            cooldown: 10,
            evolutionPassive: 'DAMAGE', // Evolution requires Damage Lvl 5
            ranks: [
                { desc: '2 naváděné rakety', count: 2 },
                { desc: '4 naváděné rakety', count: 4 },
                { desc: '6 naváděných raket', count: 6 },
            ],
            evolution: { desc: 'Cluster Demolition — rakety se rozprsknou', name: 'Cluster Demolition' },
        },
        {
            id: 'A1', icon: '🌟', name: 'Nova Burst', isAbility: true,
            color: [255, 220, 80], category: 'CHAOS',
            cooldown: 9,
            evolutionPassive: 'COOLDOWN', // Evolution requires Cooldown Lvl 5
            ranks: [
                { desc: '12 proj. spirála, pushback', projCount: 12, damage: 1, spiral: true },
                { desc: '14 proj. +dmg', projCount: 14, damage: 2, spiral: true },
                { desc: '16 proj. průchozí, ničí střední', projCount: 16, damage: 3, piercing: true, spiral: true },
            ],
            evolution: { desc: 'Chain Reaction — zničené asteroidy explodují', name: 'Chain Reaction' },
        },
        {
            id: 'A8', icon: '🌀', name: 'Black Hole', isAbility: true,
            color: [60, 0, 120], category: 'CHAOS',
            cooldown: 10,
            evolutionPassive: 'LUCK', // Evolution requires Luck Lvl 5
            ranks: [
                { desc: 'Singularita 4s (1 díra)', duration: 4, pullRadius: 300, pullForce: 120, damage: 1, multiSpawn: 1 },
                { desc: 'Větší pull, 5s (2 díry)', duration: 5, pullRadius: 400, pullForce: 200, damage: 2, multiSpawn: 2 },
                { desc: 'Event Horizon — ničí malé (3 díry)', duration: 5, pullRadius: 500, pullForce: 300, damage: 3, instantKillSmall: true, multiSpawn: 3 },
            ],
            evolution: { desc: 'Void Collapse — exploze při zániku', name: 'Void Collapse' },
        },
        {
            id: 'A9', icon: '🔫', name: 'Twin Blaster', isAbility: true,
            color: [200, 255, 100], category: 'COMBO',
            cooldown: 0, // passive
            evolutionPassive: 'DAMAGE', // Evolution requires Damage Lvl 5
            ranks: [
                { desc: 'Double shot', baseWeaponRank: 1 },
                { desc: 'Double shot + piercing', baseWeaponRank: 2 },
                { desc: 'Trojitá střela + spread', baseWeaponRank: 3 },
            ],
            evolution: { desc: 'Explosive Payload — náboje vybuchují', name: 'Explosive Payload' },
        },
    ];

    const acquired = {};
    const cooldowns = {};
    const active = {};
    const evolved = {}; // track which abilities have evolved
    const unlocked = {}; // track if evolution is unlocked to be selected

    let shieldActive = false;
    let laserDamageTimer = 0;
    let laserTarget = null;
    let laserCombo = 0;
    let shieldPulseTimer = 0;

    // Black Hole state
    let blackHoles = []; // { worldX, worldY, timer, maxTimer, rank, isEvolved }

    // Crystal Surge state (Magnet L3)
    let crystalSurgeTimer = 0;
    let crystalSurgeStacks = 0;

    function reset() {
        DEFS.forEach(d => {
            acquired[d.id] = -1;
            cooldowns[d.id] = 0;
            active[d.id] = null;
            evolved[d.id] = false;
            unlocked[d.id] = false; // track if evolution is unlocked to be selected
        });
        if (shipRef.stats) shipRef.stats.dronesCount = 0;
        shieldActive = false;
        laserDamageTimer = 0;
        laserTarget = null;
        laserCombo = 0;
        shieldPulseTimer = 0;
        blackHoles = [];
        crystalSurgeTimer = 0;
        crystalSurgeStacks = 0;
        console.log('[ABILITIES] Reset all abilities for Ship' + shipRef.id);
    }

    // Check if an ability has evolved
    function checkEvolution(def) {
        if (evolved[def.id]) return true;
        if (unlocked[def.id]) return false; // Already unlocked for picking, but not picked yet
        if (!def.evolutionPassive || !def.evolution) return false;
        
        const rank = acquired[def.id];
        if (rank < 2) return false; // need rank 3 (index 2)
        
        const upgInst = shipRef.id === 1 ? Upgrades : Upgrades2;
        if (!upgInst) return false;
        const passiveLv = upgInst.getLevel(def.evolutionPassive);
        if (passiveLv >= 5) {
            unlocked[def.id] = true;
            console.log(`[ABILITIES] Ship${shipRef.id} UNLOCKED EVOLUTION: ${def.name} → ${def.evolution.name}`);
            return false; // Just unlocked, not yet evolved
        }
        return false;
    }

    function isEvolved(id) {
        return !!evolved[id];
    }

    function getEffectiveCooldown(def) {
        let cd = def.cooldown;
        // Evolution override
        if (isEvolved(def.id) && def.evolution.cooldownOverride !== undefined) {
            cd = def.evolution.cooldownOverride;
        }
        // Cooldown passive reduction
        const reduction = shipRef.stats ? (shipRef.stats.cooldownReduction || 0) : 0;
        cd = cd * (1.0 - reduction);
        return Math.max(cd, 0.5); // minimum 0.5s
    }

    function getAvailable() {
        const available = [];
        DEFS.forEach(def => {
            const rank = acquired[def.id] !== undefined ? acquired[def.id] : -1;
            const nextRank = rank + 1;
            
            // Check for evolution first
            if (unlocked[def.id] && !evolved[def.id]) {
                available.push({
                    ...def,
                    currentRank: rank,
                    nextRank: rank + 1,
                    rankRoman: '★',
                    desc: def.evolution.desc,
                    isAbility: true,
                    isEvolution: true, // Special flag for UI
                    name: def.evolution.name,
                });
            } else if (nextRank < 3) {
                available.push({
                    ...def,
                    currentRank: rank,
                    nextRank,
                    rankRoman: ['I', 'II', 'III'][nextRank],
                    desc: def.ranks[nextRank].desc,
                    isAbility: true,
                    isEvolution: false,
                });
            }
        });
        return available;
    }

    function applyUpgrade(card) {
        const isStr = typeof card === 'string';
        const searchId = isStr ? card : card.id;
        const def = DEFS.find(d => d.id === searchId);
        if (!def) return;
        
        if (!isStr && card.isEvolution) {
            evolved[def.id] = true;
            unlocked[def.id] = false;
            console.log(`[ABILITIES] Ship${shipRef.id} applied EVOLUTION: ${def.evolution.name}`);
            Particles.flash(def.color, 0.5);
            Audio.upgrade();
            if (def.cooldown === 0) {
               // Re-apply passives if needed, e.g. for Twin Blaster
               if (def.id === 'A9' && shipRef.stats) {
                   shipRef.stats.baseWeaponRank = def.ranks[acquired[def.id]].baseWeaponRank; // Make sure the passive gets reapplied 
               }
            }
            return;
        }

        acquired[def.id] = (acquired[def.id] != null ? acquired[def.id] : -1) + 1;
        cooldowns[def.id] = def.cooldown || 0;

        // Passive abilities: apply immediately
        if (def.id === 'A5') {
            const rankData = def.ranks[acquired[def.id]];
            if (shipRef.stats) shipRef.stats.dronesCount = rankData.drones || 0;
        }
        if (def.id === 'A6') {
            const rankData = def.ranks[acquired[def.id]];
            if (shipRef.stats) {
                shipRef.stats.magnetRadius = rankData.magnetRadius || 0;
            }
        }
        if (def.id === 'A9') {
            const rankData = def.ranks[acquired[def.id]];
            if (shipRef.stats) {
                shipRef.stats.baseWeaponRank = rankData.baseWeaponRank || 0;
            }
        }

        console.log('[ABILITIES] Ship' + shipRef.id + ' Upgraded:', def.name, 'to Rank', ['I', 'II', 'III'][acquired[def.id]]);
        
        // Immediate activation for active abilities (not passive)
        if (def.cooldown > 0) {
            cooldowns[def.id] = 0;
            activate(def.id);
        }
        
        checkEvolution(def);
    }

    function pickRandom(count) {
        let available = getAvailable();
        if (available.length === 0) return [];

        // Group available abilities
        const ownedIds = Object.keys(acquired).filter(id => acquired[id] >= 0);
        const ownedCategories = new Set(ownedIds.map(id => DEFS.find(d => d.id === id)?.category).filter(Boolean));

        const evos = available.filter(a => a.isEvolution);
        const safeCandidates = available.filter(a => !a.isEvolution && acquired[a.id] >= 0);
        const buildCandidates = available.filter(a => !a.isEvolution && acquired[a.id] === undefined && ownedCategories.has(a.category));
        const chaosCandidates = available.filter(a => !a.isEvolution && acquired[a.id] === undefined && !ownedCategories.has(a.category));

        // Shuffle helper
        const shuffle = (array) => {
            for (let i = array.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [array[i], array[j]] = [array[j], array[i]];
            }
            return array;
        };

        shuffle(safeCandidates);
        shuffle(buildCandidates);
        shuffle(chaosCandidates);

        const picked = [];

        // Helper to pick from a list and remove from available
        const tryPick = (list) => {
            if (list.length > 0) {
                const item = list.shift();
                picked.push(item);
                available = available.filter(a => a.id !== item.id);
                return true;
            }
            return false;
        };

        // 1. SAFE (Regular upgrade)
        tryPick(safeCandidates);

        // 2. BUILD
        if (picked.length < count) tryPick(buildCandidates);

        // 3. CHAOS
        if (picked.length < count) tryPick(chaosCandidates);

        // Fill remaining slots up to 'count' with non-evolution cards
        shuffle(available);
        const nonEvos = available.filter(a => !a.isEvolution);
        while (picked.length < count && nonEvos.length > 0) {
            const nextBase = nonEvos.shift();
            picked.push(nextBase);
            available = available.filter(a => a.id !== nextBase.id);
        }

        // 4. EVOLUTION (Extra 4th slot, only if available, placed at the end)
        if (evos.length > 0) {
            shuffle(evos);
            picked.push(evos[0]);
        }

        return picked;
    }

    function activate(id) {
        const def = DEFS.find(d => d.id === id);
        if (!def) return false;
        if (def.cooldown === 0) return false; // passive abilities like A5, A6, A9 cannot be activated
        const rank = acquired[id];
        if (rank < 0) return false;
        if (cooldowns[id] > 0) return false;

        const rankData = def.ranks[rank];
        const evo = isEvolved(id);
        const effectiveCd = getEffectiveCooldown(def);
        cooldowns[id] = effectiveCd;
        
        Audio.abilityActivate();
        Input.vibrate(0.5, 0.2, 0.2);
        console.log('[ABILITIES] Ship' + shipRef.id + ' ACTIVATED:', def.name, (evo ? '(EVOLVED)' : ''), 'Rank', ['I', 'II', 'III'][rank]);

        // Ability Echo: for instant abilities, 20% chance to fire twice
        let shouldEcho = false;
        if (shipRef.stats && shipRef.stats.abilityEcho) {
            const isDuration = (id === 'A3' || id === 'A2' || id === 'A8'); // shield, laser, black hole
            if (!isDuration && Math.random() < 0.2) {
                shouldEcho = true;
            }
        }

        // Duration extension for Ability Echo on duration abilities
        let durationMult = 1.0;
        if (shipRef.stats && shipRef.stats.abilityEcho) {
            const isDuration = (id === 'A3' || id === 'A2' || id === 'A8');
            if (isDuration) {
                durationMult = 2.0;
            }
        }

        switch (id) {
            case 'A1': { // Nova Burst
                const spiralOffset = (rankData.spiral ? Math.PI / rankData.projCount : 0);
                for (let i = 0; i < rankData.projCount; i++) {
                    const angle = (i / rankData.projCount) * Math.PI * 2 + spiralOffset;
                    ProjectileManager.spawnProjectile(
                        shipRef.worldX, shipRef.worldY, angle,
                        CONFIG.PROJECTILE_SPEED * 0.9, 0, rankData.piercing ? 1 : 0, false, 1.2, rankData.damage
                    );
                }
                // Pushback asteroids
                AsteroidManager.asteroids.forEach(ast => {
                    const dx = ast.worldX - shipRef.worldX;
                    const dy = ast.worldY - shipRef.worldY;
                    const dist = Math.sqrt(dx * dx + dy * dy);
                    if (dist < 250 && dist > 0) {
                        const force = (1 - dist / 250) * 400;
                        ast.vx += (dx / dist) * force;
                        ast.vy += (dy / dist) * force;
                    }
                });
                // Chain Reaction evolution: mark for chain explosion logic
                if (evo) {
                    // Tag projectiles as chain reaction
                    const lastN = rankData.projCount;
                    const projs = ProjectileManager.projectiles;
                    for (let i = Math.max(0, projs.length - lastN); i < projs.length; i++) {
                        projs[i].chainReaction = true;
                    }
                }
                Particles.flash([255, 230, 100], 0.25);
                Particles.createExplosion(shipRef.worldX, shipRef.worldY, 40,
                    [255, 255, 150], [255, 180, 50], [2, 5], [120, 350], 0.35);
                break;
            }

            case 'A2': { // Laser Beam
                const dur = rankData.duration * durationMult;
                active[id] = { timer: dur, rank, duration: dur };
                const beamAngle = shipRef.angle;
                const beamLength = rankData.length;
                const beamDamage = rankData.damage;
                
                const hitAsteroids = new Set();
                const hitsToProcess = [];
                for (let t = 0; t < beamLength; t += 10) {
                    const bx = shipRef.worldX + Math.cos(beamAngle) * t;
                    const by = shipRef.worldY + Math.sin(beamAngle) * t;
                    
                    for (let j = AsteroidManager.asteroids.length - 1; j >= 0; j--) {
                        const ast = AsteroidManager.asteroids[j];
                        if (!ast) continue; // Guard if asteroid was destroyed earlier in the frame
                        if (hitAsteroids.has(ast)) continue;
                        
                        if (AsteroidManager.circleHit(ast, bx, by, 25)) {
                            hitAsteroids.add(ast);
                            hitsToProcess.push(ast);
                        }
                    }
                }
                
                // Process hits outside of the asteroid iteration loop to avoid skipping newly spawned fragments
                hitsToProcess.forEach(ast => {
                    if (AsteroidManager.damage(ast, beamDamage)) {
                        shipRef.extraScore = (shipRef.extraScore || 0) + ast.score;
                    }
                });
                
                Particles.flash([100, 200, 255], 0.3);
                break;
            }

            case 'A3': { // Energy Shield
                const dur = rankData.duration * durationMult;
                active[id] = { timer: dur, rank, duration: dur };
                shieldActive = true;
                Particles.flash([80, 255, 180], 0.2);
                break;
            }

            case 'A7': { // Rocket Swarm
                const clusterMode = evo; // Cluster Demolition
                for (let i = 0; i < rankData.count; i++) {
                    const spread = (i - (rankData.count - 1) / 2) * 0.5 + (Math.random() * 0.2 - 0.1);
                    const angle = shipRef.angle + spread;
                    ProjectileManager.spawnRocket(
                        shipRef.worldX, shipRef.worldY, angle,
                        CONFIG.PROJECTILE_SPEED * 0.6, true, clusterMode
                    );
                }
                Particles.createExplosion(shipRef.worldX, shipRef.worldY, 15,
                    [255, 150, 80], [255, 80, 40], [1, 3], [40, 120], 0.2);
                break;
            }

            case 'A8': { // Black Hole
                const dur = rankData.duration * durationMult;
                const spawnCount = rankData.multiSpawn + (evo ? 1 : 0); // Evolution adds 1 more hole
                const spawnDist = 200;
                
                for (let i = 0; i < spawnCount; i++) {
                    const angleOffset = (Math.PI * 2 / spawnCount) * i;
                    const bhX = shipRef.worldX + Math.cos(shipRef.angle + angleOffset) * spawnDist;
                    const bhY = shipRef.worldY + Math.sin(shipRef.angle + angleOffset) * spawnDist;
                    
                    blackHoles.push({
                        worldX: bhX,
                        worldY: bhY,
                        timer: dur,
                        maxTimer: dur,
                        rank: rank,
                        pullRadius: rankData.pullRadius,
                        pullForce: rankData.pullForce,
                        damage: rankData.damage,
                        instantKillSmall: rankData.instantKillSmall || false,
                        isEvolved: evo,
                    });
                    Particles.createExplosion(bhX, bhY, 30, [100, 0, 200], [50, 0, 100], [2, 5], [50, 150], 0.5);
                    console.log(`[ABILITIES] Black Hole spawned at (${Math.round(bhX)}, ${Math.round(bhY)})`);
                }
                Particles.flash([80, 0, 180], 0.3);
                break;
            }
        }

        // Ability Echo: fire again for instant abilities
        if (shouldEcho) {
            console.log(`[ABILITIES] Ship${shipRef.id} ABILITY ECHO triggered for ${def.name}!`);
            Particles.flash([100, 200, 255], 0.15);
            // Re-run activation logic (without echo to prevent infinite loop)
            const savedEcho = shipRef.stats.abilityEcho;
            shipRef.stats.abilityEcho = false;
            cooldowns[id] = 0;
            activate(id);
            shipRef.stats.abilityEcho = savedEcho;
        }

        return true;
    }

    function update(dt) {
        let scoreGained = 0;
        const realDt = dt;

        // Check evolutions each frame
        DEFS.forEach(def => checkEvolution(def));

        // Update cooldowns
        DEFS.forEach(def => {
            if (cooldowns[def.id] > 0) {
                cooldowns[def.id] = Math.max(0, cooldowns[def.id] - realDt);
            }
        });

        // AUTO-ACTIVATE: fire abilities when cooldown reaches 0
        DEFS.forEach(def => {
            if (def.id === 'A5' || def.id === 'A6' || def.id === 'A9') return; // passive
            if (acquired[def.id] >= 0 && cooldowns[def.id] <= 0 && !shipRef.dead) {
                if (active[def.id] && active[def.id].timer > 0) return;
                activate(def.id);
            }
        });

        // --- Magnet Ring (A6) passive: Gravity Well evolution ---
        if (acquired['A6'] >= 0) {
            const magRankData = DEFS.find(d => d.id === 'A6').ranks[acquired['A6']];
            // Update ship magnet radius
            if (shipRef.stats) {
                shipRef.stats.magnetRadius = magRankData.magnetRadius || 0;
            }
            // Gravity Well evolution: slow nearby asteroids
            if (isEvolved('A6')) {
                const gravRadius = (magRankData.magnetRadius || 200) * 0.8;
                AsteroidManager.asteroids.forEach(ast => {
                    const dx = ast.worldX - shipRef.worldX;
                    const dy = ast.worldY - shipRef.worldY;
                    const dist = Math.sqrt(dx * dx + dy * dy);
                    if (dist < gravRadius && dist > 30) {
                        // Slow asteroids: reduce velocity gently
                        ast.vx *= (1 - 0.5 * realDt);
                        ast.vy *= (1 - 0.5 * realDt);
                        // Pull asteroids towards each other slightly
                        const pullStr = 30 * realDt * (1 - dist / gravRadius);
                        ast.vx -= (dx / dist) * pullStr;
                        ast.vy -= (dy / dist) * pullStr;
                    }
                });
            }

            // Crystal Surge (L3): track fire rate buffs
            if (magRankData.crystalSurge) {
                if (crystalSurgeTimer > 0) {
                    crystalSurgeTimer -= realDt;
                    if (crystalSurgeTimer <= 0) {
                        crystalSurgeStacks = 0;
                    }
                }
            }
        }

        // --- Laser Beam visualization timer ---
        if (active['A2'] && active['A2'].timer > 0) {
            active['A2'].timer -= realDt;
            if (active['A2'].timer <= 0) active['A2'] = null;
        }

        // --- Energy Shield ---
        if (active['A3'] && active['A3'].timer > 0) {
            active['A3'].timer -= realDt;
            shieldPulseTimer += realDt;
            
            if (shipRef.extraScore) {
                scoreGained += shipRef.extraScore;
                shipRef.extraScore = 0;
            }
            const shieldDef = DEFS.find(d => d.id === 'A3');
            const rankData = shieldDef.ranks[active['A3'].rank];
            const evo = isEvolved('A3');
            let doDamage = shieldPulseTimer > 0.5;
            if (doDamage) shieldPulseTimer = 0;

            AsteroidManager.asteroids.forEach(ast => {
                const dx = ast.worldX - shipRef.worldX;
                const dy = ast.worldY - shipRef.worldY;
                const dist = Math.sqrt(dx * dx + dy * dy);
                if (dist < 80 && dist > 0) {
                    const nx = dx / dist, ny = dy / dist;
                    
                    // Kinetic Shield evolution: damage based on ship speed
                    if (evo) {
                        const shipSpeed = Math.sqrt(shipRef.vx * shipRef.vx + shipRef.vy * shipRef.vy);
                        const kineticDmg = Math.max(1, Math.floor(shipSpeed / 100));
                        if (doDamage) {
                            if (AsteroidManager.damage(ast, kineticDmg, ast.worldX, ast.worldY)) {
                                scoreGained += ast.score;
                            }
                        }
                    }

                    ast.vx = nx * 300;
                    ast.vy = ny * 300;
                    if (doDamage && rankData.damage > 0 && !evo) {
                        if (AsteroidManager.damage(ast, rankData.damage, ast.worldX, ast.worldY)) {
                            scoreGained += ast.score;
                        }
                    } else if (dist < 80) {
                        Particles.createSparkle(ast.worldX, ast.worldY, 2, [80, 255, 180]);
                    }
                }
            });

            if (active['A3'].timer <= 0) {
                // Shockwave on shield expiring (L3)
                if (rankData.shockwave) {
                    const shockRadius = 180;
                    Particles.createExplosion(shipRef.worldX, shipRef.worldY, 60,
                        [80, 255, 180], [40, 200, 140], [2, 6], [80, shockRadius], 0.6);
                    AsteroidManager.asteroids.forEach(ast => {
                        const dx = ast.worldX - shipRef.worldX;
                        const dy = ast.worldY - shipRef.worldY;
                        const dist = Math.sqrt(dx * dx + dy * dy);
                        if (dist < shockRadius && dist > 0) {
                            const nx = dx / dist, ny = dy / dist;
                            ast.vx += nx * 500;
                            ast.vy += ny * 500;
                            AsteroidManager.damage(ast, 2, ast.worldX, ast.worldY);
                        }
                    });
                    Camera.shake(8, 0.3);
                    Audio.explosion();
                }
                active['A3'] = null;
                shieldActive = false;
            }
        }

        // --- Black Holes ---
        for (let i = blackHoles.length - 1; i >= 0; i--) {
            const bh = blackHoles[i];
            bh.timer -= realDt;

            // Pull asteroids in
            for (let j = AsteroidManager.asteroids.length - 1; j >= 0; j--) {
                const ast = AsteroidManager.asteroids[j];
                const dx = bh.worldX - ast.worldX;
                const dy = bh.worldY - ast.worldY;
                const dist = Math.sqrt(dx * dx + dy * dy);

                if (dist < bh.pullRadius && dist > 10) {
                    const strength = bh.pullForce * (1 - dist / bh.pullRadius) * realDt;
                    ast.vx += (dx / dist) * strength;
                    ast.vy += (dy / dist) * strength;

                    // Event Horizon (L3): instant kill small asteroids at center
                    if (bh.instantKillSmall && dist < 40 && (ast.type === 'small' || ast.type === 'medium')) {
                        if (AsteroidManager.damage(ast, 999, bh.worldX, bh.worldY)) {
                            scoreGained += ast.score;
                        }
                    }

                    // Contact damage
                    if (dist < 50) {
                        if (AsteroidManager.damage(ast, bh.damage * realDt * 3, bh.worldX, bh.worldY)) {
                            scoreGained += ast.score;
                        }
                    }
                }
            }

            // Particles
            if (Math.random() < 0.4) {
                const angle = Math.random() * Math.PI * 2;
                const r = 20 + Math.random() * 30;
                Particles.createSparkle(
                    bh.worldX + Math.cos(angle) * r,
                    bh.worldY + Math.sin(angle) * r,
                    2, [80, 0, 180]
                );
            }

            // Void Collapse: explosion when Black Hole expires
            if (bh.timer <= 0) {
                if (bh.isEvolved) {
                    const collapseRadius = bh.pullRadius * 0.7;
                    Particles.createExplosion(bh.worldX, bh.worldY, 80,
                        [150, 0, 255], [255, 50, 100], [2, 6], [100, collapseRadius], 1.0);
                    Particles.flash([100, 0, 200], 0.3);
                    Camera.shake(12, 0.5);
                    Audio.explosion();
                    
                    // Damage nearby asteroids
                    for (let j = AsteroidManager.asteroids.length - 1; j >= 0; j--) {
                        const ast = AsteroidManager.asteroids[j];
                        const dx = ast.worldX - bh.worldX;
                        const dy = ast.worldY - bh.worldY;
                        if (dx * dx + dy * dy < collapseRadius * collapseRadius) {
                            // Push outward
                            const dist = Math.sqrt(dx * dx + dy * dy);
                            if (dist > 0) {
                                ast.vx += (dx / dist) * 400;
                                ast.vy += (dy / dist) * 400;
                            }
                            AsteroidManager.damage(ast, 5, bh.worldX, bh.worldY);
                        }
                    }
                } else {
                    Particles.createExplosion(bh.worldX, bh.worldY, 20,
                        [80, 0, 180], [40, 0, 90], [1, 3], [30, 80], 0.5);
                }
                blackHoles.splice(i, 1);
            }
        }

        return { scoreGained, timeWarpFactor: 1 };
    }

    function draw(ctx, time) {
        // Laser beam
        if (active['A2'] && active['A2'].timer > 0) {
            const angle = shipRef.angle;
            const rankData = DEFS.find(d => d.id === 'A2').ranks[active['A2'].rank];
            const length = rankData.length || 500;
            const sx = Camera.toScreenX(shipRef.worldX);
            const sy = Camera.toScreenY(shipRef.worldY);
            
            const ex = sx + Math.cos(angle) * length;
            const ey = sy + Math.sin(angle) * length;

            const progress = active['A2'].timer / active['A2'].duration;
            const beamIntensity = Math.pow(progress, 0.5);
            const beamWidth = (rankData.width || 25) * (0.5 + progress * 0.5);

            ctx.strokeStyle = `rgba(100, 220, 255, ${0.4 * beamIntensity})`;
            ctx.lineWidth = beamWidth * 1.5;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(sx, sy);
            ctx.lineTo(ex, ey);
            ctx.stroke();

            ctx.strokeStyle = `rgba(200, 240, 255, ${0.8 * beamIntensity})`;
            ctx.lineWidth = beamWidth * 0.5;
            ctx.beginPath();
            ctx.moveTo(sx, sy);
            ctx.lineTo(ex, ey);
            ctx.stroke();

            ctx.strokeStyle = `rgba(255, 255, 255, ${1.0 * beamIntensity})`;
            ctx.lineWidth = beamWidth * 0.15;
            ctx.beginPath();
            ctx.moveTo(sx, sy);
            ctx.lineTo(ex, ey);
            ctx.stroke();
        }

        // Energy Shield
        if (shieldActive && active['A3'] && active['A3'].timer > 0) {
            const sx = Camera.toScreenX(shipRef.worldX);
            const sy = Camera.toScreenY(shipRef.worldY);
            const pulse = Math.sin(time * 10) * 0.15 + 0.7;
            const r = 78;
            const evo = isEvolved('A3');
            const shieldColor = evo ? [255, 180, 50] : [80, 255, 180]; // gold for kinetic

            const grad = ctx.createRadialGradient(sx, sy, 0, sx, sy, r * 1.8);
            grad.addColorStop(0, `rgba(${shieldColor[0]}, ${shieldColor[1]}, ${shieldColor[2]}, ${0.15 * pulse})`);
            grad.addColorStop(0.5, `rgba(${shieldColor[0]}, ${shieldColor[1]}, ${shieldColor[2]}, ${0.08 * pulse})`);
            grad.addColorStop(1, `rgba(${shieldColor[0]}, ${shieldColor[1]}, ${shieldColor[2]}, 0)`);
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(sx, sy, r * 1.8, 0, Math.PI * 2);
            ctx.fill();

            ctx.strokeStyle = `rgba(${shieldColor[0]+20}, ${shieldColor[1]}, ${shieldColor[2]+20}, ${0.5 * pulse})`;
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

            ctx.fillStyle = `rgba(${shieldColor[0]}, ${shieldColor[1]}, ${shieldColor[2]}, ${0.12 * pulse})`;
            ctx.fill();

            const r2 = r * 0.7;
            ctx.strokeStyle = `rgba(${shieldColor[0]+50}, ${shieldColor[1]}, ${shieldColor[2]+50}, ${0.4 * pulse})`;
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

        // Magnet Ring visual (Gravity Well evolution)
        if (acquired['A6'] >= 0 && isEvolved('A6')) {
            const sx = Camera.toScreenX(shipRef.worldX);
            const sy = Camera.toScreenY(shipRef.worldY);
            const magRankData = DEFS.find(d => d.id === 'A6').ranks[acquired['A6']];
            const gravR = (magRankData.magnetRadius || 200) * 0.8;
            const pulse = Math.sin(time * 3) * 0.15 + 0.3;
            
            ctx.save();
            ctx.strokeStyle = `rgba(180, 80, 255, ${pulse})`;
            ctx.lineWidth = 1.5;
            ctx.setLineDash([6, 6]);
            ctx.beginPath();
            ctx.arc(sx, sy, gravR * 0.5, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
        }

        // Black Holes
        blackHoles.forEach(bh => {
            const sx = Camera.toScreenX(bh.worldX);
            const sy = Camera.toScreenY(bh.worldY);
            const progress = bh.timer / bh.maxTimer;
            const size = 25 + (1 - progress) * 15; // grows slightly as it ages

            // Outer distortion ring
            const ringGrad = ctx.createRadialGradient(sx, sy, size * 0.3, sx, sy, bh.pullRadius * 0.4);
            ringGrad.addColorStop(0, `rgba(60, 0, 120, 0)`);
            ringGrad.addColorStop(0.6, `rgba(100, 0, 200, ${0.15 * progress})`);
            ringGrad.addColorStop(1, `rgba(60, 0, 120, 0)`);
            ctx.fillStyle = ringGrad;
            ctx.beginPath();
            ctx.arc(sx, sy, bh.pullRadius * 0.4, 0, Math.PI * 2);
            ctx.fill();

            // Core void (black)
            const coreGrad = ctx.createRadialGradient(sx, sy, 0, sx, sy, size);
            coreGrad.addColorStop(0, `rgba(0, 0, 0, 0.95)`);
            coreGrad.addColorStop(0.7, `rgba(20, 0, 50, 0.8)`);
            coreGrad.addColorStop(1, `rgba(80, 0, 180, 0)`);
            ctx.fillStyle = coreGrad;
            ctx.beginPath();
            ctx.arc(sx, sy, size, 0, Math.PI * 2);
            ctx.fill();

            // Event Horizon ring
            const ringPulse = Math.sin(time * 8) * 0.3 + 0.7;
            ctx.strokeStyle = `rgba(150, 50, 255, ${0.6 * ringPulse * progress})`;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(sx, sy, size * 1.2, 0, Math.PI * 2);
            ctx.stroke();

            // Swirling particles
            for (let p = 0; p < 3; p++) {
                const angle = time * (3 + p) + (p * Math.PI * 2 / 3);
                const orbitR = size * (0.8 + Math.sin(time * 5 + p) * 0.3);
                const px = sx + Math.cos(angle) * orbitR;
                const py = sy + Math.sin(angle) * orbitR;
                ctx.fillStyle = `rgba(200, 100, 255, ${0.7 * progress})`;
                ctx.beginPath();
                ctx.arc(px, py, 2, 0, Math.PI * 2);
                ctx.fill();
            }
        });
    }

    function breakShield() {
        if (!shieldActive) return;
        shieldActive = false;
        active['A3'] = null;
        Audio.explosion();
        Particles.createExplosion(shipRef.worldX, shipRef.worldY, 30, [80, 255, 180], [40, 200, 140], [2, 5], [60, 150], 0.7);
        Particles.flash([80, 255, 180], 0.4);
        console.log(`[ABILITIES] Ship${shipRef.id} Energy Shield BROKEN by massive impact!`);
    }

    // Called from crystal.js when crystals are collected (for Crystal Surge)
    function onCrystalCollected() {
        if (acquired['A6'] >= 2) { // L3 Magnet
            const magRankData = DEFS.find(d => d.id === 'A6').ranks[acquired['A6']];
            if (magRankData.crystalSurge) {
                crystalSurgeStacks = Math.min(crystalSurgeStacks + 1, 20);
                crystalSurgeTimer = 2.0;
            }
        }
    }

    function getCrystalSurgeBonus() {
        return crystalSurgeStacks * 0.01; // +1% fire rate per stack
    }

    function getAcquiredList() {
        return DEFS.filter(d => acquired[d.id] >= 0).map(d => ({
            ...d,
            rank: acquired[d.id],
            remainingCooldown: cooldowns[d.id],
            baseCooldown: getEffectiveCooldown(d),
            isActive: active[d.id] && active[d.id].timer > 0,
            activeTimer: (active[d.id] ? active[d.id].timer : 0),
            maxActiveTimer: (active[d.id] ? (active[d.id].duration || d.ranks[active[d.id].rank].duration || 1) : 1),
            isEvolved: isEvolved(d.id),
            evolutionName: d.evolution ? d.evolution.name : '',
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
        if (def.id === 'A6' && shipRef.stats && r >= 0) {
            shipRef.stats.magnetRadius = def.ranks[r].magnetRadius || 0;
        }
        if (def.id === 'A9' && shipRef.stats && r >= 0) {
            shipRef.stats.baseWeaponRank = def.ranks[r].baseWeaponRank || 0;
        }
        console.log('[ABILITIES] Ship' + shipRef.id + ' setRank debug:', def.name, rank);
    }

    function getAcquiredSummary() {
        const summary = [];
        DEFS.forEach(def => {
            const rank = acquired[def.id];
            if (rank >= 0) {
                const isEvo = evolved[def.id];
                summary.push({
                    id: def.id,
                    name: isEvo ? def.evolution.name : def.name,
                    icon: def.icon,
                    rankRoman: isEvo ? '★' : ['I', 'II', 'III'][rank],
                    color: def.color
                });
            }
        });
        return summary;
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
        breakShield,
        getAcquiredList,
        onCrystalCollected,
        getCrystalSurgeBonus,
        isEvolved,
        getAcquiredSummary,
        get shieldActive() { return shieldActive; },
        get timeWarpFactor() { return 1; },
        get blackHoles() { return blackHoles; },
    };
}

// Global instances
let Abilities = createAbilities({ id: 1, worldX: 0, worldY: 0, angle: 0, dead: false, stats: {}, vx: 0, vy: 0 });
let Abilities2 = null;

console.log('[ABILITIES] Abilities module loaded (7 abilities with evolutions)');
