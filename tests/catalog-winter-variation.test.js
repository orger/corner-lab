import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { CASES_WINTER_VARIATION as cases, GROUPS_WINTER_VARIATION as groups, WINTER_VARIATION_SOURCE as source } from '../app/catalog-winter-variation.js';
import { solvedState, applyAlg, inverse, normalizeAlg } from '../app/cube3.js';

const identity = solvedState();
// Independent row-major face indices, rather than the trainer's case classifier.
const lower = [...Array.from({ length: 9 }, (_, i) => 27 + i),
  ...[9, 18, 36, 45].flatMap(offset => [3, 4, 5, 6, 7, 8].map(i => offset + i))];
const target = [29, 26, 15, 23, 12];
const fixed = lower.filter(index => !target.includes(index)).concat(4);
const pair = [[6, 26], [18, 15], [38, 29], [7, 23], [19, 12]];
const trackedCorners = [ [[0, 'U'], [36, 'L'], [47, 'B']],
  [[2, 'U'], [11, 'R'], [45, 'B']], [[8, 'U'], [9, 'R'], [20, 'F']] ];
const key = state => trackedCorners.map(corner => corner.find(([index]) => state[index] < 9)?.[1]).join('');
const hasStartingPair = state => fixed.every(index => state[index] === index) && pair.every(([slot, piece]) => state[slot] === piece);
const solvedWV = state => lower.every(index => state[index] === index) && state.slice(0, 9).every(piece => piece < 9);

test('Winter Variation covers all 27 orientation patterns, including the basic insertion', () => {
  assert.equal(cases.length, 27); assert.equal(new Set(cases.map(item => item.id)).size, 27);
  assert.deepEqual(cases.map(item => item.id), Array.from({ length: 27 }, (_, i) => `WV-${String(i + 1).padStart(2, '0')}`));
  const patterns = new Set();
  for (const item of cases) {
    const state = applyAlg(identity, item.setup), pattern = key(state);
    assert.ok(hasStartingPair(state), item.id + ': joined pair, cross and three F2L slots');
    assert.equal(pattern, item.orientationKey); assert.equal(item.set, 'WV'); assert.equal(item.puzzle, '3x3');
    assert.equal(item.orientedCorners, [...pattern].filter(face => face === 'U').length);
    assert.equal(item.group, `${item.orientedCorners} corner${item.orientedCorners === 1 ? '' : 's'} oriented`);
    assert.ok(!patterns.has(pattern)); patterns.add(pattern);
    const insertion = applyAlg(state, "R U' R'");
    assert.ok(lower.every(index => insertion[index] === index), item.id + ': ordinary insertion restores F2L');
    assert.ok([1, 3, 5, 7].every(index => insertion[index] < 9), item.id + ': all last-layer edges are oriented');
  }
  for (const a of ['U', 'L', 'B']) for (const b of ['U', 'R', 'B']) for (const c of ['U', 'R', 'F']) assert.ok(patterns.has(a + b + c));
  assert.deepEqual(groups.map(group => cases.filter(item => item.group === group).length), [1, 6, 12, 8]);
  const basic = cases.find(item => item.insertionOnly);
  assert.equal(basic.id, 'WV-02'); assert.equal(basic.algorithms[0].alg, "R U' R'");
  assert.equal(cases.filter(item => item.insertionOnly).length, 1);
  assert.ok(cases.every(item => !item.isSkip), 'The easy insertion still has an unsolved pair.');
});

test('each algorithm is attributed, uniquely identified and solves the same reference pattern', async () => {
  const input = JSON.parse(await readFile(new URL('../scripts/winter-variation-source.json', import.meta.url)));
  assert.equal(input.cases.length, 27);
  let choices = 0;
  for (const item of cases) {
    const reference = applyAlg(identity, item.setup);
    assert.ok(item.algorithms.length >= 2, item.id + ': preferred algorithm alternatives');
    assert.equal(item.defaultAlgorithmId, item.algorithms[0].id);
    assert.equal(new Set(item.algorithms.map(alg => alg.id)).size, item.algorithms.length);
    assert.equal(new Set(item.algorithms.map(alg => alg.alg)).size, item.algorithms.length);
    for (const algorithm of item.algorithms) {
      assert.equal(algorithm.alg, normalizeAlg(algorithm.alg)); assert.ok(algorithm.alg.length > 0);
      assert.equal(algorithm.sourceUrl, 'https://speedcubedb.com/a/3x3/WV');
      assert.ok(input.cases.find(row => row.number === item.sourceNumber).algorithms.includes(algorithm.sourceAlgorithm));
      assert.equal(key(applyAlg(identity, inverse(algorithm.alg))), item.orientationKey);
      assert.ok(solvedWV(applyAlg(reference, algorithm.alg)), algorithm.id);
      choices++;
    }
  }
  assert.equal(choices, source.algorithms); assert.equal(choices, 72);
});

test('all WV choices solve all 288 legal last-layer permutations without relying on PLL identity', () => {
  // U, T-perm and a U-perm span all equal-parity top corner/edge permutations.
  const generators = ['U', "R U R' U' R' F R2 U' R' U' R U R' F'", "R U' R U R U R U' R' U' R2"];
  const states = [identity], seen = new Set([identity.join(',')]);
  for (let i = 0; i < states.length; i++) for (const algorithm of generators) {
    const next = applyAlg(states[i], algorithm), signature = next.join(',');
    if (seen.has(signature)) continue;
    assert.ok(solvedWV(next), 'Permutation generators preserve F2L and OLL.');
    seen.add(signature); states.push(next);
    assert.ok(states.length <= 288, 'Permutation closure exceeded the legal PLL group.');
  }
  assert.equal(states.length, 288);
  let checked = 0;
  for (const item of cases) for (const lastLayer of states) {
    const state = applyAlg(lastLayer, item.setup);
    assert.ok(hasStartingPair(state), item.id + ': arbitrary PLL preserves the joined pair');
    assert.equal(key(state), item.orientationKey);
    for (const algorithm of item.algorithms) {
      assert.ok(solvedWV(applyAlg(state, algorithm.alg)), algorithm.id + ': arbitrary PLL');
      checked++;
    }
  }
  assert.equal(checked, 288 * 72);
});
