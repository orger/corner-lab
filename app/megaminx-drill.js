import { CASES_MEGAMINX } from './catalog-megaminx.js';
import { MEGAMINX_SCRAMBLES } from './data-megaminx.js';
import { solvedMegaminx,applyMegaminxAlg,inverseMegaminx,normalizeMegaminxAlg,rotationlessMegaminxAlg,
  referenceMegaminxRegrip,isMegaminxStageSolved,megaminxCaseKey,MEGAMINX_AUFS } from './megaminx.js';
const cases=new Map(CASES_MEGAMINX.map(item=>[item.id,item]));
const start=solvedMegaminx();
function referenceSetup(algorithm){
  const regrip=referenceMegaminxRegrip(applyMegaminxAlg(start,algorithm));
  return rotationlessMegaminxAlg(`${inverseMegaminx(regrip)} ${inverseMegaminx(algorithm)}`);
}
export function validateMegaminxAlgorithm(caseId,text){
  const item=typeof caseId==='object'?caseId:cases.get(caseId);
  if(!item)return{valid:false,reason:'Unknown Megaminx last-layer case.'};
  try{
    const algorithm=normalizeMegaminxAlg(text);
    if(!algorithm)throw new Error('Choose a nonempty algorithm for this last-layer case.');
    const state=applyMegaminxAlg(start,item.setup);
    if(!isMegaminxStageSolved(applyMegaminxAlg(state,algorithm),item.stage))throw new Error(`This algorithm does not complete ${item.group} while preserving the earlier steps.`);
    return{valid:true,algorithm};
  }catch(error){return{valid:false,reason:error.message};}
}
export function previewMegaminxState(algorithmOrCaseId){
  if(!algorithmOrCaseId)return solvedMegaminx();
  const item=typeof algorithmOrCaseId==='object'?algorithmOrCaseId:cases.get(algorithmOrCaseId)||CASES_MEGAMINX.find(c=>c.algorithms.some(a=>a.alg===algorithmOrCaseId));
  return applyMegaminxAlg(start,item?.setup??referenceSetup(algorithmOrCaseId));
}
export function createMegaminxDrill({caseId='',alg,orientation='',scrambleStyle='disguised',random=Math.random}={}){
  if(orientation!=='')throw new Error('Megaminx uses the illustrated grey-top reference grip.');
  if(!['provided','disguised'].includes(scrambleStyle))throw new Error('Unknown Megaminx setup style.');
  const item=cases.get(caseId);if(!item)throw new Error('Unknown Megaminx last-layer case.');
  const checked=validateMegaminxAlgorithm(item,alg??item.algorithms.find(a=>a.id===item.defaultAlgorithmId)?.alg??item.algorithms[0].alg);
  if(!checked.valid)throw new Error(checked.reason);
  const next=()=>{const value=random();if(!Number.isFinite(value)||value<0||value>=1)throw new Error('Random selection must be between zero and one.');return value;};
  const direct=referenceSetup(checked.algorithm),pool=(MEGAMINX_SCRAMBLES[item.id]||[]).filter(s=>!` ${s} `.includes(` ${direct} `));
  if(scrambleStyle==='disguised'&&!pool.length)throw new Error('No disguised setup is available for this Megaminx case.');
  const base=scrambleStyle==='provided'?direct:pool[Math.floor(next()*pool.length)];
  const initialAuf=scrambleStyle==='provided'?'':MEGAMINX_AUFS[Math.floor(next()*MEGAMINX_AUFS.length)];
  const scramble=[base,initialAuf].filter(Boolean).join(' '),solution=[inverseMegaminx(initialAuf),checked.algorithm].filter(Boolean).join(' ');
  const reference=applyMegaminxAlg(start,base),state=applyMegaminxAlg(reference,initialAuf);
  if(megaminxCaseKey(reference,item.stage)!==item.caseKey||!isMegaminxStageSolved(applyMegaminxAlg(state,solution),item.stage))throw new Error('The Megaminx setup does not match the selected solution.');
  return{caseId,stage:item.stage,state,setup:'',scramble,solution,orientation:'',scrambleStyle,initialAuf};
}
