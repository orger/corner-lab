/** Rebuild the attributed 39-case Megaminx last-layer catalogue.
 * Source diagram signatures are independently transcribed from the supplied
 * CubeSkills PDF, so verification checks more than inverse round trips.
 */
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { solvedMegaminx, applyMegaminxAlg, inverseMegaminx, normalizeMegaminxAlg,
  referenceMegaminxRegrip, isMegaminxLowerSolved, isMegaminxStageSolved,
  megaminxCaseKey, MEGAMINX_GEOMETRY as geometry, MEGAMINX_PIECES as pieces } from '../app/megaminx.js';

const source = JSON.parse(fs.readFileSync(new URL('./megaminx-catalog-source.json', import.meta.url)));
const identity = solvedMegaminx(), groups = ['EO', 'CO', 'EP', 'CP'];
const expectedCounts = { EO: 3, CO: 16, EP: 5, CP: 15 };
const names = { eo: 'Edge orientation', co: 'Corner orientation', ep: 'Edge permutation', cp: 'Corner permutation' };
const corners = source.diagramCornerOrder.map(faces => pieces.find(p => p.type === 'corner' && faces.every(f => p.faces.includes(f))));
const edgeSide = face => geometry.findIndex(g => g.type === 'edge' && g.face === face && g.pieceFaces.includes('U'));
const edgeUp = face => geometry.findIndex(g => g.type === 'edge' && g.face === 'U' && g.pieceFaces.includes(face));
const signature = (state, stage) => stage === 'eo'
  ? source.diagramEdgeOrder.filter(face => geometry[state[edgeUp(face)]].face !== 'U')
  : stage === 'co' ? corners.map(p => geometry[p.indices.find(i => geometry[state[i]].face === 'U')].face)
  : stage === 'ep' ? source.diagramEdgeOrder.map(face => geometry[state[edgeSide(face)]].face)
  : corners.map(p => corners.findIndex(home => home.id === geometry[state[p.indices[0]]].pieceId));
const expectedSignature = row => row.diagramFlippedEdges ?? row.diagramCornerUStickerFaces ?? row.diagramEdgeHomeFaces ?? row.diagramCornerHomeIndices;
const cases = source.cases.map(row => {
  const group = row.stage.toUpperCase(), id = `MLL-${group}-${String(row.number).padStart(2, '0')}`;
  // The printed *2 is repetition, not a commutator. Preserve it in sourceAlgorithm.
  const expanded = row.algorithm.replace(/^\[(.*)\]\s*\*2$/, '($1)2');
  const referenceRegrip = referenceMegaminxRegrip(applyMegaminxAlg(identity, expanded));
  // EP 5's printed sequence finishes one U' away from the source's centre colours.
  const finishingAuf = row.stage === 'ep' && row.number === 5 ? 'U' : '';
  const alg = normalizeMegaminxAlg(`${expanded} ${finishingAuf} ${referenceRegrip}`);
  const setup = inverseMegaminx(alg), state = applyMegaminxAlg(identity, setup);
  assert.ok(isMegaminxLowerSolved(state), `${id}: source setup must preserve lower layers.`);
  const previous = { co: 'eo', ep: 'co', cp: 'ep' }[row.stage];
  if (previous) assert.ok(isMegaminxStageSolved(state, previous), `${id}: previous stage must be complete.`);
  assert.ok(!isMegaminxStageSolved(state, row.stage), `${id}: source case must be unsolved.`);
  assert.deepEqual(signature(state, row.stage), expectedSignature(row), `${id}: source diagram differs.`);
  assert.deepEqual(applyMegaminxAlg(state, alg), identity, `${id}: solution must restore every sticker.`);
  const description = row.stage === 'eo' ? `${row.diagramFlippedEdges.length} flipped edges`
    : row.stage === 'co' ? `${row.diagramCornerUStickerFaces.filter(f => f !== 'U').length} twisted corners`
    : row.stage === 'ep' ? `${row.diagramEdgeHomeFaces.filter((face, i) => face !== source.diagramEdgeOrder[i]).length} misplaced edges`
    : `${row.diagramCornerHomeIndices.filter((home, i) => home !== i).length} misplaced corners`;
  const algorithmId = `${id}-cubeskills`;
  return { id, displayId: id, puzzle: 'megaminx', set: 'MLL', stage: row.stage, group,
    name: `${group} ${row.number} · ${description}`, sourceNumber: row.number,
    sourcePage: row.page, sourceRow: row.row, sourceColumn: row.column,
    recognition: description, caseKey: megaminxCaseKey(state, row.stage), setup,
    defaultAlgorithmId: algorithmId, algorithms: [{ id: algorithmId, alg, label: finishingAuf ? 'CubeSkills · includes final U' : 'CubeSkills',
      source: `${source.publisher} · ${source.authors.join(' & ')}`, sourceUrl: source.sourceUrl,
      sourceCase: `${names[row.stage]} ${row.number}`, sourceAlgorithm: row.algorithm,
      finishingAuf, referenceRegrip }] };
});
assert.equal(cases.length, 39);
for (const group of groups) {
  const groupCases = cases.filter(item => item.group === group);
  assert.equal(groupCases.length, expectedCounts[group], group);
  assert.equal(new Set(groupCases.map(item => item.caseKey)).size, expectedCounts[group], `${group}: distinct patterns`);
}
const metadata = { title: source.title, authors: source.authors, publisher: source.publisher,
  sourceUrl: source.sourceUrl, tutorialUrl: source.tutorialUrl, transcribed: source.transcribed,
  cases: cases.length, algorithms: cases.length, groupCounts: expectedCounts,
  referenceGrip: 'Grey U; front pink, right yellow, back-right blue, back-left orange, left green.',
  corrections: [{ caseId: 'MLL-EP-05', finishingAuf: 'U', reason: 'Aligns the completed edges to the centre colours shown in the source diagram.' }],
  referenceRegrips: cases.filter(item => item.algorithms[0].referenceRegrip).map(item => ({ caseId: item.id, regrip: item.algorithms[0].referenceRegrip })) };
fs.writeFileSync(new URL('../app/catalog-megaminx.js', import.meta.url), `/** Generated by scripts/build-megaminx-catalog.mjs.\n * Functional algorithms from the supplied CubeSkills Megaminx 4 Look Last Layer\n * sheet by Feliks Zemdegs and Andy Klise. Case numbering follows reading order\n * within each EO/CO/EP/CP section. Diagrams are generated by Corner Lab.\n */\nexport const MEGAMINX_SOURCE = ${JSON.stringify(metadata, null, 2)};\nexport const GROUPS_MEGAMINX = ${JSON.stringify(groups)};\nexport const SETS_MEGAMINX = ['MLL'];\nexport const CASES_MEGAMINX = ${JSON.stringify(cases, null, 2)};\n`);
fs.writeFileSync(new URL('./megaminx-catalog-report.json', import.meta.url), JSON.stringify({ ...metadata, sourceDiagramsVerified: cases.length, allLowerLayersPreserved: true, allPreviousStagesPreserved: true }, null, 2) + '\n');
console.log(JSON.stringify(metadata, null, 2));
