import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createServer } from 'node:net';
import { setTimeout as delay } from 'node:timers/promises';
const live=process.env.CYBER_CHESS_API;
test('Freestyle and seated rooms enforce legal, atomic turns',async t=>{
  let child,base=live;
  if(!base){
    const reservation=createServer();reservation.listen(0,'127.0.0.1');await once(reservation,'listening');
    const port=reservation.address().port;await new Promise(resolve=>reservation.close(resolve));
    base='http://127.0.0.1:'+port;
    child=spawn(process.execPath,['multiplayer-server.mjs'],{env:{...process.env,PORT:String(port)},stdio:'inherit'});
    t.after(()=>child.kill());
  }
  for(let i=0;i<60;i++){
    try{if((await fetch(base+'/healthz')).ok)break}catch{}
    if(i===59)assert.fail('Room API did not start');
    await delay(250);
  }
  const guests=Array.from({length:6},()=>randomUUID());
  async function request(path,body,token){
    const res=await fetch(base+'/api/rooms'+path,{method:body?'POST':'GET',headers:body?{'Content-Type':'application/json'}:{'X-Room-Guest':token},body:body?JSON.stringify({...body,token}):undefined});
    return [res.status,await res.json()];
  }
  const make=(mode,count=4)=>request('',{mode,count,first:2,direction:1},guests[0]);
  const join=(id,token)=>request('/'+id,{action:'join'},token);
  const move=(id,token,ply,move)=>request('/'+id,{action:'move',ply,move},token);
  const get=(id,token)=>request('/'+id,null,token);
  let [status,room]=await make('freestyle');
  assert.equal(status,201);assert.equal(room.mode,'freestyle');assert.equal(room.state.turn,2);assert.deepEqual(room.state.bots,[]);
  const id=room.id;
  for(let i=1;i<5;i++){const [code,joined]=await join(id,guests[i]);assert.equal(code,200);assert.equal(joined.joined,i+1)}
  assert.equal((await move(id,guests[5],0,[7,14,7,13]))[0],403);
  assert.equal((await move(id,guests[1],0,[7,1,7,2]))[0],409);
  assert.equal((await move(id,guests[1],0,[7,14,7,10]))[0],409);
  const simultaneous=await Promise.all([move(id,guests[1],0,[7,14,7,13]),move(id,guests[4],0,[6,14,6,13])]);
  assert.deepEqual(simultaneous.map(x=>x[0]).sort(),[200,409]);
  let [,state]=await get(id,guests[0]);assert.equal(state.state.turn,3);assert.equal(state.state.history.length,1);
  // A single visitor may play three different teams consecutively.
  for(const [ply,coords,next] of [[1,[1,7,2,7],0],[2,[7,1,7,2],1],[3,[14,7,13,7],2]]){
    const [code,result]=await move(id,guests[4],ply,coords);
    assert.equal(code,200);assert.equal(result.state.turn,next);assert.equal(result.state.history.length,ply+1);
  }
  assert.deepEqual((await get(id,guests[0]))[1].state,(await get(id,guests[4]))[1].state);
  assert.equal((await move(id,guests[4],3,[8,14,8,13]))[0],409);
  // Rejoin retains membership and match state.
  assert.equal((await join(id,guests[4]))[1].joined,5);
  [,room]=await make('seated',2);assert.equal(room.state,null);
  let [,other]=await join(room.id,guests[1]);assert.equal(other.state.turn,2);
  assert.equal((await move(room.id,guests[1],0,[7,14,7,13]))[0],409);
  assert.equal((await move(room.id,guests[0],0,[7,14,7,13]))[0],200);
  const [code,after]=await move(room.id,guests[1],1,[1,7,2,7]);
  assert.equal(code,200);assert.equal(after.state.turn,2);assert.equal(after.state.history.length,4);
  assert.deepEqual(after.state.bots,[0,1]);
});
