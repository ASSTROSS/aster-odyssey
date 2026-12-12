# Technical Overview

## Project summary

Aster Base is a client-side React and TypeScript game served by Vite. The
application is organized around four screens: home, mission library, gameplay,
and mission brief. Zustand manages navigation and game state; the Mars scene is
rendered with Three.js and React Three Fiber.

## Runtime flow

1. `src/App.tsx` renders the screen selected by the UI adapter.
2. `src/pages/HomePage.tsx` starts avatar selection and pre-mission AstroBot.
3. `src/pages/MissionLibraryPage.tsx` presents the ordered campaign and the
   always-available Xploration bonus mission.
4. `src/game/uiAdapter.ts` maps the engine's mission data and decisions to the
   page-facing types and coordinates screen changes.
5. `src/pages/GameplayPage.tsx` connects the active mission to the 3D scene,
   resource HUD, decision panel, and AstroBot.
6. `src/game/useGameStore.ts` applies choices, tracks resource changes, creates
   the debrief, and records mission completion.
7. `src/pages/MissionBriefPage.tsx` presents the result, science references,
   replay action, and campaign navigation.

## Main code areas

| Path | Responsibility |
| --- | --- |
| `src/pages/` | Home, mission library, gameplay, debrief, and avatar selection |
| `src/game/types.ts` | Mission, event, choice, resource, and report contracts |
| `src/game/useGameStore.ts` | Game state transitions and persisted completion progress |
| `src/game/resourceEngine.ts` | Resource effects, deltas, warnings, and exhaustion checks |
| `src/game/briefBuilder.ts` | Mission Brief report construction |
| `src/game/progression.ts` | Sequential campaign unlocks and optional mission availability |
| `src/game/uiAdapter.ts` | Engine-to-UI mapping and screen navigation |
| `src/data/levels.ts` | Mission registry |
| `src/data/missionsPack*.ts` | Campaign mission definitions |
| `src/data/xplorationMission.ts` | Exclusive four-event solo Mars relay mission |
| `src/scene/` | Mars scene, astronaut movement, hotspots, and touch controls |
| `src/components/ui/` | Reusable HUD, decisions, avatar, and AstroBot components |
| `src/science/` | AstroBot routing, local knowledge matching, and science facts |
| `src/data/knowledge.ts` | Bundled knowledge corpus used by the local AstroBot fallback |
| `src/integrations/nasa/` | NASA data clients, normalizers, and source registry |

## Mission and resource model

Mission content implements the `MissionLevel` contract in
`src/game/types.ts`. A mission contains starting resources and an ordered list
of events. Each event provides a prompt, a highlighted system, optional opening
effects, and response choices. Choices define resource effects, consequences,
and science-fact references.

The game store applies an event's opening effects and the selected choice
effects, records before-and-after resources, and evaluates warnings and
resource exhaustion. Completing an event advances the mission; completing the
mission builds a debrief from the recorded choice history. Exhausting a
resource triggers the stabilization outcome.

The campaign unlocks sequentially. Xploration is listed with the missions but
is treated as an optional mission by `src/game/progression.ts`, so it is
available regardless of campaign progress and its completion does not unlock
the next campaign mission.

When adding a mission, define and validate its data, register it in
`src/data/levels.ts`, and update progression/UI handling if it is not part of
the sequential campaign. Keep its science-fact IDs aligned with
`src/science/scienceFacts.ts`.

## Scene controls

`src/scene/useSceneInput.ts` maps WASD and arrow keys to movement and uses E
for one inspection interaction per key press. The scene restricts inspection
to nearby hotspots; `GameplayPage` checks whether the inspected system matches
the current objective before opening the decision panel. Touch devices use the
on-screen directional pad.

The 3D scene is presentation and interaction context for mission objectives.
Mission outcomes and resource changes are driven by the typed event and choice
data in the game engine.

## State and persistence

The game store uses Zustand's persist middleware with browser `localStorage`.
The persisted key is `mars-base:game-progress:v1`; it stores sanitized
completed mission IDs. Active event choices and the current in-progress
resource state are runtime state, not a cloud-saved player profile.

The AstroBot quiz uses a separate curated bilingual bank of 36 NASA-grounded
questions. Each round draws six distinct questions, randomizes their answer
choices while carrying the correct-answer index with the matching choice, and
stores the next round cursor plus recent generated-question keys under
`aster-odyssey.quiz-database.v1`. This lets new rounds continue through the
bank after a reload without repeating the same six-question set each time.

The UI adapter keeps navigation screen state separate from the game engine.
Campaign progression and Xploration availability are evaluated locally.

## AstroBot and science sources

`src/science/astroBotService.ts` first sends a question and mission context to
the optional `POST /api/v1/ask-astro-bot` endpoint. A connected-service answer
is displayed only when it includes a non-empty answer and valid HTTPS sources.
If the service is offline, times out, or returns an unusable answer, the client
uses curated general answers and keyword-ranked documents from the bundled
knowledge corpus.

The local assistant is not a real-time telemetry service. It explicitly
disclaims live readings and uses available historical snapshots or general
science explanations. Knowledge data marked generated should be updated via
its source/generation workflow rather than edited by hand.

## Development and validation

```bash
npm install
npm run dev
npm test
npm run lint
npm run build
```

`npm run build` runs the TypeScript project build before producing the Vite
production bundle in `dist/`. The optional `npm run qa:browser` script performs
browser gameplay checks and requires Chrome or Edge; set `CHROME_PATH` when the
browser is not in a standard location.
