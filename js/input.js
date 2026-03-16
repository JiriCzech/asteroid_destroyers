// ════════════════════════════════
// SYSTEM: Input System
// FILE: js/input.js
// RESPONSIBLE FOR:
//   - Capturing keyboard events (P1 & P2, menus)
//   - Capturing gamepad events
// DEPENDS ON: None
// EXPOSES TO: Input object
// LAST MODIFIED: 2026-03-16
// ════════════════════════════════

const Input = (() => {
    // Action states — polled every frame
    const actions = {
        // Player 1 (WASD)
        thrust: false,
        rotateL: false,
        rotateR: false,
        fire: false,
        // Player 2 (IJKL)
        p2_thrust: false,
        p2_rotateL: false,
        p2_rotateR: false,
        p2_fire: false,
        // Shared
        confirm: false,
        back: false,
        menuUp: false,
        menuDown: false,
        menuLeft: false,
        menuRight: false,
        pause: false,
    };

    // Edge-triggered
    const pressed = {};
    const _keysDown = {};
    let lastChar = null;

    // P1 key map
    const KEY_MAP = {
        'w': 'thrust',
        'a': 'rotateL',
        'd': 'rotateR',
        ' ': 'fire',
    };

    // P2 key map
    const P2_KEY_MAP = {
        'arrowup': 'p2_thrust',
        'arrowleft': 'p2_rotateL',
        'arrowright': 'p2_rotateR',
        'enter': 'p2_fire',
    };

    // Shared keys (edge-triggered)
    const SHARED_KEY_MAP = {
        'enter': 'confirm',
        'p': 'pause',
        'escape': 'pause',
        'control': 'debug',
    };

    // Menu-specific keys (edge only)
    const MENU_KEY_MAP = {
        'arrowup': 'menuUp',
        'w': 'menuUp',
        'arrowdown': 'menuDown',
        's': 'menuDown',
        'arrowleft': 'menuLeft',
        'a': 'menuLeft',
        'arrowright': 'menuRight',
        'd': 'menuRight',
        'escape': 'back',
        'backspace': 'back',
        '1': 'num1',
        '2': 'num2',
        '3': 'num3',
        '0': 'num0',
    };

    window.addEventListener('keydown', (e) => {
        if (!e.key) return; // Safety check
        const key = e.key.toLowerCase();
        _keysDown[key] = true;

        const menuAction = MENU_KEY_MAP[key];
        if (menuAction) pressed[menuAction] = true;

        const sharedAction = SHARED_KEY_MAP[key];
        if (sharedAction) pressed[sharedAction] = true;

        // Capture A-Z for nicknames
        if (e.key.length === 1 && /[a-zA-Z]/.test(e.key)) {
            lastChar = e.key.toUpperCase();
        }
    });

    window.addEventListener('keyup', (e) => {
        if (!e.key) return; // Safety check
        const key = e.key.toLowerCase();
        _keysDown[key] = false;
    });

    // Gamepad
    let gamepads = [];
    let prevGamepadButtons = [[], []];

    // Poll any connected gamepads and update the internal list
    function pollGamepad() {
        const gps = navigator.getGamepads ? navigator.getGamepads() : [];
        gamepads = [];
        for (let i = 0; i < gps.length; i++) {
            if (gps[i] && gps[i].connected) {
                gamepads.push(gps[i]);
            }
        }
    }

    // Send vibration feedback to a gamepad if supported
    function vibrate(strongMag, weakMag, duration, playerIdx = 0) {
        const gp = gamepads[playerIdx];
        if (gp && gp.vibrationActuator) {
            gp.vibrationActuator.playEffect("dual-rumble", {
                startDelay: 0,
                duration: duration * 1000,
                weakMagnitude: weakMag,
                strongMagnitude: strongMag,
            }).catch(() => { });
        }
    }

    // Update the state of all input actions for the current frame
    function update() {
        // Reset continuous actions
        for (const key in actions) actions[key] = false;

        // Keyboard
        for (const key in _keysDown) {
            if (_keysDown[key]) {
                if (KEY_MAP[key]) actions[KEY_MAP[key]] = true;
                if (P2_KEY_MAP[key]) actions[P2_KEY_MAP[key]] = true;
            }
        }

        // Gamepads
        pollGamepad();
        const processGamepad = (gp, pIdx) => {
            if (!gp) return;
            const axes = gp.axes;
            const buttons = gp.buttons;
            const DEADZONE = 0.3;

            const isP1 = (pIdx === 0);
            const thrustAct = isP1 ? 'thrust' : 'p2_thrust';
            const rotLAct = isP1 ? 'rotateL' : 'p2_rotateL';
            const rotRAct = isP1 ? 'rotateR' : 'p2_rotateR';

            if (axes[0] < -DEADZONE) actions[rotLAct] = true;
            if (axes[0] > DEADZONE) actions[rotRAct] = true;
            if (axes[1] < -DEADZONE) { actions[thrustAct] = true; if (isP1) actions.menuUp = true; }
            if (axes[1] > DEADZONE) { if (isP1) actions.menuDown = true; }

            if (buttons[7] && buttons[7].pressed) actions[thrustAct] = true;
            if (buttons[4] && buttons[4].pressed) actions[rotLAct] = true;
            if (buttons[5] && buttons[5].pressed) actions[rotRAct] = true;

            const isPressed = (idx) => buttons[idx] && buttons[idx].pressed;
            const wasPressed = (idx) => prevGamepadButtons[pIdx] && prevGamepadButtons[pIdx][idx];

            // Shared Controls (Both Players)
            if (isPressed(0) && !wasPressed(0)) pressed.confirm = true;
            if (isPressed(1) && !wasPressed(1)) pressed.back = true;
            if (isPressed(12) && !wasPressed(12)) pressed.menuUp = true;
            if (isPressed(13) && !wasPressed(13)) pressed.menuDown = true;
            if (isPressed(14) && !wasPressed(14)) pressed.menuLeft = true;
            if (isPressed(15) && !wasPressed(15)) pressed.menuRight = true;
            if (isPressed(9) && !wasPressed(9)) pressed.pause = true;

            if (!prevGamepadButtons[pIdx]) prevGamepadButtons[pIdx] = [];
            for (let i = 0; i < buttons.length; i++) {
                prevGamepadButtons[pIdx][i] = buttons[i] ? buttons[i].pressed : false;
            }
        };

        processGamepad(gamepads[0], 0);
        processGamepad(gamepads[1], 1);
    }

    // Clear edge-triggered states after they are processed
    function consumePressed() {
        for (const key in pressed) pressed[key] = false;
        lastChar = null;
    }

    return {
        actions,
        pressed,
        update,
        consumePressed,
        vibrate,
        get lastChar() { return lastChar; },
        // Check if gamepad is connected for player index
        isGamepadConnected(idx = 0) { return gamepads[idx] != null; },
    };
})();

console.log('[INPUT] Input module loaded (P1: WASD, P2: IJKL)');
