# Aster Base | Junior Astronaut Mission Trainer

## Project Links

- **Repository:** [junior-astronaut-mission-trainer on GitHub](https://github.com/MohamedAttaMohamed/junior-astronaut-mission-trainer)
- **Deployment:** [Open the temporary Vercel preview](https://flying-citrine-fc0amzz.tmp.now) — this anonymous preview expires 60 minutes after deployment and may no longer be available.

Aster Base is a browser-based space mission training game. Play as a cadet
supporting crews and spacecraft through engineering emergencies: inspect the
system related to each objective, compare response options, and manage the
resources that keep a mission safe. Each decision has a consequence, and the
mission debrief explains how your choices changed the final system state.

The campaign explores Mars habitat operations, dust and space weather, lunar
ice, asteroid sampling, communications, and orbital safety. The **Xploration:
Mars Relay Recovery** exclusive mission is a separate single-player scenario:
plan relay coverage, manage spacecraft power, and restore a rover link using
mission evidence.

## About the Project

Aster Base is an educational game concept that introduces space science and
mission engineering through guided, hands-on decisions. It gives players the
role of a mission cadet: observe a problem, inspect the relevant system, weigh
possible responses, and learn from the outcome. AstroBot and linked science
references connect the fictional scenarios to real space-science concepts.

The game is a learning simulation, not a spacecraft control system or a source
of live mission telemetry. Its resource levels and mission events are
simplified for play and discussion.

## The Idea

Space missions depend on connected systems, limited resources, evidence, and
careful timing. Aster Base turns those ideas into short interactive scenarios
where each choice has a visible trade-off. Instead of treating a wrong answer
as a dead end, the game explains its consequence and invites players to review
the evidence, try another approach, and compare the results in the debrief.

The goal is to make exploration feel approachable while encouraging curiosity,
problem-solving, and systems thinking.

## What you can do

- Explore an interactive 3D Mars-base scene and inspect mission systems.
- Manage oxygen, water, food, energy, radiation protection, and temperature
  control through a sequence of choices.
- Ask AstroBot for space-science explanations and mission hints. It uses an
  optional connected service when available and falls back to bundled
  source-linked knowledge.
- Review decision history, resource changes, science references, and
  suggestions in the debrief.
- Replay completed missions. Xploration is available independently of campaign
  unlocks.

## Guides

- [Player user guide](docs/USER_GUIDE.md): starting a mission, controls,
  decisions, AstroBot, and debriefs.
- [Technical overview](docs/TECHNICAL_OVERVIEW.md): application structure,
  game-state flow, mission data, persistence, AstroBot, and development
  commands.

## Run locally

Install dependencies, then start the Vite development server:

```bash
npm install
npm run dev
```

Open the local URL printed by Vite in your browser.

## Quality checks

```bash
npm test
npm run lint
npm run build
```

`npm run build` type-checks the TypeScript project and creates the production
site in `dist/`.

## Browser QA

The optional browser QA script can be run with:

```bash
npm run qa:browser
```

It requires Chrome or Edge. If the browser is not in a standard location, set
`CHROME_PATH` to its executable path before running the command.

## Technology

- React and TypeScript
- Vite
- Zustand
- Three.js with React Three Fiber
