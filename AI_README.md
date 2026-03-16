# Raketka

**Description**: An intense action arcade (bullet-heaven) game where players survive space swarming with asteroids.

**Core Gameplay Loop**:
- Fly in space with endless scrolling.
- Destroy incoming asteroids from all sides.
- Collect dropped crystals for XP and currency.
- Level up to acquire new active abilities and purchase passive upgrades.
- Survive for 3 minutes or die trying.

**Key Systems**:
* Game Loop & States (`js/main.js`)
* Player Ship & Movement (`js/ship.js`)
* Asteroids & Collision (`js/asteroid.js`)
* Projectiles (`js/projectile.js`)
* Crystals / XP / Currency (`js/crystal.js`)
* Upgrades & Abilities (`js/upgrades.js`, `js/abilities.js`)
* Rendering & Camera (`js/camera.js`, `js/particles.js`, `js/screens.js`)

**Technology Stack**:
- HTML5 Canvas
- Vanilla JavaScript (ES6)
- CSS3

**Folder Structure Overview**:
- `/` - Root containing HTML, CSS, and AI documentation.
- `/js/` - All core game logic and systems.
- `/drawables/` - Image assets.
- `/skills/` - Prompts and design documents.

**Quick-Start**:
Open `js/main.js` to understand the core game loop and state management.
