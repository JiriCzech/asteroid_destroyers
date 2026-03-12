// =============================================================================
// crystal.js — Crystals: drop, collect, magnet, XP, level-up
// =============================================================================

const CrystalManager = (() => {
    const crystals = [];

    // XP / Level state
    let xpCurrent = 0;
    let level = 1;
    let xpThreshold = CONFIG.XP_BASE_THRESHOLD;
    let wallet = 0; // Shared crystal currency
    let totalUpgradesPurchased = 0; // Globální – každý nákup zvýší cenu u všech

    function nextThreshold(lvl) {
        return xpThreshold + lvl + 2;
    }

    function addCrystals(amount) {
        wallet += amount;
    }

    function spendCrystals(amount) {
        if (wallet >= amount) {
            wallet -= amount;
            return true;
        }
        return false;
    }

    // Cena dalšího nákupu – první = 1 krystal, pak roste u všech položek
    function getNextUpgradeCost() {
        const n = totalUpgradesPurchased;
        if (n === 0) return 1;
        return 1 + n + Math.floor(n * n / 3); // 1, 2, 4, 6, 9, 12, 16, 20, 25...
    }

    function incrementUpgradeCount() {
        totalUpgradesPurchased++;
    }

    function spawn(wx, wy, vx, vy, type) {
        const isRare = type === 'rare';
        const isTeam = type === 'team_upgrade';
        const size = isTeam ? 16 : (isRare ? 12 : 9);
        
        crystals.push({
            worldX: wx,
            worldY: wy,
            vx: vx || (Math.random() - 0.5) * 50,
            vy: vy || (Math.random() - 0.5) * 50,
            angle: Math.random() * Math.PI * 2,
            rotSpeed: 1 + Math.random() * 2,
            collectTimer: CONFIG.CRYSTAL_COLLECT_DELAY,
            collectible: false,
            size,
            pulse: Math.random() * Math.PI * 2,
            type: type || 'basic',
        });
    }

    function update(dt, time) {
        let collected = 0;
        let leveledUp = false;
        let teamUpgradeTriggered = false;

        for (let i = crystals.length - 1; i >= 0; i--) {
            const c = crystals[i];
            
            // Movement (for "shooting out" effect)
            if (!c.collectible) {
                c.worldX += c.vx * dt;
                c.worldY += c.vy * dt;
                c.vx *= Math.pow(0.9, dt * 60);
                c.vy *= Math.pow(0.9, dt * 60);
            }

            c.angle += c.rotSpeed * dt;
            c.pulse = time;

            // Collect timer
            if (!c.collectible) {
                c.collectTimer -= dt;
                if (c.collectTimer <= 0) {
                    c.collectible = true;
                }
            }

            if (c.collectible) {
                // Find nearest alive ship
                const ships = (typeof getAliveShips === 'function') ? getAliveShips() : [Ship];
                let nearestShip = null, nearestDist = Infinity;
                ships.forEach(s => {
                    const dx2 = s.worldX - c.worldX, dy2 = s.worldY - c.worldY;
                    const d = Math.sqrt(dx2 * dx2 + dy2 * dy2);
                    if (d < nearestDist) { nearestDist = d; nearestShip = s; }
                });

                if (nearestShip) {
                    const dx = nearestShip.worldX - c.worldX;
                    const dy = nearestShip.worldY - c.worldY;
                    const dist = nearestDist;

                    // Magnet attraction
                    const magnetR = nearestShip.stats.magnetRadius + (nearestShip.stats.magnetBonus || 0);
                    if (magnetR > 0 && dist < magnetR && dist > 0) {
                        const pull = 350 * (1 - dist / magnetR);
                        c.worldX += (dx / dist) * pull * dt;
                        c.worldY += (dy / dist) * pull * dt;
                    }

                    // Collect
                    if (dist < 30) {
                        crystals.splice(i, 1);
                        
                        if (c.type === 'team_upgrade') {
                            // Specialized global team reward! 
                            Audio.levelUp(); // Better sound for this
                            Particles.flash([255, 215, 0], 0.5);
                            teamUpgradeTriggered = true;
                            addCrystals(50); // Bonus money for team crystal
                        } else {
                            collected++;
                            const xpGain = c.type === 'rare' ? (CONFIG.XP_RARE || 5) : 1;
                            xpCurrent += xpGain;
                            addCrystals(xpGain); // Every XP point is also 1 Crystal Currency
                            
                            Audio.crystalCollect();
                            const sparkleColor = c.type === 'rare' ? [180, 80, 255] : [0, 255, 200];
                            Particles.createSparkle(c.worldX, c.worldY, 20, sparkleColor);
                        }

                        // Explosion from magnet
                        if (nearestShip.stats.magnetExplosion > 0) {
                            const expLevel = nearestShip.stats.magnetExplosion;
                            const radius = expLevel === 1 ? 120 : 250;
                            const damage = expLevel === 1 ? 1 : 2;
                            Particles.createExplosion(c.worldX, c.worldY, 30 * expLevel,
                                [150, 80, 255], [200, 150, 255], [2, 5], [radius / 2, radius], 0.4);

                            for (let j = AsteroidManager.asteroids.length - 1; j >= 0; j--) {
                                const ast = AsteroidManager.asteroids[j];
                                const adx = ast.worldX - c.worldX;
                                const ady = ast.worldY - c.worldY;
                                if (adx * adx + ady * ady < radius * radius) {
                                    AsteroidManager.damage(ast, damage);
                                }
                            }
                        }

                        if (xpCurrent >= xpThreshold) {
                            xpCurrent -= xpThreshold;
                            level++;
                            xpThreshold = nextThreshold(level);
                            leveledUp = true;
                            Audio.levelUp();
                            Particles.flash([100, 200, 255], 0.3);
                        }
                        continue;
                    }
                }
            }

            // Remove crystals too far from all ships
            const ships = (typeof getAliveShips === 'function') ? getAliveShips() : [Ship];
            let closestShipDist = Infinity;
            ships.forEach(s => {
                const dx2 = c.worldX - s.worldX, dy2 = c.worldY - s.worldY;
                const d = dx2 * dx2 + dy2 * dy2;
                if (d < closestShipDist) closestShipDist = d;
            });
            if (closestShipDist > CONFIG.WORLD_RADIUS * CONFIG.WORLD_RADIUS) {
                crystals.splice(i, 1);
            }
        }

        return { collected, leveledUp, teamUpgradeTriggered };
    }

    function draw(ctx, time) {
        crystals.forEach(c => {
            const sx = Camera.toScreenX(c.worldX);
            const sy = Camera.toScreenY(c.worldY);
            if (sx < -40 || sx > CONFIG.SCREEN_W + 40 || sy < -40 || sy > CONFIG.SCREEN_H + 40) return;

            const pulse = Math.sin(time * 5 + c.pulse * 2) * 0.2 + 0.8;
            const isRare = c.type === 'rare';
            const isTeam = c.type === 'team_upgrade';
            
            let colorMain = isRare ? `180, 80, 255` : `0, 255, 180`;
            let colorBright = isRare ? `220, 150, 255` : `150, 255, 230`;
            
            if (isTeam) {
                // Rainbow/Golden shift for team upgrades
                const hue = (time * 100) % 360;
                colorMain = `255, 215, 0`; // Gold base
                colorBright = `hsla(${hue}, 100%, 70%, 1)`;
            }

            ctx.save();
            ctx.translate(sx, sy);
            ctx.rotate(c.angle);

            // Layered Glow
            ctx.globalCompositeOperation = 'lighter';
            
            // Outer soft glow
            const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, c.size * 3 * pulse);
            grad.addColorStop(0, `rgba(${colorMain}, 0.4)`);
            grad.addColorStop(1, `rgba(${colorMain}, 0)`);
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(0, 0, c.size * 3 * pulse, 0, Math.PI * 2);
            ctx.fill();

            // Inner core glow
            ctx.fillStyle = `rgba(${colorBright}, ${0.6 * pulse})`;
            ctx.beginPath();
            drawDiamond(ctx, c.size * 1.5 * pulse);
            ctx.fill();

            // Main diamond shape
            ctx.globalCompositeOperation = 'source-over';
            const alpha = c.collectible ? 0.9 : 0.4;
            ctx.fillStyle = `rgba(${colorMain}, ${alpha})`;
            ctx.beginPath();
            drawDiamond(ctx, c.size);
            ctx.fill();

            // Sharp edge highlight
            ctx.strokeStyle = `rgba(${colorBright}, 0.9)`;
            ctx.lineWidth = 1.5;
            ctx.stroke();

            // Inner vertical glint
            ctx.strokeStyle = `rgba(255, 255, 255, ${0.4 * alpha})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(0, -c.size * 0.7);
            ctx.lineTo(0, c.size * 0.7);
            ctx.stroke();

            ctx.restore();
        });
    }

    function drawDiamond(ctx, size) {
        ctx.moveTo(0, -size * 1.4); // Top
        ctx.lineTo(size * 0.7, 0);  // Right
        ctx.lineTo(0, size * 1.4);  // Bottom
        ctx.lineTo(-size * 0.7, 0); // Left
        ctx.closePath();
    }

    function reset() {
        crystals.length = 0;
        xpCurrent = 0;
        level = 1;
        wallet = 0;
        totalUpgradesPurchased = 0;
        xpThreshold = CONFIG.XP_BASE_THRESHOLD;
        console.log('[CRYSTAL] Reset: level=1, wallet=0, threshold=' + xpThreshold);
    }

    function setLevel(lvl) {
        level = lvl;
        xpCurrent = 0;
        xpThreshold = CONFIG.XP_BASE_THRESHOLD;
        for (let i = 1; i < level; i++) {
            xpThreshold = nextThreshold(i + 1);
        }
        console.log('[CRYSTAL] SetLevel debug:', lvl, 'New threshold:', xpThreshold);
    }

    return {
        crystals,
        spawn,
        update,
        draw,
        reset,
        setLevel,
        addCrystals,
        spendCrystals,
        getNextUpgradeCost,
        incrementUpgradeCount,
        get xpCurrent() { return xpCurrent; },
        get xpThreshold() { return xpThreshold; },
        get level() { return level; },
        get wallet() { return wallet; },
        get totalUpgradesPurchased() { return totalUpgradesPurchased; },
    };
})();

console.log('[CRYSTAL] Crystal module loaded');
