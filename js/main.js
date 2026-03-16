// ════════════════════════════════
// SYSTEM: Core System
// FILE: js/main.js
// RESPONSIBLE FOR:
//   - Main game loop (update/draw) and state machine
//   - Initialization of global systems and states
//   - Delegating updates to entities (ships, asteroids, etc.)
// DEPENDS ON: All other systems
// EXPOSES TO: Window (GameState, getAliveShips, setGamePaused)
// LAST MODIFIED: 2026-03-16
// ════════════════════════════════

const GameState = {
    multiplayer: false,
};

(function () {
    'use strict';

    const canvas = document.getElementById('gameCanvas');
    const ctx = canvas.getContext('2d');
    
    // High-DPI (Retina) support with performance limit
    function resizeCanvas() {
        const dpr = window.devicePixelRatio || 1;
        // Limit internal resolution to prevent stuttering on 4K screens
        // Full HD (1920x1080) is our new baseline
        const targetW = CONFIG.SCREEN_W;
        const targetH = CONFIG.SCREEN_H;
        
        canvas.width = targetW * Math.min(dpr, 1.25); // Minimal High-DPI boost for sharpness, but not 2x
        canvas.height = targetH * Math.min(dpr, 1.25);
        
        ctx.scale(Math.min(dpr, 1.25), Math.min(dpr, 1.25));
        console.log(`[MAIN] Canvas initialized: ${canvas.width}x${canvas.height} (DPR: ${dpr})`);
    }

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    // Game state
    let gameState = 'INTRO';
    let score = 0;
    let gameTimer = 0;
    let totalTime = 0;
    let lastTimestamp = 0;
    let paused = false;
    let pauseSelected = 0;
    let levelUpCount = 0; // tracks how many level-ups have occurred (for alternating)
    let lostShipsTimer = 0;
    let defeatText = '';
    let levelUpQueue = []; // Queue for players who need to pick an upgrade

    function setState(newState) {
        console.log('[MAIN] State transition:', gameState, '→', newState);
        gameState = newState;
    }

    function initGame(p1Color, multiplayer, p2Color) {
        GameState.multiplayer = multiplayer;
        createShips(multiplayer);

        Ship.reset(CONFIG.WORLD_RADIUS / 2, CONFIG.WORLD_RADIUS / 2);
        Ship.invincibilityTime = 0; // No blinking during intro
        Ship.setColor(p1Color);

        // Create per-player upgrade and ability instances
        Upgrades = createUpgrades(Ship);
        Abilities = createAbilities(Ship);

        if (multiplayer && Ship2) {
            Ship2.reset(CONFIG.WORLD_RADIUS / 2 + 100, CONFIG.WORLD_RADIUS / 2);
            Ship2.invincibilityTime = 0;
            Ship2.setColor(p2Color);
            Upgrades2 = createUpgrades(Ship2);
            Abilities2 = createAbilities(Ship2);
        } else {
            Upgrades2 = null;
            Abilities2 = null;
        }

        AsteroidManager.clear();
        ProjectileManager.clear();

        CrystalManager.reset();
        Particles.clear();
        Difficulty.reset();
        HUD.reset();
        score = 0;
        gameTimer = 0;
        totalTime = 0;
        paused = false;
        levelUpCount = 0;
        lostShipsTimer = 0;
        defeatText = '';
        levelUpQueue = [];

        // Note: startCountdown will set the cinematic positions
        Screens.startCountdown();
        setState('COUNTDOWN');
        console.log('[MAIN] Game started, entering cinematic intro.');
    }

    // Camera target: midpoint between alive ships
    function getCameraTarget() {
        const ships = getAliveShips();
        if (ships.length === 0) return { x: Ship.worldX, y: Ship.worldY };
        if (ships.length === 1) return { x: ships[0].worldX, y: ships[0].worldY };
        return {
            x: (ships[0].worldX + ships[1].worldX) / 2,
            y: (ships[0].worldY + ships[1].worldY) / 2,
        };
    }

    // Difficulty multiplier for multiplayer
    function getDifficultyMult() {
        return GameState.multiplayer ? 1.4 : 1.0;
    }

    // Determine which player gets to pick on this level-up
    function getLevelUpPlayer() {
        if (!GameState.multiplayer) return 1;
        // Alternate: 0→P1, 1→P2, 2→P1, 3→P2 ...
        return (levelUpCount % 2 === 0) ? 1 : 2;
    }

    function gameLoop(timestamp) {
        requestAnimationFrame(gameLoop);

        if (lastTimestamp === 0) lastTimestamp = timestamp;
        let dt = Math.min((timestamp - lastTimestamp) / 1000, 0.05);
        lastTimestamp = timestamp;
        totalTime += dt;

        // Skip input processing if feedback form is open
        const isFeedbackOpen = typeof Screens !== 'undefined' && Screens.isFeedbackVisible();
        if (!isFeedbackOpen) {
            Input.update();
        }

        // 🛠️ DEBUG MENU - TOP PRIORITY & ISOLATION
        if (typeof DebugMenu !== 'undefined') {
            DebugMenu.update();
            if (DebugMenu.active) {
                DebugMenu.draw(ctx);
                return; // ⛔ STOP EVERYTHING ELSE
            }
        }

        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, CONFIG.SCREEN_W, CONFIG.SCREEN_H);

        switch (gameState) {
            case 'INTRO':
                updateIntroState(dt);
                break;
            case 'BOXART':
                updateBoxArtState(dt);
                break;
            case 'START_SCREEN':
                updateStartScreen(dt);
                break;
            case 'COUNTDOWN':
                updateCountdownState(dt);
                break;
            case 'PLAYING':
                if (Input.pressed.pause) {
                    paused = !paused;
                    pauseSelected = 0;
                    console.log('[MAIN] Pause toggled:', paused);
                }
                
                if (paused) {
                    // Navigate pause menu
                    if (Input.pressed.menuUp || Input.pressed.menuDown) {
                        pauseSelected = 1 - pauseSelected;
                        Audio.menuSelect();
                    }
                    if (Input.pressed.confirm) {
                        if (pauseSelected === 0) {
                            paused = false;
                            Audio.menuConfirm();
                        } else {
                            paused = false;
                            Screens.resetStartScreen();
                            setState('START_SCREEN');
                            Audio.menuConfirm();
                        }
                    }
                } else {
                    updatePlaying(dt);
                }
                drawPlaying(dt);
                break;
            case 'VICTORY_ANIM':
                drawPlaying(dt); // Keep drawing the game
                updateVictoryAnim(dt);
                break;
            case 'DEFEAT_ANIM':
                drawPlaying(dt); // Keep drawing the game
                updateDefeatAnim(dt);
                break;
            case 'UPGRADE_SCREEN':
                drawPlaying(0);
                updateUpgradeState(dt);
                break;
            case 'GAME_OVER':
                drawPlaying(0);
                updateGameOverState(dt);
                break;
            case 'LEADERBOARD':
                updateLeaderboardState(dt);
                break;
        }
        
        HUD.setScore(score);
        HUD.update(dt);
        
        Input.consumePressed();
    }

    // --- STATE HANDLERS ---

    function updateIntroState(dt) {
        Screens.drawIntroScreen(ctx);
        const result = Screens.updateIntroScreen(dt);
        if (result === 'start_screen') {
            Screens.resetBoxArt();
            setState('BOXART');
        }
    }

    function updateBoxArtState(dt) {
        Screens.drawBoxArt(ctx);
        const result = Screens.updateBoxArt(dt);
        if (result === 'start_screen') {
            Screens.resetStartScreen();
            setState('START_SCREEN');
        }
    }

    function updateStartScreen(dt) {
        Screens.drawStartScreen(ctx, totalTime);
        const result = Screens.updateStartScreen(dt);
        if (result && result.action === 'start') {
            Audio.init();
            initGame(result.colorIndex, result.multiplayer, result.p2ColorIndex);
            Screens.startCountdown();
            setState('COUNTDOWN');
        } else if (result && result.action === 'leaderboard') {
            Audio.init();
            Screens.showLeaderboard('', 0);
            setState('LEADERBOARD');
        }
    }

    function updateCountdownState(dt) {
        // Fix: Camera follows the horizontal midpoint even during intro
        const target = getCameraTarget();
        const targetX = target.x;
        const targetY = CONFIG.WORLD_RADIUS / 2;
        Camera.update(dt, targetX, targetY);
        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, CONFIG.SCREEN_W, CONFIG.SCREEN_H);
        Camera.drawStars(ctx, totalTime);
        Ship.draw(ctx, totalTime);
        if (Ship2) Ship2.draw(ctx, totalTime);
        HUD.draw(ctx, totalTime, gameTimer, Ship, Ship2);
        Screens.drawCountdown(ctx, totalTime);

        const result = Screens.updateCountdown(dt);
        if (result === 'done') {
            setState('PLAYING');
            // Give longer invincibility after arrival (3.0 seconds instead of config default)
            Ship.invincibilityTime = 3.0;
            if (Ship2) Ship2.invincibilityTime = 3.0;
        }
    }

    let endGameTimer = 0;

    function handleRevive(dt) {
        if (!GameState.multiplayer || !Ship2) return;

        const tryRevive = (deadShip, aliveShip) => {
            if (deadShip.dead && !aliveShip.dead && aliveShip.lives > 1) {
                const dx = deadShip.deathX - aliveShip.worldX;
                const dy = deadShip.deathY - aliveShip.worldY;
                const dist2 = dx * dx + dy * dy;

                if (dist2 < 60 * 60) { // 60px radius
                    deadShip.reviveProgress += dt / CONFIG.REVIVE_TIME;

                    // Interaction beam drawn in drawPlaying

                    if (deadShip.reviveProgress >= 1.0) {
                        deadShip.dead = false;
                        deadShip.visible = true;
                        deadShip.worldX = deadShip.deathX;
                        deadShip.worldY = deadShip.deathY;
                        deadShip.vx = 0;
                        deadShip.vy = 0;
                        deadShip.lives = 1;
                        deadShip.invincibilityTime = 3.0;
                        deadShip.reviveProgress = 0;

                        aliveShip.lives -= 1;

                        Audio.powerup();
                        Particles.createExplosion(deadShip.worldX, deadShip.worldY, 80, [100, 255, 100], [50, 200, 50], [2, 5], [50, 200], 0.8);
                        console.log(`[REVIVE] Ship${aliveShip.id} revived Ship${deadShip.id}!`);
                    }
                } else {
                    deadShip.reviveProgress = Math.max(0, deadShip.reviveProgress - dt * 0.5); // decay
                }
            } else if (deadShip.dead && (!aliveShip.dead && aliveShip.lives <= 1)) {
                deadShip.reviveProgress = 0; // Can't revive if 1 life left
            }
        };

        tryRevive(Ship, Ship2);
        tryRevive(Ship2, Ship);
    }

    function updatePlaying(dt) {
        gameTimer += dt;

        // Get difficulty with MP multiplier
        const baseDiff = Difficulty.getPhase(gameTimer);
        const mpMult = getDifficultyMult();
        const difficulty = {
            ...baseDiff,
            maxAsteroids: Math.ceil(baseDiff.maxAsteroids * mpMult),
            speedMult: baseDiff.speedMult * (GameState.multiplayer ? 1.1 : 1.0),
            spawnInterval: baseDiff.spawnInterval / mpMult,
        };

        // Check time limit -> VICTORY
        if (gameTimer >= CONFIG.GAME_DURATION) {
            score += CONFIG.SCORE_SURVIVAL_BONUS;
            console.log('[MAIN] Time limit reached! Survival bonus:', CONFIG.SCORE_SURVIVAL_BONUS);
            endGameTimer = 4.0;
            setState('VICTORY_ANIM');
            return;
        }

        // Update ships
        Ship.update(dt);
        if (Ship2) Ship2.update(dt);

        handleRevive(dt);

        // Camera follows midpoint
        const target = getCameraTarget();
        Camera.update(dt, target.x, target.y);

        // Check for Mini-events
        if (Difficulty.updateEvents(dt)) {
            AsteroidManager.triggerEvent(difficulty);
        }

        // Asteroids (check collision with all ships)
        const asteroidResult = AsteroidManager.update(dt, difficulty) || { score: 0, status: '' };
        score += (asteroidResult.score || 0);
        const asteroidStatus = asteroidResult.status || '';
        // Also check P2 collisions
        if (Ship2 && !Ship2.dead) {
            for (let i = AsteroidManager.asteroids.length - 1; i >= 0; i--) {
                const ast = AsteroidManager.asteroids[i];
                if (Ship2.invincibilityTime <= 0) {
                    const shipPoints = Ship2.getCollisionPoints();
                    let hit = false;
                    for (const pt of shipPoints) {
                        if (AsteroidManager.isPointInside(ast, pt.x, pt.y)) {
                            hit = true;
                            break;
                        }
                    }
                    if (!hit) {
                        const dx = Ship2.worldX - ast.worldX, dy = Ship2.worldY - ast.worldY;
                        hit = (dx * dx + dy * dy) < (ast.radius + 10) * (ast.radius + 10);
                    }
                    if (hit) {
                        if (ast.type === 'comet' && typeof Abilities2 !== 'undefined' && Abilities2 && Abilities2.shieldActive) {
                            Abilities2.breakShield();
                            continue; // Comet passes through unchanged
                        }
                        const isGameOver = Ship2.takeDamage(ast.vx, ast.vy);
                        if (isGameOver && !Ship.dead) {
                            // P2 died but P1 is alive - handled by general allDead check later
                        }
                    }
                }
            }
        }

        // Check game over: all ships dead
        const allDead = Ship.dead && (!Ship2 || Ship2.dead);

        // Multiplayer: Check if both players are off-screen
        if (GameState.multiplayer && Ship2 && !Ship.dead && !Ship2.dead) {
            const s1x = Camera.toScreenX(Ship.worldX);
            const s1y = Camera.toScreenY(Ship.worldY);
            const s2x = Camera.toScreenX(Ship2.worldX);
            const s2y = Camera.toScreenY(Ship2.worldY);

            const margin = 50;
            const s1Off = (s1x < -margin || s1x > CONFIG.SCREEN_W + margin || s1y < -margin || s1y > CONFIG.SCREEN_H + margin);
            const s2Off = (s2x < -margin || s2x > CONFIG.SCREEN_W + margin || s2y < -margin || s2y > CONFIG.SCREEN_H + margin);

            if (s1Off && s2Off) {
                defeatText = t('messages.all_ships_lost');
                endGameTimer = 3.0;
                setState('DEFEAT_ANIM');
                return;
            }
        } else {
            lostShipsTimer = 0;
        }

        if (allDead || asteroidStatus === 'GAME_OVER') {
            if (allDead || (Ship.dead && !Ship2)) {
                defeatText = GameState.multiplayer ? t('messages.everyone_destroyed') : t('messages.destroyed');
                endGameTimer = 3.0;
                setState('DEFEAT_ANIM');
                return;
            }
        }

        // Projectiles
        const projScore = ProjectileManager.update(dt, gameState) || 0;
        score += projScore;

        // P2 auto-fire (now empty because it's in ProjectileManager.update, but kept for signature)
        if (Ship2 && !Ship2.dead) {
            ProjectileManager.updateP2AutoFire(dt, Ship2);
        }

        // Crystals — collect for both ships
        const crystalResult = CrystalManager.update(dt, totalTime);
        score += (crystalResult.collected || 0) * CONFIG.SCORE_CRYSTAL;
        if (crystalResult.leveledUp) {
            score += CrystalManager.level * 20;
            
            if (GameState.multiplayer) {
                levelUpQueue = [];
                if (!Ship.dead) levelUpQueue.push(1);
                if (!Ship2.dead) levelUpQueue.push(2);
                
                if (levelUpQueue.length > 0) {
                    const firstPlayer = levelUpQueue.shift();
                    Screens.showUpgradeScreen(firstPlayer);
                    setState('UPGRADE_SCREEN');
                    console.log('[MAIN] Level up! Player ' + firstPlayer + ' choosing first.');
                }
            } else {
                if (!Ship.dead) {
                    Screens.showUpgradeScreen(1);
                    setState('UPGRADE_SCREEN');
                    console.log('[MAIN] Level up! Player 1 choosing.');
                }
            }
            return;
        }

        // P1 abilities
        if (Abilities) {
            const res = Abilities.update(dt);
            score += (res.scoreGained || 0);
            // Note: timeWarpFactor is internal to Abilities for now, 
            // but if we want it global we can apply it here.
        }
        if (Ship2 && !Ship2.dead && Abilities2) {
            const res2 = Abilities2.update(dt);
            score += (res2.scoreGained || 0);
        }

        Particles.update(dt);
        HUD.setScore(score);
        HUD.update(dt);
    }

    function drawPlaying(dt) {
        const target = getCameraTarget();
        Camera.update(dt, target.x, target.y);
        Camera.drawStars(ctx, totalTime);

        AsteroidManager.draw(ctx);
        CrystalManager.draw(ctx, totalTime);
        ProjectileManager.draw(ctx);

        // Revive beams (drawn before ships so they go underneath)
        if (GameState.multiplayer && Ship2) {
            const drawBeam = (deadShip, aliveShip) => {
                if (deadShip.dead && !aliveShip.dead && aliveShip.lives > 1 && deadShip.reviveProgress > 0) {
                    ctx.save();
                    const sx1 = Camera.toScreenX(aliveShip.worldX);
                    const sy1 = Camera.toScreenY(aliveShip.worldY);
                    const sx2 = Camera.toScreenX(deadShip.deathX);
                    const sy2 = Camera.toScreenY(deadShip.deathY);
                    ctx.beginPath();
                    ctx.moveTo(sx1, sy1);
                    ctx.lineTo(sx2, sy2);
                    ctx.strokeStyle = `rgba(100,255,100,${0.3 + deadShip.reviveProgress * 0.7})`;
                    ctx.lineWidth = 2 + deadShip.reviveProgress * 6;
                    ctx.stroke();
                    ctx.restore();
                }
            };
            drawBeam(Ship, Ship2);
            drawBeam(Ship2, Ship);
        }

        Ship.draw(ctx, totalTime);
        if (Ship2) Ship2.draw(ctx, totalTime);

        // Draw abilities
        if (Abilities) Abilities.draw(ctx, totalTime);
        if (Ship2 && !Ship2.dead && Abilities2) {
            Abilities2.draw(ctx, totalTime);
        }

        Particles.draw(ctx);
        Particles.drawFlash(ctx);
        HUD.draw(ctx, totalTime, gameTimer, Ship, Ship2);

        if (paused) {
            ctx.fillStyle = 'rgba(0,0,0,0.6)';
            ctx.fillRect(0, 0, CONFIG.SCREEN_W, CONFIG.SCREEN_H);
            
            const cy = CONFIG.SCREEN_H / 2;
            
            // Header
            Screens.drawOutlinedText(ctx, t('menu.pause.title'), CONFIG.SCREEN_W / 2, cy - 130, '#fff', 54, 'center', true);

            // Draw abilities for each player
            Screens.drawPauseAbilities(ctx, Ship, Abilities, Upgrades, Ship2, Abilities2, Upgrades2, GameState.multiplayer);
            
            // Options
            const options = [t('menu.pause.resume'), t('menu.pause.back_to_menu')];
            options.forEach((opt, idx) => {
                const optY = cy + 220 + idx * 70;
                const isSelected = (idx === pauseSelected);
                
                if (isSelected) {
                    Screens.drawOutlinedText(ctx, opt, CONFIG.SCREEN_W / 2, optY, '#fff', 36, 'center', true);
                    
                    // White ship cursors on sides
                    const cursorX = 220;
                    Screens.drawMenuShipCursor(ctx, CONFIG.SCREEN_W / 2 - cursorX, optY - 8, totalTime, '#fff');
                    ctx.save();
                    ctx.scale(-1, 1);
                    Screens.drawMenuShipCursor(ctx, -(CONFIG.SCREEN_W / 2 + cursorX), optY - 8, totalTime, '#fff');
                    ctx.restore();
                } else {
                    Screens.drawOutlinedText(ctx, opt, CONFIG.SCREEN_W / 2, optY, 'rgba(255,255,255,0.5)', 30, 'center', false);
                }
            });
        }
    }

    function updateVictoryAnim(dt) {
        endGameTimer -= dt;

        // Ships fly upwards
        const ascend = (ship) => {
            if (!ship.dead) {
                ship.vy -= 800 * dt; // thrust upwards rapidly
                ship.vx *= 0.95;
                ship.worldX += ship.vx * dt;
                ship.worldY += ship.vy * dt;
                ship.thrustPower = 1.0;
                ship.angle = -Math.PI / 2; // point up
            }
        };
        ascend(Ship);
        if (Ship2) ascend(Ship2);

        // Camera slightly zooms out or follows
        const target = getCameraTarget();
        Camera.update(dt, target.x, target.y - 200);

        // Big VICTORY text
        ctx.textAlign = 'center';
        ctx.font = 'bold 100px "Courier New", monospace';
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 10;
        const vicTxt = t('messages.victory');
        ctx.strokeText(vicTxt, CONFIG.SCREEN_W / 2, CONFIG.SCREEN_H / 2);
        ctx.fillStyle = '#ff0';
        ctx.fillText(vicTxt, CONFIG.SCREEN_W / 2, CONFIG.SCREEN_H / 2);

        if (endGameTimer <= 0) {
            Screens.showGameOver(score, gameTimer, CrystalManager.level, GameState.multiplayer);
            setState('GAME_OVER');
        }
    }

    function updateDefeatAnim(dt) {
        endGameTimer -= dt;

        Particles.update(dt);

        ctx.textAlign = 'center';
        ctx.font = 'bold 75px "Courier New", monospace';
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 10;
        
        const txt = defeatText || (GameState.multiplayer ? t('messages.everyone_destroyed') : t('messages.destroyed'));
        ctx.strokeText(txt, CONFIG.SCREEN_W / 2, CONFIG.SCREEN_H / 2);
        ctx.fillStyle = '#f33';
        ctx.fillText(txt, CONFIG.SCREEN_W / 2, CONFIG.SCREEN_H / 2);

        if (endGameTimer <= 0) {
            Screens.showGameOver(score, gameTimer, CrystalManager.level, GameState.multiplayer);
            setState('GAME_OVER');
        }
    }

    function updateUpgradeState(dt) {
        Screens.drawUpgradeScreen(ctx, totalTime);
        const result = Screens.updateUpgradeScreen();
        if (result) {
            if (levelUpQueue.length > 0) {
                const nextPlayer = levelUpQueue.shift();
                Screens.showUpgradeScreen(nextPlayer);
                console.log('[MAIN] Next player upgrade: Ship' + nextPlayer);
                // Stay in UPGRADE_SCREEN state
            } else {
                console.log('[MAIN] Upgrade done, resuming play');
                setState('PLAYING');
            }
        }
    }

    function updateGameOverState(dt) {
        Screens.drawGameOver(ctx, totalTime);
        const result = Screens.updateGameOver();
        if (result && result.action === 'leaderboard') {
            const nick = Screens.goNick ? Screens.goNick.join('') : 'AAA';
            Screens.showLeaderboard(nick, Screens.goScore || score, GameState.multiplayer);
            setState('LEADERBOARD');
        }
    }

    function updateLeaderboardState(dt) {
        Screens.drawLeaderboard(ctx, totalTime);
        const result = Screens.updateLeaderboard();
        if (result && result.action === 'restart') {
            Screens.resetStartScreen();
            setState('START_SCREEN');
        }
    }

    console.log('[MAIN] ═══════════════════════════════════════');
    console.log('[MAIN] RAKETKA THE GAME v3 — Starting...');
    console.log('[MAIN] ═══════════════════════════════════════');

    // Global helpers for DebugMenu
    window.getAliveShips = () => {
        const list = [];
        if (Ship && !Ship.dead) list.push(Ship);
        if (typeof Ship2 !== 'undefined' && Ship2 && !Ship2.dead) list.push(Ship2);
        return list;
    };

    // Robust interface for DebugMenu
    window.setGamePaused = (p) => { paused = p; console.log('[DEBUG] Game paused:', p); };
    window.getGamePaused = () => paused;
    window.setGameTimer = (t) => { gameTimer = t; console.log('[DEBUG] Jumped to time:', t); };
    window.getGameState = () => gameState;

    // Wait for i18n to be ready before starting the game loop
    i18n.init().then(() => {
        requestAnimationFrame(gameLoop);
    });
})();
