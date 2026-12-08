import type { MissionLevel, ScienceFact } from '../game/types';

const SIMULATION_DISCLAIMER =
  'In-game resource bars (0–100) are normalized educational indicators designed to show cause and effect, not physical measurements in kilograms or Celsius.';

// =========================================================================
// PACK 1 — TRAINING SIMULATIONS FROM ASTER BASE
// =========================================================================

export const PACK_1: MissionLevel[] = [
  // -----------------------------------------------------------------------
  // MISSION A — THE SILENT KILLER: DUST (level 5)
  // -----------------------------------------------------------------------
  {
    id: 'level-5-silent-dust',
    levelNumber: 5,
    title: 'The Silent Killer: Dust',
    difficulty: 'Intermediate',
    estimatedMinutes: '12–15 min design target (~5–8 min core path)',
    tagline:
      'A Mars rover is losing power bit by bit. Read the telemetry like a detective before the batteries die.',
    story:
      'This training simulation puts you at Aster Base as a remote rover operator. A science rover exploring a crater rim two hundred kilometers away is reporting a slow, steady drop in power output. Nothing is obviously broken, and the sky looks calm from the base, but the numbers keep sliding downhill. You will analyze weather data, dust opacity, sunlight readings, and power telemetry to find the real cause before the rover goes silent.',
    pipOpening:
      'Morning, Cadet! Our scout rover is losing power and it does not know why yet. Dust, dim sunlight, or a broken part? Let’s follow the data and find out!',
    pipClosing:
      'Excellent detective work! You used real telemetry, measured dust opacity, and tested your hypothesis before acting. That is exactly how engineers save real spacecraft.',
    learningObjectives: [
      'Predict solar power degradation from telemetry trends instead of guessing from a single reading.',
      'Learn how atmospheric dust opacity (tau) blocks sunlight and slowly starves solar-powered rovers.',
      'Practice the hypothesis cycle: observe an anomaly, gather data, test an idea, then act on the evidence.',
    ],
    initialResources: {
      oxygen: 75,
      water: 74,
      food: 72,
      energy: 68,
      radiationProtection: 78,
      temperature: 71,
    },
    initialSceneStatus: 'dust',
    activeHighlightResources: ['energy', 'water', 'temperature'],
    briefTryNextTime:
      'Try tracing the power curve back to its start point, and compare measuring dust opacity with jumping straight to a repair.',
    briefScienceFactIds: ['NASA-OPPORTUNITY-DUST', 'NASA-INSIGHT-DUST', 'NASA-DUST'],
    events: [
      {
        id: 'l5-e1-anomaly',
        title: 'A Slow Power Slide',
        prompt:
          'The rover’s morning report shows battery charge has slipped again, the eighth day in a row of decline. Do you treat it as a fluke, a fault, or something in the air? Your next step shapes the whole investigation.',
        pipIntro:
          'Every morning the power line dips a little lower. One reading can lie, but a trend over many days usually tells the truth!',
        sceneStatus: 'dust',
        openingEffects: { energy: -8 },
        highlightModule: 'rover',
        diagnosticHint:
          'Plotting the full trend costs a little battery time, but guessing wrong later costs far more.',
        choices: [
          {
            id: 'l5-e1-c1',
            label: 'Download full power history',
            preview: '-3 Energy',
            effects: { energy: -3 },
            consequence:
              'You pull eight days of power telemetry and the chart shows a smooth, steady decline that tracks the daylight hours. A smooth curve points away from a sudden broken part and toward something slowly blocking the sun.',
            pipNote:
              'Nice start! A smooth downhill curve is the fingerprint of a slow problem, like dust piling up.',
            scienceFactIds: ['NASA-OPPORTUNITY-DUST'],
            isOptimalHint: true,
          },
          {
            id: 'l5-e1-c2',
            label: 'Reboot the rover computer',
            preview: '-6 Energy, -4 Temperature Control',
            effects: { energy: -6, temperature: -4 },
            consequence:
              'The rover restarts, spends a long dark hour offline, and the power curve looks exactly the same afterward. You burned battery without learning anything new.',
            pipNote:
              'Reboots fix glitches, but a glitch does not repeat itself for eight days straight.',
            scienceFactIds: ['NASA-INSIGHT-DUST'],
          },
          {
            id: 'l5-e1-c3',
            label: 'Ignore it for one more sol',
            preview: '-8 Energy',
            effects: { energy: -8 },
            consequence:
              'You wait a full Martian day and the batteries drop even further, shrinking your options for tomorrow. The trend confirms the problem is real and ongoing.',
            pipNote:
              'Waiting gave us one more data point, but it also cost us precious battery power.',
            scienceFactIds: ['NASA-DUST'],
          },
        ],
      },
      {
        id: 'l5-e2-gather-data',
        title: 'Measure the Sky',
        prompt:
          'The rover has a small sky camera and weather station. To tell dust from a technical fault, which measurement will settle the question? Base control is watching your pick.',
        pipIntro:
          'Time to gather evidence! Scientists measure dust in the air with a number called tau. The higher the tau, the murkier the sky.',
        sceneStatus: 'dust',
        highlightModule: 'rover',
        diagnosticHint:
          'The camera directly measures how much light the atmosphere blocks, which is the exact thing we suspect.',
        choices: [
          {
            id: 'l5-e2-c1',
            label: 'Measure dust opacity (tau)',
            preview: '-2 Energy',
            effects: { energy: -2 },
            consequence:
              'The sky camera images the sun and computes an opacity of 0.9, far above the clear-sky value of 0.3. Sunlight on the panels is down by more than half, matching the power curve almost perfectly.',
            pipNote:
              'Bingo! A tau of 0.9 means the sky is thick with dust, and that dust is stealing our sunlight.',
            scienceFactIds: ['NASA-INSIGHT-DUST', 'NASA-DUST'],
            isOptimalHint: true,
          },
          {
            id: 'l5-e2-c2',
            label: 'Check only the wind sensor',
            preview: '-3 Energy, -2 Temperature Control',
            effects: { energy: -3, temperature: -3 },
            consequence:
              'Wind speed reads calm, which is interesting, but calm air neither proves nor disproves dust already sitting on the panels. You still do not know the cause, and the heaters cycled while you waited.',
            pipNote:
              'Calm wind is a clue, but it does not tell us how dusty the sky or the panels are.',
            scienceFactIds: ['NASA-DUST'],
          },
          {
            id: 'l5-e2-c3',
            label: 'Test the drive motors',
            preview: '-7 Energy',
            effects: { energy: -7 },
            consequence:
              'You run a motor diagnostic and the wheels respond perfectly, ruling out a mechanical fault but draining battery fast. You are halfway to the answer with much less power to act on it.',
            pipNote:
              'Good elimination step, but motors were never the top suspect for a smooth power slide.',
            scienceFactIds: ['NASA-INSIGHT-DUST'],
          },
        ],
      },
      {
        id: 'l5-e3-test-hypothesis',
        title: 'Dust on Panels or in the Sky?',
        prompt:
          'High tau proves dust is in the atmosphere, but is the power loss also dust settled onto the panels themselves? Design a small test before committing to a fix.',
        pipIntro:
          'Here is the tricky part: dust can float in the sky and sit on the panels. A clever small test tells the two apart!',
        sceneStatus: 'dust',
        highlightModule: 'solar',
        diagnosticHint:
          'Cleaning one small panel strip and watching its output jump separates panel dust from a dim sky.',
        choices: [
          {
            id: 'l5-e3-c1',
            label: 'Spot-clean one panel strip',
            preview: '+5 Energy, -6 Water',
            effects: { energy: 5, water: -6 },
            consequence:
              'The rover vibrates a small brush across one strip of solar cells and its output jumps by a quarter while the tau reading stays high. Hypothesis confirmed: dust is both in the sky and on the panels, so a full cleaning will pay off.',
            pipNote:
              'Textbook hypothesis testing! One cleaned strip rising proves the panels themselves are dusty.',
            scienceFactIds: ['NASA-OPPORTUNITY-DUST', 'NASA-INSIGHT-DUST'],
            isOptimalHint: true,
          },
          {
            id: 'l5-e3-c2',
            label: 'Reroute all power to batteries',
            preview: '+9 Energy, -8 Temperature Control',
            effects: { energy: 9, temperature: -8 },
            consequence:
              'You shut down every science instrument to trickle-charge the batteries. Power climbs, but the rover freezes overnight with no heat margin and no science done, and the dust problem remains unfixed.',
            pipNote:
              'Rerouting power buys time, but it never fixes the reason the power was leaking away.',
            scienceFactIds: ['NASA-DUST'],
          },
          {
            id: 'l5-e3-c3',
            label: 'Declare a technical fault and stop driving',
            preview: '-5 Energy, -4 Food',
            effects: { energy: -5, food: -4 },
            consequence:
              'You file a fault report and park the rover, but the evidence points to dust, not a broken part. Mission control sends the wrong spare parts, wasting days while the panels dim further.',
            pipNote:
              'Always let the data pick the conclusion. Our data pointed at dust, not a fault!',
            scienceFactIds: ['NASA-OPPORTUNITY-DUST'],
          },
        ],
      },
      {
        id: 'l5-e4-act',
        title: 'Clean, Conserve, or Sleep',
        prompt:
          'The hypothesis is confirmed and the sky is slowly clearing. You have enough power for one major action. How do you bring the rover back to full strength?',
        pipIntro:
          'Decision time, Cadet! Clean the panels, ration the power, or let the rover sleep until the sky clears?',
        sceneStatus: 'dust',
        highlightModule: 'solar',
        diagnosticHint:
          'Cleaning the panels attacks the root cause now, while safe mode waits out the sky at the cost of lost science days.',
        choices: [
          {
            id: 'l5-e4-c1',
            label: 'Full dust-clearing cleaning',
            preview: '+12 Energy, -8 Water',
            effects: { energy: 12, water: -8 },
            consequence:
              'The rover spends water from its supply tank misting the panels and lets the thin wind carry the mud away. Power output climbs back near its pre-dust level and science resumes the next sol.',
            pipNote:
              'Root cause solved! Clean panels plus a clearing sky means the power curve turns uphill again.',
            scienceFactIds: ['NASA-OPPORTUNITY-DUST', 'NASA-INSIGHT-DUST'],
            isOptimalHint: true,
          },
          {
            id: 'l5-e4-c2',
            label: 'Enter safe mode and wait',
            preview: '+6 Energy, -6 Food',
            effects: { energy: 6, food: -6 },
            consequence:
              'The rover sleeps through the dusty weeks, barely charging each day. It survives, but three weeks of science data are lost and the team eats through stored rations waiting for results.',
            pipNote:
              'Waiting can work, but Opportunity taught us that a long dusty sky can outlast any battery.',
            scienceFactIds: ['NASA-OPPORTUNITY-DUST', 'NASA-DUST'],
          },
          {
            id: 'l5-e4-c3',
            label: 'Reroute habitat backup power',
            preview: '+10 Energy, -9 Oxygen, -5 Water',
            effects: { energy: 10, oxygen: -9, water: -5 },
            consequence:
              'You beam emergency power to the rover from the base, but beaming energy across two hundred kilometers is wasteful and the habitat oxygen recyclers slow down while the link is open.',
            pipNote:
              'We saved the rover but taxed our own base. Next time, fix the rover where it stands!',
            scienceFactIds: ['NASA-DUST'],
          },
        ],
      },
    ],
  },

  // -----------------------------------------------------------------------
  // MISSION B — THE INVISIBLE STORM (level 6)
  // -----------------------------------------------------------------------
  {
    id: 'level-6-invisible-storm',
    levelNumber: 6,
    title: 'The Invisible Storm',
    difficulty: 'Intermediate',
    estimatedMinutes: '12–15 min design target (~5–8 min core path)',
    tagline:
      'A storm is coming that you cannot see with your eyes. Only the sensors can warn you.',
    story:
      'This training simulation places you in mission control at Aster Base, monitoring the space between the Sun and Mars. A solar flare has erupted on the far side of the Sun, and a cloud of charged particles may be racing toward the planet. Nothing in the pink sky looks different, but sensor feeds are lighting up. You will read solar wind speed, magnetic field, particle counts, and flare class to decide when, or whether, to send the base into Safe Mode.',
    pipOpening:
      'Alert, Cadet! The Sun threw a tantrum, and a cloud you cannot see may be heading our way. Our instruments can see it, though. Let’s read the data!',
    pipClosing:
      'Sharp work! You trusted multiple sensors, resolved a data conflict, classified the storm, and timed Safe Mode just right. That is real space weather forecasting.',
    learningObjectives: [
      'Classify solar storm severity from flare class, solar wind speed, and particle counts instead of guesswork.',
      'Understand why one disagreeing sensor should be checked against the majority before it changes your decision.',
      'Learn how machine learning models that forecast space weather help crews pick the right Safe Mode timing.',
    ],
    initialResources: {
      oxygen: 76,
      water: 73,
      food: 74,
      energy: 70,
      radiationProtection: 75,
      temperature: 72,
    },
    initialSceneStatus: 'normal',
    activeHighlightResources: ['energy', 'radiationProtection', 'oxygen'],
    briefTryNextTime:
      'Compare entering Safe Mode at the first warning with waiting for particle counts to confirm the cloud. Timing is everything.',
    briefScienceFactIds: ['NASA-DONKI', 'NASA-SOLAR-PROTONS', 'NASA-SAFE-MODE', 'NASA-RADIATION'],
    events: [
      {
        id: 'l6-e1-warning',
        title: 'A Flash on the Sun',
        prompt:
          'A flare detector registers a bright X-ray flash on the Sun, and the particle monitors start climbing. The storm itself is invisible, so what do you check first? Your first read decides what the base prepares for.',
        pipIntro:
          'Space weather starts with the Sun! A flare is a sudden explosion of light, and sometimes it throws particles our way.',
        sceneStatus: 'normal',
        highlightModule: 'communications',
        diagnosticHint:
          'Cross-checking several independent sensors costs a little power, but acting on one number risks a big mistake.',
        choices: [
          {
            id: 'l6-e1-c1',
            label: 'Cross-check every sensor',
            preview: '-4 Energy',
            effects: { energy: -4 },
            consequence:
              'You line up solar wind speed, magnetic field direction, particle counts, and flare class in one dashboard. The flare reads as an M-class event with a particle cloud likely, giving you a clear picture to plan from.',
            pipNote:
              'Perfect first move! Multiple sensors agreeing is how we know a storm is real.',
            scienceFactIds: ['NASA-DONKI', 'NASA-SOLAR-PROTONS'],
            isOptimalHint: true,
          },
          {
            id: 'l6-e1-c2',
            label: 'Trust the single flare alarm',
            preview: '-3 Energy, -4 Radiation Protection',
            effects: { energy: -3, radiationProtection: -4 },
            consequence:
              'You sound the alarm on one reading alone. The base scrambles into a half-ready state, and when the first rough particle readings wobble, everyone is confused about whether the danger is real.',
            pipNote:
              'One alarm is a reason to look closer, not a reason to panic. More sensors, please!',
            scienceFactIds: ['NASA-SOLAR-PROTONS'],
          },
          {
            id: 'l6-e1-c3',
            label: 'Do nothing until the sky looks bad',
            preview: '-5 Radiation Protection',
            effects: { radiationProtection: -5 },
            consequence:
              'The Martian sky stays perfectly calm to the eye while invisible particles already slip past the sensors. By waiting for something visible, you let the first radiation dose arrive unannounced.',
            pipNote:
              'Remember, Cadet: the most dangerous part of this storm is the part our eyes will never see.',
            scienceFactIds: ['NASA-RADIATION', 'NASA-SOLAR-PROTONS'],
          },
        ],
      },
      {
        id: 'l6-e2-conflict',
        title: 'One Sensor Disagrees',
        prompt:
          'Three instruments say a particle cloud is inbound, but the older magnetic field probe reads all clear and says the cloud will miss Mars. Do you follow the majority, the maverick, or stall?',
        pipIntro:
          'Data conflict! Three instruments versus one. Real engineers face this all the time, and there is a smart way through it.',
        sceneStatus: 'normal',
        highlightModule: 'communications',
        diagnosticHint:
          'A lone aging sensor is more likely wrong than three agreeing modern ones, but verifying it cheaply settles the doubt.',
        choices: [
          {
            id: 'l6-e2-c1',
            label: 'Verify, then trust the majority',
            preview: '-3 Energy, -2 Radiation Protection',
            effects: { energy: -3, radiationProtection: -2 },
            consequence:
              'You run a quick calibration check on the old probe and find its magnetometer drifted off zero. Corrected, it now agrees with the other three. The cloud is confirmed inbound, and you lost only minutes.',
            pipNote:
              'That is the scientific way! Check the odd sensor out, then side with the verified majority.',
            scienceFactIds: ['NASA-DONKI'],
            isOptimalHint: true,
          },
          {
            id: 'l6-e2-c2',
            label: 'Trust the lone clear reading',
            preview: '-9 Radiation Protection, -4 Energy',
            effects: { radiationProtection: -9, energy: -4 },
            consequence:
              'You stand down the alert based on one faulty sensor, and the base keeps its thin shielding configuration as the cloud arrives early. Particle detectors suddenly spike into the red.',
            pipNote:
              'Ouch! One drifted sensor tricked us. Three-against-one should have pointed the other way.',
            scienceFactIds: ['NASA-RADIATION'],
          },
          {
            id: 'l6-e2-c3',
            label: 'Argue about it all day',
            preview: '-6 Energy, -5 Radiation Protection',
            effects: { energy: -6, radiationProtection: -5 },
            consequence:
              'The team debates for hours with no verification test run. The clock runs out on cheap preparation, and the cloud now arrives in under a day with the base still exposed.',
            pipNote:
              'Debates do not fix sensors. A quick calibration check would have settled this in minutes!',
            scienceFactIds: ['NASA-DONKI', 'NASA-SOLAR-PROTONS'],
          },
        ],
      },
      {
        id: 'l6-e3-classify',
        title: 'How Bad Is It?',
        prompt:
          'With the cloud confirmed, the numbers are in: solar wind at 900 kilometers per second, an X1.8 flare, and proton counts climbing fast. How severe is this storm, and what does the base prepare for?',
        pipIntro:
          'Classify the storm, Cadet! Flares come in classes A, B, C, M, and X, and X is the strongest of all.',
        sceneStatus: 'radiation_alert',
        highlightModule: 'habitat',
        diagnosticHint:
          'A strong X-class storm means radiation risk for people, not just electronics, so preparations must protect both.',
        choices: [
          {
            id: 'l6-e3-c1',
            label: 'Classify as severe and prepare shelter',
            preview: '-5 Energy, +4 Radiation Protection',
            effects: { energy: -5, radiationProtection: 4 },
            consequence:
              'You log the storm as a severe event and pre-stage water walls and regolith bags around the crew shelter. The base is as ready as it can be before the cloud arrives, with supplies positioned inside the shielded core.',
            pipNote:
              'Severe it is! Pre-staging the shelter while power is still plentiful is exactly right.',
            scienceFactIds: ['NASA-SOLAR-PROTONS', 'NASA-RADIATION'],
            isOptimalHint: true,
          },
          {
            id: 'l6-e3-c2',
            label: 'Call it a minor storm',
            preview: '-8 Radiation Protection',
            effects: { radiationProtection: -8 },
            consequence:
              'You log the event as a minor C-class equivalent and keep the crew on normal duty. When the proton counts hit severe levels, there is no time to move supplies, and the crew shelters in a poorly stocked room.',
            pipNote:
              'The flare class said X, not C! Reading the numbers honestly is half the job.',
            scienceFactIds: ['NASA-SOLAR-PROTONS'],
          },
          {
            id: 'l6-e3-c3',
            label: 'Classify by feel, no preparation',
            preview: '-4 Energy, -6 Radiation Protection',
            effects: { energy: -4, radiationProtection: -6 },
            consequence:
              'You skip the classification checklist entirely and guess the storm will be moderate. The guess is wrong, the shelter is unprepared, and the crew absorbs avoidable radiation while scrambling.',
            pipNote:
              'In space weather, feelings are not data. The checklist exists for exactly this moment.',
            scienceFactIds: ['NASA-DONKI', 'NASA-RADIATION'],
          },
        ],
      },
      {
        id: 'l6-e4-timing',
        title: 'When to Go Dark',
        prompt:
          'The particle cloud is hours away. Enter Safe Mode too early and you waste a day of power and science. Too late, and radiation fries systems and crew. When do you pull the switch?',
        pipIntro:
          'Safe Mode shuts down and shields our electronics and crew. Timing is the final test of this mission!',
        sceneStatus: 'radiation_alert',
        highlightModule: 'habitat',
        diagnosticHint:
          'Entering Safe Mode as the proton counts begin their sharp rise protects everything without wasting a full day of power.',
        choices: [
          {
            id: 'l6-e4-c1',
            label: 'Enter Safe Mode as counts rise',
            preview: '-8 Energy, +10 Radiation Protection, -4 Oxygen, -5 Temperature Control',
            effects: {
              energy: -8,
              radiationProtection: 10,
              oxygen: -4,
              temperature: -5,
            },
            consequence:
              'You wait for the proton curve to bend sharply upward, then send the base dark. Systems power down behind shielding, the crew huddles safely, and the storm washes over with no damage. Power returns the next day with only a short outage.',
            pipNote:
              'Textbook timing! Not one hour too early, not one hour too late. The crew is safe!',
            scienceFactIds: ['NASA-SAFE-MODE', 'NASA-RADIATION', 'NASA-SOLAR-PROTONS'],
            isOptimalHint: true,
          },
          {
            id: 'l6-e4-c2',
            label: 'Safe Mode immediately, a day early',
            preview: '-14 Energy, +6 Radiation Protection, -4 Food',
            effects: { energy: -14, radiationProtection: 6, food: -4 },
            consequence:
              'The base goes dark a full day before the cloud arrives. Everyone is safe, but a whole day of power, greenhouse light, and science is wasted, and the crew eats cold rations for nothing.',
            pipNote:
              'Safe, but expensive! Waiting for the proton rise would have saved a day of power.',
            scienceFactIds: ['NASA-SAFE-MODE'],
          },
          {
            id: 'l6-e4-c3',
            label: 'Ride it out, stay powered',
            preview: '-12 Radiation Protection, -9 Energy',
            effects: { radiationProtection: -12, energy: -9 },
            consequence:
              'The base stays fully powered as the cloud hits. High-energy particles scramble two computer modules and the radiation dose climbs past safe limits before the crew reaches the shelter.',
            pipNote:
              'Too late! The storm was invisible to our eyes, but the sensors warned us in time. We should have listened.',
            scienceFactIds: ['NASA-RADIATION', 'NASA-SOLAR-PROTONS'],
          },
        ],
      },
    ],
  },
];

// =========================================================================
// PACK 1 SCIENCE FACTS
// =========================================================================

export const PACK_1_FACTS: Record<string, ScienceFact> = {
  'NASA-OPPORTUNITY-DUST': {
    id: 'NASA-OPPORTUNITY-DUST',
    title: 'Opportunity: The Rover That Lost the Sun',
    summary:
      'NASA’s Opportunity rover ran on solar power for over 14 years until a global dust storm in 2018 covered its panels and blotted out the sky. The rover sent its last message in June 2018, and NASA declared the mission over after months of trying to wake it. The storm showed that gradual dust buildup can defeat even the hardiest solar-powered spacecraft.',
    sourceLabel: 'NASA Press Release — Farewell to the Opportunity Rover',
    url: 'https://www.nasa.gov/press-release/nasa-prepares-to-say-farewell-to-opportunity-rover/',
    simulationDisclaimer: SIMULATION_DISCLAIMER,
  },
  'NASA-INSIGHT-DUST': {
    id: 'NASA-INSIGHT-DUST',
    title: 'InSight and the Power of Dusty Panels',
    summary:
      'NASA’s InSight lander measured marsquakes on Mars while relying on solar panels that slowly collected dust. As dust built up, power dropped until the lander could no longer communicate, ending the mission in December 2022. Engineers tracked the decline in daily power telemetry, exactly like the trend analysis in this mission.',
    sourceLabel: 'NASA JPL — InSight Lander Concludes Its Mission',
    url: 'https://www.jpl.nasa.gov/news/nasas-insight-lander-goes-silent-concluding-its-history-making-mission/',
    simulationDisclaimer: SIMULATION_DISCLAIMER,
  },
  'NASA-DONKI': {
    id: 'NASA-DONKI',
    title: 'DONKI: A Database of Space Weather Events',
    summary:
      'NASA’s DONKI system (Database Of Notifications, Knowledge, and Information) collects and shares space weather events like solar flares, coronal mass ejections, and geomagnetic storms. Scientists and forecasters use it to see when a solar eruption might send particles toward Earth or other planets. It is a real example of organizing many sensor readings into one clear picture.',
    sourceLabel: 'NASA CCMC — DONKI Space Weather Database',
    url: 'https://ccmc.gsfc.nasa.gov/tools/DONKI/',
    simulationDisclaimer: SIMULATION_DISCLAIMER,
  },
  'NASA-SOLAR-PROTONS': {
    id: 'NASA-SOLAR-PROTONS',
    title: 'Solar Flares and Energetic Particles',
    summary:
      'Solar flares are sudden bursts of light and radiation from the Sun, ranked by class A, B, C, M, and X, with X the strongest. The most powerful flares can accelerate protons and other charged particles to nearly the speed of light, creating solar energetic particle storms that threaten astronauts and spacecraft electronics far from Earth’s protective shield.',
    sourceLabel: 'NASA Sun Science — Solar Flares and Space Weather',
    url: 'https://science.nasa.gov/sun/',
    simulationDisclaimer: SIMULATION_DISCLAIMER,
  },
  'NASA-SAFE-MODE': {
    id: 'NASA-SAFE-MODE',
    title: 'Safe Mode: How Spacecraft Protect Themselves',
    summary:
      'When a NASA spacecraft senses danger, such as a radiation storm or a computer fault, it can enter safe mode. In safe mode the craft points its solar panels toward the sun, keeps only essential systems running, and waits for instructions from engineers. Real missions, including solar-observing probes, have used safe mode to survive solar storms and hardware glitches.',
    sourceLabel: 'NASA Science — Parker Solar Probe Mission',
    url: 'https://science.nasa.gov/mission/parker-solar-probe/',
    simulationDisclaimer: SIMULATION_DISCLAIMER,
  },
  'NASA-SOLAR-WIND-FORECAST': {
    id: 'NASA-SOLAR-WIND-FORECAST',
    title: 'Forecasting the Solar Wind',
    summary:
      'The solar wind is a constant stream of charged particles flowing from the Sun, and its speed and magnetic field are measured by spacecraft between the Sun and the planets. NASA researchers use this stream of measurements, and machine learning models trained on it, to predict when a solar disturbance will arrive. Good forecasts give crews hours of warning to shelter before the particles hit.',
    sourceLabel: 'NASA Heliophysics — Studying the Sun-Earth Connection',
    url: 'https://science.nasa.gov/heliophysics/',
    simulationDisclaimer: SIMULATION_DISCLAIMER,
  },
};
