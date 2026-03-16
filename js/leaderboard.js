// ════════════════════════════════
// SYSTEM: Leaderboard System
// FILE: js/leaderboard.js
// RESPONSIBLE FOR:
//   - Storing high scores
//   - Loading high scores from LocalStorage
// DEPENDS ON: None
// EXPOSES TO: All systems (Leaderboard object)
// LAST MODIFIED: 2026-03-16
// ════════════════════════════════

const Leaderboard = (() => {
    // --- FIREBASE CONFIGURATION ---
    const firebaseConfig = {
        apiKey: "AIzaSyCqSBNzVyjcBl9jX3QtRqIrq_ywTuRj7mE",
        authDomain: "asteroiddestroyers-8f010.firebaseapp.com",
        projectId: "asteroiddestroyers-8f010",
        storageBucket: "asteroiddestroyers-8f010.firebasestorage.app",
        messagingSenderId: "145608633531",
        appId: "1:145608633531:web:a78533789625acbdf1cd9e",
        measurementId: "G-0T9QY69WZ1"
    };

    // Initialize Firebase
    let db = null;
    try {
        firebase.initializeApp(firebaseConfig);
        db = firebase.firestore();
        console.log('[LEADERBOARD] Firebase initialized');
    } catch (e) {
        console.error('[LEADERBOARD] Failed to initialize Firebase:', e);
    }

    const STORAGE_KEY_SP = 'raketka_scores';
    const STORAGE_KEY_MP = 'raketka_scores_mp';

    // Local cache for immediate UI responsiveness
    let cacheSP = [];
    let cacheMP = [];

    // Load initial data from localStorage (fallback) and Firestore (async)
    function init() {
        cacheSP = loadFromLocal(false);
        cacheMP = loadFromLocal(true);
        refreshFromCloud();
    }

    function loadFromLocal(isMP) {
        try {
            const key = isMP ? STORAGE_KEY_MP : STORAGE_KEY_SP;
            const data = localStorage.getItem(key);
            return data ? JSON.parse(data) : [];
        } catch (e) {
            return [];
        }
    }

    async function refreshFromCloud() {
        if (!db) return;
        try {
            // Fetch SP
            const spSnap = await db.collection('scores_sp').orderBy('score', 'desc').limit(10).get();
            cacheSP = spSnap.docs.map(doc => doc.data());
            localStorage.setItem(STORAGE_KEY_SP, JSON.stringify(cacheSP));

            // Fetch MP
            const mpSnap = await db.collection('scores_mp').orderBy('score', 'desc').limit(10).get();
            cacheMP = mpSnap.docs.map(doc => doc.data());
            localStorage.setItem(STORAGE_KEY_MP, JSON.stringify(cacheMP));

            console.log('[LEADERBOARD] Cache updated from cloud');
        } catch (e) {
            console.warn('[LEADERBOARD] Cloud fetch failed, using local data:', e.message);
        }
    }

    // Load the list of saved scores from cache
    function load(isMP = false) {
        return isMP ? cacheMP : cacheSP;
    }

    // Save a new score entry
    function save(entry, isMP = false) {
        const scores = load(isMP);
        const newEntry = {
            nick: entry.nick,
            score: entry.score,
            time: entry.time,
            level: entry.level,
            shipColor: entry.shipColor || 1,
            date: new Date().toISOString(),
        };

        // 1. Update local cache
        scores.push(newEntry);
        scores.sort((a, b) => b.score - a.score);
        if (scores.length > 100) scores.length = 100;

        // 2. Save to localStorage (fallback)
        try {
            const key = isMP ? STORAGE_KEY_MP : STORAGE_KEY_SP;
            localStorage.setItem(key, JSON.stringify(isMP ? cacheMP : cacheSP));
        } catch (e) {}

        // 3. Save to Cloud
        if (db) {
            const collection = isMP ? 'scores_mp' : 'scores_sp';
            db.collection(collection).add(newEntry)
                .then(() => console.log('[LEADERBOARD] Score saved to cloud'))
                .catch(e => console.warn('[LEADERBOARD] Cloud save failed:', e.message));
        }

        return scores;
    }

    // Get the top 10 highest scores
    function getTop10(isMP = false) {
        return load(isMP).slice(0, 10);
    }

    // Get the number 1 highest score
    function getBestScore(isMP = false) {
        const scores = load(isMP);
        return scores.length > 0 ? scores[0].score : 0;
    }

    // Get the full entry details for the number 1 highest score
    function getBestEntry(isMP = false) {
        const scores = load(isMP);
        return scores.length > 0 ? scores[0] : null;
    }

    // Determine where a new score would place on the leaderboard
    function findRank(score, isMP = false) {
        const scores = load(isMP);
        for (let i = 0; i < scores.length; i++) {
            if (score >= scores[i].score) return i + 1;
        }
        return scores.length + 1;
    }

    // Auto-init
    init();

    return {
        load,
        save,
        getTop10,
        getBestScore,
        getBestEntry,
        findRank,
        refreshFromCloud
    };
})();

console.log('[LEADERBOARD] Leaderboard module loaded');
