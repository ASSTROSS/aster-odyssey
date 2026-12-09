<div align="center">
  <img src="./docs/hero-banner.svg" alt="Aster Odyssey — 3D Mars and Deep-Space Simulation" width="100%" />

  <br />
  <br />

  <p>
    <a href="https://aster-odyssey.vercel.app"><img src="https://img.shields.io/badge/▶_PLAY_LIVE_NOW-aster--odyssey.vercel.app-EA580C?style=for-the-badge&logo=vercel&logoColor=white" alt="Play Live on Vercel" /></a>
  </p>

  <!-- Tech & Mission Badges -->
  <p>
    <img src="https://img.shields.io/badge/React-19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" alt="React 19" />
    <img src="https://img.shields.io/badge/TypeScript-6-0F172A?style=for-the-badge&logo=typescript&logoColor=3178C6" alt="TypeScript" />
    <img src="https://img.shields.io/badge/Three.js-R3F-000000?style=for-the-badge&logo=threedotjs&logoColor=white" alt="Three.js & React Three Fiber" />
    <img src="https://img.shields.io/badge/Vite-8-1E1B4B?style=for-the-badge&logo=vite&logoColor=646CFF" alt="Vite 8" />
    <img src="https://img.shields.io/badge/Zustand-5-2B1C10?style=for-the-badge&logo=react&logoColor=F97316" alt="Zustand 5" />
    <img src="https://img.shields.io/badge/Vitest-5-1A2E05?style=for-the-badge&logo=vitest&logoColor=6E9F18" alt="Vitest 5" />
  </p>

  <p>
    <a href="https://github.com/ASSTROSS/aster-odyssey"><img src="https://img.shields.io/badge/Org-ASSTROSS-0B1F3A?style=flat-square&logo=github&logoColor=38BDF8" alt="ASSTROSS Organization" /></a>
    <img src="https://img.shields.io/badge/Missions-10%20Campaign%20%2B%201%20Solo-EA580C?style=flat-square" alt="11 Missions" />
    <img src="https://img.shields.io/badge/NASA%20Data-DONKI%20%7C%20OSDR%20%7C%20RadLab-0369A1?style=flat-square&logo=nasa&logoColor=white" alt="NASA Data Grounded" />
    <img src="https://img.shields.io/badge/Audio-Perseverance%20Mars%20Wind%20%2B%20WebAudio-7C3AED?style=flat-square" alt="NASA Mars Wind Audio" />
  </p>

  <!-- Quick Navigation -->
  <p>
    <a href="#-mission-overview"><strong>Overview</strong></a> &nbsp;·&nbsp;
    <a href="#-key-features"><strong>Features</strong></a> &nbsp;·&nbsp;
    <a href="#-life-support--resource-engine"><strong>6 Systems</strong></a> &nbsp;·&nbsp;
    <a href="#-11-mission-curriculum"><strong>11 Missions</strong></a> &nbsp;·&nbsp;
    <a href="#-nasa-data--mars-audio"><strong>NASA Data</strong></a> &nbsp;·&nbsp;
    <a href="#-architecture"><strong>Architecture</strong></a> &nbsp;·&nbsp;
    <a href="#-quick-start"><strong>Quick Start</strong></a>
  </p>
</div>

<img src="./docs/mission-divider.svg" alt="" width="100%" />

## 🚀 Mission Overview

**Aster Odyssey** (set at **Aster Base**) is an interactive **3D Mars & Deep-Space Mission Simulation** built by **ASSTROSS**. Step into the boots of a mission cadet operating out of **Aster Base** on Mars — walk through an interactive 3D Martian habitat, inspect glowing life-support modules, read real telemetry, and make high-stakes engineering decisions where every choice creates visible trade-offs.

Instead of treating a mistake as a dead end, every decision feeds into a complete **Mission Debrief** with resource trend charts, decision timelines, and real NASA science citations — turning complex systems engineering into hands-on discovery.

> **Simulation Notice:** Aster Base is an educational learning simulation grounded in NASA science references and curated historical datasets. In-game resource bars (`0–100`) are normalized indicators designed to illustrate cause, effect, and systems thinking — not live spacecraft telemetry.

<img src="./docs/mission-divider.svg" alt="" width="100%" />

## ✨ Key Features

<table>
  <tr>
    <td width="50%" valign="top">
      <h3>🪐 Interactive 3D Mars Base</h3>
      Explore Aster Base in real time with <strong>Three.js & React Three Fiber</strong>. Navigate Martian terrain, habitats, solar arrays, greenhouse domes, and comms dishes with dynamic weather states (calm, dust storm, oxygen alert, radiation alert, restored).
    </td>
    <td width="50%" valign="top">
      <h3>🤖 AstroBot AI Science Advisor</h3>
      Ask <strong>AstroBot</strong> about space science, habitat systems, or mission hints at any time. Connects to an optional backend service (<code>POST /api/v1/ask-astro-bot</code>) and seamlessly falls back to a bundled, source-linked space-science knowledge corpus.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>🧑‍🚀 Custom Astronaut & Face Extractor</h3>
      Pick your cadet avatar or customize your own astronaut identity with built-in face extraction and live preview before launching into the Mission Library.
    </td>
    <td width="50%" valign="top">
      <h3>🔊 Real NASA Mars Wind & Web Audio</h3>
      Hear actual Martian wind recorded by <strong>NASA's Perseverance Rover</strong> (Feb 20, 2021) seamlessly looped with procedural Web Audio API sound effects (proximity pings, dust gusts, scanner sweeps, and footsteps).
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>📊 Deep Mission Debrief & Analytics</h3>
      Review every decision in an interactive <strong>Mission Brief</strong> featuring resource trend charts, before/after deltas, curated NASA science facts, and actionable tips for your next run.
    </td>
    <td width="50%" valign="top">
      <h3>🛰️ 10-Mission Campaign + Solo Bonus</h3>
      Progress sequentially through 10 space-engineering scenarios spanning Mars, the Moon, asteroids, and orbital traffic — plus jump anytime into the standalone <strong>Xploration: Mars Relay Recovery</strong> mission.
    </td>
  </tr>
</table>

<img src="./docs/mission-divider.svg" alt="" width="100%" />

## ⚡ Life-Support & Resource Engine

<div align="center">
  <img src="./docs/telemetry-bar.svg" alt="Aster Base 6-System Resource Telemetry HUD" width="100%" />
</div>

Every decision in Aster Base ripples across **six interconnected survival systems** managed by `src/game/resourceEngine.ts`:

| System | Role in Aster Base | Key Engineering Trade-Off |
| :--- | :--- | :--- |
| 🫧 **Oxygen** | Closed-loop ECLSS breathable air generation | Active generators boost air quickly but draw **Energy** and **Water** |
| 💧 **Water** | Greywater & humidity distillation recycler | Supports crew hydration and greenhouse crops at an **Energy** cost |
| 🌱 **Food** | Bio-dome LED hydroponic crops & rations | High-yield farming builds reserves but demands **Water** and **Energy** |
| ⚡ **Energy** | Photovoltaic solar arrays & battery reserves | Mars dust storms cut generation; every subsystem competes for wattage |
| 🛡️ **Radiation Protection** | Regolith shelters & active solar-storm shielding | Essential during invisible solar particle surges (CMEs / flares) |
| 🌡️ **Temperature Control** | Habitat thermal insulation & active heaters | Balances interior survival against freezing Martian nights and grid load |

> If any resource drops below `30`, caution alerts trigger; reaching `0` activates a **Support-Team Stabilization** outcome so cadets can study what happened in the debrief and retry.

<img src="./docs/mission-divider.svg" alt="" width="100%" />

## 🗺️ 11-Mission Curriculum

Aster Base includes a **10-level progressive campaign** (unlocking in order with local progress persistence) plus an **always-unlocked solo exclusive mission**:

| # | Mission | Difficulty | Domain & Scenario | NASA Science Grounding |
| :-: | :--- | :---: | :--- | :--- |
| **01** | **First Day on Mars** | 🟢 Beginner | Calibrate Aster Base O₂, water recycler & greenhouse before Martian nightfall | Mars atmosphere, ECLSS, space crops |
| **02** | **Power Crisis** | 🟡 Intermediate | Survive a Martian dust storm cutting solar power & thermal regulation | Martian dust storms, thermal control |
| **03** | **Oxygen Emergency** | 🟠 Interm.–Adv. | Diagnose a slow airlock manifold leak, isolate bulkheads & seal permanently | Cabin pressure & ECLSS leak response |
| **04** | **Mars Survival Challenge** | 🔴 Capstone | Coordinate all 6 systems through simultaneous radiation, power & water alerts | Solar particle shielding & Earth comms |
| **05** | **The Silent Killer: Dust** | 🟡 Intermediate | Analyze rover telemetry & atmospheric dust opacity (τ) to save a scout rover | Opportunity & InSight solar dust studies |
| **06** | **The Invisible Storm** | 🟡 Intermediate | Cross-check conflicting space-weather sensors & time Safe Mode for a solar flare | NASA CCMC DONKI & energetic particles |
| **07** | **The Hidden Ice** | 🟡 Intermediate | Prospect for water ice in permanently shadowed Lunar South Pole craters | NASA LRO, LCROSS & SOFIA lunar ice |
| **08** | **The Unstable Visitor** | 🔵 Advanced | Build a 3D shape model of spinning asteroid *Kestrel-9* & pick a safe sample site | NASA OSIRIS-REx (Bennu) & Hayabusa2 |
| **09** | **Lost in Communication** | 🔵 Advanced | Diagnose deep-space blackout geometry & forecast the next relay window | NASA Deep Space Network, MRO & TDRS |
| **10** | **The Invisible Traffic** | 🔴 Capstone | Assess orbital debris conjunction odds & balance avoidance fuel vs. risk | NASA CARA & Orbital Debris Program |
| **★** | **Xploration: Mission Control** | 🟣 Exclusive Mode | Full 3D spacecraft builder, 4 flight roles, Go/No-Go poll, delayed radio ops & NASA fault diagnostics (6 missions) | Spacecraft systems, DSN & real fault postmortems |

<img src="./docs/mission-divider.svg" alt="" width="100%" />

## 🎮 Controls & Accessibility

| Action | Desktop Keyboard | Mouse / Touch / UI |
| :--- | :--- | :--- |
| **Move Astronaut** | `W` `A` `S` `D` or `↑` `↓` `←` `→` | On-screen directional pad (Touch) |
| **Inspect Highlighted System** | `E` (when near hotspot) | **Inspect System** button in Task Prompt |
| **Ask AstroBot** | Keyboard-focusable dialog | **AstroBot** button on Home & HUD |
| **Audio Controls** | Command bar audio panel | Independent Ambient & SFX volume sliders |

<img src="./docs/mission-divider.svg" alt="" width="100%" />

## 🛰️ NASA Data & Mars Audio

Aster Base integrates curated scientific snapshots, API clients, and real audio with transparent attribution:

- **Space Weather & Mars Radiation (`src/integrations/nasa/`):**
  - **NASA CCMC DONKI (v2.0)** — Solar flares, CMEs, and energetic particle event replay (including the May 20, 2024 solar storm).
  - **NASA OSDR RadLab** — Curiosity rover (`MSL-RAD`) Mars surface radiation dosimetry snapshots.
  - **NASA OSDR Environmental Data App (EDA) & BioData** — ISS cabin telemetry benchmarks and space-plant experiments (e.g., `OSD-655` VEG-04).
- **Authentic Mars Soundscape (`public/audio/ATTRIBUTION.md`):**
  - **Mars Wind Ambience:** Real filtered wind recorded on Mars by **NASA's Perseverance Rover** on February 20, 2021 (Credit: *NASA/JPL-Caltech*), seamlessly trimmed and looped.
  - **Procedural UI & Effects:** 100% original Web Audio API synthesis (`src/audio/synth.ts`) for scanner pings, dust gusts, resource alerts, footsteps, and debrief chimes.

<img src="./docs/mission-divider.svg" alt="" width="100%" />

## 🏗️ Architecture

```mermaid
flowchart LR
    UI["Pages & UI Components — Home, Library, Gameplay, Brief"]
    ADAPTER["UI Adapter — src/game/uiAdapter.ts"]
    STORE["Zustand Game Store — useGameStore + localStorage"]
    ENGINE["Resource & Progression Engine — resourceEngine, briefBuilder"]
    SCENE["3D Mars Scene — Three.js + React Three Fiber"]
    BOT["AstroBot Service — API + Local Knowledge Fallback"]
    NASA["NASA Data Layer — DONKI, RadLab, OSDR"]
    AUDIO["Audio Engine — Perseverance Loop + WebAudio"]

    UI <--> ADAPTER
    ADAPTER <--> STORE
    STORE <--> ENGINE
    UI <--> SCENE
    UI <--> BOT
    BOT <--> NASA
    ENGINE <--> NASA
    UI --> AUDIO
```

<img src="./docs/mission-divider.svg" alt="" width="100%" />

## 💻 Quick Start

### Prerequisites
- **Node.js** `>= 20` and **npm**
- Modern WebGL-capable browser (Chrome, Edge, Firefox, or Safari)

### 1. Clone & Install
```bash
git clone https://github.com/ASSTROSS/aster-odyssey.git
cd aster-odyssey
npm install
```

### 2. Launch Dev Server
```bash
npm run dev
```
Open the local URL printed by Vite in your browser to enter **Aster Base**.

### 3. Quality Checks & Production Build
```bash
npm test         # Run Vitest unit & engine test suite
npm run lint     # Run ESLint across the TypeScript codebase
npm run build    # Type-check with tsc -b and build dist/
npm run preview  # Preview the production build locally
```

### 4. Optional Automated Browser QA
```bash
npm run qa:browser
```
> Requires Chrome or Edge. Set `CHROME_PATH` if your browser executable is in a custom directory.

<img src="./docs/mission-divider.svg" alt="" width="100%" />

## 📂 Project Structure

<details>
<summary><strong>Click to expand repository layout</strong></summary>

```text
aster-odyssey/
├── docs/
│   ├── *.svg                   # Custom animated SVG banners & HUD visuals
│   ├── TECHNICAL_OVERVIEW.md   # Architecture, state flow & data contracts
│   └── USER_GUIDE.md           # Cadet gameplay manual & controls
├── public/
│   └── audio/                  # Perseverance Mars wind loop & attribution
├── scripts/
│   └── final-gameplay-browser-qa.mjs
├── src/
│   ├── audio/                  # AudioManager, Web Audio synth, footsteps & tests
│   ├── components/ui/          # HUD, DecisionPanel, AstroBot, Avatar & Face Extractor
│   ├── data/                   # 11 mission definitions, knowledge corpus & NASA snapshots
│   ├── game/                   # Zustand store, resourceEngine, progression & briefBuilder
│   ├── integrations/nasa/      # DONKI, OSDR EDA, OSDR BioData & RadLab clients
│   ├── pages/                  # HomePage, MissionLibraryPage, GameplayPage, MissionBriefPage
│   ├── scene/                  # Three.js MarsTerrain, MarsBase, Astronaut, Hotspots & Touch
│   ├── science/                # AstroBot routing & curated space-science facts
│   └── styles/                 # Theme, gameplay & audio stylesheets
├── index.html
├── package.json
├── vercel.json                 # Ready for instant Vercel deployment
└── vite.config.ts
```

</details>

## 📚 Guides & Documentation

| Document | Description |
| :--- | :--- |
| 📖 [Player User Guide](docs/USER_GUIDE.md) | Starting missions, 3D controls, decisions, AstroBot, and reading debriefs |
| 🛠️ [Technical Overview](docs/TECHNICAL_OVERVIEW.md) | Runtime flow, game-state model, persistence, AstroBot fallback, and dev workflow |
| 🎧 [Audio Attribution](public/audio/ATTRIBUTION.md) | Exact provenance for NASA's Perseverance Mars wind recording and procedural Web Audio SFX |
| 🛰️ [NASA Source Registry](src/integrations/nasa/sourceRegistry.ts) | Machine-readable provenance, disclaimers, and verification details for all NASA sources |

<br />

<div align="center">
  <img src="./docs/footer-banner.svg" alt="Aster Base — Team ASSTROSS" width="100%" />
</div>
