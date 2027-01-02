
const cv=document.querySelector('canvas'),c=cv.getContext('2d'),bg=new Image(),sprites=new Image(),gojo=new Image(),poses=new Image(),fists=new Image(),sukuna=new Image(),megumi=new Image(),jogo=new Image(),mahoraga=new Image(),choso=new Image(),uraume=new Image(),yuji=new Image(),todo=new Image()
bg.src='arena.webp';sprites.src='spirits.webp';gojo.src='gojo.webp';poses.src='poses.webp';fists.src='fists.webp';sukuna.src='sukuna.webp';megumi.src='megumi.webp';jogo.src='jogo.webp';mahoraga.src='mahoraga.webp';choso.src='choso.webp';uraume.src='uraume.webp';yuji.src='yuji.webp';todo.src='todo.webp'
const {cos,sin,PI,hypot,random}=Math, tau=2*PI,clamp=(v,l,h)=>Math.max(l,Math.min(v,h))
const skills=['Lapse Blue','Reversal Red','Hollow Purple','Infinity Shield','Unlimited Void'],keys='qerfg',colors=['#248aff','#ff294a','#b04bff','#42fbf2','#a6baff'],delays=[3,3.5,0,9,16]
const waves=[[1,2,1],[1,1,2,1],[3,2],[2,1,2,1,1],[3,1,2,1]]
const duration=4
let hitStop=0,frozen=0,spiritTime=0
let p,enemies,shots,fx,cd,charge,wave,mode='intro',time=0,last=0,held={},notice,wait,shake,ac
function sound(from,to,d){
 if(!ac)return
 let o=ac.createOscillator(),g=ac.createGain()
 o.type='triangle';o.frequency.value=from;o.frequency.exponentialRampToValueAtTime(to,ac.currentTime+d)
 g.gain.value=.14;g.gain.exponentialRampToValueAtTime(.001,ac.currentTime+d)
 o.connect(g).connect(ac.destination);o.start();o.stop(ac.currentTime+d)
}
function message(s,t=1.6){notice={s,t}}
function spawn(){
 enemies=waves[wave].map((k,i)=>{
 let max=[0,68,55,wave===4?490:260][k]
 return {k,max,hp:max,x:[850,1080,110,1180,200][i],y:[531,478,484,562,575][i],vx:0,vy:0,fire:1.6+i*.25,flash:0,dir:1}
 })
 shots=[];wait=0;message('Våg '+(wave+1)+(wave===4?'  •  Portens väktare':''));p.hp=Math.min(100,p.hp+20)
}
let duel=false,picking=false,hero=0,rival=1,cpu=null
const levels=[
 {name:'Lätt',speed:.52,think:2.6,start:1.55,domain:13,counter:1.9,goal:5},
 {name:'Medel',speed:.71,think:1.35,start:.8,domain:9,counter:1.15,goal:9},
 {name:'Svår',speed:.94,think:.66,start:.4,domain:5,counter:.55,goal:14}
]
let difficulty=1,clash=null,response=0,result=null
function field(a,ice){return Math.max(ice,a.volcano,a.garden,a.shrine||0,a.moon||0,a.blizzard||0,a.echo||0,a.team||0)}
function canCounter(){
 return duel&&!clash&&cd[4]<=0&&field(cpu.p,cpu.frozen)>0
}
function detectClash(){
 if(clash||!field(p,frozen)||!field(cpu.p,cpu.frozen))return
 clash={left:3,hits:0,goal:levels[difficulty].goal}
 held={};cpu.held={};p.buffer=cpu.p.buffer=0
 sound(820,65,.55)
}
function tapClash(){
 if(!clash||mode!=='play')return
 clash.hits++
 sound(220+clash.hits*38,160,.12)
 if(clash.hits>=clash.goal)finishClash(true)
}
function finishClash(win){
 const loser=win?cpu.p:p
 if(loser.garden)loser.pets=loser.pets.filter(a=>!a.fromGarden)
 loser.team=loser.echo=loser.blizzard=loser.moon=loser.garden=loser.volcano=loser.shrine=0
 if(win)cpu.frozen=0;else frozen=0
 clash=null;response=0;result={win,left:1.6}
 shake=9;sound(win?280:480,win?1050:44,.46)
}
function drawClash(){
 const {left,hits,goal}=clash
 const ratio=hits/goal
 box(0,82,1280,528,'#020416aa')
 for(const [x,col] of [[338,'#3be5ed'],[942,'#ff315e']]){
  c.save();c.translate(x,325);c.rotate(time*2)
  for(let i=0;i<14;i++){
   c.rotate(PI/7)
   box(65,-2,100+35*sin(time*6+i),3,col+'a0')
  }
  c.restore()
 }
 box(290,158,700,315,'#060a21f7',22,'#acacda')
 txt('DOMAIN CLASH',640,210,46,'white','center',900)
 txt('Tryck snabbt på mellanslag eller klicka!',640,263,23,'#d9eaff')
 txt('DU',338,310,17,'#5fffee','left')
 txt(left.toFixed(1)+' s',640,308,26)
 txt('DATOR',942,310,17,'#ff7192','right')
 box(338,336,604,22,'#80203d',11)
 if(hits)box(338,336,604*ratio,22,'#52f0cc',11)
 box(506,384,268,57,'#95fff4',12)
 txt(hits+' / '+goal+' tryck',640,414,23,'#041127')
}
function pickOpponent(){
 slide=0;hero=choice;picking=true;choice=(hero+1)%roster.length
}
function startMatch(){
 if(picking){rival=choice;choice=hero;duel=true;picking=false}
 toggle()
}
function setupDuel(){
 p.x=300;p.hp=p.max=500
 const fighter={...p,x:980,dir:-1,team:0,echo:0,blizzard:0,iceFx:[],moon:0,spells:[],flames:[],pets:[],bot:true,think:levels[difficulty].start,clock:0,back:0}
 enemies=[fighter];shots=[]
 cpu={p:fighter,enemies:[p],choice:rival,shots:[],cd:cd.slice(),charge:[false,false],frozen:0,held:{},notice:{s:'',t:0}}
 message('Duell mot '+roster[rival],1.3)
}
// Run the same combat and sprite code with the other fighter's private state.
function asComputer(fn){
 const player={p,enemies,choice,shots,cd,charge,frozen,held,notice}
 ;({p,enemies,choice,shots,cd,charge,frozen,held,notice}=cpu)
 try{fn()}finally{
  Object.assign(cpu,{p,enemies,choice,shots,cd,charge,frozen,held,notice})
  ;({p,enemies,choice,shots,cd,charge,frozen,held,notice}=player)
 }
}
function blocked(){
 return duel&&(p.chill>0||p.bound>0||(p.bot?false:cpu.frozen>0))
}
function plan(dt){
 const e=enemies[0],d=dist(p,e),dx=e.x-p.x,dy=e.y-p.y
 p.clock+=dt;p.think-=dt;p.back-=dt
 if(p.think<=0&&p.move<0){
  const close=d<185,threat=e.shield>0||e.veil>0
  let priorities=[
   [charge.every(Boolean)&&!threat?2:-1,close?3:-1,0,d<540?1:-1],
   [p.hp<370?3:-1,close?1:-1,0,2],
   [p.clock>6?5:-1,close?3:-1,0,1,2],
   [close?3:-1,0,1,2],
   [close?2:-1,1,0,3],
   [e.chill>0?2:-1,1,close?3:-1,0,2],
   [d>155?1:-1,d<=160?0:-1,close?2:-1,3],
   [close?2:-1,d>540&&!threat?0:-1,1,3,!threat?0:-1]
  ][choice]
  if(p.clock>levels[difficulty].domain&&!threat&&!field(e,0))priorities.unshift(4)
  const skill=priorities.find(i=>i>=0&&cd[i]<=0)
  if(skill!==undefined){
   if(skill===5)callMahoraga();else cast(skill)
   p.think=levels[difficulty].think+random()*.65
  }
  if(close&&random()<.38)p.back=.65
 }
 const retreat=e.shield>0||p.back>0
 const spacing=retreat?340:choice===2&&p.pets.length?225:82
 const dir=Math.sign(dx||1)*(Math.abs(dx)<spacing-20?-1:Math.abs(dx)>spacing+14?1:0)
 const lane=dy+(d>240?55*sin(p.clock*3):0)
 held={a:dir<0,d:dir>0,w:lane< -19,s:lane>19,' ':d<110&&!retreat}
}
function update(dt){
 if(!duel)return advance(dt)
 if(clash){
  clash.left-=dt
  if(clash.left<=0)finishClash(false)
  return
 }
 if(result&&(result.left-=dt)<=0)result=null
 const opponent=cpu.p
 if(field(p,frozen)&&cpu.cd[4]<=0){
  response+=dt
  if(response>=levels[difficulty].counter)asComputer(()=>cast(4))
 }else response=0
 detectClash()
 if(clash)return
 if(cpu.frozen<=0)advance(dt)
 if(opponent.hp>0&&p.hp>0&&frozen<=0)asComputer(()=>{
  if(!blocked())plan(dt)
  advance(dt)
 })
 if(p.hp>0&&opponent.hp>0)detectClash()
 if(p.hp<=0||opponent.hp<=0){mode=p.hp<=0?'lost':'won';held={}}
}
function duelHud(){
 for(const [a,id,x,col] of [[p,choice,38,'#52f0cc'],[cpu.p,rival,803,'#ff5773']]){
  txt(roster[id].toUpperCase(),x,39,20,'white','left',900)
  txt(Math.ceil(Math.max(0,a.hp))+' / 500',x+355,40,17,col,'right')
  box(x,60,355,13,'#152438',6,'#ffffff55');box(x+2,62,351*clamp(a.hp/500,0,1),9,col,5)
  if(mode==='play'){
   const tagY=a.y+(a.bot&&Math.abs(p.x-a.x)<84&&Math.abs(p.y-a.y)<26?-203:6)
   box(a.x-41,tagY,82,23,'#060b20e8',10)
   txt(a.bot?'DATOR':'DU',a.x,tagY+12,13,col)
  }
 }
 box(552,20,176,46,'#060c23de',22,'#b4d7ff70');txt('Duell • '+levels[difficulty].name,640,44,18)
 if(cpu.frozen>0&&!clash)txt('Du är fryst i '+cpu.frozen.toFixed(1)+' s',640,156,20)
}
function reset(){
 hitStop=0
 clash=result=null;response=0
 p={max:100,vx:0,vy:0,fire:0,team:0,echo:0,blizzard:0,iceFx:[],moon:0,spells:[],flames:[],volcano:0,pets:[],garden:0,veil:0,move:-1,step:0,age:0,x:420,y:525,k:0,dir:1,hp:100,shield:0,combo:-1,chain:0,buffer:0,flash:0};frozen=0;cd=Array(6).fill(0);charge=[false,false];fx=[];wave=0;shake=0;if(duel)setupDuel();else spawn()
}
reset()
function toggle(){
 ac??=new AudioContext();ac.resume()
 held={}
 if(mode==='play'){mode='pause';return}
 if(mode!=='pause')reset()
 mode='play'
}
const dist=(a,b)=>hypot(a.x-b.x,a.y-b.y)
function target(){return enemies.filter(e=>e.hp>0).sort((a,b)=>dist(p,a)-dist(p,b))[0]}
function burst(x,y,col,n=18){
 for(let i=0;i<n;i++){
 let a=random()*tau,v=random()*310
 fx.push({x,y,col,vx:cos(a)*v,vy:sin(a)*v,t:.15+random()*.4})
 }
}
function hit(e,d,col){
 if(e.hp<=0)return
 if(duel){
  if(e.shield>0||e.veil>0)return
  if(e.guard){
   const kind=d<17?2:d<50?1:3
   d=Math.ceil(d*(1-e.guard.levels[kind]*.25))
   e.guard.last=kind;e.guard.levels[kind]=Math.min(3,e.guard.levels[kind]+1)
  }
 }
 e.hp-=d;e.flash=.11;burst(e.x,e.y-55,col,e.hp<=0?42:7)
 if(e.hp<=0)sound(160,28,.32)
}
function hurt(d,kind){
 if(p.veil>0||p.shield>0||p.flash>0)return
 if(p.guard&&kind){
  const a=p.guard
  d=Math.round(d*(1-a.levels[kind]*.25))
  a.levels[kind]=Math.min(3,a.levels[kind]+1);a.last=kind
  burst(a.x,a.y-210,'#ffdc68',12)
 }
 p.flash=.65;p.hp=Math.max(0,p.hp-d);shake=7;sound(120,33,.2)
 if(!p.hp)mode='lost'
}
const todoNames=['Boogie Woogie','Rusande slag','Kraftspark','Gard','Brödraduell']
const todoColors=['#ffe085','#8efcff','#ff984c','#8acaff','#ff94ce']
const todoDelays=[4,3,4,9,20]
function drawTodo(bob){
 const m=p.move,t=p.age
 let f=0
 if(m>=0){
  c.scale(p.dir*p.face,1)
  if(m>=5)f=t<moves[m][0][0]?1:t<moves[m][1][0]?(m===7?3:2):0
  else f=[t<.08?8:9,t<.12?10:11,t<.15?12:13,14,15][m]
 }else if(p.running){
  c.scale(p.dir*p.runDir,1)
  f=4+Math.floor(p.step*.8)%4
 }else if(p.shield>0)f=14
 const row=f>>2,sy=[0,318,625,937][row],h=[315,305,310,317][row]
 const sx=f===11?899:f%4*313,w=f===11?354:f===10?267:311
 c.drawImage(todo,sx,sy,w,h,-w*.31,-h*.61+(f===0?bob*.45:0),w*.61,h*.61)
 if(f===9)orb(5,-130,19,'#ffcc42')
 if(f===11)orb(91,-116,15,'#57eaff')
 if(f===13)orb(73,-140,16,'#ff8024')
}
function castTodo(i,e){
 if(!e&&i<3)return
 if(i===2&&dist(p,e)>212){message('Rusa fram med E före sparken');return}
 if(i===0&&(e.shield>0||e.veil>0)){message('Motståndaren är skyddad');return}
 animate(i,e);cd[i]=todoDelays[i]
 if(i===0){
  const x=p.x,y=p.y
  p.x=clamp(e.x,65,1215);p.y=clamp(e.y,445,590)
  e.x=x;e.y=y;p.face=p.dir=e.x>=p.x?1:-1
  p.vx=p.vy=e.vx=e.vy=0;p.dash=e.dash=null
  e.bound=.85
  p.swap={x,y,tx:p.x,ty:p.y,t:0}
  burst(x,y-85,'#ffe05c',35);burst(p.x,p.y-85,'#a6ffff',35)
  sound(1350,90,.085);sound(430,30,.12)
 }else if(i===1){
  const d=dist(e,p)||1,r=Math.min(490,Math.max(0,d-76))/d
  p.dash={x:p.x,y:p.y,dx:(e.x-p.x)*r,dy:(e.y-p.y)*r,t:0}
  sound(620,130,.18)
 }else if(i===2){
  for(const a of enemies)if(dist(a,p)<=212&&!(a.shield>0||a.veil>0)){
   hit(a,65,todoColors[i]);a.vx=(a.x>=p.x?1:-1)*980
  }
  shake=7;sound(220,32,.26)
 }else if(i===3){p.shield=2.6;sound(260,840,.26)}
 else{p.team=5;p.assist=0;p.strikes=0;sound(520,50,.8)}
}
function updateTodo(dt){
 if(p.swap&&(p.swap.t+=dt)>.48)p.swap=null
 if(p.dash){
  const a=p.dash;a.t+=dt
  const t=Math.min(1,a.t/.16)
  p.x=clamp(a.x+t*a.dx,65,1215);p.y=clamp(a.y+t*a.dy,445,590)
  if(t===1){
   for(const e of enemies)if(dist(e,p)<137)hit(e,45,todoColors[1])
   p.dash=null;shake=4
  }
 }
 if(p.team>0){
  p.team=Math.max(0,p.team-dt);p.assist-=dt
  if(p.assist<=0&&p.strikes<5){
   const e=target()
   if(!e)return
   p.strikes++;p.assist+=1
   const dir=e.x>1110?1:e.x<170?-1:e.x>p.x?-1:1
   p.partner={x:e.x-dir*82,y:e.y-10,dir}
   hit(e,26,'#ff87a2');burst(e.x,e.y-94,'#ffdb68',15)
   sound(290,35,.18)
  }
 }
}
function drawTeam(){
 box(0,0,1280,720,'#50165375')
 for(let j=0;j<46;j++){
  const x=(j*337+time*270)%1520-240
  box(x,90+(j*131)%500,140,2,'#ffbed933')
 }
 box(426,84,428,42,'#210f25e6',19)
 txt('Brödraduell   '+p.team.toFixed(1)+' s',640,105,22)
 const a=p.partner
 if(a&&p.assist>.35){
  c.save();c.globalAlpha=clamp((p.assist-.35)*4,0,1)
  c.translate(a.x,a.y);c.scale(a.dir,1);c.shadowBlur=18;c.shadowColor='#ff82c5'
  c.drawImage(yuji,620,0,310,317,-85,-174,170,174)
  orb(64,-119,13,'#6bffff');c.restore()
 }
}
function drawTodoFx(){
 if(p.swap){
  const {x,y,tx,ty,t}=p.swap
  c.save();c.globalAlpha=1-t/.48
  c.strokeStyle='#ffec93';c.lineWidth=3
  c.beginPath();c.moveTo(x,y-87);c.quadraticCurveTo((tx+x)/2,Math.min(y,ty)-215,tx,ty-87);c.stroke()
  for(const [u,v] of [[x,y],[tx,ty]]){
   c.save();c.translate(u,v-86);c.scale(.48,1)
   circle(0,0,75+t*100,'#ffeb91',6);circle(0,0,84+t*100,'white',2)
   c.restore()
  }
  c.restore()
 }
 drawYujiFx()
}
const yujiNames=['Divergent Fist','Knärusning','Rundspark','Gard','Själens eko']
const yujiColors=['#51ffe7','#ffa880','#ff5e70','#84bfff','#ff92b7']
const yujiDelays=[2.5,3.5,4,9,19]
function drawYuji(bob){
 const m=p.move,t=p.age
 let f=0
 if(m>=0){
  c.scale(p.dir*p.face,1)
  if(m>=5)f=t<moves[m][0][0]?1:t<moves[m][1][0]?(m===7?3:2):0
  else f=[t<.09?8:9,t<.12?10:11,t<.15?12:13,14,15][m]
 }else if(p.running){
  c.scale(p.dir*p.runDir,1)
  f=4+Math.floor(p.step*.8)%4
 }else if(p.shield>0)f=14
 const row=f>>2,sy=[0,321,631,925][row],h=[317,309,293,335][row]
 const sx=[0,310,620,935][f%4],w=f===9?318:310
 const scale=[.56,.59,.6,.53][row]
 c.drawImage(yuji,sx,sy,w,h,-w*scale/2,-h*scale+(f===0?bob*.45:f===11?-13:0),w*scale,h*scale)
 if(f===9||f===2)orb(78,-117,14,yujiColors[0])
 if(f===11)orb(42,-105,15,yujiColors[1])
 if(f===13)orb(65,-128,13,yujiColors[2])
 if(f===15)orb(6,-117,15,yujiColors[4])
}
function castYuji(i,e){
 if(!e&&i<3)return
 if((i===0||i===2)&&dist(e,p)>(i===0?160:196)){message('Gå närmare eller rusa fram med E');return}
 animate(i,e);cd[i]=yujiDelays[i]
 sound(410,68,.22)
 if(i===3){p.shield=2.6;return}
 if(i===4){p.echo=5;p.beat=0;p.beatCount=0;return}
 if(i===1){
  const d=dist(e,p)||1,r=Math.min(455,Math.max(0,d-75))/d
  p.dash={x:p.x,y:p.y,dx:(e.x-p.x)*r,dy:(e.y-p.y)*r,t:0}
 }else if(i===0){
  hit(e,24,yujiColors[0]);p.second={e,t:.3}
 }else{
  for(const a of enemies)if(dist(a,p)<=196&&!(a.shield>0||a.veil>0)){
   hit(a,58,yujiColors[2]);a.vx=(a.x>=p.x?1:-1)*890
  }
  shake=6
 }
}
function updateYuji(dt){
 if(p.dash){
  const a=p.dash;a.t+=dt
  const t=Math.min(1,a.t/.16)
  p.x=clamp(a.x+t*a.dx,65,1215);p.y=clamp(a.y+t*a.dy,445,590)
  if(t===1){
   for(const e of enemies)if(dist(e,p)<129)hit(e,36,yujiColors[1])
   p.dash=null
  }
 }
 if(p.second&&(p.second.t-=dt)<=0){
  const e=p.second.e;p.second=null
  if(e.hp>0&&enemies.includes(e)&&!(e.shield>0||e.veil>0)){
   hit(e,42,yujiColors[0]);burst(e.x,e.y-86,'#75fff6',34)
   shake=7;sound(214,32,.32)
  }
 }
 if(p.echo>0){
  p.echo=Math.max(0,p.echo-dt);p.beat-=dt
  if(p.beat<=0&&p.beatCount<5){
   p.beatCount++;p.beat+=1
   for(const e of enemies)hit(e,22,yujiColors[4])
   sound(136,42,.22)
  }
 }
}
function drawEcho(){
 box(0,0,1280,720,'#55172e7a')
 c.save();c.translate(p.x,p.y);c.scale(1,.33)
 for(let j=0;j<3;j++){
  const t=(1-p.beat+j/3)%1
  c.globalAlpha=1-t;circle(0,0,80+880*t,'#ffd7bc',6)
 }
 c.restore()
 box(427,84,426,43,'#361226e8',20)
 txt('Själens eko   '+p.echo.toFixed(1)+' s',640,106,22)
}
function drawYujiFx(){
 if(p.second)orb(p.second.e.x,p.second.e.y-87,12+45*p.second.t,'#4efbe6')
 if(p.dash){
  c.save();c.globalAlpha=.65
  for(let n=0;n<6;n++)box(Math.min(p.x,p.dash.x),p.y-110+n*14,Math.abs(p.x-p.dash.x),3,'#ffb797')
  c.restore()
 }
 if(p.move===2&&p.age>.14&&p.age<.45){
  c.save();c.translate(p.x,p.y-96);c.scale(p.face,.34)
  c.beginPath();c.arc(0,0,147,-2,2);c.strokeStyle='#ff9083';c.lineWidth=7;c.stroke();c.restore()
 }
}
const iceNames=['Isspjut','Frost Calm','Iskross','Issköld','Frozen Star']
const iceColors=['#87eaff','#bbeaff','#759fff','#81fff6','#d7c7ff']
const iceDelays=[2,6,5,10,19]
function drawUraume(bob){
 const m=p.move,t=p.age
 let f=0
 if(m>=0){
  c.scale(p.dir*p.face,1)
  if(m>=5)f=t<moves[m][0][0]?1:t<moves[m][1][0]?(m===7?3:2):1
  else f=[t<.08?8:9,10,t<.16?11:14,12,t<.27?13:15][m]
 }else if(p.running){
  c.scale(p.dir*p.runDir,1)
  f=4+Math.floor(p.step*.8)%4
 }
 const row=f>>2,sy=[0,318,619,942][row],h=[315,296,316,320][row]
 const scale=row===1?.59:.56
 c.drawImage(uraume,f%4*311,sy,311,h,-88,-h*scale+(f===0?bob*.45:0),176,h*scale)
 if(f===10)orb(20,-139,13,'#86eaff')
 if(f===12||f===15)orb(9,-111,17,'#79bbff')
}
function castIce(i,e){
 if(!e&&i!==3)return
 animate(i,e);cd[i]=iceDelays[i]
 sound(1120+i*94,330,.3);sound(690,1350,.23)
 if(i===3){p.shield=3;return}
 if(i===4){p.blizzard=5;p.snowTick=0;p.snowHits=0;return}
 const a={i,x:p.x,y:p.y-116,tx:e.x,ty:e.y-78,age:0}
 p.iceFx.push(a)
 for(const v of enemies){
  if(v.hp<=0||v.shield>0||v.veil>0)continue
  if(i===0&&v!==e)continue
  if(i>0&&dist(v,e)>222&&!(i===2&&v.chill>0))continue
  const shatter=i===2&&v.chill>0
  hit(v,[38,18,shatter?104:52][i],iceColors[i])
  if(i===1){v.chill=2;v.buffer=0}
  if(i===2){
   v.chill=0
   burst(v.x,v.y-73,'#dcffff',35)
   if(shatter){shake=8;v.shattered=.6}
  }
 }
}
function updateIce(dt){
 p.iceFx=p.iceFx.filter(s=>(s.age+=dt)<.46)
 if(p.blizzard>0){
  p.blizzard=Math.max(0,p.blizzard-dt);p.snowTick-=dt
  if(p.snowTick<=0&&p.snowHits<10){
   p.snowHits++;p.snowTick+=.5
   for(const e of enemies)hit(e,11,'#ccfaff')
  }
 }
}
function crystal(x,y,a,size){
 c.save();c.translate(x,y);c.rotate(a);c.scale(size,size)
 c.fillStyle='#56aaff';c.fill(new Path2D('M0 -40 L11 4 L0 21 L-11 4Z'))
 c.fillStyle='#dbffff';c.fill(new Path2D('M0 -40 L0 21 L-11 4Z'))
 c.fillStyle='#91eaff';c.fill(new Path2D('M0 -40 L11 4 L2 0Z'))
 c.restore()
}
function drawIce(){
 for(const s of p.iceFx){
  c.save();c.globalAlpha=clamp(1.6-s.age*3.5,0,1)
  c.shadowBlur=10;c.shadowColor='#69dafa'
  if(s.i===0){
   const f=clamp(s.age*6,0,1)
   c.translate(s.x+(s.tx-s.x)*f,s.y+(s.ty-s.y)*f)
   c.rotate(Math.atan2(s.ty-s.y,s.tx-s.x))
   box(-135,-2,130,4,'#a2faff')
   crystal(0,0,PI/2,1.5)
  }else{
   c.translate(s.tx,s.ty)
   const r=clamp(s.age*4,0,1)*145
   for(let j=0;j<14;j++){
    c.rotate(tau/14)
    crystal(0,-r,s.i===1?0:s.age*9,.52+sin(j)*.2)
   }
  }
  c.restore()
 }
}
function drawBlizzard(){
 box(0,0,1280,720,'#12377988')
 for(let j=0;j<144;j++){
  const x=(j*397+time*125)%1280,y=(j*j*177+time*(120+j%12*10))%640
  if(j%10===0)crystal(x,y,-.55,.55)
  else circle(x,y,1+j%3,'#e1ffffc9')
 }
 box(451,84,378,42,'#102652df',20)
 txt('Frozen Star   '+p.blizzard.toFixed(1)+' s',640,106,22)
}
const bloodNames=['Piercing Blood','Supernova','Blodsvärd','Blodsköld','Blodmåne']
const bloodColors=['#ff3159','#ca89ff','#ff737a','#ffb7ce','#ff467c']
const bloodDelays=[2.5,6,3,10,20]
function castBlood(i,e){
 if(!e&&i!==3)return
 if(i===2&&!enemies.some(a=>dist(a,p)<205)){message('Gå närmare för att använda blodsvärdet');return}
 animate(i,e);cd[i]=bloodDelays[i]
 sound([950,350,770,250,130][i],48,.42)
 if(i===3){p.shield=3;return}
 if(i===4){p.moon=5;p.pulse=0;p.beats=0;return}
 const angle=Math.atan2(e.y-p.y,e.x-p.x)
 const x=i===1?e.x:p.x,y=i===1?e.y:p.y
 p.spells.push({i,x,y,age:0,angle,dir:p.face})
 for(const a of enemies){
  if(a.hp<=0||a.shield>0||a.veil>0)continue
  if(i===0){
   const dx=a.x-x,dy=a.y-y
   if(dx*cos(angle)+dy*sin(angle)<0||Math.abs(dx*sin(angle)-dy*cos(angle))>70)continue
  }else if(hypot(a.x-x,a.y-y)>(i===1?225:205))continue
  hit(a,[49,26,65][i],bloodColors[i])
  if(i===1)a.poison={ticks:8,next:.5}
  if(i===2)cut(a.x,a.y-70,3)
 }
 shake=i===1?7:4
}
function updateBlood(dt){
 p.spells=p.spells.filter(s=>(s.age+=dt)<.48)
 if(p.moon>0){
  p.moon=Math.max(0,p.moon-dt);p.pulse-=dt
  if(p.pulse<=0&&p.beats<5){
   p.beats++;p.pulse+=1
   let drained=false
   for(const a of enemies)if(a.hp>0&&!(a.shield>0||a.veil>0)){
    hit(a,17,'#ff3159');drained=true
   }
   if(drained)p.hp=Math.min(p.max,p.hp+5)
  }
 }
 for(const a of enemies)if(a.poison){
  a.poison.next-=dt
  if(a.poison.next<=0){
   hit(a,6,'#ce85ff')
   a.poison.next+=.5
   if(--a.poison.ticks<=0)a.poison=null
  }
 }
}
function drawBlood(){
 for(const {x,y,i,age,angle,dir} of p.spells){
  c.save();c.translate(x,y-(i===0?124:78));c.globalAlpha=clamp(1.45-age*3,0,1)
  c.shadowBlur=14;c.shadowColor='#ff143c'
  if(i===0){
   c.rotate(angle);c.translate(49,0)
   box(0,-10,1400,20,'#9b062b');box(0,-5,1400,10,'#ff2348');box(0,-2,1400,4,'#ffeaca')
   for(let j=0;j<6;j++){c.beginPath();c.ellipse(70+j*94+age*250,0,10,28,0,0,tau);c.strokeStyle='#ff6078';c.lineWidth=2;c.stroke()}
  }else if(i===1){
   const r=225*Math.min(1,age*4+.15)
   circle(0,0,r,'#ae083c44');circle(0,0,r,'#fa508f',3)
   for(let j=0;j<18;j++){c.rotate(tau/18);box(0,-2,r,4,'#ff3463');orb(r,0,11,'#ff376b')}
  }else{
   c.scale(dir,1);c.rotate(-.8+age*4)
   c.fillStyle='#ff264f';c.fill(new Path2D('M-42 -117 Q298 -28 0 124 Q244 -23 -42 -117'))
  }
  c.restore()
 }
}
function drawMoon(){
 box(0,0,1280,720,'#57012d99')
 c.save();c.shadowBlur=55;c.shadowColor='#ff0d4f'
 circle(640,245,101,'#ed1843');circle(649,232,90,'#430822')
 c.restore();txt('Blodmåne   '+p.moon.toFixed(1)+' s',640,106,23)
}
function drawChoso(bob){
 const m=p.move,t=p.age
 let f=0
 if(m>=0){
  c.scale(p.dir*p.face,1)
  if(m>=5)f=t<moves[m][0][0]?1:t<moves[m][1][0]?(m===7?3:2):1
  else f=[t<.055?8:9,t<.09?10:11,t<.08?12:14,12,t<.28?13:15][m]
 }else if(p.running){
  c.scale(p.dir*p.runDir,1)
  f=4+Math.floor(p.step*.8)%4
 }
 const row=f>>2,sy=[0,320,597,905][row],h=[317,276,305,336][row]
 const sx=f===14?620:f===15?978:f%4*315,w=f===14?355:f===15?282:311
 const scale=[.555,.63,.575,.53][row]
 c.drawImage(choso,sx,sy,w,h,-(f===15?129:156)*scale,-h*scale+(f===0?bob*.45:0),w*scale,h*scale)
 if(f===8||f===12)orb(12,-119,12,'#fc124c')
 if(f===11)orb(70,-128,13,'#b20f52')
}
const fireNames=['Eldklot','Vulkanutbrott','Max Meteor','Eldsköld','Iron Mountain']
const fireColors=['#ff9441','#ff5031','#ffbd5b','#ffd064','#ff5936']
const fireDelays=[1.6,4,9,10,19]
function drawJogo(bob){
 const m=p.move,t=p.age
 let f=0
 if(m>=0){
  c.scale(p.dir*p.face,1)
  if(m>=5)f=t<moves[m][0][0]?(m===7?8:1):t<moves[m][1][0]?(m===7?3:2):1
  else f=[t<.09?8:9,t<.1?10:11,t<.35?13:14,12,15][m]
 }else if(p.running){
  c.scale(p.dir*p.runDir,1)
  f=4+Math.floor(p.step*.8)%4
 }
 const sy=[0,318,625,946][f>>2],h=[311,301,315,307][f>>2]
 c.drawImage(jogo,f%4*314,sy,312,h,-84,-h*.54+(f===0?bob*.45:0),168,h*.54)
 if(f===9||f===2)orb(68,-103,14,'#ff630b')
 if(f===12||f===15)orb(0,-90,18,'#ff9b14')
}
function castFire(i,e){
 if(!e&&i!==3)return
 animate(i,e);cd[i]=fireDelays[i]
 sound([520,230,130,320,170][i],30,[.35,.55,1,.6,2][i])
 if(i===3){p.shield=3;p.scorch=0;return}
 if(i===4){p.volcano=5;p.lavaTick=0;p.ticks=0;return}
 p.flames.push({i,x:i?e.x:p.x,y:i?e.y:p.y,age:0,target:e})
}
function updateFire(dt){
 if(p.volcano>0){
  p.volcano=Math.max(0,p.volcano-dt);p.lavaTick-=dt
  if(p.lavaTick<=0&&p.ticks<10){
   p.ticks++;p.lavaTick+=.5
   for(const a of enemies)hit(a,11,'#ff6826')
  }
 }
 if(p.shield>0){
  p.scorch-=dt
  if(p.scorch<=0){
   p.scorch+=.35
   for(const a of enemies)if(dist(a,p)<142)hit(a,12,'#ffaa30')
  }
 }
 for(const s of p.flames){
  s.age+=dt
  if(s.boom!==undefined){s.boom+=dt;continue}
  if(!s.i){
   if(s.age<.09){s.x=p.x;s.y=p.y;continue}
   const d=dist(s,s.target)||1,step=Math.min(1,dt*900/d)
   s.x+=(s.target.x-s.x)*step;s.y+=(s.target.y-s.y)*step
   if(dist(s,s.target)>24)continue
  }else if(s.age<(s.i===1?.32:.8))continue
  s.boom=0
  for(const a of enemies)if(hypot(s.x-a.x,(s.y-a.y)/(s.i?.28:1))<[90,186,320][s.i]){
   hit(a,[34,63,148][s.i],fireColors[s.i])
   if(s.i===1)a.bound=.72
  }
  burst(s.x,s.y-56,'#ffbe40',28+s.i*18);shake=3+s.i*4;sound(145,23,.28+s.i*.12)
 }
 p.flames=p.flames.filter(s=>s.boom===undefined||s.boom<.4)
}
function drawFire(){
 for(const s of p.flames){
  c.save();c.translate(s.x,s.y)
  const r=[90,186,320][s.i]
  if(s.boom!==undefined){
   c.globalAlpha=Math.max(0,1-s.boom/.4)
   orb(0,-60,40+s.i*25,'#ff6200')
   if(s.i===1)for(let j=-2;j<=2;j++)for(let n=0;n<6;n++)orb(j*54,-18-n*37,27-n*3,'#ff7925')
   c.scale(1,.38);circle(0,0,r*(.5+s.boom*1.25),'#ff9d25',8)
  }else if(!s.i){
   if(s.age>=.09)orb(0,-85,24,'#ff6c14')
  }else{
   c.save();c.scale(1,.28);circle(0,0,r,'#ff3a123d');circle(0,0,r,'#ffb62e',3);c.restore()
   if(s.i===2){
    c.translate(0,-620+570*s.age/.8)
    for(let n=4;n>=0;n--)orb(0,-n*42,65-n*10,'#ff5400')
    circle(0,0,50,'#45131c')
    for(let j=0;j<7;j++){c.rotate(.9);box(9,-2,34,4,'#ff8b14')}
   }
  }
  c.restore()
 }
}
function drawVolcano(){
 box(0,0,1280,720,'#85150880')
 for(let j=0;j<85;j++){
  const h=(j*j*197+time*125)%540
  box((j*351+sin(h*.021)*26)%1280,590-h,4,9,'#ffca56',2)
 }
 for(let j=0;j<27;j++)orb(j*50,588+12*sin(j+time*4),22,'#ff5400')
 box(380,85,520,42,'#310b09de',20)
 txt('Coffin of the Iron Mountain   '+p.volcano.toFixed(1)+' s',640,106,22)
}
const shadowNames=['Divine Dogs','Nue','Toad','Skuggflykt','Shadow Garden']
const shadowColors=['#78deff','#ce93ff','#8dffad','#a0aafa','#b776ff']
const shadowDelays=[10,11,10,7,21]
function drawMegumi(bob){
 const m=p.move,t=p.age
 let f=0
 if(m>=0){
  c.scale(p.dir*p.face,1)
  if(m>=5)f=t<moves[m][0][0]?1:t<moves[m][1][0]?(m===7?3:2):1
  else f=[8,9,10,10,11][m]
 }else if(p.running){
  c.scale(p.dir*p.runDir,1)
  f=4+Math.floor(p.step*.8)%4
 }
 if(p.veil>0)c.globalAlpha=.48
 const sy=[0,318,625][f>>2],h=(f<4?314:f<8?305:312)
 c.drawImage(megumi,f%4*314,sy,312,h,-90,-h*.57+(f===0?bob*.45:0),178,h*.57)
 if(p.swordStrike&&p.swordStrike.age<.2&&(f===2||f===3)){
  c.save()
  c.translate(f===2?74:34,f===2?-125:-164)
  const swing=clamp(p.swordStrike.age/(moves[m][1][0]-moves[m][0][0]),0,1)
  c.rotate(f===3?1.35-swing*2.35:-1.1+swing*2.45)
  c.shadowBlur=10;c.shadowColor='#9272ff'
  box(-17,-3,31,6,'#221333',2,'#d7c7ff')
  box(10,-11,4,22,'#ffde8a',2)
  c.beginPath();c.moveTo(14,-4);c.quadraticCurveTo(68,-3,106,-14)
  c.quadraticCurveTo(96,4,14,5);c.fillStyle='#b9a2ff';c.fill()
  c.strokeStyle='white';c.lineWidth=2;c.stroke()
  c.restore()
 }
 if(m>=0&&m<5)orb(f===8?35:5,f===10?-12:-120,13,shadowColors[m])
}
function summon(k){
 const old=p.pets.find(a=>a.k===k)
 if(old){old.life=7;return}
 const a={k,x:p.x+(k%2?40:-40),y:p.y,dir:p.dir,life:7,fire:.18}
 p.pets.push(a);burst(a.x,a.y-18,'#95b3ff')
}
function castShadow(i,e){
 cd[i]=shadowDelays[i];animate(i,e)
 if(i===0){summon(0);summon(1)}
 if(i===1)summon(2)
 if(i===2)summon(3)
 if(i===3)p.veil=2
 if(i===4){
  p.garden=6
  const old=new Set(p.pets)
  for(let k=0;k<4;k++)summon(k)
  for(const a of p.pets)a.fromGarden=!old.has(a)
 }
 sound(160+i*65,38,.68)
}
function callMahoraga(){
 if(clash||choice!==2||mode!=='play'||blocked()||cd[5]>0)return
 animate(4,target())
 cd[5]=45
 p.guard={x:clamp(p.x+105*p.dir,85,1195),y:p.y,dir:p.dir,life:15,fire:0,levels:[0,0,0,0],pose:0}
 burst(p.guard.x,p.y-115,'#ffde65',47);sound(430,45,.85)
}
function updateGuard(dt){
 const a=p.guard
 if(!a)return
 a.life-=dt
 if(a.life<=0){burst(a.x,a.y-100,'#ffde65',28);p.guard=null;return}
 a.fire-=dt
 const e=enemies.filter(v=>v.hp>0).sort((u,v)=>dist(a,u)-dist(a,v))[0]
 const goal=e||p
 if(a.fire>.83){a.pose=3;return}
 a.dir=goal.x>=a.x?1:-1
 const dx=goal.x-a.x-a.dir*93,dy=goal.y-a.y-14
 const step=Math.min(1,dt*365/Math.max(1,hypot(dx,dy)))
 a.x=clamp(a.x+dx*step,68,1212);a.y+=dy*step
 a.pose=hypot(dx,dy)>20?1:0
 if(!e||dist(a,e)>145){a.wind=0;return}
 if(a.fire>0)return
 a.pose=2;a.wind=(a.wind||0)+dt
 if(a.wind<.24)return
 a.wind=0;a.fire=1.05;a.pose=3
 for(const v of enemies){
  if(v.hp<=0||(v.x-a.x)*a.dir<0||dist(a,v)>165)continue
  hit(v,p.garden?84:56,'#ffdf72')
  v.vx=a.dir*210
 }
 shake=5;sound(530,36,.24)
}
function drawGuard(a){
 c.save();c.translate(a.x,a.y);c.scale(a.dir,1)
 c.globalAlpha=clamp(a.life*3,0,1)
 c.save();c.scale(1,.17);circle(0,0,88,'#0a052699');circle(0,0,89,'#ffdc67',3);c.restore()
 const [sx,sy,w,h,foot]=[[0,0,620,616,605],[630,0,624,615,591],[0,626,572,628,1250],[580,630,674,621,1200]][a.pose]
 c.shadowColor='#ffbf47';c.shadowBlur=6
 c.drawImage(mahoraga,sx,sy,w,h,-114,(sy-foot)*.385-(a.pose===1?10*Math.abs(sin(time*11)):0),w*.385,h*.385)
 if(a.pose===3){
  c.globalAlpha*=clamp((a.fire-.83)/.22,0,1)
  c.beginPath();c.arc(0,-110,150,-.87,.55);c.lineWidth=7;c.strokeStyle='#fff4a8';c.stroke()
 }
 c.restore()
}
function guardPanel(){
 const a=p.guard
 box(38,88,296,68,'#090d20e8',10,'#edc058')
 c.drawImage(mahoraga,173,0,300,284,42,90,66,63)
 txt('Mahoraga',112,110,18,'#ffdb7b','left')
 txt(a?'Aktiv '+a.life.toFixed(1)+' s':cd[5]>0?'Redo om '+Math.ceil(cd[5])+' s':'Framkalla i 15 s',112,135,15,'white','left',500)
 box(288,104,32,32,'#392b19',6,'#edc058');txt('T',304,120,18)
 if(a&&a.last)txt('Skydd mot '+(duel?['','slag','småträffar','tunga slag']:['','skuggdjur','ögon','demoner'])[a.last]+'  '+a.levels[a.last]*25+' %',40,178,16,'#ffe68b','left')
}
function updatePets(dt){
 updateGuard(dt)
 p.garden=Math.max(0,p.garden-dt);p.veil=Math.max(0,p.veil-dt)
 for(const a of p.pets){
  a.life-=dt;a.fire-=dt
  const bird=a.k===2,toad=a.k===3
  const live=enemies.filter(e=>e.hp>0)
  const score=e=>dist(e,a)-(bird&&e.k===2?1400:toad&&e.k===3?900:0)
  const e=live.sort((u,v)=>score(u)-score(v))[0]
  const goal=e||p
  a.dir=goal.x>=a.x?1:-1
  const dx=goal.x-a.x-a.dir*(toad?155:bird?83:57)
  const dy=goal.y-a.y+[-29,30,-5,18][a.k]
  const step=Math.min(1,dt*(bird?540:toad?290:405)/Math.max(1,hypot(dx,dy)))
  a.x=clamp(a.x+dx*step,42,1238);a.y=clamp(a.y+dy*step,420,590)
  if(!e||a.fire>0||dist(a,e)>(bird?440:toad?270:97))continue
  a.fire=[.85,.85,1.15,1.6][a.k];a.victim=e
  if(toad)e.bound=1.1
  hit(e,[10,10,20,11][a.k]*(p.garden?1.5:1),shadowColors[Math.max(0,a.k-1)])
  sound(bird?720:190,56,.14)
 }
 p.pets=p.pets.filter(a=>a.life>0)
}
function drawPet(a){
 const k=a.k,bird=k===2,toad=k===3,w=bird?132:116
 const y=a.y-(bird?188+10*sin(time*6):toad?29:39+Math.abs(sin(time*11))*9)
 c.save()
 c.globalAlpha=Math.min(1,a.life*3)
 if(a.victim&&((bird&&a.fire>.9)||(toad&&a.fire>1.17))){
  const dx=a.victim.x-a.x,dy=a.victim.y-70-y
  c.beginPath();c.moveTo(a.x,y)
  for(let j=1;j<=9;j++)c.lineTo(a.x+dx*j/9+(bird&&j<9?sin(j*17+time*28)*20:0),y+dy*j/9)
  c.lineWidth=toad?6:3;c.strokeStyle=toad?'#ff8baf':'#e6c6ff'
  c.shadowBlur=12;c.shadowColor=c.strokeStyle;c.stroke()
 }
 c.translate(a.x,y);c.scale(a.dir,1)
 c.shadowBlur=9;c.shadowColor=p.garden?'#bf68ff':'#54caff'
 c.drawImage(megumi,k*314,944,312,309,-w/2,-w/2,w,w)
 c.restore()
}
const demonSkills=['Dismantle','Cleave','Furnace','Läkning','Malevolent Shrine']
const demonColors=['#ff7398','#ff294a','#ff9224','#73ffbe','#ff315f']
const demonDelays=[2,3,6,12,18]
function drawSukuna(bob){
 const m=p.move,t=p.age
 let f=0
 if(m>=0){
  c.scale(p.dir*p.face,1)
  if(m>=5)f=t<moves[m][0][0]?(m===7?8:1):t<moves[m][1][0]?(m===7?3:2):1
  else f=[t<.09?10:11,t<.1?8:9,t<.1?12:t<.28?13:14,12,15][m]
 }else if(p.running){
  c.scale(p.dir*p.runDir,1)
  f=4+Math.floor(p.step*.8)%4
 }
 const sy=[0,318,626,938][f>>2],bottom=[311,310,310,310,607,607,591,617,920,916,933,933,1248,1248,1248,1250][f]
 const h=(bottom-sy)*.58
 c.drawImage(sukuna,f%4*314,sy,312,bottom-sy,-91,-h+(f===0?bob*.45:f===6?-16:0),181,h)
 if(m===2&&t<.28)orb(14,-119,12+t*54,'#ff7609')
 if(m===3)orb(8,-122,17,'#44ff9a')
 if(m===4)orb(0,-120,16,'#ff1238')
 if(m>=5&&f===2)orb(70,-125,9,'#ff154e')
}
function cut(x,y,count){
 for(let j=0;j<count;j++)fx.push({x,y,vx:0,vy:0,t:.29,angle:(j%2?-1:1)*(.35+random()*.85)})
}
function castDemon(i,e){
 if(!e&&i!==3)return
 if(i===3&&p.hp===p.max){message('Du har redan fullt liv');return}
 if(i===1&&!enemies.some(a=>dist(a,p)<205)){message('Gå närmare för att använda Cleave');return}
 animate(i,e);cd[i]=demonDelays[i]
 if(i===3){
  p.hp=Math.min(p.max,p.hp+35);burst(p.x,p.y-80,demonColors[i],42);sound(270,820,.56);return
 }
 if(i===4){
  p.shrine=4;p.tick=0;p.hits=0;sound(190,24,2);return
 }
 if(i===2){
  shots.push({i:6,x:p.x,y:p.y,t:1.55,delay:.28,dir:p.face,seen:new Set()})
  sound(490,55,.8);return
 }
 sound(750,65,.19)
 for(const a of enemies){
  if(i===0?a!==e:dist(a,p)>=205)continue
  hit(a,i===0?40:76,demonColors[i]);cut(a.x,a.y-78,i===0?2:5)
 }
 shake=i===0?4:8
}
function shrine(dt){
 p.shrine=Math.max(0,p.shrine-dt);p.tick-=dt
 if(p.tick<=0&&p.hits<8){
  p.tick+=.5;p.hits++;sound(340,48,.15)
  for(const a of enemies){hit(a,14,'#ff1544');cut(a.x,a.y-84,2)}
 }
}
function drawShrine(){
 box(0,0,1280,720,'#75001b65')
 c.save();c.translate(640,254);c.rotate(time*.45)
 for(let i=0;i<16;i++){
  c.rotate(PI/8)
  box(-2,100,4,36,'#ff5169')
  box(-1,152,2,170,'#ff244955')
 }
 circle(0,0,110,'#ff193a',3);circle(0,0,97,'#290311ee');circle(0,0,98,'#ff6078',2)
 c.restore();txt('伏魔',640,254,51,'#ffddd9')
 txt('Malevolent Shrine   '+p.shrine.toFixed(1)+' s',640,109,23)
}
function cast(i){
 if(mode!=='play'||clash||cd[i]>0)return
 if(blocked()&&!(i===4&&duel&&(p.bot||canCounter())))return
 let e=target()
 if(choice===7)return castTodo(i,e)
 if(choice===6)return castYuji(i,e)
 if(choice===5)return castIce(i,e)
 if(choice===4)return castBlood(i,e)
 if(choice===3)return castFire(i,e)
 if(choice===2)return castShadow(i,e)
 if(choice===1)return castDemon(i,e)
 if(i===2&&!charge.every(Boolean)){message('Använd '+['Lapse Blue','Reversal Red'].filter((_,j)=>!charge[j]).join(' och ')+' först');return}
 if(i!==3&&!e)return
 if(i===4){frozen=duration;sound(760,32,1.3);sound(72,28,3);burst(p.x,p.y-80,colors[i],65)}
 animate(i,e)
 cd[i]=delays[i]
 if(i===4)return
 if(i<2){charge[i]=true;if(notice.s.startsWith("Använd"))notice.t=0}
 if(i===3){p.shield=3.5;sound(290,940,.5);burst(p.x,p.y-60,colors[i]);return}
 p.dir=e.x>=p.x?1:-1
 if(i===0){
 shots.push({i,delay:.09,x:e.x,y:e.y,t:1.9});sound(800,65,1.3)
 }else if(i===1){
 shots.push({i,delay:.10,x:p.x,y:p.y,t:.48,seen:new Set()});sound(230,25,.5);shake=5
 }else{
 charge=[false,false];sound(410,22,1.1)
 shots.push({i,delay:.28,x:p.x,y:p.y,dir:p.dir,t:1.6,seen:new Set()})
 }
}
function punch(){
 p.combo=p.chain>0?(p.combo+1)%3:0
 p.chain=.77;p.buffer=0;p.connected=false
 animate(5+p.combo,target())
 sound(250,55,.12)
}
const flashChance=.15, doubleChance=.25
function impact(){
 p.connected=true
 const heavy=p.combo===2
 let critical,damage,lava=false,sword=false,blood=false,ice=false
 for(const e of enemies){
  const front=(e.x-p.x)*p.face
  if(e.hp<=0||front<0||front>(e.k===3?139:115)||Math.abs(e.y-p.y)>65)continue
  if(duel&&(e.shield>0||e.veil>0))continue
  // Roll once per connecting punch, even when it hits several spirits.
  if(critical===undefined){
   const roll=Math.random()
   critical=(choice===0||choice===1||choice===6||choice===7)&&roll<flashChance
   lava=choice===3&&roll<doubleChance
   sword=choice===2&&roll<doubleChance
   blood=choice===4&&roll<doubleChance
   ice=choice===5&&roll<doubleChance
   damage=[17,19,34][p.combo]*(critical?3:(lava||sword||blood||ice)?2:1)
  }
  hit(e,damage,ice?'#c2ffff':blood?'#ff2056':sword?'#c5adff':lava?'#ff8b21':critical?'#ff1238':'#49faff')
  if(!frozen){
   e.vx=p.face*(heavy?660:42)
   e.fire=Math.max(e.fire,heavy?.48:.14)
  }
 }
 if(sword){
  const x=p.x+p.face*86,y=p.y-107
  p.swordStrike={x,y,damage,age:0,dir:p.face,heavy}
  hitStop=.045
  shake=7;burst(x,y,'#b495ff',21);burst(x,y,'#ecffff',12)
  sound(1250,210,.16);sound(270,60,.23)
 }else if(ice){
  const x=p.x+p.face*(heavy?28:67),y=p.y-(heavy?157:125)
  p.iceStrike={x,y,damage,age:0,dir:p.face}
  hitStop=.05;shake=7;burst(x,y,'#b3fcff',23);sound(1500,290,.3)
 }else if(blood){
  const x=p.x+p.face*(heavy?33:72),y=p.y-(heavy?155:119)
  p.bloodStrike={x,y,damage,age:0,dir:p.face,heavy}
  hitStop=.055;shake=8
  burst(x,y,'#ff1752',22);burst(x,y,'#ffb4ce',9)
  sound(390,60,.19);sound(126,33,.32)
 }else if(lava){
  const x=p.x+p.face*(heavy?54:69),y=p.y-(heavy?147:105)
  p.lavaStrike={x,y,damage,age:0,dir:p.face,heavy}
  hitStop=.055
  shake=9;burst(x,y,'#ff6300',36);burst(x,y,'#ffdd55',22)
  sound(185,30,.4);sound(430,65,.2)
 }else if(critical){
  const x=p.x+p.face*69,y=p.y-(heavy?132:107)
  p.blackFlash=makeFlash(x,y,damage,p.face)
  hitStop=.075
  shake=11
  burst(x,y,'#ff1238',12);burst(x,y,'#080111',8)
  sound(310,24,.24);sound(85,21,.54)
 }else if(critical===false){
  shake=Math.max(shake,heavy?7:3)
  burst(p.x+p.face*71,p.y-(heavy?132:107),'#adffff',heavy?29:13)
  sound(heavy?125:180,26,heavy?.32:.18)
 }
}
function advance(dt){
 if(duel){
  p.bound=Math.max(0,(p.bound||0)-dt)
  if(p.shield<=0&&p.veil<=0){
   p.x=clamp(p.x+p.vx*dt,65,1215);p.y=clamp(p.y+p.vy*dt,445,590)
  }
  p.vx*=Math.exp(-5*dt);p.vy*=Math.exp(-5*dt)
 }
 if(choice===7)updateTodo(dt)
 if(choice===6)updateYuji(dt)
 if(choice===5)updateIce(dt)
 for(const a of duel?[p]:enemies){
  if(a.chill>0)a.chill-=dt
  if(a.shattered>0)a.shattered-=dt
 }
 if(choice===4)updateBlood(dt)
 if(choice===3)updateFire(dt)
 if(choice===2)updatePets(dt)
 if(p.shrine>0)shrine(dt)
 if(p.swordStrike&&(p.swordStrike.age+=dt)>.8)p.swordStrike=null
 if(p.iceStrike&&(p.iceStrike.age+=dt)>.8)p.iceStrike=null
 if(p.bloodStrike&&(p.bloodStrike.age+=dt)>.8)p.bloodStrike=null
 if(p.lavaStrike&&(p.lavaStrike.age+=dt)>.8)p.lavaStrike=null
 if(p.blackFlash&&(p.blackFlash.age+=dt)>.8)p.blackFlash=null
 frozen=Math.max(0,frozen-dt)
 if(!frozen)spiritTime+=dt
 notice.t-=dt;shake=Math.max(0,shake-32*dt)
 cd=cd.map(t=>Math.max(0,t-dt))
 p.shield-=dt;p.flash-=dt;p.chain-=dt;p.buffer-=dt
 let dx=+(held.d||held.arrowright||0)-(held.a||held.arrowleft||0),dy=+(held.s||held.arrowdown||0)-(held.w||held.arrowup||0),v=dt*(p.veil?520:340)/Math.max(1,hypot(dx,dy))
 if(blocked())dx=dy=0
 if(p.bot)v*=levels[difficulty].speed
 let oldX=p.x,oldY=p.y
 p.x=clamp(p.x+dx*v,65,1215);p.y=clamp(p.y+dy*v*.7,445,590)
 let travel=hypot(p.x-oldX,p.y-oldY)
 p.running=travel>0
 p.step=p.running?p.step+travel/18:0
 p.age+=dt
 if(p.move>=0&&p.age>=moves[p.move].at(-1)[0])p.move=-1
 let near=target()
 if(near)p.dir=near.x>=p.x?1:-1
 p.runDir=Math.sign(dx)||p.dir
 if(!blocked()&&(held[' ']||p.buffer>0)&&p.move===-1)punch()
 if(!blocked()&&p.move>=5&&!p.connected&&p.age>=moves[p.move][0][0])impact()
 if(!duel)for(let e of enemies){
 if(e.hp<=0)continue
 if(e.chill>0){e.flash-=dt;continue}
 if(e.bound>0){e.bound-=dt;e.flash-=dt;continue}
 if(frozen){e.flash-=dt;continue}
 let d=dist(e,p)||1,a=(p.x-e.x)/d,b=(p.y-e.y)/d
 e.dir=a>0?-1:1;e.fire-=dt;e.flash-=dt
 let speed=e.k===2?clamp((d-330)*2,-85,90):e.k===3?62:112+wave*8
 if(d<62&&e.k!==2)speed=0
 if(e.k===2&&e.fire<=0){
 shots.push({i:5,x:e.x,y:e.y,vx:a*240,vy:b*240,t:5});e.fire=2.4
 }
 if(d<(e.k===3?107:79)){
 if(p.shield>0){e.vx=-a*550;e.vy=-b*250}
 else if(e.fire<=0){hurt(e.k===3?22:10,e.k);e.fire=.95}
 }
 for(let f of enemies)if(f!==e&&dist(f,e)<80){e.x+=(e.x-f.x)*dt*1.6;e.y+=(e.y-f.y)*dt*1.6}
 e.x=clamp(e.x+(a*speed+e.vx)*dt,48,1232);e.y=clamp(e.y+(b*speed+e.vy)*dt,450,585)
 e.vx*=Math.exp(-5*dt);e.vy*=Math.exp(-5*dt)
 }
 for(let s of shots){
 if(s.delay>0){
  s.delay-=dt
  if(s.i!==0){s.x=p.x;s.y=p.y}
  if(s.delay>0)continue
  if(s.i===6){s.x+=s.dir*60;s.lift=42}
  if(s.i===2){shake=10;s.x+=s.dir*68;s.lift=48}
 }
 if(frozen&&s.i===5)continue
 s.t-=dt
 if(s.i===5){
 s.x+=s.vx*dt;s.y+=s.vy*dt
 if(dist(p,s)<(p.shield>0?98:47)){hurt(9,2);s.t=0;burst(s.x,s.y-60,'#ffb541')}
 }else{
 if(s.i===6)s.x+=s.dir*950*dt
 if(s.i===2)s.x+=s.dir*1150*dt
 for(let e of enemies){
 let d=dist(s,e)||1
 if(s.i===6&&Math.abs(e.x-s.x)<85&&!s.seen.has(e)){
  s.seen.add(e);hit(e,100,'#ff9b24');burst(e.x,e.y-64,'#ff641c',38);shake=6
 }else if(s.i===0&&d<410&&!(duel&&(e.shield>0||e.veil>0))){
 let f=frozen?0:1-Math.exp(-4*dt)
 e.x+=(s.x-e.x)*f;e.y+=(s.y-e.y)*f;e.hp-=15*dt
 if(e.hp<=0)burst(e.x,e.y-60,colors[0],36)
 }else if(s.i===1&&d<(1-s.t/.48)*620&&!s.seen.has(e)){
 s.seen.add(e);hit(e,34,colors[1]);e.vx=Math.sign(e.x-s.x||1)*1240;e.vy=(e.y-s.y)*3
 }else if(s.i===2&&Math.abs(e.x-s.x)<125&&!s.seen.has(e)){
 s.seen.add(e);hit(e,155,colors[2])
 }
 }
 }
 }
 shots=shots.filter(s=>s.t>0);if(!duel)enemies=enemies.filter(e=>e.hp>0)
 if(p.bot)return
 for(let f of fx){f.x+=f.vx*dt;f.y+=f.vy*dt;f.t-=dt}
 fx=fx.filter(f=>f.t>0)
 if(!duel&&!enemies.length&&p.hp>0){
 if(wave===4)mode='won'
 else if(!wait){wait=1.7;message('Våg avklarad!   +20 liv')}
 else if((wait-=dt)<=0){wave++;spawn()}
 }
}
function box(x,y,w,h,fill,r=0,line){
 c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=fill;c.fill()
 if(line){c.lineWidth=1.5;c.strokeStyle=line;c.stroke()}
}
function txt(str,x,y,size=18,color='white',align='center',weight=700){
 c.font=weight+' '+size+'px Arial';c.fillStyle=color;c.textAlign=align;c.textBaseline='middle';c.fillText(str,x,y)
}
function circle(x,y,r,col,line=0){
 c.beginPath();c.arc(x,y,r,0,tau)
 if(line){c.lineWidth=line;c.strokeStyle=col;c.stroke()}else{c.fillStyle=col;c.fill()}
}
function orb(x,y,r,col,kind=1){
 c.save();c.translate(x,y);c.globalCompositeOperation='lighter'
 let g=c.createRadialGradient(0,0,0,0,0,r*1.9)
 g.addColorStop(0,'white');g.addColorStop(.34,col);g.addColorStop(.54,col+'66');g.addColorStop(1,col+'00')
 circle(0,0,r*1.9,g)
 if(kind===0){c.globalCompositeOperation='source-over';circle(0,0,r*.54,'#020516');c.globalCompositeOperation='lighter'}
 for(let j=0;j<5;j++){
 c.rotate(time*(kind===0?-1:1)*.84+1.25+j)
 c.beginPath();c.ellipse(0,0,r*(1+j*.08),r*.77,j,0,2.1)
 c.strokeStyle=j%2?col:'#ffffffaa';c.lineWidth=r*.045;c.stroke()
 }
 c.restore()
}
const moves=[
 [[.09,8],[.31,9],[.47,8]],
 [[.10,10],[.32,11],[.42,10]],
 [[.09,14],[.28,12],[.57,13],[.67,8]],
 [[.08,12],[.41,14],[.52,12]],
 [[.10,14],[.23,12],[.91,15]],
 [[.06,0],[.17,1],[.24,0]],
 [[.07,2],[.19,3],[.26,0]],
 [[.13,4],[.32,5],[.47,0]]
]
function animate(i,e){
 p.move=i;p.age=0;p.face=e?(e.x>=p.x?1:-1):p.dir
}
function drawGojo(bob){
 c.imageSmoothingQuality='high'
 let m=p.move,t=p.age
 let frame=m>=0?moves[m].find(([end])=>t<end)?.[1]:undefined
 if(frame===undefined){
  if(!p.running){
   c.drawImage(gojo,-176/3,-176+bob*.45,352/3,176-bob*.45)
   return
  }
  frame=Math.floor(p.step)%8
  c.scale(p.dir*p.runDir,1)
  c.translate(0,-6*Math.max(0,cos(p.step*PI/2)))
 }else c.scale(p.dir*p.face,1)
 if(m>=5){
  const row=frame>=3?1:0
  const bottom=row?1012:498,top=row?502:0
  c.drawImage(fists,(frame%3)*512,top,512,bottom-top,-91,(top-bottom)*.356,182.27,(bottom-top)*.356)
  if(frame%2){
   const f=(t-moves[m][0][0])/(moves[m][1][0]-moves[m][0][0])
   c.globalAlpha=1-f
   c.beginPath()
   if(frame===5){c.moveTo(-26,-55);c.quadraticCurveTo(87,-75,51,-167)}
   else {c.moveTo(-17,-104);c.quadraticCurveTo(30,-141,67,-130)}
   c.lineWidth=5;c.strokeStyle='#7dffff';c.stroke()
  }
  return
 }
 // Align each hand-drawn pose at the hips and the supporting foot.
 const hips=[152,150,149,152,151,150,149,151,139,132,147,137,156,129,154,158]
 const bottom=[298,307,305,307,617,619,619,619,934,934,934,934,1248,1244,1249,1254]
 let sx=[0,315,627,941][frame%4],sy=[0,309,624,938][frame>>2],h=bottom[frame]-sy
 c.drawImage(poses,sx,sy,311,h,-hips[frame]*.575,-h*.575,311*.575,h*.575)
 if(frame<8)return
 if(m===0)orb(frame===9?75:29,frame===9?-126:-85,12,colors[0],0)
 if(m===1)orb(frame===11?88:21,frame===11?-134:-141,14,colors[1])
 if(m===2&&t<.28){
  let d=39*(1-t/.28)
  orb(-d,-109,12,colors[0],0);orb(d,-109,12,colors[1])
  orb(0,-109,2+t*78,colors[2])
 }
 if(m===3)circle(0,-95,20+t*175,'#88ffffaa',2)
 if(m===4&&frame===15)orb(11,-146,8,colors[4])
}
const sizes=[176,135,125,216]
function actor(e){
 let k=e.k,w=sizes[k],bob=sin((k?spiritTime:time)*(k===2?5:3)+e.x*.01)*(k===2?10:3),lift=k===2?42:0
 c.save();c.translate(e.x,e.y)
 if(e.poison){
  box(-58,-209,116,24,'#290d37',9,'#db88ff')
  txt('Gift  '+((e.poison.ticks-1)*.5+e.poison.next).toFixed(1)+' s',0,-197,15,'#edb5ff')
  for(let n=0;n<10;n++)circle(55*sin(time*4+n*2),-((n*47+time*91)%156),4,'#d960ff')
 }
 c.save();c.scale(1,.17);circle(0,0,w*.45,'#040820ba');c.restore()
 if(!k&&p.shield>0&&choice===5){
  circle(0,-88,101,'#62edff24');circle(0,-88,101,'#95edff',2)
  for(let j=0;j<8;j++){const a=time*2+j*PI/4;crystal(101*sin(a),-88-101*cos(a),a,.62)}
 }else if(!k&&p.shield>0&&choice===4){circle(0,-86,107,"#ff24482d");circle(0,-86,107,"#ff6087",4)}else if(!k&&p.shield>0&&choice===3){
  circle(0,-87,113,'#ff751b33');circle(0,-87,113,'#ffae22',4)
  for(let j=0;j<12;j++)orb(112*cos(time*3+j*PI/6),-87+112*sin(time*3+j*PI/6),13,'#ff641c')
 }else if(!k&&p.shield>0){circle(0,-87,113,'#20faff33');circle(0,-87,113,colors[3],3);circle(0,-87,106,'#fff9',1)}
 c.save();c.scale(e.dir,1)
 if((k&&frozen)||e.chill>0)c.filter="grayscale(1) sepia(1) hue-rotate(155deg) saturate(3) brightness(1.45)"
 if(e.flash>0&&(k||Math.floor(e.flash*12)%2))c.filter='brightness(2.4)'
 if(!k){
  if(choice===7)drawTodo(bob);else if(choice===6)drawYuji(bob);else if(choice===5)drawUraume(bob);else if(choice===4)drawChoso(bob);else if(choice===3)drawJogo(bob);else if(choice===2)drawMegumi(bob);else if(choice===1)drawSukuna(bob);else drawGojo(bob)
 }else c.drawImage(sprites,k%2*627,Math.floor(k/2)*627,627,627,-w/2,-w+(k===1?17:0)+bob-lift,w,w)
 c.restore()
 if(e.chill>0){
  for(let n=-2;n<=2;n++)crystal(n*26,-30,n*.22,1.23)
  box(-69,-211,138,26,'#062455',9,'#94faff')
  txt('Fryst '+e.chill.toFixed(1)+' s',0,-198,16,'#cfffff')
 }
 if(e.shattered>0)txt('ISKROSS ×2',0,-190,21,'#cfffff')
 if(k){
 let y=-w-lift-7
 box(-34,y,68,6,'#0b0921',3);box(-33,y+1,66*e.hp/e.max,4,'#ff5773',2)
 }else{
 for(let i=0;i<2;i++)if(charge[i])orb((i?1:-1)*49,-148+7*sin(time*4+i*3),10,colors[i],i)
 }
 c.restore()
}
function effect(s){
 if(s.delay>0)return
 let x=s.x,y=s.y-64-(s.lift||0),i=s.i
 if(i===6){
  c.save();c.translate(x,y);c.scale(s.dir,1)
  for(let j=7;j>=0;j--)orb(-j*18,0,29-j*3,'#ff5814')
  box(-104,-2,137,4,'#ffffaa');c.restore();return
 }
 if(i===1){
 c.save();c.globalAlpha=Math.max(0,s.t/.48);circle(x,y,620*(1-s.t/.48),'#ff26453a');circle(x,y,620*(1-s.t/.48),colors[1],15);c.restore()
 }else if(i===2){
 for(let j=6;j>=0;j--){c.globalAlpha=j?.24:1;orb(x-j*s.dir*27,y,85-j*10,colors[2])}
 }else orb(x,y,i===0?54:12,i===5?'#ff7b12':colors[i],i)
}
function domain(){
 c.save()
 c.globalAlpha=Math.min(1,(duration-frozen)*5,frozen*4)
 c.translate(640,241)
 let sky=c.createRadialGradient(0,0,94,0,0,620)
 sky.addColorStop(0,'#ddffff');sky.addColorStop(.03,'#638fff')
 sky.addColorStop(.14,'#291777ee');sky.addColorStop(.52,'#080829e8');sky.addColorStop(1,'#010117ed')
 box(-640,-241,1280,961,sky)
 for(let i=0;i<640;i++){
 let a=i*2.4,r=100+((i*137.53+time*68)%630)
 c.beginPath();c.moveTo(cos(a)*r,sin(a)*r)
 let end=r+2+(i%11===0?36:0)
 c.lineTo(cos(a)*end,sin(a)*end);c.strokeStyle=i%3?'#8ebcff88':'#ffffffcc';c.lineWidth=i%4*.6;c.stroke()
 }
 c.rotate(-.16)
 c.shadowColor='#88caff';c.shadowBlur=15
 for(let j=0;j<12;j++){
 c.beginPath();c.ellipse(0,0,260+j*17,13+j*3,0,0,tau)
 c.strokeStyle=j%3?'#91baff88':'#fcffff';c.lineWidth=2;c.stroke()
 }
 circle(0,0,96,'#000014');circle(0,0,96,'#ffffff',4)
 c.rotate(.16);txt('無',0,0,74,'#e1faff')
 c.restore()
 box(414,83,452,42,'#08092bea',21,'#adceff')
 txt('Domain Expansion  •  Unlimited Void   '+frozen.toFixed(1)+' s',640,105,19)
}
function strikeTitle({x,y,damage,age:t,dir},blade,blood=false,ice=false){
 c.save()
 const ink=blade?'#120934':'#280811',accent=blood?'#ff164f':blade?'#a699ff':'#ff6119'
 c.translate(clamp(x+dir*45,215,1065),y-136-t*48)
 c.rotate(-.085);c.transform(1,0,-.17,1,0,0)
 const pop=1+.09*Math.exp(-t*14)
 c.scale(pop,pop);c.globalAlpha=clamp((.8-t)*5,0,1)
 c.fillStyle=accent
 c.fill(new Path2D('M-211 -19 L-86 -32 L207 -29 L162 5 L194 24 L-217 33 L-158 12 Z'))
 c.fillStyle=ink
 c.fill(new Path2D('M-211 -24 L182 -26 L164 -10 L210 -7 L159 10 L186 24 L-198 26 L-169 8 L-218 3 L-158 -6 Z'))
 c.fillStyle=blood?'#ff93b9':blade?'#71faff':'#ffe55c'
 c.fill(new Path2D('M-224 29 L-20 21 L-110 30 Z M104 -25 L213 -33 L176 -24 Z'))
 txt(ice?'ISSLAG':blood?'BLODSLAG':blade?'SVÄRDSHUGG':'LAVASLAG',-74,0,blade?24:29,'white','center',900)
 txt('×2',45,0,29,blood?'#ff527e':blade?'#82faff':'#ffad38','center',900)
 txt('−'+damage,119,0,31,'white','center',900)
 c.restore()
}
function glint(x,y,r,col){
 c.save();c.translate(x,y);c.scale(r,r)
 c.fillStyle=col
 c.fill(new Path2D('M-1 0 L-.1 -.08 L0 -.66 L.1 -.08 L1 0 L.1 .08 L0 .66 L-.1 .08 Z'))
 c.restore()
}
function drawSlash(s){
 const {x,y,age:t,dir}=s
 if(t<.48){
  const u=t/.48,fade=1-u*u
  c.save();c.translate(x,y);c.scale(dir,s.heavy?-1:1)
  c.globalAlpha=fade
  c.translate(9,0);c.rotate(-.38+.96*(1-Math.exp(-t*7)))
  const scale=.8+.42*(1-Math.exp(-t*12))
  c.scale(scale,scale)
  const blade=new Path2D('M-69 -122 C102 -89 101 73 -48 127 C65 57 70 -66 -69 -122Z')
  c.shadowBlur=19;c.shadowColor='#783dff'
  for(let j=2;j>=0;j--){
   c.save();c.rotate(-j*.19);c.translate(-j*7,0)
   c.globalAlpha=fade*(1-j*.32)
   c.fillStyle=['#eaffff','#43ddff','#7938ff'][j];c.fill(blade);c.restore()
  }
  c.shadowBlur=0
  c.fillStyle='#ccffff'
  c.fill(new Path2D('M-52 -126 Q166 -28 5 107 Q159 -29 -52 -126'))
  c.rotate(.7)
  const extent=159+u*90
  c.beginPath();c.moveTo(-extent*.26,0);c.lineTo(17,-4);c.lineTo(extent,0);c.lineTo(17,4);c.closePath()
  c.shadowColor='#77ddff';c.shadowBlur=16;c.fillStyle='#fff';c.fill()
  c.shadowBlur=0
  for(let i=0;i<34;i++){
   const a=i*2.4,r=(.35+.65*Math.abs(sin(i*12)))*(40+u*190)
   const dx=r*cos(a),dy=r*sin(a)*.67
   if(i%6===0)glint(dx,dy,13*(1-u),'white')
   else{
    c.save();c.translate(dx,dy);c.rotate(a)
    c.fillStyle=i%2?'#99ffff':'#bd91ff'
    c.fill(new Path2D('M-8 -3 L14 0 L-5 3Z'));c.restore()
   }
  }
  glint(15,0,63*(1-u),'white')
  c.restore()
 }
 strikeTitle(s,true)
}
function drawBloodStrike(s){
 const u=s.age/.48
 if(u<1){
  c.save();c.translate(s.x,s.y);c.scale(s.dir,1)
  c.rotate(s.heavy?-1.12:-.18)
  c.globalAlpha=1-u*u
  c.shadowBlur=12;c.shadowColor='#ff0048'
  c.save();c.scale(.48,1)
  circle(0,0,35+96*u,'#ff1550',5)
  circle(0,0,30+96*u,'#ffb1d1',2)
  c.restore()
  const spike=new Path2D('M0 0 Q38 -17 100 0 Q46 -5 0 7Z')
  for(let j=0;j<15;j++){
   c.save();c.rotate(j*2.4+u*.36)
   const r=(.69+.38*sin(17*j))*(.86+1.1*u)
   c.scale(r,1-u)
   c.fillStyle=j%3?'#ed0641':'#9c002f';c.fill(spike)
   circle(112,0,5,'#ff1749');circle(111,-1,2,'#ffbed4')
   c.restore()
  }
  orb(0,0,35*(1-u),'#ec003f');glint(0,0,68*(1-u),'#fff')
  c.restore()
 }
 strikeTitle(s,false,true)
}
function drawLavaStrike(s){
 const {x,y,age:t,dir}=s
 if(t<.6){
  const u=t/.6
  c.save();c.translate(x,y);c.scale(dir,1)
  c.globalAlpha=1-u*u
  c.rotate(s.heavy?-.83:-.19)
  c.save();c.scale(.54,1)
  circle(0,0,38+u*139,'#ff7628',4);circle(0,0,31+u*139,'#ffee83',1)
  c.restore()
  const flame=new Path2D('M-18 0 Q23 -44 68 -19 L53 -32 Q82 -22 102 -4 L91 -16 Q124 1 152 -7 Q129 12 77 9 L94 18 Q59 14 42 21 Q15 28 -18 0')
  c.shadowColor='#ff3200';c.shadowBlur=12
  for(let j=0;j<7;j++){
   c.save();c.rotate((j-3)*.4+.12*sin(j*6+t*13))
   const r=(.57+.56*Math.abs(cos(j*2)))*(.6+u*1.9)
   c.scale(r,(1-u)*.74)
   for(const color of ['#e22b07','#ff9100','#ffed66']){
    c.fillStyle=color;c.fill(flame);c.scale(.81,.59)
   }
   c.restore()
  }
  c.shadowBlur=0
  for(let i=0;i<40;i++){
   const a=i*2.4,r=(50+u*233)*(.43+.57*Math.abs(sin(i*23)))
   const dx=r*cos(a)+u*72,dy=r*sin(a)*.84-90*u+152*u*u
   c.save();c.translate(dx,dy);c.rotate(a+t*7)
   if(i%3===0){
    const size=.6+.66*Math.abs(cos(i))
    c.scale(size,size)
    const rock=new Path2D('M-10 -4 L-3 -10 L7 -6 L11 4 L-4 8Z')
    c.fillStyle='#340e17';c.fill(rock)
    c.strokeStyle='#ff791e';c.lineWidth=2;c.stroke(rock)
    c.strokeStyle='#ffdc50';c.stroke(new Path2D('M-7 -7 L0 0 L4 -3 L9 1'))
   }else box(-8,-1.5,17,3,i%2?'#fff39c':'#ff8022',1)
   c.restore()
  }
  orb(0,0,42*(1-u),'#ff5507')
  glint(0,0,48*(1-u),'#fff9c2')
  c.restore()
 }
 strikeTitle(s,false)
}
function makeFlash(x,y,damage,dir){
 // Build the forked lightning once so the branches stay in place as they grow.
 const bolts=new Path2D(),rays=new Path2D(),sparks=[]
 function fork(x,y,a,len,w,split){
  const pts=[[x,y,w]]
  for(let j=1;j<=7;j++){
   const b=a+(random()-.5)*1.9
   x+=cos(b)*len/6;y+=sin(b)*len/6
   pts.push([x,y,w*(1-j/7)*(.6+random()*.7)])
   if(split&&(j===2||j===4))fork(x,y,b+(j===2?1:-1)*.84,len*.46,w*.35,false)
  }
  bolts.moveTo(...pts[0].slice(0,2))
  for(const sign of [1,-1]){
   for(const [u,v,s] of pts)bolts.lineTo(u+sin(a)*s*sign,v-cos(a)*s*sign)
   pts.reverse()
  }
  bolts.closePath()
 }
 for(let j=0;j<9;j++){
  const a=j*tau/9+random()*.32
  fork(0,0,a,cos(a)>0?155+random()*84:89+random()*62,7+random()*7,true)
 }
 for(let j=0;j<95;j++){
  const a=random()*tau,r=185+random()*490,w=random()*.014
  rays.moveTo(r*cos(a),r*sin(a));rays.lineTo(1400*cos(a+w),1400*sin(a+w))
  rays.lineTo(1400*cos(a-w),1400*sin(a-w));rays.closePath()
  sparks.push([a,80+random()*220,1+random()*3])
 }
 return {x,y,damage,dir,age:0,bolts,rays,sparks}
}
function drawBlackFlash({x,y,damage,dir,age:t,bolts,rays,sparks}){
 const fade=clamp(1-t/.48,0,1)
 if(fade>0){
  c.save();c.translate(x,y);c.scale(dir,1)
  c.globalAlpha=fade*.65
  c.fillStyle='#10000f';c.fill(rays)
  const glow=c.createRadialGradient(0,0,6,0,0,154)
  glow.addColorStop(0,'#ffecdb');glow.addColorStop(.24,'#ff0737');glow.addColorStop(1,'#ff002000')
  circle(0,0,154,glow)
  c.globalAlpha=fade
  c.save()
  const grow=.65+.5*(1-Math.exp(-t*14))
  c.scale(grow,grow)
  c.lineJoin='round';c.shadowColor='#ff002a';c.shadowBlur=14
  c.strokeStyle='#ff062b';c.lineWidth=7;c.stroke(bolts)
  c.shadowBlur=0;c.strokeStyle='#ff8994';c.lineWidth=2;c.stroke(bolts)
  c.fillStyle='#070311';c.fill(bolts)
  c.restore()
  c.save();c.rotate(-.43);c.scale(.49,1)
  circle(0,0,53+255*t,'#ff4267',4)
  circle(0,0,59+255*t,'#ffd3d6',1.5)
  c.restore()
  for(const [a,s,w] of sparks){
   let r=s*(.12+t*1.9)
   c.strokeStyle=w>2.8?'#ff1940':'#fff1d7';c.lineWidth=w
   c.beginPath();c.moveTo(r*cos(a),r*sin(a));c.lineTo((r+6*w)*cos(a),(r+6*w)*sin(a));c.stroke()
  }
  c.rotate(-.12);c.shadowBlur=18;c.shadowColor='#ff002b'
  circle(0,0,23*fade,'#05000a');circle(0,0,22*fade,'#ff2045',3)
  c.fillStyle='#fffbec'
  for(let j=0;j<4;j++){
   c.rotate(PI/2);c.beginPath();c.moveTo(-6,0);c.lineTo(0,(j%2?70:42)*fade);c.lineTo(6,0);c.fill()
  }
  c.restore()
 }
 c.save()
 c.translate(clamp(x+dir*56,205,1075),y-136-t*48)
 c.rotate(-.095);c.transform(1,0,-.17,1,0,0)
 const pop=1+.1*Math.exp(-t*12)
 c.scale(pop,pop);c.globalAlpha=clamp((.8-t)*5,0,1)
 c.fillStyle='#060310'
 c.fill(new Path2D('M-196 -20 L-110 -28 L-119 -34 L179 -26 L153 -13 L197 -8 L157 6 L178 24 L46 24 L58 30 L-171 25 L-150 13 L-201 10 L-156 -5 Z'))
 c.fillStyle='#ff1544'
 c.fill(new Path2D('M-216 29 L75 21 L-15 30 Z M-151 -30 L209 -34 L120 -26 Z'))
 txt('BLACK',-106,0,31,'white','center',900)
 txt('FLASH',6,0,31,'#ff3455','center',900)
 txt('−'+damage,119,0,32,'#fff','center',900)
 c.restore()
}
const roster=['Satoru Gojo','Ryomen Sukuna','Megumi Fushiguro','Jogo','Choso','Uraume','Yuji Itadori','Aoi Todo']
const accents=['#73fcff','#ff587e','#9e95ff','#ffae52','#ff719c','#a0ecff','#ff9487','#ffe085']
let choice=0,slide=0,slideStart=0,gesture=null
const wrap=i=>(i+roster.length)%roster.length
function browse(step){
 choice=wrap(choice+step)
 slide=matchMedia('(prefers-reduced-motion: reduce)').matches?0:Math.sign(step)
 slideStart=performance.now()
}
function cardLayout(slot){
 const offset=slot+slide*Math.pow(Math.max(0,1-(performance.now()-slideStart)/220),3)
 const focus=Math.max(0,1-Math.abs(offset))
 const scale=.91+.16*focus
 return {x:640+offset*327-135*scale,y:324-168*scale,scale,opacity:clamp(2-Math.abs(offset),0,1)}
}
function drawArrows(){
 for(const side of [-1,1]){
  const cx=640+side*548
  circle(cx,324,37,'#050d23eb')
  circle(cx,324,37,accents[choice],2)
  c.save();c.translate(cx,324);c.scale(side,1)
  c.strokeStyle='white';c.lineWidth=4;c.lineCap='round';c.lineJoin='round'
  c.beginPath();c.moveTo(-6,-13);c.lineTo(7,0);c.lineTo(-6,13);c.stroke()
  c.restore()
 }
 for(let i=0;i<roster.length;i++){
  const cx=640+(i-(roster.length-1)/2)*28
  if(i===choice)box(cx-10,516,20,8,accents[i],4)
  else circle(cx,520,4,'#adb8d8')
 }
}
function menu(){
 mode='intro';held={};gesture=null;slide=0;duel=picking=false;cpu=null;choice=0;reset()
}
function drawMenu(){
 c.drawImage(bg,0,0,1280,720)
 box(0,0,1280,720,'#020720b8')
 txt('A N D E J A K T E N    ◆    M Å N P O R T E N',640,33,16,'#a2edff')
 txt(picking?'Välj datorns karaktär':'Välj din karaktär',640,88,49,'white','center',900)
 for(let slot=-2;slot<=2;slot++){
  const {x,y,scale,opacity}=cardLayout(slot)
  if(!opacity)continue
  const i=wrap(choice+slot),name=roster[i],col=accents[i]
  c.save();c.globalAlpha=opacity;c.translate(x,y);c.scale(scale,scale)
  c.save()
  let fill=c.createLinearGradient(0,0,0,338)
  fill.addColorStop(0,'#090e25');fill.addColorStop(.63,col+(i===choice?'ac':'63'));fill.addColorStop(1,'#060a1b')
  box(0,0,270,336,'#080b1dee',16)
  box(0,0,270,336,fill,16)
  c.clip()
  c.save();c.translate(135,134)
  c.rotate(time*.12)
  for(let j=0;j<24;j++){
   c.rotate(PI/12)
   box(-1,91,2,j%3?7:22,col+'99')
  }
  circle(0,0,87,col+'77',1);circle(0,0,104,col+'44',1)
  c.restore()
  {
   c.shadowColor=col;c.shadowBlur=18
   if(i===7)c.drawImage(todo,0,0,310,315,-108,4,520,528)
   else if(i===6)c.drawImage(yuji,0,0,308,316,-152,-4,492,505)
   else if(i===5)c.drawImage(uraume,0,0,310,315,-151,2,530,532)
   else if(i===4)c.drawImage(choso,0,0,312,317,-145,8,540,549)
   else if(i===3)c.drawImage(jogo,0,0,312,311,-97,-3,434,433)
   else if(i===2)c.drawImage(megumi,0,0,312,314,-130,1,508,511)
   else if(i===1)c.drawImage(sukuna,0,0,310,312,-122,4,510,514)
   else c.drawImage(gojo,-6,9,338,507)
   c.shadowBlur=0
  }
  let fade=c.createLinearGradient(0,200,0,270)
  fade.addColorStop(0,'#080d2000');fade.addColorStop(1,'#080d20')
  box(0,200,270,136,fade)
  box(15,15,32,32,'#080e23df',7,col+'88');txt(i+1,31,32,17,col)
  if(i===5)txt("FROZEN STAR",135,239,16,col)
  txt(name,135,270,25,'white')
  txt(picking?(i===hero?(i===choice?'Du och datorn':'Din karaktär'):i===choice?'Dator':'Välj'):(i===choice?'Du':'Spelbar'),135,307,17,col)
  c.restore()
  box(0,0,270,336,'transparent',16,i===choice?col:'#ffffff65')
  if(i===choice)box(55,-2,160,4,col,2)
  c.restore()
 }
 drawArrows()
 const y=picking?607:555
 if(picking){
  txt('Svårighetsgrad   ↑ ↓',356,563,18,'#d7e3ff')
  levels.forEach((v,i)=>{
   const active=difficulty===i,x=478+188*i
   box(x,540,174,46,active?'#97fff1':'#070d24ee',11,active?'#97fff1':'#7483a9')
   txt(v.name,x+87,564,20,active?'#05152b':'#e5eaff')
  })
 }
 box(290,y,330,58,'#070d24ee',12,'#91b7ee')
 txt(picking?'←  Tillbaka   Esc':'Mot andar   ↵',455,y+29,22)
 box(640,y,350,58,accents[choice],12)
 txt(picking?'Starta duell   ↵':'Mot datorn   D',815,y+29,23,'#041127')
 txt(picking?roster[hero]+'   mot   '+roster[choice]:'← →   Välj karaktär      •      WASD   Flytta      •      Mellanslag   Slå      •      Esc   Paus',640,picking?692:665,18,'#d7e3ff')
}
function drawPowers(){
 if(p.team)drawTeam()
 if(p.echo)drawEcho()
 if(p.blizzard)drawBlizzard()
 if(p.moon)drawMoon()
 if(p.volcano)drawVolcano()
 if(frozen)domain()
 if(p.shrine>0)drawShrine()
 if(p.garden){
  box(0,0,1280,720,'#19044296')
  for(let j=0;j<20;j++){
   c.save();c.translate((j*373)%1280,434+(j*57)%174);c.scale(1,.17)
   circle(0,0,100+18*sin(time*4+j),'#08021fcc');c.restore()
  }
  txt('Chimera Shadow Garden   '+p.garden.toFixed(1)+' s',640,106,23)
 }
 }
function drawAllies(){
 p.pets.forEach(drawPet)
 if(p.guard)drawGuard(p.guard)
}
function drawAttacks(){
 if(choice===7)drawTodoFx()
 if(choice===6)drawYujiFx()
 if(choice===5)drawIce()
 if(p.iceStrike){
  const s=p.iceStrike
  c.save();c.translate(s.x,s.y);c.globalAlpha=clamp(1-s.age*2,0,1)
  for(let j=0;j<12;j++){c.rotate(PI/6);crystal(0,-29-s.age*213,0,j%2?.52:1)}
  c.restore();strikeTitle(s,true,false,true)
 }
 if(choice===4)drawBlood()
 shots.forEach(effect)
 if(choice===3)drawFire()
 if(p.swordStrike)drawSlash(p.swordStrike)
 if(p.bloodStrike)drawBloodStrike(p.bloodStrike)
 if(p.lavaStrike)drawLavaStrike(p.lavaStrike)
 if(p.blackFlash)drawBlackFlash(p.blackFlash)
}
function draw(){
 c.setTransform(1.5,0,0,1.5,0,0)
 if(mode==="intro")return drawMenu()
 c.save();c.translate((random()-.5)*shake,(random()-.5)*shake)
 c.drawImage(bg,-6,-5,1292,730)
 for(let j=0;j<43;j++){
 c.save();c.translate((j*379+time*38)%1290,(j*137+time*(20+j%7))%640);c.rotate(j+time*2)
 box(-4,0,9,3,j%2?'#ff4147be':'#ffaf7577',2);c.restore()
 }
 if(!clash){if(duel)asComputer(drawPowers);drawPowers()}
 if(duel)asComputer(drawAllies)
 drawAllies()
 if(duel){
  if(cpu.p.y<=p.y)asComputer(()=>actor(p))
  actor(p)
  if(cpu.p.y>p.y)asComputer(()=>actor(p))
  asComputer(drawAttacks)
 }else [p,...enemies].sort((a,b)=>a.y-b.y).forEach(actor)
 drawAttacks()
 for(let f of fx){
  if(f.angle===undefined){box(f.x,f.y,5,4,f.col,2);continue}
  c.save();c.translate(f.x,f.y);c.rotate(f.angle);c.globalAlpha=f.t/.29
  c.shadowColor='#ff1433';c.shadowBlur=14
  box(-115,-4,230,8,'#ff1445');box(-113,-1,226,2,'white');c.restore()
 }
 c.restore()
 let g=c.createLinearGradient(0,0,0,720)
 g.addColorStop(0,'#020518df');g.addColorStop(.2,'#03071b00');g.addColorStop(.74,'#03071b00');g.addColorStop(1,'#03071b')
 box(0,0,1280,720,g)
 if(duel)duelHud();else{
 txt(roster[choice].toUpperCase(),38,39,choice===2?18:choice?21:24,'white','left',900)
 txt(p.hp+' / 100',333,40,17,'#cefff8','right')
 box(38,60,296,13,'#152438',6,'#ffffff55');box(40,62,p.hp*2.92,9,'#52f0cc',5)
 box(552,20,176,46,'#060c23de',22,'#b4d7ff70');txt('VÅG   '+(wave+1)+'  /  5',640,44,19)
 txt('Andar kvar   '+enemies.length,1160,46,19,'white','right')
 }
 box(1184,20,60,50,'#060c23dd',12,'#b4d7ff70');txt(mode==='play'?'Ⅱ':'▶',1214,46,21)
 if(choice===2)guardPanel()
 const clap=choice===7,brawler=choice===6,ice=choice===5,blood=choice===4,fire=choice===3,shadow=choice===2,demon=choice===1,ready=!choice&&charge.every(Boolean)
 for(let i=0;i<skills.length;i++){
 let x=14+i*252,col=(clap?todoColors:brawler?yujiColors:ice?iceColors:blood?bloodColors:fire?fireColors:shadow?shadowColors:demon?demonColors:colors)[i],locked=!choice&&i===2&&!ready
 box(x,616,244,80,'#080e23ec',12,locked?'#8f88b5':col)
 c.save();if(cd[i]||locked)c.globalAlpha=.48
 if(clap){circle(x+40,656,23,col+"25");circle(x+40,656,23,col,2);txt(["⇄","➤","↻","◇","★"][i],x+40,656,23,col)}
 else if(brawler){circle(x+40,656,23,col+"25");circle(x+40,656,23,col,2);txt(["×2","➤","↻","◇","◎"][i],x+40,656,23,col)}
 else if(ice){circle(x+40,656,23,col+"25");circle(x+40,656,23,col,2);crystal(x+40,661,.35,.68)}
 else if(blood){orb(x+40,656,19,col);circle(x+40,656,24,col,2)}
 else if(fire){
  orb(x+40,656,18,col)
  if(i===3)circle(x+40,656,24,col,2)
  if(i===2)circle(x+40,656,13,'#520f15')
  if(i===1||i===4)txt(i===1?'↑':'▲',x+40,656,22,'#772011')
 }
 else if(shadow){
  if(i<3)c.drawImage(megumi,[0,628,942][i],944,312,309,x+10,624,62,62)
  else {circle(x+40,656,23,col,2);txt(i===3?'»':'◆',x+40,656,28,col)}
 }
 else if(demon){circle(x+40,656,23,col+'33');circle(x+40,656,23,col,2);txt(['╱','✕','➤','+','◆'][i],x+40,656,26,col)}
 else if(i===3){circle(x+40,656,23,'#0f3649');circle(x+40,656,23,col,2);txt('∞',x+40,655,35,col)}
 else if(i===4){orb(x+40,656,21,col);circle(x+40,656,16,"#02031b");circle(x+40,656,17,"white",1.5)}
 else orb(x+40,656,20,col,i)
 c.restore()
 box(x+206,629,29,28,'#ffffff16',6,'#ffffff66');txt(keys[i].toUpperCase(),x+220,644,16)
 txt(clap?todoNames[i]:brawler?yujiNames[i]:ice?iceNames[i]:blood?bloodNames[i]:fire?fireNames[i]:shadow?shadowNames[i]:demon?demonSkills[i]:skills[i],x+72,643,clap?16:blood?16:choice&&i===4?14:18,locked?'#ccc5df':'white','left')
 let label=['Drar ihop andar','Knuffar bort','Redo!','Skyddar dig','Fryser alla i 4 s'][i]
 if(shadow){
  label=['Två jakthundar','Blixtattack','Håller fast','Undvik skada','Alla • +50 %'][i]
  const life=i===4?p.garden:i===3?p.veil:p.pets.find(a=>a.k===[0,2,3][i])?.life
  if(life>0)label='Aktiv '+life.toFixed(1)+' s'
  else if(cd[i])label=cd[i].toFixed(1)+' s'
 }
 if(clap)label=['Byt plats','Rusa fram','Slår bort','Blockera','Yuji hjälper'][i]
 if(brawler)label=['Två träffar','Rusa fram','Slår bort','Blockera','Fem pulser'][i]
 if(ice)label=['Träffar ett mål','Fryser i 2 s','×2 mot frysta','Skydd i 3 s','Isstorm i 5 s'][i]
 if(blood)label=['Genomborrar','Gift i 4 s','Hugg runt dig','Skydd i 3 s','Stjäl liv'][i]
 if(fire)label=['Söker upp mål','Stoppar andar','Stort nedslag','Bränner nära','Skadar alla'][i]
 if(demon)label=['Skär på avstånd','Skär alla nära','Eldpil','+35 liv','Skadar alla'][i]
 if(i===4&&p.team>0)label="Aktiv "+p.team.toFixed(1)+" s"
 else if(i===4&&p.echo>0)label="Aktiv "+p.echo.toFixed(1)+" s"
 else if(i===4&&p.blizzard>0)label="Aktiv "+p.blizzard.toFixed(1)+" s"
 else if(i===4&&p.moon>0)label="Aktiv "+p.moon.toFixed(1)+" s"
 else if(i===4&&p.volcano>0)label='Aktiv '+p.volcano.toFixed(1)+' s'
 else if(i===4&&p.shrine>0)label='Aktiv '+p.shrine.toFixed(1)+' s'
 else if(i===4&&frozen)label="Aktiv "+frozen.toFixed(1)+" s"
 else if(i===3&&p.shield>0)label='Aktiv '+p.shield.toFixed(1)+' s'
 else if(!shadow&&cd[i])label=cd[i].toFixed(1)+' s'
 if(locked){
 for(let j=0;j<2;j++)circle(x+83+j*19,674,6,colors[j],charge[j]?0:2)
 label='Kräver Q + E'
 }
 txt(label,x+(locked?118:76),674,15,'#c7d7ef','left',500)
 if(cd[i])box(x+9,690,226*(1-cd[i]/(clap?todoDelays:brawler?yujiDelays:ice?iceDelays:blood?bloodDelays:fire?fireDelays:shadow?shadowDelays:demon?demonDelays:delays)[i]),3,col,2)
 }
 if(mode==='play'){
 if(notice.t>0&&!(duel&&(cpu.frozen||cpu.p.garden||cpu.p.shrine||cpu.p.volcano||cpu.p.moon||cpu.p.blizzard||cpu.p.echo||cpu.p.team))&&!p.team&&!p.echo&&!p.blizzard&&!p.moon&&!frozen&&!p.shrine&&!p.garden&&!p.volcano){box(390,104,500,42,'#040923df',20);txt(notice.s,640,125,18)}
 if(ready)txt('HOLLOW PURPLE  •  R',640,599,16,'#f3d9ff')
 if(clash)drawClash()
 else if(canCounter()||result){
  box(380,193,520,49,'#07091ff5',12,'#a6faff')
  txt(result?(result.win?'Du vann Domain Clash!':'Datorn vann Domain Clash!'):'Tryck G för Domain Clash!',640,218,23)
 }
 }else{
 box(0,0,1280,602,'#03061b24')
 box(345,124,590,274,'#05091deb',18,'#8bd7ff99')
 txt(duel?(mode==='won'?'Du vann!':mode==='lost'?'Datorn vann':'Paus'):{intro:'Månporten',pause:'Paus',lost:'Du föll i strid',won:'Porten är räddad!'}[mode],640,169,42,'white')
 txt(duel?roster[choice]+'   mot   '+roster[rival]:mode==='lost'?'Du nådde våg '+(wave+1)+' av 5':mode==='won'?'Du besegrade alla fem vågor!':'Besegra fem vågor av förbannade andar.',640,210,19,'#d7e7ff','center',500)
 txt('WASD / pilar   Flytta      •      Håll mellanslag   Slå      •      Esc   Paus',640,247,16,'#bcd1f6')
 box(510,273,260,50,'#8dfff0',10)
 box(510,334,260,45,'#141c37',10,'#b4d7ff70')
 txt('Huvudmeny   M',640,357,18)
 txt((mode==='intro'?'Starta striden':mode==='pause'?'Fortsätt':'Spela igen')+'   ↵',640,299,21,'#05132b')
 }
}
onkeydown=e=>{
 let k=e.key.toLowerCase()
 if(e.metaKey||e.ctrlKey||e.altKey)return
 if(k===' '||k.startsWith('arrow'))e.preventDefault()
 if(e.repeat)return
 if(mode==='intro'){
  if(picking&&k==='arrowdown')difficulty=Math.min(2,difficulty+1)
  if(picking&&k==='arrowup')difficulty=Math.max(0,difficulty-1)
  if(k==='arrowleft')browse(-1)
  if(k==='arrowright')browse(1)
  if(/^[1-8]$/.test(k)){slide=0;choice=Number(k)-1}
  if(k==='escape'){choice=picking?hero:0;picking=false}
  if(k==='d'&&!picking)pickOpponent()
  if(k==='enter')startMatch()
  return
 }
 if(mode!=='play'&&k==='m'){menu();return}
 if(k==='escape'&&(mode==='play'||mode==='pause')||k==='enter'&&mode!=='play'){toggle();return}
 if(clash){if(k===' ')tapClash();return}
 if(k===' '&&mode==='play')p.buffer=.16
 if(k==='t')callMahoraga()
 held[k]=true
 if(keys.includes(k)&&k.length===1)cast(keys.indexOf(k))
}
onkeyup=e=>held[e.key.toLowerCase()]=false
onblur=()=>{held={};if(mode==='play')mode='pause'}
cv.onpointerdown=e=>{
 let b=cv.getBoundingClientRect(),x=(e.clientX-b.left)*1280/b.width,y=(e.clientY-b.top)*720/b.height
 if(mode==='intro'){
  if(y>=505&&y<537&&Math.abs(x-640)<14*roster.length){
   choice=Math.round((x-640)/28+(roster.length-1)/2);slide=0;return
  }
  if(y>=137&&y<=505){
   if(hypot(x-92,y-324)<49){browse(-1);return}
   if(hypot(x-1188,y-324)<49){browse(1);return}
   let step=0
   for(const slot of [-1,1]){
    const card=cardLayout(slot)
    if(x>=card.x&&x<=card.x+270*card.scale&&y>=card.y&&y<=card.y+336*card.scale)step=slot
   }
   gesture={x,y,step,id:e.pointerId}
   cv.setPointerCapture(e.pointerId)
   return
  }
  if(picking&&y>=540&&y<=586){
   for(let i=0;i<3;i++)if(x>=478+i*188&&x<=652+i*188)difficulty=i
   return
  }
  const startY=picking?607:555
  if(y>=startY&&y<=startY+58){
   if(x>=290&&x<=620){if(picking){choice=hero;picking=false}else startMatch()}
   if(x>=640&&x<=990){if(picking)startMatch();else pickOpponent()}
  }
  return
 }
 if(mode!=='play'&&x>=510&&x<=770&&y>=334&&y<=379){menu();return}
 if(x>1180&&y<80||mode!=='play'&&x>=510&&x<=770&&y>=273&&y<=323){toggle();return}
 if(mode!=='play')return
 if(clash){tapClash();return}
 if(canCounter()&&x>=380&&x<=900&&y>=193&&y<=242){cast(4);return}
 if(choice===2&&x>=38&&x<=334&&y>=88&&y<=156){callMahoraga();return}
 if(y>=616&&x>=14&&x<1274)cast(Math.floor((x-14)/252))
 else {held[' ']=true;p.buffer=.16}
}
onpointercancel=()=>{gesture=null;held[' ']=false}
onpointerup=e=>{
 held[' ']=false
 if(!gesture||gesture.id!==e.pointerId)return
 const {x,y,step}=gesture;gesture=null
 if(mode!=='intro')return
 const b=cv.getBoundingClientRect()
 const dx=(e.clientX-b.left)*1280/b.width-x,dy=(e.clientY-b.top)*720/b.height-y
 if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy))browse(-Math.sign(dx))
 else if(step&&hypot(dx,dy)<20)browse(step)
}
function frame(t){
 let dt=Math.min(.04,(t-last)/1000);last=t
 if(mode==='play'&&hitStop>0){hitStop-=dt}
 else if(mode==='play'){time+=dt;update(dt)}else if(mode==='intro')time+=dt
 draw();requestAnimationFrame(frame)
}
Promise.all([bg.decode(),sprites.decode(),gojo.decode(),poses.decode(),fists.decode(),sukuna.decode(),megumi.decode(),jogo.decode(),mahoraga.decode(),choso.decode(),uraume.decode(),yuji.decode(),todo.decode()]).then(()=>{document.getElementById("loading").remove();requestAnimationFrame(frame)}).catch(()=>document.getElementById("loading").textContent="Spelet kunde inte laddas. Stäng och försök igen.")
