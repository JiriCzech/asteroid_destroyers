# Coding Conventions

- **Language:** JavaScript (ES6+), running in Browser.
- **Naming Conventions:**
  - `camelCase` for variables and functions (e.g., `gameTimer`, `updatePlaying`).
  - `PascalCase` for system singletons and classes (e.g., `AsteroidManager`, `Ship`, `DebugMenu`).
  - `UPPER_CASE` for global constants (e.g., `CONFIG.SCREEN_W`).
- **Function Length:** Keep functions focused, ideally under ~30-50 lines. Large systems like `updatePlaying` can be an exception but should delegate logic.
- **Comments:**
  - JSDoc or brief 1-line comments above functions explaining their purpose.
  - Inline comments for complex algorithms or math (e.g., collision logic).
  - Every file must have a standard AI header at the top.
- **Module Structure:**
  - No bundlers currently (load order managed in `index.html`).
  - Systems expose themselves via global variables (e.g., `window.AsteroidManager = ...` or top-level `const`).
  - Use IIFE `(function() { 'use strict'; ... })();` to encapsulate private state where applicable.
- **Error Handling:** Use `console.warn` and `console.error` for missing entities or broken states.
- **Anti-patterns to avoid:**
  - Avoid creating garbage in the inner game loop (e.g., allocating new objects inside `update` or `draw`). Pass result objects or modify existing ones to avoid Garbage Collection stutter.
  - Do not use DOM manipulation during gameplay; everything renders to `canvas`.
