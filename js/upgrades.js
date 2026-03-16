// ════════════════════════════════
// SYSTEM: Mechanics System
// FILE: js/upgrades.js
// RESPONSIBLE FOR:
//   - Passive upgrades logic (5-level system)
//   - Upgrade cost calculation and purchasing
//   - Applying stat modifiers to ships
// DEPENDS ON: Ship, CrystalManager, CONFIG
// EXPOSES TO: All systems (Upgrades, Upgrades2, createUpgrades)
// LAST MODIFIED: 2026-03-16
// ════════════════════════════════
function createUpgrades(shipRef) {
    const currentLevels = {
        DAMAGE: 0,
        FIRE_RATE: 0,
        COOLDOWN: 0,
        SPEED: 0,
        LUCK: 0,
    };
    
    const purchaseCounts = {
        DAMAGE: 0,
        FIRE_RATE: 0,
        COOLDOWN: 0,
        SPEED: 0,
        LUCK: 0,
    };
    
    let upgradeCount = 0;

    function reset() {
        Object.keys(currentLevels).forEach(k => { currentLevels[k] = 0; });
        Object.keys(purchaseCounts).forEach(k => { purchaseCounts[k] = 0; });
        upgradeCount = 0;
        applyAll();
        console.log('[UPGRADES] Reset 5-level passives for Ship' + shipRef.id);
    }

    function getLevel(id) {
        return currentLevels[id] || 0;
    }

    function getCost(id) {
        const cfg = CONFIG.PASSIVE_UPGRADES[id];
        if (!cfg) return { type: 'basic', amount: Infinity };
        
        if (id === 'HEAL') {
            return { type: 'basic', amount: 10 + upgradeCount * 4 };
        }
        
        const lv = currentLevels[id] || 0;
        const maxLv = cfg.maxLevel || 5;
        if (lv >= maxLv) return { type: 'basic', amount: Infinity };
        
        const myPurchases = purchaseCounts[id] || 0;
        const otherPurchases = upgradeCount - myPurchases;
        
        let type = 'basic';
        let amount = 1;
        
        const targetLv = lv + 1;
        
        if (targetLv === 1) {
            type = 'basic';
            amount = 2 + (myPurchases * 2) + Math.floor(otherPurchases / 3);
        } else if (targetLv === 2) {
            type = 'basic';
            amount = 5 + (myPurchases * 3) + Math.floor(otherPurchases / 2);
        } else if (targetLv === 3) {
            type = 'rare';
            amount = 1 + Math.floor(myPurchases / 2) + Math.floor(otherPurchases / 6);
        } else if (targetLv === 4) {
            type = 'rare';
            amount = 3 + Math.floor(myPurchases) + Math.floor(otherPurchases / 4);
        } else if (targetLv === 5) {
            type = 'special';
            amount = 1;
        }
        
        return { type, amount };
    }

    function upgrade(id) {
        const cost = getCost(id);
        if (CrystalManager.spendCrystals(cost.type, cost.amount, shipRef.id)) {
            purchaseCounts[id] = (purchaseCounts[id] || 0) + 1;
            upgradeCount++;
            currentLevels[id]++;
            apply(id);
            console.log(`[UPGRADES] Ship${shipRef.id} upgraded ${id} to level ${currentLevels[id]} (spent ${cost.amount} ${cost.type})`);
            return true;
        }
        return false;
    }

    function buyHeal() {
        const cost = getCost('HEAL');
        if (CrystalManager.spendCrystals(cost.type, cost.amount, shipRef.id)) {
            upgradeCount++;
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
            case 'DAMAGE':
                // +15% per level. Lvl 5: Piercing Rounds
                shipRef.stats.damageMult = 1.0 + lv * cfg.scale;
                if (lv >= 5) shipRef.stats.piercing = 1; // Pierce 1 extra target
                break;
            case 'FIRE_RATE':
                // -10% per level. Lvl 5: Overcharge (every 5th shot = 3x + explosion)
                shipRef.stats.fireInterval = CONFIG.BASE_FIRE_INTERVAL * (1.0 - lv * cfg.scale);
                shipRef.stats.overcharge = (lv >= 5);
                break;
            case 'COOLDOWN':
                // -10% per level. Lvl 5: Ability Echo (see abilities.js for logic)
                shipRef.stats.cooldownReduction = lv * cfg.scale; // 0.0 to 0.5
                shipRef.stats.abilityEcho = (lv >= 5);
                break;
            case 'SPEED':
                // +10% per level. Lvl 5: Flame Trail
                shipRef.stats.thrustMult = 1.0 + lv * cfg.scale;
                shipRef.stats.flameTrail = (lv >= 5);
                break;
            case 'LUCK':
                // +10% rare crystal chance per level. Lvl 5: Magnetic Burst
                shipRef.stats.luckyDrop = lv * cfg.scale; // 0.0 to 0.5
                shipRef.stats.magneticBurst = (lv >= 5);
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

console.log('[UPGRADES] Upgrades module loaded (5-level passives: DAMAGE, FIRE_RATE, COOLDOWN, SPEED, LUCK)');
