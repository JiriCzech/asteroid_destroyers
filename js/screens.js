// ════════════════════════════════
// SYSTEM: UI System
// FILE: js/screens.js
// RESPONSIBLE FOR:
//   - Start Menu (with MP toggle)
//   - Upgrade shop and card selection UI
//   - Game Over and Leaderboard screens
// DEPENDS ON: Input, Audio, Camera, CONFIG, Upgrades, Abilities
// EXPOSES TO: All systems (Screens object)
// LAST MODIFIED: 2026-03-16
// ════════════════════════════════

const Screens = (() => {
    // --- INTRO SCREEN ---
    let introTimer = 0;

    // --- BOXART SCREEN ---
    const boxArtImg = new Image();
    boxArtImg.src = 'drawables/boxart.jpg';
    let boxArtTimer = 0;
    let boxArtLoaded = false;
    boxArtImg.onload = () => { boxArtLoaded = true; console.log('[SCREENS] Boxart loaded'); };

    function resetIntro() {
        introTimer = 0;
    }

    function resetBoxArt() {
        boxArtTimer = 0;
    }

    function updateBoxArt(dt) {
        boxArtTimer += dt;
        if (Input.pressed.confirm || Input.pressed.pause || Input.pressed.back) {
            return 'start_screen';
        }
        return null;
    }

    function drawBoxArt(ctx) {
        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, CONFIG.SCREEN_W, CONFIG.SCREEN_H);

        if (boxArtLoaded) {
            const imgW = boxArtImg.width;
            const imgH = boxArtImg.height;
            const screenW = CONFIG.SCREEN_W;
            const screenH = CONFIG.SCREEN_H;

            // Aspect fill / fit logic
            const scale = Math.min(screenW / imgW, screenH / imgH);
            const w = imgW * scale;
            const h = imgH * scale;
            const x = (screenW - w) / 2;
            const y = (screenH - h) / 2;

            ctx.save();
            if (boxArtTimer < 1.0) {
                ctx.globalAlpha = boxArtTimer;
            } else {
                ctx.globalAlpha = 1;
            }
            ctx.drawImage(boxArtImg, x, y, w, h);
            ctx.restore();
            
            if (boxArtTimer > 1.5) {
                // Jemnější, pomalejší a ne tak hluboký pulse (od 0.3 do 1.0)
                const pulse = Math.sin(boxArtTimer * 3) * 0.35 + 0.65;
                drawOutlinedText(ctx, 'STISKNI ENTER PRO POKRAČOVÁNÍ', screenW / 2, screenH - 60, `rgba(255,255,255,${pulse.toFixed(3)})`, 28, 'center', true);
            }
        }
    }

    // --- MENU BACKGROUND ASTEROIDS ---
    const MenuAsteroids = {
        init() {
            if (AsteroidManager.asteroids.length < 5) {
                // Spawn missing asteroids to keep menu busy
                for (let i = AsteroidManager.asteroids.length; i < 5; i++) {
                    const side = Math.floor(Math.random() * 4);
                    let x, y, vx, vy;
                    const speed = 20 + Math.random() * 40;
                    switch(side) {
                        case 0: // top
                            x = Math.random() * CONFIG.SCREEN_W; y = -100;
                            vx = (Math.random() - 0.5) * speed; vy = speed; break;
                        case 1: // right
                            x = CONFIG.SCREEN_W + 100; y = Math.random() * CONFIG.SCREEN_H;
                            vx = -speed; vy = (Math.random() - 0.5) * speed; break;
                        case 2: // bottom
                            x = Math.random() * CONFIG.SCREEN_W; y = CONFIG.SCREEN_H + 100;
                            vx = (Math.random() - 0.5) * speed; vy = -speed; break;
                        case 3: // left
                            x = -100; y = Math.random() * CONFIG.SCREEN_H;
                            vx = speed; vy = (Math.random() - 0.5) * speed; break;
                    }
                    
                    // We can use the exported `spawn()` function, which requires difficulty and type
                    // We'll pass a dummy difficulty just for the spawn calculation
                    AsteroidManager.spawn({
                        name: 'Menu',
                        speedMult: 0.5 + Math.random() * 0.5,
                        spawnInterval: 9999,
                        maxAsteroids: 5
                    });
                }
            }
        },
        update(dt) {
            this.init();
            // We pass a dummy difficulty object, we just want movement and screen wrapping
            // AsteroidManager handles screen wrapping inherently when objects go out of bounds too far
            AsteroidManager.update(dt, { speedMult: 0.5, spawnInterval: 9999, maxAsteroids: 5 });
        },
        draw(ctx) {
            // Draw asteroids with faint opacity
            ctx.globalAlpha = 0.5;
            AsteroidManager.draw(ctx);
            ctx.globalAlpha = 1.0;
        }
    };

    function updateIntroScreen(dt) {
        introTimer += dt;
        if (Input.pressed.confirm || Input.pressed.pause || Input.pressed.back || introTimer >= 3.0) {
            return 'start_screen';
        }
        return null;
    }

    function drawIntroScreen(ctx) {
        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, CONFIG.SCREEN_W, CONFIG.SCREEN_H);

        const cx = CONFIG.SCREEN_W / 2;
        const cy = CONFIG.SCREEN_H / 2;

        let alpha1 = 0, scale1 = 1;
        if (introTimer < 1.0) {
            alpha1 = introTimer;
        } else if (introTimer < 2.0) {
            alpha1 = 1;
        } else if (introTimer < 3.0) {
            alpha1 = Math.max(0, 1 - (introTimer - 2.0));
        }

        if (alpha1 > 0) {
            ctx.save();
            ctx.translate(cx, cy - 30);
            drawOutlinedText(ctx, 'Brainstorm Games presents', 0, 0, `rgba(255,255,255,${alpha1.toFixed(3)})`, 40, 'center', true);
            ctx.restore();
        }
    }

    // --- START SCREEN ---
    let startScreenTimer = 0;
    let startMenuState = 'ROOT'; // 'ROOT' or 'SELECTION'

    function resetStartScreen() {
        startScreenTimer = 5.0; // Skip animation
        startMenuState = 'ROOT';
        startMenuRow = 0;
    }

    let startSelectedColor = 1;
    let startP2Color = 4;
    
    // Načtení uložené barvy z localStorage
    try {
        const savedC1 = localStorage.getItem('raketka_p1_color');
        if (savedC1 !== null) startSelectedColor = parseInt(savedC1);
        const savedC2 = localStorage.getItem('raketka_p2_color');
        if (savedC2 !== null) startP2Color = parseInt(savedC2);
    } catch (e) {
        console.log('[SCREENS] LocalStorage nedovoleno pro načtení barvy');
    }

    let startShipAngle = 0;
    let multiplayerMode = false;
    let startMenuRow = 0;

    // Ship preview helper
    function drawShipPreview(ctx, x, y, angle, colorRgb, scale) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(angle);
        if (scale) ctx.scale(scale, scale);
        const r = Math.floor(colorRgb[0] * 255);
        const g = Math.floor(colorRgb[1] * 255);
        const b = Math.floor(colorRgb[2] * 255);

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
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.restore();
    }

    function getControlsHelp(screen) {
        if (screen === 'ROOT') return t('ui.controls.root', { move: '↑ ↓', confirm: 'ENTER / Ⓐ' });
        if (screen === 'SELECTION') return t('ui.controls.selection', { move: '↑ ↓', lr: '← →', confirm: 'ENTER / Ⓐ' });
        if (screen === 'UPGRADE') return t('ui.controls.upgrade', { lr: '← →', confirm: 'ENTER / Ⓐ' });
        if (screen === 'GAMEOVER_NICK') return t('ui.controls.gameover_nick', { move: '↑ ↓', confirm: 'ENTER / Ⓐ' });
        if (screen === 'GAMEOVER_DONE') return t('ui.controls.gameover_done', { confirm: 'ENTER / Ⓐ' });
        if (screen === 'LEADERBOARD') return t('ui.controls.leaderboard', { confirm: 'ENTER / Ⓐ' });
        return '';
    }

    function drawMenuShipCursor(ctx, x, y, time, color = '#fff') {
        ctx.save();
        ctx.translate(x, y);
        const pulse = Math.sin(time * 10) * 3;
        ctx.translate(pulse, 0); // Side pulse
        ctx.scale(0.8, 0.8);

        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(10, 0);
        ctx.lineTo(-6, -7);
        ctx.lineTo(-4, 0);
        ctx.lineTo(-6, 7);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
    }

    function drawOutlinedText(ctx, text, x, y, fill, size, align, bold) {
        ctx.textAlign = align || 'center';
        ctx.font = (bold ? 'bold ' : '') + size + 'px "Courier New", monospace';
        ctx.strokeStyle = 'rgba(0,0,0,0.8)';
        ctx.lineWidth = 3;
        ctx.lineJoin = 'round';
        ctx.strokeText(text, x, y);
        ctx.fillStyle = fill;
        ctx.fillText(text, x, y);
    }

    function drawStartScreen(ctx, time) {
        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, CONFIG.SCREEN_W, CONFIG.SCREEN_H);

        // --- ANIMATED BACKGROUND ---
        // We use Camera's stars but with an artificial drift
        const driftX = time * 20;
        const driftY = time * 10;
        ctx.save();
        // Temporarily modify camera to show movement in menu
        const oldCamX = Camera.x, oldCamY = Camera.y;
        Camera.setPos(driftX, driftY);
        Camera.drawStars(ctx, time);
        Camera.setPos(oldCamX, oldCamY);
        ctx.restore();

        // Draw menu asteroids
        MenuAsteroids.update(0.016); // Approximate dt for smooth menu animation
        MenuAsteroids.draw(ctx);

        const cx = CONFIG.SCREEN_W / 2;
        let cy = 80;

        const titleAlpha = Math.min(1, startScreenTimer / 1.5);
        const menuAlpha = Math.max(0, Math.min(1, (startScreenTimer - 1.8) / 1.0));

        // --- TITLE ---
        ctx.save();
        ctx.globalAlpha = titleAlpha;
        const titlePulse = Math.sin(time * 2) * 0.1 + 0.9;
        ctx.shadowBlur = 10;
        ctx.shadowColor = 'rgba(0, 150, 255, 0.4)';
        drawOutlinedText(ctx, `★ ${t('menu.start.title')} ★`, cx, cy, `rgba(255,255,255,${titlePulse.toFixed(3)})`, 44, 'center', true);
        ctx.restore();

        if (menuAlpha <= 0) return;

        ctx.save();
        ctx.globalAlpha = menuAlpha;

        // --- PANEL DECORATION REMOVED ---

        if (startMenuState === 'ROOT') {
            // === ROOT MENU ===
            cy = 280;
            const options = [
                t('menu.start.singleplayer'),
                t('menu.start.multiplayer'),
                t('menu.start.leaderboard'),
                t('menu.start.feedback'),
                t('menu.start.language')
            ];
    options.forEach((opt, i) => {
                const active = startMenuRow === i;
                let color = active ? '#fff' : '#888';

                const isSetting = opt === t('menu.start.feedback') || opt === t('menu.start.language');
                
                // Color logic
                if (opt === t('menu.start.leaderboard')) color = active ? '#ffd700' : '#b8860b';
                if (opt === t('menu.start.feedback')) color = active ? '#0ff' : '#088';
                if (opt === t('menu.start.language')) color = active ? '#fff' : '#aaa';

                // Draw separator before settings
                if (i === 3) {
                    const lineY = cy + i * 85 - 20;
                    ctx.save();
                    ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
                    ctx.lineWidth = 1;
                    ctx.beginPath();
                    ctx.moveTo(cx - 150, lineY);
                    ctx.lineTo(cx + 150, lineY);
                    ctx.stroke();
                    ctx.restore();
                }

                const y = cy + i * 85 + (isSetting ? 25 : (opt === t('menu.start.leaderboard') ? 5 : 0));

                ctx.save();
                ctx.translate(cx, y);

                if (active) {
                    if (opt === t('menu.start.singleplayer')) {
                        drawMenuShipCursor(ctx, -160, -8, time, '#fff');
                    } else if (opt === t('menu.start.multiplayer')) {
                        drawMenuShipCursor(ctx, -160, -8, time, '#fff');
                        drawMenuShipCursor(ctx, -195, -8, time, '#44aaff'); // Light blue for second ship
                    }
                }

                if (opt === t('menu.start.language')) {
                    // Draw flag instead of text (already translated to cx, y)
                    drawFlagIcon(ctx, 0, 0, i18n.getLang() === 'cs' ? 'cs' : 'en', active);
                } else {
                    drawOutlinedText(ctx, opt, 0, 0, color, 34, 'center', active);
                }
                ctx.restore();
            });

            // Version number (Subtle bottom right)
            ctx.save();
            ctx.textAlign = 'right';
            ctx.font = '14px "Courier New", monospace';
            ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
            ctx.fillText('version: 0.1.160326', CONFIG.SCREEN_W - 20, CONFIG.SCREEN_H - 20);
            ctx.restore();
        } else {
            // === SELECTION MENU ===
            cy = 180;
            startShipAngle += 0.02;
            const col1 = CONFIG.SHIP_COLORS[startSelectedColor].rgb;
            drawShipPreview(ctx, cx - (multiplayerMode ? 100 : 0), cy, startShipAngle, col1, 1.8);
            drawOutlinedText(ctx, t('menu.start.p1_short'), cx - (multiplayerMode ? 100 : 0), cy + 45, 'rgba(100,200,255,0.8)', 14, 'center', true);
            
            if (multiplayerMode) {
                const col2 = CONFIG.SHIP_COLORS[startP2Color].rgb;
                drawShipPreview(ctx, cx + 100, cy, -startShipAngle, col2, 1.8);
                drawOutlinedText(ctx, t('menu.start.p2_short'), cx + 100, cy + 45, 'rgba(255,200,100,0.8)', 14, 'center', true);
            }

            // === P1 color selection ===
            cy = 290;
            const p1Active = startMenuRow === 0;
            drawOutlinedText(ctx, t('menu.start.p1_color'), cx, cy, p1Active ? '#fff' : '#888', 18, 'center', true);
            drawColorRow(ctx, cx, cy + 35, startSelectedColor, p1Active);

            // === P2 color (if MP) ===
            if (multiplayerMode) {
                cy = 390;
                const p2Active = startMenuRow === 1;
                drawOutlinedText(ctx, t('menu.start.p2_color'), cx, cy, p2Active ? '#fff' : '#888', 18, 'center', true);
                drawColorRow(ctx, cx, cy + 35, startP2Color, p2Active);
            }

            // === Play button ===
            cy = multiplayerMode ? 520 : 450;
            const playRow = multiplayerMode ? 2 : 1;
            const playActive = startMenuRow === playRow;
            const playColor = playActive ? '#fff' : '#888';

            drawOutlinedText(ctx, t('menu.start.play_button'), cx, cy, playColor, 32, 'center', true);
            ctx.restore();

            // === Back button ===
            cy = multiplayerMode ? 590 : 520;
            const backRow = multiplayerMode ? 3 : 2;
            const backActive = startMenuRow === backRow;
            const backColor = backActive ? '#fff' : '#888';

            drawOutlinedText(ctx, t('menu.start.back_button'), cx, cy, backColor, 24, 'center', true);
            ctx.restore();
        }

        ctx.restore();
    }

    function drawFlagIcon(ctx, x, y, lang, active) {
        const w = 60;
        const h = 40;
        const rx = x - w / 2;
        const ry = y - h / 2;

        ctx.save();
        
        // Shadow/Glow for active
        if (active) {
            ctx.shadowBlur = 15;
            ctx.shadowColor = 'rgba(255,255,255,0.8)';
        }

        // Border
        ctx.strokeStyle = active ? '#fff' : '#666';
        ctx.lineWidth = 2;
        ctx.strokeRect(rx - 2, ry - 2, w + 4, h + 4);

        // Clip to flag area
        ctx.beginPath();
        ctx.rect(rx, ry, w, h);
        ctx.clip();

        if (lang === 'cs') {
            // CZECH FLAG
            // White top
            ctx.fillStyle = '#fff';
            ctx.fillRect(rx, ry, w, h / 2);
            // Red bottom
            ctx.fillStyle = '#d7141a';
            ctx.fillRect(rx, ry + h / 2, w, h / 2);
            // Blue triangle
            ctx.fillStyle = '#11457e';
            ctx.beginPath();
            ctx.moveTo(rx, ry);
            ctx.lineTo(rx + w / 2, ry + h / 2);
            ctx.lineTo(rx, ry + h);
            ctx.closePath();
            ctx.fill();
        } else {
            // UK FLAG (Simplified)
            // Blue base
            ctx.fillStyle = '#012169';
            ctx.fillRect(rx, ry, w, h);
            
            // White diagonals
            ctx.strokeStyle = '#fff';
            ctx.lineWidth = 6;
            ctx.beginPath();
            ctx.moveTo(rx, ry); ctx.lineTo(rx + w, ry + h);
            ctx.moveTo(rx + w, ry); ctx.lineTo(rx, ry + h);
            ctx.stroke();

            // Red diagonals
            ctx.strokeStyle = '#C8102E';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(rx, ry); ctx.lineTo(rx + w, ry + h);
            ctx.moveTo(rx + w, ry); ctx.lineTo(rx, ry + h);
            ctx.stroke();

            // White cross
            ctx.fillStyle = '#fff';
            ctx.fillRect(rx + w / 2 - 5, ry, 10, h);
            ctx.fillRect(rx, ry + h / 2 - 5, w, 10);

            // Red cross
            ctx.fillStyle = '#C8102E';
            ctx.fillRect(rx + w / 2 - 2, ry, 4, h);
            ctx.fillRect(rx, ry + h / 2 - 2, w, 4);
        }

        ctx.restore();
    }

    function drawColorRow(ctx, cx, y, selectedIdx, active) {
        const colors = CONFIG.SHIP_COLORS;
        const spacing = 70;
        const startX = cx - ((colors.length - 1) * spacing) / 2;
        colors.forEach((c, i) => {
            const x = startX + i * spacing;
            const selected = i === selectedIdx;

            const r = Math.floor(c.rgb[0] * 255);
            const g = Math.floor(c.rgb[1] * 255);
            const b = Math.floor(c.rgb[2] * 255);

            if (selected) {
                // Background removed as requested
            }

            ctx.beginPath();
            ctx.arc(x, y, 14, 0, Math.PI * 2);
            ctx.fillStyle = `rgb(${r},${g},${b})`;
            ctx.fill();

            if (selected && active) {
                ctx.strokeStyle = '#fff';
                ctx.lineWidth = 3;
                ctx.stroke();
            } else if (selected) {
                ctx.strokeStyle = 'rgba(255,255,255,0.5)';
                ctx.lineWidth = 2;
                ctx.stroke();
            }
        });
    }

    function getMaxMenuRow() {
        if (startMenuState === 'ROOT') return 4;
        return multiplayerMode ? 3 : 2;
    }

    function updateStartScreen(dt) {
        startScreenTimer += dt;
        if (startScreenTimer < 2.0) return null; // Wait for menu to appear

        if (Input.pressed.menuUp) {
            startMenuRow = Math.max(0, startMenuRow - 1);
            Audio.menuSelect();
        }
        if (Input.pressed.menuDown) {
            startMenuRow = Math.min(getMaxMenuRow(), startMenuRow + 1);
            Audio.menuSelect();
        }

        if (startMenuState === 'ROOT') {
            if (Input.pressed.confirm) {
                Audio.menuConfirm();
                if (startMenuRow === 0) { // Singleplayer
                    multiplayerMode = false;
                    startMenuState = 'SELECTION';
                    startMenuRow = 1; // Default to Play
                } else if (startMenuRow === 1) { // Multiplayer
                    multiplayerMode = true;
                    startMenuState = 'SELECTION';
                    startMenuRow = 2; // Default to Play
                } else if (startMenuRow === 2) { // Leaderboard
                    return { action: 'leaderboard' };
                } else if (startMenuRow === 3) { // Feedback
                    showFeedback();
                } else if (startMenuRow === 4) { // Language
                    i18n.toggleLanguage();
                }
            }
        } else {
            // SELECTION MENU
            if (Input.pressed.menuLeft) {
                if (startMenuRow === 0) {
                    startSelectedColor = (startSelectedColor - 1 + CONFIG.SHIP_COLORS.length) % CONFIG.SHIP_COLORS.length;
                    Audio.menuSelect();
                } else if (startMenuRow === 1 && multiplayerMode) {
                    startP2Color = (startP2Color - 1 + CONFIG.SHIP_COLORS.length) % CONFIG.SHIP_COLORS.length;
                    Audio.menuSelect();
                }
            }
            if (Input.pressed.menuRight) {
                if (startMenuRow === 0) {
                    startSelectedColor = (startSelectedColor + 1) % CONFIG.SHIP_COLORS.length;
                    Audio.menuSelect();
                } else if (startMenuRow === 1 && multiplayerMode) {
                    startP2Color = (startP2Color + 1) % CONFIG.SHIP_COLORS.length;
                    Audio.menuSelect();
                }
            }

            const playRow = multiplayerMode ? 2 : 1;
            const backRow = multiplayerMode ? 3 : 2;

            if (Input.pressed.back) {
                Audio.menuSelect();
                startMenuState = 'ROOT';
                startMenuRow = multiplayerMode ? 1 : 0;
            }

            if (Input.pressed.confirm) {
                if (startMenuRow === playRow) {
                    Audio.menuConfirm();
                    // Uložení barvy do localStorage
                    try {
                        localStorage.setItem('raketka_p1_color', startSelectedColor);
                        localStorage.setItem('raketka_p2_color', startP2Color);
                    } catch (e) {
                        console.log('[SCREENS] Nelze uložit barvu do LocalStorage');
                    }
                    return {
                        action: 'start',
                        colorIndex: startSelectedColor,
                        multiplayer: multiplayerMode,
                        p2ColorIndex: startP2Color,
                    };
                } else if (startMenuRow === backRow) {
                    Audio.menuSelect();
                    startMenuState = 'ROOT';
                    startMenuRow = multiplayerMode ? 1 : 0;
                } else {
                    startMenuRow = playRow;
                    Audio.menuSelect();
                }
            }
        }

        return null;
    }

    // --- COUNTDOWN / INTRO ---
    let countdownTimer = 0;
    let introFinished = false;

    function startCountdown() {
        countdownTimer = 0;
        introFinished = false;
        
        // Place ships MUCH further off-screen bottom to ensure they are hidden
        if (Ship) {
            Ship.worldX = CONFIG.WORLD_RADIUS / 2; 
            Ship.worldY = 3000; 
        }
        if (Ship2) {
            Ship2.worldX = CONFIG.WORLD_RADIUS / 2 + 100;
            Ship2.worldY = 3000;
        }
        console.log('[SCREENS] Visual Intro (delayed) started');
    }

    function updateCountdown(dt) {
        countdownTimer += dt;
        const delay = 0.3; // Short pause for 0.3s
        const flyDuration = 1.0; // Fast arrival over 1.0s
        const totalTime = delay + flyDuration;

        getAllShips().forEach(ship => {
            const startY = 3000;
            const endY = CONFIG.WORLD_RADIUS / 2;
            
            if (countdownTimer < delay) {
                ship.worldY = startY;
                ship.thrustPower = 0;
            } else {
                const flyProgress = Math.min(1, (countdownTimer - delay) / flyDuration);
                // Sharp ease out for "fast" feel
                const eased = 1 - Math.pow(1 - flyProgress, 3);
                ship.worldY = startY + (endY - startY) * eased;
                ship.thrustPower = flyProgress < 1.0 ? 1.0 : 0;
            }
            ship.vx = 0;
            ship.vy = 0;
        });

        if (countdownTimer >= totalTime) {
            return 'done';
        }
        return null;
    }

    function drawCountdown(ctx, time) {
        // Just the visual fly-in, no text
    }

    // --- UPGRADE SCREEN ---
    let upgradeCards = [];
    let upgradeSelected = 0;
    let shopZone = 0; // 0: Cards, 1: Shop, 2: Reroll Button, 3: Confirm Button
    let shopSelected = 0;
    let upgradePlayerNum = 1;
    let upgradePendingAbility = null; // Zvolená schopnost, aplikuje se až po POTVRDIT
    let rerollCount = 0;

    function showUpgradeScreen(playerNum) {
        upgradePlayerNum = playerNum;
        upgradePendingAbility = null;
        const abilitiesRef = (playerNum === 2 && Abilities2) ? Abilities2 : Abilities;
        upgradeCards = abilitiesRef ? abilitiesRef.pickRandom(3) : [];
        upgradeSelected = 1; // Center card
        shopZone = 0; 
        shopSelected = 0;
        rerollCount = 0;
        console.log('[SCREENS] Centered Overlay for Player', upgradePlayerNum);
    }

    function updateUpgradeScreen() {
        const itemCount = 6; // DAMAGE, FIRE_RATE, COOLDOWN, SPEED, LUCK, HEAL

        // Vertical Zone Switching (visual order: Cards→Reroll→Shop→Confirm)
        if (Input.pressed.menuDown) {
            if (shopZone === 0) { shopZone = 2; } // cards → reroll
            else if (shopZone === 2) { shopZone = 1; shopSelected = 0; } // reroll → shop
            else if (shopZone === 1) {
                if (shopSelected < itemCount - 1) shopSelected++;
                else { shopZone = 3; } // shop last item → confirm
            } else if (shopZone === 3) {
                // stay on confirm (bottom)
            }
            Audio.menuSelect();
        } else if (Input.pressed.menuUp) {
            if (shopZone === 3) { shopZone = 1; shopSelected = itemCount - 1; } // confirm → shop last
            else if (shopZone === 1) {
                if (shopSelected > 0) shopSelected--;
                else { shopZone = 2; } // shop first → reroll
            }
            else if (shopZone === 2) { shopZone = 0; } // reroll → cards
            Audio.menuSelect();
        }

        // Horizontal navigation
        if (shopZone === 0) {
            if (Input.pressed.menuRight) {
                upgradeSelected = (upgradeSelected + 1) % upgradeCards.length;
                Audio.menuSelect();
            } else if (Input.pressed.menuLeft) {
                upgradeSelected = (upgradeSelected - 1 + upgradeCards.length) % upgradeCards.length;
                Audio.menuSelect();
            }
        }
        
        // Shortcut for reroll
        if (Input.pressed.reroll || (Input.pressed.confirm && shopZone === 2)) {
            const wallet = CrystalManager.getWallet(upgradePlayerNum);
            const rCost = 3 + (rerollCount * 3);
            if (wallet.basic >= rCost) {
                if (Audio.upgrade) Audio.upgrade(); else Audio.menuConfirm();
                CrystalManager.addCrystals('basic', -rCost, upgradePlayerNum);
                rerollCount++;
                    upgradePendingAbility = null; // Reset pending selection on reroll
                const abilitiesRef = (upgradePlayerNum === 2 && Abilities2) ? Abilities2 : Abilities;
                upgradeCards = abilitiesRef ? abilitiesRef.pickRandom(3) : [];
                upgradeSelected = 1;
                shopZone = 0; // Return focus to cards after reroll
            } else {
                Audio.hit();
            }
        }

        if (Input.pressed.confirm) {
            if (shopZone === 0) {
                // Vybrat schopnost (nepokračuje hra – až po POTVRDIT)
                const card = upgradeCards[upgradeSelected];
                if (card) {
                    upgradePendingAbility = card;
                    Audio.menuConfirm();
                }
            } else if (shopZone === 1) {
                // Buy from shop
                const items = ['DAMAGE', 'FIRE_RATE', 'COOLDOWN', 'SPEED', 'LUCK', 'HEAL'];
                const id = items[shopSelected];
                const upRef = (upgradePlayerNum === 2 && Upgrades2) ? Upgrades2 : Upgrades;
                
                let success = false;
                if (id === 'HEAL') success = upRef.buyHeal();
                else success = upRef.upgrade(id);

                if (success) {
                    Audio.menuConfirm();
                    Particles.flash([255, 255, 255], 0.05);
                } else {
                    Audio.hit();
                }
            } else if (shopZone === 3) {
                // POTVRDIT – jediný způsob jak pokračovat ve hře
                Audio.menuConfirm();
                const card = upgradePendingAbility;
                upgradePendingAbility = null;
                if (card) {
                    const abs = (upgradePlayerNum === 2 && Abilities2) ? Abilities2 : Abilities;
                    abs.applyUpgrade(card);
                    return { action: 'selected', id: card.id };
                }
                return { action: 'skip' };
            }
        }
        
        if (Input.pressed.back) {
            Audio.menuConfirm();
            upgradePendingAbility = null;
            return { action: 'skip' };
        }
        
        return null;
    }

    function drawUpgradeScreen(ctx, time) {
        // Semi-transparent overlay
        ctx.fillStyle = 'rgba(0,0,10,0.8)';
        ctx.fillRect(0, 0, CONFIG.SCREEN_W, CONFIG.SCREEN_H);

        const isP2 = upgradePlayerNum === 2;
        const playerColor = isP2 ? '#ffaa44' : '#44aaff';
        const wallet = CrystalManager.getWallet(upgradePlayerNum);

        // Header (Scaled for FullHD)
        ctx.textAlign = 'center';
        drawOutlinedText(ctx, t('menu.upgrade.title'), CONFIG.SCREEN_W/2, 70, '#fff', 40, 'center', true);
        drawOutlinedText(ctx, isP2 ? t('menu.upgrade.player2') : t('menu.upgrade.player1'), CONFIG.SCREEN_W/2, 105, playerColor, 20, 'center', false);
        // Show tiered wallet in corner
        const gap = 55;
        const wx = CONFIG.SCREEN_W - 30;
        const wy = 60;
        
        CrystalManager.drawCrystalIcon(ctx, wx - 35, wy - 6, 8, 'special', time);
        drawOutlinedText(ctx, wallet.special.toString(), wx, wy, '#fd0', 16, 'right', true);
        
        CrystalManager.drawCrystalIcon(ctx, wx - gap - 35, wy - 6, 8, 'rare', time);
        drawOutlinedText(ctx, wallet.rare.toString(), wx - gap, wy, '#b5f', 16, 'right', true);
        
        CrystalManager.drawCrystalIcon(ctx, wx - gap * 2 - 35, wy - 6, 8, 'basic', time);
        drawOutlinedText(ctx, wallet.basic.toString(), wx - gap * 2, wy, '#0f8', 16, 'right', true);

        const centerX = CONFIG.SCREEN_W / 2;

        // --- TOP AREA: CARDS --- (Scaled for FullHD)
        const cardW = 190, cardH = 260;
        const spacing = 25;
        
        // Count ONLY regular cards for centering
        let normalCardsCount = upgradeCards.filter(c => !c.isEvolution).length;
        if (normalCardsCount === 0 && upgradeCards.length > 0) normalCardsCount = upgradeCards.length; // fallback just in case
        
        const totalNormalWidth = normalCardsCount * cardW + Math.max(0, normalCardsCount - 1) * spacing;
        const startX = centerX - totalNormalWidth / 2;
        const startY = 140;

        let currentNormalIndex = 0;
        upgradeCards.forEach((card, i) => {
            const isEvolution = card.isEvolution;
            let x;
            
            if (isEvolution && upgradeCards.length > 1) {
                // Evolution is a bonus card: place it to the right of the normal ones with a larger gap
                x = startX + totalNormalWidth + 60;
            } else {
                x = startX + currentNormalIndex * (cardW + spacing);
                currentNormalIndex++;
            }
            
            const y = startY;
            const focused = (shopZone === 0 && i === upgradeSelected);
            const isPending = upgradePendingAbility === card;

            // Karty – živé barvy, gradient, bez zašednutí
            const grad = ctx.createLinearGradient(x, y, x + cardW, y + cardH);
            if (isPending) {
                grad.addColorStop(0, 'rgba(100,180,120,0.6)');
                grad.addColorStop(1, 'rgba(60,140,100,0.5)');
            } else if (isEvolution) {
                // Golden evolution card
                grad.addColorStop(0, 'rgba(255,215,0,0.4)');
                grad.addColorStop(1, 'rgba(200,120,0,0.3)');
            } else if (focused) {
                grad.addColorStop(0, 'rgba(90,130,200,0.55)');
                grad.addColorStop(1, 'rgba(60,90,160,0.5)');
            } else {
                grad.addColorStop(0, 'rgba(70,95,150,0.5)');
                grad.addColorStop(1, 'rgba(50,70,120,0.45)');
            }
            ctx.fillStyle = grad;
            roundRect(ctx, x, y, cardW, cardH, 10);
            ctx.fill();
            
            ctx.strokeStyle = isPending ? '#fff' : (isEvolution ? '#ffd700' : (focused ? playerColor : 'rgba(140,170,220,0.5)'));
            ctx.lineWidth = isPending ? 5 : (focused || isEvolution ? 3 : 1.5);
            ctx.stroke();

            if (focused || isPending || isEvolution) {
                ctx.save();
                ctx.shadowBlur = isPending ? 35 : (isEvolution ? 30 : 25);
                ctx.shadowColor = isPending ? '#fff' : (isEvolution ? '#ffaa00' : playerColor);
                ctx.stroke();
                ctx.restore();
            }

            ctx.textAlign = 'center';
            ctx.font = '40px sans-serif';
            ctx.fillText(card.icon, x + cardW/2, y + 60);

            drawOutlinedText(ctx, card.name, x + cardW/2, y + 100, (focused || isPending || isEvolution) ? '#fff' : '#e8e8f0', 16, 'center', true);
            
            if (isEvolution) {
                drawOutlinedText(ctx, t('menu.upgrade.evolution'), x + cardW/2, y + 125, '#ffd700', 14, 'center', true);
            } else {
                drawOutlinedText(ctx, card.rankRoman, x + cardW/2, y + 125, (focused || isPending) ? '#ff9200' : '#d98', 12, 'center', true);
            }

            if (isPending) {
                drawOutlinedText(ctx, t('menu.upgrade.selected'), x + cardW/2, y + 148, '#4fc', 11, 'center', true);
            }

            ctx.font = '11px sans-serif';
            ctx.fillStyle = (focused || isPending || isEvolution) ? '#fff' : '#c8d0e0';
            wrapText(ctx, card.desc, x + cardW/2, y + (isPending ? 168 : 160), cardW - 20, 15);
        });

        // --- REROLL BUTTON (under cards) ---
        const rerollCost = 3 + (rerollCount * 3);
        const canReroll = wallet.basic >= rerollCost;
        const rrW = 220;
        const rrH = 50;
        const rrX = centerX - rrW / 2;
        const rrY = startY + cardH + 40;
        
        const isRrFocused = shopZone === 2;
        ctx.save();
        if (isRrFocused) {
            ctx.shadowBlur = 15;
            ctx.shadowColor = '#4df';
            ctx.fillStyle = 'rgba(80,120,200,0.7)';
            ctx.strokeStyle = '#fff'; // White border for focus
        } else {
            ctx.fillStyle = 'rgba(40,40,60,0.5)';
            ctx.strokeStyle = '#557';
        }
        roundRect(ctx, rrX, rrY, rrW, rrH, 10);
        ctx.fill();
        ctx.lineWidth = isRrFocused ? 3 : 2;
        ctx.stroke();
        ctx.restore();
        
        drawOutlinedText(ctx, t('menu.upgrade.reroll'), centerX, rrY + 20, canReroll ? '#fff' : '#aaa', 15, 'center', true);
        
        // Horizontal layout for cost inside button
        const costStr = rerollCost.toString();
        ctx.font = 'bold 16px sans-serif';
        const costW = ctx.measureText(costStr).width;
        const iconSize = 7;
        const totalW = iconSize * 2 + 10 + costW; // icon + gap + text
        const costXStart = centerX - totalW / 2;
        
        drawCrystalIcon(ctx, costXStart + iconSize, rrY + 38, iconSize, time);
        drawOutlinedText(ctx, costStr, costXStart + iconSize * 2 + 6, rrY + 38, canReroll ? '#0f8' : '#f44', 16, 'left', true);

        // --- PASSIVE SHOP (compact, no verbose descriptions) ---
        const listY = rrY + rrH + 30; // Shifted list down to match rrY
        const passiveItems = ['DAMAGE', 'FIRE_RATE', 'COOLDOWN', 'SPEED', 'LUCK'];
        const rowH = 38;
        const upgradesRef = (upgradePlayerNum === 2 && Upgrades2) ? Upgrades2 : Upgrades;

        // Max level bonus descriptions (shown only at MAX)
        const maxBonusText = {
            'DAMAGE': t('upgrades.damage.bonus'),
            'FIRE_RATE': t('upgrades.fire_rate.bonus'),
            'COOLDOWN': t('upgrades.cooldown.bonus'),
            'SPEED': t('upgrades.speed.bonus'),
            'LUCK': t('upgrades.luck.bonus'),
        };

        passiveItems.forEach((id, i) => {
            const y = listY + i * rowH;
            const focused = (shopZone === 1 && i === shopSelected);
            const w = 520;
            const x = centerX - w/2;

            ctx.save();
            if (focused) {
                ctx.fillStyle = 'rgba(100,150,255,0.15)';
                roundRect(ctx, x - 10, y - 5, w + 20, rowH - 5, 5);
                ctx.fill();
                ctx.strokeStyle = '#6495ED';
                ctx.lineWidth = 2;
                ctx.stroke();
            }

            const cfg = CONFIG.PASSIVE_UPGRADES[id];
            const lv = upgradesRef ? upgradesRef.getLevel(id) : 0;
            const cost = upgradesRef ? upgradesRef.getCost(id) : { type: 'basic', amount: 999 };

            ctx.textAlign = 'left';
            ctx.font = '16px sans-serif';
            ctx.fillStyle = focused ? '#fff' : '#ccc';
            ctx.fillText(cfg.icon, x, y + 22);
            drawOutlinedText(ctx, t(`upgrades.${id.toLowerCase()}.name`), x + 30, y + 19, focused ? '#fff' : '#ccc', 13, 'left', true);

            // Progress blocks
            const maxLv = 5;
            for (let b = 0; b < maxLv; b++) {
                const active = b < lv;
                ctx.fillStyle = active ? (focused ? '#2fd' : '#1db') : 'rgba(60,80,110,0.6)';
                if (active && focused) { ctx.shadowBlur = 8; ctx.shadowColor = '#2fd'; }
                ctx.fillRect(x + 170 + b * 26, y + 10, 20, 16);
                ctx.shadowBlur = 0;
            }

            // Cost or MAX indicator
            const walletNow = CrystalManager.getWallet(upgradePlayerNum);
            const canAfford = walletNow[cost.type] >= cost.amount;
            if (lv >= 5) {
                drawOutlinedText(ctx, '★', x + 170 + 5 * 26 + 5, y + 24, '#ffd700', 16, 'left', true);
                // Show max bonus description
                drawOutlinedText(ctx, maxBonusText[id] || '', x + 170 + 5 * 26 + 25, y + 21, '#ffd700', 11, 'left', false);
            } else {
                let costColor = '#0f8';
                let crystalType = 'basic';
                if (cost.type === 'rare') { costColor = '#b5f'; crystalType = 'rare'; }
                if (cost.type === 'special') { costColor = '#fd0'; crystalType = 'special'; }
                CrystalManager.drawCrystalIcon(ctx, x + w - 50, y + 16, 7, crystalType, time);
                drawOutlinedText(ctx, String(cost.amount), x + w - 5, y + 22, canAfford ? costColor : '#f44', 16, 'right', true);
            }
            ctx.restore();
        });

        // --- HEAL (visually separated) ---
        const healY = listY + passiveItems.length * rowH + 10;
        {
            const focused = (shopZone === 1 && shopSelected === 5);
            const w = 520;
            const x = centerX - w/2;

            // Separator line
            ctx.strokeStyle = 'rgba(255,255,255,0.15)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(x, healY - 5);
            ctx.lineTo(x + w, healY - 5);
            ctx.stroke();

            ctx.save();
            if (focused) {
                ctx.fillStyle = 'rgba(255,100,100,0.15)';
                roundRect(ctx, x - 10, healY, w + 20, rowH - 5, 5);
                ctx.fill();
                ctx.strokeStyle = '#ff6688';
                ctx.lineWidth = 2;
                ctx.stroke();
            }

            const healCfg = CONFIG.PASSIVE_UPGRADES['HEAL'];
            const healCost = upgradesRef ? upgradesRef.getCost('HEAL') : { type: 'basic', amount: 999 };
            const walletNow = CrystalManager.getWallet(upgradePlayerNum);
            const canAffordHeal = walletNow[healCost.type] >= healCost.amount;

            ctx.textAlign = 'left';
            ctx.font = '16px sans-serif';
            ctx.fillStyle = focused ? '#fff' : '#ccc';
            ctx.fillText(healCfg.icon, x, healY + 22);
            drawOutlinedText(ctx, t('upgrades.heal.name'), x + 30, healY + 19, focused ? '#ff8' : '#ccc', 13, 'left', true);

            CrystalManager.drawCrystalIcon(ctx, x + w - 50, healY + 16, 7, 'basic', time);
            drawOutlinedText(ctx, String(healCost.amount), x + w - 5, healY + 22, canAffordHeal ? '#0f8' : '#f44', 16, 'right', true);
            ctx.restore();
        }

        // --- CONFIRM BUTTON ---
        const btnY = healY + rowH + 15;
        const focused = (shopZone === 3);
        const btnW = 240, btnH = 50;

        ctx.save();
        if (focused) {
            const pulse = Math.sin(time * 5) * 0.08 + 1.0;
            ctx.translate(centerX, btnY + btnH/2);
            ctx.scale(pulse, pulse);
            ctx.translate(-centerX, -(btnY + btnH/2));
        }

        const btnGrad = ctx.createLinearGradient(centerX - btnW/2, btnY, centerX + btnW/2, btnY + btnH);
        if (focused) {
            btnGrad.addColorStop(0, 'rgba(80,140,220,0.6)');
            btnGrad.addColorStop(1, 'rgba(50,90,170,0.55)');
        } else {
            btnGrad.addColorStop(0, 'rgba(60,95,150,0.45)');
            btnGrad.addColorStop(1, 'rgba(40,65,110,0.4)');
        }
        ctx.fillStyle = btnGrad;
        roundRect(ctx, centerX - btnW/2, btnY, btnW, btnH, 12);
        ctx.fill();

        ctx.strokeStyle = focused ? playerColor : 'rgba(120,160,220,0.4)';
        ctx.lineWidth = focused ? 3.0 : 1.8;
        ctx.stroke();
        if (focused) {
            ctx.shadowBlur = 22;
            ctx.shadowColor = playerColor;
            ctx.stroke();
        }

        drawOutlinedText(ctx, t('menu.upgrade.confirm'), centerX, btnY + 32, focused ? '#fff' : '#aac', 20, 'center', true);
        ctx.restore();
    }

    // --- GAME OVER ---
    let goNick = ['A', 'A', 'A'];
    let goNickPos = 0;
    let goSaved = false;
    let goScore = 0;
    let goTime = 0;
    let goLevel = 0;
    let goIsMP = false;

    function showGameOver(score, gameTime, level, isMP = false) {
        // Load last used nickname
        const savedNick = localStorage.getItem('raketka_last_nick');
        if (savedNick && savedNick.length === 3) {
            goNick = savedNick.split('');
        } else {
            goNick = ['A', 'A', 'A'];
        }
        
        goNickPos = 0;
        goSaved = false;
        goScore = score;
        goTime = gameTime;
        goLevel = level;
        goIsMP = isMP;
        Audio.gameOver();
        console.log('[SCREENS] Game Over — score:', score, 'time:', gameTime.toFixed(1), 'level:', level, 'MP:', isMP);
    }

    function updateGameOver() {
        if (goSaved) {
            if (Input.pressed.confirm || Input.pressed.back) {
                console.log('[SCREENS] Game Over → Leaderboard');
                return { action: 'leaderboard' };
            }
            return null;
        }

        let inputHandled = false;

        // 1. Keyboard direct typing (Highest Priority)
        if (Input.lastChar) {
            goNick[goNickPos] = Input.lastChar;
            Audio.menuSelect();
            // Auto advance
            if (goNickPos < 2) {
                goNickPos++;
            }
            inputHandled = true;
        }

        // 2. Horizontal navigation (Only if didn't type)
        if (!inputHandled) {
            if (Input.pressed.menuLeft) {
                goNickPos = (goNickPos - 1 + 3) % 3;
                Audio.menuSelect();
                inputHandled = true;
            } else if (Input.pressed.menuRight) {
                goNickPos = (goNickPos + 1) % 3;
                Audio.menuSelect();
                inputHandled = true;
            }
        }

        // 3. Vertical selection (Only if didn't navigate or type)
        if (!inputHandled) {
            if (Input.pressed.menuUp) {
                const current = goNick[goNickPos];
                let code = current.charCodeAt(0);
                code++;
                if (code > 90) code = 65; // Wrap Z -> A
                goNick[goNickPos] = String.fromCharCode(code);
                Audio.menuSelect();
            } else if (Input.pressed.menuDown) {
                const current = goNick[goNickPos];
                let code = current.charCodeAt(0);
                code--;
                if (code < 65) code = 90; // Wrap A -> Z
                goNick[goNickPos] = String.fromCharCode(code);
                Audio.menuSelect();
            }
        }

        // 4. Confirmation
        if (Input.pressed.confirm) {
            // Special Case: If we just typed the 3rd char, and hit Enter in the same frame, 
            // lastChar block handled the write/advance. 
            // We want to save IF we are on the last char OR we just finished typing it.

            if (goNickPos < 2 && !Input.lastChar) {
                // Manual advance if not at end and didn't just type
                goNickPos++;
                Audio.menuSelect();
            } else {
                const nick = goNick.join('');
                localStorage.setItem('raketka_last_nick', nick);

                Leaderboard.save({
                    nick, score: goScore, time: goTime, level: goLevel,
                    shipColor: Ship.colorIndex,
                }, goIsMP);
                goSaved = true;
                Audio.menuConfirm();
                console.log('[SCREENS] Score saved! Nick:', nick, 'MP:', goIsMP);
            }
        }

        return null;
    }

    function drawGameOver(ctx, time) {
        ctx.fillStyle = 'rgba(0,0,0,0.85)';
        ctx.fillRect(0, 0, CONFIG.SCREEN_W, CONFIG.SCREEN_H);

        const driftX = time * 20;
        const driftY = time * 10;
        ctx.save();
        const oldCamX = Camera.x, oldCamY = Camera.y;
        Camera.setPos(driftX, driftY);
        Camera.drawStars(ctx, time);
        Camera.setPos(oldCamX, oldCamY);
        ctx.restore();

        const cx = CONFIG.SCREEN_W / 2;

        drawOutlinedText(ctx, t('menu.game_over.title'), cx, 150, '#ff4444', 44, 'center', true);

        const mins = Math.floor(goTime / 60);
        const secs = Math.floor(goTime % 60);
        drawOutlinedText(ctx, `${t('menu.game_over.time')} ${mins}:${secs.toString().padStart(2, '0')}   ${t('menu.game_over.level')} ${goLevel}`, cx, 210, '#ddd', 22, 'center', false);
        drawOutlinedText(ctx, `${t('menu.game_over.score')} ${goScore.toLocaleString()}`, cx, 270, '#ffd700', 34, 'center', true);

        if (!goSaved) {
            drawOutlinedText(ctx, t('menu.game_over.enter_nick'), cx, 340, 'rgba(200,200,255,0.7)', 20, 'center', false);

            const letterSpacing = 75;
            const nickStartX = cx - letterSpacing;
            goNick.forEach((letter, i) => {
                const lx = nickStartX + i * letterSpacing;
                const selected = i === goNickPos;

                drawOutlinedText(ctx, letter, lx, 410, selected ? '#fff' : 'rgba(255,255,255,0.4)', 48, 'center', true);

                if (selected) {
                    drawOutlinedText(ctx, '▲', lx, 360, 'rgba(200,200,255,0.6)', 22, 'center', false);
                    drawOutlinedText(ctx, '▼', lx, 450, 'rgba(200,200,255,0.6)', 22, 'center', false);
                }
            });

            const savePulse = Math.sin(time * 5) * 0.2 + 0.8;
            drawOutlinedText(ctx, t('menu.game_over.save'), cx, 510, `rgba(255,255,255,${savePulse.toFixed(2)})`, 22, 'center', true);
        } else {
            const pulse = Math.sin(time * 4) * 0.2 + 0.8;
            drawOutlinedText(ctx, `✓ ${t('menu.game_over.saved_as')} ${goNick.join('')}`, cx, 410, '#4f4', 22, 'center', false);
            drawOutlinedText(ctx, t('menu.game_over.continue'), cx, 480, `rgba(200,200,200,${pulse.toFixed(2)})`, 22, 'center', true);
        }

    }

    // --- LEADERBOARD ---
    let lbHighlightNick = '';
    let lbHighlightScore = 0;
    let lbMultiplayerTab = false;

    function showLeaderboard(nick, score, isMP = false) {
        lbHighlightNick = nick;
        lbHighlightScore = score;
        lbMultiplayerTab = isMP;
        Leaderboard.refreshFromCloud(); // Trigger async refresh
        console.log('[SCREENS] Leaderboard shown, MP:', isMP);
    }

    function updateLeaderboard() {
        if (Input.pressed.menuLeft || Input.pressed.menuRight) {
            lbMultiplayerTab = !lbMultiplayerTab;
            Audio.menuSelect();
        }
        if (Input.pressed.confirm || Input.pressed.back) {
            console.log('[SCREENS] Leaderboard → restart');
            return { action: 'restart' };
        }
        return null;
    }

    function drawLeaderboard(ctx, time) {
        ctx.fillStyle = 'rgba(0,0,10,0.95)';
        ctx.fillRect(0, 0, CONFIG.SCREEN_W, CONFIG.SCREEN_H);

        const driftX = time * 20;
        const driftY = time * 10;
        ctx.save();
        const oldCamX = Camera.x, oldCamY = Camera.y;
        Camera.setPos(driftX, driftY);
        Camera.drawStars(ctx, time);
        Camera.setPos(oldCamX, oldCamY);
        ctx.restore();

        const cx = CONFIG.SCREEN_W / 2;

        const title = lbMultiplayerTab ? t('ui.leaderboard.multiplayer') : t('ui.leaderboard.singleplayer');
        const titleColor = lbMultiplayerTab ? '#f0f' : '#0ff';
        drawOutlinedText(ctx, title, cx, 100, titleColor, 34, 'center', true);

        const top10 = Leaderboard.getTop10(lbMultiplayerTab);
        const startY = 180;
        const lineH = 50;

        top10.forEach((entry, i) => {
            const y = startY + i * lineH;
            const isHL = entry.nick === lbHighlightNick && entry.score === lbHighlightScore;

            if (isHL) {
                ctx.fillStyle = 'rgba(255,215,0,0.1)';
                ctx.fillRect(cx - 180, y - 18, 360, lineH - 2);
            }

            const color = isHL ? '#ffd700' : (i < 3 ? '#fff' : '#888');
            const prefix = isHL ? '▶ ' : '  ';

            // Better centering for columns
            ctx.save();
            ctx.textAlign = 'left';
            drawOutlinedText(ctx, `${prefix}${(i + 1).toString().padStart(2, ' ')}. ${entry.nick}`, cx - 180, y, color, 20, 'left', true);
            drawOutlinedText(ctx, entry.score.toLocaleString(), cx + 180, y, color, 20, 'right', true);
            ctx.restore();
        });

        if (top10.length === 0) {
            drawOutlinedText(ctx, t('ui.leaderboard.no_records'), cx, startY + 40, '#666', 16, 'center', false);
        }

        const pulse = Math.sin(time * 3) * 0.3 + 0.7;
        drawOutlinedText(ctx, t('ui.leaderboard.back'), cx, CONFIG.SCREEN_H - 90, `rgba(200,200,200,${pulse.toFixed(2)})`, 24, 'center', true);

        // Dynamic Footer
        const helpText = getControlsHelp('LEADERBOARD');
        drawOutlinedText(ctx, helpText, cx, CONFIG.SCREEN_H - 35, 'rgba(255,255,255,0.4)', 14, 'center', false);

    }

    // --- HELPERS ---
    // Kreslí ikonu krystalu jako ve hře (diamond shape, cyan/zelená)
    function drawCrystalIcon(ctx, centerX, centerY, size, time) {
        const pulse = time ? Math.sin(time * 5) * 0.15 + 0.85 : 1;
        const s = size * pulse;
        ctx.save();
        ctx.translate(centerX, centerY);
        ctx.beginPath();
        ctx.moveTo(0, -s * 1.4);
        ctx.lineTo(s * 0.7, 0);
        ctx.lineTo(0, s * 1.4);
        ctx.lineTo(-s * 0.7, 0);
        ctx.closePath();
        ctx.fillStyle = 'rgba(0, 255, 180, 0.9)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(150, 255, 230, 0.95)';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, -s * 0.7);
        ctx.lineTo(0, s * 0.7);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
        ctx.lineWidth = 0.8;
        ctx.stroke();
        ctx.restore();
    }

    function roundRect(ctx, x, y, w, h, r) {
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.lineTo(x + w - r, y);
        ctx.quadraticCurveTo(x + w, y, x + w, y + r);
        ctx.lineTo(x + w, y + h - r);
        ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
        ctx.lineTo(x + r, y + h);
        ctx.quadraticCurveTo(x, y + h, x, y + h - r);
        ctx.lineTo(x, y + r);
        ctx.quadraticCurveTo(x, y, x + r, y);
        ctx.closePath();
    }

    function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
        const words = text.split(' ');
        let line = '';
        let lineY = y;
        words.forEach(word => {
            const test = line + word + ' ';
            if (ctx.measureText(test).width > maxWidth && line) {
                ctx.fillText(line.trim(), x, lineY);
                line = word + ' ';
                lineY += lineHeight;
            } else { line = test; }
        });
        ctx.fillText(line.trim(), x, lineY);
    }

    function drawPauseAbilities(ctx, ship1, abilities1, upgrades1, ship2, abilities2, upgrades2, isMultiplayer) {
        const drawPlayerPanel = (x, y, playerNum, ship, abilities, upgrades) => {
            if (!ship) return;
            const w = 320;
            
            // Panel background
            ctx.fillStyle = 'rgba(20, 30, 50, 0.8)';
            roundRect(ctx, x - w/2, y, w, 280, 10);
            ctx.fill();
            
            // Player title
            const color = playerNum === 1 ? '#0ff' : '#f0f';
            drawOutlinedText(ctx, `${t('menu.pause.player')} ${playerNum}`, x, y + 30, color, 20, 'center', true);
 
            if (ship.dead) {
                drawOutlinedText(ctx, t('menu.pause.destroyed'), x, y + 150, '#f44', 30, 'center', true);
                return;
            }
 
            // Active Abilities
            drawOutlinedText(ctx, t('menu.pause.abilities_label'), x - w/2 + 20, y + 70, '#aaa', 14, 'left', true);
            const acquired = abilities ? abilities.getAcquiredSummary() : [];
            if (acquired.length === 0) {
                drawOutlinedText(ctx, t('ui.leaderboard.no_records'), x - w/2 + 40, y + 100, '#666', 14, 'left', false);
            } else {
                acquired.forEach((ab, i) => {
                    const rowY = y + 95 + i * 25;
                    ctx.textAlign = 'left';
                    ctx.font = '16px sans-serif';
                    ctx.fillStyle = '#fff';
                    ctx.fillText(ab.icon, x - w/2 + 40, rowY + 5);
                    const cStr = `rgb(${ab.color.join(',')})`;
                    drawOutlinedText(ctx, t(`abilities.${ab.id}.name`), x - w/2 + 70, y + 95 + i * 25, cStr, 14, 'left', false);
                    drawOutlinedText(ctx, ab.rankRoman, x + w/2 - 40, y + 95 + i * 25, '#ffd700', 14, 'right', true);
                });
            }
 
            // Passive Upgrades
            drawOutlinedText(ctx, t('menu.pause.upgrades_label'), x - w/2 + 20, y + 190, '#aaa', 14, 'left', true);
            const passives = ['DAMAGE', 'FIRE_RATE', 'COOLDOWN', 'SPEED', 'LUCK'];
            passives.forEach((id, i) => {
                const px = x - w/2 + 40 + (i * 50);
                const py = y + 215;
                const lv = upgrades ? upgrades.getLevel(id) : 0;
                const icon = CONFIG.PASSIVE_UPGRADES[id].icon;
                
                ctx.textAlign = 'center';
                ctx.font = '16px sans-serif';
                ctx.fillStyle = lv > 0 ? '#fff' : '#555';
                ctx.fillText(icon, px, py);
                
                // Blocks
                for(let b=0; b<5; b++) {
                    ctx.fillStyle = b < lv ? '#2fd' : 'rgba(255,255,255,0.1)';
                    ctx.fillRect(px - 10 + b*4, py + 10, 3, 6);
                }
            });
        };

        const cy = CONFIG.SCREEN_H / 2;
        if (isMultiplayer) {
            drawPlayerPanel(CONFIG.SCREEN_W / 2 - 200, cy - 80, 1, ship1, abilities1, upgrades1);
            drawPlayerPanel(CONFIG.SCREEN_W / 2 + 200, cy - 80, 2, ship2, abilities2, upgrades2);
        } else {
            drawPlayerPanel(CONFIG.SCREEN_W / 2, cy - 80, 1, ship1, abilities1, upgrades1);
        }
    }

    // --- FEEDBACK OVERLAY ---
    let feedbackVisible = false;

    function showFeedback() {
        feedbackVisible = true;
        const overlay = document.getElementById('feedback-overlay');
        if (overlay) {
            overlay.style.display = 'flex';
            // Localize form
            const card = overlay.querySelector('#feedback-card');
            if (card) {
                card.querySelector('h2').innerText = t('ui.feedback.title');
                card.querySelector('p').innerText = t('ui.feedback.desc');
                card.querySelector('label[for="fb-name"]').innerText = t('ui.feedback.name_label');
                card.querySelector('#fb-name').placeholder = t('ui.feedback.name_placeholder');
                card.querySelector('label[for="fb-email"]').innerText = t('ui.feedback.email_label');
                card.querySelector('#fb-email').placeholder = t('ui.feedback.email_placeholder');
                card.querySelector('label[for="fb-msg"]').innerText = t('ui.feedback.msg_label');
                card.querySelector('#fb-msg').placeholder = t('ui.feedback.msg_placeholder');
                card.querySelector('.btn-cancel').innerText = t('ui.feedback.cancel');
                card.querySelector('.btn-submit').innerText = t('ui.feedback.submit');
            }
        }
        // Show cursor while form is open
        document.getElementById('gameCanvas').style.cursor = 'default';
        console.log('[SCREENS] Feedback form opened');
    }

    function hideFeedback() {
        feedbackVisible = false;
        const overlay = document.getElementById('feedback-overlay');
        if (overlay) overlay.style.display = 'none';
        // Hide cursor again
        document.getElementById('gameCanvas').style.cursor = 'none';
        console.log('[SCREENS] Feedback form closed');
    }

    function isFeedbackVisible() {
        return feedbackVisible;
    }

    // Initialize AJAX feedback submission
    function initFeedbackForm() {
        const form = document.getElementById('feedback-form');
        if (!form) return;

        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            const submitBtn = form.querySelector('.btn-submit');
            const originalText = submitBtn.innerText;
            submitBtn.innerText = t('ui.feedback.sending');
            submitBtn.disabled = true;

            const formData = new FormData(form);
            try {
                const response = await fetch(form.action, {
                    method: 'POST',
                    body: formData,
                    headers: { 'Accept': 'application/json' }
                });

                if (response.ok) {
                    alert(t('ui.feedback.success'));
                    form.reset();
                    hideFeedback();
                } else {
                    const data = await response.json();
                    const errorMsg = data.errors ? data.errors.map(err => err.message).join(', ') : (data.error || 'Neznámá chyba');
                    alert(t('ui.feedback.error') + errorMsg);
                    console.error('[FEEDBACK] Error:', data);
                }
            } catch (error) {
                alert(t('ui.feedback.error_conn'));
            } finally {
                submitBtn.innerText = originalText;
                submitBtn.disabled = false;
            }
        });
    }

    // Auto-init for some modules
    setTimeout(initFeedbackForm, 100); 

    return {
        resetIntro, updateIntroScreen, drawIntroScreen,
        resetBoxArt, updateBoxArt, drawBoxArt,
        resetStartScreen, drawStartScreen, updateStartScreen,
        get startSelectedColor() { return startSelectedColor; },
        get multiplayerMode() { return multiplayerMode; },
        startCountdown, updateCountdown, drawCountdown,
        showUpgradeScreen, updateUpgradeScreen, drawUpgradeScreen,
        showGameOver, updateGameOver, drawGameOver,
        showLeaderboard, updateLeaderboard, drawLeaderboard,
        drawOutlinedText, drawMenuShipCursor, drawPauseAbilities,
        showFeedback, hideFeedback, isFeedbackVisible,
        get goNick() { return goNick; },
        get goScore() { return goScore; },
        get upgradePlayerNum() { return upgradePlayerNum; },
    };
})();

console.log('[SCREENS] Screens module loaded (with MP toggle, per-player upgrades)');
