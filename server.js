const express=require('express'),http=require('http'),{Server}=require('socket.io');
const app=express(),srv=http.createServer(app);
const io=new Server(srv,{pingInterval:4000,pingTimeout:6000});
app.use(express.static(__dirname+'/public'));
// obstacles: [x,y,radius]
const MAPS={darjeeling:[[180,160,45],[330,420,50],[620,150,55],[760,400,45],[480,290,35]],
paris:[[450,300,70],[180,150,40],[720,150,40],[200,450,45],[700,450,45]],
goa:[[150,200,40],[300,400,55],[560,220,45],[750,380,60],[430,120,35]],
penthouse:[[220,180,70],[450,400,55],[680,180,65],[720,450,40],[150,450,40]]};
const rooms=new Map();
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const blocked=(a,b,obs)=>obs.some(([x,y,r])=>{const dx=b.x-a.x,dy=b.y-a.y;
 const t=Math.max(0,Math.min(1,((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy||1)));
 return Math.hypot(a.x+dx*t-x,a.y+dy*t-y)<r*.8;});
const col=c=>/^#[0-9a-f]{6}$/i.test(c)?c:'#888888';
const clean=p=>({name:String(p?.name||'Player').slice(0,16),skin:col(p?.skin),hair:col(p?.hair),outfit:col(p?.outfit),style:+p?.style||0,
 face:/^data:image\/jpeg;base64,/.test(p?.face)&&p.face.length<60000?p.face:''});
const state=r=>({code:r.code,map:r.map,started:r.started,obs:MAPS[r.map],g:r.g,hold:r.hold,
 players:r.p.map(({id,prof,ready,x,y,hp,score})=>({id,...prof,ready,x,y,hp,score}))});
const sync=r=>io.to(r.code).emit('state',state(r));
const spawn=r=>r.p.forEach((q,i)=>Object.assign(q,{x:i?820:80,y:300,hp:100}));
function finish(r,winner,msg){if(winner)winner.score++;r.g={mode:'free'};io.to(r.code).emit('toast',msg);sync(r);}
function hide(r,round,seeker){spawn(r);r.hold=null;r.g={mode:'hide',round,seeker,go:Date.now()+10000,end:Date.now()+55000};sync(r);}
function endHide(r,caught){const {round,seeker}=r.g,s=r.p.find(q=>q.id===seeker),h=r.p.find(q=>q.id!==seeker);
 const w=caught?s:h;w.score++;io.to(r.code).emit('toast',w.prof.name+' wins round '+round);
 if(round===1)hide(r,2,h.id);else finish(r,null,'Hide and seek over');}
setInterval(()=>{for(const r of rooms.values()){if(!r.started||!r.g.end||Date.now()<r.g.end)continue;
 if(r.g.mode==='hide')endHide(r,false);
 else if(r.g.mode==='tag'){const w=r.p.find(q=>q.id!==r.g.it);finish(r,w,w.prof.name+' escaped!');}}},250);
io.on('connection',s=>{
 let r,me;
 const enter=(room,prof,cb)=>{leave();r=room;me={id:s.id,prof:clean(prof),ready:false,score:0,last:0,safe:0,block:false};
  r.p.push(me);s.join(r.code);spawn(r);cb({ok:true,id:s.id});sync(r);};
 const leave=()=>{if(!r)return;r.p=r.p.filter(q=>q!==me);s.leave(r.code);
  if(!r.p.length)rooms.delete(r.code);else{Object.assign(r,{started:false,g:{mode:'free'},hold:null});r.p.forEach(q=>q.ready=false);
  io.to(r.code).emit('gone');sync(r);}r=null;};
 s.on('create',(prof,cb)=>{if(typeof cb!=='function')return;let c;do c=String(Math.floor(1e5+Math.random()*9e5));while(rooms.has(c));
  const room={code:c,p:[],map:'darjeeling',started:false,g:{mode:'free'},hold:null};rooms.set(c,room);enter(room,prof,cb);});
 s.on('join',(c,prof,cb)=>{if(typeof cb!=='function')return;const room=rooms.get(String(c));
  if(!room||room.p.length>1)return cb({ok:false,err:room?'Room is full':'No room with that code. Create a new one.'});enter(room,prof,cb);});
 const both=()=>r&&r.p.length===2;
 const other=()=>r.p.find(q=>q!==me);
 s.on('ready',()=>{if(r&&!r.started){me.ready=!me.ready;sync(r);}});
 s.on('map',m=>{if(r&&!r.started&&Object.hasOwn(MAPS,m)){r.map=m;r.p.forEach(q=>q.ready=false);sync(r);}});
 s.on('start',()=>{if(both()&&r.p.every(q=>q.ready)){r.started=true;spawn(r);sync(r);}});
 s.on('mode',m=>{if(!both()||!r.started||!['free','hide','tag','fight'].includes(m))return;r.hold=null;
  if(m==='hide')return hide(r,1,me.id);spawn(r);
  r.g={mode:m};if(m==='tag')Object.assign(r.g,{it:me.id,go:Date.now()+3000,end:Date.now()+48000,boost:{x:450,y:520}});sync(r);});
 s.on('move',p=>{if(!both()||!r.started||!Number.isFinite(p?.x)||!Number.isFinite(p?.y))return;me.x=p.x;me.y=p.y;
  s.to(r.code).emit('pos',{id:s.id,x:p.x,y:p.y});const g=r.g;
  if(g.mode!=='tag'||Date.now()<g.go)return;
  if(g.boost&&dist(me,g.boost)<40){g.boost=null;s.emit('boost');sync(r);
   setTimeout(()=>{if(r&&r.g===g){g.boost={x:100+Math.random()*700,y:80+Math.random()*440};sync(r);}},8000);}
  if(dist(me,other())<45){const w=r.p.find(q=>q.id===g.it);finish(r,w,w.prof.name+' caught you!');}});
 s.on('catch',()=>{if(!both()||r.g.mode!=='hide'||r.g.seeker!==me.id||Date.now()<r.g.go)return;
  if(dist(me,other())<150&&!blocked(me,other(),MAPS[r.map]))endHide(r,true);else s.emit('toast','Not close enough yet');});
 s.on('act',a=>{if(!both()||!r.started)return;const o=other(),now=Date.now();
  if(a==='hold'){if(r.hold)r.hold=null;else if(r.g.mode==='free'&&dist(me,o)<90)r.hold=me.id;else return s.emit('toast','Walk closer first');return sync(r);}
  if(a==='block'){me.block=now+900;}
  else if(a==='dodge'){me.safe=now+500;}
  else if(a==='swing'){if(r.g.mode!=='fight'||now-me.last<500)return;me.last=now;
   if(dist(me,o)<95&&now>o.safe){o.hp-=now<o.block?3:12;io.to(r.code).emit('hit',{id:o.id,from:{x:me.x,y:me.y}});
    if(o.hp<=0)return finish(r,me,me.prof.name+' wins the pillow fight!');sync(r);}}
  else if(['hug','kiss','love','masti'].includes(a)){if((a==='hug'||a==='kiss')&&dist(me,o)>90)return s.emit('toast','Walk closer first');}
  else return;
  io.to(r.code).emit('fx',{a,id:s.id});});
 s.on('say',t=>{if(r)io.to(r.code).emit('say',{id:s.id,t:String(t).slice(0,60)});});
 s.on('disconnect',leave);
});
srv.listen(process.env.PORT||3000,()=>console.log('http://localhost:'+(process.env.PORT||3000)));
