# Aster Base | Junior Astronaut Mission Trainer

A browser-based space mission simulator where cadets investigate mission
problems, make science-informed decisions, manage crew and spacecraft
resources, and review the results in a mission debrief.

## Features

- Story-driven space missions covering Mars operations, space weather, lunar
  exploration, asteroid sampling, communications, and orbital safety.
- Interactive Mars-base exploration and mission decisions with resource
  consequences.
- AstroBot, an in-app science assistant that can use the optional
  `/api/v1/ask-astro-bot` service and falls back to the bundled, cited science
  knowledge when that service is unavailable.
- A separate **Xploration: Mars Relay Recovery** exclusive mission. It is
  single-player, available independently of campaign unlocks, and uses the
  same gameplay, AstroBot, and debrief flow as the other missions.
- Saved mission progress and replay support.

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
