// =============================================================================
// leaderboard.js — localStorage JSON persistence, top 10
// =============================================================================

const Leaderboard = (() => {
    const STORAGE_KEY = 'raketka_scores';

    function load() {
        try {
            const data = localStorage.getItem(STORAGE_KEY);
            if (data) {
                const parsed = JSON.parse(data);
                console.log('[LEADERBOARD] Loaded', parsed.length, 'scores from localStorage');
                return parsed;
            }
        } catch (e) {
            console.warn('[LEADERBOARD] Error loading scores:', e.message);
        }
        return [];
    }

    function save(entry) {
        const scores = load();
        scores.push({
            nick: entry.nick,
            score: entry.score,
            time: entry.time,
            level: entry.level,
            shipColor: entry.shipColor,
            date: new Date().toISOString(),
        });
        scores.sort((a, b) => b.score - a.score);
        // Keep top 100
        if (scores.length > 100) scores.length = 100;
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(scores));
            console.log('[LEADERBOARD] Saved score:', entry.nick, entry.score,
                '| Total entries:', scores.length);
        } catch (e) {
            console.warn('[LEADERBOARD] Error saving:', e.message);
        }
        return scores;
    }

    function getTop10() {
        const scores = load();
        return scores.slice(0, 10);
    }

    function getBestScore() {
        const scores = load();
        return scores.length > 0 ? scores[0].score : 0;
    }

    function getBestEntry() {
        const scores = load();
        return scores.length > 0 ? scores[0] : null;
    }

    function findRank(score) {
        const scores = load();
        for (let i = 0; i < scores.length; i++) {
            if (score >= scores[i].score) return i + 1;
        }
        return scores.length + 1;
    }

    return {
        load,
        save,
        getTop10,
        getBestScore,
        getBestEntry,
        findRank,
    };
})();

console.log('[LEADERBOARD] Leaderboard module loaded');
