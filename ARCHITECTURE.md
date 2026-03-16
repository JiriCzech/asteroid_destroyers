# Architecture

## Main Game Loop
The game is driven by `requestAnimationFrame` in `js/main.js`. The state machine governs the current phase (INTRO, START_SCREEN, COUNTDOWN, PLAYING, UPGRADE_SCREEN, GAME_OVER).
During `PLAYING`, the loop updates Input, applies physics/movement to entities (Ship, Asteroids, Projectiles), checks collisions, and renders everything to the HTML5 Canvas via `ctx`.

## Critical Boundaries
**[CRITICAL]** `js/main.js`: Contains the state machine. Changes here affect the entire lifecycle.
**[CRITICAL]** `js/config.js`: Centralized constants. Changing these alters game balance completely.

## Core Systems

### Game Loop & State (`js/main.js`)
- **Owns**: Game state (`gameState`), main timer, score, coordinate system.
- **Reads**: `Input`, `AsteroidManager`, `ProjectileManager`, `CrystalManager`, `Ship`.
- **Exposes**: Global state.

### Player System (`js/ship.js`)
- **Owns**: Player coordinates, velocity, health, invincibility, input mapping to movement.
- **Reads**: `Input`, `CONFIG`.
- **Exposes**: `Ship` (and `Ship2`) objects with positions and collision points.

### Enemy / Asteroid System (`js/asteroid.js`)
- **Owns**: Asteroid entities, their movement, spawning logic, and collision.
- **Reads**: `Difficulty`, `Camera`.
- **Exposes**: `AsteroidManager`, asteroid arrays.

### Projectile System (`js/projectile.js`)
- **Owns**: Player bullets, firing logic, hit detection on asteroids.
- **Reads**: `Ship`, `AsteroidManager`.
- **Exposes**: `ProjectileManager`.

### XP & Currency System (`js/crystal.js`)
- **Owns**: Crystal entities, collection logic, level-up threshold.
- **Reads**: `Ship`.
- **Exposes**: `CrystalManager`, level up triggers.

### Upgrade & Abilities System (`js/upgrades.js`, `js/abilities.js`)
- **Owns**: Passive shop upgrades, active abilities (Nova, Laser, etc.), cooldowns.
- **Reads**: `Ship`.
- **Exposes**: `Upgrades`, `Abilities`.

### Rendering & Camera (`js/camera.js`, `js/particles.js`, `js/screens.js`, `js/hud.js`)
- **Owns**: Viewport transformations, particle effects, UI drawing.
- **Reads**: Entity positions, score.
- **Exposes**: `Camera`, `Particles`, `Screens`, `HUD`.
