// ════════════════════════════════
// SYSTEM: UI System
// FILE: js/debug.js
// RESPONSIBLE FOR:
//   - Debug menu rendering and navigation
//   - Management of difficulty, ship stats, spawning items
// DEPENDS ON: Input, AsteroidManager, CrystalManager, Ship, Upgrades, Abilities, CONFIG
// EXPOSES TO: All systems (DebugMenu)
// LAST MODIFIED: 2026-03-16
// ════════════════════════════════

const DebugMenu = (() => {
    let isOpen = false;
    let menuStack = []; 
    let selectedIdx = 0;
    
    // Internal state to track if we paused the game ourselves
    let pausedByMe = false;

    const open = () => {
        isOpen = true;
        menuStack = [{ 
            title: 'DEBUG / TEST MENU',
            options: buildMainMenu(), 
            selectedIdx: 0 
        }];
        selectedIdx = 0;

        // Ensure game is paused
        if (typeof window.getGamePaused === 'function' && !window.getGamePaused()) {
            if (typeof window.setGamePaused === 'function') {
                window.setGamePaused(true);
                pausedByMe = true;
            }
        }
    };

    const close = () => {
        isOpen = false;
        menuStack = [];
        if (pausedByMe) {
            if (typeof window.setGamePaused === 'function') {
                window.setGamePaused(false);
            }
            pausedByMe = false;
        }
    };

    // Helper to find next/prev valid index (skips non-interactive labels)
    const findValidIndex = (opts, start, dir) => {
        let i = start;
        const count = opts.length;
        for (let step = 0; step < count; step++) {
            if (opts[i].action || opts[i].onLeft || opts[i].onRight) return i;
            i = (i + dir + count) % count;
        }
        return start;
    };

    const buildMainMenu = () => [
        { label: '--- DIFFICULTY ---' },
        ...CONFIG.DIFFICULTY_PHASES.map(p => ({
            label: `Phase: ${p.name}`,
            action: () => { 
                if (typeof window.setGameTimer === 'function') window.setGameTimer(p.time);
                // Clear existing asteroids to prevent background chaos
                if (typeof AsteroidManager !== 'undefined' && AsteroidManager.clear) {
                    AsteroidManager.clear();
                }
                close(); 
            }
        })),
        { label: '--- MANAGEMENT ---' },
        { label: 'Ship Management...', action: () => openSubMenu('SHIP MANAGEMENT', buildShipManagementMenu()) },
        { label: 'Spawning...', action: () => openSubMenu('SPAWNING', buildSpawnMenu()) },
        { label: '--- SYSTEM ---' },
        { label: 'Force Game Over', action: () => { 
                if (typeof Ship !== 'undefined') Ship.takeDamage(999, 999);
                close();
            } 
        },
        { label: 'EXIT DEBUG', action: () => { close(); } },
    ];

    const buildShipManagementMenu = () => [
        { label: 'Set XP Level...', action: () => openSubMenu('SET XP LEVEL', buildLevelMenu()) },
        { label: 'Toggle P1 Invincibility', action: () => { 
            if (typeof Ship !== 'undefined') {
                Ship.invincibilityTime = Ship.invincibilityTime > 0 ? 0 : 999999; 
            }
            close(); 
        } },
        { label: '--- P1 UPGRADES ---' },
        { label: 'Browse Upgrades (P1)', action: () => openSubMenu('P1 PASSIVE UPGRADES', buildUpgradeMenu(typeof Upgrades !== 'undefined' ? Upgrades : null)) },
        { label: 'Browse Abilities (P1)', action: () => openSubMenu('P1 ACTIVE ABILITIES', buildAbilityMenu(typeof Abilities !== 'undefined' ? Abilities : null)) },
        ...(typeof Upgrades2 !== 'undefined' && Upgrades2 ? [
            { label: '--- P2 UPGRADES ---' },
            { label: 'Browse Upgrades (P2)', action: () => openSubMenu('P2 PASSIVE UPGRADES', buildUpgradeMenu(Upgrades2)) },
            { label: 'Browse Abilities (P2)', action: () => openSubMenu('P2 ACTIVE ABILITIES', buildAbilityMenu(typeof Abilities2 !== 'undefined' ? Abilities2 : null)) },
        ] : []),
    ];

    const buildSpawnMenu = () => [
        { label: 'Spawn Comet', action: () => { 
            if (typeof AsteroidManager !== 'undefined' && AsteroidManager.spawn) AsteroidManager.spawn(null, 'comet'); 
            close(); 
        } },
        { label: 'Spawn Team Crystal', action: () => { 
            if (typeof CrystalManager !== 'undefined' && CrystalManager.spawn && typeof Ship !== 'undefined') {
                CrystalManager.spawn(Ship.worldX, Ship.worldY - 100, 0, 0, 'team_upgrade'); 
            }
            close(); 
        } },
        { label: 'Spawn Crystal (Basic)', action: () => { 
            if (typeof CrystalManager !== 'undefined' && CrystalManager.spawn && typeof Ship !== 'undefined') {
                CrystalManager.spawn(Ship.worldX + 50, Ship.worldY - 50, 0, 0, 'basic'); 
            }
            close(); 
        } },
        { label: 'Spawn Crystal (Rare)', action: () => { 
            if (typeof CrystalManager !== 'undefined' && CrystalManager.spawn && typeof Ship !== 'undefined') {
                CrystalManager.spawn(Ship.worldX - 50, Ship.worldY - 50, 0, 0, 'rare'); 
            }
            close(); 
        } },
    ];

    const buildLevelMenu = () => {
        const lvls = [1, 5, 10, 20, 30, 50, 100];
        return lvls.map(l => ({
            label: `Level ${l}`,
            action: () => { 
                if (typeof CrystalManager !== 'undefined' && CrystalManager.setLevel) CrystalManager.setLevel(l); 
                close(); 
            }
        }));
    };

    const buildUpgradeMenu = (manager) => {
        if (!manager) return [{ label: 'Not available' }];
        return Object.keys(CONFIG.PASSIVE_UPGRADES).filter(id => id !== 'HEAL').map(id => {
            const def = CONFIG.PASSIVE_UPGRADES[id];
            const maxLv = def.maxLevel || 5;
            return {
                label: `${def.icon} ${def.name}`,
                getVal: () => manager.getLevel(id),
                onLeft: () => { 
                    const r = manager.getLevel(id); 
                    if (r > 0) { manager.currentLevels[id] = r - 1; }
                },
                onRight: () => { 
                    const r = manager.getLevel(id); 
                    if (r < maxLv) { manager.currentLevels[id] = r + 1; }
                },
                onNum: (n) => { manager.currentLevels[id] = Math.min(n, maxLv); },
                isPassive: true
            };
        });
    };

    const buildAbilityMenu = (manager) => {
        if (!manager) return [{ label: 'Not available' }];
        return manager.DEFS.map(def => {
            return {
                label: `${def.icon} ${def.name}`,
                getVal: () => {
                    const r = manager.acquired[def.id];
                    return (r !== undefined && r >= 0) ? (r + 1) : 0;
                },
                onLeft: () => { 
                    const r = (manager.acquired[def.id] ?? -1); 
                    if (r >= 0) { manager.setRank(def.id, r); } 
                },
                onRight: () => { 
                    const r = (manager.acquired[def.id] ?? -1); 
                    if (r < 2) { manager.setRank(def.id, r + 2); } 
                },
                isAbility: true
            };
        });
    };

    function openSubMenu(title, options) {
        menuStack.push({ title, options, selectedIdx });
        selectedIdx = findValidIndex(options, 0, 1);
    }

    function update() {
        // Toggle key
        if (Input.pressed.debug) {
            Input.consumePressed(); // Prevent double trigger
            if (isOpen) close();
            else open();
            return;
        }

        if (!isOpen || menuStack.length === 0) return;

        // Block game inputs by consuming them
        const currentMenu = menuStack[menuStack.length - 1];
        const opts = currentMenu.options;

        if (Input.pressed.menuUp) {
            Input.consumePressed();
            selectedIdx = findValidIndex(opts, (selectedIdx - 1 + opts.length) % opts.length, -1);
        }
        if (Input.pressed.menuDown) {
            Input.consumePressed();
            selectedIdx = findValidIndex(opts, (selectedIdx + 1) % opts.length, 1);
        }
        
        const curOpt = opts[selectedIdx];
        if (Input.pressed.menuLeft) {
            Input.consumePressed();
            if (curOpt.onLeft) curOpt.onLeft();
        }
        if (Input.pressed.menuRight) {
            Input.consumePressed();
            if (curOpt.onRight) curOpt.onRight();
        }
        
        if (curOpt.onNum) {
            [1, 2, 3, 0].forEach(n => {
                const key = 'num' + n;
                if (Input.pressed[key]) {
                    Input.consumePressed();
                    curOpt.onNum(n);
                }
            });
        }

        if (Input.pressed.confirm) {
            Input.consumePressed();
            if (curOpt.action) curOpt.action();
        }

        if (Input.pressed.back) {
            Input.consumePressed();
            if (menuStack.length > 1) {
                const prev = menuStack.pop();
                selectedIdx = prev.selectedIdx;
            } else {
                close();
            }
        }
    }

    function draw(ctx) {
        if (!isOpen || menuStack.length === 0) return;

        const currentMenu = menuStack[menuStack.length - 1];
        const opts = currentMenu.options;
        
        // Dynamic height based on options
        const itemPadding = 32;
        const W = 540;
        const H = Math.min(CONFIG.SCREEN_H - 100, opts.length * itemPadding + 140);
        const X = (CONFIG.SCREEN_W - W) / 2;
        const Y = (CONFIG.SCREEN_H - H) / 2;

        ctx.save();
        
        // Semi-transparent backdrop for the whole screen
        ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
        ctx.fillRect(0, 0, CONFIG.SCREEN_W, CONFIG.SCREEN_H);

        // Menu Box
        ctx.shadowBlur = 20;
        ctx.shadowColor = '#0ff';
        ctx.fillStyle = 'rgba(5, 5, 20, 0.95)';
        ctx.strokeStyle = '#0ff';
        ctx.lineWidth = 2;
        ctx.fillRect(X, Y, W, H);
        ctx.shadowBlur = 0;
        ctx.strokeRect(X, Y, W, H);

        // Header
        ctx.textAlign = 'center';
        ctx.font = 'bold 24px "Courier New", monospace';
        ctx.fillStyle = '#0ff';
        ctx.fillText(currentMenu.title, X + W/2, Y + 45);
        
        ctx.font = '13px "Courier New", monospace';
        ctx.fillStyle = '#f0f';
        const navHint = menuStack.length > 1 ? '[ESC/BACK] návrat | [L/R] měnit hodnotu' : '[O] zavřít | [ENTER] potvrdit';
        ctx.fillText(navHint, X + W/2, Y + 75);

        // Divider
        ctx.strokeStyle = 'rgba(0, 255, 255, 0.3)';
        ctx.beginPath();
        ctx.moveTo(X + 30, Y + 90);
        ctx.lineTo(X + W - 30, Y + 90);
        ctx.stroke();

        ctx.font = '17px "Courier New", monospace';
        const startY = Y + 125;
        
        opts.forEach((opt, i) => {
            const optY = startY + i * itemPadding;
            if (optY > Y + H - 20) return; // Basic clipping

            let label = opt.label;
            const isInteractive = (opt.action || opt.onLeft);

            if (opt.getVal) {
                const val = opt.getVal();
                const max = opt.isPassive ? 5 : 3;
                label += ` [ ${val} / ${max} ]`;
            }

            if (i === selectedIdx) {
                // Selection highlight
                ctx.fillStyle = 'rgba(0, 255, 255, 0.2)';
                ctx.fillRect(X + 15, optY - 22, W - 30, 28);
                ctx.fillStyle = '#fff';
                ctx.fillText('>> ' + label + ' <<', X + W/2, optY);
            } else {
                ctx.fillStyle = isInteractive ? '#bbb' : '#555';
                ctx.fillText(label, X + W/2, optY);
            }
        });

        ctx.restore();
    }

    return {
        update,
        draw,
        get active() { return isOpen; }
    };
})();

console.log('[DEBUG] Robust Debug Menu loaded');
