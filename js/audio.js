// ════════════════════════════════
// SYSTEM: Audio System
// FILE: js/audio.js
// RESPONSIBLE FOR:
//   - Synthesizes or plays sound effects
//   - Web Audio API abstraction
// DEPENDS ON: None
// EXPOSES TO: All systems (Audio object)
// LAST MODIFIED: 2026-03-16
// ════════════════════════════════

const Audio = (() => {
    let ctx = null;
    let masterGain = null;
    let initialized = false;

    // Initialize the Web Audio Context
    function init() {
        if (initialized) return;
        try {
            ctx = new (window.AudioContext || window.webkitAudioContext)();
            masterGain = ctx.createGain();
            masterGain.gain.value = 0.3;
            masterGain.connect(ctx.destination);
            initialized = true;
            console.log('[AUDIO] AudioContext initialized, sampleRate:', ctx.sampleRate);
        } catch (e) {
            console.warn('[AUDIO] Web Audio API not available:', e.message);
        }
    }

    // Ensure AudioContext is running before scheduling audio operations
    function ensureContext() {
        if (!initialized) init();
        if (ctx && ctx.state === 'suspended') {
            ctx.resume();
        }
        return initialized;
    }

    // Play a simple tone
    function playTone(freq, duration, type, volume) {
        if (!ensureContext()) return;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type || 'square';
        osc.frequency.value = freq;
        gain.gain.value = (volume || 0.2) * masterGain.gain.value;
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime);
        osc.stop(ctx.currentTime + duration);
    }

    // Noise burst for explosions
    function playNoise(duration, volume) {
        if (!ensureContext()) return;
        const bufferSize = ctx.sampleRate * duration;
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
        }
        const source = ctx.createBufferSource();
        source.buffer = buffer;
        const gain = ctx.createGain();
        gain.gain.value = (volume || 0.3) * masterGain.gain.value;
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
        source.connect(gain);
        gain.connect(ctx.destination);
        source.start();
    }

    return {
        init,

        // Play shooting sound
        shoot() {
            playTone(800, 0.08, 'square', 0.15);
            console.log('[AUDIO] shoot');
        },

        // Play explosion sound effect
        explosion() {
            playNoise(0.4, 0.4);
            playTone(80, 0.3, 'sawtooth', 0.2);
            console.log('[AUDIO] explosion');
        },

        // Play crystal collection chime
        crystalCollect() {
            playTone(1200, 0.1, 'sine', 0.15);
            setTimeout(() => playTone(1600, 0.1, 'sine', 0.12), 50);
            console.log('[AUDIO] crystal collect');
        },

        // Play level up sequence tone
        levelUp() {
            const notes = [523, 659, 784, 1047];
            notes.forEach((f, i) => {
                setTimeout(() => playTone(f, 0.15, 'sine', 0.2), i * 100);
            });
            console.log('[AUDIO] level up');
        },

        // Play damage taken sound
        hit() {
            playNoise(0.2, 0.5);
            playTone(150, 0.2, 'sawtooth', 0.3);
            console.log('[AUDIO] hit');
        },

        // Play ability activation sound
        abilityActivate() {
            playTone(400, 0.05, 'square', 0.2);
            setTimeout(() => playTone(600, 0.1, 'sine', 0.25), 50);
            console.log('[AUDIO] ability activate');
        },

        // Play countdown beep
        countdown() {
            playTone(440, 0.15, 'square', 0.2);
            console.log('[AUDIO] countdown beep');
        },

        // Play countdown GO sound
        countdownGo() {
            playTone(880, 0.3, 'square', 0.25);
            console.log('[AUDIO] countdown GO');
        },

        // Play engine roar ambient sound
        engineRoar() {
            // Low-pitched noise + smooth sine for engine sound
            playNoise(3.0, 0.15);
            playTone(45, 3.0, 'sine', 0.1);
            console.log('[AUDIO] engine roar');
        },

        // Play menu selection blip
        menuSelect() {
            playTone(600, 0.05, 'square', 0.1);
        },

        // Play menu confirm sound
        menuConfirm() {
            playTone(800, 0.1, 'sine', 0.2);
        },

        // Play game over sequence tone
        gameOver() {
            const notes = [400, 350, 300, 200];
            notes.forEach((f, i) => {
                setTimeout(() => playTone(f, 0.25, 'sawtooth', 0.2), i * 200);
            });
            console.log('[AUDIO] game over');
        },

        // Set master volume
        setVolume(v) {
            if (masterGain) masterGain.gain.value = Math.max(0, Math.min(1, v));
        }
    };
})();

console.log('[AUDIO] Audio module loaded');
