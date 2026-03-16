const DEFS = [
    { id: 'A1', category: 'GUN', isEvolution: false },
    { id: 'A2', category: 'GUN', isEvolution: false },
    { id: 'A3', category: 'GUN', isEvolution: false },
    { id: 'A4', category: 'DRONE', isEvolution: false },
    { id: 'A5', category: 'DRONE', isEvolution: false },
    { id: 'A6', category: 'DRONE', isEvolution: false },
    { id: 'A7', category: 'GUN', isEvolution: true },
    { id: 'A8', category: 'DRONE', isEvolution: true }
];

let acquired = { 'A1': 0 };
let unlocked = { 'A7': true };
let evolved = {};
let shipRef = { id: 1 };

function getAvailable() {
    const available = [];
    DEFS.forEach(def => {
        const rank = acquired[def.id] !== undefined ? acquired[def.id] : -1;
        const nextRank = rank + 1;
        
        if (unlocked[def.id] && !evolved[def.id]) {
            available.push({ ...def, currentRank: rank, nextRank: rank + 1, isAbility: true, isEvolution: true });
        } else if (nextRank < 3) {
            available.push({ ...def, currentRank: rank, nextRank, isAbility: true, isEvolution: false });
        }
    });
    return available;
}

function pickRandom(count) {
    let available = getAvailable();
    if (available.length === 0) return [];
    
    const actualCount = count + 1; // test extraCard

    const ownedIds = Object.keys(acquired).filter(id => acquired[id] >= 0);
    const ownedCategories = new Set(ownedIds.map(id => DEFS.find(d => d.id === id)?.category).filter(Boolean));

    const evos = available.filter(a => a.isEvolution);
    const safeCandidates = available.filter(a => !a.isEvolution && acquired[a.id] >= 0);
    const buildCandidates = available.filter(a => !a.isEvolution && acquired[a.id] === undefined && ownedCategories.has(a.category));
    const chaosCandidates = available.filter(a => !a.isEvolution && acquired[a.id] === undefined && !ownedCategories.has(a.category));

    const tryPick = (list) => {
        if (list.length > 0) {
            const item = list.shift();
            picked.push(item);
            available = available.filter(a => a.id !== item.id);
            return true;
        }
        return false;
    };

    const picked = [];

    // 1. SAFE
    if (evos.length > 0) {
        const e = evos.shift();
        picked.push(e);
        available = available.filter(a => a.id !== e.id);
    } else {
        tryPick(safeCandidates);
    }

    // 2. BUILD
    if (picked.length < actualCount) tryPick(buildCandidates);

    // 3. CHAOS
    if (picked.length < actualCount) tryPick(chaosCandidates);

    while (picked.length < actualCount && available.length > 0) {
        // BUG LIKELY HERE: available.shift() gets items already in picked! 
        // Oh wait, tryPick does filter them out.
        // What if an item was in safeCandidates, but didn't get picked? It's still in available.
        picked.push(available.shift());
    }

    return picked;
}

console.log("TEST RUN:");
for(let i=0; i<10; i++) {
   console.log(pickRandom(3).map(p => p.id));
}
