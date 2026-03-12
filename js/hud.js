// =============================================================================
// hud.js — HUD: timer, lives (hearts), XP bar, score, ability cooldowns
// Better text contrast with dark outlines
// =============================================================================

const HUD = (() => {
    let displayScore = 0;
    let targetScore = 0;

    function setScore(score) {
        targetScore = score;
    }

    // Helper: draw text with dark outline for readability
    function drawText(ctx, text, x, y, fillColor, fontSize, align, bold) {
        ctx.textAlign = align || 'left';
        ctx.font = (bold ? 'bold ' : '') + fontSize + 'px "Courier New", monospace';
        // Dark outline
        ctx.strokeStyle = 'rgba(0,0,0,0.8)';
        ctx.lineWidth = 3;
        ctx.lineJoin = 'round';
        ctx.strokeText(text, x, y);
        // Fill
        ctx.fillStyle = fillColor;
        ctx.fillText(text, x, y);
    }

    function update(dt) {
        if (displayScore < targetScore) {
            displayScore += Math.ceil((targetScore - displayScore) * dt * 8);
            if (displayScore > targetScore) displayScore = targetScore;
        }
    }

    function draw(ctx, time, gameTimer, ship1, ship2) {
        // === TOP BAR BACKGROUND ===
        ctx.fillStyle = 'rgba(0,0,0,0.6)';
        ctx.fillRect(0, 0, CONFIG.SCREEN_W, 48);

        // === LIVES ===
        // P1 hearts
        if (ship1) {
            for (let i = 0; i < CONFIG.MAX_LIVES; i++) {
                const filled = i < ship1.lives;
                const blinking = ship1.invincibilityTime > 0 && filled;
                if (blinking && Math.floor(time / 0.15) % 2 === 0) continue;
                drawHeart(ctx, 20 + i * 28, 24, 10, filled, '#ff4466');
            }
            // Last life warning P1
            if (GameState && GameState.multiplayer && ship1.lives === 1 && !ship1.dead) {
                const warnAlpha = 0.5 + Math.sin(time * 8) * 0.3;
                drawText(ctx, 'Máš poslední život!', 20, 42, `rgba(255, 50, 50, ${warnAlpha})`, 10, 'left', true);
            }
        }

        // P2 hearts (if multiplayer)
        if (ship2 && !ship2.dead) {
            const p2Start = 120;
            drawText(ctx, 'P2', p2Start - 20, 28, 'rgba(255,200,100,0.7)', 10, 'left', true);
            for (let i = 0; i < CONFIG.MAX_LIVES; i++) {
                const filled = i < ship2.lives;
                const blinking = ship2.invincibilityTime > 0 && filled;
                if (blinking && Math.floor(time / 0.15) % 2 === 0) continue;
                drawHeart(ctx, p2Start + i * 28, 24, 10, filled, '#ffaa44');
            }
            // Last life warning P2
            if (ship2.lives === 1) {
                const warnAlpha = 0.5 + Math.sin(time * 8) * 0.3;
                drawText(ctx, 'Máš poslední život!', p2Start, 42, `rgba(255, 150, 50, ${warnAlpha})`, 10, 'left', true);
            }
        }

        // === TIMER ===
        const remaining = Math.max(0, CONFIG.GAME_DURATION - gameTimer);
        const minutes = Math.floor(remaining / 60);
        const seconds = Math.floor(remaining % 60);
        const timerStr = `${minutes}:${seconds.toString().padStart(2, '0')}`;

        const timerX = CONFIG.SCREEN_W / 2;
        const isLow = remaining < 30;
        let timerColor = '#fff';
        if (isLow && Math.floor(time * 2) % 2 === 0) timerColor = '#ff3333';
        else if (isLow) timerColor = '#ff6666';

        drawText(ctx, '⏱ ' + timerStr, timerX, 32, timerColor, 20, 'center', true);

        // === XP BAR + LEVEL ===
        const barX = CONFIG.SCREEN_W / 2 + 80;
        const barW = 150;
        const barH = 14;
        const barY = 18;
        const xpPct = CrystalManager.xpCurrent / CrystalManager.xpThreshold;

        ctx.fillStyle = 'rgba(255,255,255,0.15)';
        ctx.fillRect(barX, barY, barW, barH);
        ctx.fillStyle = 'rgba(0,230,200,0.8)';
        ctx.fillRect(barX, barY, barW * xpPct, barH);
        ctx.strokeStyle = 'rgba(255,255,255,0.4)';
        ctx.lineWidth = 1;
        ctx.strokeRect(barX, barY, barW, barH);

        drawText(ctx, '💎 Lv.' + CrystalManager.level, barX + barW + 8, barY + 12, '#e0ffe0', 12, 'left', true);

        // === SCORE ===
        drawText(ctx, '🏆 ' + displayScore.toLocaleString(), CONFIG.SCREEN_W - 20, 32, '#ffd700', 18, 'right', true);

        // === ABILITY COOLDOWNS ===
        const drawAbilities = (shipNum, xStart, y) => {
            const abilitiesRef = (shipNum === 2) ? (typeof Abilities2 !== 'undefined' ? Abilities2 : null) : (typeof Abilities !== 'undefined' ? Abilities : null);
            if (!abilitiesRef) return;

            const list = abilitiesRef.getAcquiredList();
            const size = 32;
            const gap = 8;

            list.forEach((abil, i) => {
                const ax = xStart + i * (size + gap);
                const ay = y;

                // Background circle
                ctx.fillStyle = 'rgba(0,0,0,0.7)';
                ctx.beginPath();
                ctx.arc(ax + size / 2, ay + size / 2, size / 2, 0, Math.PI * 2);
                ctx.fill();

                // Icon
                ctx.font = (size * 0.6) + 'px sans-serif';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillStyle = abil.isActive ? '#fff' : 'rgba(255,255,255,0.5)';
                ctx.fillText(abil.icon, ax + size / 2, ay + size / 2);

                // If active, show active pulse
                if (abil.isActive) {
                    ctx.strokeStyle = `rgb(${abil.color[0]},${abil.color[1]},${abil.color[2]})`;
                    ctx.lineWidth = 2;
                    ctx.beginPath();
                    ctx.arc(ax + size / 2, ay + size / 2, size / 2 + 2, 0, Math.PI * 2);
                    ctx.stroke();

                    // Active progress (depleting)
                    const actPct = abil.activeTimer / abil.maxActiveTimer;
                    ctx.strokeStyle = '#fff';
                    ctx.lineWidth = 2;
                    ctx.beginPath();
                    ctx.arc(ax + size / 2, ay + size / 2, size / 2 - 2, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * actPct), false);
                    ctx.stroke();
                } else if (abil.remainingCooldown > 0) {
                    // Cooldown overlay
                    const cdPct = abil.remainingCooldown / abil.baseCooldown;
                    ctx.fillStyle = 'rgba(0,0,0,0.5)';
                    ctx.beginPath();
                    ctx.moveTo(ax + size / 2, ay + size / 2);
                    ctx.arc(ax + size / 2, ay + size / 2, size / 2, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * cdPct), false);
                    ctx.lineTo(ax + size / 2, ay + size / 2);
                    ctx.fill();

                    // Cooldown numeric text (optional)
                    if (cdPct > 0.1) {
                        ctx.fillStyle = '#fff';
                        ctx.font = 'bold 10px monospace';
                        ctx.fillText(Math.ceil(abil.remainingCooldown), ax + size / 2, ay + size / 2);
                    }
                } else {
                    // Ready indicator
                    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
                    ctx.lineWidth = 1;
                    ctx.beginPath();
                    ctx.arc(ax + size / 2, ay + size / 2, size / 2, 0, Math.PI * 2);
                    ctx.stroke();
                }
            });
        };

        drawAbilities(1, 20, 60);
        if (ship2 && !ship2.dead) {
            const abilitiesRef2 = typeof Abilities2 !== 'undefined' ? Abilities2 : null;
            const count2 = abilitiesRef2 ? abilitiesRef2.getAcquiredList().length : 0;
            const xP2 = CONFIG.SCREEN_W - 20 - (count2 * 40);
            drawAbilities(2, xP2, 60);
        }

        // === REVIVE PROGRESS TEXT ===
        if (typeof GameState !== 'undefined' && GameState.multiplayer) {
            const drawReviveText = (deadShip, aliveShip) => {
                if (deadShip && deadShip.dead && deadShip.reviveProgress > 0) {
                    const sx = Camera.toScreenX(deadShip.deathX);
                    const sy = Camera.toScreenY(deadShip.deathY) - 30;
                    const pct = Math.floor(deadShip.reviveProgress * 100);

                    // Show "giving life" context if the other ship exists and can revive
                    let label = `OŽIVOVÁNÍ ${pct}%`;
                    if (aliveShip && !aliveShip.dead && aliveShip.lives > 1) {
                        label = `Darovat život ${pct}%`;
                    }

                    drawText(ctx, label, sx, sy, '#4f4', 12, 'center', true);
                }
            };
            drawReviveText(ship1, ship2);
            if (typeof ship2 !== 'undefined') drawReviveText(ship2, ship1);
        }

        // === DIFFICULTY + DEBUG ===
        drawText(ctx, Difficulty.current.name + '  AST:' + AsteroidManager.count, 20, CONFIG.SCREEN_H - 10, 'rgba(255,255,255,0.4)', 10, 'left', false);

        // Multiplayer indicator
        if (GameState && GameState.multiplayer) {
            drawText(ctx, '2P CO-OP', CONFIG.SCREEN_W - 20, CONFIG.SCREEN_H - 10, 'rgba(255,200,100,0.5)', 10, 'right', true);
        }
    }

    function drawHeart(ctx, x, y, size, filled, color) {
        ctx.save();
        ctx.translate(x, y);
        ctx.beginPath();
        ctx.moveTo(0, size * 0.3);
        ctx.bezierCurveTo(-size, -size * 0.5, -size, size * 0.1, 0, size);
        ctx.bezierCurveTo(size, size * 0.1, size, -size * 0.5, 0, size * 0.3);
        ctx.closePath();
        if (filled) {
            ctx.fillStyle = color || '#ff4466';
            ctx.fill();
        }
        ctx.strokeStyle = filled ? (color || '#ff6688') : 'rgba(255,68,102,0.3)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.restore();
    }

    function reset() {
        displayScore = 0;
        targetScore = 0;
    }

    return {
        update,
        draw,
        setScore,
        reset,
    };
})();

console.log('[HUD] HUD module loaded (with text outlines, P2 support)');
