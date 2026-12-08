import type { MissionLevel, ScienceFact } from '../game/types';

const SIMULATION_DISCLAIMER =
  'In-game resource bars (0–100) are normalized educational indicators designed to show cause and effect, not physical measurements in kilograms or Celsius.';

// =========================================================================
// LEVEL 7 — THE HIDDEN ICE (Intermediate)
// Lunar south pole water-ice prospecting, run remotely from Aster Base
// =========================================================================
const level7: MissionLevel = {
  id: 'level-7-hidden-ice',
  levelNumber: 7,
  title: 'The Hidden Ice',
  difficulty: 'Intermediate',
  estimatedMinutes: '12–16 min design target (~5–7 min core path)',
  tagline: 'Hunt for water ice in the Moon\u2019s coldest, darkest craters without wasting energy.',
  story:
    'PIP has news from lunar orbit: three candidate sites near the Moon\u2019s south pole may hide water ice inside permanently shadowed craters. In this Aster Base training simulation, you remotely operate survey rovers and drilling gear on the Moon while you stay safe on Mars, so every command you send must be planned carefully. Temperature, terrain, sunlight, and hydrogen abundance all point in slightly different directions, and it is your job to weigh them. Choose wisely, and the simulation will show how future explorers could drink water that is billions of years old.',
  pipOpening:
    'Welcome to lunar remote ops, Cadet! Somewhere in those dark polar craters, ice is hiding. Sensors first, drills second, that is the explorer\u2019s way!',
  pipClosing:
    'Ice confirmed, Cadet! You just proved that reading every sensor before drilling is how prospectors find frozen treasure without burning energy.',
  learningObjectives: [
    'Understand why permanently shadowed regions near the lunar south pole can trap water ice.',
    'Compare temperature, neutron spectrometer, terrain, and illumination data to score landing-site suitability.',
    'Practice landing-site suitability prediction: ranking candidate sites by weighing several data sources at once.',
  ],
  initialResources: {
    oxygen: 74,
    water: 71,
    food: 68,
    energy: 78,
    radiationProtection: 80,
    temperature: 73,
  },
  initialSceneStatus: 'normal',
  activeHighlightResources: ['water', 'energy', 'temperature'],
  briefTryNextTime:
    'Try weighing all four datasets together next time. Choosing a site from a single clue, like temperature alone, sends the rover to places that are cold but empty of ice.',
  briefScienceFactIds: ['NASA-LRO-PSR', 'NASA-LUNAR-ICE'],
  events: [
    {
      id: 'l7-e1-site-dossiers',
      title: 'Candidate Site Dossiers Arrive',
      prompt:
        'Orbital relay just delivered dossiers for three candidate sites near the lunar south pole: Ridge Flank, Midnight Hollow, and Polar Bench. Each dossier lists temperature, terrain slope, hours of sunlight, and hydrogen abundance. How do you start your analysis?',
      pipIntro:
        'Four clues per site, Cadet! Real prospectors never trust just one. Cross-checking all the data is how a smart site-shortlist gets built.',
      sceneStatus: 'normal',
      openingEffects: { energy: -3 },
      highlightModule: 'communications',
      diagnosticHint:
        'Sites that look best on one measurement, like extreme cold, are often poor on another, like slope or access.',
      choices: [
        {
          id: 'l7-e1-c1',
          label: 'Cross-check all four datasets in a comparison table',
          preview: '-4 Energy',
          effects: { energy: -4 },
          consequence:
            'Your table shows Ridge Flank has moderate ice signs plus easy terrain, while Midnight Hollow is colder but steep and pitch black. The shortlist now reflects every clue, not just one.',
          pipNote:
            'Beautiful detective work! With four clues compared side by side, no site can trick us with a single shiny number.',
          scienceFactIds: ['NASA-LRO-PSR'],
          isOptimalHint: true,
        },
        {
          id: 'l7-e1-c2',
          label: 'Study only the temperature maps',
          preview: '-2 Energy',
          effects: { energy: -2 },
          consequence:
            'The temperature maps crown Midnight Hollow as the coldest site, which suggests ice. However, without checking slope or sunlight you do not yet know if a rover can even reach or survive there.',
          pipNote:
            'Cold is a strong clue, but it is only one of four! Let\u2019s peek at the other data before we pack the drill.',
          scienceFactIds: ['NASA-LRO-PSR'],
        },
        {
          id: 'l7-e1-c3',
          label: 'Send the survey rover straight to the sunniest rim',
          preview: '-7 Energy, -2 Radiation Protection',
          effects: { energy: -7, radiationProtection: -2 },
          consequence:
            'The rover drives a long sunlit loop around Polar Bench, burning battery and extra shielding against the unobstructed polar sun. The sunny rim turns out to be warm, which is bad news for ice.',
          pipNote:
            'Sunlight is great for solar panels but terrible for ice, Cadet. Ice hunters look where the Sun never shines.',
          scienceFactIds: ['NASA-LUNAR-ICE'],
        },
      ],
    },
    {
      id: 'l7-e2-neutron-data',
      title: 'Neutron Spectrometer Confusion',
      prompt:
        'Neutron spectrometer readings are in. Hydrogen abundance is high at Midnight Hollow but only medium at Ridge Flank, and the instrument\u2019s resolution is coarse, so the signal could be ice or could be hydrated soil. What do you do?',
      pipIntro:
        'Hydroronium readings incoming! Hydrogen might mean water, Cadet, but one pass is not proof. Good scientists confirm before they dig.',
      sceneStatus: 'normal',
      openingEffects: { energy: -2 },
      highlightModule: 'rover',
      diagnosticHint:
        'Extra observation passes cost energy but sharply reduce the risk of drilling in the wrong spot.',
      choices: [
        {
          id: 'l7-e2-c1',
          label: 'Request extra orbital passes to sharpen the hydrogen map',
          preview: '-5 Energy, +3 Water',
          effects: { energy: -5, water: 3 },
          consequence:
            'Two more passes sharpen the map and reveal a strong hydrogen signature on Ridge Flank\u2019s shadowed slope. The simulation logs a confirmed ice target for the follow-up drill, boosting your water prospect.',
          pipNote:
            'Confirmed signal, Cadet! That is the difference between a guess and a measurement. Ridge Flank just earned its drill.',
          scienceFactIds: ['NASA-LRO-PSR', 'NASA-LUNAR-ICE'],
          isOptimalHint: true,
        },
        {
          id: 'l7-e2-c2',
          label: 'Trust the single low pass',
          preview: '-3 Energy, -3 Radiation Protection',
          effects: { energy: -3, radiationProtection: -3 },
          consequence:
            'The single pass points at Midnight Hollow, so you commit plans there without extra coverage. The coarse resolution leaves real doubt about whether the hydrogen is ice or just locked-up soil minerals.',
          pipNote:
            'One measurement is a whisper, Cadet. Extra passes turn a whisper into a fact we can act on.',
          scienceFactIds: ['NASA-LRO-PSR'],
        },
        {
          id: 'l7-e2-c3',
          label: 'Skip confirmation and drill where hydrogen looks highest',
          preview: '-6 Energy, -2 Water',
          effects: { energy: -6, water: -2 },
          consequence:
            'The drill bites into Midnight Hollow\u2019s floor and finds dry, blocky regolith, wasting a full drill cycle. The coarse hydrogen signal was spread-out hydrated soil, not a buried ice lens.',
          pipNote:
            'Ouch, dry hole! Drilling on unconfirmed data costs a whole drill cycle. Measurement first, digging second.',
          scienceFactIds: ['NASA-LUNAR-ICE'],
        },
      ],
    },
    {
      id: 'l7-e3-terrain-vs-sunlight',
      title: 'Terrain versus Illumination',
      prompt:
        'With the hydrogen map sharpened, you must weigh the risks. Midnight Hollow\u2019s floor is a 25-degree slope in permanent darkness, while Ridge Flank\u2019s shadowed slope is gentler and gets brief morning sunlight at its rim. Polar Bench is flat but its hydrogen signal is weak. Where do you stage the drilling operation?',
      pipIntro:
        'Brrr, the shadow ops team is shivering, Cadet! Steep, dark, and cold is a risky triple. Sometimes the second-coldest site is the smarter one.',
      sceneStatus: 'dust',
      openingEffects: { temperature: -4 },
      highlightModule: 'rover',
      diagnosticHint:
        'A moderately cold site with gentle slope and rim sunlight beats an extreme site the rover may never survive reaching.',
      choices: [
        {
          id: 'l7-e3-c1',
          label: 'Stage at Ridge Flank\u2019s gentle shadowed slope',
          preview: '-5 Energy, +4 Temperature',
          effects: { energy: -5, temperature: 4 },
          consequence:
            'The rover descends Ridge Flank at an easy angle and parks with its solar wing just catching rim sunlight. Equipment warms up nicely while the drill arm stays inside the cold shadow where the ice is.',
          pipNote:
            'Textbook staging! Sunlight for power, shadow for ice, and a slope the wheels can handle. This is how pros do polar ops.',
          scienceFactIds: ['NASA-LRO-PSR'],
          isOptimalHint: true,
        },
        {
          id: 'l7-e3-c2',
          label: 'Descend into Midnight Hollow\u2019s floor',
          preview: '-8 Energy, -6 Temperature',
          effects: { energy: -8, temperature: -6 },
          consequence:
            'The rover slips twice on the 25-degree dark slope and arrives with cold-stiffened joints. It survives, but the climb out later will demand a big energy reserve you may not have.',
          pipNote:
            'Steep plus dark plus cold is a hard combo, Cadet. The rover made it, but we spent a lot of battery on that slide.',
          scienceFactIds: ['NASA-LRO-PSR'],
        },
        {
          id: 'l7-e3-c3',
          label: 'Set up on flat, easy Polar Bench',
          preview: '-4 Energy, +3 Temperature, -2 Water',
          effects: { energy: -4, temperature: 3, water: -2 },
          consequence:
            'Setup is quick and comfortable on the flat, sunlit bench. The weak hydrogen signal proves correct, and the drill warms regolith without finding meaningful ice.',
          pipNote:
            'Comfy is not always right, Cadet! Flat and sunny is a picnic spot, not an ice mine. Back toward the shadows.',
          scienceFactIds: ['NASA-LUNAR-ICE'],
        },
      ],
    },
    {
      id: 'l7-e4-commit-and-sample',
      title: 'Commit the Drill and Sample',
      prompt:
        'Final go/no-go, Cadet. The drill plan on Ridge Flank\u2019s shadowed slope is ready, but polar night is deepening and each drill cycle drains both battery and heat. How do you collect the ice?',
      pipIntro:
        'History in the making! If the hydrogen map is right, the next core holds ice older than the dinosaurs. Keep the drill warm and the budget tight!',
      sceneStatus: 'normal',
      openingEffects: { energy: -2 },
      highlightModule: 'water',
      diagnosticHint:
        'Two shallow cores in the confirmed zone cost less energy than one deep core, and spread out the risk.',
      choices: [
        {
          id: 'l7-e4-c1',
          label: 'Drill two shallow cores in the confirmed zone',
          preview: '+7 Water, -5 Energy, -2 Temperature',
          effects: { water: 7, energy: -5, temperature: -2 },
          consequence:
            'Both cores come up glittering with layered ice only half a meter down, and the extraction still leaves healthy battery for the trip home. The simulation confirms a sustainable prospecting plan.',
          pipNote:
            'Ice, Cadet, beautiful ancient ice! Two smart cores beat one heroic one, and our power bar still shows green.',
          scienceFactIds: ['NASA-LUNAR-ICE', 'NASA-LRO-PSR'],
          isOptimalHint: true,
        },
        {
          id: 'l7-e4-c2',
          label: 'Drill one deep core straight down',
          preview: '+5 Water, -9 Energy, -5 Temperature',
          effects: { water: 5, energy: -9, temperature: -5 },
          consequence:
            'The single deep core does hit ice, but the long drill run drains the battery and chills the rover\u2019s joints badly. The sample is real, yet the energy margin for the return climb is now thin.',
          pipNote:
            'We got ice, but that was an expensive hole! Deep drilling is a gamble when shallow cores can do the job.',
          scienceFactIds: ['NASA-LUNAR-ICE'],
        },
        {
          id: 'l7-e4-c3',
          label: 'Scoop surface regolith only',
          preview: '+2 Water, -2 Energy',
          effects: { water: 2, energy: -2 },
          consequence:
            'The scoop gathers loose dark regolith with barely a trace of frost inside. It is quick and cheap, but it barely proves the resource you came for.',
          pipNote:
            'A polite little scoop, Cadet! Good for a taste test, not for a water supply. The ice lives deeper.',
          scienceFactIds: ['NASA-LUNAR-ICE'],
        },
      ],
    },
  ],
};

// =========================================================================
// LEVEL 8 — THE UNSTABLE VISITOR (Advanced)
// Near-Earth asteroid exploration, run remotely from Aster Base
// =========================================================================
const level8: MissionLevel = {
  id: 'level-8-unstable-visitor',
  levelNumber: 8,
  title: 'The Unstable Visitor',
  difficulty: 'Advanced',
  estimatedMinutes: '15–20 min design target (~6–9 min core path)',
  tagline: 'Map a spinning, boulder-covered asteroid and pick a sampling spot that will not eat your spacecraft.',
  story:
    'A diamond-shaped near-Earth asteroid named Kestrel-9 is making a close pass, and Aster Base\u2019s remote-operations simulator has put you in charge of a survey spacecraft riding alongside it. Because this is a training simulation, you command the spacecraft from Mars while mission models stand in for the real rock. Kestrel-9 spins, its gravity is almost nothing, and its surface is a boulder field, just like Bennu and Ryugu were for NASA\u2019s OSIRIS-REx and JAXA\u2019s Hayabusa2. Your job is to read the imagery, shape model, and spin data, then pick the one spot where a sample can be taken safely.',
  pipOpening:
    'Visitor on approach, Cadet! Kestrel-9 is 40 million years old, spinning like a top, and covered in rocks bigger than our rover. Let\u2019s map before we touch!',
  pipClosing:
    'Sample secured, Cadet! You tamed an unstable visitor by letting the data choose the touchdown. That is exactly how the pros did it at Bennu and Ryugu.',
  learningObjectives: [
    'Understand why near-Earth asteroids are rugged, low-gravity, fast-spinning targets for exploration.',
    'Use imagery, shape models, and rotation data to rank candidate sampling sites and minimize mission risk.',
    'Practice terrain classification: labeling surface zones as smooth, boulder-rich, or hazardous from orbit.',
  ],
  initialResources: {
    oxygen: 73,
    water: 70,
    food: 69,
    energy: 76,
    radiationProtection: 82,
    temperature: 72,
  },
  initialSceneStatus: 'normal',
  activeHighlightResources: ['energy', 'radiationProtection', 'temperature'],
  briefTryNextTime:
    'Next time, let the hazard maps drive the choice. The site closest to the orbit or the biggest flat patch is not always the safest; boulder density and the rotation window matter more.',
  briefScienceFactIds: ['NASA-OSIRIS-REX', 'NASA-BENNU-BOULDERS'],
  events: [
    {
      id: 'l8-e1-approach-mapping',
      title: 'Approach and Global Mapping',
      prompt:
        'Kestrel-9 fills your screens as the survey spacecraft settles alongside. To build a reliable map, you need the asteroid\u2019s shape, spin rate, and surface texture. How do you gather the data?',
      pipIntro:
        'First contact with the visitor! Every good asteroid mission starts the same way: map the whole rock before you even think about touching it.',
      sceneStatus: 'normal',
      openingEffects: { energy: -3 },
      highlightModule: 'communications',
      diagnosticHint:
        'Stereo image pairs from many angles build a 3-D shape model, which every later decision depends on.',
      choices: [
        {
          id: 'l8-e1-c1',
          label: 'Build a 3-D shape model from stereo image pairs',
          preview: '-4 Energy, -1 Radiation Protection',
          effects: { energy: -4, radiationProtection: -1 },
          consequence:
            'Image pairs taken from many angles knit into a rotating 3-D shape model of Kestrel-9. The model reveals a rugged equatorial ridge, a smooth southern pond, and the exact spin rate your navigation team needs.',
          pipNote:
            'A shape model in the bag, Cadet! Now we can measure slopes, spot hazards, and predict where the Sun will be. Best start possible.',
          scienceFactIds: ['NASA-OSIRIS-REX'],
          isOptimalHint: true,
        },
        {
          id: 'l8-e1-c2',
          label: 'Take one fast flyby photo set',
          preview: '-3 Energy',
          effects: { energy: -3 },
          consequence:
            'A single flyby gives pretty pictures but leaves whole hemispheres unmapped. The navigation team must plan around large unknown zones on the asteroid\u2019s far side.',
          pipNote:
            'Nice snapshots, but half the rock is still a mystery! One flyby is like reading one page of the manual.',
          scienceFactIds: ['NASA-OSIRIS-REX'],
        },
        {
          id: 'l8-e1-c3',
          label: 'Rely on old Earth-based radar sketches',
          preview: '-2 Energy, -2 Oxygen',
          effects: { energy: -2, oxygen: -2 },
          consequence:
            'The coarse radar sketch makes Kestrel-9 look smooth and round, which is badly wrong. Mission planners waste a day of cabin time fixing navigation plans built on a false shape.',
          pipNote:
            'Radar saw only a fuzzy blob, Cadet. Up close, asteroids are far lumpier than Earth\u2019s view of them.',
          scienceFactIds: ['NASA-BENNU-BOULDERS'],
        },
      ],
    },
    {
      id: 'l8-e2-hazard-hunt',
      title: 'Hazard Hunt: Boulders versus Sample Sites',
      prompt:
        'With the map in hand, three candidate sites stand out: the smooth southern pond, a flat patch near the equatorial ridge, and a fresh-looking hollow in the north. Each has boulders, darkness, or distance working against it. How do you rank the candidates?',
      pipIntro:
        'Hazard goggles on, Cadet! Boulders, shadows, and slopes are the three dragons of asteroid landing. Slay them with classification, not luck.',
      sceneStatus: 'normal',
      openingEffects: { energy: -2 },
      highlightModule: 'rover',
      diagnosticHint:
        'Ranking sites by boulder density, surface smoothness, and Sun angle beats picking the biggest or nearest patch.',
      choices: [
        {
          id: 'l8-e2-c1',
          label: 'Rank sites by boulder density, smoothness, and Sun angle',
          preview: '-5 Energy, +1 Water',
          effects: { energy: -5, water: 1 },
          consequence:
            'Your terrain classification puts the southern pond first, with fine-grained surface, few big boulders, and good lighting. The ridge patch scores second and the northern hollow last, blocked by house-sized rocks.',
          pipNote:
            'A ranked shortlist, Cadet! Smooth, lit, and boulder-free wins. The pond is our prime site, just like Nightingale was at Bennu.',
          scienceFactIds: ['NASA-BENNU-BOULDERS', 'NASA-OSIRIS-REX'],
          isOptimalHint: true,
        },
        {
          id: 'l8-e2-c2',
          label: 'Pick the flat patch near the ridge, boulders or not',
          preview: '-4 Energy, -2 Oxygen',
          effects: { energy: -4, oxygen: -2 },
          consequence:
            'The ridge patch is flat but ringed by sharp boulders taller than a person. Preparing contingency escape paths forces extra airlock work and leaves the touchdown zone uncomfortably tight.',
          pipNote:
            'Flat is tempting, but those boulders have teeth! On Bennu, even the best site was a boulder maze.',
          scienceFactIds: ['NASA-BENNU-BOULDERS'],
        },
        {
          id: 'l8-e2-c3',
          label: 'Choose the northern hollow closest to the orbit',
          preview: '-3 Energy, -3 Radiation Protection',
          effects: { energy: -3, radiationProtection: -3 },
          consequence:
            'The hollow saves fuel but sits in near-permanent shadow behind a boulder wall. The spacecraft must endure extra unshielded time in a high-radiation attitude while peering into the dark.',
          pipNote:
            'Close and dark, Cadet. Fuel saved, radiation and risk gained. Some bargains cost more than they pay.',
          scienceFactIds: ['NASA-ASTEROID-SAMPLING'],
        },
      ],
    },
    {
      id: 'l8-e3-rotation-gravity',
      title: 'Rotation and Almost-Zero Gravity',
      prompt:
        'Kestrel-9 spins once every 4.3 hours, which swings the sampling site through light and shadow and makes the terrain rotate under the spacecraft. With gravity thousands of times weaker than Earth\u2019s, a touchdown must be timed and matched to that spin. How do you plan the descent?',
      pipIntro:
        'The visitor never sits still, Cadet! On a world this light, you do not land so much as meet the ground politely, exactly when and where it is safe.',
      sceneStatus: 'dust',
      openingEffects: { energy: -2, temperature: -3 },
      highlightModule: 'rover',
      diagnosticHint:
        'Syncing the descent with the slow-rotation, well-lit window reduces drift and keeps the site visible throughout contact.',
      choices: [
        {
          id: 'l8-e3-c1',
          label: 'Sync descent to the slow-rotation, well-lit window',
          preview: '-6 Energy, +4 Temperature',
          effects: { energy: -6, temperature: 4 },
          consequence:
            'The spacecraft matches Kestrel-9\u2019s spin during the calm window when the southern pond is fully sunlit. Drift stays tiny and the site stays in view from approach through contact rehearsal.',
          pipNote:
            'Perfectly in step, Cadet! Meeting a spinning world on its own rhythm is what OSIRIS-REx rehearsed four times before its big day.',
          scienceFactIds: ['NASA-OSIRIS-REX', 'NASA-RYUGU'],
          isOptimalHint: true,
        },
        {
          id: 'l8-e3-c2',
          label: 'Descend quickly, against the spin',
          preview: '-9 Energy, -4 Temperature, -3 Oxygen',
          effects: { energy: -9, temperature: -4, oxygen: -3 },
          consequence:
            'Fighting the spin makes the asteroid rush past the nav camera, forcing hard correction burns. The cabin scrambles to a lower-pressure contingency mode while thrusters chew through the propellant margin.',
          pipNote:
            'Fighting a spinning world is a tug of war we lose, Cadet! With gravity this weak, gentle and timed beats fast and brave.',
          scienceFactIds: ['NASA-RYUGU'],
        },
        {
          id: 'l8-e3-c3',
          label: 'Hover for hours and wait for a perfect moment',
          preview: '-7 Energy',
          effects: { energy: -7 },
          consequence:
            'The long hover keeps options open but drains battery holding position against the asteroid\u2019s restless gravity field. No window is ever perfectly perfect, and the extra wait bought no extra safety.',
          pipNote:
            'Patience has a price tag, Cadet! Waiting forever costs battery we will want for the sample itself.',
          scienceFactIds: ['NASA-ASTEROID-SAMPLING'],
        },
      ],
    },
    {
      id: 'l8-e4-touch-and-go',
      title: 'Touch-and-Go at the Southern Pond',
      prompt:
        'Everything is staged: the pond is ranked first, the rotation window is computed, and the sampler arm is powered. Kestrel-9\u2019s gravity is so weak that the plan is a touch-and-go kiss of the surface, just like OSIRIS-REx at Bennu. Execute the sample.',
      pipIntro:
        'Final call, Cadet! Three-second contact, puff of nitrogen, dust and pebbles into the sampler head, then back away clean. Steady hands!',
      sceneStatus: 'normal',
      openingEffects: { energy: -2 },
      highlightModule: 'water',
      diagnosticHint:
        'A short touch-and-go during the rehearsed window carries far less risk than parking the spacecraft on a spinning boulder field.',
      choices: [
        {
          id: 'l8-e4-c1',
          label: 'Execute touch-and-go at the ranked site in the window',
          preview: '+4 Water, -6 Energy, -2 Radiation Protection',
          effects: { water: 4, energy: -6, radiationProtection: -2 },
          consequence:
            'The sampler kisses the pond for three seconds, fires its nitrogen puff, and backs away with a head full of carbon-rich grains. The chosen zone is confirmed smooth and boulder-sparse, exactly as the ranking predicted.',
          pipNote:
            'Sample secured, Cadet! Data chose the spot, timing chose the moment, and the visitor gave up a handful of the early solar system.',
          scienceFactIds: ['NASA-ASTEROID-SAMPLING', 'NASA-OSIRIS-REX'],
          isOptimalHint: true,
        },
        {
          id: 'l8-e4-c2',
          label: 'Attempt a full landing to gather more material',
          preview: '-10 Energy, -5 Temperature',
          effects: { energy: -10, temperature: -5 },
          consequence:
            'In gravity this weak the spacecraft tips off a knee-high rock almost the instant it settles, and attitude thrusters fire hard to recover. It limps home with a scraped arm and less sample than a touch-and-go would have won.',
          pipNote:
            'Rough landing, Cadet! On these tiny worlds, staying is harder than visiting. Touch-and-go was invented for a reason.',
          scienceFactIds: ['NASA-RYUGU', 'NASA-BENNU-BOULDERS'],
        },
        {
          id: 'l8-e4-c3',
          label: 'Abort, re-fly, and try again next orbit',
          preview: '-4 Energy, -1 Water',
          effects: { energy: -4, water: -1 },
          consequence:
            'The window is skipped cleanly and the spacecraft re-routes for a second orbit, spending energy and letting a dust-caked sampler seal degrade slightly. The site was safe, so the abort was caution wasted.',
          pipNote:
            'Cautious, not wrong, Cadet! But when the data says go, brave explorers hold the timeline and go.',
          scienceFactIds: ['NASA-ASTEROID-SAMPLING'],
        },
      ],
    },
  ],
};

export const PACK_2: MissionLevel[] = [level7, level8];

// =========================================================================
// PACK 2 SCIENCE FACTS
// =========================================================================
export const PACK_2_FACTS: Record<string, ScienceFact> = {
  'NASA-LRO-PSR': {
    id: 'NASA-LRO-PSR',
    title: 'Permanently Shadowed Regions (NASA LRO)',
    summary:
      'NASA\u2019s Lunar Reconnaissance Orbiter has mapped the Moon\u2019s poles in detail, including craters near the south pole that have not seen sunlight for billions of years. In these permanently shadowed regions, temperatures can fall below -200°C, cold enough to trap and preserve water ice delivered by comets over the Moon\u2019s history. LRO instruments like the laser altimeter LOLA and the Diviner radiometer help scientists decide where future missions should search for ice.',
    sourceLabel: 'NASA Science — Lunar Reconnaissance Orbiter (LRO)',
    url: 'https://science.nasa.gov/mission/lro/',
    simulationDisclaimer: SIMULATION_DISCLAIMER,
  },
  'NASA-LUNAR-ICE': {
    id: 'NASA-LUNAR-ICE',
    title: 'Discovering Water on the Moon (SOFIA & LCROSS)',
    summary:
      'In 2020, NASA\u2019s SOFIA airborne observatory confirmed molecular water on the sunlit lunar surface, finding roughly 100 to 400 parts per million trapped in the soil of Clavius Crater. Earlier missions, including the LCROSS impactor, had already confirmed ice inside permanently shadowed craters at the poles. Together these results show that lunar water exists in more places than scientists once believed, though often in very small amounts.',
    sourceLabel: 'NASA Press Release — SOFIA Discovers Water on Sunlit Surface of Moon',
    url: 'https://www.nasa.gov/press-release/nasa-s-sofia-discovers-water-on-sunlit-surface-of-moon/',
    simulationDisclaimer: SIMULATION_DISCLAIMER,
  },
  'NASA-OSIRIS-REX': {
    id: 'NASA-OSIRIS-REX',
    title: 'OSIRIS-REx: Sampling Asteroid Bennu',
    summary:
      'NASA\u2019s OSIRIS-REx spacecraft arrived at the near-Earth asteroid Bennu in December 2018 and spent nearly two years mapping its surface to select a sample site. On October 20, 2020, it briefly touched down in a crater called Nightingale and collected rocks and dust using a burst of nitrogen gas, a maneuver known as Touch-and-Go (TAG). The sample capsule landed in Utah on September 24, 2023, delivering 121.6 grams of Bennu, the largest asteroid sample ever returned to Earth.',
    sourceLabel: 'NASA Science — OSIRIS-REx Mission to Asteroid Bennu',
    url: 'https://science.nasa.gov/mission/osiris-rex/',
    simulationDisclaimer: SIMULATION_DISCLAIMER,
  },
  'NASA-BENNU-BOULDERS': {
    id: 'NASA-BENNU-BOULDERS',
    title: 'Bennu: A Boulder-Covered World',
    summary:
      'Bennu turned out to be far rockier than mission planners expected, with boulders as big as buildings scattered across its surface. The OSIRIS-REx team had to study high-resolution imagery for a year before finding a site, Nightingale, smooth enough for a safe touch. Bennu is a rubble-pile asteroid, a loose collection of ancient fragments held together weakly by gravity.',
    sourceLabel: 'NASA Science — Asteroid Bennu (101955 Bennu)',
    url: 'https://science.nasa.gov/solar-system/asteroids/101955-bennu/',
    simulationDisclaimer: SIMULATION_DISCLAIMER,
  },
  'NASA-RYUGU': {
    id: 'NASA-RYUGU',
    title: 'Ryugu and JAXA\u2019s Hayabusa2',
    summary:
      'Japan\u2019s Hayabusa2 spacecraft explored the diamond-shaped near-Earth asteroid Ryugu from June 2018 to November 2019. It deployed hopping rovers and a lander, fired an impactor to expose fresh material, and collected samples that reached Earth in December 2020. JAXA later shared part of the Ryugu sample with NASA, letting scientists on two continents study the same ancient rock. Ryugu, like Bennu, is a dark, carbon-rich rubble-pile asteroid from the early solar system.',
    sourceLabel: 'NASA Science — Hayabusa2 Mission to Asteroid Ryugu',
    url: 'https://science.nasa.gov/mission/hayabusa-2/',
    simulationDisclaimer: SIMULATION_DISCLAIMER,
  },
  'NASA-ASTEROID-SAMPLING': {
    id: 'NASA-ASTEROID-SAMPLING',
    title: 'Why Asteroid Sampling Is So Tricky',
    summary:
      'Near-Earth asteroids are small, so their gravity is extremely weak; on Bennu you could jump into space, and a spacecraft that pushes down too hard could tip over or launch itself off the surface. That is why missions like OSIRIS-REx use a quick Touch-and-Go kiss rather than a full landing. Choosing a site also means studying spin rate, sunlight angles, and boulder hazards, because the whole landscape rotates under the spacecraft every few hours.',
    sourceLabel: 'NASA Science — Asteroids and Near-Earth Objects',
    url: 'https://science.nasa.gov/solar-system/asteroids/',
    simulationDisclaimer: SIMULATION_DISCLAIMER,
  },
};
