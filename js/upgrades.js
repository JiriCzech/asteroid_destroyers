// =============================================================================
// upgrades.js — Pure Passive Abilities, PER-PLAYER instances
// =============================================================================
function createUpgrades(shipRef) {
    // Current level (0-10) per passive category
    const currentLevels = {
        SPEED: 0,
        FIRE_RATE: 0,
        DAMAGE: 0,
        MAGNET: 0,
    };

    function reset() {
        Object.keys(currentLevels).forEach(k => { currentLevels[k] = 0; });
        applyAll();
        console.log('[UPGRADES] Reset 10-level passives for Ship' + shipRef.id);
    }

    function getLevel(id) {
        return currentLevels[id] || 0;
    }

    function getCost(id) {
        const cfg = CONFIG.PASSIVE_UPGRADES[id];
        if (!cfg) return Infinity;
        if (id === 'HEAL') return CrystalManager.getNextUpgradeCost();
        const lv = currentLevels[id];
        if (lv >= 10) return Infinity;
        return CrystalManager.getNextUpgradeCost();
    }

    function upgrade(id) {
        const cost = getCost(id);
        if (CrystalManager.spendCrystals(cost)) {
            CrystalManager.incrementUpgradeCount();
            currentLevels[id]++;
            apply(id);
            console.log(`[UPGRADES] Ship${shipRef.id} upgraded ${id} to level ${currentLevels[id]}`);
            return true;
        }
        return false;
    }

    function buyHeal() {
        const cost = CrystalManager.getNextUpgradeCost();
        if (CrystalManager.spendCrystals(cost)) {
            CrystalManager.incrementUpgradeCount();
            shipRef.lives++;
            console.log(`[UPGRADES] Ship${shipRef.id} bought extra life. Total: ${shipRef.lives}`);
            return true;
        }
        return false;
    }

    function apply(id) {
        const lv = currentLevels[id];
        const cfg = CONFIG.PASSIVE_UPGRADES[id];
        if (!cfg) return;

        switch (id) {
            case 'SPEED':
                // +5% per level, Milestone 5: -10% friction, Milestone 10: Light trail
                shipRef.stats.thrustMult = 1.0 + lv * cfg.scale;
                if (lv >= 5) shipRef.stats.extraFriction = 0.05; // Less friction
                break;
            case 'FIRE_RATE':
                // -6% interval per level, Milestone 5: Glow, Milestone 10: Every 5th shot 2x dmg
                shipRef.stats.fireInterval = CONFIG.BASE_FIRE_INTERVAL * (1.0 - lv * cfg.scale);
                break;
            case 'DAMAGE':
                // +8% damage per level, Milestone 5: Larger shells, Milestone 10: Piercing
                shipRef.stats.damageMult = 1.0 + lv * cfg.scale;
                if (lv >= 10) shipRef.stats.piercing = 2; // Fixed piercing at max
                break;
            case 'MAGNET':
                // +20% radius per level, Milestone 5: Fast pull, Milestone 10: Instant
                shipRef.stats.magnetRadius = CONFIG.CRYSTAL_BASE_MAGNET + lv * cfg.scale * 100; // Base 0, adds 100px per level etc
                if (lv >= 10) shipRef.stats.magnetBonus = 1000; // Extreme range at max
                break;
        }
    }

    function applyAll() {
        Object.keys(currentLevels).forEach(id => apply(id));
    }

    return {
        reset,
        getLevel,
        getCost,
        upgrade,
        buyHeal,
        currentLevels,
    };
}

// Global instances — created properly in initGame, defaults for module loading
let Upgrades = createUpgrades({ id: 1, stats: {} });
let Upgrades2 = null;

console.log('[UPGRADES] Upgrades module loaded (10-level passives shop)');
