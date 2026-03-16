// =============================================================================
// crystal.js — Crystals: drop, collect, magnet, XP, level-up
// =============================================================================

const CrystalManager = (() => {
    const crystals = [];

    // XP / Level state
    let xpCurrent = 0;
    let level = 1;
    let xpThreshold = CONFIG.XP_BASE_THRESHOLD;
    
    // Wallets now track three types of crystals separately
    let wallets = { 
        1: { basic: 0, rare: 0, special: 0 }, 
        2: { basic: 0, rare: 0, special: 0 } 
    };

    function nextThreshold(lvl) {
        return xpThreshold + lvl + 2;
    }

    function addCrystals(type, amount, playerNum = 1) {
        if (!wallets[playerNum]) return;
        // Normalize type
        const t = type;
        if (wallets[playerNum][t] !== undefined) {
             wallets[playerNum][t] += amount;
        } else {
             wallets[playerNum].basic += amount;
        }
    }

    function spendCrystals(type, amount, playerNum = 1) {
        if (!wallets[playerNum]) return false;
        const t = type || 'basic';
        if (wallets[playerNum][t] >= amount) {
            wallets[playerNum][t] -= amount;
            return true;
        }
        return false;
    }

    function getWallet(playerNum = 1) {
        return wallets[playerNum] || { basic: 0, rare: 0, special: 0 };
    }

    function spawn(wx, wy, vx, vy, type) {
        const isRare = type === 'rare';
        const isSpecial = type === 'special';
        const size = isSpecial ? 20 : (isRare ? 15 : 12);
        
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
                } else {
                    const ships = (typeof getAliveShips === 'function') ? getAliveShips() : (typeof Ship !== 'undefined' && Ship ? [Ship] : []);
                    for (const s of ships) {
                        const dx2 = s.worldX - c.worldX, dy2 = s.worldY - c.worldY;
                        if (dx2 * dx2 + dy2 * dy2 < 40 * 40) { 
                            c.collectible = true;
                            c.collectTimer = 0;
                            break;
                        }
                    }
                }
            }

            if (c.collectible) {
                const ships = (typeof getAliveShips === 'function') ? getAliveShips() : (typeof Ship !== 'undefined' && Ship ? [Ship] : []);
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

                    const magnetR = nearestShip.stats.magnetRadius + (nearestShip.stats.magnetBonus || 0);
                    if (magnetR > 0 && dist < magnetR && dist > 0) {
                        const pull = 350 * (1 - dist / magnetR);
                        c.worldX += (dx / dist) * pull * dt;
                        c.worldY += (dy / dist) * pull * dt;
                    }

                    if (dist < 45) {
                        crystals.splice(i, 1);
                        
                        collected++;
                        let xpGain = 1;
                        if (c.type === 'rare') xpGain = 3;
                        if (c.type === 'special') xpGain = 20; // High XP boost
                        
                        xpCurrent += xpGain;
                        
                        // All crystals go to the collector
                        addCrystals(c.type, 1, nearestShip.id || 1);
                        
                        Audio.crystalCollect();
                        const sparkleColor = c.type === 'rare' ? [180, 80, 255] : (c.type === 'special' ? [255, 140, 30] : [0, 255, 200]);
                        Particles.createSparkle(c.worldX, c.worldY, 20, sparkleColor);

                        // Magnetic Burst (Luck Lvl 5)
                        if (nearestShip.stats.magneticBurst && (c.type === 'rare' || c.type === 'special')) {
                            const radius = 180;
                            const damage = 2;
                            Particles.createExplosion(c.worldX, c.worldY, 40,
                                [0, 255, 130], [100, 255, 200], [2, 5], [80, radius], 0.4);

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

            let destroyedByComet = false;
            if (typeof AsteroidManager !== 'undefined') {
                for (let j = 0; j < AsteroidManager.asteroids.length; j++) {
                    const ast = AsteroidManager.asteroids[j];
                    if (ast.type === 'comet') {
                        const dx2 = c.worldX - ast.worldX;
                        const dy2 = c.worldY - ast.worldY;
                        if (dx2 * dx2 + dy2 * dy2 < ast.radius * ast.radius) {
                            destroyedByComet = true;
                            Particles.createExplosion(c.worldX, c.worldY, 5, [180, 180, 180], [100, 100, 100], [0.5, 1.5], [10, 30], 0.3);
                            break;
                        }
                    }
                }
            }
            if (destroyedByComet) {
                crystals.splice(i, 1);
                continue;
            }

            const ships = (typeof getAliveShips === 'function') ? getAliveShips() : (typeof Ship !== 'undefined' && Ship ? [Ship] : []);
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

        return { collected, leveledUp };
    }

    function draw(ctx, time) {
        crystals.forEach(c => {
            const sx = Camera.toScreenX(c.worldX);
            const sy = Camera.toScreenY(c.worldY);
            if (sx < -40 || sx > CONFIG.SCREEN_W + 40 || sy < -40 || sy > CONFIG.SCREEN_H + 40) return;

            const pulse = Math.sin(time * 5 + c.pulse * 2) * 0.2 + 0.8;
            const isRare = c.type === 'rare';
            const isSpecial = c.type === 'special';
            
            let colorMain = isRare ? `180, 80, 255` : `0, 255, 180`;
            let colorBright = isRare ? `220, 150, 255` : `150, 255, 230`;
            
            if (isSpecial) {
                colorMain = `255, 140, 30`;     // Orange
                colorBright = `255, 200, 80`;   // Bright Orange
            }

            ctx.save();
            ctx.translate(sx, sy);
            ctx.rotate(c.angle);

            ctx.globalCompositeOperation = 'lighter';
            const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, c.size * 3 * pulse);
            grad.addColorStop(0, `rgba(${colorMain}, 0.4)`);
            grad.addColorStop(1, `rgba(${colorMain}, 0)`);
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(0, 0, c.size * 3 * pulse, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = `rgba(${colorBright}, ${0.6 * pulse})`;
            ctx.beginPath();
            drawDiamond(ctx, c.size * 1.5 * pulse);
            ctx.fill();

            ctx.globalCompositeOperation = 'source-over';
            const alpha = c.collectible ? 0.9 : 0.4;
            ctx.fillStyle = `rgba(${colorMain}, ${alpha})`;
            ctx.beginPath();
            drawDiamond(ctx, c.size);
            ctx.fill();

            ctx.strokeStyle = `rgba(${colorBright}, 0.9)`;
            ctx.lineWidth = 1.5;
            ctx.stroke();

            if (!isRare && !isSpecial) {
                ctx.strokeStyle = `rgba(255, 255, 255, ${0.4 * alpha})`;
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.moveTo(0, -c.size * 0.7);
                ctx.lineTo(0, c.size * 0.7);
                ctx.stroke();
            }

            ctx.restore();
        });
    }

    function drawDiamond(ctx, size) {
        ctx.beginPath();
        ctx.moveTo(0, -size * 1.4); 
        ctx.lineTo(size * 0.7, 0);  
        ctx.lineTo(0, size * 1.4);  
        ctx.lineTo(-size * 0.7, 0); 
        ctx.closePath();
    }

    function reset() {
        crystals.length = 0;
        xpCurrent = 0;
        level = 1;
        wallets = { 
            1: { basic: 0, rare: 0, special: 0 }, 
            2: { basic: 0, rare: 0, special: 0 } 
        };
        xpThreshold = CONFIG.XP_BASE_THRESHOLD;
        console.log('[CRYSTAL] Reset: level=1, wallets reset');
    }

    function setLevel(lvl) {
        level = lvl;
        xpCurrent = 0;
        xpThreshold = CONFIG.XP_BASE_THRESHOLD;
        for (let i = 1; i < level; i++) {
            xpThreshold = nextThreshold(i);
        }
    }

    function drawCrystalIcon(ctx, x, y, size, type, time) {
        const pulse = Math.sin(time * 5) * 0.1 + 0.9;
        const isRare = type === 'rare';
        const isSpecial = type === 'special';
        
        let colorMain = isRare ? `180, 80, 255` : `0, 255, 180`;
        let colorBright = isRare ? `220, 150, 255` : `150, 255, 230`;
        
        if (isSpecial) {
            colorMain = `255, 140, 30`; 
            colorBright = `255, 200, 80`;
        }

        ctx.save();
        ctx.translate(x, y);
        
        ctx.globalCompositeOperation = 'lighter';
        const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, size * 2.5 * pulse);
        grad.addColorStop(0, `rgba(${colorMain}, 0.3)`);
        grad.addColorStop(1, `rgba(${colorMain}, 0)`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, size * 2.5 * pulse, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = `rgba(${colorBright}, 0.7)`;
        ctx.beginPath();
        drawDiamond(ctx, size * 1.2 * pulse);
        ctx.fill();

        ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = `rgba(${colorMain}, 0.9)`;
        ctx.beginPath();
        drawDiamond(ctx, size);
        ctx.fill();

        ctx.strokeStyle = `rgba(${colorBright}, 1.0)`;
        ctx.lineWidth = 1.2;
        ctx.stroke();

        ctx.restore();
    }

    return {
        crystals,
        update,
        draw,
        reset,
        spawn: spawn,
        addCrystals,
        spendCrystals,
        getWallet,
        setLevel,
        drawCrystalIcon,
        get count() { return crystals.length; },
        get level() { return level; },
        get xpCurrent() { return xpCurrent; },
        get xpThreshold() { return xpThreshold; }
    };
})();

console.log('[CRYSTAL] Crystal module loaded');
