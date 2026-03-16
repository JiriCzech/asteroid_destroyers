# 🚀 Asterois Destroyers — Herní Manuál

Vítejte v oficiálním manuálu ke hře **Asteroid Destroyers**. Tento dokument slouží jako kompletní přehled herních mechanik, schopností a systémů pro hráče i vývojáře (včetně AI agentů).

---

## 🎮 Základní Přehled
**Asteroid Destroyers** je arkádová vesmírná střílečka zaměřená na přežití, sbírání krystalů a vylepšování lodi proti nekonečným vlnám asteroidů.

- **Cíl:** Přežít co nejdéle, sbírat krystaly pro upgrade a dosáhnout nejvyššího skóre.
- **Ovládání:** 
  - **Pohyb:** Šipky / WASD (nebo D-Pad na gamepadu)
  - **Střelba:** Automatická (hlavní zbraň) + automatické aktivní schopnosti.
  - **Menu:** Enter (Potvrdit), Esc (Zpět/Pauza), Tab/Y (Reroll v obchodě).

---

## 💎 Systém Krystalů a XP
Krystaly vypadávají ze zničených asteroidů a slouží k vylepšování lodi v obchodě (Upgrade Menu).

| Typ krystalu | Barva | Význam | Hodnota |
| :--- | :--- | :--- | :--- |
| **Základní** | Azurová | Běžná měna pro základní upgrady | 1 XP |
| **Vzácný** | Fialová | Pro pokročilé upgrady (Lvl 3+) | 5 XP |
| **Speciální** | Oranžová | Velký XP boost | 20 XP |
| **Team/Level** | Žlutá | Okamžitý Level-Up (výběr karty) | Max XP |

- **Level-Up:** Po naplnění XP baru (nebo sebrání žlutého krystalu) se hra pozastaví a otevře se **Upgrade Menu**.

---

## 🛠️ Trvalé Vylepšení (Pasivní)
Každé pasivní vylepšení má **5 úrovní**. Dosažení 5. úrovně odemkne speciální **Milestone Efekt**.

1. **DAMAGE (Poškození):** Zvyšuje sílu střel o 15% za úroveň.
   - 🌟 *Lvl 5 Milestone:* **Průrazné střely** (střela proletí prvním zasaženým cílem).
2. **FIRE RATE (Rychlost střelby):** Zrychluje střelbu o 10% za úroveň.
   - 🌟 *Lvl 5 Milestone:* **Overcharge** (každá 5. střela je 3x silnější a vybuchuje).
3. **COOLDOWN (Dobíjení):** Zrychluje dobíjení schopností o 10% za úroveň.
   - 🌟 *Lvl 5 Milestone:* **Ability Echo** (20% šance na dvojí aktivaci schopnosti, u trvajících schopností zdvojnásobuje trvání).
4. **SPEED (Rychlost):** Zvyšuje rychlost lodi o 10% za úroveň.
   - 🌟 *Lvl 5 Milestone:* **Flame Trail** (loď za sebou zanechává ohnivou stopu, která poškozuje asteroidy).
5. **LUCK (Štěstí):** Zvyšuje šanci na vzácné krystaly o 10% za úroveň.
   - 🌟 *Lvl 5 Milestone:* **Magnetic Burst** (při sebrání vzácného krystalu vyvolá magnetický puls přitahující vše v okolí).

---

## ✨ Aktivní Schopnosti a Evoluce
Hráč může mít více aktivních schopností najednou. Každá má **3 ranky (I, II, III)**. Po dosažení III. ranku a splnění podmínky pasivního vylepšení se může objevit **Evoluce (★)**.

| Schopnost | Ikona | Podmínka Evoluce | Efekt Evoluce |
| :--- | :---: | :--- | :--- |
| **Energy Shield** | 🛡️ | SPEED Lvl 5 | **Kinetic Shield** — odráží damage a náraz ničí asteroidy. |
| **Magnet Ring** | 🧲 | LUCK Lvl 5 | **Gravity Well** — silně zpomaluje a drtí asteroidy v okolí. |
| **Drones** | 🛸 | FIRE RATE Lvl 5 | **Drone Swarm** — droni střílí silné lasery místo projektilů. |
| **Laser Beam** | ⚡ | COOLDOWN Lvl 5 | **Rapid Beam** — Extrémně snížený cooldown (3s). |
| **Rocket Swarm** | ☄️ | DAMAGE Lvl 5 | **Cluster Demolition** — rakety se při zásahu rozpadnou na další miny. |
| **Nova Burst** | 🌟 | COOLDOWN Lvl 5 | **Chain Reaction** — zničené asteroidy vlnou vybuchují. |
| **Black Hole** | 🌀 | LUCK Lvl 5 | **Void Collapse** — horizont událostí při zániku vyvolá obří explozi. |
| **Twin Blaster** | 🔫 | DAMAGE Lvl 5 | **Explosive Payload** — všechny střely vybuchují při zásahu. |

---

## ⚡ Herní Eventy
Během hraní mohou nastat náhodné nebezpečné události:
- **Asteroid Swarm:** Roj mnoha malých, rychlých asteroidů.
- **Mega Asteroid:** Obří asteroid s obrovským množstvím HP.
- **Comet Storm:** Vlna velmi rychlých komet letících diagonálně.
- **Asteroid Run:** Úzký koridor asteroidů letících přímo na loď.

---

## 🤖 Pokyny pro AI Agenty (Údržba)
Při úpravách herního kódu je **povinné** aktualizovat tento manuál:

1. **Nová schopnost:** Přidejte ji do tabulky "Aktivní Schopnosti" včetně ikonky a evoluce.
2. **Změna balancu:** Pokud se mění scaling pasivů (např. z 15% na 20%), upravte popis v sekci "Trvalé Vylepšení".
3. **Nové krystaly:** Aktualizujte tabulku v "Systém Krystalů".
4. **Vizuální změny:** Pokud zásadně měníte vizuál (např. scaling pro FullHD), doplňte informaci do manuálu, pokud ovlivňuje čitelnost UI.

*Poslední aktualizace: 2026-03-16 (Implementace FullHD Scaling & Twin Blaster)*
