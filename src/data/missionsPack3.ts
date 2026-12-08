import type { MissionLevel, ScienceFact } from '../game/types';

const SIMULATION_DISCLAIMER =
  'In-game resource bars (0–100) are normalized educational indicators designed to show cause and effect, not physical measurements in kilograms or Celsius.';

export const PACK_3: MissionLevel[] = [
  {
    id: 'level-9-lost-communication',
    levelNumber: 9,
    title: 'Lost in Communication',
    difficulty: 'Advanced',
    estimatedMinutes: '16–20 min design target (~8–10 min core path)',
    tagline:
      'A survey spacecraft exploring another world goes silent. Diagnose why the link failed and time the recovery perfectly.',
    story:
      'This is an Aster Base training simulation. From your console on Mars, you remotely manage the Magellan, a robotic survey spacecraft in orbit around a distant moon. Minutes ago, the Magellan stopped answering Mission Control, and your console is the only place its telemetry still shows up. Work out why the signal dropped, compute when the next communication window opens, and bring the spacecraft back online.',
    pipOpening:
      'Silence from deep space, Cadet! Before we touch anything, let’s remember our golden rule: measure first, move second. A steady diagnosis beats a fast guess every time!',
    pipClosing:
      'Link restored! You learned that communication depends on geometry as much as on hardware. Antennas, relays, and power all have to line up for a signal to travel across space. Well done, Mission Controller!',
    learningObjectives: [
      'Diagnose a communication loss by separating antenna pointing, relay occultation, and power problems.',
      'Use relay geometry to forecast the next communication window instead of guessing.',
      'Apply communication window forecasting the way mission planners do: weigh waiting time against the energy cost of turning or switching relays.',
    ],
    initialResources: {
      oxygen: 72,
      water: 70,
      food: 75,
      energy: 78,
      radiationProtection: 68,
      temperature: 74,
    },
    initialSceneStatus: 'normal',
    activeHighlightResources: ['energy', 'temperature', 'water'],
    briefTryNextTime:
      'Compare how waiting for a relay window, spinning the spacecraft to re-point its antenna, and switching relays each traded Energy against recovery time.',
    briefScienceFactIds: ['NASA-DSN', 'NASA-RELAY-MRO', 'NASA-TDRS'],
    events: [
      {
        id: 'l9-e1-signal-lost',
        title: 'Signal Lost',
        prompt:
          'The Magellan has missed two check-ins. Your console shows the last known position and a healthy spacecraft before the gap. What is your first move as the remote operator?',
        pipIntro:
          'Deep silence on the console! Real controllers call this a communications blackout. Let’s find out why before we touch any buttons!',
        sceneStatus: 'normal',
        openingEffects: { energy: -8, temperature: -4 },
        highlightModule: 'communications',
        diagnosticHint:
          'Guessing an antenna fault and firing thrusters now wastes energy that might be needed later; reading the last telemetry first is nearly free.',
        choices: [
          {
            id: 'l9-e1-c1',
            label: 'Spin the spacecraft to re-point its antenna',
            preview: '-15 Energy, -5 Temperature Control',
            effects: { energy: -15, temperature: -5 },
            consequence:
              'The Magellan burns propellant turning its high-gain dish toward every likely direction. The link stays silent, and the unplanned spin leaves the thermal system working hard to rebalance.',
            pipNote:
              'We moved before we measured! Thruster turns cost energy, and without a diagnosis we were aiming blind.',
            scienceFactIds: ['NASA-DSN'],
          },
          {
            id: 'l9-e1-c2',
            label: 'Read the last telemetry and run a quiet diagnostic',
            preview: '-6 Energy',
            effects: { energy: -6 },
            consequence:
              'You page through the final data frames and find the signal dropped at the exact moment a relay satellite slipped behind the moon. The spacecraft never failed at all.',
            pipNote:
              'Textbook triage! The last telemetry told us when the signal vanished, and that timestamp is our biggest clue.',
            scienceFactIds: ['NASA-DSN'],
            isOptimalHint: true,
          },
          {
            id: 'l9-e1-c3',
            label: 'Blast every transmitter at full power',
            preview: '-12 Energy',
            effects: { energy: -12 },
            consequence:
              'All radios roar at maximum wattage into empty sky. Nothing answers, and the battery drains faster with each minute.',
            pipNote:
              'Louder is not always clearer! If nobody is listening on that path, extra power just empties the battery.',
            scienceFactIds: ['NASA-DSN'],
          },
        ],
      },
      {
        id: 'l9-e2-diagnose-cause',
        title: 'Diagnose: Antenna, Relay, or Power?',
        prompt:
          'The telemetry gives you three suspects: the antenna pointing motors, the relay satellite path, or a brief power dip. Which one do you investigate with the Magellan’s limited battery?',
        pipIntro:
          'Three suspects, one quiet spacecraft! A good controller tests the cheapest, most telling clue first.',
        sceneStatus: 'normal',
        openingEffects: { energy: -5 },
        highlightModule: 'communications',
        diagnosticHint:
          'Checking the relay geometry costs almost no energy and either confirms or clears the main suspect; swapping antenna hardware burns both energy and food supplies.',
        choices: [
          {
            id: 'l9-e2-c1',
            label: 'Order a full antenna hardware swap',
            preview: '-10 Energy, -8 Food',
            effects: { energy: -10, food: -8 },
            consequence:
              'Repair routines open the antenna bay and run every motor test in the book. The antenna passes, the food stores for the base crews dip, and the real culprit is still unknown.',
            pipNote:
              'Big repairs take big resources. When the suspect is cheaper to test, test it first!',
            scienceFactIds: ['NASA-DSN'],
          },
          {
            id: 'l9-e2-c2',
            label: 'Plot the relay satellite geometry',
            preview: '-4 Energy, +3 Temperature Control',
            effects: { energy: -4, temperature: 3 },
            consequence:
              'You chart the relay’s orbit and confirm it slides behind the moon for 40 minutes each pass, exactly matching the outage clock. Sun-warmed panels even pick up a little thermal margin while you wait.',
            pipNote:
              'Geometry solved the mystery! The relay was hidden behind the moon, a pass scientists call an occultation.',
            scienceFactIds: ['NASA-RELAY-MRO', 'NASA-DSN'],
            isOptimalHint: true,
          },
          {
            id: 'l9-e2-c3',
            label: 'Assume a power dip and shut down science',
            preview: '+8 Energy, -6 Oxygen',
            effects: { energy: 8, oxygen: -6 },
            consequence:
              'The spacecraft hibernates to protect its battery, but the power reading had been steady all along. Life support readings on your console sag while nothing gets fixed.',
            pipNote:
              'We parked a healthy spacecraft! Shutting things down is only right when the data really shows a power problem.',
            scienceFactIds: ['NASA-TDRS'],
          },
        ],
      },
      {
        id: 'l9-e3-compute-window',
        title: 'Compute the Next Communication Window',
        prompt:
          'With the relay geometry known, you can forecast when the link will be possible again. How should the Magellan spend the wait until the next window?',
        pipIntro:
          'Now for the fun part: forecasting! Real teams predict communication windows hours ahead using orbit math.',
        sceneStatus: 'normal',
        highlightModule: 'solar',
        diagnosticHint:
          'A precise window calculation lets the spacecraft rest and recharge; an impatient re-pointing burn spends energy the mission will want later.',
        choices: [
          {
            id: 'l9-e3-c1',
            label: 'Burn fuel to re-point at Earth immediately',
            preview: '-16 Energy, -4 Temperature Control',
            effects: { energy: -16, temperature: -4 },
            consequence:
              'Thrusters swing the dish toward Earth, but Earth is still below the horizon from the Magellan’s orbit. The early burn buys nothing but a cold, drained spacecraft.',
            pipNote:
              'Even a perfect antenna cannot see through a planet! Timing matters as much as pointing.',
            scienceFactIds: ['NASA-DSN'],
          },
          {
            id: 'l9-e3-c2',
            label: 'Compute the exact window and recharge while waiting',
            preview: '+10 Energy, -6 Water',
            effects: { energy: 10, water: -6 },
            consequence:
              'Your window forecast shows the relay rising over the moon’s limb in 38 minutes. The spacecraft sunbathes its panels and refills the battery, while life support ticks along using a little water.',
            pipNote:
              'Patience plus math! We let orbits do the work and arrived at the window with a full battery.',
            scienceFactIds: ['NASA-DSN', 'NASA-RELAY-MRO'],
            isOptimalHint: true,
          },
          {
            id: 'l9-e3-c3',
            label: 'Skip the forecast and keep calling blindly',
            preview: '-11 Energy',
            effects: { energy: -11 },
            consequence:
              'The radio squawks into dead sky for an hour straight. The battery slides lower, and the true window comes and goes unnoticed.',
            pipNote:
              'Calling without a schedule wastes power. A window forecast is like knowing exactly when a friend will pick up the phone.',
            scienceFactIds: ['NASA-DSN'],
          },
        ],
      },
      {
        id: 'l9-e4-recovery-strategy',
        title: 'Choose the Recovery Strategy',
        prompt:
          'The window opens in minutes. You can wait for the rising relay, spend fuel re-pointing the main antenna, or switch to a backup relay on the far side. How do you restore the link for good?',
        pipIntro:
          'Decision time, Cadet! Every path leads home, but only one balances energy, timing, and signal strength like a pro.',
        sceneStatus: 'normal',
        highlightModule: 'communications',
        diagnosticHint:
          'The backup relay is already overhead and needs only a software switch; waiting is slow and a big re-pointing burn drains the battery you just recharged.',
        choices: [
          {
            id: 'l9-e4-c1',
            label: 'Wait for the main relay window',
            preview: '+6 Energy, -5 Food',
            effects: { energy: 6, food: -5 },
            consequence:
              'You hold station until the main relay rises and the link returns, steady and strong. The extra wait chews through crew food margins while nothing else is happening.',
            pipNote:
              'The link came back, but we paid in time and food. Sometimes patience has a price tag too!',
            scienceFactIds: ['NASA-DSN', 'NASA-RELAY-MRO'],
          },
          {
            id: 'l9-e4-c2',
            label: 'Switch to the backup relay overhead now',
            preview: '-5 Energy, +4 Temperature Control',
            effects: { energy: -5, temperature: 4 },
            consequence:
              'A quick software retune locks the Magellan onto the backup relay already overhead. Mission Control hears your hail within seconds, and the thermal system settles into a comfortable balance.',
            pipNote:
              'Backup relays are like spare teammates, always ready! Small energy cost, instant connection, warm spacecraft.',
            scienceFactIds: ['NASA-TDRS', 'NASA-RELAY-MRO'],
            isOptimalHint: true,
          },
          {
            id: 'l9-e4-c3',
            label: 'Re-point the main antenna with a long burn',
            preview: '-18 Energy, -6 Temperature Control',
            effects: { energy: -18, temperature: -6 },
            consequence:
              'A sustained thruster burn swings the big dish into line and the signal returns. The battery is nearly flat afterward, leaving little margin for the trip home.',
            pipNote:
              'It worked, but wow, that was expensive! Controllers love a fix that saves energy for the next surprise.',
            scienceFactIds: ['NASA-DSN'],
          },
        ],
      },
    ],
  },
  {
    id: 'level-10-invisible-traffic',
    levelNumber: 10,
    title: 'The Invisible Traffic',
    difficulty: 'Capstone',
    estimatedMinutes: '18–22 min design target (~8–10 min core path)',
    tagline:
      'Thousands of debris pieces share Earth orbit. Read the tracking data, weigh collision risk against fuel, and steer the training spacecraft clear.',
    story:
      'This is an Aster Base training simulation. You remotely operate the Trailblazer, a supply spacecraft flying in Earth orbit, from your console on Mars. Space traffic control flags an uncrewed debris fragment crossing your path. In this teaching simulation you will read tracked object data, estimate the risk, and decide whether a small avoidance maneuver is worth the fuel.',
    pipOpening:
      'Invisible traffic ahead, Cadet! There is no air traffic control light in orbit, so we depend on tracking data and careful math. Remember: this is a classroom exercise, never a real maneuver plan!',
    pipClosing:
      'Clear path verified! You weighed risk against fuel, trusted the tracking numbers, and checked your work afterward. That is exactly how responsible space traffic thinking works, and you did it all from Mars.',
    learningObjectives: [
      'Read tracked object positions and estimate miss distance and collision probability for an approaching conjunction.',
      'Use conjunction risk classification to choose between a small avoidance maneuver and careful waiting, balancing fuel against risk.',
      'Treat every collision scenario here as an educational simulation only; real conjunction decisions are made by trained analysts with official tracking data, never from a training game.',
    ],
    initialResources: {
      oxygen: 70,
      water: 68,
      food: 72,
      energy: 76,
      radiationProtection: 66,
      temperature: 72,
    },
    initialSceneStatus: 'normal',
    activeHighlightResources: ['energy', 'temperature', 'food'],
    briefTryNextTime:
      'Review how the small trim burn compared with waiting and with the oversized maneuver, in both Energy spent and risk removed.',
    briefScienceFactIds: [
      'NASA-DEBRIS-PROGRAM',
      'NASA-CARA',
      'NASA-CONJUNCTION',
    ],
    events: [
      {
        id: 'l10-e1-conjunction-alert',
        title: 'Conjunction Alert',
        prompt:
          'Traffic control sends a conjunction alert: a tracked debris fragment may cross the Trailblazer’s path in six hours. What do you do with the alert first?',
        pipIntro:
          'An alert is a question, not an order! First we find out how real the threat actually is.',
        sceneStatus: 'normal',
        openingEffects: { energy: -6, food: -4 },
        highlightModule: 'rover',
        diagnosticHint:
          'Opening the tracking data costs almost nothing; dodging before reading it burns fuel you cannot get back, and ignoring alerts removes your warning time.',
        choices: [
          {
            id: 'l10-e1-c1',
            label: 'Dodge immediately, just in case',
            preview: '-18 Energy, -5 Temperature Control',
            effects: { energy: -18, temperature: -5 },
            consequence:
              'The Trailblazer lunges sideways with no plan. The debris fragment turns out to pass far away, and the fuel and thermal margin are gone for nothing.',
            pipNote:
              'Panic maneuvers waste fuel! Alerts exist so we can think before we burn.',
            scienceFactIds: ['NASA-DEBRIS-PROGRAM'],
          },
          {
            id: 'l10-e1-c2',
            label: 'Open the tracking data for both objects',
            preview: '-5 Energy',
            effects: { energy: -5 },
            consequence:
              'You pull up the fragment’s orbit and your own. The screen shows a closest approach in six hours with a miss distance that still needs a closer look.',
            pipNote:
              'Smart start! Now we know when, where, and roughly how close. Numbers beat guesses.',
            scienceFactIds: ['NASA-CARA', 'NASA-DEBRIS-PROGRAM'],
            isOptimalHint: true,
          },
          {
            id: 'l10-e1-c3',
            label: 'Dismiss the alert and keep flying',
            preview: '+4 Energy, -4 Food',
            effects: { energy: 4, food: -4 },
            consequence:
              'You file the alert away and continue. The warning clock keeps counting down while the spacecraft carries on with no plan and shrinking snack margins for the crew.',
            pipNote:
              'Ignoring alerts takes away our early warning. Flight rules exist to keep the safest path easy to choose.',
            scienceFactIds: ['NASA-CARA'],
          },
        ],
      },
      {
        id: 'l10-e2-analyze-risk',
        title: 'Miss Distance and Collision Odds',
        prompt:
          'The tracking data shows a closest approach of a few kilometers, but the fragment’s orbit has uncertainty. How do you estimate whether this is truly dangerous?',
        pipIntro:
          'Time for risk math! Controllers combine miss distance with uncertainty to get a probability, like a weather forecast for collisions.',
        sceneStatus: 'normal',
        openingEffects: { energy: -4 },
        highlightModule: 'rover',
        diagnosticHint:
          'A careful risk classification tells you if a small maneuver is worth fuel; assuming the worst either way wastes energy or hides danger.',
        choices: [
          {
            id: 'l10-e2-c1',
            label: 'Assume the worst and pre-arm a huge burn',
            preview: '-10 Energy',
            effects: { energy: -10 },
            consequence:
              'Engines are armed and pumps spin at full readiness, ready to bolt at a moment’s notice. The battery pays for the vigilance, and the actual odds are still unknown.',
            pipNote:
              'Standing ready all the time is tiring and costly! First learn the odds, then decide how ready to be.',
            scienceFactIds: ['NASA-CARA'],
          },
          {
            id: 'l10-e2-c2',
            label: 'Classify the risk with miss distance and uncertainty',
            preview: '-6 Energy, -3 Water',
            effects: { energy: -6, water: -3 },
            consequence:
              'You combine the miss distance with the orbit uncertainty and classify the event as a moderate risk worth acting on. Life support uses a little water while the computation runs.',
            pipNote:
              'Beautiful classification work! Moderate risk means a small, planned nudge, not a giant leap.',
            scienceFactIds: ['NASA-CARA', 'NASA-CONJUNCTION'],
            isOptimalHint: true,
          },
          {
            id: 'l10-e2-c3',
            label: 'Round up the crew and trust luck',
            preview: '+5 Energy, -6 Water',
            effects: { energy: 5, water: -6 },
            consequence:
              'You skip the analysis and hope for the best. Water stores drain in the meantime, and the true risk level stays a mystery right up to closest approach.',
            pipNote:
              'Luck is not a flight rule! Even a rough risk number beats flying blind through traffic.',
            scienceFactIds: ['NASA-CONJUNCTION'],
          },
        ],
      },
      {
        id: 'l10-e3-maneuver-decision',
        title: 'Maneuver or Wait: Fuel versus Risk',
        prompt:
          'The risk is real but small. A gentle burn now would widen the miss distance; waiting costs no fuel but keeps the risk on the books. What is your call?',
        pipIntro:
          'The classic space trade-off: fuel on one side, risk on the other. There is no perfect answer, only a well-reasoned one!',
        sceneStatus: 'normal',
        openingEffects: { food: -3 },
        highlightModule: 'solar',
        diagnosticHint:
          'A small trim burn removes most of the risk at a modest fuel cost; waiting saves fuel but leaves the danger, and an oversized burn wastes energy for little extra safety.',
        choices: [
          {
            id: 'l10-e3-c1',
            label: 'Wait and keep watching',
            preview: '+8 Energy, -5 Water',
            effects: { energy: 8, water: -5 },
            consequence:
              'No burn is made, so the battery stays full. But the fragment still closes in, and hours of anxious monitoring drain the crew’s water and nerves.',
            pipNote:
              'Sometimes waiting is right, but only when the numbers truly say the risk is tiny. Ours said moderate!',
            scienceFactIds: ['NASA-CARA'],
          },
          {
            id: 'l10-e3-c2',
            label: 'Execute a small planned trim burn',
            preview: '-12 Energy, -4 Temperature Control',
            effects: { energy: -12, temperature: -4 },
            consequence:
              'A short, gentle burn lifts the Trailblazer onto a wider path. The projected miss distance grows from kilometers to a comfortable gap, at a modest fuel cost.',
            pipNote:
              'Right-sized maneuver! We bought a big safety margin for a small energy price. That is engineering teamwork.',
            scienceFactIds: ['NASA-CARA', 'NASA-DEBRIS-PROGRAM'],
            isOptimalHint: true,
          },
          {
            id: 'l10-e3-c3',
            label: 'Fire an enormous avoidance burn',
            preview: '-19 Energy, -8 Temperature Control',
            effects: { energy: -19, temperature: -8 },
            consequence:
              'The spacecraft vaults far from the fragment’s path. The extra distance buys almost no additional safety, and the battery and thermal system both pay heavily.',
            pipNote:
              'More burn is not more safe! Once the miss distance is comfortably large, extra fuel buys nothing.',
            scienceFactIds: ['NASA-DEBRIS-PROGRAM'],
          },
        ],
      },
      {
        id: 'l10-e4-verify-clear-path',
        title: 'Execute and Verify the Clear Path',
        prompt:
          'The maneuver is done and closest approach is near. How do you confirm the new path is truly clear before resuming the supply run?',
        pipIntro:
          'Almost there! A good controller always checks the result of a decision, just like checking your answer in math class.',
        sceneStatus: 'normal',
        openingEffects: { energy: -3 },
        highlightModule: 'rover',
        diagnosticHint:
          'Tracking the fragment through closest approach confirms the clearance; stopping early leaves you unverified, and extra burns waste fuel you may need later.',
        choices: [
          {
            id: 'l10-e4-c1',
            label: 'Stop tracking and move on',
            preview: '+5 Energy, -4 Food',
            effects: { energy: 5, food: -4 },
            consequence:
              'The sensors go idle to save power. You never see the fragment pass, so the new path remains technically unverified while crew rations shrink.',
            pipNote:
              'Unverified is not the same as safe! Watching a plan succeed is part of the plan.',
            scienceFactIds: ['NASA-CARA'],
          },
          {
            id: 'l10-e4-c2',
            label: 'Track the fragment through closest approach',
            preview: '-5 Energy, +3 Temperature Control',
            effects: { energy: -5, temperature: 3 },
            consequence:
              'You watch the fragment sail past at a wide, comfortable distance, exactly as predicted. The path is verified clear, and sunlight on the sun-facing side warms the spacecraft nicely.',
            pipNote:
              'Verified clear! Prediction matched reality, and that is the best feeling in mission control.',
            scienceFactIds: ['NASA-CARA', 'NASA-CONJUNCTION'],
            isOptimalHint: true,
          },
          {
            id: 'l10-e4-c3',
            label: 'Add another safety burn anyway',
            preview: '-15 Energy, -5 Temperature Control',
            effects: { energy: -15, temperature: -5 },
            consequence:
              'One more burn pushes the path even wider, far beyond any rule. The fragment passes harmlessly, but the reserves for the rest of the supply run are badly drained.',
            pipNote:
              'Redundant maneuvers cost real fuel! Once the data says clear, believe the data.',
            scienceFactIds: ['NASA-DEBRIS-PROGRAM'],
          },
        ],
      },
    ],
  },
];

export const PACK_3_FACTS: Record<string, ScienceFact> = {
  'NASA-DSN': {
    id: 'NASA-DSN',
    title: 'NASA’s Deep Space Network',
    summary:
      'The Deep Space Network (DSN) is an international array of giant radio antennas in California, Spain, and Australia. Placing the sites about 120 degrees apart around Earth lets at least one antenna hear any distant spacecraft at all times as our planet rotates.',
    sourceLabel: 'NASA — What is the Deep Space Network?',
    url: 'https://www.nasa.gov/deep-space-network/',
    simulationDisclaimer: SIMULATION_DISCLAIMER,
  },
  'NASA-RELAY-MRO': {
    id: 'NASA-RELAY-MRO',
    title: 'Mars Reconnaissance Orbiter: A Relay in Mars Orbit',
    summary:
      'NASA’s Mars Reconnaissance Orbiter carries a special antenna that relays messages between Mars surface missions and Earth. Like all orbiters, it sometimes passes behind Mars relative to Earth, briefly blocking the relay path in what is called an occultation.',
    sourceLabel: 'NASA Science — Mars Reconnaissance Orbiter',
    url: 'https://science.nasa.gov/mission/mars-reconnaissance-orbiter/',
    simulationDisclaimer: SIMULATION_DISCLAIMER,
  },
  'NASA-TDRS': {
    id: 'NASA-TDRS',
    title: 'Tracking and Data Relay Satellites (TDRS)',
    summary:
      'NASA’s TDRS fleet provides near-constant communication relay links between ground facilities and orbiting spacecraft below geosynchronous orbit. Having multiple relay satellites means a mission can often switch to another relay when one goes out of view.',
    sourceLabel: 'NASA — Tracking and Data Relay Satellites',
    url: 'https://www.nasa.gov/tdrs/',
    simulationDisclaimer: SIMULATION_DISCLAIMER,
  },
  'NASA-DEBRIS-PROGRAM': {
    id: 'NASA-DEBRIS-PROGRAM',
    title: 'NASA Orbital Debris Program Office',
    summary:
      'NASA’s Orbital Debris Program Office tracks tens of thousands of debris objects in Earth orbit, from spent rocket parts to tiny paint flecks. Even small pieces are dangerous because orbital speeds make every collision energetic, so engineers design missions to create as little new debris as possible.',
    sourceLabel: 'NASA — Orbital Debris Program Office',
    url: 'https://orbitaldebris.jsc.nasa.gov/',
    simulationDisclaimer: SIMULATION_DISCLAIMER,
  },
  'NASA-CARA': {
    id: 'NASA-CARA',
    title: 'Conjunction Assessment: Watching for Close Approaches',
    summary:
      'NASA’s Conjunction Assessment process screens the predicted future positions of NASA spacecraft against all other tracked objects in space, several times a day. When another object penetrates a defined safety volume around a spacecraft, it is flagged as a conjunction threat for further analysis.',
    sourceLabel: 'NASA — Conjunction Assessment (CARA)',
    url: 'https://www.nasa.gov/cara/',
    simulationDisclaimer: SIMULATION_DISCLAIMER,
  },
  'NASA-CONJUNCTION': {
    id: 'NASA-CONJUNCTION',
    title: 'How Space Traffic Stays Safe',
    summary:
      'Real conjunction safety combines tracking measurements, orbit uncertainty, and careful analysis by trained mission teams. This game simplifies all of that into friendly bars and choices, and it is for learning only: real collision-avoidance decisions are never made from a game or by untrained players.',
    sourceLabel: 'NASA Orbital Debris Program Office — FAQs',
    url: 'https://orbitaldebris.jsc.nasa.gov/faq/',
    simulationDisclaimer: SIMULATION_DISCLAIMER,
  },
};
