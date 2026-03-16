// ════════════════════════════════
// SYSTEM: Enemy System
// FILE: js/asteroid.js
// RESPONSIBLE FOR:
//   - Asteroid entity management (spawn, update, draw)
//   - Collision detection and damage processing
//   - Splitting and visual variants
// DEPENDS ON: Camera, Particles, Audio, CrystalManager, CONFIG
// EXPOSES TO: All systems (AsteroidManager)
// LAST MODIFIED: 2026-03-16
// ════════════════════════════════

const AsteroidManager = (() => {
    const asteroids = [];
    let spawnTimer = 0;
    let totalSpawned = 0;

    // Asteroid constructor
    function createAsteroid(type, wx, wy, avx, avy) {
        const cfg = CONFIG.ASTEROID_TYPES[type];
        const radius = cfg.radiusMin + Math.random() * (cfg.radiusMax - cfg.radiusMin);
        const vertexCount = type === 'comet' ? 16 + Math.floor(Math.random() * 8) : 10 + Math.floor(Math.random() * 6);
        const points = [];
        for (let i = 0; i < vertexCount; i++) {
            const a = (i / vertexCount) * Math.PI * 2;
            const variance = type === 'comet' ? 0.9 + Math.random() * 0.1 : 0.8 + Math.random() * 0.4;
            const r = radius * variance;
            points.push(Math.cos(a) * r, Math.sin(a) * r);
        }

        const baseShade = 90 + Math.random() * 40; // Neutral grey
        const ast = {
            type,
            worldX: wx,
            worldY: wy,
            vx: avx || 0,
            vy: avy || 0,
            radius,
            angle: Math.random() * Math.PI * 2,
            rotSpeed: (Math.random() - 0.5) * 1.5,
            points,
            vertexCount,
            color: [baseShade, baseShade, baseShade],
            hp: cfg.hp,
            maxHp: cfg.hp,
            cracks: [],
            scars: [], // Impact marks
            score: cfg.score,
            hitFrame: 0,
        };
        return ast;
    }

    // Spawn asteroid outside viewport, directed roughly toward ship
    function spawnAsteroid(difficulty, forcedType) {
        difficulty = difficulty || Difficulty.current;
        // Pick a random alive ship to target
        const ships = (typeof getAliveShips === 'function') ? getAliveShips() : (typeof Ship !== 'undefined' && Ship ? [Ship] : []);
        const targetShip = ships.length > 0 ? ships[Math.floor(Math.random() * ships.length)] : { worldX: CONFIG.SCREEN_W / 2, worldY: CONFIG.SCREEN_H / 2 };
        const shipX = targetShip.worldX, shipY = targetShip.worldY;
        const buffer = CONFIG.SPAWN_BUFFER;
        const halfW = CONFIG.SCREEN_W / 2 + buffer;
        const halfH = CONFIG.SCREEN_H / 2 + buffer;

        const side = Math.floor(Math.random() * 4);
        let sx, sy;
        switch (side) {
            case 0: sx = shipX + (Math.random() - 0.5) * halfW * 2; sy = shipY - halfH; break;
            case 1: sx = shipX + halfW; sy = shipY + (Math.random() - 0.5) * halfH * 2; break;
            case 2: sx = shipX + (Math.random() - 0.5) * halfW * 2; sy = shipY + halfH; break;
            case 3: sx = shipX - halfW; sy = shipY + (Math.random() - 0.5) * halfH * 2; break;
        }

        const dx = sx - shipX, dy = sy - shipY;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < CONFIG.MIN_SPAWN_DISTANCE) return;

        let moveAngle = Math.atan2(shipY - sy, shipX - sx);
        moveAngle += (Math.random() - 0.5) * Math.PI / 2;

        // Choose type
        let type = forcedType;
        if (!type) {
            const r = Math.random();
            if (difficulty.name === 'Chaos' && r < 0.08) type = 'giant';
            else if (r < 0.15) type = 'large';
            else if (r < 0.45) type = 'medium';
            else type = 'small';
            
            // Random chance for Comet throughout the game - significantly boosted
            const rComet = Math.random();
            const cometChance = {
                'Warm-up': 0.10,   // 1 in 10 asteroids
                'Early': 0.15,     // 1 in 7
                'Mid': 0.22,       // 1 in 4.5
                'Hard': 0.30,      // 1 in 3.3
                'Intense': 0.40,   // ~1 in 2.5
                'Chaos': 0.50      // 1 in 2
            }[difficulty.name] || 0.05;

            if (rComet < cometChance) {
                type = 'comet';
            }
        }

        const speed = (type === 'comet' ? 350 : 60 + Math.random() * 80) * difficulty.speedMult;
        const ast = createAsteroid(type, sx, sy,
            Math.cos(moveAngle) * speed,
            Math.sin(moveAngle) * speed
        );
        asteroids.push(ast);
        totalSpawned++;
        console.log(`[ASTEROID] Spawned ${type} at (${Math.round(sx)}, ${Math.round(sy)}) | Speed: ${Math.round(speed)}`);
        return ast;
    }

    // Mini-Events Logic
    function triggerEvent(difficulty) {
        difficulty = difficulty || Difficulty.current;
        const phase = difficulty.name;
        
        let possibleEvents = [];
        if (phase === 'Warm-up') return; // No events in warm-up
        if (phase === 'Early') possibleEvents = ['Asteroid Swarm'];
        if (phase === 'Mid') possibleEvents = ['Asteroid Swarm', 'Mega Asteroid', 'Asteroid Run'];
        if (phase === 'Hard' || phase === 'Intense' || phase === 'Chaos') {
            possibleEvents = ['Asteroid Swarm', 'Mega Asteroid', 'Comet Storm', 'Asteroid Run'];
        }

        if (possibleEvents.length === 0) return;
        
        const eventType = possibleEvents[Math.floor(Math.random() * possibleEvents.length)];
        console.log(`[EVENT] Triggering mini-event: ${eventType}`);
        
        const ships = (typeof getAliveShips === 'function') ? getAliveShips() : (typeof Ship !== 'undefined' && Ship ? [Ship] : []);
        const targetShip = ships.length > 0 ? ships[Math.floor(Math.random() * ships.length)] : { worldX: CONFIG.SCREEN_W / 2, worldY: CONFIG.SCREEN_H / 2 };
        const shipX = targetShip.worldX, shipY = targetShip.worldY;

        switch (eventType) {
            case 'Asteroid Swarm': {
                const count = 15 + Math.floor(Math.random() * 15); // 15-30
                for (let i = 0; i < count; i++) {
                    setTimeout(() => {
                        const type = Math.random() > 0.8 ? 'medium' : 'small';
                        spawnAsteroid(difficulty, type);
                    }, i * 150);
                }
                break;
            }
            case 'Mega Asteroid': {
                spawnAsteroid(difficulty, 'mega');
                break;
            }
            case 'Comet Storm': {
                const count = 3 + Math.floor(Math.random() * 3); // 3-5
                for (let i = 0; i < count; i++) {
                    setTimeout(() => {
                        spawnAsteroid(difficulty, 'comet');
                    }, i * 300);
                }
                break;
            }
            case 'Asteroid Run': {
                // Group of small fast asteroids aiming exactly at the player from one point
                const count = 10 + Math.floor(Math.random() * 5); // 10-15
                const buffer = CONFIG.SPAWN_BUFFER + 100;
                const dist = CONFIG.SCREEN_W / 2 + buffer;
                const angleToShip = Math.random() * Math.PI * 2;
                
                // Spawn origin
                const sx = shipX + Math.cos(angleToShip) * dist;
                const sy = shipY + Math.sin(angleToShip) * dist;
                
                for (let i = 0; i < count; i++) {
                    setTimeout(() => {
                        // slightly adjusted angle for formation
                        const adjustedAngle = (Math.atan2(shipY - sy, shipX - sx) + Math.PI) * -1 + (Math.random() - 0.5) * 0.2; 
                        
                        const speed = (180 + Math.random() * 50) * difficulty.speedMult; // Fast
                        // They start near the exact same spot but slightly offset
                        const ox = sx + (Math.random() - 0.5) * 80;
                        const oy = sy + (Math.random() - 0.5) * 80;
                        
                        const ast = createAsteroid('small', ox, oy,
                            Math.cos(adjustedAngle) * speed,
                            Math.sin(adjustedAngle) * speed
                        );
                        asteroids.push(ast);
                        totalSpawned++;
                    }, i * 100);
                }
                break;
            }
        }
    }

    function addCracks(ast) {
        const targetCount = Math.floor((1 - ast.hp / ast.maxHp) * 7);
        while (ast.cracks.length < targetCount) {
            const v1 = Math.floor(Math.random() * ast.vertexCount);
            let v2 = (v1 + 2 + Math.floor(Math.random() * (ast.vertexCount - 4))) % ast.vertexCount;
            
            // Create a jagged path between points
            const p1x = ast.points[v1 * 2], p1y = ast.points[v1 * 2 + 1];
            const p2x = ast.points[v2 * 2], p2y = ast.points[v2 * 2 + 1];
            
            const segs = [];
            const steps = 3 + Math.floor(Math.random() * 3);
            for (let i = 0; i <= steps; i++) {
                const t = i / steps;
                let px = p1x + (p2x - p1x) * t;
                let py = p1y + (p2y - p1y) * t;
                if (i > 0 && i < steps) {
                    px += (Math.random() - 0.5) * ast.radius * 0.2;
                    py += (Math.random() - 0.5) * ast.radius * 0.2;
                }
                segs.push(px, py);
            }
            ast.cracks.push(segs);
        }
    }

    function damage(ast, amount, hx, hy) {
        ast.hp -= amount;
        addCracks(ast);

        // Impact "Scars" - semi-persistent dark marks (NOT for comets - they have fiery bodies)
        if (ast.type !== 'comet' && hx !== undefined && hy !== undefined && ast.scars.length < 15) {
            const dx = hx - ast.worldX, dy = hy - ast.worldY;
            const cos = Math.cos(-ast.angle), sin = Math.sin(-ast.angle);
            ast.scars.push({
                lx: dx * cos - dy * sin,
                ly: dx * sin + dy * cos,
                r: 2 + Math.random() * 4
            });
        }

        // Hyper-intense impact effects
        if (hx !== undefined && hy !== undefined) {
            ast.hitFrame = 2;
            
            // 1. "Hot Core" Sparks (Very bright, tiny, fast)
            Particles.createExplosion(hx, hy, 15, [255, 255, 220], [255, 255, 255], [0.5, 1.2], [300, 600], 0.15);
            
            // 2. Trailing Sparks (Yellowish, medium speed)
            Particles.createExplosion(hx, hy, 10, [255, 200, 50], [255, 150, 0], [0.8, 2.5], [150, 350], 0.3);
            
            // 3. Physical Rock Chips (Varied sizes, more frequent)
            const chipColor = [ast.color[0] - 40, ast.color[1] - 40, ast.color[2] - 40];
            Particles.createExplosion(hx, hy, 12, chipColor, [20, 20, 20], [1.0, 4.0], [80, 200], 0.5);

            // 4. Thick Rock Dust Cloud
            Particles.createExplosion(hx, hy, 8, [80, 80, 80], [40, 40, 40], [2.0, 6.0], [30, 100], 0.8);

            // Only shake camera if roughly on-screen
            const sx = Camera.toScreenX(ast.worldX), sy = Camera.toScreenY(ast.worldY);
            if (sx > -50 && sx < CONFIG.SCREEN_W + 50 && sy > -50 && sy < CONFIG.SCREEN_H + 50) {
                Camera.shake(2.5, 0.12);
            }
        }

        // Rare crystal shedding (3% chance on hit)
        if (ast.radius > 30 && Math.random() < 0.03) {
            const angle = Math.random() * Math.PI * 2;
            const force = 100 + Math.random() * 100;
            CrystalManager.spawn(ast.worldX, ast.worldY, Math.cos(angle) * force, Math.sin(angle) * force, 'basic');
        }

        if (ast.hp <= 0) {
            destroy(ast);
            return true;
        }
        return false;
    }

    function destroy(ast) {
        const idx = asteroids.indexOf(ast);
        if (idx >= 0) asteroids.splice(idx, 1);

        // Enhanced Explosion
        const pColor = [Math.floor(ast.color[0] * 255), Math.floor(ast.color[1] * 255), Math.floor(ast.color[2] * 255)];
        Particles.createExplosion(ast.worldX, ast.worldY, 50, pColor, [60, 60, 60], [1, 5], [40, 200], 0.7);
        // Only play sound and shake if roughly on-screen
        const sx = Camera.toScreenX(ast.worldX), sy = Camera.toScreenY(ast.worldY);
        let isOnScreen = (sx > -100 && sx < CONFIG.SCREEN_W + 100 && sy > -100 && sy < CONFIG.SCREEN_H + 100);

        if (isOnScreen) {
            Audio.explosion();
            // Intense screen shake for big ones
            if (ast.radius > 40) Camera.shake(12, 0.5);
            else Camera.shake(5, 0.3);
        }

        // Get player luck stats for rare crystals
        let luckyChance = 0;
        let explosiveRanks = 0;
        if (typeof Ship !== 'undefined' && Ship && !Ship.dead) {
            luckyChance = Math.max(luckyChance, Ship.stats.luckyDrop || 0);
            explosiveRanks = Math.max(explosiveRanks, Ship.stats.explosiveAsteroids || 0);
        }
        if (typeof Ship2 !== 'undefined' && Ship2 && !Ship2.dead) {
            luckyChance = Math.max(luckyChance, Ship2.stats.luckyDrop || 0);
            explosiveRanks = Math.max(explosiveRanks, Ship2.stats.explosiveAsteroids || 0);
        }

        const dropCount = {
            'mega': 15 + Math.floor(Math.random() * 10),
            'giant': 9 + Math.floor(Math.random() * 6),
            'large': 5 + Math.floor(Math.random() * 4),
            'medium': 2 + Math.floor(Math.random() * 3),
            'small': 1
        }[ast.type] || 0;

        for (let i = 0; i < dropCount; i++) {
            const angle = Math.random() * Math.PI * 2;
            const force = 120 + Math.random() * 280;
            const cvx = Math.cos(angle) * force;
            const cvy = Math.sin(angle) * force;
            
            let type = 'basic';
            const rareRoll = Math.random();
            const rareThreshold = 0.15 + luckyChance + (explosiveRanks * 0.1);
            if (rareRoll < rareThreshold) type = 'rare';

            CrystalManager.spawn(ast.worldX, ast.worldY, cvx, cvy, type);
        }

        // COMET SPECIAL DROP
        if (ast.type === 'comet') {
            CrystalManager.spawn(ast.worldX, ast.worldY, 0, 0, 'team_upgrade');
            Particles.flash([255, 200, 0], 0.4);
        }

        // Split logic
        if (ast.type === 'giant') {
            for (let i = 0; i < 4; i++) {
                const a = (Math.PI * 2 / 4) * i + Math.random() * 0.5;
                const child = createAsteroid('large',
                    ast.worldX + Math.cos(a) * 20,
                    ast.worldY + Math.sin(a) * 20,
                    ast.vx + Math.cos(a) * 60,
                    ast.vy + Math.sin(a) * 60
                );
                asteroids.push(child);
            }
            if (explosiveRanks >= 3) triggerExplosionDamage(ast, 320, 3);
        } else if (ast.type === 'large') {
            for (let i = 0; i < 3; i++) {
                const a = (Math.PI * 2 / 3) * i + Math.random() * 0.5;
                const child = createAsteroid('medium',
                    ast.worldX + Math.cos(a) * 15,
                    ast.worldY + Math.sin(a) * 15,
                    ast.vx + Math.cos(a) * 50,
                    ast.vy + Math.sin(a) * 50
                );
                asteroids.push(child);
            }
            if (explosiveRanks >= 3) triggerExplosionDamage(ast, 220, 2);
        } else if (ast.type === 'medium') {
            for (let i = 0; i < 2; i++) {
                const a = (Math.PI * 2 / 2) * i + Math.random() * 0.5;
                const child = createAsteroid('small',
                    ast.worldX + Math.cos(a) * 10,
                    ast.worldY + Math.sin(a) * 10,
                    ast.vx + Math.cos(a) * 40,
                    ast.vy + Math.sin(a) * 40
                );
                asteroids.push(child);
            }
        }

        return ast.score;
    }

    function triggerExplosionDamage(ast, radius, damage) {
        Particles.createExplosion(ast.worldX, ast.worldY, radius / 2, [255, 120, 0], [255, 60, 0], [2, 6], [radius / 2, radius], 0.8);
        for (let j = asteroids.length - 1; j >= 0; j--) {
            const other = asteroids[j];
            if (other === ast) continue;
            const dx = other.worldX - ast.worldX;
            const dy = other.worldY - ast.worldY;
            if (dx * dx + dy * dy < radius * radius) {
                AsteroidManager.damage(other, damage);
            }
        }
    }

    // Point-in-polygon test for asteroid
    function isPointInside(ast, px, py) {
        const rx = px - ast.worldX, ry = py - ast.worldY;
        const cos = Math.cos(-ast.angle), sin = Math.sin(-ast.angle);
        const lx = rx * cos - ry * sin;
        const ly = rx * sin + ry * cos;

        let inside = false;
        const pts = ast.points;
        const n = ast.vertexCount;
        for (let i = 0, j = n - 1; i < n; j = i++) {
            const xi = pts[i * 2], yi = pts[i * 2 + 1];
            const xj = pts[j * 2], yj = pts[j * 2 + 1];
            if (((yi > ly) !== (yj > ly)) &&
                (lx < (xj - xi) * (ly - yi) / (yj - yi) + xi)) {
                inside = !inside;
            }
        }
        return inside;
    }

    function circleHit(ast, px, py, radius) {
        const dx = px - ast.worldX, dy = py - ast.worldY;
        return (dx * dx + dy * dy) < (ast.radius + radius) * (ast.radius + radius);
    }

    function update(dt, difficulty) {
        let scoreGained = 0;
        spawnTimer -= dt;
        if (spawnTimer <= 0 && asteroids.length < difficulty.maxAsteroids) {
            spawnAsteroid(difficulty);
            spawnTimer = difficulty.spawnInterval * (0.7 + Math.random() * 0.6);
        }

        for (let i = asteroids.length - 1; i >= 0; i--) {
            const ast = asteroids[i];
            ast.worldX += ast.vx * dt;
            ast.worldY += ast.vy * dt;
            ast.angle += ast.rotSpeed * dt;
            if (ast.hitFrame > 0) ast.hitFrame--;

            // Comet specialized behavior
            if (ast.type === 'comet') {
                // Burning particles from back
                if (Math.random() < 0.6) {
                    const backAngle = Math.atan2(-ast.vy, -ast.vx);
                    const px = ast.worldX + Math.cos(backAngle) * ast.radius * 0.8;
                    const py = ast.worldY + Math.sin(backAngle) * ast.radius * 0.8;
                    Particles.createExplosion(px, py, 2, [255, 100, 0], [255, 200, 50], [1, 3], [20, 100], 0.5);
                }

                // Lethal Tail damage
                const allShips = (typeof getAllShips === 'function') ? getAllShips() : (typeof Ship !== 'undefined' && Ship ? [Ship] : []);
                allShips.forEach(ship => {
                    const absList = ship.id === 2 && typeof Abilities2 !== 'undefined' ? Abilities2 : (typeof Abilities !== 'undefined' ? Abilities : null);
                    
                    if (ship.dead || ship.invincibilityTime > 0) return;
                    // Define tail as a line/area behind the comet
                    const dx = ship.worldX - ast.worldX;
                    const dy = ship.worldY - ast.worldY;
                    const dist = Math.sqrt(dx * dx + dy * dy);
                    if (dist < ast.radius * 2.5) { // Tail reach
                        // Check if ship is "behind" the comet
                        const velocityAngle = Math.atan2(ast.vy, ast.vx);
                        const shipAngle = Math.atan2(dy, dx);
                        const angleDiff = Math.abs(shipAngle - (velocityAngle + Math.PI));
                        if (angleDiff < 0.8 || angleDiff > Math.PI * 2 - 0.8) {
                            if (absList && absList.shieldActive) {
                                absList.breakShield();
                            } else {
                                ship.takeDamage(ast.vx * 0.5, ast.vy * 0.5);
                            }
                        }
                    }
                });
            }

            const allShips = (typeof getAliveShips === 'function') ? getAliveShips() : (typeof Ship !== 'undefined' && Ship ? [Ship] : []);
            let minDist2 = Infinity;
            allShips.forEach(s => {
                const ddx = ast.worldX - s.worldX, ddy = ast.worldY - s.worldY;
                const d2 = ddx * ddx + ddy * ddy;
                if (d2 < minDist2) minDist2 = d2;
            });
            if (minDist2 > CONFIG.WORLD_RADIUS * CONFIG.WORLD_RADIUS) {
                asteroids.splice(i, 1);
                continue;
            }

            if (typeof Ship !== 'undefined' && Ship && !Ship.dead && Ship.invincibilityTime <= 0) {
                const shipPoints = Ship.getCollisionPoints();
                let hit = false;
                for (const pt of shipPoints) {
                    if (isPointInside(ast, pt.x, pt.y)) {
                        hit = true;
                        break;
                    }
                }
                if (!hit) hit = circleHit(ast, Ship.worldX, Ship.worldY, 10);
                if (hit) {
                    if (ast.type === 'comet' && Abilities && Abilities.shieldActive) {
                         Abilities.breakShield();
                         continue; // Comet passes through unchanged
                    }
                    const shipDead = Ship.takeDamage(ast.vx, ast.vy);
                    if (shipDead && (!Ship2 || Ship2.dead)) return { score: 0, status: 'GAME_OVER' };
                }
            }
        }

        // Collision: Asteroid vs Asteroid
        for (let i = asteroids.length - 1; i >= 0; i--) {
            for (let j = i - 1; j >= 0; j--) {
                const a = asteroids[i], b = asteroids[j];
                if (!a || !b) continue; // safety check
                const dx = b.worldX - a.worldX, dy = b.worldY - a.worldY;
                const dist = Math.sqrt(dx * dx + dy * dy);
                const minDist = (a.radius + b.radius) * 0.7;

                if (dist < minDist) {
                    if (a.type === 'comet' && b.type === 'comet') {
                        // ☄️☄️ BOOM! 2 Comets collided!
                        const avgX = (a.worldX + b.worldX) / 2;
                        const avgY = (a.worldY + b.worldY) / 2;
                        Particles.createExplosion(avgX, avgY, 40, [255, 100, 0], [255, 255, 50], [2, 6], [100, 300], 1.5);
                        Particles.flash([255, 150, 50], 0.3);
                        Audio.explosion();
                        Camera.shake(20, 0.6);
                        
                        // Destroy both
                        destroy(a);
                        destroy(b);
                        continue;
                    }

                    if (a.type === 'comet' && b.type !== 'comet') {
                        // Comet 'a' destroys or severely damages asteroid 'b' without losing much momentum
                        if (damage(b, 50, b.worldX, b.worldY)) scoreGained += b.score;
                        continue;
                    }
                    if (b.type === 'comet' && a.type !== 'comet') {
                        // Comet 'b' destroys/damages asteroid 'a'
                        if (damage(a, 50, a.worldX, a.worldY)) scoreGained += a.score;
                        continue;
                    }

                    const nx = dx / dist, ny = dy / dist;
                    const dvx = b.vx - a.vx, dvy = b.vy - a.vy;
                    const massA = a.radius * a.radius;
                    const massB = b.radius * b.radius;
                    const impulse = 2 * (dvx * nx + dvy * ny) / (1 / massA + 1 / massB);
                    a.vx += (impulse / massA) * nx;
                    a.vy += (impulse / massA) * ny;
                    b.vx -= (impulse / massB) * nx;
                    b.vy -= (impulse / massB) * ny;
                    const overlap = minDist - dist;
                    a.worldX -= nx * overlap * 0.5;
                    a.worldY -= ny * overlap * 0.5;
                    b.worldX += nx * overlap * 0.5;
                    b.worldY += ny * overlap * 0.5;
                }
            }
        }
        return { score: scoreGained, status: '' };
    }

    function draw(ctx) {
        asteroids.forEach(ast => {
            const sx = Camera.toScreenX(ast.worldX), sy = Camera.toScreenY(ast.worldY);
            if (sx < -ast.radius * 2 || sx > CONFIG.SCREEN_W + ast.radius * 2 || sy < -ast.radius * 2 || sy > CONFIG.SCREEN_H + ast.radius * 2) return;

            ctx.save();
            ctx.translate(sx, sy);
            
            // COMET BURNING VISUALS (Background Layer)
            if (ast.type === 'comet') {
                const velAngle = Math.atan2(ast.vy, ast.vx);
                ctx.save();
                ctx.rotate(velAngle);
                
                // Outer Heat Glow
                const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, ast.radius * 2.5);
                grad.addColorStop(0, 'rgba(255, 150, 0, 0.4)');
                grad.addColorStop(1, 'rgba(255, 50, 0, 0)');
                ctx.fillStyle = grad;
                ctx.beginPath();
                ctx.arc(0, 0, ast.radius * 2.5, 0, Math.PI * 2);
                ctx.fill();

                // Fire Tail
                const tailLen = ast.radius * 3.5;
                const fireGrad = ctx.createLinearGradient(0, 0, -tailLen, 0);
                fireGrad.addColorStop(0, 'rgba(255, 200, 50, 0.8)');
                fireGrad.addColorStop(0.5, 'rgba(255, 100, 0, 0.4)');
                fireGrad.addColorStop(1, 'rgba(255, 50, 0, 0)');
                ctx.fillStyle = fireGrad;
                ctx.beginPath();
                ctx.moveTo(0, -ast.radius * 0.8);
                ctx.lineTo(-tailLen, 0);
                ctx.lineTo(0, ast.radius * 0.8);
                ctx.fill();
                
                ctx.restore();
            }

            ctx.rotate(ast.angle);

            // Comet Body Base (warmer grey with an inner glow for heat)
            if (ast.type === 'comet') {
                 const coreGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, ast.radius);
                 coreGrad.addColorStop(0, 'rgba(255, 220, 150, 1)');
                 coreGrad.addColorStop(0.5, 'rgba(200, 100, 50, 1)');
                 coreGrad.addColorStop(1, 'rgba(100, 50, 50, 1)');
                 ctx.fillStyle = coreGrad;
            } else {
                 ctx.fillStyle = `rgb(${ast.color[0]},${ast.color[1]},${ast.color[2]})`;
            }
            
            ctx.beginPath();
            ctx.moveTo(ast.points[0], ast.points[1]);
            for (let i = 1; i < ast.vertexCount; i++) ctx.lineTo(ast.points[i * 2], ast.points[i * 2 + 1]);
            ctx.closePath();
            ctx.fill();

            // Impact Scars (Dark marks at hit points)
            ctx.fillStyle = 'rgba(0,0,0,0.4)';
            ast.scars.forEach(s => {
                ctx.beginPath();
                ctx.arc(s.lx, s.ly, s.r, 0, Math.PI * 2);
                ctx.fill();
            });

            // Jagged Cracks (Fractal damage indicator)
            if (ast.cracks.length > 0) {
                ctx.strokeStyle = 'rgba(0,0,0,0.7)';
                ctx.lineWidth = 1.6;
                ctx.lineCap = 'round';
                ctx.lineJoin = 'round';
                ast.cracks.forEach(segPath => {
                    ctx.beginPath();
                    ctx.moveTo(segPath[0], segPath[1]);
                    for (let i = 2; i < segPath.length; i += 2) {
                        ctx.lineTo(segPath[i], segPath[i + 1]);
                    }
                    ctx.stroke();
                });
            }

            // High contrast outline (orange for comets)
            if (ast.type === 'comet') {
                 ctx.strokeStyle = `rgba(255, 100, 0, 0.8)`;
                 ctx.lineWidth = 2.5;
            } else {
                 ctx.strokeStyle = `rgba(100, 100, 100, 0.6)`;
                 ctx.lineWidth = 1.2;
            }
            ctx.beginPath();
            ctx.moveTo(ast.points[0], ast.points[1]);
            for (let i = 1; i < ast.vertexCount; i++) ctx.lineTo(ast.points[i * 2], ast.points[i * 2 + 1]);
            ctx.closePath();
            ctx.stroke();

            // Local Hit Flash highlight
            if (ast.hitFrame > 0) {
                ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
                ctx.beginPath();
                ctx.moveTo(ast.points[0], ast.points[1]);
                for (let i = 1; i < ast.vertexCount; i++) ctx.lineTo(ast.points[i * 2], ast.points[i * 2 + 1]);
                ctx.closePath();
                ctx.fill();
            }

            ctx.restore();
        });
    }

    function clear() {
        asteroids.length = 0;
        spawnTimer = 2;
        totalSpawned = 0;
        console.log('[ASTEROID] Cleared all asteroids');
    }

    return {
        asteroids,
        update,
        draw,
        clear,
        damage,
        isPointInside,
        circleHit,
        spawn: spawnAsteroid,
        triggerEvent,
        get count() { return asteroids.length; },
    };
})();

console.log('[ASTEROID] Asteroid module loaded');
