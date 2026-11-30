/** Exact labelled-sticker Megaminx geometry. U is grey; its five neighbours
 * clockwise around the puzzle are F pink, R yellow, BR blue, BL orange, L green.
 * Face turns are 72 degrees clockwise viewed from outside. Unlike a cube,
 * a double turn and its inverse are different moves. y rotates the whole puzzle
 * through 72 degrees in the U direction. */
const TAU = 2 * Math.PI, EPS = 1e-7;
const dot = (a,b) => a.reduce((sum,x,i)=>sum+x*b[i],0);
const add = (a,b) => a.map((x,i)=>x+b[i]);
const scale = (a,s) => a.map(x=>x*s);
const cross = (a,b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit = a => scale(a,1/Math.sqrt(dot(a,a)));
const normalMap = {U:[0,1,0]};
const ring = ['F','R','BR','BL','L'];
for (const [i,name] of ring.entries()) normalMap[name] = [2/Math.sqrt(5)*Math.sin(i*TAU/5),1/Math.sqrt(5),2/Math.sqrt(5)*Math.cos(i*TAU/5)];
normalMap.D=[0,-1,0];
for (const name of ring) normalMap[`D${name}`]=scale(normalMap[name],-1);
export const MEGAMINX_FACES=Object.freeze(Object.keys(normalMap));
export const MEGAMINX_NORMALS=Object.freeze(Object.fromEntries(Object.entries(normalMap).map(([k,v])=>[k,Object.freeze(v)])));
const adjacent = (a,b) => Math.abs(dot(normalMap[a],normalMap[b])-1/Math.sqrt(5))<EPS;
const pieces=[];
for(const face of MEGAMINX_FACES) pieces.push({type:'centre',faces:[face],position:normalMap[face]});
for(let i=0;i<12;i++)for(let j=i+1;j<12;j++) {
  const a=MEGAMINX_FACES[i],b=MEGAMINX_FACES[j];
  if(!adjacent(a,b))continue;
  pieces.push({type:'edge',faces:[a,b],position:unit(add(normalMap[a],normalMap[b]))});
  for(let k=j+1;k<12;k++) {
    const c=MEGAMINX_FACES[k];
    if(adjacent(a,c)&&adjacent(b,c))pieces.push({type:'corner',faces:[a,b,c],position:unit(add(add(normalMap[a],normalMap[b]),normalMap[c]))});
  }
}
const geometry=[];
for(const [pieceId,piece] of pieces.entries()) for(const face of piece.faces)geometry.push(Object.freeze({face,pieceId,type:piece.type,pieceFaces:Object.freeze([...piece.faces]),position:Object.freeze([...piece.position]),normal:normalMap[face]}));
export const MEGAMINX_GEOMETRY=Object.freeze(geometry);
export const MEGAMINX_PIECES=Object.freeze(pieces.map((piece,pieceId)=>Object.freeze({...piece,id:pieceId,indices:Object.freeze(geometry.flatMap((sticker,i)=>sticker.pieceId===pieceId?[i]:[]))})));
export const MEGAMINX_CENTRES=Object.freeze(geometry.flatMap((s,i)=>s.type==='centre'?[i]:[]));
export const MEGAMINX_AUFS=Object.freeze(['','U','U2',"U2'","U'"]);
const key=(p,n)=>`${p.map(x=>Math.round(x*1e6))}/${n.map(x=>Math.round(x*1e6))}`;
const index=new Map(geometry.map((s,i)=>[key(s.position,s.normal),i]));
function rotate(v,axis,angle) {const c=Math.cos(angle),s=Math.sin(angle);return add(add(scale(v,c),scale(cross(axis,v),s)),scale(axis,dot(axis,v)*(1-c)));}
const permutations=new Map();
for(const face of [...MEGAMINX_FACES,'y']) {
  const axis=normalMap[face==='y'?'U':face];
  const first=geometry.map((s,i)=>face==='y'||s.pieceFaces.includes(face)?index.get(key(rotate(s.position,axis,-TAU/5),rotate(s.normal,axis,-TAU/5))):i);
  if(first.some(i=>i===undefined)||new Set(first).size!==132)throw new Error(`Invalid Megaminx geometry for ${face}.`);
  let perm=geometry.map((_,i)=>i);
  for(let turns=1;turns<5;turns++){perm=perm.map(i=>first[i]);permutations.set(`${face}/${turns}`,perm);}
}
const invertMoves=moves=>[...moves].reverse().map(m=>({...m,turns:5-m.turns}));
export const megaminxMoveText=({face,turns})=>face+(['','','2',"2'","'"][turns]);
export function parseMegaminxAlg(algorithm='') {
  if(typeof algorithm!=='string')throw new TypeError('Algorithm must be text.');
  if(algorithm.length>200000)throw new Error('Algorithm is too long.');
  const source=algorithm.replace(/[’′`]/g,"'").replace(/²/g,'2');let cursor=0,depth=0;
  const skip=()=>{while(/\s/.test(source[cursor]||'')&&cursor<source.length)cursor++;};
  function suffix(moves){skip();let count=1;if(/\d/.test(source[cursor]||'')){const start=cursor;while(/\d/.test(source[cursor]||''))cursor++;count=Number(source.slice(start,cursor));if(count<1||count>100)throw new Error('Group repetition must be between 1 and 100.');}if(moves.length*count>10000)throw new Error('Algorithm has too many moves.');let result=Array.from({length:count},()=>moves).flat();if(source[cursor]==="'"){cursor++;result=invertMoves(result);}return result;}
  function seq(stops=''){if(++depth>30)throw new Error('Algorithm nesting is too deep.');const result=[];while(cursor<source.length){skip();if(cursor>=source.length||stops.includes(source[cursor]))break;if(source[cursor]==='('){cursor++;const group=seq(')');if(source[cursor]!==')')throw new Error('Unclosed algorithm group.');cursor++;result.push(...suffix(group));}else if(source[cursor]==='['){cursor++;const a=seq(',:]'),sep=source[cursor++];if(![',',':'].includes(sep))throw new Error('Use [A,B] or [A:B].');const b=seq(']');if(source[cursor]!==']')throw new Error('Unclosed commutator.');cursor++;result.push(...suffix(sep===','?[...a,...b,...invertMoves(a),...invertMoves(b)]:[...a,...b,...invertMoves(a)]));}else{const token=source.slice(cursor).match(/^(DBR|DBL|DF|DR|DL|BR|BL|[URFLDy])(2'?|'2|')?/);if(!token)throw new Error(`Unsupported Megaminx notation at “${source.slice(cursor,cursor+16)}”.`);cursor+=token[0].length;result.push({face:token[1],turns:token[2]?.includes('2')?(token[2].includes("'")?3:2):token[2]?4:1});}if(result.length>10000)throw new Error('Algorithm has too many moves.');}depth--;return result;}
  const result=seq();skip();if(cursor!==source.length)throw new Error('Unexpected algorithm delimiter.');return result;
}
export const formatMegaminxAlg=moves=>moves.map(megaminxMoveText).join(' ');
export const normalizeMegaminxAlg=alg=>formatMegaminxAlg(parseMegaminxAlg(alg));
export const inverseMegaminx=alg=>formatMegaminxAlg(invertMoves(parseMegaminxAlg(alg)));
export function simplifyMegaminxAlg(alg){const result=[];for(const move of parseMegaminxAlg(alg)){const last=result.at(-1);if(last?.face===move.face){last.turns=(last.turns+move.turns)%5;if(!last.turns)result.pop();}else result.push({...move});}return formatMegaminxAlg(result);}
export const solvedMegaminx=()=>geometry.map((_,i)=>i);
export function checkMegaminxState(state){if(!Array.isArray(state)||state.length!==132||new Set(state).size!==132||state.some(v=>!Number.isInteger(v)||v<0||v>=132))throw new Error('Invalid Megaminx sticker state.');return state;}
export function applyMegaminxAlg(state,algorithm=''){let result=checkMegaminxState(state).slice();for(const move of parseMegaminxAlg(algorithm)){const perm=permutations.get(`${move.face}/${move.turns}`),next=Array(132);result.forEach((v,i)=>{next[perm[i]]=v;});result=next;}return result;}
export const megaminxStateKey=state=>checkMegaminxState(state).join(',');
export function megaminxFacelets(state){checkMegaminxState(state);return Object.fromEntries(MEGAMINX_FACES.map(face=>[face,geometry.flatMap((s,i)=>s.face===face?[{index:i,colour:geometry[state[i]].face,pieceId:s.pieceId,type:s.type,position:s.position}]:[])]));}
export function referenceMegaminxRegrip(state){checkMegaminxState(state);for(const turn of MEGAMINX_AUFS){const y=turn.replace('U','y'),next=applyMegaminxAlg(state,y);if(MEGAMINX_CENTRES.every(i=>next[i]===i))return y;}throw new Error('The Megaminx centres are not in the supported U-axis reference grip.');}
export const canonicalMegaminxState=state=>applyMegaminxAlg(state,referenceMegaminxRegrip(state));
export function isMegaminxLowerSolved(state){const s=canonicalMegaminxState(state);return geometry.every((g,i)=>g.pieceFaces.includes('U')||s[i]===i);}
export function isMegaminxStageSolved(state,stage){stage=stage.toLowerCase();if(!['eo','co','ep','cp'].includes(stage))throw new Error('Unknown Megaminx last-layer step.');const s=canonicalMegaminxState(state);if(!isMegaminxLowerSolved(s))return false;const top=geometry.flatMap((g,i)=>g.face==='U'&&g.type!=='centre'?[i]:[]);if(!top.filter(i=>geometry[i].type==='edge').every(i=>geometry[s[i]].face==='U'))return false;if(stage==='eo')return true;if(!top.every(i=>geometry[s[i]].face==='U'))return false;if(stage==='co')return true;if(!geometry.every((g,i)=>g.type!=='edge'||s[i]===i))return false;return stage==='ep'||s.every((v,i)=>v===i);}
/** Stage projection in the fixed reference grip. Later-stage identity and
 * orientation are intentionally ignored when they are outside this step. */
export function megaminxCaseKey(state,stage){
  stage=stage.toLowerCase();const s=canonicalMegaminxState(state);
  if(!isMegaminxLowerSolved(s))throw new Error('Complete the lower Megaminx layers before last-layer practice.');
  const topPieces=MEGAMINX_PIECES.filter(p=>p.faces.includes('U')&&p.type!=='centre');
  if(stage==='eo')return topPieces.filter(p=>p.type==='edge').map(p=>geometry[s[p.indices.find(i=>geometry[i].face==='U')]].face==='U'?'1':'0').join('');
  if(stage==='co')return topPieces.filter(p=>p.type==='corner').map(p=>geometry[p.indices.find(i=>geometry[s[i]].face==='U')??-1]?.face??'?').join(',');
  if(stage==='ep'||stage==='cp')return topPieces.filter(p=>p.type===(stage==='ep'?'edge':'corner')).map(p=>geometry[s[p.indices[0]]].pieceId).join(',');
  throw new Error('Unknown Megaminx last-layer step.');
}
const yawFaceMaps=new Map();
/** Rewrite supported y regrips as fixed-reference face names. A remaining
 * whole-puzzle rotation is retained only when the input has a net regrip. */
export function rotationlessMegaminxAlg(algorithm){
  let yaw=0;const result=[];
  for(const move of parseMegaminxAlg(algorithm)){
    if(move.face==='y'){yaw=(yaw+move.turns)%5;continue;}
    const key=`${yaw}/${move.face}`;
    if(!yawFaceMaps.has(key)){
      const y=yaw?megaminxMoveText({face:'y',turns:yaw}):'';
      const candidate=applyMegaminxAlg(solvedMegaminx(),`${y} ${move.face} ${inverseMegaminx(y)}`);
      const face=MEGAMINX_FACES.find(f=>applyMegaminxAlg(solvedMegaminx(),f).every((v,i)=>v===candidate[i]));
      if(!face)throw new Error('Unsupported Megaminx regrip mapping.');yawFaceMaps.set(key,face);
    }
    result.push({face:yawFaceMaps.get(key),turns:move.turns});
  }
  if(yaw)result.push({face:'y',turns:yaw});
  return simplifyMegaminxAlg(formatMegaminxAlg(result));
}
