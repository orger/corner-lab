import test from 'node:test';
import assert from 'node:assert/strict';
import { CASES_MEGAMINX as cases } from '../app/catalog-megaminx.js';
import { MEGAMINX_SCRAMBLES as scrambles, MEGAMINX_SCRAMBLE_SOURCE as source } from '../app/data-megaminx.js';
import { solvedMegaminx,applyMegaminxAlg,inverseMegaminx,normalizeMegaminxAlg,parseMegaminxAlg,simplifyMegaminxAlg,
  canonicalMegaminxState,referenceMegaminxRegrip,rotationlessMegaminxAlg,megaminxStateKey,megaminxCaseKey,
  isMegaminxLowerSolved,isMegaminxStageSolved,MEGAMINX_GEOMETRY as geometry,MEGAMINX_PIECES as pieces,MEGAMINX_FACES as faces,MEGAMINX_AUFS as aufs } from '../app/megaminx.js';
import { createMegaminxDrill,previewMegaminxState,validateMegaminxAlgorithm } from '../app/megaminx-drill.js';
import { megaminxSVG } from '../app/megaminx-view.js';
const start=solvedMegaminx(),prior={co:'eo',ep:'co',cp:'ep'};
const pieceAt=(...names)=>pieces.find(p=>p.faces.length===names.length&&names.every(f=>p.faces.includes(f)));
const topSticker=piece=>piece.indices.find(i=>geometry[i].face==='U');

test('Megaminx geometry has exact physical pieces and order-five clockwise face turns',()=>{
  assert.equal(geometry.length,132);
  for(const[type,count]of[['centre',12],['edge',30],['corner',20]])assert.equal(pieces.filter(p=>p.type===type).length,count);
  for(const face of faces){
    const moved=applyMegaminxAlg(start,face);
    assert.equal(new Set(moved).size,132);
    assert.equal(moved.filter((v,i)=>v!==i).length,25,`${face}: five edges and five corners move`);
    for(const[g,i]of geometry.map((g,i)=>[g,i]))if(!g.pieceFaces.includes(face)||g.type==='centre')assert.equal(moved[i],i,`${face}: other layer held`);
    for(const p of pieces)assert.equal(new Set(p.indices.map(i=>geometry[moved[i]].pieceId)).size,1,`${face}: pieces remain joined`);
    assert.deepEqual(applyMegaminxAlg(start,Array(5).fill(face).join(' ')),start);
    const mixed=`R U2 F' ${face} BR2' L U'`;assert.deepEqual(applyMegaminxAlg(applyMegaminxAlg(start,mixed),inverseMegaminx(mixed)),start);
  }
  const u=applyMegaminxAlg(start,'U');
  assert.equal(u[topSticker(pieceAt('U','L'))],topSticker(pieceAt('U','F')),'clockwise U carries the front edge toward the left');
  assert.notDeepEqual(applyMegaminxAlg(start,'U2'),applyMegaminxAlg(start,"U2'"),'144 and minus144 are distinct');
  assert.deepEqual(start,solvedMegaminx());
});

test('Megaminx parser preserves fifth-turn direction, groups, commutators and source regrips',()=>{
  assert.equal(normalizeMegaminxAlg("R²’ U’ [F,BR] (R U)2"),"R2' U' F BR F' BR' R U R U");
  assert.equal(normalizeMegaminxAlg("(R U2)'"),"U2' R'");
  assert.equal(normalizeMegaminxAlg('[R:U]'),'R U R\'');
  assert.equal(simplifyMegaminxAlg("U2 U2 U R R' F F F"),"F2'");
  for(const bad of [null,'R3','R4',"R''",'Rw','x','R++','(R','[R U]','(R)0','(R)101','<invalid>','('.repeat(31)+'R'+')'.repeat(31),'R '.repeat(10001)])assert.throws(()=>parseMegaminxAlg(bad));
  for(const bad of [null,[],Array(132).fill(0),Array.from({length:132},(_,i)=>i+1)])assert.throws(()=>applyMegaminxAlg(bad,'R'));
  for(const turn of aufs){const yaw=turn.replace('U','y'),state=applyMegaminxAlg(start,yaw);assert.deepEqual(canonicalMegaminxState(state),start);assert.deepEqual(applyMegaminxAlg(state,referenceMegaminxRegrip(state)),start);}
  for(const c of cases)for(const a of c.algorithms){const flat=rotationlessMegaminxAlg(a.alg);assert.ok(!flat.includes('y'));assert.deepEqual(applyMegaminxAlg(start,flat),applyMegaminxAlg(start,a.alg));}
});

test('Megaminx stage goals distinguish orientation, permutation and a damaged lower layer',()=>{
  for(const c of cases){
    const state=applyMegaminxAlg(start,c.setup);
    assert.ok(isMegaminxLowerSolved(state),c.id);
    if(prior[c.stage])assert.ok(isMegaminxStageSolved(state,prior[c.stage]),c.id);
    assert.ok(!isMegaminxStageSolved(state,c.stage),`${c.id}: unsolved selected step`);
    assert.equal(megaminxCaseKey(state,c.stage),c.caseKey);
    for(const a of c.algorithms)assert.ok(isMegaminxStageSolved(applyMegaminxAlg(state,a.alg),c.stage));
  }
  for(const stage of ['eo','co','ep','cp'])assert.ok(!isMegaminxStageSolved(applyMegaminxAlg(start,'R'),stage));
  assert.throws(()=>isMegaminxStageSolved(start,'unknown'));
  assert.throws(()=>megaminxCaseKey(applyMegaminxAlg(start,'R'),'eo'));
});

test('All 312 Megaminx alternative routes preserve their stage, avoid inverse snippets and have no identity padding',()=>{
  assert.equal(source.preparedScrambles,312);let total=0;
  for(const c of cases){const pool=scrambles[c.id];assert.equal(pool.length,8);assert.equal(new Set(pool).size,8);
    for(const text of pool){const moves=parseMegaminxAlg(text);assert.ok(moves.length>=8&&moves.length<=30);assert.ok(moves.every(m=>m.face!=='y'));
      let state=start;const seen=new Set([megaminxStateKey(state)]);
      for(const token of text.split(' ')){state=applyMegaminxAlg(state,token);const key=megaminxStateKey(state);assert.ok(!seen.has(key),`${c.id}: no repeated full state`);seen.add(key);}
      assert.equal(megaminxCaseKey(state,c.stage),c.caseKey);if(prior[c.stage])assert.ok(isMegaminxStageSolved(state,prior[c.stage]));
      for(const a of c.algorithms){assert.ok(!` ${text} `.includes(` ${rotationlessMegaminxAlg(inverseMegaminx(a.alg))} `));assert.ok(isMegaminxStageSolved(applyMegaminxAlg(state,a.alg),c.stage));}
      total++;
    }
  }
  assert.equal(total,312);
});

test('Every Megaminx route and all five starting AUFs replay to the selected goal with the chosen solution',()=>{
  let generated=0;
  for(const c of cases)for(const a of c.algorithms){
    assert.equal(validateMegaminxAlgorithm(c.id,a.alg).valid,true);
    const direct=createMegaminxDrill({caseId:c.id,alg:a.alg,scrambleStyle:'provided'});assert.equal(direct.initialAuf,'');assert.equal(direct.solution,a.alg);assert.ok(isMegaminxStageSolved(applyMegaminxAlg(direct.state,direct.solution),c.stage));generated++;
    assert.deepEqual(previewMegaminxState(c.id),applyMegaminxAlg(start,c.setup));assert.deepEqual(previewMegaminxState(a.alg),applyMegaminxAlg(start,c.setup));
    for(let route=0;route<8;route++)for(let auf=0;auf<5;auf++){
      const values=[(route+.5)/8,(auf+.5)/5];const drill=createMegaminxDrill({caseId:c.id,alg:a.alg,random:()=>values.shift()});
      assert.equal(drill.initialAuf,aufs[auf]);assert.equal(drill.scramble,[scrambles[c.id][route],aufs[auf]].filter(Boolean).join(' '));
      assert.deepEqual(drill.state,applyMegaminxAlg(start,drill.scramble));assert.ok(isMegaminxStageSolved(applyMegaminxAlg(drill.state,drill.solution),c.stage));generated++;
    }
  }
  assert.equal(generated,1599);assert.deepEqual(previewMegaminxState(''),start);
});

test('Megaminx custom y regrips work and malformed or mismatched requests are rejected',()=>{
  const item=cases[0],custom=item.algorithms[0].alg+' y';assert.ok(validateMegaminxAlgorithm(item.id,custom).valid);
  for(const style of ['provided','disguised']){const drill=createMegaminxDrill({caseId:item.id,alg:custom,scrambleStyle:style,random:()=>.5});assert.ok(isMegaminxStageSolved(applyMegaminxAlg(drill.state,drill.solution),'eo'));}
  assert.equal(validateMegaminxAlgorithm(item.id,'R').valid,false);assert.equal(validateMegaminxAlgorithm(item.id,'').valid,false);assert.equal(validateMegaminxAlgorithm('missing','U').valid,false);
  assert.throws(()=>createMegaminxDrill({caseId:'missing'}));assert.throws(()=>createMegaminxDrill({caseId:item.id,orientation:'y'}));assert.throws(()=>createMegaminxDrill({caseId:item.id,scrambleStyle:'long'}));
  for(const value of [-1,1,NaN,Infinity])assert.throws(()=>createMegaminxDrill({caseId:item.id,random:()=>value}));
  assert.deepEqual(start,solvedMegaminx());
});

test('Megaminx diagrams show every top and adjacent side sticker in its actual colour',()=>{
  const state=applyMegaminxAlg(start,cases.at(-1).setup),svg=megaminxSVG(state,{size:265});
  assert.ok(!/NaN|undefined/.test(svg));assert.match(svg,/width:265px;max-width:100%/);
  const drawn=[...svg.matchAll(/data-sticker="(\d+)" data-color="([A-Z]+)"/g)];assert.equal(drawn.length,26);assert.equal(new Set(drawn.map(m=>m[1])).size,26);
  for(const[,index,colour]of drawn){assert.equal(colour,geometry[state[Number(index)]].face);assert.ok(geometry[Number(index)].pieceFaces.includes('U'));}
  assert.equal(drawn.filter(m=>geometry[Number(m[1])].face==='U').length,11);
  for(const face of ['F','R','BR','BL','L'])assert.equal(drawn.filter(m=>geometry[Number(m[1])].face===face).length,3);
  assert.deepEqual(state,applyMegaminxAlg(start,cases.at(-1).setup));
});
