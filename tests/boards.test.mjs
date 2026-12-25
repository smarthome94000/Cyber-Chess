import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const engine=html.slice(html.indexOf('const names ='),html.indexOf('const canvas ='));
const rules=engine.slice(0,engine.lastIndexOf('};\n}')+4);
const hit=html.slice(html.indexOf('function tableIntersection('),html.indexOf('function choosePoint('));
const grab=html.slice(html.indexOf('function beginPickup('),html.indexOf('function axes('));
const text=rules+'\n'+hit+'\n'+grab;
const context=vm.createContext({setTimeout,clearTimeout});
vm.runInContext(text+`
const spacing=.756/16,boardY=.929,floorRatio=12,carpetPieceScale=3.38,floatY=.0187;
const world=i=>(i-7.5)*spacing;
let carpetReady=true,held=null;
const game=createGame(()=>{},false);
game.reset(-1,2,1,[]);
function sculptureBuffer(){return {lo:[-.015,.92945,-.015],hi:[.015,1.00445,.015]}}
globalThis.api={game,world,boardPoint,interactiveIntersection,beginPickup,movePickup,endPickup,cancelPickup};
`,context);
const api=context.api;
const plain=x=>JSON.parse(JSON.stringify(x));
test('Both surfaces use the same logical cells, pickup/drop, and turn state',()=>{
 let g=api.game;
 const point=(col,row,surface,pick=false)=>{
  const ratio=surface==='floor'?12:1,level=surface==='floor'?.0187:.929;
  return api.interactiveIntersection([api.world(col)*ratio,level+1,api.world(row)*ratio],[0,-1,0],true,pick);
 };
 let floor=point(7,14,'floor',true),table=point(7,14,'table',true);
 assert.equal(floor.surface,'floor');assert.equal(table.surface,'table');
 assert.deepEqual(plain(api.boardPoint(floor)),[7,14]);assert.deepEqual(plain(api.boardPoint(table)),[7,14]);
 let pawn=g.grabbable(7,14);
 api.beginPickup(pawn,'mouse',floor);assert.ok(plain(g.destinations).some(([x,y])=>x===7&&y===13));
 api.movePickup(point(7,13,'floor'));api.endPickup(point(7,13,'floor'));
 assert.equal(g.exportState().turn,3);assert.equal(g.pieces.get(7+27*13).side,2);assert.equal(g.pieces.has(7+27*14),false);
 let west=g.grabbable(1,7);api.beginPickup(west,'xr',point(1,7,'table'));api.endPickup(point(2,7,'floor'));
 assert.equal(g.exportState().turn,0);assert.equal(g.pieces.get(2+27*7).side,3);
 let north=g.grabbable(7,1);api.beginPickup(north,'xr',point(7,1,'floor'));api.endPickup(point(7,5,'floor'));
 assert.equal(g.exportState().turn,0);assert.ok(g.pieces.has(7+27));assert.equal(g.selected,null);
 assert.equal(api.interactiveIntersection([0,1.6,0],[0,-1,0]).surface,'table');
 assert.equal(api.interactiveIntersection([4,1,4],[0,-1,0]),null);
 // Draw state rejects all interactions.
 const end=g.exportState();end.draw=true;g.loadState(end);assert.equal(g.grabbable(7,1),null);
});
