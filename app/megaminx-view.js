import { MEGAMINX_GEOMETRY as geometry, MEGAMINX_PIECES as pieces, checkMegaminxState } from './megaminx.js';
export const MEGAMINX_COLOURS=Object.freeze({U:'#c4c9cd',F:'#ee9cb4',R:'#f1d34f',BR:'#5f99d1',BL:'#ef9b50',L:'#70b98b',D:'#fbfaf4',DF:'#78c9bb',DR:'#9c72b5',DBR:'#da6d64',DBL:'#75cde0',DL:'#b8ca6c'});
const lerp=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const outward=(a,amount)=>[160+(a[0]-160)*amount,135+(a[1]-135)*amount];
const label=(p,text,size=13)=>`<text x="${p[0].toFixed(2)}" y="${p[1].toFixed(2)}" text-anchor="middle" dominant-baseline="middle" font-family="system-ui,sans-serif" font-size="${size}" fill="#365047">${text}</text>`;
const vertices=Array.from({length:5},(_,i)=>{const a=(36+i*72)*Math.PI/180;return[160+88*Math.sin(a),135+88*Math.cos(a)];});
const topPieces=pieces.filter(p=>p.faces.includes('U')&&p.type!=='centre');
const near=(type,p)=>topPieces.filter(x=>x.type===type).reduce((best,x)=>Math.hypot(x.position[0]-(p[0]-160)/88,x.position[2]-(p[1]-135)/88)<Math.hypot(best.position[0]-(p[0]-160)/88,best.position[2]-(p[1]-135)/88)?x:best);
/** Top stickers and the three adjacent stickers on each side expose orientation
 * and permutation, including the rear corners. Face labels denote fixed centres. */
export function megaminxSVG(state,{size=400}={}) {
  checkMegaminxState(state);
  const polygon=(points,index)=>`<polygon data-sticker="${index}" data-color="${geometry[state[index]].face}" points="${points.map(p=>p.map(v=>v.toFixed(2)).join(',')).join(' ')}" fill="${MEGAMINX_COLOURS[geometry[state[index]].face]}" stroke="#365047" stroke-width="1.15" stroke-linejoin="round"/>`;
  const inner=vertices.map(p=>outward(p,.46)),centre=geometry.findIndex(g=>g.face==='U'&&g.type==='centre');
  let drawing=polygon(inner,centre);
  for(let i=0;i<5;i++){
    const a=vertices[i],b=vertices[(i+1)%5],prev=vertices[(i+4)%5],mid=lerp(a,b,.5),pa=lerp(a,b,.28),pb=lerp(a,b,.72);
    const corner=near('corner',a),nextCorner=near('corner',b),edge=near('edge',mid),side=edge.faces.find(f=>f!=='U');
    const sticker=(piece,face)=>piece.indices.find(index=>geometry[index].face===face);
    drawing+=polygon([a,pa,inner[i],lerp(a,prev,.28)],sticker(corner,'U'));
    drawing+=polygon([pa,pb,inner[(i+1)%5],inner[i]],sticker(edge,'U'));
    drawing+=polygon([a,pa,outward(pa,1.2),outward(a,1.2)],sticker(corner,side));
    drawing+=polygon([pa,pb,outward(pb,1.2),outward(pa,1.2)],sticker(edge,side));
    drawing+=polygon([pb,b,outward(b,1.2),outward(pb,1.2)],sticker(nextCorner,side));
    const at=outward(mid,1.48);
    drawing+=`<rect x="${at[0]-15}" y="${at[1]-11}" width="30" height="22" rx="5" fill="${MEGAMINX_COLOURS[side]}" stroke="#365047" stroke-width=".6"/>`+label(at,side,12);
  }
  return `<svg class="megaminx-diagram" width="${size}" style="width:${size}px;max-width:100%;height:auto" viewBox="0 0 320 280" role="img" aria-label="Megaminx top view with adjacent side stickers and labelled reference centres"><title>Actual Megaminx last-layer stickers</title>${drawing}${label([160,135],'U · grey',12)}${label([160,265],'Front · F',13)}</svg>`;
}
