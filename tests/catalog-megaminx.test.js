import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CASES_MEGAMINX as cases, GROUPS_MEGAMINX as groups, MEGAMINX_SOURCE as metadata } from '../app/catalog-megaminx.js';
import { solvedMegaminx, applyMegaminxAlg, normalizeMegaminxAlg, inverseMegaminx,
  isMegaminxStageSolved, megaminxCaseKey, MEGAMINX_GEOMETRY as geometry, MEGAMINX_PIECES as pieces } from '../app/megaminx.js';

const source = JSON.parse(readFileSync(new URL('../scripts/megaminx-catalog-source.json', import.meta.url)));
const identity = solvedMegaminx();
const edges = source.diagramEdgeOrder;
const corners = source.diagramCornerOrder.map(faces => pieces.find(p => p.type === 'corner' && faces.every(f => p.faces.includes(f))));
const rowFor = item => source.cases.find(row => row.stage === item.stage && row.number === item.sourceNumber);
const edgeIndex = (face, stickerFace) => geometry.findIndex(g => g.type === 'edge' && g.face === stickerFace && g.pieceFaces.includes(face) && g.pieceFaces.includes('U'));
const cornerHomes = state => corners.map(p => corners.findIndex(home => home.id === geometry[state[p.indices[0]]].pieceId));
const isEven = permutation => permutation.reduce((n, value, i) => n + permutation.slice(i + 1).filter(other => other < value).length, 0) % 2 === 0;
const rotate = (a, n) => a.map((_, i) => a[(i + n) % 5]);
const conjugate = (p, n) => p.map((_, i) => (p[(i + n) % 5] + 5 - n) % 5);
const allPermutations = list => list.length ? list.flatMap((v, i) => allPermutations(list.filter((_, j) => i !== j)).map(p => [v, ...p])) : [[]];

test('Megaminx catalogue retains every PDF case in stable EO/CO/EP/CP reading order', () => {
  assert.equal(cases.length, 39); assert.equal(source.cases.length, 39);
  assert.deepEqual(groups, ['EO', 'CO', 'EP', 'CP']);
  assert.deepEqual(groups.map(group => cases.filter(item => item.group === group).length), [3, 16, 5, 15]);
  assert.equal(new Set(cases.map(item => item.id)).size, 39);
  assert.equal(metadata.algorithms, 39);
  assert.deepEqual(metadata.authors, ['Feliks Zemdegs', 'Andy Klise']);
  for (const item of cases) {
    const row = rowFor(item), algorithm = item.algorithms[0];
    assert.ok(row, item.id); assert.equal(item.algorithms.length, 1);
    assert.equal(item.id, `MLL-${row.stage.toUpperCase()}-${String(row.number).padStart(2, '0')}`);
    assert.equal(item.puzzle, 'megaminx'); assert.equal(item.set, 'MLL');
    assert.equal(item.sourcePage, row.page); assert.equal(item.sourceRow, row.row); assert.equal(item.sourceColumn, row.column);
    assert.equal(item.defaultAlgorithmId, algorithm.id);
    assert.equal(algorithm.sourceAlgorithm, row.algorithm);
    assert.equal(algorithm.sourceUrl, source.sourceUrl);
    assert.equal(algorithm.alg, normalizeMegaminxAlg(algorithm.alg));
    const expanded = row.algorithm.replace(/^\[(.*)\]\s*\*2$/, '($1)2');
    assert.equal(algorithm.alg, normalizeMegaminxAlg(`${expanded} ${algorithm.finishingAuf} ${algorithm.referenceRegrip}`));
    assert.equal(item.setup, inverseMegaminx(algorithm.alg));
    assert.ok(!item.isSkip);
  }
});

test('all 39 setup diagrams match independently transcribed PDF sticker patterns', () => {
  for (const item of cases) {
    const state = applyMegaminxAlg(identity, item.setup), row = rowFor(item);
    // Check the actual labelled lower pieces and centres, independently of the
    // engine's solved-stage helper and its chosen orientation projection.
    for (const [i, sticker] of geometry.entries()) {
      if (!sticker.pieceFaces.includes('U') || sticker.type === 'centre') assert.equal(state[i], i, `${item.id}: retained lower sticker ${i}`);
    }
    if (item.stage === 'eo') {
      const flipped = edges.filter(face => geometry[state[edgeIndex(face, 'U')]].face !== 'U');
      assert.deepEqual(flipped, row.diagramFlippedEdges, item.id);
    } else if (item.stage === 'co') {
      const directions = corners.map(piece => geometry[piece.indices.find(i => geometry[state[i]].face === 'U')].face);
      assert.deepEqual(directions, row.diagramCornerUStickerFaces, item.id);
    } else if (item.stage === 'ep') {
      assert.deepEqual(edges.map(face => geometry[state[edgeIndex(face, face)]].face), row.diagramEdgeHomeFaces, item.id);
    } else {
      assert.deepEqual(cornerHomes(state), row.diagramCornerHomeIndices, item.id);
    }
    assert.equal(item.caseKey, megaminxCaseKey(state, item.stage));
    const previous = { co: 'eo', ep: 'co', cp: 'ep' }[item.stage];
    if (previous) assert.ok(isMegaminxStageSolved(state, previous), item.id + ': prior step stays complete');
    assert.ok(!isMegaminxStageSolved(state, item.stage), item.id + ': selected step is unsolved');
    assert.deepEqual(applyMegaminxAlg(state, item.algorithms[0].alg), identity, item.id + ': solution restores all 132 stickers');
  }
});

test('PDF orientation and corner-permutation cases cover every legal class under rotation', () => {
  const eo = new Set(), co = new Set(), cp = new Set();
  for (const row of source.cases) {
    if (row.stage === 'eo') {
      const pattern = edges.map(face => Number(row.diagramFlippedEdges.includes(face)));
      assert.equal(pattern.reduce((a, b) => a + b, 0) % 2, 0);
      for (let i = 0; i < 5; i++) { const key = rotate(pattern, i).join(''); assert.ok(!eo.has(key), 'EO source cases must not duplicate a rotated pattern'); eo.add(key); }
    } else if (row.stage === 'co') {
      // Consistent clockwise corner face order; a legal top-layer corner twist
      // has total twist zero modulo three. This comes from PDF side-strip data.
      const faceOrder = [['U','BR','BL'], ['U','R','BR'], ['U','F','R'], ['U','L','F'], ['U','BL','L']];
      const pattern = row.diagramCornerUStickerFaces.map((face, i) => faceOrder[i].indexOf(face));
      assert.ok(pattern.every(t => t >= 0)); assert.equal(pattern.reduce((a, b) => a + b, 0) % 3, 0);
      for (let i = 0; i < 5; i++) { const key = rotate(pattern, i).join(''); assert.ok(!co.has(key), 'CO source cases must not duplicate a rotated pattern'); co.add(key); }
    } else if (row.stage === 'cp') {
      const pattern = row.diagramCornerHomeIndices, orbit = new Set(Array.from({ length: 5 }, (_, n) => conjugate(pattern, n).join('')));
      assert.ok(isEven(pattern));
      for (const key of orbit) { assert.ok(!cp.has(key), 'CP source cases must not duplicate a rotated permutation'); cp.add(key); }
    }
  }
  assert.equal(eo.size, 15); assert.equal(co.size, 80); assert.equal(cp.size, 59);
  for (let value = 1; value < 32; value++) {
    const pattern = value.toString(2).padStart(5, '0');
    if ([...pattern].filter(v => v === '1').length % 2 === 0) assert.ok(eo.has(pattern));
  }
  for (let value = 1; value < 243; value++) {
    const pattern = value.toString(3).padStart(5, '0');
    if ([...pattern].reduce((sum, digit) => sum + Number(digit), 0) % 3 === 0) assert.ok(co.has(pattern));
  }
  for (const p of allPermutations([0,1,2,3,4])) if (isEven(p) && p.join('') !== '01234') assert.ok(cp.has(p.join('')));
});

test('the five PDF edge-permutation patterns are distinct and cover all EP states with AUF', () => {
  const displayed = new Set(), covered = new Set();
  const reference = [0,1,2,3,4];
  for (const pattern of [reference, ...source.cases.filter(row => row.stage === 'ep').map(row => row.diagramEdgeHomeFaces.map(face => edges.indexOf(face)))]) {
    assert.ok(isEven(pattern));
    if (pattern !== reference) for (let y = 0; y < 5; y++) {
      const key = conjugate(pattern, y).join(''); assert.ok(!displayed.has(key), 'Source EP patterns differ beyond whole-puzzle rotations'); displayed.add(key);
    }
    for (let y = 0; y < 5; y++) for (let auf = 0; auf < 5; auf++) covered.add(rotate(conjugate(pattern, y), auf).join(''));
  }
  assert.equal(displayed.size, 25); assert.equal(covered.size, 60);
  for (const p of allPermutations(reference)) if (isEven(p)) assert.ok(covered.has(p.join('')));
});

test('EP 5 includes its required final U and the four printed y rotations retain an explicit regrip', () => {
  const ep = cases.find(item => item.id === 'MLL-EP-05'), state = applyMegaminxAlg(identity, ep.setup), alg = ep.algorithms[0];
  assert.equal(alg.finishingAuf, 'U');
  const beforeAuf = applyMegaminxAlg(state, alg.sourceAlgorithm);
  assert.ok(isMegaminxStageSolved(beforeAuf, 'co'));
  assert.ok(!isMegaminxStageSolved(beforeAuf, 'ep'));
  assert.ok(isMegaminxStageSolved(applyMegaminxAlg(beforeAuf, 'U'), 'ep'));
  assert.deepEqual(cases.filter(item => item.algorithms[0].referenceRegrip).map(item => [item.id, item.algorithms[0].referenceRegrip]), [
    ['MLL-CP-05', "y'"], ['MLL-CP-08', 'y'], ['MLL-CP-10', 'y'], ['MLL-CP-11', "y'"],
  ]);
});
