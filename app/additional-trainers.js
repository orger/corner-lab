import { CASES_SQ1_OBL } from './catalog-square1-obl.js';
import { CASES_SQ1_EP } from './catalog-square1-ep.js';
import { createOBLDrill, createEPDrill } from './square1-last-layer.js';
import { square1LastLayerSVG } from './square1-last-layer-view.js';
import { solvedSquare1, applySquare1Alg, inverseSquare1 } from './square1.js';
import { CASES_SKEWB_NS2 } from './catalog-skewb-ns2.js';
import { createSkewbDrill, previewSkewbState } from './skewb.js';
import { skewbSVG } from './skewb-view.js';
import { CASES_SKEWB_FIRST_LAYER } from './catalog-skewb-first-layer.js';
import { createSkewbFirstLayerDrill, previewSkewbFirstLayerState } from './skewb-first-layer.js';
import { CASES_WINTER_VARIATION } from './catalog-winter-variation.js';
import { createWinterVariationDrill, previewWinterVariationState } from './winter-variation.js';
import { cubeSVG3 } from './cubeview3.js';
import { CASES_MEGAMINX } from './catalog-megaminx.js';
import { createMegaminxDrill, previewMegaminxState } from './megaminx-drill.js';
import { megaminxSVG } from './megaminx-view.js';

const square1Moves = '(a,b) turns the top and bottom in 30° steps, clockwise when viewed from outside that layer. / slices the right half by 180°. Only slice when both layers have a gap along the cut.';
const square1Preview = alg => applySquare1Alg(solvedSquare1(), inverseSquare1(alg));
const square1Common = {
  setupTitle: 'SETUP FROM A SOLVED SQUARE-1',
  setupHelp: 'Start fully solved, white on top, in the reference alignment below. Apply every turn and slice shown.',
  referenceHelp: 'Start every setup fully solved with the colours and piece alignment shown here. The dashed line is the slice; both layers must have a gap along it.',
  alignmentHelp: 'Adds independent top and bottom quarter turns after the setup. The reveal includes the starting alignment for your chosen algorithm.',
  moveHelp: square1Moves,
  selectionHelp: 'Choose individual cases in the library, or select whole pattern groups here.',
  insightsTitle: 'Recognise patterns. Build fluency.',
};
const oblSource = 'The 185 OBL cases from Malte Ihlefeld’s Alg-Trainers, including the EO cases. OBL orients both layers after cube shape; piece permutation is a later step.';
const epSource = 'All 99 edge-permutation cases from Sarah Strong’s Square-1 EP collection: 49 without parity and 50 with parity. Start with both layers oriented and corners permuted; the solved skip is excluded.';

export const ADDITIONAL_TRAINERS = [
  {
    id: 'megaminx', label: 'Megaminx · Last layer', branch: 'megaminx', cases: CASES_MEGAMINX,
    progressGroups: ['EO', 'CO', 'EP', 'CP'],
    options: {
      kind: 'megaminx', setId: 'MLL', buildDrill: createMegaminxDrill,
      previewState: previewMegaminxState, diagram: megaminxSVG,
      presentation: {
        noun: 'last-layer', singular: 'last-layer', title: 'Learn the four last-layer steps.', eyebrow: 'MEGAMINX / LAST LAYER',
        intro: 'Orient the edges and corners, then place them. Practise each step or mix your selection.',
        sourceNote: 'All 39 cases from the CubeSkills Megaminx 4 Look Last Layer sheet by Feliks Zemdegs and Andy Klise: 3 EO, 16 CO, 5 EP and 15 CP. Case numbers follow the sheet in reading order within each step.',
        libraryTitle: '39 last-layer cases. Four steps.', libraryIntro: 'Select EO, CO, EP or CP groups, or choose individual cases from the supplied sheet.',
        selectionHelp: 'EO: orient edges. CO: orient corners. EP: place edges. CP: place corners. You can practise any combination; the current step is shown above the scramble.',
        setupTitle: 'SETUP FROM A SOLVED MEGAMINX',
        setupHelp: 'Start fully solved with grey up and pink front, matching the reference below. Apply each turn and rotation, then practise the step shown.',
        referenceHelp: 'Reference grip: grey U, pink F, yellow R, blue BR, orange BL and green L. The diagram is viewed from above, with F at the bottom. Keep this frame and follow every y rotation in the algorithm.',
        previewHelp: 'The pentagon shows the top and adjacent side stickers. Match side colours to their centres when practising permutation. Complete only the current step, keeping the earlier steps solved.',
        solutionHelp: 'Follow the full sequence, including any starting U alignment and y rotations. The other layers must remain solved.',
        stageGoals: {
          EO: 'Orient all five top edges. Corner orientation and piece permutation may remain unsolved.',
          CO: 'Orient all five top corners, keeping the edges oriented. The entire top should have one colour; permutation may remain unsolved.',
          EP: 'Place all five top edges, preserving the oriented top. Corner permutation may remain unsolved.',
          CP: 'Place the five top corners and finish the puzzle, including any final U alignment.',
        },
        caseHelp: 'The algorithm and case number follow your CubeSkills sheet. This diagram shows its reference setup. During practice, the reveal includes any starting alignment needed for the generated setup.',
        moveHelp: 'Each face turn is 72° clockwise when looking directly at that face. A prime reverses it. 2 means 144° clockwise; 2′ means 144° anticlockwise, a different turn. BR and BL are the upper back-right and back-left faces. y rotates the whole puzzle 72° around the top axis.',
        providedLabel: 'Inverse PDF algorithm', insightsTitle: 'Make each last-layer step fluent.',
        notationHTML: '<p>The supplied CubeSkills sheet is titled <strong>Megaminx 4 Look Last Layer</strong>, by Feliks Zemdegs and Andy Klise. This trainer includes all 39 EO, CO, EP and CP cases in source reading order.</p><p>Start fully solved, grey up and pink front. EO orients edges; CO orients corners; EP places edges; CP places corners. Every drill preserves the other layers and the steps that precede it. The current training step is shown before timing.</p><p><strong>Megaminx notation:</strong> R, U, F, L, BR and BL name faces. A single turn is 72° clockwise viewed directly at that face. A prime reverses it; 2 and 2′ are opposite 144° turns and are not interchangeable. BR is upper back-right; BL is upper back-left. y turns the whole puzzle 72° around the top axis. Parentheses group triggers; a repeated bracketed sequence is expanded in the practice solution.</p><p>Use Disguised scramble for varied setups and starting U alignment, or Inverse PDF algorithm to practise the reference directly. The reveal gives the complete solution from your generated setup. Insights can show the whole collection or an individual EO, CO, EP or CP progress chart.</p>',
        presetHint: 'e.g. CO cases to learn', exportName: 'Megaminx-Last-Layer',
      },
    },
  },
  {
    id: 'winter-variation', label: '3×3 · Winter Variation', branch: 'wv', cases: CASES_WINTER_VARIATION,
    options: {
      kind: 'winter-variation', setId: 'WV', buildDrill: createWinterVariationDrill,
      previewState: previewWinterVariationState, diagram: cubeSVG3,
      presentation: {
        noun: 'Winter Variation', singular: 'WV', title: 'Insert the pair. Skip OLL.', eyebrow: '3 × 3 / WINTER VARIATION',
        intro: 'Recognise the corner pattern. Finish F2L and orient the last layer together.',
        sourceNote: 'All 27 Winter Variation cases, including the basic insertion. Three F2L pairs and the cross are solved, with the last pair connected and edges oriented. Algorithms complete F2L and last-layer orientation; PLL is a later step.',
        libraryTitle: '27 Winter Variation cases. Your selection.', libraryIntro: 'Choose cases by corner orientation, then choose your preferred algorithm for each.',
        selectionHelp: 'Group by the three upper corners outside the connected pair, or select individual WV cases in the library.',
        setupTitle: 'SETUP FROM A SOLVED 3 × 3',
        setupHelp: 'Start fully solved, white down and green front. Apply every turn and rotation shown. The connected pair starts at the upper front-left corner and front edge, ready for the front-right slot.',
        referenceHelp: 'Start each setup fully solved: yellow up, white down, green front and red right. Keep the illustrated grip when recognising the case and following its solution.',
        previewHelp: 'The side strips around the top view reveal the corner stickers on all four sides. Finish the last F2L pair and make the whole top yellow, then stop before PLL.',
        solutionHelp: 'Complete all four F2L pairs and orient the entire top face. PLL is outside this trainer; top-layer side colours do not have to match. Follow any rotations in your chosen algorithm.',
        caseHelp: 'Every case has three solved F2L pairs, the connected last pair and oriented edges. These choices solve the same corner-orientation pattern from the illustrated grip; their final PLL can differ.',
        moveHelp: 'R / L / U / D / F / B turn a face 90° clockwise when viewed directly. A prime reverses it; 2 means 180°. Lowercase r/l or Rw/Lw turn two layers. x/y/z rotate the cube. M turns the middle slice like L; E like D and S like F.',
        providedLabel: 'Inverse algorithm', insightsTitle: 'Recognise WV. Make the insertion flow.',
        notationHTML: '<p>Winter Variation solves the final connected F2L pair and last-layer orientation together, with all edges already oriented. The 27 cases include the basic insertion; it is still a timed case because the pair needs inserting.</p><p>Start solved, white down and green front. After the setup, three F2L pairs and the cross are solved, with the final pair ready for the front-right slot. Stop with F2L complete and the entire top yellow. PLL can remain unsolved.</p><p><strong>Standard 3×3 notation:</strong> R/L/U/D/F/B are clockwise face turns viewed directly at that face; a prime reverses the turn and 2 means a half turn. Lowercase r/l or Rw/Lw turn two layers. x/y/z are whole-cube rotations. M turns like L, E like D and S like F.</p><p>Disguised scrambles vary the route and last-layer permutation while preserving your selected WV pattern. Inverse algorithm provides a direct setup for your chosen solution. Case numbering follows SpeedCubeDB, with all choices aligned to the CubeSkills R U′ R′ insertion grip. Algorithms are checked with exact 3×3 simulation.</p><p><a href="https://speedcubedb.com/a/3x3/WV" target="_blank" rel="noreferrer">SpeedCubeDB Winter Variation ↗</a></p>',
        presetHint: 'e.g. WV with one oriented corner', exportName: '3x3-Winter-Variation',
      },
    },
  },
  {
    id: 'square1-obl', label: 'Square‑1 · OBL', branch: 'sq1obl', cases: CASES_SQ1_OBL,
    options: {
      kind: 'square1-obl', setId: 'OBL', buildDrill: createOBLDrill,
      previewState: square1Preview, diagram: (state, options) => square1LastLayerSVG(state, { ...options, stage: 'obl' }),
      presentation: {
        ...square1Common, noun: 'OBL', singular: 'OBL', title: 'Orient both layers.', eyebrow: 'SQUARE-1 / OBL',
        intro: 'Recognise the two colour patterns. Orient the top and bottom.',
        sourceNote: oblSource, libraryTitle: '185 OBL cases. Your selection.',
        libraryIntro: 'Choose the colour patterns and algorithm alternatives you want to practise.',
        solutionHelp: 'Includes starting alignment. Stop when both layers are square and each has one face colour; permutation and the middle layer are outside OBL.',
        previewHelp: 'Top and bottom are viewed from outside. Restore square layers with one face colour on each. Side colours and permutation do not need to match.',
        caseHelp: 'The reference diagram follows this algorithm’s setup. Random top and bottom alignment is included in the practice reveal.',
        notationHTML: `<p>${oblSource}</p><p>${square1Moves}</p><p>Disguised scrambles use short alternative routes with at least five slices, aligned to your preferred algorithm. Stop after orienting both square layers. Permutation and middle-layer orientation are separate steps.</p><p><a href="https://mihlefeld.github.io/Alg-Trainers/Sq1-OBL-Trainer/index.html?select" target="_blank" rel="noreferrer">Original OBL trainer ↗</a></p>`,
        presetHint: 'e.g. Two-slice OBL', exportName: 'Square1-OBL',
      },
    },
  },
  {
    id: 'square1-ep', label: 'Square‑1 · EP', branch: 'sq1ep', cases: CASES_SQ1_EP,
    options: {
      kind: 'square1-ep', setId: 'EP', buildDrill: createEPDrill,
      previewState: square1Preview, diagram: (state, options) => square1LastLayerSVG(state, { ...options, stage: 'ep' }),
      presentation: {
        ...square1Common, noun: 'EP', singular: 'EP', title: 'Finish the edge permutation.', eyebrow: 'SQUARE-1 / EP',
        intro: 'Read the side colours. Place the edges. Finish the solve.',
        sourceNote: epSource, libraryTitle: '99 EP cases. Your selection.',
        libraryIntro: 'Practise any subset, including parity cases. Choose the algorithm you prefer for each case.',
        solutionHelp: 'Follow the full solution, including final alignment and any middle-layer correction, then stop with the puzzle solved.',
        previewHelp: 'Side stickers show the edge and corner colours. Top and bottom are viewed from outside; compare each edge with its neighbouring corners.',
        caseHelp: 'The diagram shows the edge permutation in this algorithm’s reference alignment. The practice reveal includes all required starting and finishing turns.',
        notationHTML: `<p>${epSource}</p><p>${square1Moves}</p><p>Disguised scrambles use short alternative routes with at least five slices to the selected permutation. The reveal includes final layer alignment and a middle-layer correction when needed, so the full sequence finishes the puzzle.</p><p><a href="https://sarah.cubing.net/square-1/ep" target="_blank" rel="noreferrer">Sarah Strong’s EP collection ↗</a></p>`,
        presetHint: 'e.g. EP parity cases', exportName: 'Square1-EP',
      },
    },
  },
  {
    id: 'skewb-first-layer', label: 'Skewb · First layer', branch: 'skewbfl', cases: CASES_SKEWB_FIRST_LAYER,
    options: {
      kind: 'skewb-first-layer', setId: 'FL', buildDrill: createSkewbFirstLayerDrill,
      previewState: previewSkewbFirstLayerState, diagram: (state, options) => skewbSVG(state, { ...options, firstLayer: true }),
      presentation: {
        noun: 'first-layer', singular: 'first-layer', title: 'Finish the first layer.', eyebrow: 'SKEWB / FIRST LAYER',
        intro: 'Two rear corners and the bottom centre are in place. Finish the two front corners.',
        sourceNote: 'All 81 legal configurations with the yellow bottom centre and both rear-bottom corners solved: 80 unsolved cases and one optional skip. Each missing corner has nine possible positions and orientations. Solutions finish the entire bottom layer, including side colours.',
        libraryTitle: '81 first-layer cases. Your selection.', libraryIntro: 'Choose recognition groups or individual cases. The 80 unsolved cases are selected by default; Already solved is an optional skip.',
        selectionHelp: 'Select patterns here, or choose individual positions and twists in the library.',
        setupTitle: 'SETUP FROM A SOLVED SKEWB · NS NOTATION',
        setupHelp: 'Start solved with white up, green front and yellow down. Both setups and solutions use NS corner turns; uppercase and lowercase turn different corners. See Settings for the mapping.',
        referenceHelp: 'Start fully solved, white up and green front. After the setup, the yellow centre and the two rear-bottom corners remain in place. Keep this grip throughout the solution.',
        previewHelp: 'The dots on the bottom view mark the fixed centre and rear corners. Complete the yellow bottom layer with its side colours matching; the other centres and upper corners can remain mixed.',
        solutionHelp: 'NS notation. Stop with all four bottom corners and the yellow centre correctly placed, including the corner side colours. The fixed pieces may move during the solution, but must finish restored.',
        caseHelp: 'LF is the yellow–green–orange corner; RF is yellow–green–red. The case name gives each corner’s location and the direction its yellow sticker faces. Both setups and solutions use NS notation.',
        moveHelp: 'NS: F=UFR, R=URB, B=UBL, L=ULF; f=DFR, r=DRB, b=DBL, l=DLF. Each letter turns 120° clockwise looking at that corner; a prime reverses it. U/D mean up/down, F/B front/back, and R/L right/left in corner names.',
        providedLabel: 'Reference setup', insightsTitle: 'Recognise the corners. Shorten the pause.',
        notationHTML: '<p>All 81 legal first-layer cases keep the bottom centre and the two rear-bottom corners solved. The 80 unsolved cases are selected initially; select Already solved to practise recognising a skip. Cases with a third corner already solved are included.</p><p>Start fully solved, white up, green front and yellow down. Finish with the yellow centre and all four yellow corners correctly placed, including their side colours. Other centres and upper corners are outside this step.</p><p><strong>Both setups and solutions use NS notation:</strong> F=UFR, R=URB, B=UBL, L=ULF; f=DFR, r=DRB, b=DBL, l=DLF. Uppercase turns a top corner and lowercase turns a bottom corner. Turn 120° clockwise when looking directly at the named corner; a prime reverses it. This differs from the WCA setups used in the NS2 trainer.</p><p>Each front corner has three available positions and three orientations, giving 9 × 9 = 81 cases. The library includes shortest solutions of one to five turns. Disguised scrambles vary the route and the irrelevant pieces while preserving the selected first-layer case. Reference setup is the direct inverse of your chosen solution.</p>',
        presetHint: 'e.g. Both corners on top', exportName: 'Skewb-First-Layer',
      },
    },
  },
  {
    id: 'skewb-ns2', label: 'Skewb · NS2', branch: 'skewbns2', cases: CASES_SKEWB_NS2,
    options: {
      kind: 'skewb', setId: 'NS2', buildDrill: createSkewbDrill, previewState: previewSkewbState, diagram: skewbSVG,
      presentation: {
        noun: 'NS2', singular: 'Skewb', title: 'Recognise the NS2 finish.', eyebrow: 'SKEWB / NS2',
        intro: 'Choose your patterns. Learn the sequence. Finish the Skewb.',
        sourceNote: '134 NS2 cases across 20 pattern groups: the 131 from Malte Ihlefeld’s trainer plus Pure Pi and the two side-facing Pi + 3S finishes. The separate EG2 cases are excluded. Algorithm choices have been checked against each setup.',
        libraryTitle: '134 NS2 cases. Your selection.', libraryIntro: 'Choose individual cases or whole pattern groups, then select your preferred algorithm.',
        selectionHelp: 'Select NS2 pattern groups here, or choose individual cases in the library.',
        setupTitle: 'SETUP FROM A SOLVED SKEWB · WCA NOTATION',
        setupHelp: 'Start solved with white up and green front. Scrambles use WCA U / R / L / B turns; solutions use the NS notation described in Settings.',
        referenceHelp: 'Start every setup fully solved, white up and green front. After the setup, the completed side is on the bottom; its colour varies by case.',
        previewHelp: 'The diagram shows the actual scrambled stickers. Start with the completed side on the bottom, then follow any rotations in your chosen algorithm.',
        solutionHelp: 'Solutions use explicit NS corner-turn notation. Follow any whole-cube rotations shown. Stop when all six faces are solved.',
        caseHelp: 'Scrambles use WCA notation. These solutions use explicit NS moves, with hammer shorthand expanded to avoid ambiguity. Uppercase and lowercase moves turn different corners.',
        moveHelp: 'NS: F=UFR, R=URB, B=UBL, L=ULF; f=DFR, r=DRB, b=DBL, l=DLF. Turn 120° clockwise looking at the named corner; a prime reverses it. x, y and z rotate the whole cube.',
        providedLabel: 'Reference setup', insightsTitle: 'Learn the patterns. Steady the finish.',
        notationHTML: '<p>The 134 NS2 cases include the source’s 131 cases plus Pure Pi and the two Pi + 3S cases with the U centre on a side face. Here U means the colour opposite the completed bottom face. Pure Pi is in Pn + HZ Pure; the single-sledge and single-hedge cases are in Pi + 3S. The source’s EG2 set is separate and is not part of this trainer.</p><p><strong>Scrambles use WCA notation:</strong> U turns around UBL, R around DRB, L around DLF, and B around DBL. Start white up and green front.</p><p><strong>Solutions use NS notation:</strong> F=UFR, R=URB, B=UBL, L=ULF; f=DFR, r=DRB, b=DBL, l=DLF. Uppercase corners are on top and lowercase corners on the bottom. Each move is a 120° clockwise turn looking at that corner; a prime reverses it. Whole-cube x/y/z rotations use the usual 90° convention.</p><p>S/H hammer shorthand has been expanded into explicit turns. Disguised mode chooses from 20 verified equivalent setups per case. Stop when the whole Skewb is solved.</p><p><a href="https://mihlefeld.github.io/Alg-Trainers/Skewb-NS2-Trainer/index.html?select" target="_blank" rel="noreferrer">Original NS2 trainer ↗</a></p>',
        presetHint: 'e.g. Pi + Swirl', exportName: 'Skewb-NS2',
      },
    },
  },
];
