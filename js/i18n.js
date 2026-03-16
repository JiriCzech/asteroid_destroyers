// ════════════════════════════════
// SYSTEM: Localization System
// FILE: js/i18n.js
// RESPONSIBLE FOR:
//   - Loading translation JSON files
//   - providing the 't' function for string lookups
//   - Managing current language state
// DEPENDS ON: None
// EXPOSES TO: All systems (i18n, t)
// LAST MODIFIED: 2026-03-16
// ════════════════════════════════

const i18n = (() => {
    const fallbacks = {
        cs: {
            "menu": {
                "start": {
                    "title": "ASTEROID DESTROYERS",
                    "singleplayer": "SINGLEPLAYER",
                    "multiplayer": "MULTIPLAYER",
                    "leaderboard": "ŽEBŘÍČEK",
                    "feedback": "ZPĚTNÁ VAZBA",
                    "language": "FLAG_ICON",
                    "p1_color": "P1 barva:",
                    "p2_color": "P2 barva:",
                    "p1_short": "P1",
                    "p2_short": "P2",
                    "play": "[ HRÁT ]",
                    "play_button": "[ HRÁT ]",
                    "back": "[ ZPĚT ]",
                    "back_button": "[ ZPĚT ]",
                    "press_enter": "STISKNI ENTER PRO POKRAČOVÁNÍ"
                },
                "pause": {
                    "title": "PAUZA",
                    "resume": "POKRAČOVAT",
                    "back_to_menu": "ZPĚT DO MENU",
                    "abilities_label": "SCHOPNOSTI:",
                    "upgrades_label": "VYLEPŠENÍ:",
                    "player": "HRÁČ",
                    "destroyed": "ZNIČEN"
                },
                "upgrade": {
                    "title": "UPGRADE",
                    "player": "HRÁČ",
                    "player1": "HRÁČ 1",
                    "player2": "HRÁČ 2",
                    "evolution": "★ EVOLUCE",
                    "selected": "✓ VYBRÁNO",
                    "reroll": "REROLL (TAB/Y)",
                    "confirm": "POTVRDIT"
                },
                "game_over": {
                    "title": "GAME OVER",
                    "time": "Čas:",
                    "level": "Level:",
                    "score": "Skóre:",
                    "enter_nick": "Zadej nick (3 písmena):",
                    "save": "[ ULOŽIT ]",
                    "saved_as": "✓ Uloženo jako",
                    "continue": "[ POKRAČOVAT ]"
                }
            },
            "ui": {
                "hud": {
                    "last_life": "POSLEDNÍ ŽIVOT!",
                    "level_short": "Lv.",
                    "reviving": "OŽIVOVÁNÍ",
                    "give_life": "Darovat život",
                    "coop_2p": "2P CO-OP"
                },
                "feedback": {
                    "title": "Zpětná vazba",
                    "desc": "Děkuji za hraní! Budu moc rád za každou zprávu, nápad na vylepšení nebo nahlášení chyby.",
                "name_label": "Jméno:",
                "name_placeholder": "",
                "email_label": "E-mail:",
                "email_placeholder": "",
                    "msg_label": "Zpráva:",
                    "msg_placeholder": "Co máte na srdci?",
                    "cancel": "Zrušit",
                    "submit": "Odeslat",
                    "sending": "Odesílám...",
                    "success": "Děkujeme za vaši zprávu!",
                    "error": "Chyba při odesílání: ",
                    "error_generic": "Chyba při odesílání. Zkuste to prosím později.",
                    "error_conn": "Chyba připojení. Zkuste to prosím později."
                },
                "leaderboard": {
                    "singleplayer": "◀  SINGLEPLAYER  ▶",
                    "multiplayer": "◀  MULTIPLAYER  ▶",
                    "no_records": "Zatím žádné záznamy",
                    "back": "[ ZPĚT ]"
                },
                "controls": {
                    "root": "{move} menu | {confirm} potvrdit",
                    "selection": "{move} menu | {lr} barva | {confirm} potvrdit",
                    "upgrade": "{lr} výběr | {confirm} potvrdit",
                    "gameover_nick": "{move} písmeno | {confirm} další/uložit",
                    "gameover_done": "{confirm} pokračovat",
                    "leaderboard": "{confirm} pokračovat"
                }
            },
            "phases": {
                "warmup": "Rozcvička",
                "early": "Začátek",
                "mid": "Střed",
                "hard": "Těžké",
                "intense": "Intenzivní",
                "chaos": "Chaos"
            },
            "messages": {
                "intro": "Brainstorm Games presents",
                "all_ships_lost": "VŠECHNY LODĚ ZTRACENY",
                "everyone_destroyed": "VŠICHNI ZNIČENI",
                "destroyed": "ZNIČEN",
                "victory": "VÍTĚZSTVÍ!"
            },
            "upgrades": {
                "damage": { "name": "Poškození", "bonus": "Průrazné náboje" },
                "fire_rate": { "name": "Kadence", "bonus": "Overcharge — každá 5. střela 3× dmg" },
                "cooldown": { "name": "Cooldown", "bonus": "Ozvěna — 20% šance na 2× aktivaci" },
                "speed": { "name": "Rychlost", "bonus": "Ohnivá stopa za lodí" },
                "luck": { "name": "Štěstí", "bonus": "Magnetický výbuch při sběru rare krystalů" },
                "heal": { "name": "Doplnění života" }
            },
            "abilities": {
                "A3": {
                    "name": "Energy Shield",
                    "r1": "Odrazí 1 ránu, malý dmg při nárazu",
                    "r2": "4s + odráží dmg",
                    "r3": "5s + shockwave při zničení",
                    "evo_name": "Kinetic Shield",
                    "evo_desc": "Kinetický štít — náraz ničí asteroidy"
                },
                "A6": {
                    "name": "Magnet Ring",
                    "r1": "Přitahuje krystaly",
                    "r2": "Větší dosah, rychlejší",
                    "r3": "Crystal Surge — sběr krystalu = +fire rate",
                    "evo_name": "Gravity Well",
                    "evo_desc": "Gravity Well — zpomaluje asteroidy"
                },
                "A5": {
                    "name": "Drones",
                    "r1": "+1 dron",
                    "r2": "+2 droni",
                    "r3": "+3 droni, rychlejší střelba",
                    "evo_name": "Drone Swarm",
                    "evo_desc": "Drone Swarm — droni střílí lasery"
                },
                "A2": {
                    "name": "Laser Beam",
                    "r1": "Burst paprsek (dmg 5)",
                    "r2": "Silnější burst (dmg 10)",
                    "r3": "Ultimátní burst (dmg 20)",
                    "evo_name": "Rapid Beam",
                    "evo_desc": "Rapid Beam — CD snížen na 3s"
                },
                "A7": {
                    "name": "Rocket Swarm",
                    "r1": "2 naváděné rakety",
                    "r2": "4 naváděné rakety",
                    "r3": "6 naváděných raket",
                    "evo_name": "Cluster Demolition",
                    "evo_desc": "Cluster Demolition — rakety se rozprsknou"
                },
                "A1": {
                    "name": "Nova Burst",
                    "r1": "12 proj. spirála, pushback",
                    "r2": "14 proj. +dmg",
                    "r3": "16 proj. průchozí, ničí střední",
                    "evo_name": "Chain Reaction",
                    "evo_desc": "Chain Reaction — zničené asteroidy explodují"
                },
                "A8": {
                    "name": "Black Hole",
                    "r1": "Singularita 4s (1 díra)",
                    "r2": "Větší pull, 5s (2 díry)",
                    "r3": "Event Horizon — ničí malé (3 díry)",
                    "evo_name": "Void Collapse",
                    "evo_desc": "Void Collapse — exploze při zániku"
                },
                "A9": {
                    "name": "Twin Blaster",
                    "r1": "Double shot",
                    "r2": "Double shot + piercing",
                    "r3": "Trojitá střela + spread",
                    "evo_name": "Explosive Payload",
                    "evo_desc": "Explosive Payload — náboje vybuchují"
                }
            }
        },
        en: {
            "menu": {
                "start": {
                    "title": "ASTEROID DESTROYERS",
                    "singleplayer": "SINGLEPLAYER",
                    "multiplayer": "MULTIPLAYER",
                    "leaderboard": "LEADERBOARD",
                    "feedback": "FEEDBACK",
                    "language": "FLAG_ICON",
                    "p1_color": "P1 color:",
                    "p2_color": "P2 color:",
                    "p1_short": "P1",
                    "p2_short": "P2",
                    "play": "[ PLAY ]",
                    "play_button": "[ PLAY ]",
                    "back": "[ BACK ]",
                    "back_button": "[ BACK ]",
                    "press_enter": "PRESS ENTER TO CONTINUE"
                },
                "pause": {
                    "title": "PAUSE",
                    "resume": "RESUME",
                    "back_to_menu": "BACK TO MENU",
                    "abilities_label": "ABILITIES:",
                    "upgrades_label": "UPGRADES:",
                    "player": "PLAYER",
                    "destroyed": "DESTROYED"
                },
                "upgrade": {
                    "title": "UPGRADE",
                    "player": "PLAYER",
                    "player1": "PLAYER 1",
                    "player2": "PLAYER 2",
                    "evolution": "★ EVOLUTION",
                    "selected": "✓ SELECTED",
                    "reroll": "REROLL (TAB/Y)",
                    "confirm": "CONFIRM"
                },
                "game_over": {
                    "title": "GAME OVER",
                    "time": "Time:",
                    "level": "Level:",
                    "score": "Score:",
                    "enter_nick": "Enter nick (3 letters):",
                    "save": "[ SAVE ]",
                    "saved_as": "✓ Saved as",
                    "continue": "[ CONTINUE ]"
                }
            },
            "ui": {
                "hud": {
                    "last_life": "LAST LIFE!",
                    "level_short": "Lv.",
                    "reviving": "REVIVING",
                    "give_life": "Give life",
                    "coop_2p": "2P CO-OP"
                },
                "feedback": {
                    "title": "Feedback",
                    "desc": "Thank you for playing! I'd love to hear your thoughts, improvement ideas, or bug reports.",
                "name_label": "Name:",
                "name_placeholder": "",
                "email_label": "E-mail:",
                "email_placeholder": "",
                    "msg_label": "Message:",
                    "msg_placeholder": "What's on your mind?",
                    "cancel": "Cancel",
                    "submit": "Send",
                    "sending": "Sending...",
                    "success": "Thank you for your message!",
                    "error": "Error sending: ",
                    "error_generic": "Error sending. Please try again later.",
                    "error_conn": "Connection error. Please try again later."
                },
                "leaderboard": {
                    "singleplayer": "◀  SINGLEPLAYER  ▶",
                    "multiplayer": "◀  MULTIPLAYER  ▶",
                    "no_records": "No records yet",
                    "back": "[ BACK ]"
                },
                "controls": {
                    "root": "{move} menu | {confirm} confirm",
                    "selection": "{move} menu | {lr} color | {confirm} confirm",
                    "upgrade": "{lr} select | {confirm} confirm",
                    "gameover_nick": "{move} letter | {confirm} next/save",
                    "gameover_done": "{confirm} continue",
                    "leaderboard": "{confirm} continue"
                }
            },
            "phases": {
                "warmup": "Warm-up",
                "early": "Early",
                "mid": "Mid",
                "hard": "Hard",
                "intense": "Intense",
                "chaos": "Chaos"
            },
            "messages": {
                "intro": "Brainstorm Games presents",
                "all_ships_lost": "ALL SHIPS LOST",
                "everyone_destroyed": "EVERYONE DESTROYED",
                "destroyed": "DESTROYED",
                "victory": "VICTORY!"
            },
            "upgrades": {
                "damage": { "name": "Damage", "bonus": "Piercing Rounds" },
                "fire_rate": { "name": "Fire Rate", "bonus": "Overcharge — every 5th shot 3× dmg" },
                "cooldown": { "name": "Cooldown", "bonus": "Echo — 20% chance for 2× activation" },
                "speed": { "name": "Speed", "bonus": "Flame trail behind ship" },
                "luck": { "name": "Luck", "bonus": "Magnetic burst when collecting rare crystals" },
                "heal": { "name": "Extra Life" }
            },
            "abilities": {
                "A3": {
                    "name": "Energy Shield",
                    "r1": "Deflects 1 hit, small dmg on impact",
                    "r2": "4s + reflects dmg",
                    "r3": "5s + shockwave on break",
                    "evo_name": "Kinetic Shield",
                    "evo_desc": "Kinetic Shield — impact destroys asteroids"
                },
                "A6": {
                    "name": "Magnet Ring",
                    "r1": "Attracts crystals",
                    "r2": "Wider range, faster",
                    "r3": "Crystal Surge — collect = +fire rate",
                    "evo_name": "Gravity Well",
                    "evo_desc": "Gravity Well — slows down asteroids"
                },
                "A5": {
                    "name": "Drones",
                    "r1": "+1 drone",
                    "r2": "+2 drones",
                    "r3": "+3 drones, faster fire",
                    "evo_name": "Drone Swarm",
                    "evo_desc": "Drone Swarm — drones fire lasers"
                },
                "A2": {
                    "name": "Laser Beam",
                    "r1": "Burst beam (dmg 5)",
                    "r2": "Stronger burst (dmg 10)",
                    "r3": "Ultimate burst (dmg 20)",
                    "evo_name": "Rapid Beam",
                    "evo_desc": "Rapid Beam — CD reduced to 3s"
                },
                "A7": {
                    "name": "Rocket Swarm",
                    "r1": "2 homing rockets",
                    "r2": "4 homing rockets",
                    "r3": "6 homing rockets",
                    "evo_name": "Cluster Demolition",
                    "evo_desc": "Cluster Demolition — rockets split"
                },
                "A1": {
                    "name": "Nova Burst",
                    "r1": "12 proj. spiral, pushback",
                    "r2": "14 proj. +dmg",
                    "r3": "16 proj. piercing, destroys medium",
                    "evo_name": "Chain Reaction",
                    "evo_desc": "Chain Reaction — destroyed asteroids explode"
                },
                "A8": {
                    "name": "Black Hole",
                    "r1": "Singularity 4s (1 hole)",
                    "r2": "Wider pull, 5s (2 holes)",
                    "r3": "Event Horizon — eats small (3 holes)",
                    "evo_name": "Void Collapse",
                    "evo_desc": "Void Collapse — explosion on end"
                },
                "A9": {
                    "name": "Twin Blaster",
                    "r1": "Double shot",
                    "r2": "Double shot + piercing",
                    "r3": "Triple shot + spread",
                    "evo_name": "Explosive Payload",
                    "evo_desc": "Explosive Payload — bullets explode"
                }
            }
        }
    };
    let currentLang = 'cs';
    let translations = fallbacks.cs;
    let isLoaded = false;

    let initPromise = null;

    // Load translations from JSON
    function init() {
        if (initPromise) return initPromise;

        initPromise = (async () => {
            try {
                // Priority: stored language > browser language > default
                const savedLang = localStorage.getItem('raketka_lang');
                if (savedLang) {
                    currentLang = savedLang;
                } else {
                    const browserLang = navigator.language.split('-')[0];
                    if (browserLang === 'cs' || browserLang === 'en') {
                        currentLang = browserLang;
                    }
                }

                await loadLanguage(currentLang);
                console.log(`[i18n] System initialized with language: ${currentLang}`);
                isLoaded = true;
                return true;
            } catch (error) {
                console.error('[i18n] Initialization failed:', error);
                isLoaded = true; // Still mark as loaded to prevent key flickering if possible
                return false;
            }
        })();

        return initPromise;
    }

    async function loadLanguage(lang) {
        try {
            const response = await fetch(`./locales/${lang}.json`);
            if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
            translations = await response.json();
            currentLang = lang;
            localStorage.setItem('raketka_lang', lang);
            console.log(`[i18n] Loaded language: ${lang}`);
        } catch (error) {
            console.warn(`[i18n] Failed to load language ${lang}, using fallback:`, error);
            translations = fallbacks[lang] || fallbacks.cs;
            currentLang = lang;
            localStorage.setItem('raketka_lang', lang);
        }
    }

    // Helper to get nested properties from object using dot notation (e.g., "menu.main.play")
    function t(key, placeholders = {}) {
        if (!isLoaded) return key;

        let value = key.split('.').reduce((obj, k) => (obj && obj[k] !== undefined) ? obj[k] : null, translations);
        
        if (value === null) {
            console.warn(`[i18n] Missing translation key: ${key}`);
            return key;
        }

        // Replace placeholders if any (e.g., {move})
        Object.keys(placeholders).forEach(p => {
            value = value.replace(`{${p}}`, placeholders[p]);
        });

        return value;
    }

    function toggleLanguage() {
        const nextLang = currentLang === 'cs' ? 'en' : 'cs';
        loadLanguage(nextLang).then(() => {
            // Dispatch event to notify UI layers
            window.dispatchEvent(new CustomEvent('languageChanged', { detail: nextLang }));
        });
    }

    function getLang() {
        return currentLang;
    }

    return {
        init,
        t,
        loadLanguage,
        toggleLanguage,
        getLang,
        get isLoaded() { return isLoaded; }
    };
})();

// Shortcut for easier usage
const t = i18n.t;

// Auto-init
i18n.init();

console.log('[i18n] i18n module loaded');
