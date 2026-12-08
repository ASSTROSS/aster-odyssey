import type { MissionLevel } from '../game/types';

export const XPLORATION_MISSION_ID = 'level-xploration-exclusive';

export const XPLORATION_MISSION: MissionLevel = {
  id: XPLORATION_MISSION_ID,
  levelNumber: 11,
  title: 'Xploration: Mars Relay Recovery',
  difficulty: 'Intermediate',
  estimatedMinutes: '8–10 min design target',
  tagline:
    'Design a solo Mars relay mission, plan for signal blackouts, and bring a rover’s science data home.',
  story:
    'You are the sole mission operator at Aster Base. A science rover working beyond a Martian ridge has missed its scheduled check-in. Plan a relay spacecraft, choose systems that can withstand the mission, and diagnose the signal gap before precious rover power is wasted.',
  pipOpening:
    'You have the controls, Cadet. We will plan the route, configure the relay, and follow the telemetry one step at a time. No crew vote needed — you are mission control for this flight.',
  pipClosing:
    'Relay recovered! You planned around the communication window, matched the spacecraft systems to the mission, and used telemetry before taking action. That is a complete mission from planning through debrief.',
  learningObjectives: [
    'Plan communications around spacecraft and planetary geometry.',
    'Choose power, antenna, and orbit systems that fit a Mars relay mission.',
    'Use telemetry to diagnose a communication blackout before spending rover reserves.',
  ],
  initialResources: {
    oxygen: 78,
    water: 76,
    food: 70,
    energy: 68,
    radiationProtection: 74,
    temperature: 76,
  },
  initialSceneStatus: 'normal',
  activeHighlightResources: ['energy'],
  briefTryNextTime:
    'Compare the relay power and orbit choices, then check whether the blackout timing matches a lost line of sight before changing hardware.',
  briefScienceFactIds: ['NASA-DSN', 'NASA-RELAY-MRO'],
  events: [
    {
      id: 'xploration-e1-plan-contact',
      title: 'Plan the Contact Window',
      prompt:
        'The rover’s last packet arrived just before it passed behind a ridge. Before you select hardware, how will you plan the relay’s contact schedule?',
      pipIntro:
        'A quiet radio does not always mean broken hardware. Start with the map and the last known contact time.',
      sceneStatus: 'normal',
      highlightModule: 'communications',
      openingEffects: { energy: -2 },
      diagnosticHint:
        'Checking the rover route and relay visibility is cheaper than transmitting repeatedly or changing hardware without evidence.',
      choices: [
        {
          id: 'xploration-e1-c1',
          label: 'Compare the rover route with relay visibility windows',
          preview: '-3 Energy',
          effects: { energy: -3 },
          consequence:
            'The first missed packet aligns with a predicted visibility gap. The route and timing give you a useful design constraint for the relay.',
          pipNote:
            'Great planning. Signal coverage depends on where spacecraft and terrain are — not just whether a radio is switched on.',
          scienceFactIds: ['NASA-DSN', 'NASA-RELAY-MRO'],
          isOptimalHint: true,
        },
        {
          id: 'xploration-e1-c2',
          label: 'Increase the rover transmitter power immediately',
          preview: '-9 Energy',
          effects: { energy: -9 },
          consequence:
            'The rover spends extra power, but a stronger transmitter cannot send through a blocked line of sight.',
          pipNote:
            'More power is not a substitute for checking whether the spacecraft can see one another.',
          scienceFactIds: ['NASA-DSN'],
        },
        {
          id: 'xploration-e1-c3',
          label: 'Replace the antenna before checking the route',
          preview: '-7 Energy',
          effects: { energy: -7 },
          consequence:
            'The antenna passes its basic self-test. A hardware swap uses time and energy without explaining the missing contact.',
          pipNote:
            'Inspect first, then repair. The timing of an outage is valuable evidence.',
          scienceFactIds: ['NASA-DSN'],
        },
      ],
    },
    {
      id: 'xploration-e2-power-system',
      title: 'Select the Relay Power System',
      prompt:
        'The relay must keep its radio ready through long periods without direct sunlight. Which power system best fits this flight plan?',
      pipIntro:
        'The mission has long communication gaps. Think about how each power choice behaves when sunlight is unavailable.',
      sceneStatus: 'normal',
      highlightModule: 'solar',
      openingEffects: { energy: -2 },
      diagnosticHint:
        'Solar wings need sunlight and batteries store only a finite reserve. A steady independent source provides more margin during extended shadow.',
      choices: [
        {
          id: 'xploration-e2-c1',
          label: 'Use solar wings as the only power source',
          preview: '+3 Energy',
          effects: { energy: 3 },
          consequence:
            'The panels recharge well in sunlight, but the relay cannot collect power during the planned shadow interval.',
          pipNote:
            'Solar power is useful when the spacecraft is illuminated. Mission planners also account for eclipses and shadow.',
          scienceFactIds: ['NASA-DSN'],
        },
        {
          id: 'xploration-e2-c2',
          label: 'Rely on a compact battery bank alone',
          preview: '-4 Energy',
          effects: { energy: -4 },
          consequence:
            'The battery supports a short outage, but repeated long contact gaps could consume the reserve.',
          pipNote:
            'Stored energy is valuable, but the mission needs a plan for recharging or steady power.',
          scienceFactIds: ['NASA-DSN'],
        },
        {
          id: 'xploration-e2-c3',
          label: 'Choose a steady radioisotope power source',
          preview: '+8 Energy',
          effects: { energy: 8 },
          consequence:
            'The relay can keep essential systems powered through darkness, giving the radio a reliable energy margin.',
          pipNote:
            'Good systems thinking: match the power source to the mission environment and operating duration.',
          scienceFactIds: ['NASA-DSN'],
          isOptimalHint: true,
        },
      ],
    },
    {
      id: 'xploration-e3-relay-coverage',
      title: 'Choose Relay Coverage',
      prompt:
        'The rover will explore near the edge of the base’s direct radio horizon. Where should the relay spacecraft spend its passes?',
      pipIntro:
        'A relay is only helpful when its orbit gives the rover a clear path to an antenna.',
      sceneStatus: 'normal',
      highlightModule: 'communications',
      openingEffects: { energy: -2 },
      diagnosticHint:
        'Choose an orbit that regularly crosses the rover’s region. An easy-to-reach orbit is not useful if it never sees the rover.',
      choices: [
        {
          id: 'xploration-e3-c1',
          label: 'Use a polar relay orbit over the rover’s region',
          preview: '-3 Energy',
          effects: { energy: -3 },
          consequence:
            'The planned passes provide recurring coverage above the rover’s route and create predictable contact opportunities.',
          pipNote:
            'Nice orbital planning. Coverage geometry is part of the communications system.',
          scienceFactIds: ['NASA-RELAY-MRO', 'NASA-DSN'],
          isOptimalHint: true,
        },
        {
          id: 'xploration-e3-c2',
          label: 'Keep the relay in a low equatorial orbit',
          preview: '-5 Energy',
          effects: { energy: -5 },
          consequence:
            'The relay circles quickly, but its track gives poor coverage of the rover’s high-latitude route.',
          pipNote:
            'A fast orbit is not automatically a useful orbit. Check where each pass goes.',
          scienceFactIds: ['NASA-RELAY-MRO'],
        },
        {
          id: 'xploration-e3-c3',
          label: 'Leave the spacecraft in its parking orbit',
          preview: '-6 Energy',
          effects: { energy: -6 },
          consequence:
            'The spacecraft remains safe near its insertion point, but it does not provide the rover with dependable relay passes.',
          pipNote:
            'The spacecraft is healthy, but it still needs to be in the right place to serve its mission.',
          scienceFactIds: ['NASA-RELAY-MRO'],
        },
      ],
    },
    {
      id: 'xploration-e4-restore-link',
      title: 'Diagnose the Missing Signal',
      prompt:
        'The relay reports healthy power and antenna hardware, but the rover has missed a scheduled packet. What is your next step?',
      pipIntro:
        'You have one more clue: the outage began at the predicted visibility gap. Use the evidence before ordering a risky correction.',
      sceneStatus: 'restored',
      highlightModule: 'rover',
      openingEffects: { energy: -2 },
      diagnosticHint:
        'Plot the next visibility window and confirm the relay can see both the rover and the base. Repeated high-power transmissions will not clear an obstruction.',
      choices: [
        {
          id: 'xploration-e4-c1',
          label: 'Schedule a contact at the next clear relay window',
          preview: '+7 Energy, +3 Temperature Control',
          effects: { energy: 7, temperature: 3 },
          consequence:
            'The relay and rover regain line of sight on the predicted pass. The data packet arrives without draining the rover’s reserve.',
          pipNote:
            'Signal restored! You used the timeline to tell a coverage gap from a hardware failure.',
          scienceFactIds: ['NASA-DSN', 'NASA-RELAY-MRO'],
          isOptimalHint: true,
        },
        {
          id: 'xploration-e4-c2',
          label: 'Transmit continuously at maximum power',
          preview: '-12 Energy, -5 Temperature Control',
          effects: { energy: -12, temperature: -5 },
          consequence:
            'The relay uses extra energy, but the blocked path remains blocked until the next clear window.',
          pipNote:
            'A stronger signal cannot pass through an obstruction. Save the reserve for when the link is available.',
          scienceFactIds: ['NASA-DSN'],
        },
        {
          id: 'xploration-e4-c3',
          label: 'Replace the relay antenna without a diagnostic',
          preview: '-8 Energy, -3 Water',
          effects: { energy: -8, water: -3 },
          consequence:
            'The replacement antenna passes testing. The original outage still matches the visibility gap, so the repair was unnecessary.',
          pipNote:
            'Telemetry first, repair second. Reliable mission control avoids replacing healthy equipment.',
          scienceFactIds: ['NASA-DSN', 'NASA-RELAY-MRO'],
        },
      ],
    },
  ],
};
