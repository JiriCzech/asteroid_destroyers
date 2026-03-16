// ════════════════════════════════
// SYSTEM: Configuration
// FILE: js/config.js
// RESPONSIBLE FOR:
//   - Global constants, tunables, physics values, screen dimensions
// DEPENDS ON: None
// EXPOSES TO: All systems (CONFIG object)
// LAST MODIFIED: 2026-03-16
// ════════════════════════════════

const CONFIG = {
    // Screen
    SCREEN_W: 1920,
    SCREEN_H: 1080,
    SCALE_FACTOR: 1.2, // Factor to scale elements for FullHD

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
        { name: "white", rgb: [1, 1, 1] },
        { name: "blue", rgb: [0.3, 0.5, 1] },
        { name: "green", rgb: [0.3, 1, 0.4] },
        { name: "red", rgb: [1, 0.3, 0.3] },
        { name: "gold", rgb: [1, 0.85, 0.2] },
    ],

    // Difficulty phases (time-based) - Late game is much harder
    DIFFICULTY_PHASES: [
        { time: 0,   id: "warmup", maxAsteroids: 12, speedMult: 1.1, spawnInterval: 2.5 },
        { time: 20,  id: "early",   maxAsteroids: 20, speedMult: 1.3, spawnInterval: 1.8 },
        { time: 50,  id: "mid",     maxAsteroids: 30, speedMult: 1.5, spawnInterval: 1.2 },
        { time: 90,  id: "hard",    maxAsteroids: 45, speedMult: 1.8, spawnInterval: 0.8 },
        { time: 130, id: "intense", maxAsteroids: 60, speedMult: 2.2, spawnInterval: 0.5 },
        { time: 160, id: "chaos",   maxAsteroids: 85, speedMult: 2.6, spawnInterval: 0.3 },
    ],

    // Multiplayer Revive
    REVIVE_TIME: 3.0, // seconds to revive ally


    // Asteroid types (Scaled for FullHD)
    ASTEROID_TYPES: {
        small: { radiusMin: 18, radiusMax: 30, hp: 1, score: 10 },
        medium: { radiusMin: 36, radiusMax: 54, hp: 3, score: 25 },
        large: { radiusMin: 60, radiusMax: 78, hp: 6, score: 50 },
        giant: { radiusMin: 85, radiusMax: 110, hp: 12, score: 100 },
        mega: { radiusMin: 145, radiusMax: 180, hp: 30, score: 250 },  // Event boss asteroid
        comet: { radiusMin: 48, radiusMax: 66, hp: 8, score: 250 }, // Rare & Dangerous
    },

    // Events
    EVENT_CONFIG: {
        timeBetweenEvents: [20, 40], // MIN, MAX seconds
        durationNotification: 3.0,
    },

    // Spawn
    SPAWN_BUFFER: 100,        // pixels outside viewport
    MIN_SPAWN_DISTANCE: 300,  // min distance from ship

    // World bounds (infinite scrolling area — larger than screen for spawning)
    WORLD_RADIUS: 3000,

    // RPG Passive Shop Config — 5 levels per passive, stronger scaling
    PASSIVE_UPGRADES: {
        DAMAGE: {
            icon: '💥',
            maxLevel: 5,
            scale: 0.15, // +15% dmg per level
        },
        FIRE_RATE: {
            icon: '🔫',
            maxLevel: 5,
            scale: 0.10, // -10% interval per level
        },
        COOLDOWN: {
            icon: '⏱️',
            maxLevel: 5,
            scale: 0.10, // -10% ability cooldown per level
        },
        SPEED: {
            icon: '🚀',
            maxLevel: 5,
            scale: 0.10, // +10% speed per level
        },
        LUCK: {
            icon: '🍀',
            maxLevel: 5,
            scale: 0.10, // +10% rare crystal chance per level
        },
        HEAL: {
            icon: '❤️',
        }
    }
};

console.log('[CONFIG] Game configuration loaded', CONFIG);
