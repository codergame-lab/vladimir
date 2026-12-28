'use strict';
const $=s=>document.querySelector(s), canvas=$('canvas'), c=canvas.getContext('2d'), modal=$('dialog');
const guns=[
 {name:'P9',damage:20,delay:.25,price:0},
 {name:'Viper',damage:36,delay:.18,price:320},
 {name:'Titan',damage:65,delay:.15,price:740},
 {name:'Shotgun',damage:65,delay:.32,price:2000,pellets:5}
];
const meleeWeapons=[
 {name:'Nävar',damage:10,price:0,color:'#d2fffa',
  art:'<path fill="#de8650" d="M14 9h20v10h-5v5H17v-6h-3z"/><path fill="#ffca91" d="M14 7h4v7h-4zm5-2h4v8h-4zm5 0h4v8h-4zm5 2h4v6h-4zm-5 7h10v4H24z"/>'},
 {name:'Stridskniv',damage:25,price:500,color:'#65ffc0',
  art:'<path fill="#687c91" d="M5 12h16v6H5z"/><path fill="#65ffc0" d="M8 12h2v6H8zm5 0h2v6h-2zm5-4h3v13h-3z"/><path fill="#91abbe" d="M21 10h23l-8 8H21z"/><path fill="#efffff" d="M21 15h15l8-5-8 8H21z"/>'},
 {name:'Stridsyxa',damage:37,price:1100,color:'#ff984f',
  art:'<path fill="#ac592d" d="M4 12h37v5H4z"/><path fill="#ff984f" d="M6 12h34v2H6z"/><path fill="#7892ad" d="M28 5h9v12l5 4-2 4H24l-2-4 6-4z"/><path fill="#ffffff" d="M22 21h20l-2 4H24z"/><path fill="#34445a" d="M28 10h9v7h-9z"/>'},
 {name:'Plasmasvärd',damage:52,price:2200,color:'#cc81ff',
  art:'<path fill="#8252ea" d="M14 9h27l6 5-6 5H14z"/><path fill="#fbeaff" d="M14 12h26l5 2-5 2H14z"/><path fill="#687c91" d="M2 12h12v5H2z"/><path fill="#cc81ff" d="M2 11h3v7H2zm9-5h4v16h-4z"/>'}
];
function equipMelee(i){
 player.blade=i;
 const weapon=meleeWeapons[i];
 $('#equipped').textContent=weapon.name+' · '+weapon.damage;
 $('#hit').textContent=weapon.name;
}
const species=[
 {name:'Krypare',hp:40,damage:10,speed:57,reward:20,color:'#8bef65',size:2.5},
 {name:'Jägare',hp:28,damage:7,speed:108,reward:24,color:'#ff657a',size:2.5},
 {name:'Best',hp:140,damage:24,speed:39,reward:60,color:'#bc83ff',size:3.75}
];
const crates=[[188,156],[320,340],[568,340],[700,156],[104,368],[784,368]];
const gates=[[43,275],[917,275],[480,496],[132,97],[828,97]];
const keys=new Set(), sticks=new Map();
let player,enemies,shots,particles,wave,remaining,spawn,breakTime,kills,mode,notice,noticeTime,fire,aim=0;
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const shop={x:480,y:109};
function reset(){
 player={x:480,y:263,hp:100,armor:0,cash:0,ammo:36,gun:0,owned:new Set([0]),blades:new Set([0]),cool:0,inv:0,swing:0};
 equipMelee(0);
 enemies=[]; shots=[]; particles=[];wave=1;kills=0;remaining=3;spawn=2;breakTime=0;
 mode='ready';noticeTime=0;aim=Math.PI/4;stride=0;clearControls();
 for(const gate of [0,1,2])addEnemy(gate,0);
}
function addEnemy(gate,type){
 const [x,y]=gates[gate],s=species[type];
 enemies.push({...s,x,y,type,max:s.hp,flash:0});
}
function startWave(){
 wave++;remaining=4+2*wave;spawn=0;breakTime=0;
 if(wave%5!==0)return;
 const level=wave/5, hp=1200+400*(level-1);
 const x=player.x>480?92:868;
 const storm=level%2===0;
 const name=storm?'Åskväktaren':'Eldbesten';
 enemies.push({boss:true,storm,name,type:2,x,y:284,size:7.5,hp,max:hp,
  attack:null,nextCross:false,charge:1.2,
  angry:false,fireTimer:1.6,fireballs:[],damage:32,speed:45,reward:1000+250*(level-1),color:storm?'#61eaff':'#ff8136',flash:0});
 spawn=2;
 say('BOSSVÅG  '+wave+'   •   '+name+' anfaller!');
}
function say(text){notice=text;noticeTime=2}
function clearControls(){keys.clear();sticks.clear();fire=false}
function show(state,title,desc){
 mode=state;clearControls();$('h2').textContent=title;$('dialog p').textContent=desc;
 $('#items').replaceChildren();$('#resume').textContent=state==='dead'?'Försök igen':'Fortsätt';
 modal.showModal();
}
function pause(){
 if(mode==='play'||mode==='ready')show('paused','Paus','Överlev så länge du kan. Besegra monster för pengar och gå till den gröna butiken högst upp. Närstrid träffar runt dig utan att kosta skott.');
}
function resume(){
 modal.close();
 if(mode==='dead')reset();else mode='play';
}
modal.oncancel=e=>{e.preventDefault();resume()};
$('#resume').onclick=resume;$('#pause').onclick=pause;
window.addEventListener('blur',()=>{clearControls();if(mode==='play')pause()});
function store(){
 if(mode==='shop'){resume();return}
 if(!['play','ready'].includes(mode))return;
 if(dist(player,shop)>78){say('Gå till den gröna butiken ↑');return}
 show('shop','Fältbutik','');products();
}
// Pixel illustrations for the shop, in the same order as the weapons.
const weaponArt=[
 '<path fill="#90a9bc" d="M12 7h23v5H12z"/><path fill="#5edcff" d="M14 8h19v1H14z"/><path fill="#44576c" d="M12 12h18v2H20l-2 8h-6l2-8h-2z"/>',
 '<path fill="#427678" d="M9 10h26v5H20l-3 8h-6l3-9H9z"/><path fill="#62ffbc" d="M10 7h24v4H10z"/><path fill="#93baca" d="M34 8h8v4h-8zM13 16h4v2h-4zM12 19h4v2h-4z"/><path fill="#193445" d="M14 8h2v3h-2zm4 0h2v3h-2z"/>',
 '<path fill="#836044" d="M11 10h19v6H19l-2 7h-7l2-8H9z"/><path fill="#ffca59" d="M8 6h31v7H8z"/><path fill="#ffe9a2" d="M10 6h28v2H10z"/><path fill="#566575" d="M22 8h8v6h-8zm15-2h4v8h-4zM12 17h4v4h-4z"/>',
 '<path fill="#b35432" d="M2 14h6v-2h6v-2h7v5h-8l-8 5H2z"/><path fill="#a4bdce" d="M17 8h29v3H17zM19 12h23v2H19z"/><path fill="#495363" d="M13 9h11v7H13zM43 7h3v5h-3z"/><path fill="#ff864a" d="M25 12h12v4H25zM14 10h7v2h-7z"/><path fill="#763821" d="M27 13h1v3h-1zm3 0h1v3h-1zm3 0h1v3h-1z"/>'
];
function products(closeCombat=false){
 const p=player;
 $('dialog p').textContent=p.cash+' kr  ·  '+p.ammo+' skott  ·  '+p.armor+'/100 rustning  ·  '+guns[p.gun].name+'  ·  '+meleeWeapons[p.blade].name;
 $('#items').replaceChildren();
 const categories=document.createElement('div');
 categories.id='categories';
 for(const meleeTab of [false,true]){
  const tab=document.createElement('button');
  tab.textContent=meleeTab?'Närstrid':'Skjutvapen';
  tab.setAttribute('aria-pressed',String(closeCombat===meleeTab));
  tab.onclick=()=>products(meleeTab);
  categories.append(tab);
 }
 $('#items').append(categories);
 function item(name,desc,cost,apply,owned,art,available=false){
  const row=document.createElement('div'),button=document.createElement('button');
  row.className='row';row.innerHTML='<div>'+name+'<small>'+desc+'</small></div>';
  if(art)row.insertAdjacentHTML('afterbegin','<svg aria-hidden="true" viewBox="0 0 48 28" shape-rendering="crispEdges">'+art+'</svg>');
  button.textContent=owned||(available?'Välj':cost+' kr');button.disabled=!!owned||p.cash<cost;
  button.onclick=()=>{p.cash-=cost;apply();products(closeCombat)};
  row.append(button);$('#items').append(row);
 }
 item('Ammunition','+24 skott till alla skjutvapen',40,()=>p.ammo+=24);
 item('Skyddsväst','Tar 100 skada innan den går sönder',240,()=>p.armor=100,p.armor>0?'På':'');
 const weapons=closeCombat?meleeWeapons:guns;
 const owned=closeCombat?p.blades:p.owned;
 weapons.forEach((g,i)=>{
  const desc=closeCombat?g.damage+' skada per slag':g.pellets?'5 hagel × 13 skada · Tränger igenom monster':g.damage+' skada per skott · '+(1/g.delay).toFixed(1).replace('.',',')+' skott/s';
  const equipped=(closeCombat?p.blade:p.gun)===i;
  item(g.name,desc,owned.has(i)?0:g.price,()=>{
   owned.add(i);
   if(closeCombat)equipMelee(i);else p.gun=i;
  },equipped?'Utrustad':'',closeCombat?g.art:weaponArt[i],owned.has(i));
 });
}
function blocked(x,y,r){
 return crates.some(([a,b])=>x>a-r&&x<a+72+r&&y>b-r&&y<b+56+r);
}
function move(o,dx,dy,r){
 const x=Math.max(24+r,Math.min(936-r,o.x+dx)),y=Math.max(76+r,Math.min(516-r,o.y+dy));
 if(!blocked(x,o.y,r))o.x=x;
 if(!blocked(o.x,y,r))o.y=y;
}
// Route monsters around crates via their outer corners.
function clear(a,b){
 const n=Math.ceil(dist(a,b)/8);
 for(let i=1;i<n;i++)if(blocked(a.x+(b.x-a.x)*i/n,a.y+(b.y-a.y)*i/n,14))return false;
 return true;
}
const corners=crates.flatMap(([x,y])=>[[x-20,y-20],[x+92,y-20],[x-20,y+76],[x+92,y+76]].map(([x,y])=>({x,y})));
const routes=corners.map(a=>corners.map(b=>clear(a,b)?dist(a,b):Infinity));
for(let k=0;k<corners.length;k++)for(const row of routes)for(let j=0;j<row.length;j++)row[j]=Math.min(row[j],row[k]+routes[k][j]);
function navigate(){
 const ends=corners.map(a=>clear(a,player)?dist(a,player):Infinity);
 const costs=routes.map(row=>Math.min(...row.map((d,i)=>d+ends[i])));
 for(const m of enemies){
  m.goal=player;
  if(m.boss||clear(m,player))continue;
  let best=Infinity;
  corners.forEach((a,i)=>{
   const cost=costs[i]+dist(m,a);
   if(dist(m,a)>6&&cost<best&&clear(m,a)){best=cost;m.goal=a}
  });
 }
}
function burst(o,color,n){
 for(let i=0;i<n;i++)particles.push({x:o.x,y:o.y,dx:Math.random()*180-90,dy:Math.random()*180-90,t:.25,color});
}
function hurt(m,damage){
 m.hp-=damage;m.flash=.09;burst(m,m.color,4);
 if(m.hp<=0){
  if(m.boss){
   say(m.name+' besegrad!  +'+m.reward+' kr');
   burst(m,gold,48);
  }
  kills++;player.cash+=m.reward;burst(m,m.color,14);particles.push({x:m.x,y:m.y,dx:0,dy:-40,t:.8,color:'#ffdc73',text:'+'+m.reward+' kr'})}
}
function melee(){
 if(mode==='ready')mode='play';
 if(mode!=='play'||player.swing>0)return;
 player.swing=.55;
 for(const m of enemies)if(m.hp>0&&dist(m,player)<65&&clear(m,player)){
  hurt(m,meleeWeapons[player.blade].damage);if(!m.boss)move(m,(m.x-player.x)*.55,(m.y-player.y)*.55,14);
 }
}
function shoot(){
 const p=player,g=guns[p.gun];
 if(p.cool>0)return;
 if(!p.ammo){say('Slut på skott! Använd närstrid');return}
 p.ammo--;p.cool=g.delay;
 const count=g.pellets||1;
 for(let i=0;i<count;i++){
  const direction=aim+(i-(count-1)/2)*.11;
  shots.push({x:p.x,y:p.y,dx:Math.cos(direction)*670,dy:Math.sin(direction)*670,
   damage:g.damage/count,hit:g.pellets?new Set():null});
 }
}
function damagePlayer(damage){
 const p=player;
 if(p.inv>0||!p.hp)return;
 const absorbed=Math.min(p.armor,damage);
 p.armor-=absorbed;p.hp=Math.max(0,p.hp-damage+absorbed);p.inv=.7;
 if(absorbed&&!p.armor)say('Skyddsvästen gick sönder!');
 burst(p,absorbed?'#62caff':'#ff5667',9);
 if(!p.hp)show('dead','Agent utslagen','Våg '+wave+' • '+kills+' besegrade monster • '+p.cash+' kr kvar');
}
function stormAttack(m,dt){
 if(!m.angry&&m.hp<=m.max/2){
  m.angry=true;m.color='#ff55dc';
  burst(m,m.color,32);
  say('Åskväktaren är överladdad!');
 }
 if(!m.attack){
  m.charge-=dt;
  if(m.charge>0)return;
  // Lock the warning and the hit area to the same point on the floor.
  const cross=m.nextCross,delay=cross?1.35:1.1;
  m.attack={x:player.x,y:player.y,cross,delay,left:delay,radius:cross?14:62};
  m.nextCross=!cross;
 }
 const a=m.attack;
 a.left-=dt;
 if(a.left>0)return;
 if(!a.fired){
  a.fired=true;
  const hit=a.cross?Math.min(Math.abs(player.x-a.x),Math.abs(player.y-a.y))<=a.radius:dist(player,a)<=a.radius;
  if(hit)damagePlayer(a.cross?28:22);
  burst(a,m.color,20);
 }
 if(a.left<-.23){m.attack=null;m.charge=m.angry?.45:1.45}
}
function bossAttack(m,dt){
 if(m.storm)return stormAttack(m,dt);
 if(!m.angry&&m.hp<=m.max/2){
  m.angry=true;m.color='#ff253e';
  m.fireTimer=Math.min(m.fireTimer,1);
  burst(m,m.color,32);
  say('Eldbesten är rasande! Se upp för eldbollar!');
 }
 m.fireTimer-=dt;
 if(m.fireTimer<=0){
  const angle=Math.atan2(player.y-m.y,player.x-m.x);
  const dx=Math.cos(angle),dy=Math.sin(angle);
  m.fireballs.push({x:m.x+dx*44,y:m.y+dy*44,dx,dy});
  m.fireTimer=m.angry?1:2;
 }
 m.fireballs=m.fireballs.filter(ball=>{
  ball.x+=ball.dx*220*dt;ball.y+=ball.dy*220*dt;
  if(ball.x<24||ball.x>936||ball.y<76||ball.y>516||blocked(ball.x,ball.y,9)){
   burst(ball,'#ff852b',8);return false;
  }
  if(dist(ball,player)<24){
   burst(ball,'#ff852b',12);damagePlayer(18);return false;
  }
  return true;
 });
}
let pathTimer=0;
function update(dt){
 const p=player;
 noticeTime-=dt;
 if(mode!=='play')return;
 p.cool-=dt;p.inv-=dt;p.swing-=dt;
 let dx=+keys.has('KeyD')+keys.has('ArrowRight')-keys.has('KeyA')-keys.has('ArrowLeft');
 let dy=+keys.has('KeyS')+keys.has('ArrowDown')-keys.has('KeyW')-keys.has('ArrowUp');
 for(const s of sticks.values())if(s.left){dx=s.dx;dy=s.dy}
 const speed=190*dt/Math.max(1,Math.hypot(dx,dy));
 stride=dx||dy?stride+dt*14:0;
 move(p,dx*speed,dy*speed,14);
 if(fire)shoot();
 if(remaining&& (spawn-=dt)<=0){
  const options=gates.map((g,i)=>i).filter(i=>Math.hypot(gates[i][0]-p.x,gates[i][1]-p.y)>245);
  const type=wave>=3&&remaining%4===0?2:remaining%3===0?1:0;
  addEnemy(options[Math.floor(Math.random()*options.length)],type);
  remaining--;spawn=Math.max(.55,1.5-wave*.08);
 }
 shots=shots.filter(s=>{
  s.x+=s.dx*dt;s.y+=s.dy*dt;
  if(s.x<24||s.x>936||s.y<76||s.y>516||blocked(s.x,s.y,2)){burst(s,'#ffd484',3);return false}
  const target=enemies.find(m=>m.hp>0&&!s.hit?.has(m)&&dist(s,m)<m.size*7+3);
  if(target){hurt(target,s.damage);if(s.hit){s.hit.add(target);return true}}
  return !target;
 });
 enemies=enemies.filter(m=>m.hp>0);
 if(!enemies.length&&!remaining){
  if(!breakTime){breakTime=7;p.hp=Math.min(100,p.hp+15);if(wave%5!==0)say((wave+1)%5===0?'Boss i nästa våg! Fyll på i butiken.':'Våg avklarad! Upp till 15 HP återställda')}
  breakTime-=dt;
  if(breakTime<=0)startWave()
 }
 if((pathTimer-=dt)<=0){navigate();pathTimer=.14}
 for(const m of enemies){
  m.flash-=dt;
  const goal=m.goal||p,scale=m.speed*dt/Math.max(1,dist(goal,m));
  if(m.boss){
   // The flying boss can cross crates.
   if(dist(m,p)>49){m.x+=(p.x-m.x)*scale;m.y+=(p.y-m.y)*scale}
   bossAttack(m,dt);
   if(!p.hp)return;
  }else if(dist(m,p)>22)move(m,(goal.x-m.x)*scale,(goal.y-m.y)*scale,14);
  for(const other of enemies){
   if(m.boss||other===m)continue;
   const d=dist(m,other);
   if(d<27)move(m,(m.x-other.x)*dt*6,(m.y-other.y)*dt*6,14);
  }
  if(dist(m,p)<16+m.size*6)damagePlayer(m.damage);
  if(!p.hp)return;
 }
 particles=particles.filter(f=>{f.x+=f.dx*dt;f.y+=f.dy*dt;return (f.t-=dt)>0});
}
const mint='#62ffbc',gold='#ffd074',red='#ff657c',blue='#6accff';
function rect(x,y,w,h,color){c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h)}
function label(str,x,y,size,color='#f2fbff',align='center'){
 c.font=size+'px Pixel,monospace';c.textAlign=align;c.fillStyle=color;c.fillText(str,Math.round(x),Math.round(y));
}
function glow(x,y,r,color){
 const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,'transparent');
 rect(x-r,y-r,2*r,2*r,g);
}
function arena(){
 rect(0,0,960,540,'#0a111d');
 for(let y=64;y<530;y+=40)for(let x=0;x<960;x+=40){
  rect(x,y,39,39,['#213343','#233645','#203140','#223443'][(x/40*7+(y-64)/40*3)%4]);
  rect(x+2,y,36,1,'#344757');
  rect(x+4,y+4,2,2,'#142733');
 }
 for(const x of [60,895]){
  rect(x,80,5,430,'#475660');
  for(let y=103;y<490;y+=19)rect(x+1,y,3,7,'#182633');
 }
 for(const y of [114,468])rect(60,y,837,3,'#485864');
 for(const x of [92,868])for(const y of [195,355]){
  rect(x-18,y-13,36,26,'#405365');rect(x-16,y-11,32,22,'#0e1c2b');
  for(let i=-9;i<11;i+=5)rect(x-15,y+i,30,2,'#314051');
 }
 const shade=c.createRadialGradient(480,290,90,480,290,520);
 shade.addColorStop(0,'#5483ab18');shade.addColorStop(1,'#000619b5');
 rect(24,76,912,440,shade);
 for(const x of [300,660])for(const y of [82,508]){
  const dir=y===82?1:-1;
  for(let i=0;i<80;i++){
   c.globalAlpha=.19*(1-i/80)**2;
   rect(x-25-i,y+dir*i*2,50+2*i,2,'#3fefff');
  }
  c.globalAlpha=1;
 }
 for(const x of [25,928])for(const y of [136,368]){
  rect(x,y,7,49,'#11212c');rect(x+2,y+2,3,45,'#68f6fc');glow(x,y+24,78,'#23edff4a');
 }
 for(const r of [78,84]){
  c.beginPath();c.arc(480,293,r,0,Math.PI*2);c.strokeStyle='#435668';c.lineWidth=2;c.stroke();
 }
 label('G - 01',480,328,60,'#41566b');
 for(const y of [52,516])for(let x=0;x<960;x+=48){
  rect(x,y,46,24,'#111d2a');rect(x+2,y+2,42,12,'#405161');rect(x+3,y+3,40,2,'#586b77');
  rect(x+5,y+16,36,4,'#293948');
 }
 for(let y=76;y<516;y+=40)for(const x of [0,936]){
  rect(x,y,24,39,'#101f2a');rect(x+3,y,18,37,'#384b5c');rect(x+6,y+3,12,30,'#263848');
 }
 for(const [x,y] of gates){
  glow(x,y,64,'#ff315644');
  const side=x<60||x>900;
  c.save();c.translate(x,y);if(side)c.rotate(Math.PI/2);
  rect(-31,-16,62,32,'#0a1322');for(let i=-25;i<=25;i+=7)rect(i,-11,4,22,'#303949');
  for(const z of [-17,14])rect(-26,z,52,3,'#ee5267');c.restore();
 }
 for(const [x,y] of crates){
  for(let j=0;j<9;j++)rect(x-2+j,y+4+j*2,76,57,'#02081727');
  rect(x,y,72,56,'#0c1820');rect(x+2,y+2,68,51,'#2c414b');
  rect(x+2,y+2,68,42,'#698080');rect(x+5,y+5,62,36,'#455d63');
  for(const a of [9,51]){rect(x+a,y,11,54,'#192a36');rect(x+a+2,y+1,7,43,'#354650');rect(x+a+2,y+8,7,10,gold)}
  rect(x+20,y+2,31,2,'#a2bcc1');rect(x+20,y+43,31,2,'#152633');
  for(const a of [9,51])for(const b of [5,36])rect(x+a+4,y+b,3,3,'#96acb7');
  for(let i=0;i<5;i++)rect(x+23+i*5,y+47,3,3,i===0?mint:'#142537');
  for(let i=0;i<3;i++)rect(x+27,y+17+i*5,18,3,'#1c323e');
 }
 for(const x of [300,660])for(const y of [82,508]){
  glow(x,y,110,'#37d5ff66');rect(x-25,y-2,50,4,'#72ecff')
 }
 glow(480,105,114,'#16ff9466');
 rect(413,71,134,54,'#061a21');rect(416,74,128,47,'#358677');rect(420,77,120,41,'#0a3232');
 rect(425,118,110,3,mint);label('BUTIK',480,109,36,mint);
 for(const x of [430,519]){rect(x,94,12,4,mint);rect(x+4,90,4,12,mint)}
 for(let i=0;i<6;i++)rect(444+i*13,132,7,4,mint);
}
const sprites=[
 ['..1.......1..','..11.....11..','..122222221..','.12222222221.','1122222222211','1.200222002.1','..203222302..','1122222222211','1.112000211.1','..1.21112.1..','.11.......11.'],
 ['1...........1','12.........21','.12222222221.','..122222221..','.12220202221.','.12030003021.','1122200022211','1.122333221.1','..11.222.11..','.11.......11.'],
 ['11.........11','121.......121','1222222222221','.12222222221.','1122200022211','1222033302221','1222200022221','1122222222211','1.120333021.1','1112200022111','..11.....11..','..11.....11..'],
];
const profiles=[
 ['...1.....1...','...11....11..','..122222221..','.12222222221.','112222220001.','1.1222220331.','..1122222221.','1111222200011','1..11222111.1','..11..11..1..','.11..11...11.'],
 ['..1..........','..12.....1...','...12222221..','..1222222221.','.112222200001','1122222203331','1.11222220001','...112222211.','..11..1121...','.11.....11...'],
 ['..11....11...','..121...121..','.12222222221.','.122222222221','1122222200001','1222222203331','1222112220001','1121222222221','1.11222200331','111122222001.','...11...111..','..111...111..']
];
function sprite(o,type,size,palette){
 const angle=Math.atan2(player.y-o.y,player.x-o.x);
 const direction=(Math.round(angle*4/Math.PI)+8)%8;
 const back=direction>=5;
 const rows=direction===2||direction===6?sprites[type]:profiles[type];
 c.save();c.translate(Math.round(o.x),Math.round(o.y));
 if(direction>=3&&direction<=5)c.scale(-1,1);
 c.scale(size/2,size/2);
 size=2;
 const x=-rows[0].length,y=-rows.length;
 shadow(0,rows.length-1,14);
 glow(0,0,30,palette[2]+'33');
 if(direction!==2&&direction!==6)c.rotate(Math.sin(angle)*.28);
 rows.forEach((row,j)=>{
  for(let i=0;i<row.length;i++)if(row[i]!=='.')rect(x+i*size-1,y+j*size-1,size+2,size+3,'#070d1d');
 });
 rows.forEach((row,j)=>{
  for(let i=0;i<row.length;i++){
   let pixel=row[i];
   if(pixel==='.')continue;
   if(back&&(pixel==='0'||pixel==='3'))pixel=direction!==6&&i===row.lastIndexOf('3')&&pixel==='3'?'3':'2';
   if(back&&j>3&&j<8&&Math.abs(i-6)===j%2)pixel='1';
   rect(x+i*size,y+j*size,size+.35,size+.35,palette[pixel]);
  }
 });
 c.restore();
}
const suit=[
 '.....hhh....hh......',
 '....hssshhhhssh.....',
 '....hskkkkkkkkh.....',
 '....hkkkkkkkkkh.....',
 '...hsbbbbbbbbbbh....',
 '...hsssssssssssh....',
 '.hhssssssssssssshhh.',
 'hkkkkkkkkkkkkkkkkkkh',
 '.hhhdttttttttttdhhh.',
 '...tkkkkkttkkkkkt...',
 '...tkgskkkkkgskkt...',
 '...tkkskkttkkskkt...',
 '....tkkkffffkkkt....',
 '.....dtffddfftd.....',
 '....hsswwrrwwssh....',
 '...hskbswrrwsbksh...',
 '...skkkbwrRwbkkks...',
 '...kkkksbrRbskkkk...',
 '...wwkskbrRbkskww...',
 '...dtkskkrrkksktd...',
 '.....skkksskkks.....'
];
const fabric={h:'#7799ac',s:'#303747',b:'#171d2a',k:'#06080e',d:'#af5638',t:'#ec985e',f:'#ffcc90',w:'#ffffff',r:'#ff2639',R:'#b80925',g:'#648295'};
let stride=0;
function shadow(x,y,w){
 c.fillStyle='#02071499';c.beginPath();c.ellipse(x,y,w,6,0,0,Math.PI*2);c.fill();
}
// Five views mirrored for the left half of the aiming circle.
const hat=suit.slice(0,8);
const angled=[
 ...hat,
 '.hhhbdtttttttttdhhh.',
 '...kbdtkkkkkttkkk...',
 '...kdtfkgskkkkkgk...',
 '...kttfkkskkttkkk...',
 '....bdttkkkffffkt...',
 '.....bdttffddftd....',
 '....hsssbwwrrwwsh...',
 '...hskksbswrrwsbh...',
 '...skkskkbwrRwbsb...',
 '...skkskksbrRbsbk...',
 '...wwkskkkbrRbksw...',
 '...dtkskkkkrrkksd...',
 '.....skkkksskks.....'
];
const profile=[
 ...hat,
 '.hhhbbbbbdtttttdhhh.',
 '....kkkkbdtkkkkkk...',
 '....kkkdtttkgskkk...',
 '....bkkdfttkkskkk...',
 '.....kbddtttkkkff...',
 '......bbdtttddtd....',
 '.....hssssswwrh.....',
 '....hskkkksbwrsh....',
 '....skkbsskkbrwb....',
 '....skbskskkbrsb....',
 '....bkbskwttbskb....',
 '.....kbkkkskksb.....',
 '.....bkkkkskkkb.....'
];
const rear=[
 ...hat,
 '.hhhbbbbbbbbbbbbhhh.',
 '...tkkkkkkkkkkkkt...',
 '...dkkbbbbbbbbkkd...',
 '...dkkkbbbbbbkkkd...',
 '....bkkkkkkkkkkb....',
 '.....bbddddddbb.....',
 '....hsswwwwwwssh....',
 '...hskssssssssksh...',
 '...skkbkkkkkkbkks...',
 '...kkkbkkkkkkbkkk...',
 '...wwkbkkkkkkbkww...',
 '...dtkbkkkkkkbktd...',
 '.....skkkbbkkks.....'
];
const rearAngle=[
 ...hat,
 '.hhhbbbbbbbbbttdhhh.',
 '...bkkkkkkkkdtkkk...',
 '...bkkbbbbkdttkgk...',
 '...bkkkbbbkdtfkkk...',
 '....bkkkkkkddttt....',
 '.....bbkkkddttd.....',
 '....hssswwwwwssh....',
 '...hskkssssssbksh...',
 '...skkbkkkkkkbkkb...',
 '...skkbkkkkkkbksb...',
 '...wwkbkkkkkkbww....',
 '...dtkbkkkkkkbtd....',
 '.....skkkkbkkks.....'
];
const views=[profile,angled,suit,angled,profile,rearAngle,rear,rearAngle];
function agent(p){
 const x=Math.round(p.x),y=Math.round(p.y),step=Math.round(Math.sin(stride)*2);
 const facing=(Math.round(aim*4/Math.PI)+8)%8;
 const sideView=facing===0||facing===4;
 c.save();
 c.translate(x,y);
 c.scale(1.25,1.25);
 shadow(0,21,21);
 glow(0,0,47,p.inv>0?'#ff536499':p.armor?'#45adff88':'#8de6ff40');
 for(const side of [-1,1]){
  const leg=side*(sideView?4+step:6)-4;
  rect(leg,12,8,9+side*step,fabric.b);
  rect(leg-1,18+side*step,10,5,fabric.k);
  rect(leg,18+side*step,6,1,fabric.h);
 }
 const top=-26+Math.abs(step);
 function drawWeapon(){
  c.save();
  c.rotate(aim);
  if(Math.cos(aim)<0)c.scale(1,-1);
  const recoil=p.cool>guns[p.gun].delay-.07;
  const tip=31+Math.round(7*Math.max(0,-Math.sin(aim)))+p.gun*3-(recoil?3:0);
  rect(7,-3,13,9,fabric.k);rect(14,-3,3,7,fabric.w);
  rect(17,-3,6,7,fabric.t);
  rect(19,-5,tip-18,8,'#050814');rect(20,-4,tip-21,5,'#515c73');
  rect(20,-4,tip-21,2,[blue,mint,gold,'#ff864a'][p.gun]);rect(tip-4,-6,3,2,'#0a111c');
  if(p.gun===3){rect(22,2,tip-6-22,3,'#96acbb');rect(24,2,10,5,'#c45b34')}
  if(recoil){glow(tip+6,0,32,'#ffb525cc');rect(tip+1,-5,7,10,gold);rect(tip+3,-2,13,4,'#fff6bb')}
  c.restore();
 }
 if(facing>=5)drawWeapon();
 c.save();
 if(facing>=3&&facing<=5)c.scale(-1,1);
 views[facing].forEach((row,j)=>{
  for(let i=0;i<row.length;i++)if(row[i]!=='.')rect(-20+i*2,top+j*2,2,2,fabric[row[i]]);
 });
 if(p.armor)for(const side of [-1,1])rect(side*12-2,top+30,5,3,blue);
 c.restore();
 if(facing<5)drawWeapon();
 c.restore();
}
const background=document.createElement('canvas');
background.width=960;background.height=540;
function cacheArena(){
 arena();background.getContext('2d').drawImage(canvas,0,0);
}
cacheArena();
document.fonts.load('72px Pixel').then(cacheArena);
function drawStorm(m,t){
 const a=m.attack,light=m.color;
 if(a){
  c.save();
  c.beginPath();c.rect(24,76,912,440);c.clip();
  const r=a.radius;
  const fill=light+(a.fired?'ca':'44');
  c.strokeStyle=light;c.lineWidth=3;
  if(a.cross){
   rect(a.x-r,76,r*2,440,fill);rect(24,a.y-r,912,r*2,fill);
   for(const side of [-1,1]){
    rect(a.x+side*r,76,2,440,light);rect(24,a.y+side*r,912,2,light);
   }
   if(a.fired){rect(a.x-4,76,8,440,'white');rect(24,a.y-4,912,8,'white')}
  }else{
   c.beginPath();c.arc(a.x,a.y,r,0,Math.PI*2);c.fillStyle=fill;c.fill();c.stroke();
   if(a.fired){
    c.beginPath();c.moveTo(a.x,76);
    for(let y=88;y<a.y;y+=16)c.lineTo(a.x+Math.sin(y*17+t*31)*16,y);
    c.lineTo(a.x,a.y);c.lineWidth=8;c.stroke();c.lineWidth=4;c.strokeStyle='white';c.stroke();
    glow(a.x,a.y,80,'#ffffff');
   }
  }
  if(!a.fired){
   c.beginPath();c.arc(a.x,a.y,54*a.left/a.delay,0,Math.PI*2);c.strokeStyle='white';c.stroke();
   label('!',a.x,a.y-34,28);
  }
  c.restore();
 }
 const y=m.y+Math.sin(t*4)*5;
 shadow(m.x,m.y+44,46);
 c.save();c.translate(Math.round(m.x),Math.round(y));
 glow(0,0,102,light+'88');
 const shell=m.flash>0?'#ffffff':'#6963bf';
 for(const side of [-1,1]){
  c.save();c.scale(side,1);
  rect(26,-29,17,58,'#131334');
  rect(38,-46,16,76,'#191836');rect(42,-42,8,67,shell);
  rect(46,-57,8,24,light);rect(50,-64,6,12,'white');
  rect(35,-20,22,32,'#332b75');rect(38,-17,16,24,shell);
  for(let i=0;i<3;i++)rect(41,-13+7*i,11,3,light);
  rect(36,24,12,16,light);rect(39,40,6,6,'white');
  c.restore();
 }
 rect(-26,-42,52,83,'#111331');rect(-37,-31,74,60,'#111331');
 rect(-22,-38,44,74,shell);rect(-32,-26,64,48,shell);
 rect(-17,-34,34,4,'#aaaaff');rect(-28,-20,56,36,'#2b205a');
 rect(-23,-16,46,28,'#060d20');
 const angle=Math.atan2(player.y-y,player.x-m.x);
 const ex=9*Math.cos(angle),ey=5*Math.sin(angle)-2;
 glow(ex,ey,30,light);rect(ex-10,ey-8,20,16,light);rect(ex-5,ey-5,10,10,'white');
 for(let i=-1;i<=1;i++)rect(10*i-3,21,6,11,'#181636');
 c.restore();
}
function drawBoss(m,t){
 if(m.storm)return drawStorm(m,t);
 const y=m.y-4+Math.sin(t*4)*4;
 shadow(m.x,m.y+42,54);
 glow(m.x,y,m.angry?126+12*Math.sin(t*9):100,m.angry?'#ff002bdb':'#ff440080');
 c.save();c.translate(Math.round(m.x),Math.round(y));
 const flap=Math.round(Math.sin(t*(m.angry?11:6))*10);
 for(const side of [-1,1]){
  c.save();c.scale(side,1);
  for(let i=0;i<7;i++){
   const top=-20-i*4+Math.round(flap*i/6);
   const length=50-i*5+(i%2)*8;
   rect(32+i*6,top,9,length,'#35142a');
   rect(32+i*6,top+3,6,length-9,m.angry?(i%2?'#af0635':'#ff243c'):(i%2?'#d03627':'#ff6529'));
   rect(32+i*6,top,7,5,gold);
  }
  c.restore();
 }
 c.restore();
 sprite({x:m.x,y},m.type,m.size,['#390d22','#a52a20',m.flash>0?'#ffffff':m.color,'#fff9aa']);
 if(m.fireTimer<.45){
  const angle=Math.atan2(player.y-m.y,player.x-m.x);
  drawFire({x:m.x+44*Math.cos(angle),y:m.y+44*Math.sin(angle),dx:0,dy:0},t,1-m.fireTimer/.45);
 }
}
function drawFire(ball,t,scale=1){
 c.save();c.translate(ball.x,ball.y);c.scale(scale,scale);
 glow(0,0,40,'#ff4c00ed');
 for(let i=6;i>0;i--){
  const r=10-i;
  rect(-ball.dx*i*5-r,-ball.dy*i*5-r+Math.sin(t*20+i)*2,2*r,2*r,i>3?'#ff3319aa':'#ff8b16');
 }
 rect(-10,-7,20,14,'#ff421c');rect(-7,-10,14,20,'#ff421c');
 rect(-7,-7,14,14,'#ffba19');rect(-5,-5,10,10,'#fff9c4');
 c.restore();
}
function bossBar(m){
 const y=player.y>460?54:510;
 rect(222,y,516,28,'#130f1b');rect(224,y+2,512,24,'#572233');
 rect(224,y+2,Math.round(512*m.hp/m.max),24,m.storm?'#50319b':'#b53520');
 rect(224,y+2,Math.round(512*m.hp/m.max),3,m.storm?m.color:gold);
 const prefix=m.angry?(m.storm?'ÖVERLADDAD ':'RASANDE '):'BOSS   /   ';
 label(prefix+m.name.toUpperCase()+'     '+m.hp+' / '+m.max+' HP',480,y+21,22);
}
function draw(){
 const p=player;
 c.drawImage(background,0,0);
 const t=performance.now()/1000;
 for(const [x,y] of gates){
  c.globalAlpha=.5+.3*Math.sin(t*3);
  glow(x,y,55,'#ff234d80');c.globalAlpha=1;
 }
 for(const m of enemies){
  if(m.boss)continue;
  sprite({x:m.x,y:m.y+2*Math.sin(t*7+m.x)},m.type,m.size,['#0c111b',['#336845','#972c4a','#633999'][m.type],m.flash>0?'#ffffff':m.color,'#fff6bb']);
  rect(m.x-16,m.y-8*m.size-7,32,5,'#08121c');rect(m.x-15,m.y-8*m.size-6,30*m.hp/m.max,3,m.color);
 }
 const boss=enemies.find(m=>m.boss);
 if(boss)drawBoss(boss,t);
 agent(p);
 if(p.swing>.32){
  const progress=(.55-p.swing)/.23;
  c.save();c.translate(p.x,p.y);c.rotate(aim+progress*Math.PI*2);
  c.strokeStyle=meleeWeapons[p.blade].color+'bb';c.lineWidth=4;
  c.beginPath();c.arc(0,0,62,p.blade?-2:0,p.blade?0:Math.PI*2);c.stroke();
  if(p.blade){
   rect(19,-3,20,6,'#754a36');
   rect(34,-5,28,10,meleeWeapons[p.blade].color);
   if(p.blade===2)rect(47,-15,14,30,'#a8bbce');
   rect(36,-2,26,4,'#fff');
  }
  c.restore();
 }
 if(mode==='ready')label('▼',p.x,p.y-38,17,mint);
 for(const s of shots){glow(s.x,s.y,18,'#ffae22ad');for(let i=0;i<5;i++)rect(s.x-2-s.dx*i*.006,s.y-2-s.dy*i*.006,5,5,'#ffd07499');rect(s.x-2,s.y-2,4,4,'white')}
 for(const f of particles)if(f.text)label(f.text,f.x,f.y,24,f.color);else rect(f.x,f.y,4,4,f.color);
 if(boss)for(const ball of boss.fireballs)drawFire(ball,t);
 if(p.inv>.5)rect(0,52,960,488,'#ff405322');
 rect(0,0,960,52,'#08111c');
 const hud=[['HP',p.hp,red],['VÄST',p.armor,blue],['SKOTT',p.ammo,gold],['VAPEN',guns[p.gun].name,'white'],['KASSA',p.cash+' kr',mint],['VÅG',wave,'#dabbff']];
 hud.forEach(([key,value,color],i)=>{
  let x=18+158*i;
  label(key,x,31,20,'#a4bacc','left');label(value,x+121,33,i===3&&p.gun===3?22:28,color,'right');
  if(i<2){rect(x,39,121,5,'#263544');rect(x,39,121*value/100,5,color)}
  if(i<5)rect(x+138,10,2,32,'#243444')
 });
 if(boss)bossBar(boss);
 const prompt=noticeTime>0?notice:mode==='ready'?'Rör dig eller skjut för att börja':dist(p,shop)<=78?'[E] Öppna butik':breakTime?'Nästa våg om '+Math.ceil(breakTime)+' s':'';
 if(prompt){
  c.font='25px Pixel';const w=c.measureText(prompt).width+44;
  const y=p.y>390?170:454;
  rect(480-w/2,y-29,w,42,'#07151ff2');rect(480-w/2,y+11,w,2,mint);label(prompt,480,y,25,mint);
 }
 for(const s of sticks.values()){
  c.strokeStyle='#ffffff88';c.lineWidth=3;c.beginPath();c.arc(s.x,s.y,45,0,7);c.stroke();
  rect(s.x+s.dx*40-9,s.y+s.dy*40-9,18,18,mint)
 }
}
const movement=['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'];
window.onkeydown=e=>{
 if(e.ctrlKey||e.altKey||e.metaKey)return;
 if(modal.open){
  if(!e.repeat&&((mode==='shop'&&e.code==='KeyE')||(mode==='paused'&&e.code==='KeyP')))resume();
  return;
 }
 if(e.code==='KeyP'||e.code==='Escape'){e.preventDefault();if(!e.repeat)pause();return}
 if(e.code==='KeyE'&&!e.repeat)store();
 if(e.code==='Space'){e.preventDefault();melee()}
 if(movement.includes(e.code)){e.preventDefault();keys.add(e.code);mode='play'}
};
window.onkeyup=e=>keys.delete(e.code);
$('#hit').onclick=melee;$('#buy').onclick=store;
function point(e){
 const b=canvas.getBoundingClientRect();return {x:(e.clientX-b.left)*960/b.width,y:(e.clientY-b.top)*540/b.height}
}
let mouse=null;
canvas.onpointerdown=e=>{
 if(e.button!==0)return;
 const pos=point(e);
 if(dist(pos,shop)<57&&dist(player,shop)<=78){store();return}
 canvas.setPointerCapture(e.pointerId);
 mode='play';
 if(e.pointerType==='touch'){
  mouse=null;sticks.set(e.pointerId,{...pos,left:pos.x<480,dx:0,dy:0});
 }else{
  mouse=pos;fire=true;
  aim=Math.atan2(pos.y-player.y,pos.x-player.x);
  shoot();
 }
};
canvas.onpointermove=e=>{
 const pos=point(e),s=sticks.get(e.pointerId);
 if(e.pointerType!=='touch'){mouse=pos;return}
 if(!s)return;
 const d=Math.max(40,dist(pos,s));s.dx=(pos.x-s.x)/d;s.dy=(pos.y-s.y)/d;
 if(!s.left){aim=Math.atan2(s.dy,s.dx);fire=dist(pos,s)>6}
};
canvas.onpointercancel=canvas.onpointerup=e=>{
 if(!sticks.get(e.pointerId)?.left)fire=false;
 sticks.delete(e.pointerId);
};
reset();
let last=performance.now();
function frame(now){
 let dt=Math.min(.08,(now-last)/1000);last=now;
 if(!modal.open){
  if(mouse)aim=Math.atan2(mouse.y-player.y,mouse.x-player.x);
  while(dt>0){const step=Math.min(dt,1/100);update(step);dt-=step}
  draw();
 }
 requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
