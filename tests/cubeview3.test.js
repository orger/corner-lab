import test from 'node:test';
import assert from 'node:assert/strict';
import { solvedState, applyAlg, facelets } from '../app/cube3.js';
import { cubeSVG3 } from '../app/cubeview3.js';

test('3×3 diagrams retain actual sticker colours in the cube, top view and six-face net', () => {
  for (const alg of ['', "R U R' F2 L D B'", "x y Rw U M' r2"]) {
    const state = applyAlg(solvedState(), alg), before = [...state], f = facelets(state);
    const svg = cubeSVG3(state), net = cubeSVG3(state, { net: true });
    assert.equal((net.match(/data-sticker=/g) || []).length, 54);
    for (const [face, colors] of Object.entries(f)) for (const [index, color] of colors.entries()) {
      assert.ok(net.includes(`data-sticker="${face}-${index}" data-color="${color}"`));
      if (['U', 'R', 'F'].includes(face)) assert.ok(svg.includes(`data-sticker="${face}-${index}" data-color="${color}"`));
    }
    assert.equal((svg.match(/data-top-strip=/g) || []).length, 12);
    assert.deepEqual(state, before);
    assert.doesNotMatch(svg + net, /undefined|NaN/);
  }
});

test('above-view strips share the physical upper corner at each adjoining edge', () => {
  const state = applyAlg(solvedState(), "R U F' L2 B"), f = facelets(state), svg = cubeSVG3(state);
  const matches = [...svg.matchAll(/data-top-strip="([FRBL])-(\d)" data-color="([URFDLB])" x="([\d.]+)" y="([\d.]+)"/g)];
  const map = new Map(matches.map(([, face, index, color, x, y]) => [`${face}-${index}`, { color, x: +x, y: +y }]));
  // B's outside top row runs right-to-left in this above view; R runs front-to-back.
  assert.deepEqual([2, 1, 0].map(i => map.get(`B-${i}`).x), [227, 251, 275]);
  assert.deepEqual([2, 1, 0].map(i => map.get(`R-${i}`).y), [55, 79, 103]);
  assert.deepEqual([0, 1, 2].map(i => map.get(`L-${i}`).y), [55, 79, 103]);
  assert.deepEqual([0, 1, 2].map(i => map.get(`F-${i}`).x), [227, 251, 275]);
  for (const [key, value] of map) assert.equal(value.color, f[key[0]][+key[2]]);
});
