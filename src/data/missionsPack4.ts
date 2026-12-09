import type { MissionLevel, ScienceFact } from '../game/types';

const SIMULATION_DISCLAIMER =
  'In-game resource bars (0–100) are normalized educational indicators designed to show cause and effect, not physical measurements in kilograms or Celsius.';

// =========================================================================
// PACK 4 — NEW CAMPAIGN MISSIONS (ACT I BEGINNER & ACT III ADVANCED)
// =========================================================================

export const MISSION_BIO_DOME_LOOP: MissionLevel = {
  id: 'level-bio-dome-harvest',
  levelNumber: 2,
  title: 'Greenhouse & Water Loop',
  difficulty: 'Beginner',
  estimatedMinutes: '10–14 min design target (~4–6 min core path)',
  tagline:
    'Close the loop between Aster Base’s hydroponic bio-dome, water recycler, and solar array for your first Martian harvest.',
  story:
    'Your first night on Mars went smoothly! Now Aster Base’s hydroponic greenhouse is entering its first harvest cycle. Crops release moisture into the cabin air while drinking purified water and drawing power from LED grow lamps. PIP guides you through linking the greenhouse, water recycler, and solar grid into a self-sustaining life-support loop.',
  pipOpening:
    'Good morning, Cadet! Our lettuce and dwarf tomatoes are nearly ready to harvest. Let’s connect the bio-dome, water recycler, and solar array so nothing goes to waste!',
  pipClosing:
    'Harvest complete and water recovery is running at peak efficiency! You just proved how plants, water, and solar power form a closed bio-regenerative loop on Mars.',
  learningObjectives: [
    'Understand how greenhouse plants transpire moisture that can be recaptured as clean water.',
    'Balance hydroponic nutrient recovery, LED grow-light wavelengths, and electrical energy.',
    'See how bio-regenerative food production strengthens both Food and Oxygen reserves together.',
  ],
  initialResources: {
    oxygen: 76,
    water: 68,
    food: 64,
    energy: 74,
    radiationProtection: 82,
    temperature: 76,
  },
  initialSceneStatus: 'normal',
  activeHighlightResources: ['food', 'water', 'energy', 'oxygen'],
  briefTryNextTime:
    'Notice how capturing greenhouse humidity and using targeted red/blue LEDs grows healthy crops without draining the water recycler or batteries.',
  briefScienceFactIds: ['NASA-VEG-04', 'NASA-HYDROPONICS', 'NASA-ECLSS'],
  events: [
    {
      id: 'l2-bio-e1-humidity-capture',
      title: 'Bio-Dome Transpiration & Humidity Capture',
      prompt:
        'As our greenhouse crops grow, their leaves release warm water vapor onto the dome glass. How should we manage the rising humidity?',
      pipIntro:
        'Plants sweat clean water vapor called transpiration! On Mars, every drop we pull back from the air is water we don’t have to mine from ice.',
      sceneStatus: 'normal',
      highlightModule: 'greenhouse',
      diagnosticHint:
        'Routing humidity through condensing heat exchangers recovers pure water with only a modest power draw.',
      choices: [
        {
          id: 'l2-bio-e1-c1',
          label: 'Route vapor to condensing dehumidifiers',
          preview: '+12 Water, +4 Oxygen, -6 Energy',
          effects: { water: 12, oxygen: 4, energy: -6 },
          consequence:
            'Condensing coils capture crystal-clear transpired water straight back into the clean storage tank while fresh plant oxygen circulates into the dome.',
          pipNote:
            'Smart closed-loop engineering! That is almost identical to how the ISS recovers cabin humidity.',
          scienceFactIds: ['NASA-ECLSS', 'NASA-VEG-04'],
          isOptimalHint: true,
        },
        {
          id: 'l2-bio-e1-c2',
          label: 'Vent extra humidity into empty storage bays',
          preview: '+3 Food, -4 Water, -2 Temperature Control',
          effects: { food: 3, water: -4, temperature: -2 },
          consequence:
            'Dry air protects the leaves from mold, but the uncaptured moisture condenses as frost on cold bulkhead walls instead of returning to our water supply.',
          pipNote:
            'Venting cleared the fog quickly, though we lost reusable water we could have recycled.',
          scienceFactIds: ['NASA-ECLSS'],
        },
        {
          id: 'l2-bio-e1-c3',
          label: 'Pause irrigation until humidity drops naturally',
          preview: '-5 Food, +4 Water, +3 Energy',
          effects: { food: -5, water: 4, energy: 3 },
          consequence:
            'Turning off mist pumps saves electricity and water right away, but thirsty seedlings droop and slow down before harvest.',
          pipNote:
            'Saving power helped the battery, though plants need steady root moisture to produce full crops.',
          scienceFactIds: ['NASA-HYDROPONICS'],
        },
      ],
    },
    {
      id: 'l2-bio-e2-greywater-loop',
      title: 'Greywater Nutrient Filtration',
      prompt:
        'The Water Recycler just finished filtering shower and sink greywater. How should we divide the recycled supply between crew drinking tanks and hydroponic root trays?',
      pipIntro:
        'In a closed-loop habitat, crew water and greenhouse water share the same budget—let’s calibrate the split carefully!',
      sceneStatus: 'normal',
      highlightModule: 'water',
      diagnosticHint:
        'A metered drip-recovery loop hydrates roots cleanly while protecting crew drinking reserves.',
      choices: [
        {
          id: 'l2-bio-e2-c1',
          label: 'Metered closed-loop drip irrigation',
          preview: '+10 Food, +6 Water, -6 Energy',
          effects: { food: 10, water: 6, energy: -6 },
          consequence:
            'Precision root-zone tubes deliver exact nutrient drops and return unused runoff to the filter—both drinking reserves and crop beds climb together.',
          pipNote:
            'Textbook hydroponics! Drip delivery uses up to 90% less water than open soil farming.',
          scienceFactIds: ['NASA-HYDROPONICS', 'NASA-ECLSS'],
          isOptimalHint: true,
        },
        {
          id: 'l2-bio-e2-c2',
          label: 'Flood-irrigate all crop trays for rapid growth',
          preview: '+14 Food, -12 Water, -5 Energy',
          effects: { food: 14, water: -12, energy: -5 },
          consequence:
            'The greens surge in size, but flooding the trays drains a huge share of Aster Base’s purified drinking water tank.',
          pipNote:
            'Big salad bowl—just keep a close eye on our Water bar so crew hydration stays safe!',
          scienceFactIds: ['NASA-HYDROPONICS'],
        },
        {
          id: 'l2-bio-e2-c3',
          label: 'Reserve 100% of recycled water for drinking tanks',
          preview: '+12 Water, -7 Food, -3 Energy',
          effects: { water: 12, food: -7, energy: -3 },
          consequence:
            'Drinking tanks reach maximum capacity, while the bio-dome pauses growth and the crew dips into prepackaged rations.',
          pipNote:
            'Crew hydration is rock-solid, though skipping irrigation reduces our fresh harvest.',
          scienceFactIds: ['NASA-ECLSS'],
        },
      ],
    },
    {
      id: 'l2-bio-e3-led-spectrum',
      title: 'LED Spectrum & Solar Power Tuning',
      prompt:
        'Martian sunlight is less than half as bright as Earth’s, so our greenhouse relies on grow lamps. Which lighting profile should we wire to the solar grid?',
      pipIntro:
        'Plants don’t use every color of light equally—tuning our LEDs lets us grow more food with far less electricity!',
      sceneStatus: 'normal',
      highlightModule: 'solar',
      diagnosticHint:
        'Red and blue wavelengths drive photosynthesis efficiently while wasting far less power as excess heat.',
      choices: [
        {
          id: 'l2-bio-e3-c1',
          label: 'Tuned red + blue + soft green NASA Veggie LEDs',
          preview: '+9 Food, +5 Energy, +4 Oxygen',
          effects: { food: 9, energy: 5, oxygen: 4 },
          consequence:
            'Targeted wavelengths match chlorophyll absorption peaks—crops photosynthesize strongly, refresh cabin air, and leave extra solar watts for the battery bank.',
          pipNote:
            'Just like NASA’s Veggie chambers on the ISS! Red and blue LEDs maximize growth per watt, with a touch of green so astronauts can inspect leaf health.',
          scienceFactIds: ['NASA-VEG-04', 'NASA-PLANTS'],
          isOptimalHint: true,
        },
        {
          id: 'l2-bio-e3-c2',
          label: 'Run full-spectrum white floodlights at 100%',
          preview: '+10 Food, -13 Energy, -5 Temperature Control',
          effects: { food: 10, energy: -13, temperature: -5 },
          consequence:
            'Bright white lamps grow crops fast, but heavy electrical load drains solar storage and overheats the dome air loop.',
          pipNote:
            'Full-spectrum bulbs waste lots of power as heat—cooling fans had to work overtime!',
          scienceFactIds: ['NASA-VEG-04'],
        },
        {
          id: 'l2-bio-e3-c3',
          label: 'Rely only on natural Martian window sunlight',
          preview: '+8 Energy, -8 Food',
          effects: { energy: 8, food: -8 },
          consequence:
            'Batteries charge quickly, but Mars’s 43% sunlight intensity leaves seedlings leggy and under-developed.',
          pipNote:
            'Great battery boost, though natural Martian sunlight alone is too dim for high-yield farming.',
          scienceFactIds: ['NASA-PLANTS'],
        },
      ],
    },
    {
      id: 'l2-bio-e4-first-harvest',
      title: 'First Harvest & Replant Cycle',
      prompt:
        'The crops are crisp and ready! How should we harvest and prepare the bio-dome for the next Sol cycle?',
      pipIntro:
        'A great Mars farmer plans tomorrow’s harvest while picking today’s!',
      sceneStatus: 'restored',
      highlightModule: 'greenhouse',
      diagnosticHint:
        'Cut-and-come-again harvesting feeds the crew today while keeping roots alive so oxygen and food production never stop.',
      choices: [
        {
          id: 'l2-bio-e4-c1',
          label: 'Cut-and-come-again partial harvest',
          preview: '+11 Food, +6 Oxygen, -3 Water',
          effects: { food: 11, oxygen: 6, water: -3 },
          consequence:
            'Trimming outer leaves gives the crew a fresh salad feast while living root systems keep regenerating leaves and oxygen for weeks.',
          pipNote:
            'Astronauts on the ISS use this exact "cut-and-come-again" method to stretch fresh harvests!',
          scienceFactIds: ['NASA-VEG-04', 'NASA-PLANTS'],
          isOptimalHint: true,
        },
        {
          id: 'l2-bio-e4-c2',
          label: 'Harvest every plant completely and sterilize trays',
          preview: '+14 Food, -5 Oxygen, -8 Energy',
          effects: { food: 14, oxygen: -5, energy: -8 },
          consequence:
            'You pack away a huge one-time harvest, though empty trays pause greenhouse oxygen output until new seeds sprout.',
          pipNote:
            'Big meal tonight—just remember replanting from scratch leaves a gap in fresh greens.',
          scienceFactIds: ['NASA-PLANTS'],
        },
        {
          id: 'l2-bio-e4-c3',
          label: 'Save extra seeds and store compost biomass',
          preview: '+6 Food, +4 Water, -2 Energy',
          effects: { food: 6, water: 4, energy: -2 },
          consequence:
            'Conservative harvesting builds a reliable seed vault and recycles plant moisture cleanly for future Martian Sols.',
          pipNote:
            'Long-term thinking! Protecting seed stocks keeps future crews resilient.',
          scienceFactIds: ['NASA-HYDROPONICS'],
        },
      ],
    },
  ],
};

export const MISSION_CANYON_ROVER_RESCUE: MissionLevel = {
  id: 'level-canyon-rover-rescue',
  levelNumber: 9,
  title: 'Canyon Rover Rescue',
  difficulty: 'Advanced',
  estimatedMinutes: '15–19 min design target (~6–8 min core path)',
  tagline:
    'Extract a trapped geology rover from a freezing Martian canyon shadow across a 14-minute Earth communication delay.',
  story:
    'A loose slope near a steep Martian canyon rim just slid beneath Aster Base’s autonomous geology rover, wedging its front wheels in fine regolith shadow. Temperatures are plummeting, batteries are dropping, and Earth is 14 light-minutes away—far too slow for live joystick driving. From Aster Base, you must combine onboard AutoNav AI, thermal survival, traction physics, and relay timing to bring the rover home.',
  pipOpening:
    'Emergency beacon from Valles Ridge, Cadet! Our scout rover slipped into a canyon shadow, and Earth is 14 light-minutes away. We have to lead the rescue locally using autonomy and smart power budgeting!',
  pipClosing:
    'Rover is back on the sunlit ridge with its core samples intact! You mastered why Mars explorers rely on onboard autonomy, careful wheel-slip telemetry, and disciplined thermal budgets.',
  learningObjectives: [
    'Understand why 4–20 minute Earth–Mars light delays make real-time joysticking from Earth impossible.',
    'Coordinate onboard rover autonomy (AutoNav) with traction diagnostics and thermal battery limits.',
    'Balance power, heating, and communications bandwidth during an off-nominal surface recovery.',
  ],
  initialResources: {
    oxygen: 74,
    water: 72,
    food: 71,
    energy: 64,
    radiationProtection: 76,
    temperature: 58,
  },
  initialSceneStatus: 'dust',
  activeHighlightResources: ['energy', 'temperature', 'radiationProtection'],
  briefTryNextTime:
    'Compare running onboard AutoNav hazard scans with blind driving—measuring wheel slip and protecting battery warmth first saves far more energy than forcing torque.',
  briefScienceFactIds: ['NASA-AUTONAV', 'NASA-MARS-DELAY', 'NASA-THERMAL'],
  events: [
    {
      id: 'l9-canyon-e1-thermal-triage',
      title: 'Canyon Shadow & Thermal Drop',
      prompt:
        'Shaded by the canyon wall, the rover’s interior temperature plunges (-12 Temperature Control, -8 Energy). Before moving a single wheel, how do you protect its batteries and electronics?',
      pipIntro:
        'Cold lithium batteries lose voltage fast on Mars—if the electronics freeze, we lose the rover before the rescue even starts!',
      sceneStatus: 'dust',
      openingEffects: { temperature: -12, energy: -8 },
      highlightModule: 'rover',
      diagnosticHint:
        'Hibernating non-essential science instruments frees wattage for survival heaters without draining the main pack.',
      choices: [
        {
          id: 'l9-canyon-e1-c1',
          label: 'Sleep science payloads & route power to survival heaters',
          preview: '+14 Temperature Control, +4 Energy',
          effects: { temperature: 14, energy: 4 },
          consequence:
            'Shutting down the laser spectrometer and drill warms the warm electronics box back into the green while preserving battery reserve for extraction.',
          pipNote:
            'Textbook rover triage! Keep the brain and batteries warm first—science can wait until we are out of the shadow.',
          scienceFactIds: ['NASA-THERMAL'],
          isOptimalHint: true,
        },
        {
          id: 'l9-canyon-e1-c2',
          label: 'Spin drive wheels immediately to climb out while warm',
          preview: '-14 Energy, -6 Temperature Control',
          effects: { energy: -14, temperature: -6 },
          consequence:
            'High motor torque spins the wheels in loose Martian dust, digging the front axle deeper and burning precious watts.',
          pipNote:
            'Careful! Just like NASA’s Spirit rover in soft Martian sand, blind wheel spinning digs deeper instead of escaping.',
          scienceFactIds: ['NASA-AUTONAV'],
        },
        {
          id: 'l9-canyon-e1-c3',
          label: 'Run full cabin heaters AND keep all cameras recording',
          preview: '+16 Temperature Control, -13 Energy',
          effects: { temperature: 16, energy: -13 },
          consequence:
            'The rover warms rapidly and streams HD footage, though heavy current draw leaves very little battery margin for the climb.',
          pipNote:
            'Cozy electronics, but watch that Energy gauge—we still need power to climb the ridge!',
          scienceFactIds: ['NASA-THERMAL'],
        },
      ],
    },
    {
      id: 'l9-canyon-e2-light-delay',
      title: '14-Minute Light-Delay Command Strategy',
      prompt:
        'Earth Mission Control offers to help, but a one-way radio signal takes 14 minutes (28 minutes round-trip!). How should we run navigation through the boulder-strewn canyon floor?',
      pipIntro:
        'With a 28-minute round-trip delay to Earth, waiting for manual steering commands one meter at a time would trap the rover past sunset!',
      sceneStatus: 'dust',
      highlightModule: 'communications',
      diagnosticHint:
        'Uploading a bounded waypoint envelope to onboard AutoNav lets the rover dodge rocks locally without waiting 28 minutes per move.',
      choices: [
        {
          id: 'l9-canyon-e2-c1',
          label: 'Upload safe corridor & engage onboard AutoNav AI',
          preview: '+8 Energy, +6 Temperature Control, -4 Radiation Protection',
          effects: { energy: 8, temperature: 6, radiationProtection: -4 },
          consequence:
            'Stereo navigation cameras build a 3D hazard map onboard and chart a gentle switchback around loose scree—just like Perseverance’s Enhanced AutoNav!',
          pipNote:
            'Brilliant autonomy call! Local hazard avoidance beats waiting 28 minutes per steering click.',
          scienceFactIds: ['NASA-AUTONAV', 'NASA-MARS-DELAY'],
          isOptimalHint: true,
        },
        {
          id: 'l9-canyon-e2-c2',
          label: 'Wait for Earth Mission Control to send step-by-step moves',
          preview: '-10 Energy, -10 Temperature Control',
          effects: { energy: -10, temperature: -10 },
          consequence:
            'Every 28-minute round-trip pause leaves the rover sitting in the freezing canyon shadow while heaters slowly drain the battery.',
          pipNote:
            'Earth experts are awesome for big-picture planning, but speed-of-light delays make live driving impossible.',
          scienceFactIds: ['NASA-MARS-DELAY'],
        },
        {
          id: 'l9-canyon-e2-c3',
          label: 'Send a fixed blind drive macro straight uphill',
          preview: '-8 Energy, -6 Radiation Protection',
          effects: { energy: -8, radiationProtection: -6 },
          consequence:
            'The rover clips a sharp basalt ledge and triggers an automatic tilt-safety halt, wasting power before AutoNav takes over.',
          pipNote:
            'Blind macros can’t adapt to shifting canyon rocks—stereo hazard sensing keeps the wheels safe.',
          scienceFactIds: ['NASA-AUTONAV'],
        },
      ],
    },
    {
      id: 'l9-canyon-e3-traction-recovery',
      title: 'Loose Regolith Traction Extraction',
      prompt:
        'Wheel-odometry sensors detect 62% slip on the right-front bogie as the rover nears the slope exit. How do you tune the six-wheel rocker-bogie drive?',
      pipIntro:
        'Mars rovers use a clever six-wheel rocker-bogie suspension—tuning individual wheel torque prevents digging in!',
      sceneStatus: 'dust',
      highlightModule: 'rover',
      diagnosticHint:
        'Low-speed visual odometry with differential torque balances grip across solid bedrock without overheating motors.',
      choices: [
        {
          id: 'l9-canyon-e3-c1',
          label: 'Engage visual odometry + low-gear differential torque',
          preview: '+10 Energy, +7 Temperature Control, -3 Food',
          effects: { energy: 10, temperature: 7, food: -3 },
          consequence:
            'The rover compares camera frames every half-meter to cap wheel slip below 15%, walking its rocker-bogie smoothly onto firm bedrock!',
          pipNote:
            'Nailed it! Visual odometry is the exact trick Curiosity and Perseverance use to climb slippery Martian dunes.',
          scienceFactIds: ['NASA-AUTONAV'],
          isOptimalHint: true,
        },
        {
          id: 'l9-canyon-e3-c2',
          label: 'Lock all six wheels at maximum power burst',
          preview: '-12 Energy, +5 Temperature Control',
          effects: { energy: -12, temperature: 5 },
          consequence:
            'Raw torque pulls the rover forward by two meters, but spikes motor current and drags the battery near caution threshold.',
          pipNote:
            'It moved, but high-current surges are risky when batteries are already cold!',
          scienceFactIds: ['NASA-THERMAL'],
        },
        {
          id: 'l9-canyon-e3-c3',
          label: 'Jettison the sample cache to lighten rover mass',
          preview: '+4 Energy, -8 Oxygen, -4 Water',
          effects: { energy: 4, oxygen: -8, water: -4 },
          consequence:
            'The lighter rover clears the sandy patch easily, but Aster Base loses irreplaceable canyon geology cores needed for water-ice research.',
          pipNote:
            'We saved the rover, though controlled torque would have saved both the rover AND the science samples.',
          scienceFactIds: ['NASA-AUTONAV'],
        },
      ],
    },
    {
      id: 'l9-canyon-e4-ridge-sunlight',
      title: 'Sunlit Ridge Recharge & Relay Uplink',
      prompt:
        'The rover crests the sunlit canyon rim! With an orbital relay passing overhead in 9 minutes, how do you wrap up the rescue?',
      pipIntro:
        'Sunlight on the panels and a relay pass overhead—let’s bring the rover back to full health and archive its findings!',
      sceneStatus: 'restored',
      highlightModule: 'solar',
      diagnosticHint:
        'Tilting toward the Sun to recharge first while sending compressed telemetry secures both rover survival and full canyon data.',
      choices: [
        {
          id: 'l9-canyon-e4-c1',
          label: 'Park on sunward tilt + beam compressed canyon data',
          preview: '+14 Energy, +10 Temperature Control, +4 Radiation Protection',
          effects: { energy: 14, temperature: 10, radiationProtection: 4 },
          consequence:
            'Sunlight floods the solar deck, warming the battery pack to nominal levels while compressed 3D canyon maps stream cleanly to the Mars orbiter!',
          pipNote:
            'Flawless rescue, Cadet! Both the rover and its canyon science returned safely to Aster Base.',
          scienceFactIds: ['NASA-MARS-DELAY', 'NASA-DSN'],
          isOptimalHint: true,
        },
        {
          id: 'l9-canyon-e4-c2',
          label: 'Stream uncompressed 4K video immediately before charging',
          preview: '-9 Energy, +5 Temperature Control',
          effects: { energy: -9, temperature: 5 },
          consequence:
            'The orbiter captures dramatic canyon footage, though running the high-power transmitter before recharging dips the battery back down.',
          pipNote:
            'Awesome video, though topping up solar charge first gives a much safer evening margin.',
          scienceFactIds: ['NASA-DSN'],
        },
        {
          id: 'l9-canyon-e4-c3',
          label: 'Enter deep sleep immediately and skip the relay pass',
          preview: '+16 Energy, +6 Temperature Control',
          effects: { energy: 16, temperature: 6 },
          consequence:
            'The rover recharges to peak battery health overnight, delaying canyon hazard maps until tomorrow’s relay window.',
          pipNote:
            'Safe choice! Protecting the vehicle always comes first when margins are tight.',
          scienceFactIds: ['NASA-THERMAL'],
        },
      ],
    },
  ],
};

export const PACK_4_FACTS: Record<string, ScienceFact> = {
  'NASA-VEG-04': {
    id: 'NASA-VEG-04',
    title: 'NASA Veggie & VEG-04 Space Crop Experiments',
    summary:
      'NASA’s Vegetable Production System (Veggie) on the International Space Station grows fresh leafy crops like mizuna mustard greens and red romaine lettuce using tuned red, blue, and green LEDs and cut-and-come-again harvesting to supplement astronaut nutrition.',
    sourceLabel: 'NASA — Growing Plants in Space (Veggie)',
    url: 'https://www.nasa.gov/exploration-research-and-technology/growing-plants-in-space/',
    simulationDisclaimer: SIMULATION_DISCLAIMER,
  },
  'NASA-HYDROPONICS': {
    id: 'NASA-HYDROPONICS',
    title: 'Closed-Loop Hydroponics & Water Conservation',
    summary:
      'Hydroponic and aeroponic growth systems deliver metered water and nutrients directly to plant roots while condensing dehumidifiers recapture transpired moisture—drastically reducing water loss in closed space habitats.',
    sourceLabel: 'NASA — Space Crop Production Research',
    url: 'https://science.nasa.gov/biological-physical/programs/space-biology/',
    simulationDisclaimer: SIMULATION_DISCLAIMER,
  },
  'NASA-AUTONAV': {
    id: 'NASA-AUTONAV',
    title: 'Perseverance Enhanced AutoNav & Visual Odometry',
    summary:
      'NASA’s Perseverance rover uses Enhanced AutoNav—an onboard computer vision system that builds 3D terrain maps while driving—and visual odometry to measure wheel slip and avoid rocks without waiting for human commands from Earth.',
    sourceLabel: 'NASA Mars 2020 — Perseverance Surface Operations & AutoNav',
    url: 'https://science.nasa.gov/mission/mars-2020-perseverance/',
    simulationDisclaimer: SIMULATION_DISCLAIMER,
  },
  'NASA-MARS-DELAY': {
    id: 'NASA-MARS-DELAY',
    title: 'Earth–Mars Speed-of-Light Communication Delay',
    summary:
      'Even at the speed of light, radio signals take between 4 and 20 minutes one way to travel between Earth and Mars depending on planetary positions—meaning rovers and habitats must handle urgent hazards autonomously.',
    sourceLabel: 'NASA/JPL — Communicating With Mars',
    url: 'https://www.jpl.nasa.gov/news/how-an-atomic-clock-will-get-humans-to-mars-on-time/',
    simulationDisclaimer: SIMULATION_DISCLAIMER,
  },
};
