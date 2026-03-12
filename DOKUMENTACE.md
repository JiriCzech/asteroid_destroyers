# 🚀 RAKETKA (raketka 8) - Oficiální Dokumentace

Vítejte v oficiální herní dokumentaci pro projekt **Raketka**. Tato příručka slouží k pochopení herních mechanik, systému vylepšování a celkové struktury hry.

---

## 🌌 1. O čem je hra?
**Raketka** je intenzivní akční arkáda (bullet-heaven), kde je vaším cílem přežít ve vesmíru zaplaveném asteroidy. Hra klade důraz na rychlé reflexy, strategický výběr vylepšení a postupné zvyšování obtížnosti. Bere si inpiraci z her jako Vampire surivors a jiné hry tohoto žánru

*   **Délka hry:** 180 sekund (3 minuty) čistého chaosu.
*   **Cíl:** Dosáhnout co nejvyššího skóre a přežít až do vítězného odletu.

---

## 🔄 2. Herní Smyčka (Game Loop)
Hra probíhá v několika fázích spravovaných stavovým strojem:

1.  **Úvodní sekvence:** Filmový přílet lodí zespodu obrazovky doprovázený startovní animací.
2.  **Akční fáze (PLAYING):** 
    - Létáte ve vesmíru s nekonečným posunem.
    - Ničíte asteroidy, které se na vás hrnou ze všech stran.
    - Sbíráte krystaly (XP), které z nich vypadnou.
3.  **Level-up:** Jakmile naplníte XP lištu, hra se pozastaví a nabídne vám výběr ze 3 náhodných vylepšení.
4.  **Gradace:** S postupujícím časem se hra automaticky přepíná do těžších fází (Warm-up -> Chaos).
5.  **Konec:** Vítězství při přežití 3 minut, nebo porážka po ztrátě všech životů.

---

## 🎮 3. Ovládání a Mechaniky
Hra podporuje klávesnici i Gamepad (pro oba hráče).

### Pohyb a Střelba
- **Fyzika:** Loď má setrvačnost. Používáním motorů (Thrust) zrychlujete, bez nich pomalu zpomalujete třením vesmírného prachu.
- **Auto-fire:** Loď střílí automaticky v nastaveném intervalu.

### Krystaly a Magnet (Peníze)
- **Shared Wallet:** Hráči mají **společnou peněženku**. Krystaly fungují jako XP i jako měna.
- **Modré krystaly:** 1 XP + 1 do peněženky.
- **Fialové krystaly:** 5 XP + 5 do peněženky.
- **Žluté krystaly:** Level Up pro oba + 50 bonusových krystalů.
- **Magnet:** Krystaly k vám samy přiletí. Vylepšováním v obchodě zvětšíte jeho dosah (až na celou obrazovku).

---

## ✨ 4. Vylepšení a Schopnosti
Systém je rozdělen na dvě cesty: **Aktivní schopnosti** (získané za Level Up) a **Pasivní obchod** (vylepšení za krystaly).

### 🛠️ Pasivní obchod (10 úrovní každé)
Vylepšujete svoji loď individuálně ze společných peněz:
1.  **Rychlost lodi (🚀):** Zvyšuje rychlost a zrychlení. **Milník 10:** Světelná stopa.
2.  **Kadence střelby (🔫):** Zkracuje interval střelby. **Milník 5:** Záře lodi.
3.  **Poškození střel (💥):** Projektily jsou silnější. **Milník 5:** Větší projektily. **Milník 10:** Průstřelnost (Piercing).
4.  **Síla magnetu (🧲):** Zvyšuje dosah a rychlost přitahování krystalů.
5.  **Doplnění života (❤️):** Okamžitý nákup extra životů (cena se s každým nákupem zvyšuje).

### 🌟 Aktivní schopnosti (Level Up)
Při každém naplnění XP lišty si vyberete jednu ze tří náhodných schopností:
- **Nova Burst:** Prstenec projektilů do všech stran.
- **Laser Beam:** Smaže vše před vámi.
- **Energy Shield:** Odrážecí energetické pole.
- **Time Warp:** Zpomalení času.
- **Rocket Swarm:** Naváděné rakety.

---

## ☄️ 5. Nepřátelé a Fáze
Asteroidy mají různé velikosti (Small -> Giant).

### Speciální nepřítel: Kometa (Comet)
- Je velmi rychlá a nebezpečná, zaměřuje se přímo na loď.
- Má vysoký počet životů, ale po zničení zanechává **Týmový krystal (žlutý)**, který okamžitě spustí Level Up pro všechny hráče.

### Fáze obtížnosti:
- **00:00 - Warm-up:** Seznamování s ovládáním.
- **00:20 - Early:** První vlny.
- **00:50 - Mid:** Asteroidů přibývá.
- **01:30 - Hard:** Rychlost a počet se zvyšují.
- **02:10 - Intense:** Opravdová výzva.
- **02:40 - Chaos:** Maximální intenzita, test vašich vylepšení.

---

## 👥 6. Multiplayer (2P CO-OP)
Hra je navržena pro lokální kooperaci dvou hráčů.

- **Sdílená obrazovka:** Kamera se dynamicky zaměřuje na oba hráče.
- **Oživování (Revive):** Pokud jeden hráč padne, stane se z něj maják. Druhý hráč k němu může přiletět a "darovat" mu jeden ze svých životů k oživení.
- **Společný postup:** Level-up probíhá postupně (nejdřív vybere jeden, pak druhý), aby se oba hráči mohli rovnoměrně vylepšovat.

---

## 🛠️ 7. Ostatní funkce
- **Pauza:** Umožňuje zastavit hru a vrátit se do menu.
- **Cinematic Intro:** Čistý vizuální start bez textů, lodě vletí do záběru až ve chvíli, kdy se rozběhne herní čas.
- **Debug Mode (Ctrl):** Nástroj pro vývojáře a testování (umožňuje měnit ranky, spawnout entity atd.).

---
*Dokumentace vygenerována systémem Antigravity pro verzi hry 8.*
