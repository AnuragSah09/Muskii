const $=id=>document.getElementById(id),sock=io(),imgs={},keys={},pos={},bubbles={},poses={};
let S,myId,face='',img,parts=[],joy={x:0,y:0},stamina=100,boost=0,last=0,sent=0,ac;
const toast=t=>{$('toast').textContent=t;clearTimeout(toast.t);toast.t=setTimeout(()=>$('toast').textContent='',3000);};
function tone(f,d=.15){if(!ac)return;const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=f;g.gain.setValueAtTime(.15,ac.currentTime);g.gain.exponentialRampToValueAtTime(.001,ac.currentTime+d);o.connect(g).connect(ac.destination);o.start();o.stop(ac.currentTime+d);}
addEventListener('pointerdown',()=>{ac=ac||new AudioContext();ac.resume();});
const profile=()=>({name:$('name').value.trim()||'Player',face,skin:$('skin').value,hair:$('hair').value,outfit:$('outfit').value,style:+$('style').value});
function avatar(x,p,px,py,s=1){x.save();x.translate(px,py);x.scale(s,s);
 const dot=(a,b,rx,ry,c)=>{x.fillStyle=c;x.beginPath();x.ellipse(a,b,rx,ry,0,0,7);x.fill();};
 dot(0,30,24,8,'#0004');if(p.style===1)dot(0,-28,27,36,p.hair);
 dot(-8,22,6,12,'#2a2440');dot(8,22,6,12,'#2a2440');dot(0,4,18,21,p.outfit);dot(-20,6,5,13,p.skin);dot(20,6,5,13,p.skin);
 dot(0,-36,26,28,p.hair);if(p.style===2)dot(0,-66,11,11,p.hair);dot(0,-31,22,24,p.skin);
 if(p.face){const i=imgs[p.face]||(imgs[p.face]=Object.assign(new Image(),{src:p.face}));
  if(i.complete){x.save();x.beginPath();x.ellipse(0,-31,20,23,0,0,7);x.clip();x.drawImage(i,-23,-54,46,46);
  const g=x.createRadialGradient(0,-31,12,0,-31,25);g.addColorStop(0,p.skin+'00');g.addColorStop(1,p.skin);x.fillStyle=g;x.fillRect(-25,-57,50,52);x.restore();}}
 x.restore();}
function preview(){const x=$('prev').getContext('2d');x.clearRect(0,0,200,220);avatar(x,profile(),100,150,2);}
function crop(sample){if(!img)return preview();const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');
 const side=Math.min(img.width,img.height)/$('zoom').value;
 x.drawImage(img,(img.width-side)/2,(img.height-side)/2+side*$('oy').value,side,side,0,0,128,128);
 if(sample){const d=x.getImageData(40,72,12,12).data;let rgb=[0,1,2].map(k=>{let s=0;for(let i=k;i<d.length;i+=4)s+=d[i];return Math.round(s/144).toString(16).padStart(2,'0')});$('skin').value='#'+rgb.join('');}
 face=c.toDataURL('image/jpeg',.75);imgs[face]=c;c.complete=true;preview();}
$('photo').onchange=e=>{const f=e.target.files[0];if(!f)return;const i=new Image();i.onload=()=>{img=i;crop(true)};i.src=URL.createObjectURL(f);};
['zoom','oy'].forEach(i=>$(i).oninput=()=>crop());['skin','hair','outfit','style'].forEach(i=>$(i).oninput=preview);preview();
$('code').value=new URLSearchParams(location.search).get('room')||'';
const done=r=>{if(r.ok)myId=r.id;else toast(r.err);};
$('create').onclick=()=>sock.emit('create',profile(),done);
$('join').onclick=()=>sock.emit('join',$('code').value.trim(),profile(),done);
$('share').onclick=()=>navigator.clipboard.writeText(location.origin+'/?room='+S.code).then(()=>toast('Link copied'),()=>toast('Share code '+S.code));
$('map').onchange=e=>sock.emit('map',e.target.value);$('ready').onclick=()=>sock.emit('ready');$('start').onclick=()=>sock.emit('start');
document.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>sock.emit('mode',b.dataset.m));
const ACT={free:[['hold','Hold hands'],['hug','Hug'],['kiss','Kiss'],['love','Love'],['masti','Masti']],hide:[['catch','Catch!']],tag:[['sprint','Sprint']],fight:[['swing','Swing'],['block','Block'],['dodge','Dodge']]};
function buttons(){const b=$('bottom');b.replaceChildren();for(const [a,l] of ACT[S.g.mode]){const e=document.createElement('button');e.textContent=l;
  if(a==='sprint'){e.onpointerdown=()=>keys.shift=true;e.onpointerup=e.onpointerleave=()=>keys.shift=false;}
  else e.onclick=()=>{if(a==='catch')return sock.emit('catch');sock.emit('act',a);if(a==='dodge')dash();};b.append(e);}
 const c=document.createElement('button');c.textContent='Chat';c.onclick=()=>{const i=document.createElement('input');i.placeholder='Say something';b.append(i);i.focus();i.onkeydown=e=>{if(e.key==='Enter'){if(i.value)sock.emit('say',i.value);i.remove();}};};b.append(c);}
sock.on('state',s=>{const old=S;S=s;for(const p of s.players)pos[p.id]={x:p.x,y:p.y,...(old&&old.g.mode===s.g.mode&&old.g.go===s.g.go&&old.started&&pos[p.id])};
 $('setup').hidden=true;$('lobby').hidden=s.started;$('game').hidden=!s.started;
 $('rc').textContent='Room '+s.code;$('map').value=s.map;
 const x=$('pair').getContext('2d');x.clearRect(0,0,360,220);x.textAlign='center';x.fillStyle='#fff4e8';x.font='16px system-ui';
 s.players.forEach((p,i)=>{avatar(x,p,90+i*180,140,1.4);x.fillStyle='#fff4e8';x.fillText(p.name+(p.ready?' (ready)':''),90+i*180,210);});
 $('start').disabled=!(s.players.length===2&&s.players.every(p=>p.ready));
 $('note').textContent=s.players.length<2?'Waiting for your partner. Share the code.':'';
 if(!old||old.g.mode!==s.g.mode||!old.started)buttons();});
sock.on('pos',p=>pos[p.id]={x:p.x,y:p.y});
sock.on('gone',()=>toast('Your partner disconnected. Returned to the lobby to wait.'));
sock.on('disconnect',()=>{toast('Connection lost. Join the room again.');S=null;$('game').hidden=$('lobby').hidden=true;$('setup').hidden=false;});
sock.on('toast',toast);sock.on('boost',()=>{boost=Date.now()+5000;tone(900);});
sock.on('say',m=>bubbles[m.id]={t:m.t,until:Date.now()+4000});
const burst=(id,ch,n=10)=>{const p=pos[id];for(let i=0;i<n;i++)parts.push({x:p.x,y:p.y-40,vx:Math.random()*2-1,vy:-1-Math.random()*2,life:70,ch});};
sock.on('fx',f=>{const ch={hug:'💗',kiss:'💋',love:'❤️',masti:'💥',swing:'🪶',block:'🛡️',dodge:'💨'}[f.a];burst(f.id,ch,f.a==='block'?2:10);
 if(f.a==='hug'||f.a==='masti')poses[f.a]={until:Date.now()+1200};
 if(f.a==='love')bubbles[f.id]={t:'Love you!',until:Date.now()+2500};tone({hug:440,kiss:660,love:550,masti:200,swing:160}[f.a]||300,.3);});
sock.on('hit',h=>{burst(h.id,'💥',6);tone(120);if(h.id===myId){const p=pos[myId],a=Math.atan2(p.y-h.from.y,p.x-h.from.x);push(Math.cos(a)*50,Math.sin(a)*50);}});
function push(dx,dy){const p=pos[myId];p.x=Math.max(20,Math.min(880,p.x+dx));p.y=Math.max(70,Math.min(570,p.y+dy));
 for(const [ox,oy,r] of S.obs){const d=Math.hypot(p.x-ox,p.y-oy),m=r*.7;if(d<m&&d){p.x=ox+(p.x-ox)/d*m;p.y=oy+(p.y-oy)/d*m;}}
 sock.emit('move',p);}
let dir={x:1,y:0};function dash(){push(dir.x*70,dir.y*70);}
addEventListener('keydown',e=>keys[e.key.toLowerCase()]=true);addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
const J=$('joy');J.onpointerdown=J.onpointermove=e=>{if(!e.buttons)return;J.setPointerCapture(e.pointerId);const r=J.getBoundingClientRect();let x=(e.clientX-r.left-55)/45,y=(e.clientY-r.top-55)/45,m=Math.max(1,Math.hypot(x,y));joy={x:x/m,y:y/m};};
J.onpointerup=J.onpointercancel=()=>joy={x:0,y:0};
const LOOK={darjeeling:['#8fb8a0','#3f7a4f','🌲'],paris:['#3b3560','#8a86a8','🌳'],goa:['#f4b183','#e8cf9a','🌴'],penthouse:['#1d2140','#8a5a44','🛋️']};
function scenery(x,t){const [sky,ground,icon]=LOOK[S.map];x.fillStyle=ground;x.fillRect(0,0,900,600);x.fillStyle=sky;x.fillRect(0,0,900,70);
 if(S.map==='darjeeling'){x.strokeStyle='#2f5e3c';x.lineWidth=6;for(let y=110;y<600;y+=45){x.beginPath();x.moveTo(0,y);x.quadraticCurveTo(450,y-35,900,y);x.stroke();}x.strokeStyle='#4a3628';x.setLineDash([6,8]);x.lineWidth=18;x.beginPath();x.moveTo(0,540);x.lineTo(900,540);x.stroke();x.setLineDash([]);}
 if(S.map==='goa'){x.fillStyle='#2f8fa8';for(let i=0;i<900;i+=10)x.fillRect(i,520+Math.sin(i/40+t/500)*10,10,90);}
 if(S.map==='penthouse'){for(let i=0;i<900;i+=50){x.fillStyle='#0d1028';x.fillRect(i,20+(i*7%30),38,60);x.fillStyle='#ffd67a';x.fillRect(i+10,50,6,6);}}
 if(S.map==='paris'){x.strokeStyle='#ffd67a';x.lineWidth=4;x.beginPath();x.moveTo(400,130);x.quadraticCurveTo(445,90,450,5);x.quadraticCurveTo(455,90,500,130);x.moveTo(425,90);x.lineTo(475,90);x.stroke();}
 x.textAlign='center';x.textBaseline='middle';for(const [ox,oy,r] of S.obs){x.font=r*1.9+'px serif';x.fillText(S.map==='paris'&&r===70?'⛲':icon,ox,oy);}x.textBaseline='alphabetic';}
function frame(t){requestAnimationFrame(frame);const dt=Math.min(3,(t-last)/16.7);last=t;if(!S?.started)return;
 const c=$('c'),x=c.getContext('2d');if(c.width!==innerWidth){c.width=innerWidth;}if(c.height!==innerHeight)c.height=innerHeight;
 const g=S.g,now=Date.now(),me=pos[myId],other=S.players.find(p=>p.id!==myId),op=pos[other.id];
 let dx=joy.x+(!!(keys.d||keys.arrowright))-(!!(keys.a||keys.arrowleft)),dy=joy.y+(!!(keys.s||keys.arrowdown))-(!!(keys.w||keys.arrowup));
 if(document.activeElement.tagName==='INPUT')dx=dy=0;
 const frozen=g.mode==='hide'?(g.seeker===myId&&now<g.go):g.mode==='tag'&&now<g.go;
 const following=S.hold&&S.hold!==myId;
 const run=keys.shift&&stamina>0&&(dx||dy);stamina=Math.max(0,Math.min(100,stamina+(run?-1.2:.4)*dt));
 if(following){const tx=op.x+45;if(Math.hypot(tx-me.x,op.y-me.y)>2){me.x=tx;me.y=op.y;sock.emit('move',me);}}
 else if(!frozen&&(dx||dy)&&now-sent>33){const m=Math.max(1,Math.hypot(dx,dy));dir={x:dx/m,y:dy/m};const v=3.5*(run?1.6:1)*(boost>now?1.4:1)*Math.min(4,(now-sent)/16.7);sent=now;push(dir.x*v,dir.y*v);}
 const k=Math.max(c.width/900,c.height/600),cam=(v,view,size)=>Math.max(0,Math.min(size-view,v-view/2));
 x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,c.width,c.height);x.scale(k,k);x.translate(-cam(me.x,c.width/k,900),-cam(me.y,c.height/k,600));
 scenery(x,t);if(g.boost){x.font='30px serif';x.textAlign='center';x.fillText('⚡',g.boost.x,g.boost.y);}
 const seen=!(g.mode==='hide'&&g.seeker===myId)||(Math.hypot(me.x-op.x,me.y-op.y)<260&&!S.obs.some(([ox,oy,r])=>{const a=op.x-me.x,b=op.y-me.y,u=Math.max(0,Math.min(1,((ox-me.x)*a+(oy-me.y)*b)/(a*a+b*b||1)));return Math.hypot(me.x+a*u-ox,me.y+b*u-oy)<r*.8;}));
 if(S.hold){x.strokeStyle=other.skin;x.lineWidth=7;x.beginPath();x.moveTo(me.x,me.y+10);x.lineTo(op.x,op.y+10);x.stroke();}
 for(const p of S.players){if(p.id!==myId&&!seen)continue;let q=pos[p.id],ox=0;const o=pos[p.id===myId?other.id:myId];
  if(poses.hug?.until>now)ox=(o.x-q.x)*.3;if(poses.masti?.until>now)ox=Math.sin(t/40)*8;
  const moving=p.id===myId&&(dx||dy);avatar(x,p,q.x+ox,q.y+(moving?Math.sin(t/80)*3:0));
  x.fillStyle='#fff';x.font='bold 14px system-ui';x.textAlign='center';x.fillText(p.name+(g.it===p.id?' (it)':''),q.x,q.y+52);
  if(g.mode==='fight'){x.fillStyle='#0006';x.fillRect(q.x-30,q.y-85,60,8);x.fillStyle='#7dff9b';x.fillRect(q.x-30,q.y-85,Math.max(0,p.hp*.6),8);}
  const b=bubbles[p.id];if(b?.until>now){const w=x.measureText(b.t).width+16;x.fillStyle='#fff';x.fillRect(q.x-w/2,q.y-112,w,22);x.fillStyle='#222';x.fillText(b.t,q.x,q.y-96);}}
 x.font='20px serif';parts=parts.filter(p=>p.life-->0);for(const p of parts){p.x+=p.vx;p.y+=p.vy;x.fillText(p.ch,p.x,p.y);}
 x.setTransform(1,0,0,1,0,0);x.textAlign='center';x.fillStyle='#fff';x.font='bold 15px system-ui';
 let hud=S.players.map(p=>p.name+' '+p.score).join('   ');if(g.end)hud+='   '+Math.max(0,Math.ceil((g.end-now)/1000))+'s';
 x.strokeStyle='#000';x.lineWidth=3;const line=(s,y)=>{x.strokeText(s,c.width/2,y);x.fillText(s,c.width/2,y);};line(hud,105);
 if(g.mode==='tag')line('Stamina '+Math.round(stamina),128);
 if(g.mode==='hide'){const d=Math.hypot(me.x-op.x,me.y-op.y);line(g.seeker!==myId?'Hide!':d<150?'Hot!':d<300?'Warm':'Cold',128);
  if(frozen){x.fillStyle='#000';x.fillRect(0,0,c.width,c.height);x.fillStyle='#fff';line('No peeking! '+Math.ceil((g.go-now)/1000),c.height/2);}}}
requestAnimationFrame(frame);
