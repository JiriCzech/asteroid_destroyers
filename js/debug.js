// =============================================================================
// debug.js — Hierarchical Debug/Test Menu
// =============================================================================

const DebugMenu = (() => {
    let active = false;
    let menuStack = []; 
    let selectedIdx = 0;

    const close = () => {
        active = false;
        menuStack = [];
        if (window.gamePausedByDebug) {
            window.setGamePaused(false);
            window.gamePausedByDebug = false;
        }
    };

    const buildMainMenu = () => [
        { label: '--- DIFFICULTY ---', action: null },
        ...CONFIG.DIFFICULTY_PHASES.map(p => ({
            label: `Phase: ${p.name}`,
            action: () => { window.setGameTimer(p.time); close(); }
        })),
        { label: '--- MANAGEMENT ---', action: null },
        { label: 'Ship Management...', action: () => openSubMenu(buildShipManagementMenu()) },
        { label: 'Spawning...', action: () => openSubMenu(buildSpawnMenu()) },
        { label: '--- EXIT ---', action: () => { close(); } },
    ];

    const buildShipManagementMenu = () => [
        { label: 'Set XP Level...', action: () => openSubMenu(buildLevelMenu()) },
        { label: 'Toggle Invincibility', action: () => { Ship.invincibilityTime = Ship.invincibilityTime > 0 ? 0 : 999999; close(); } },
        { label: '--- P1 UPGRADES ---', action: null },
        { label: 'Browse Upgrades (P1)', action: () => openSubMenu(buildUpgradeMenu(Upgrades, 'Ship 1')) },
        { label: 'Browse Abilities (P1)', action: () => openSubMenu(buildAbilityMenu(Abilities, 'Ship 1')) },
        ...(Upgrades2 ? [
            { label: '--- P2 UPGRADES ---', action: null },
            { label: 'Browse Upgrades (P2)', action: () => openSubMenu(buildUpgradeMenu(Upgrades2, 'Ship 2')) },
            { label: 'Browse Abilities (P2)', action: () => openSubMenu(buildAbilityMenu(Abilities2, 'Ship 2')) },
        ] : []),
    ];

    const buildSpawnMenu = () => [
        { label: 'Spawn Comet', action: () => { AsteroidManager.spawn(null, 'comet'); close(); } },
        { label: 'Spawn Team Crystal', action: () => { CrystalManager.spawn(Ship.worldX, Ship.worldY - 100, 0, 0, 'team_upgrade'); close(); } },
        { label: 'Spawn Crystal (Basic)', action: () => { CrystalManager.spawn(Ship.worldX + 50, Ship.worldY - 50, 0, 0, 'basic'); close(); } },
        { label: 'Spawn Crystal (Rare)', action: () => { CrystalManager.spawn(Ship.worldX - 50, Ship.worldY - 50, 0, 0, 'rare'); close(); } },
    ];

    const buildLevelMenu = () => {
        const lvls = [1, 5, 10, 20, 30, 50];
        return lvls.map(l => ({
            label: `Level ${l}`,
            action: () => { CrystalManager.setLevel(l); close(); }
        }));
    };

    const buildUpgradeMenu = (manager, label) => {
        if (!manager) return [{ label: 'Not available', action: null }];
        return manager.DEFS.map(def => {
            return {
                label: `[L/R] ${def.icon} ${def.name}`,
                getVal: () => manager.currentRanks[def.id] ?? 0,
                onLeft: () => { const r = manager.currentRanks[def.id] ?? 0; if (r > 0) manager.setRank(def.id, r - 1); },
                onRight: () => { const r = manager.currentRanks[def.id] ?? 0; if (r < 3) manager.setRank(def.id, r + 1); },
                onNum: (n) => { manager.setRank(def.id, n); },
                action: null 
            };
        });
    };

    const buildAbilityMenu = (manager, label) => {
        if (!manager) return [{ label: 'Not available', action: null }];
        return manager.DEFS.map(def => {
            return {
                label: `[L/R] ${def.icon} ${def.name}`,
                getVal: () => (manager.acquired[def.id] !== undefined) ? (manager.acquired[def.id] + 1) : 0,
                onLeft: () => { const r = (manager.acquired[def.id] ?? -1) + 1; if (r > 0) manager.setRank(def.id, r - 1); },
                onRight: () => { const r = (manager.acquired[def.id] ?? -1) + 1; if (r < 3) manager.setRank(def.id, r + 1); },
                onNum: (n) => { manager.setRank(def.id, n); },
                action: null
            };
        });
    };

    function openSubMenu(options) {
        menuStack.push({ options, selectedIdx });
        selectedIdx = 0;
    }

    function update() {
        if (Input.pressed.debug) {
            if (active) {
                close();
            } else {
                active = true;
                menuStack = [{ options: buildMainMenu(), selectedIdx: 0 }];
                selectedIdx = 0;
                if (!window.getGamePaused()) {
                    window.setGamePaused(true);
                    window.gamePausedByDebug = true;
                }
            }
        }

        if (!active || menuStack.length === 0) return;

        const currentMenu = menuStack[menuStack.length - 1];
        const opts = currentMenu.options;

        if (Input.pressed.menuUp) {
            selectedIdx = (selectedIdx - 1 + opts.length) % opts.length;
            while (opts[selectedIdx].action === null && !opts[selectedIdx].onLeft) selectedIdx = (selectedIdx - 1 + opts.length) % opts.length;
        }
        if (Input.pressed.menuDown) {
            selectedIdx = (selectedIdx + 1) % opts.length;
            while (opts[selectedIdx].action === null && !opts[selectedIdx].onLeft) selectedIdx = (selectedIdx + 1) % opts.length;
        }
        
        const curOpt = opts[selectedIdx];
        if (Input.pressed.menuLeft && curOpt.onLeft) curOpt.onLeft();
        if (Input.pressed.menuRight && curOpt.onRight) curOpt.onRight();
        
        if (curOpt.onNum) {
            if (Input.pressed.num1) curOpt.onNum(1);
            if (Input.pressed.num2) curOpt.onNum(2);
            if (Input.pressed.num3) curOpt.onNum(3);
            if (Input.pressed.num0) curOpt.onNum(0);
        }

        if (Input.pressed.confirm) {
            if (curOpt.action) curOpt.action();
        }
        if (Input.pressed.back && menuStack.length > 1) {
            menuStack.pop();
            selectedIdx = menuStack[menuStack.length - 1].selectedIdx;
        } else if (Input.pressed.back && menuStack.length === 1) {
            close();
        }
    }

    function draw(ctx) {
        if (!active || menuStack.length === 0) return;

        const currentMenu = menuStack[menuStack.length - 1];
        const opts = currentMenu.options;
        const W = 520;
        const H = Math.min(650, opts.length * 35 + 130);
        const X = (CONFIG.SCREEN_W - W) / 2;
        const Y = (CONFIG.SCREEN_H - H) / 2;

        ctx.save();
        ctx.fillStyle = 'rgba(0, 0, 15, 0.97)';
        ctx.strokeStyle = '#0ff';
        ctx.lineWidth = 2;
        ctx.fillRect(X, Y, W, H);
        ctx.strokeRect(X, Y, W, H);

        ctx.textAlign = 'center';
        ctx.font = 'bold 22px "Courier New", monospace';
        ctx.fillStyle = '#0ff';
        ctx.fillText('DEBUG / TEST TOOL', X + W/2, Y + 35);
        
        ctx.font = '12px "Courier New", monospace';
        ctx.fillStyle = '#f0f';
        const navHint = menuStack.length > 1 ? '[ESC/BACK] return | [L/R] change' : '[ESC] close | [ENTER] select';
        ctx.fillText(navHint, X + W/2, Y + 60);

        ctx.font = '16px "Courier New", monospace';
        const startY = Y + 100;
        opts.forEach((opt, i) => {
            const optY = startY + i * 35;
            if (optY > Y + H - 20) return; 

            let label = opt.label;
            if (opt.getVal) {
                const val = opt.getVal();
                label += ` (Rank: ${val}/3)`;
            }

            if (i === selectedIdx) {
                ctx.fillStyle = 'rgba(0, 255, 255, 0.25)';
                ctx.fillRect(X + 20, optY - 20, W - 40, 30);
                ctx.fillStyle = '#fff';
                ctx.fillText('> ' + label + ' <', X + W/2, optY);
            } else {
                ctx.fillStyle = (opt.action === null && !opt.onLeft) ? '#444' : '#bbb';
                ctx.fillText(label, X + W/2, optY);
            }
        });

        ctx.restore();
    }

    return {
        update,
        draw,
        active: () => active
    };
})();
