const names = ["North", "East", "South", "West"];
const forward = [[0,1],[-1,0],[0,-1],[1,0]];
const key = (x,y) => x + 27*y;
function zone(x,y) {
  if(x<0||x>=16||y<0||y>=16) return -2;
  if(x>=4&&x<12) return y<4?0:y>=12?2:-1;
  return y>=4&&y<12?(x<4?3:1):-2;
}
const points=[];
for(let y=0;y<16;y++) for(let x=0;x<16;x++) if(zone(x,y)!==-2) points.push([x,y]);
const ids = new Map(points.map(([x,y],index)=>[key(x,y),index+1]));

const pieceNames={G:'King',Q:'Queen',T:'Rook',N:'Knight',B:'Bishop',P:'Pawn'};
const values={G:100,Q:9,T:5,N:3,B:3,P:1};
function createGame(onChange,scheduleBots=true){
 let pieces,active,turn,direction,openingSeat,bots,selected,remote,timer,match,history,quiet,draw;
 const undo=[];
 function state(){
  return {pieces:[...pieces],active:[...active],turn,direction,openingSeat,bots:[...bots],history:history.slice(),quiet,draw};
 }
 function restore(s){
  pieces=new Map(s.pieces);active=new Set(s.active);bots=new Set(s.bots);
  ({turn,direction,openingSeat,quiet=0,draw=false}=s);
  history=s.history.slice();selected=null;
 }
 function reset(seat=0,first=seat<0?0:seat,dir=1,botSeats=seat<0?[]:[0,1,2,3].filter(i=>i!==seat),mode=null){
  pieces=new Map();
  for(let side=0;side<4;side++)for(let i=0;i<8;i++)for(let d=0;d<2;d++){
   let x=i+4,y=d;
   for(let j=0;j<side;j++)[x,y]=[15-y,x];
   const type=d?'P':(side%2?'TNBGQBNT':'TNBQGBNT')[i];
   pieces.set(key(x,y),{side,x,y,type,court:true});
  }
  active=new Set([0,1,2,3]);turn=openingSeat=first;direction=dir;bots=new Set(botSeats);
  match=mode;remote=selected=null;history=[];quiet=undo.length=0;draw=false;render();
 }
 function pattern(p,x,y,attack=false){
  const dx=x-p.x,dy=y-p.y,a=Math.abs(dx),b=Math.abs(dy);
  if(!Number.isInteger(x)||!Number.isInteger(y)||zone(x,y)===-2||!(a+b))return false;
  const target=pieces.get(key(x,y));
  if(!attack&&target?.side===p.side)return false;
  switch(p.type){
   case 'G':return Math.max(a,b)===1;
   case 'N':return a*b===2;
   case 'P':{
    const [u,v]=forward[p.side],step=dx*u+dy*v;
    if(zone(p.x,p.y)===-1)return a+b===1&&(zone(x,y)!==p.side||!!target);
    if(attack||target)return step===1&&a===1&&b===1;
    return (a===0||b===0)&&(step===1||(!p.moved&&step===2&&!pieces.has(key(p.x+u,p.y+v))));
   }
   case 'T':if(a&&b)return false;break;
   case 'B':if(a!==b)return false;break;
   case 'Q':if(a&&b&&a!==b)return false;break;
   default:return false;
  }
  for(let n=1;n<Math.max(a,b);n++){
   const i=p.x+n*Math.sign(dx),j=p.y+n*Math.sign(dy);
   if(zone(i,j)===-2||pieces.has(key(i,j)))return false;
  }
  return true;
 }
 function attacked(side,x,y){
  for(const p of pieces.values())if(p.side!==side&&pattern(p,x,y,true))return true;
  return false;
 }
 function king(side){return [...pieces.values()].find(p=>p.side===side&&p.type==='G')}
 function check(side){const k=king(side);return !k||attacked(side,k.x,k.y)}
 function legal(p,x,y){
  if(!pattern(p,x,y))return false;
  const to=key(x,y),target=pieces.get(to);
  if(target?.type==='G')return false;
  const old=pieces;pieces=new Map(old);pieces.delete(key(p.x,p.y));pieces.set(to,{...p,x,y});
  const safe=!check(p.side);pieces=old;return safe;
 }
 function* moves(side){
  for(const p of pieces.values())if(p.side===side)for(const [x,y] of points)if(legal(p,x,y))yield [p,x,y];
 }
 function over(){return active.size<2||draw}
 function human(){return !over()&&(remote?remote.seat===turn:!bots.has(turn))}
 function play(p,x,y){
  if(remote){remote.move([p.x,p.y,x,y]);return}
  if(scheduleBots&&!bots.has(turn))undo.push(state());
  const to=key(x,y),from=key(p.x,p.y),target=pieces.get(to);
  const promote=p.type==='P'&&[y,15-x,15-y,x][p.side]===15;
  const depth=[y,15-x,15-y,x][p.side],bestDepth=Math.max(depth,p.bestDepth??1);
  pieces.delete(from);pieces.set(to,{...p,x,y,bestDepth,moved:true,type:promote?'Q':p.type});
  history.push(names[turn]+' '+pieceNames[p.type]+' '+ids.get(from)+(target?' × ':' → ')+ids.get(to)+(promote?' = Queen':''));
  selected=null;quiet=target||(p.type==='P'&&bestDepth>(p.bestDepth??1))?0:quiet+1;
  do{
   do{turn=(turn+direction+4)%4}while(!active.has(turn));
   if(active.size===1||!moves(turn).next().done)break;
   history.push(names[turn]+(check(turn)?' checkmated':' stalemated')+' · eliminated');
   active.delete(turn);
   for(const [k,q] of pieces)if(q.side===turn)pieces.delete(k);
  }while(true);
  draw=active.size>1&&quiet>=(active.size===2?40:120);
  render();
 }
 function bot(){
  let best=-Infinity,pick;
  for(const m of moves(turn)){
   const [p,x,y]=m,t=pieces.get(key(x,y)),[u,v]=forward[turn];
   const score=(t?values[t.type]*10:0)+Math.random()*2+(p.type==='P'?1:0)+.12*((x-p.x)*u+(y-p.y)*v)
    -(attacked(turn,x,y)?values[p.type]*6:0)+(attacked(turn,p.x,p.y)?values[p.type]*3:0);
   if(score>best){best=score;pick=m}
  }
  if(pick)play(...pick);
  return !!pick;
 }
 function render(){
  clearTimeout(timer);onChange();
  if(scheduleBots&&!remote&&!over()&&bots.has(turn)&&match!=='paused')timer=setTimeout(bot,match==='running'?5000+Math.random()*3000:750);
 }
 function grabbable(x,y){const p=pieces.get(key(x,y));return human()&&p?.side===turn?p:null}
 function choose(x,y){
  if(!human())return;
  const p=grabbable(x,y);
  if(!p&&selected&&legal(selected,x,y))return play(selected,x,y);
  selected=p===selected?null:p;render();
 }
 return {reset,choose,grabbable,exportState:state,
  loadState(s,connection=null){restore(s);remote=connection;match=null;undo.length=0;render()},
  applyMove([a,b,x,y]){
   const p=pieces.get(key(a,b));
   if(over()||p?.side!==turn||!legal(p,x,y))return false;
   play(p,x,y);return true;
  },
  playBots(){while(!remote&&!over()&&bots.has(turn)&&bot()){}},
  lift(p){if(grabbable(p.x,p.y)===p){selected=p;render()}},
  drop(p,pt){if(selected!==p)return;if(pt&&human()&&legal(p,...pt))play(p,...pt);else this.clearSelection()},
  clearSelection(){selected=null;render()},
  takeBack(){if(this.undoReady){restore(undo.pop());render()}},
  get undoReady(){return !remote&&undo.length>0},
  get botMatchRunning(){return match==='running'&&!over()},
  get order(){return Array.from({length:4},(_,i)=>names[(openingSeat+i*direction+4)%4]).join(' → ')},
  get history(){return history.slice(-40)},
  get focusPoint(){const k=king(turn);return k?[k.x,k.y]:[7,7]},
  describe(x,y){const p=pieces.get(key(x,y));return p?names[p.side]+' '+pieceNames[p.type]:'Empty square'},
  get pieces(){return pieces},get selected(){return selected},
  get destinations(){return selected?points.filter(pt=>legal(selected,...pt)):[]},
  get message(){
   if(draw)return 'Draw · No progress';
   if(active.size===1)return names[turn]+' wins';
   if(match==='paused')return 'Press New game to start the bots';
   return names[turn]+' to move'+(bots.has(turn)?' · A.i Bot':'')+(check(turn)?' · Check':'')+(selected?' · '+pieceNames[selected.type]+' selected':'');
  }
 };
}



import http from 'node:http';
import {randomUUID} from 'node:crypto';
const rooms=new Map(), TTL=24*60*60*1000;
const valid=x=>typeof x==='string'&&/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(x);
const origin='https://cyber-chess-4.onrender.com';
const seatOrder=[2,3,0,1];
const error=(status,message)=>{throw Object.assign(Error(message),{status})};
function publicRoom(r,token){
 const seat=r.guests.findIndex(g=>g?.token===token);
 return {id:r.id,mode:r.mode,version:r.version,seat:seat<0?null:seat,count:r.count,joined:r.guests.filter(Boolean).length,waiting:0,position:0,roster:r.guests.flatMap((g,seat)=>g?[{seat,name:g.name}]:[]),chat:r.chat,state:r.state};
}
function join(r,token){
 if(r.guests.some(g=>g?.token===token))return;
 const seat=r.mode==='freestyle'?r.guests.findIndex(g=>!g):seatOrder.slice(0,r.count).find(i=>!r.guests[i]);
 if(seat===undefined||seat<0)error(409,'Room is full.');
 r.guests[seat]={token,name:'Guest '+(seat+1)};
 if(!r.state&&(r.mode==='freestyle'||r.guests.filter(Boolean).length===r.count)){
  const game=createGame(()=>{},false);game.reset(-1,r.first,r.direction,r.mode==='freestyle'?[]:seatOrder.slice(r.count));
  game.playBots();r.state=game.exportState();
 }
}
function sweep(){for(const [id,r] of rooms)if(Date.now()-r.touched>TTL)rooms.delete(id)}
setInterval(sweep,60000).unref();
const server=http.createServer(async(req,res)=>{
 const send=(status,value)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(value))};
 if(req.headers.origin===origin){res.setHeader('Access-Control-Allow-Origin',origin);res.setHeader('Vary','Origin')}
 if(req.method==='OPTIONS'){res.setHeader('Access-Control-Allow-Methods','GET,POST,OPTIONS');res.setHeader('Access-Control-Allow-Headers','Content-Type,X-Room-Guest');return send(204,null)}
 try{
  const path=new URL(req.url,'http://localhost').pathname;
  if(path==='/healthz')return send(200,{ok:true});
  if(!['GET','POST'].includes(req.method))error(405,'Unsupported method');
  let body={};if(req.method==='POST'){
   let raw='';for await(const chunk of req){raw+=chunk;if(raw.length>4096)error(413,'Request too large')}
   try{body=JSON.parse(raw)}catch{error(400,'Invalid JSON')}
   if(!body||typeof body!=='object')error(400,'Invalid request');
  }
  const token=req.method==='GET'?req.headers['x-room-guest']:body.token;
  if(!valid(token))error(401,'Guest key required');
  if(path==='/api/rooms'&&req.method==='POST'){
   sweep();if(rooms.size>=500)error(503,'Room limit reached.');
   const mode=body.mode==='freestyle'?'freestyle':'seated';
   if(mode==='seated'&&![2,3,4].includes(body.count))error(400,'Choose 2–4 players.');
   const r={id:randomUUID(),mode,count:mode==='freestyle'?32:body.count,first:[0,1,2,3].includes(body.first)?body.first:2,direction:body.direction===-1?-1:1,guests:Array(mode==='freestyle'?32:4).fill(null),version:1,state:null,chat:[],touched:Date.now()};
   join(r,token);rooms.set(r.id,r);return send(201,publicRoom(r,token));
  }
  const id=path.match(/^\/api\/rooms\/([a-f0-9-]+)$/)?.[1],r=rooms.get(id);
  if(!r)error(404,'Room expired or unavailable.');
  if(body.action==='join'){join(r,token);r.version++;r.touched=Date.now();return send(200,publicRoom(r,token))}
  const seat=r.guests.findIndex(g=>g?.token===token);
  if(seat<0)error(403,'Join the room first.');
  if(req.method==='POST'){
   const guest=r.guests[seat];
   switch(body.action){
    case 'pulse':break;
    case 'leave':r.guests[seat]=null;break;
    case 'rename':if(typeof body.name!=='string'||!body.name.trim()||body.name.length>24||/[\x00-\x1f]/.test(body.name))error(400,'Use 1–24 characters.');guest.name=body.name.trim();break;
    case 'chat':if(typeof body.message!=='string'||!body.message.trim()||body.message.length>240)error(400,'Use 1–240 characters.');if(Date.now()-(guest.lastChat||0)<1000)error(429,'Wait a moment.');guest.lastChat=Date.now();r.chat.push({id:r.version+1,name:guest.name,message:body.message.trim()});r.chat=r.chat.slice(-50);break;
    case 'move':{
     if(!r.state||(r.mode!=='freestyle'&&r.state.turn!==seat)||r.state.history.length!==body.ply)error(409,'Wait for your turn or refresh the board.');
     if(!Array.isArray(body.move)||body.move.length!==4||!body.move.every(x=>Number.isInteger(x)&&x>=0&&x<16))error(400,'Invalid move.');
     const game=createGame(()=>{},false);game.loadState(r.state);
     if(!game.applyMove(body.move))error(409,'Illegal move.');
     game.playBots();r.state=game.exportState();break;
    }
    default:error(400,'Unknown action');
   }
   r.version++;
  }
  r.touched=Date.now();send(200,publicRoom(r,token));
 }catch(e){send(e.status||500,{error:e.status?e.message:'Server unavailable'});if(!e.status)console.error(e)}
});
server.listen(Number(process.env.PORT||8080),'0.0.0.0');
