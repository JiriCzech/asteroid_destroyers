// =============================================================================
// screens.js — Start (with MP toggle), Countdown, Upgrade (per-player), GameOver, Leaderboard
// =============================================================================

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
        if (Input.pressed.confirm || Input.pressed.pause || boxArtTimer >= 4.0) {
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

            ctx.drawImage(boxArtImg, x, y, w, h);
        }

        // Optional: fade in/out or just simple display
        if (boxArtTimer < 0.5) {
            ctx.fillStyle = `rgba(0,0,0,${(1 - boxArtTimer / 0.5).toFixed(2)})`;
            ctx.fillRect(0, 0, CONFIG.SCREEN_W, CONFIG.SCREEN_H);
        } else if (boxArtTimer > 3.5) {
            ctx.fillStyle = `rgba(0,0,0,${((boxArtTimer - 3.5) / 0.5).toFixed(2)})`;
            ctx.fillRect(0, 0, CONFIG.SCREEN_W, CONFIG.SCREEN_H);
        }
    }

    function updateIntroScreen(dt) {
        introTimer += dt;
        if (Input.pressed.confirm || Input.pressed.pause || introTimer >= 6.0) {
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
            scale1 = 0.9 + introTimer * 0.1;
        } else if (introTimer < 4.5) {
            alpha1 = 1;
            scale1 = 1.0 + (introTimer - 1.0) * 0.015;
        } else if (introTimer < 5.5) {
            alpha1 = Math.max(0, 1 - (introTimer - 4.5));
            scale1 = 1.0525 + (introTimer - 4.5) * 0.05;
        }

        if (alpha1 > 0) {
            ctx.save();
            ctx.translate(cx, cy - 20);
            ctx.scale(scale1, scale1);
            drawOutlinedText(ctx, 'Brainstorm Games presents', 0, 0, `rgba(255,255,255,${alpha1.toFixed(3)})`, 34, 'center', true);
            ctx.restore();
        }

        if (introTimer > 2.5 && introTimer < 5.5) {
            let alpha2 = 0;
            if (introTimer < 3.5) alpha2 = introTimer - 2.5;
            else if (introTimer < 4.5) alpha2 = 1;
            else alpha2 = Math.max(0, 1 - (introTimer - 4.5));

            ctx.save();
            ctx.translate(cx, cy + 30);
            drawOutlinedText(ctx, 'in cooperation with AI', 0, 0, `rgba(100,200,255,${alpha2.toFixed(3)})`, 20, 'center', false);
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
        ctx.moveTo(20, 0);
        ctx.lineTo(-12, -14);
        ctx.lineTo(-8, 0);
        ctx.lineTo(-12, 14);
        ctx.closePath();
        ctx.lineJoin = 'round';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.4)';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.restore();
    }

    function getControlsHelp(screenState) {
        const isGP = Input.isGamepadConnected(0);
        const confirm = isGP ? 'A' : 'Enter';
        const back = isGP ? 'B' : 'Esc';
        const move = isGP ? 'D-Pad' : '↑↓';
        const lr = isGP ? '← →' : '← →';

        switch (screenState) {
            case 'ROOT': return `${move} menu | ${confirm} potvrdit`;
            case 'SELECTION': return `${move} menu | ${lr} barva | ${confirm} potvrdit`;
            case 'UPGRADE': return `${lr} výběr | ${confirm} potvrdit`;
            case 'GAMEOVER_NICK': return `${move} písmeno | ${confirm} další/uložit`;
            case 'GAMEOVER_DONE': return `${confirm} pokračovat`;
            case 'LEADERBOARD': return `${confirm} pokračovat`;
            default: return `${confirm} potvrdit`;
        }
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

        const cx = CONFIG.SCREEN_W / 2;
        let cy = 80;

        const titleAlpha = Math.min(1, startScreenTimer / 1.5);
        const menuAlpha = Math.max(0, Math.min(1, (startScreenTimer - 1.8) / 1.0));

        // --- TITLE ---
        ctx.save();
        ctx.globalAlpha = titleAlpha;
        const titlePulse = Math.sin(time * 2) * 0.1 + 0.9;
        ctx.shadowBlur = 8;
        ctx.shadowColor = 'rgba(0, 150, 255, 0.4)';
        drawOutlinedText(ctx, '★ ASTEROID DESTROYERS ★', cx, cy, `rgba(255,255,255,${titlePulse.toFixed(3)})`, 36, 'center', true);
        ctx.restore();

        if (menuAlpha <= 0) return;

        ctx.save();
        ctx.globalAlpha = menuAlpha;

        // --- PANEL DECORATION REMOVED ---

        if (startMenuState === 'ROOT') {
            // === ROOT MENU ===
            cy = 280;
            const options = ['SINGLEPLAYER', 'MULTIPLAYER', 'LEADERBOARD'];
            options.forEach((opt, i) => {
                const active = startMenuRow === i;
                let color = active ? '#fff' : '#888';

                // Leaderboard button is gold/yellow
                if (opt === 'LEADERBOARD') color = active ? '#ffd700' : '#b8860b';

                const y = cy + i * 95 + (opt === 'LEADERBOARD' ? 20 : 0);

                ctx.save();
                ctx.translate(cx, y);

                if (active) {
                    if (opt === 'SINGLEPLAYER') {
                        drawMenuShipCursor(ctx, -160, -8, time, '#fff');
                    } else if (opt === 'MULTIPLAYER') {
                        drawMenuShipCursor(ctx, -160, -8, time, '#fff');
                        drawMenuShipCursor(ctx, -195, -8, time, '#44aaff'); // Light blue for second ship
                    }
                }

                drawOutlinedText(ctx, opt, 0, 0, color, 28, 'center', active);
                ctx.restore();
            });
        } else {
            // === SELECTION MENU ===
            cy = 180;
            startShipAngle += 0.02;
            const col1 = CONFIG.SHIP_COLORS[startSelectedColor].rgb;
            drawShipPreview(ctx, cx - (multiplayerMode ? 80 : 0), cy, startShipAngle, col1, 1.5);
            drawOutlinedText(ctx, 'P1', cx - (multiplayerMode ? 80 : 0), cy + 35, 'rgba(100,200,255,0.8)', 11, 'center', true);

            if (multiplayerMode) {
                const col2 = CONFIG.SHIP_COLORS[startP2Color].rgb;
                drawShipPreview(ctx, cx + 80, cy, -startShipAngle, col2, 1.5);
                drawOutlinedText(ctx, 'P2', cx + 80, cy + 35, 'rgba(255,200,100,0.8)', 11, 'center', true);
            }

            // === P1 color selection ===
            cy = 290;
            const p1Active = startMenuRow === 0;
            drawOutlinedText(ctx, 'P1 barva:', cx, cy, p1Active ? '#fff' : '#888', 18, 'center', true);
            drawColorRow(ctx, cx, cy + 35, startSelectedColor, p1Active);

            // === P2 color (if MP) ===
            if (multiplayerMode) {
                cy = 390;
                const p2Active = startMenuRow === 1;
                drawOutlinedText(ctx, 'P2 barva:', cx, cy, p2Active ? '#fff' : '#888', 18, 'center', true);
                drawColorRow(ctx, cx, cy + 35, startP2Color, p2Active);
            }

            // === Play button ===
            cy = multiplayerMode ? 520 : 450;
            const playRow = multiplayerMode ? 2 : 1;
            const playActive = startMenuRow === playRow;
            const playColor = playActive ? '#fff' : '#888';

            drawOutlinedText(ctx, '[ HRÁT ]', cx, cy, playColor, 26, 'center', true);
            ctx.restore();

            // === Back button ===
            cy = multiplayerMode ? 590 : 520;
            const backRow = multiplayerMode ? 3 : 2;
            const backActive = startMenuRow === backRow;
            const backColor = backActive ? '#fff' : '#888';

            drawOutlinedText(ctx, '[ ZPĚT ]', cx, cy, backColor, 20, 'center', true);
            ctx.restore();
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
        if (startMenuState === 'ROOT') return 2;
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
    let shopZone = 0; // 0: Cards, 1: Shop, 2: Confirm Button
    let shopSelected = 0;
    let upgradePlayerNum = 1;
    let upgradePendingAbility = null; // Zvolená schopnost, aplikuje se až po POTVRDIT

    function showUpgradeScreen(playerNum) {
        upgradePlayerNum = playerNum;
        upgradePendingAbility = null;
        const abilitiesRef = (playerNum === 2 && Abilities2) ? Abilities2 : Abilities;
        upgradeCards = abilitiesRef ? abilitiesRef.pickRandom(3) : [];
        upgradeSelected = 1; // Center card
        shopZone = 0; 
        shopSelected = 0;
        console.log('[SCREENS] Centered Overlay for Player', upgradePlayerNum);
    }

    function updateUpgradeScreen() {
        const itemCount = 5; // SPEED, FIRE, DMG, MAGNET, HEAL

        // Vertical Zone Switching
        if (Input.pressed.menuDown) {
            if (shopZone === 0) shopZone = 1;
            else if (shopZone === 1) {
                if (shopSelected < itemCount - 1) shopSelected++;
                else { shopZone = 2; shopSelected = 0; }
            }
            Audio.menuSelect();
        } else if (Input.pressed.menuUp) {
            if (shopZone === 2) shopZone = 1, shopSelected = itemCount - 1;
            else if (shopZone === 1) {
                if (shopSelected > 0) shopSelected--;
                else shopZone = 0;
            }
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
                const items = ['SPEED', 'FIRE_RATE', 'DAMAGE', 'MAGNET', 'HEAL'];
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
            } else if (shopZone === 2) {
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
        const wallet = CrystalManager.wallet;

        // Header
        ctx.textAlign = 'center';
        drawOutlinedText(ctx, 'UPGRADE', CONFIG.SCREEN_W/2, 60, '#fff', 32, 'center', true);
        drawOutlinedText(ctx, isP2 ? 'HRÁČ 2' : 'HRÁČ 1', CONFIG.SCREEN_W/2, 90, playerColor, 16, 'center', false);
        drawCrystalIcon(ctx, CONFIG.SCREEN_W - 95, 50, 11, time);
        drawOutlinedText(ctx, String(wallet), CONFIG.SCREEN_W - 70, 50, '#ffd700', 20, 'right', true);

        const centerX = CONFIG.SCREEN_W / 2;

        // --- TOP AREA: CARDS ---
        const cardW = 160, cardH = 220;
        const spacing = 20;
        const startX = centerX - (cardW * 1.5) - spacing;
        const startY = 130;

        upgradeCards.forEach((card, i) => {
            const x = startX + i * (cardW + spacing);
            const y = startY;
            const focused = (shopZone === 0 && i === upgradeSelected);
            const isPending = upgradePendingAbility === card;

            // Karty – živé barvy, gradient, bez zašednutí
            const grad = ctx.createLinearGradient(x, y, x + cardW, y + cardH);
            if (isPending) {
                grad.addColorStop(0, 'rgba(100,180,120,0.6)');
                grad.addColorStop(1, 'rgba(60,140,100,0.5)');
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
            
            ctx.strokeStyle = isPending ? '#4fc' : (focused ? playerColor : 'rgba(140,170,220,0.5)');
            ctx.lineWidth = isPending ? 3 : (focused ? 3 : 1.5);
            ctx.stroke();

            if (focused || isPending) {
                ctx.save();
                ctx.shadowBlur = isPending ? 20 : 25;
                ctx.shadowColor = isPending ? '#4fc' : playerColor;
                ctx.stroke();
                ctx.restore();
            }

            ctx.textAlign = 'center';
            ctx.font = '40px sans-serif';
            ctx.fillText(card.icon, x + cardW/2, y + 60);

            drawOutlinedText(ctx, card.name, x + cardW/2, y + 100, (focused || isPending) ? '#fff' : '#e8e8f0', 16, 'center', true);
            drawOutlinedText(ctx, card.rankRoman, x + cardW/2, y + 125, (focused || isPending) ? '#ff9200' : '#d98', 12, 'center', true);

            if (isPending) {
                drawOutlinedText(ctx, '✓ VYBRÁNO', x + cardW/2, y + 148, '#4fc', 11, 'center', true);
            }

            ctx.font = '11px sans-serif';
            ctx.fillStyle = (focused || isPending) ? '#fff' : '#c8d0e0';
            wrapText(ctx, card.desc, x + cardW/2, y + (isPending ? 168 : 160), cardW - 20, 15);
        });

        // --- MIDDLE AREA: SHOP LIST (Vertical Rows) ---
        const listY = 380;
        const items = ['SPEED', 'FIRE_RATE', 'DAMAGE', 'MAGNET', 'HEAL'];
        const rowH = 45;
        const upgradesRef = (upgradePlayerNum === 2 && Upgrades2) ? Upgrades2 : Upgrades;

        items.forEach((id, i) => {
            const y = listY + i * rowH;
            const focused = (shopZone === 1 && i === shopSelected);
            const w = 520;
            const x = centerX - w/2;

            ctx.save();
            if (focused) {
                // Background highlight for focused row
                ctx.fillStyle = 'rgba(255,215,0,0.15)';
                roundRect(ctx, x - 10, y - 5, w + 20, rowH - 5, 5);
                ctx.fill();
                ctx.strokeStyle = '#ffd700';
                ctx.lineWidth = 2;
                ctx.stroke();
            }

            const cfg = CONFIG.PASSIVE_UPGRADES[id];
            const lv = (id === 'HEAL') ? 0 : (upgradesRef ? upgradesRef.getLevel(id) : 0);
            const cost = upgradesRef ? upgradesRef.getCost(id) : CrystalManager.getNextUpgradeCost();

            ctx.textAlign = 'left';
            ctx.font = '18px sans-serif';
            ctx.fillText(cfg.icon, x, y + 25);
            drawOutlinedText(ctx, cfg.name, x + 35, y + 22, focused ? '#fff' : '#ccc', 13, 'left', true);

            // Progress blocks – živější barvy
            if (id !== 'HEAL') {
                for(let b=0; b<10; b++) {
                    const active = b < lv;
                    ctx.fillStyle = active ? (focused ? '#2fd' : '#1db') : 'rgba(60,80,110,0.6)';
                    if (active && focused) {
                        ctx.shadowBlur = 8;
                        ctx.shadowColor = '#2fd';
                    }
                    ctx.fillRect(x + 160 + b * 15, y + 12, 11, 16);
                    ctx.shadowBlur = 0;
                }
            } else {
                drawOutlinedText(ctx, 'Opravit loď / Bonus život', x + 160, y + 22, focused ? '#aaa' : '#777', 11, 'left', false);
            }

            const canAfford = wallet >= cost;
            if (lv < 10 || id === 'HEAL') {
                drawCrystalIcon(ctx, x + w - 32, y + 22, 8, time);
                drawOutlinedText(ctx, String(cost), x + w - 4, y + 22, canAfford ? '#ffd700' : '#f44', 15, 'right', true);
            } else {
                drawOutlinedText(ctx, 'MAX', x + w, y + 22, '#0f0', 12, 'right', true);
            }
            ctx.restore();
        });

        // --- BOTTOM AREA: CONFIRM BUTTON (sladěno s herním stylem) ---
        const btnY = 635;
        const focused = (shopZone === 2);
        const btnW = 200, btnH = 45;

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
        roundRect(ctx, centerX - btnW/2, btnY, btnW, btnH, 10);
        ctx.fill();

        ctx.strokeStyle = focused ? playerColor : 'rgba(120,160,220,0.4)';
        ctx.lineWidth = focused ? 2.5 : 1.5;
        ctx.stroke();
        if (focused) {
            ctx.shadowBlur = 18;
            ctx.shadowColor = playerColor;
            ctx.stroke();
        }

        drawOutlinedText(ctx, 'POTVRDIT', centerX, btnY + 28, focused ? '#fff' : '#aac', 16, 'center', true);
        ctx.restore();

        // Footer small hint
        drawOutlinedText(ctx, 'Šipky k výběru • ENTER k potvrzení • POTVRDIT = pokračovat', centerX, btnY + 65, 'rgba(255,255,255,0.4)', 10, 'center', false);
    }

    // --- GAME OVER ---
    let goNick = ['A', 'A', 'A'];
    let goNickPos = 0;
    let goSaved = false;
    let goScore = 0;
    let goTime = 0;
    let goLevel = 0;

    function showGameOver(score, gameTime, level) {
        goNick = ['A', 'A', 'A'];
        goNickPos = 0;
        goSaved = false;
        goScore = score;
        goTime = gameTime;
        goLevel = level;
        Audio.gameOver();
        console.log('[SCREENS] Game Over — score:', score, 'time:', gameTime.toFixed(1), 'level:', level);
    }

    function updateGameOver() {
        if (goSaved) {
            if (Input.pressed.confirm || Input.pressed.back) {
                console.log('[SCREENS] Game Over → Leaderboard');
                return { action: 'leaderboard' };
            }
            return null;
        }

        if (Input.pressed.menuUp) {
            const code = goNick[goNickPos].charCodeAt(0);
            goNick[goNickPos] = String.fromCharCode(code >= 90 ? 65 : code + 1);
            Audio.menuSelect();
        }
        if (Input.pressed.menuDown) {
            const code = goNick[goNickPos].charCodeAt(0);
            goNick[goNickPos] = String.fromCharCode(code <= 65 ? 90 : code - 1);
            Audio.menuSelect();
        }
        if (Input.pressed.confirm) {
            if (goNickPos < 2) {
                goNickPos++;
                Audio.menuSelect();
            } else {
                const nick = goNick.join('');
                Leaderboard.save({
                    nick, score: goScore, time: goTime, level: goLevel,
                    shipColor: Ship.colorIndex,
                });
                goSaved = true;
                Audio.menuConfirm();
                console.log('[SCREENS] Score saved! Nick:', nick);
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

        drawOutlinedText(ctx, 'GAME OVER', cx, 120, '#ff4444', 36, 'center', true);

        const mins = Math.floor(goTime / 60);
        const secs = Math.floor(goTime % 60);
        drawOutlinedText(ctx, `Čas: ${mins}:${secs.toString().padStart(2, '0')}   Level: ${goLevel}`, cx, 170, '#ddd', 18, 'center', false);
        drawOutlinedText(ctx, `Skóre: ${goScore.toLocaleString()}`, cx, 220, '#ffd700', 28, 'center', true);

        if (!goSaved) {
            drawOutlinedText(ctx, 'Zadej nick (3 písmena):', cx, 280, 'rgba(200,200,255,0.7)', 16, 'center', false);

            const letterSpacing = 60;
            const nickStartX = cx - letterSpacing;
            goNick.forEach((letter, i) => {
                const lx = nickStartX + i * letterSpacing;
                const selected = i === goNickPos;

                drawOutlinedText(ctx, letter, lx, 340, selected ? '#fff' : 'rgba(255,255,255,0.4)', 40, 'center', true);

                if (selected) {
                    drawOutlinedText(ctx, '▲', lx, 300, 'rgba(200,200,255,0.6)', 18, 'center', false);
                    drawOutlinedText(ctx, '▼', lx, 370, 'rgba(200,200,255,0.6)', 18, 'center', false);
                    ctx.fillStyle = '#fff';
                    ctx.fillRect(lx - 15, 350, 30, 2);
                }
            });

            const savePulse = Math.sin(time * 5) * 0.2 + 0.8;
            drawOutlinedText(ctx, '[ ULOŽIT ]', cx, 420, `rgba(255,255,255,${savePulse.toFixed(2)})`, 18, 'center', true);
        } else {
            const pulse = Math.sin(time * 4) * 0.2 + 0.8;
            drawOutlinedText(ctx, `✓ Uloženo jako ${goNick.join('')}`, cx, 340, '#4f4', 18, 'center', false);
            drawOutlinedText(ctx, '[ POKRAČOVAT ]', cx, 400, `rgba(200,200,200,${pulse.toFixed(2)})`, 18, 'center', true);
        }

    }

    // --- LEADERBOARD ---
    let lbHighlightNick = '';
    let lbHighlightScore = 0;

    function showLeaderboard(nick, score) {
        lbHighlightNick = nick;
        lbHighlightScore = score;
        console.log('[SCREENS] Leaderboard shown');
    }

    function updateLeaderboard() {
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

        drawOutlinedText(ctx, '═══ TOP 10 ═══', cx, 80, '#ffd700', 28, 'center', true);

        const top10 = Leaderboard.getTop10();
        const startY = 150;
        const lineH = 40;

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
            drawOutlinedText(ctx, `${prefix}${(i + 1).toString().padStart(2, ' ')}. ${entry.nick}`, cx - 140, y, color, 16, 'left', true);
            drawOutlinedText(ctx, entry.score.toLocaleString(), cx + 140, y, color, 16, 'right', true);
            ctx.restore();
        });

        if (top10.length === 0) {
            drawOutlinedText(ctx, 'Zatím žádné záznamy', cx, startY + 40, '#666', 16, 'center', false);
        }

        const pulse = Math.sin(time * 3) * 0.3 + 0.7;
        drawOutlinedText(ctx, '[ ZPĚT ]', cx, CONFIG.SCREEN_H - 75, `rgba(200,200,200,${pulse.toFixed(2)})`, 20, 'center', true);

        // Dynamic Footer
        const helpText = getControlsHelp('LEADERBOARD');
        drawOutlinedText(ctx, helpText, cx, CONFIG.SCREEN_H - 25, 'rgba(255,255,255,0.4)', 12, 'center', false);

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
        drawOutlinedText, drawMenuShipCursor,
        get goNick() { return goNick; },
        get goScore() { return goScore; },
        get upgradePlayerNum() { return upgradePlayerNum; },
    };
})();

console.log('[SCREENS] Screens module loaded (with MP toggle, per-player upgrades)');
