import { CASES_WINTER_VARIATION } from './catalog-winter-variation.js';
import { WINTER_VARIATION_SCRAMBLES } from './data-winter-variation.js';
import { solvedState, applyAlg, inverse, normalizeAlg, canonicalState, STICKER_GEOMETRY as geometry, CENTRE_INDICES, checkState } from './cube3.js';

const START = solvedState();
const CASE_MAP = new Map(CASES_WINTER_VARIATION.map(item => [item.id, item]));
const samePosition = (a, b) => a.every((value, i) => value === b[i]);
const positions = { UBL: [-1, 1, -1], UBR: [1, 1, -1], UFR: [1, 1, 1], UFL: [-1, 1, 1], UF: [0, 1, 1], DFR: [1, -1, 1], FR: [1, 0, 1] };
const cornerIndices = name => geometry.flatMap((sticker, i) => samePosition(sticker.position, positions[name]) ? [i] : []);
const canonicalInsertion = applyAlg(START, "R U R'");
const fixed = geometry.flatMap((sticker, index) => {
  const [x, y, z] = sticker.position;
  return y < 1 && !(x === 1 && z === 1) ? [index] : [];
});
const paired = [...cornerIndices('UFL'), ...cornerIndices('UF')];
const llEdges = geometry.flatMap((sticker, index) => {
  const [x, y, z] = sticker.position;
  return (y === 1 && Math.abs(x) + Math.abs(z) === 1 && z !== 1) || (x === 1 && y === 0 && z === 1) ? [index] : [];
});
export const WINTER_VARIATION_CORNER_POSITIONS = Object.freeze(['UBL', 'UBR', 'UFR']);

/** The solved cross and three other pairs are retained, with the FR pair
 * joined at UFL/UF. Last-layer edge orientations match the R U R' reference;
 * their permutation is deliberately free, as is last-layer corner permutation.
 */
export function hasWinterVariationSetup(state) {
  checkState(state);
  if (!CENTRE_INDICES.every(i => state[i] === i)) return false;
  if (!fixed.every(i => state[i] === i)) return false;
  if (!paired.every(i => state[i] === canonicalInsertion[i])) return false;
  return llEdges.every(index => (geometry[state[index]].face === 'U') === (geometry[canonicalInsertion[index]].face === 'U'));
}
export function winterVariationCaseKey(state) {
  if (!hasWinterVariationSetup(state)) throw new Error('The setup must preserve the cross and three pairs, with the joined final pair at upper front-left.');
  return WINTER_VARIATION_CORNER_POSITIONS.map(name => {
    const index = cornerIndices(name).find(i => geometry[state[i]].face === 'U');
    if (index === undefined) throw new Error('A last-layer corner is missing from the Winter Variation pattern.');
    return geometry[index].face;
  }).join('');
}
/** WV ends with F2L complete and the last layer oriented. PLL is a later step. */
export function isWinterVariationSolved(state) {
  const reference = canonicalState(state);
  return reference.every((sticker, index) => geometry[index].position[1] < 1 || geometry[index].face === 'U'
    ? geometry[sticker].face === geometry[index].face : true);
}
export function validateWinterVariationAlgorithm(caseId, text) {
  const item = typeof caseId === 'object' ? caseId : CASE_MAP.get(caseId);
  if (!item) return { valid: false, reason: 'Unknown Winter Variation case.' };
  try {
    const algorithm = normalizeAlg(text);
    if (!algorithm) throw new Error('Winter Variation includes the last-pair insertion; choose a nonempty solution.');
    const state = applyAlg(START, item.setup);
    if (!isWinterVariationSolved(applyAlg(state, algorithm))) throw new Error('This algorithm does not finish F2L and orient the selected last layer.');
    return { valid: true, algorithm };
  } catch (error) { return { valid: false, reason: error.message }; }
}
export function previewWinterVariationState(algorithmOrCaseId) {
  if (!algorithmOrCaseId) return solvedState();
  const item = typeof algorithmOrCaseId === 'object' ? algorithmOrCaseId : CASE_MAP.get(algorithmOrCaseId) || CASES_WINTER_VARIATION.find(item => item.algorithms.some(alg => alg.alg === algorithmOrCaseId));
  return applyAlg(START, item?.setup ?? inverse(algorithmOrCaseId));
}
export function createWinterVariationDrill({ caseId = '', alg, orientation = '', scrambleStyle = 'disguised', random = Math.random } = {}) {
  if (orientation !== '') throw new Error('Winter Variation uses the illustrated front-right-slot reference grip.');
  if (!['provided', 'disguised'].includes(scrambleStyle)) throw new Error('Unknown Winter Variation setup style.');
  const item = CASE_MAP.get(caseId);
  if (!item) throw new Error('Unknown Winter Variation case.');
  const checked = validateWinterVariationAlgorithm(item, alg ?? item.algorithms.find(a => a.id === item.defaultAlgorithmId)?.alg ?? item.algorithms[0].alg);
  if (!checked.valid) throw new Error(checked.reason);
  const choice = random();
  if (!Number.isFinite(choice) || choice < 0 || choice >= 1) throw new Error('Random selection must be between zero and one.');
  const direct = inverse(checked.algorithm);
  const pool = (WINTER_VARIATION_SCRAMBLES[item.id] || []).filter(scramble => normalizeAlg(scramble) !== direct);
  if (scrambleStyle === 'disguised' && !pool.length) throw new Error('No disguised setup is available for this Winter Variation case.');
  const scramble = scrambleStyle === 'provided' ? direct : pool[Math.floor(choice * pool.length)];
  const state = applyAlg(START, scramble);
  if (winterVariationCaseKey(state) !== item.orientationKey || !isWinterVariationSolved(applyAlg(state, checked.algorithm))) throw new Error('The setup does not match the selected Winter Variation solution.');
  return { caseId, state, setup: '', scramble, solution: checked.algorithm, orientation: '', scrambleStyle };
}
