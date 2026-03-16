// ════════════════════════════════
// SYSTEM: Difficulty System
// FILE: js/difficulty.js
// RESPONSIBLE FOR:
//   - Defining game phases based on time
//   - Providing current asteroid spawn rates
// DEPENDS ON: None
// EXPOSES TO: All systems (Difficulty object)
// LAST MODIFIED: 2026-03-16
// ════════════════════════════════

const Difficulty = (() => {
    let currentPhase = CONFIG.DIFFICULTY_PHASES[0];
    let lastPhaseName = '';
    
    // Mini-events
    let eventTimer = 0;
    let nextEventTime = getRandomEventTime();

    function getRandomEventTime() {
        return CONFIG.EVENT_CONFIG.timeBetweenEvents[0] + Math.random() * (CONFIG.EVENT_CONFIG.timeBetweenEvents[1] - CONFIG.EVENT_CONFIG.timeBetweenEvents[0]);
    }

    // Get the current difficulty configuration based on elapsed game time
    function getPhase(elapsedTime) {
        let phase = CONFIG.DIFFICULTY_PHASES[0];
        for (let i = CONFIG.DIFFICULTY_PHASES.length - 1; i >= 0; i--) {
            if (elapsedTime >= CONFIG.DIFFICULTY_PHASES[i].time) {
                phase = CONFIG.DIFFICULTY_PHASES[i];
                break;
            }
        }
        if (phase.id !== lastPhaseName) {
            lastPhaseName = phase.id;
            console.log('[DIFFICULTY] Phase changed to:', phase.id,
                '| maxAsteroids:', phase.maxAsteroids,
                '| speedMult:', phase.speedMult,
                '| spawnInterval:', phase.spawnInterval);
        }
        currentPhase = phase;
        return phase;
    }

    function updateEvents(dt) {
        eventTimer += dt;
        if (eventTimer >= nextEventTime) {
            eventTimer = 0;
            nextEventTime = getRandomEventTime();
            return true; // Trigger event
        }
        return false;
    }

    // Reset difficulty phase to initial state
    function reset() {
        currentPhase = CONFIG.DIFFICULTY_PHASES[0];
        lastPhaseName = '';
        eventTimer = 0;
        nextEventTime = getRandomEventTime();
    }

    return {
        getPhase,
        updateEvents,
        reset,
        get current() { return currentPhase; },
    };
})();

console.log('[DIFFICULTY] Difficulty module loaded');
