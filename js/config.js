// =============================================================================
// config.js — Game constants, colors, difficulty tables, scoring
// =============================================================================

const CONFIG = {
    // Screen
    SCREEN_W: 1280,
    SCREEN_H: 720,

    // Physics
    SHIP_THRUST: 300,           // pixels/sec²
    SHIP_ROTATION_SPEED: 4.0,   // radians/sec
    SHIP_FRICTION: 0.985,       // velocity multiplier per frame
    SHIP_MAX_SPEED: 500,        // pixels/sec
    KNOCKBACK_FORCE: 400,       // knockback on hit

    // Lives
    MAX_LIVES: 3,
    INVINCIBILITY_DURATION: 2.0, // seconds after hit
    BLINK_RATE: 0.15,            // seconds per blink cycle

    // Game timer
    GAME_DURATION: 180,          // 3 minutes in seconds

    // Shooting
    BASE_FIRE_INTERVAL: 0.8,    // seconds between shots
    PROJECTILE_SPEED: 600,      // pixels/sec
    PROJECTILE_LIFETIME: 2.0,   // seconds

    // Crystals
    CRYSTAL_COLLECT_DELAY: 0.8, // seconds before collectible
    CRYSTAL_BASE_MAGNET: 0,     // base magnet radius (0 = no magnet)

    // XP / Level
    XP_BASE_THRESHOLD: 5,       // crystals for first level-up (slightly increased due to more drops)
    XP_RARE: 5,                 // purple crystals value

    // Scoring
    SCORE_SMALL_ASTEROID: 10,
    SCORE_MEDIUM_ASTEROID: 25,
    SCORE_LARGE_ASTEROID: 50,
    SCORE_GIANT_ASTEROID: 100,
    SCORE_CRYSTAL: 5,
    SCORE_SURVIVAL_BONUS: 500,

    // Ship colors (selectable)
    SHIP_COLORS: [
        { name: "Bílá", rgb: [1, 1, 1] },
        { name: "Modrá", rgb: [0.3, 0.5, 1] },
        { name: "Zelená", rgb: [0.3, 1, 0.4] },
        { name: "Červená", rgb: [1, 0.3, 0.3] },
        { name: "Zlatá", rgb: [1, 0.85, 0.2] },
    ],

    // Difficulty phases (time-based) - Late game is much harder
    DIFFICULTY_PHASES: [
        { time: 0,   name: "Warm-up", maxAsteroids: 12, speedMult: 1.1, spawnInterval: 2.5 },
        { time: 20,  name: "Early",   maxAsteroids: 20, speedMult: 1.3, spawnInterval: 1.8 },
        { time: 50,  name: "Mid",     maxAsteroids: 30, speedMult: 1.5, spawnInterval: 1.2 },
        { time: 90,  name: "Hard",    maxAsteroids: 45, speedMult: 1.8, spawnInterval: 0.8 },
        { time: 130, name: "Intense", maxAsteroids: 60, speedMult: 2.2, spawnInterval: 0.5 },
        { time: 160, name: "Chaos",   maxAsteroids: 85, speedMult: 2.6, spawnInterval: 0.3 },
    ],

    // Multiplayer Revive
    REVIVE_TIME: 3.0, // seconds to revive ally


    // Asteroid types
    ASTEROID_TYPES: {
        small: { radiusMin: 15, radiusMax: 25, hp: 1, score: 10 },
        medium: { radiusMin: 30, radiusMax: 45, hp: 3, score: 25 },
        large: { radiusMin: 50, radiusMax: 65, hp: 6, score: 50 },
        giant: { radiusMin: 70, radiusMax: 90, hp: 12, score: 100 },
        comet: { radiusMin: 40, radiusMax: 55, hp: 8, score: 250 }, // Rare & Dangerous
    },

    // Spawn
    SPAWN_BUFFER: 100,        // pixels outside viewport
    MIN_SPAWN_DISTANCE: 300,  // min distance from ship

    // World bounds (infinite scrolling area — larger than screen for spawning)
    WORLD_RADIUS: 2000,

    // RPG Passive Shop Config (cena = globální, první nákup 1 krystal, roste u všech)
    PASSIVE_UPGRADES: {
        SPEED: {
            name: 'Rychlost lodi', icon: '🚀',
            scale: 0.05, // +5% per level
        },
        FIRE_RATE: {
            name: 'Kadence střelby', icon: '🔫',
            scale: 0.06, // -6% interval per level
        },
        DAMAGE: {
            name: 'Poškození střel', icon: '💥',
            scale: 0.08, // +8% dmg per level
        },
        MAGNET: {
            name: 'Síla magnetu', icon: '🧲',
            scale: 0.20, // +20% radius per level
        },
        HEAL: {
            name: 'Doplnění života', icon: '❤️',
        }
    }
};

console.log('[CONFIG] Game configuration loaded', CONFIG);
