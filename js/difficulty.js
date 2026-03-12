// =============================================================================
// difficulty.js — Time-based difficulty scaling (6 phases over 180s)
// =============================================================================

const Difficulty = (() => {
    let currentPhase = CONFIG.DIFFICULTY_PHASES[0];
    let lastPhaseName = '';

    function getPhase(elapsedTime) {
        let phase = CONFIG.DIFFICULTY_PHASES[0];
        for (let i = CONFIG.DIFFICULTY_PHASES.length - 1; i >= 0; i--) {
            if (elapsedTime >= CONFIG.DIFFICULTY_PHASES[i].time) {
                phase = CONFIG.DIFFICULTY_PHASES[i];
                break;
            }
        }
        if (phase.name !== lastPhaseName) {
            lastPhaseName = phase.name;
            console.log('[DIFFICULTY] Phase changed to:', phase.name,
                '| maxAsteroids:', phase.maxAsteroids,
                '| speedMult:', phase.speedMult,
                '| spawnInterval:', phase.spawnInterval);
        }
        currentPhase = phase;
        return phase;
    }

    function reset() {
        currentPhase = CONFIG.DIFFICULTY_PHASES[0];
        lastPhaseName = '';
    }

    return {
        getPhase,
        reset,
        get current() { return currentPhase; },
    };
})();

console.log('[DIFFICULTY] Difficulty module loaded');
