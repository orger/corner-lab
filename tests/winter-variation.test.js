import test from 'node:test';
import assert from 'node:assert/strict';
import { CASES_WINTER_VARIATION as cases } from '../app/catalog-winter-variation.js';
import { WINTER_VARIATION_SCRAMBLES as scrambles, WINTER_VARIATION_SCRAMBLE_SOURCE as source } from '../app/data-winter-variation.js';
import { solvedState, applyAlg, inverse, normalizeAlg, simplifyAlg, parseAlg, facelets, stateKey, isSolved, canonicalState, referenceRegrip, STICKER_GEOMETRY as geometry } from '../app/cube3.js';
import { createWinterVariationDrill, previewWinterVariationState, validateWinterVariationAlgorithm,
  winterVariationCaseKey, hasWinterVariationSetup, isWinterVariationSolved } from '../app/winter-variation.js';

const identity = solvedState();
const copy = value => structuredClone(value);

test('3×3 turns preserve exact stickers, inverse round trips and standard wide/slice conventions', () => {
  const before = copy(identity);
  for (const face of ['U','R','F','D','L','B','M','E','S','Rw','Lw','Uw','Dw','Fw','Bw','x','y','z']) {
    assert.equal(new Set(applyAlg(identity, face)).size, 54);
    assert.deepEqual(applyAlg(identity, `${face} ${face} ${face} ${face}`), identity, face);
    const algorithm = `R U2 F' ${face} D L' B2`;
    assert.deepEqual(applyAlg(applyAlg(identity, algorithm), inverse(algorithm)), identity, face);
  }
  assert.deepEqual(identity, before);
  assert.equal(applyAlg(identity, 'R')[45], 8, 'clockwise R carries the UFR top sticker to the UBR back sticker');
  for (const [wide, expanded] of [['Rw', "R M'"], ['Lw','L M'], ['Uw',"U E'"], ['Dw','D E'], ['Fw','F S'], ['Bw',"B S'"], ['x',"R M' L'"], ['y',"U E' D'"], ['z',"F S B'"], ['3Rw','x']]) {
    assert.deepEqual(applyAlg(identity, wide), applyAlg(identity, expanded), wide);
  }
  assert.deepEqual(applyAlg(identity, 'r l u d f b'), applyAlg(identity, 'Rw Lw Uw Dw Fw Bw'));
  assert.deepEqual(facelets(identity), Object.fromEntries(['U','R','F','D','L','B'].map(face => [face, Array(9).fill(face)])));
});

test('3×3 parser handles catalogue notation and rejects malformed or excessive algorithms', () => {
  assert.equal(normalizeAlg("r U’ M2' x2 [R,U] (F B')2"), "Rw U' M2 x2 R U R' U' F B' F B'");
  assert.equal(normalizeAlg("[R:U2]"), "R U2 R'");
  assert.equal(normalizeAlg("(R U)'"), "U' R'");
  assert.equal(simplifyAlg("R U U' R' F F F"), "F'");
  for (const invalid of ['R4', "R''", '2R', '4Rw', 'Mw', '2x', '(R U', '[R U]', 'S?', 'R2w', '(R)0', '(R)101', '<script>', '('.repeat(31)+'R'+')'.repeat(31)]) assert.throws(() => parseAlg(invalid), invalid);
  assert.throws(() => parseAlg(null), /text/);
  assert.throws(() => parseAlg('R'.repeat(200001)), /too long/);
  assert.throws(() => parseAlg('R '.repeat(10001)), /too many/);
  for (const invalid of [null, [], Array(54).fill(0), Array.from({length:54},(_,i)=>i+1)]) assert.throws(() => applyAlg(invalid,'R'), /Invalid 3×3/);
});

test('3×3 centre normalization accepts all physical rotations without ignoring unsolved pieces', () => {
  const states=[identity],keys=new Set([stateKey(identity)]);
  for(let i=0;i<states.length;i++)for(const move of ['x','y','z']) {
    const next=applyAlg(states[i],move),key=stateKey(next);
    if(!keys.has(key)){keys.add(key);states.push(next);}
  }
  assert.equal(states.length,24);
  for(const state of states){assert.ok(isSolved(state));assert.deepEqual(canonicalState(state),identity);assert.deepEqual(applyAlg(state,referenceRegrip(state)),identity);}
  assert.ok(!isSolved(applyAlg(identity,'U')));
  const bad=identity.slice();[bad[4],bad[13]]=[bad[13],bad[4]];
  assert.throws(()=>canonicalState(bad),/centres/);
});

test('all WV patterns keep the cross, other three slots and joined final pair; the goal permits PLL', () => {
  const keys=new Set();
  const fixed=[...Array.from({length:9},(_,i)=>27+i).filter(i=>i!==29),13,14,16,17,21,22,24,25,39,40,41,42,43,44,48,49,50,51,52,53];
  // White DFR corner at UFL; green/red FR edge at UF.
  const pair={6:26,18:15,38:29,7:23,19:12};
  for(const item of cases) {
    const state=applyAlg(identity,item.setup);
    assert.ok(hasWinterVariationSetup(state));
    assert.equal(winterVariationCaseKey(state),item.orientationKey);keys.add(item.orientationKey);
    // The precise anchor list is independently asserted in catalogue tests;
    // here use hardcoded labelled stickers rather than an engine-provided projection helper.
    for(const index of fixed)assert.equal(state[index],index,`${item.id}: fixed sticker${index}`);
    for(const [slot,sticker] of Object.entries(pair))assert.equal(state[slot],sticker,`${item.id}: joined pair${slot}`);
    for(const algorithm of item.algorithms){assert.equal(validateWinterVariationAlgorithm(item.id,algorithm.alg).valid,true);assert.ok(isWinterVariationSolved(applyAlg(state,algorithm.alg)));}
  }
  assert.equal(keys.size,27);
  const pll=applyAlg(identity,"M2 U M U2 M' U M2");
  assert.ok(isWinterVariationSolved(pll));assert.ok(!isSolved(pll));
  assert.ok(!isWinterVariationSolved(applyAlg(identity,'R')));
  assert.deepEqual(previewWinterVariationState(''),identity);
});

test('every prepared WV scramble is a short alternative route with a distinct last-layer permutation', () => {
  assert.equal(source.cases,27);assert.equal(source.setupsPerCase,20);assert.equal(source.preparedScrambles,540);
  let count=0;
  for(const item of cases) {
    const pool=scrambles[item.id];assert.equal(pool.length,20);assert.equal(new Set(pool).size,20);
    const fullStates=new Set();
    for(const scramble of pool) {
      const moves=parseAlg(scramble);assert.ok(moves.length>=8&&moves.length<=18);
      assert.ok(moves.every(move=>move.width===1&&/[URFDLB]/.test(move.face)), 'disguised setups use ordinary outer face turns');
      let state=identity;const prefixes=new Set([stateKey(state)]);
      for(const move of scramble.split(' ')){state=applyAlg(state,move);const key=stateKey(state);assert.ok(!prefixes.has(key),`${item.id}: no identity padding`);prefixes.add(key);}
      fullStates.add(stateKey(state));assert.equal(winterVariationCaseKey(state),item.orientationKey);
      for(const algorithm of item.algorithms) {
        assert.ok(!` ${scramble} `.includes(` ${inverse(algorithm.alg)} `),`${algorithm.id}: inverse sequence is hidden`);
        assert.ok(isWinterVariationSolved(applyAlg(state,algorithm.alg)),`${algorithm.id}: paired with${scramble}`);
      }
      count++;
    }
    assert.equal(fullStates.size,20,`${item.id}: permutation varies`);
  }
  assert.equal(count,540);
});

test('WV drill generation uses the chosen solution for both styles and every prepared choice', () => {
  for(const item of cases)for(const algorithm of item.algorithms) {
    const direct=createWinterVariationDrill({caseId:item.id,alg:algorithm.alg,scrambleStyle:'provided',random:()=>0});
    assert.equal(direct.scramble,inverse(algorithm.alg));assert.equal(direct.solution,normalizeAlg(algorithm.alg));
    assert.deepEqual(previewWinterVariationState(item.id),applyAlg(identity,item.setup));
    assert.deepEqual(previewWinterVariationState(algorithm.alg),applyAlg(identity,item.setup));
    for(let i=0;i<20;i++) {
      const drill=createWinterVariationDrill({caseId:item.id,alg:algorithm.alg,random:()=>(i+.5)/20});
      assert.equal(drill.scramble,scrambles[item.id][i]);assert.equal(drill.solution,normalizeAlg(algorithm.alg));
      assert.ok(isWinterVariationSolved(applyAlg(drill.state,drill.solution)));
    }
  }
});

test('WV validation rejects wrong cases, invalid grips and empty solutions without mutating inputs', () => {
  const item=cases[0];
  assert.equal(validateWinterVariationAlgorithm(item.id,'').valid,false);
  assert.equal(validateWinterVariationAlgorithm(item.id,'R').valid,false);
  assert.equal(validateWinterVariationAlgorithm('missing',item.algorithms[0].alg).valid,false);
  assert.throws(()=>createWinterVariationDrill({caseId:'missing'}),/Unknown/);
  assert.throws(()=>createWinterVariationDrill({caseId:item.id,orientation:'y'}),/reference grip/);
  assert.throws(()=>createWinterVariationDrill({caseId:item.id,scrambleStyle:'random'}),/Unknown/);
  for(const value of [-1,1,NaN,Infinity])assert.throws(()=>createWinterVariationDrill({caseId:item.id,random:()=>value}),/between zero and one/);
  assert.throws(()=>winterVariationCaseKey(identity),/joined final pair/);
  assert.deepEqual(identity,solvedState());
});
