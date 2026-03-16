# Code Index

### `js/main.js`
System: Game Loop & State
Responsibility: Core entry point, game loop, state transitions, and high-level collision routing.
Key functions: `initGame()`, `gameLoop()`, `updatePlaying()`, `drawPlaying()`
Depends on: All systems

### `js/config.js`
System: Configuration
Responsibility: Global constants, tunables, physics values, and screen dimensions.
Key functions: N/A
Depends on: None

### `js/ship.js`
System: Player System
Responsibility: Player data structure, physics movement, drawing, and taking damage.
Key functions: `Ship.update()`, `Ship.draw()`, `Ship.takeDamage()`
Depends on: `Input`, `Particles`, `CONFIG`

### `js/asteroid.js`
System: Enemy System
Responsibility: Spawns, moves, and manages asteroids of varying sizes and types.
Key functions: `AsteroidManager.update()`, `AsteroidManager.spawn()`, `AsteroidManager.splitAsteroid()`
Depends on: `CrystalManager`, `Particles`

### `js/projectile.js`
System: Projectile System
Responsibility: Handles auto-firing and projectile collision against asteroids.
Key functions: `ProjectileManager.update()`, `ProjectileManager.spawn()`, `ProjectileManager.checkCollisions()`
Depends on: `AsteroidManager`, `Particles`

### `js/crystal.js`
System: XP & Currency System
Responsibility: Drops crystals from asteroids, handles magnet attraction, and triggers level-ups.
Key functions: `CrystalManager.update()`, `CrystalManager.spawn()`, `CrystalManager.collect()`
Depends on: `Ship`

### `js/upgrades.js`
System: Upgrades System
Responsibility: Manages passive upgrades available in the shop between runs or during pauses.
Key functions: `createUpgrades()`
Depends on: `Ship`

### `js/abilities.js`
System: Abilities System
Responsibility: Active abilities triggered automatically or via input, acquired through level-ups.
Key functions: `createAbilities()`
Depends on: `Ship`, `ProjectileManager`

### `js/input.js`
System: Input System
Responsibility: Captures keyboard and gamepad events.
Key functions: `Input.update()`, `Input.consumePressed()`
Depends on: None

### `js/camera.js`
System: Camera System
Responsibility: Tracks players and defines the viewport offset.
Key functions: `Camera.update()`, `Camera.toScreenX()`, `Camera.toScreenY()`
Depends on: None

### `js/particles.js`
System: Particle System
Responsibility: Manages visual effects like explosions and thrust trails.
Key functions: `Particles.createExplosion()`, `Particles.update()`, `Particles.draw()`
Depends on: `Camera`

### `js/screens.js`
System: UI System
Responsibility: Draws complex full-screen UI menus like intro, start, game over.
Key functions: `Screens.drawStartScreen()`, `Screens.updateStartScreen()`
Depends on: `Input`

### `js/hud.js`
System: HUD System
Responsibility: Draws in-game overlays like HP bars, score, and level.
Key functions: `HUD.update()`, `HUD.draw()`
Depends on: `Ship`, `CrystalManager`

### `js/difficulty.js`
System: Difficulty System
Responsibility: Defines game phases and asteroid spawn rates over time.
Key functions: `Difficulty.getPhase()`
Depends on: None

### `js/audio.js`
System: Audio System
Responsibility: Synthesizes or plays sound effects.
Key functions: `Audio.play()`, `Audio.init()`
Depends on: None

### `js/leaderboard.js`
System: Leaderboard System
Responsibility: Stores and retrieves high scores using LocalStorage.
Key functions: `Leaderboard.save()`, `Leaderboard.get()`, `Leaderboard.draw()`
Depends on: None

### `js/debug.js`
System: Debug System
Responsibility: Development menu for testing features.
Key functions: `DebugMenu.update()`, `DebugMenu.draw()`
Depends on: `Input`
