'use strict';
// Q3 – een lokaal arcade-doolhof. Zuurstof, tijden en snelheid zijn spelwaarden.
const DIVE_SIZE = DIVE_MAZE.grid.length;
const DIVE_TILE = 20;
const DIVE_BOARD = 15 * DIVE_TILE; // camera volgt de duiker
const DIVE_GEAR = [
 ['duinen','Extra zuurstoffles','◉','+40 s zuurstof'],
 ['vondelpark','Flippers','»','Sneller zwemmen'],
 ['rijbewijs','Kompas','✥','Windrichtingen zichtbaar'],
 ['madnes','Duiklamp','✦','Groter zichtbereik'],
 ['duik','Duikkaart','▤','Routebeschrijving'],
 ['geit','Turkse geit','♧','???']
];
const DIVE_KEYS = {ArrowUp:'up',w:'up',ArrowRight:'right',d:'right',ArrowDown:'down',s:'down',ArrowLeft:'left',a:'left'};
const DIVE_VECTORS = {up:[0,-1],right:[1,0],down:[0,1],left:[-1,0]};
let dive = null, diveFrame = 0, lastDiveRotation = null;
const diveHeld = new Map();

function diveState(p) {
 p.diveVersion=2;
 p.diveStats ||= {attempts:0,seconds:0,goatEncounters:0};
 return p.diveStats;
}
const diveActive = () => q?.id==='q3' && view==='main' && dive?.status==='running';
const hasGear = (p,id) => p.rewards.includes(id);
function diveDuration(p){return hasGear(p,'duinen')?100:60;}
function diveStepMs(p){return hasGear(p,'vondelpark')?175:270;}
function diveRadius(p){return (hasGear(p,'madnes')?5.4:3.1)*0.7*DIVE_TILE;}
function diveRoute(p) {
 if(!hasGear(p,'duik'))return '<div class="dive-locked"><b>▤ Duikkaart</b><p>Verwerk het duiklogboek in het archief om de routebeschrijving vrij te spelen.</p></div>';
 return '<div class="dive-route"><div class="eyebrow">TERUGGEVONDEN DUIKKAART</div><h3>Routebeschrijving</h3><ol>'+QUARTERS.find(x=>x.id==='q3').main.route.map(s=>'<li>'+esc(s)+'</li>').join('')+'</ol></div>';
}
function diveGear(p) {
 return '<div class="dive-gear">'+DIVE_GEAR.map(([id,name,icon,effect])=>{
 const owned=hasGear(p,id);
 return '<div class="dive-gear-item '+(owned?'owned':'locked')+'"><span class="dive-gear-icon">'+icon+'</span><div><b>'+esc(name)+'</b><small>'+esc(owned?effect:'Nog niet gevonden')+'</small></div><span class="dive-gear-check">'+(owned?'✓':'–')+'</span></div>';
 }).join('')+'</div>';
}
function diveInventory(p){
 const fs=q.files.filter(f=>p.rewards.includes(f.id));
 return '<div class="sectionhead"><div><div class="eyebrow">OPSLAG / Q3</div><h2>Duikuitrusting</h2></div><small>'+fs.length+' / 6 voorwerpen</small></div>'+diveGear(p)+(p.complete?rewardCard({name:q.main.reward,description:'Hoofddossier succesvol hersteld.'}):'')+(hasGear(p,'duik')?'<section class="panel dive-inventory-route">'+diveRoute(p)+'</section>':'')+'<div class="controls"><button class="quiet" data-view="archive">← Naar archief</button><button class="primary" data-view="main">Naar de duik →</button></div>';
}
function diveSummary(p) {
 const stats=diveState(p);
 const time=Math.round(stats.seconds), mins=Math.floor(time/60), secs=time%60;
 return '<div class="dive-summary"><div><small>DUIKEN</small><b>'+stats.attempts+'</b></div><div><small>TOTALE DUIKTIJD</small><b>'+mins+':'+String(secs).padStart(2,'0')+'</b></div><div><small>VOORWERPEN</small><b>'+p.rewards.length+' / 6</b></div><div><small>GEITEN ONTMOET</small><b>'+(stats.goatEncounters?1:0)+'</b></div></div>';
}
function diveMain(p) {
 const m=q.main;
 if(p.complete)return '<section class="panel dive-finale"><div class="eyebrow">✓ DOSSIER HERSTELD</div><div class="dive-turtle-icon" aria-hidden="true">🐢</div><h2>'+esc(m.revealTitle)+'</h2><p>'+esc(m.reveal)+'</p>'+diveSummary(p)+photos(m.photos)+invaderDock(13,'left')+invaderDock(2)+rewardCard({name:m.reward,description:'Hoofdbeloning vrijgegeven.'})+'<div class="controls"><button class="quiet" data-action="home">← Alle kwartalen</button><button class="primary" data-quarter="q4">Door naar Q4 →</button></div></section>';
 const duration=dive?.total??diveDuration(p);
 const time=dive?.status==='lost'?0:duration;
 const isRunning=dive?.status==='running';
 const note=dive?.status==='lost'?'Je zuurstof is op. Probeer het opnieuw!':dive?.status==='aborted'?'Duik afgebroken. Klaar voor een nieuwe poging?':'Vind de zeeschildpad voordat je zuurstof op is.';
 return `<div class="dive-layout"><section class="panel dive-puzzle">
 <div class="eyebrow">HOOFDDOSSIER / DUIKMISSIE</div><h2>${esc(m.title)}</h2>
 <p class="dive-intro">${esc(m.description)}</p>
 <div class="dive-hud"><div class="dive-oxygen"><div><small>ZUURSTOF</small><b id="dive-time">${time} s</b></div><div class="dive-meter"><i id="dive-meter-fill" style="width:${time/duration*100}%"></i></div></div><div class="dive-hud-stat"><small>DUIK</small><b id="dive-attempt">${diveState(p).attempts}</b></div><div class="dive-hud-stat"><small>ZICHT</small><b>${hasGear(p,'madnes')?'Ruim':'Beperkt'}</b></div></div>
 <div class="dive-screen" id="dive-screen" tabindex="0" aria-label="Onderwaterdoolhof, bestuur met pijltjestoetsen of WASD">
  <canvas id="dive-canvas" width="${DIVE_BOARD}" height="${DIVE_BOARD}" aria-label="Pixelart onderwaterwereld"></canvas>
  ${invaderSpot(2,'','invader-float dive-invader',true)}
  ${hasGear(p,'rijbewijs')?'<div class="dive-compass" id="dive-compass" aria-label="Kompas"><span class="north" id="dive-north">N</span><span id="dive-east">O</span><span id="dive-south">Z</span><span id="dive-west">W</span><i></i><b>✧</b></div>':'<div class="dive-no-compass">KOMPAS<br>NIET BESCHIKBAAR</div>'}
  <div id="dive-toast" role="status" hidden></div>
  ${isRunning?'':`<div class="dive-overlay"><div class="dive-overlay-card"><small>${dive?.status==='lost'?'O₂ / 0':dive?.status==='aborted'?'DUIK GESTOPT':'EXPEDITIE / TURKIJE'}</small><h3>${dive?.status==='lost'?'Zuurstof op!':dive?.status==='aborted'?'Terug aan de oppervlakte':'Klaar voor de duik?'}</h3><p>${note}</p><button class="primary" data-action="dive-start">${dive?'Opnieuw duiken':'Start de duik'}</button></div></div>`}
 </div>
 <div class="dive-screen-status" id="dive-location">${isRunning?'Zoek een doorgang tussen de riffen.':'Gebruik de pijltjestoetsen of WASD.'}</div>
 <div class="dive-bottom"><div class="walk-arrows"><button data-dive="up" aria-label="Omhoog" ${isRunning?'':'disabled'}>↑</button><button data-dive="left" aria-label="Links" ${isRunning?'':'disabled'}>←</button><button data-dive="down" aria-label="Omlaag" ${isRunning?'':'disabled'}>↓</button><button data-dive="right" aria-label="Rechts" ${isRunning?'':'disabled'}>→</button></div><p>Houd een toets ingedrukt om te zwemmen. De oriëntatie van het rif verandert bij iedere duik.</p>${isRunning?'<button class="quiet" data-action="dive-stop">Duik afbreken</button>':''}</div>
 </section><aside class="panel dive-side"><div class="eyebrow">VOORBEREIDING</div><h2>Duikuitrusting</h2>${diveGear(p)}${diveRoute(p)}<button class="quiet" data-view="archive">← Naar archief</button></aside></div>`;
}
function rotatePoint(x,y,r){
 for(let i=0;i<r;i++){[x,y]=[DIVE_SIZE-1-y,x];}
 return [x,y];
}
function screenToWorld(dx,dy,r){
 for(let i=0;i<r;i++){[dx,dy]=[dy,-dx];}
 return [dx,dy];
}
function resetDive(){
 if(dive?.status==='running')finishDive('aborted',false);
 if(diveFrame)cancelAnimationFrame(diveFrame);
 diveFrame=0;diveHeld.clear();dive=null;
}
function startDive(){
 if(q?.id!=='q3'||view!=='main'||progress('q3').complete)return;
 if(dive?.status==='running')finishDive('aborted',false);
 const p=progress('q3'),stats=diveState(p),now=performance.now();
 const rotations=[0,1,2,3].filter(r=>r!==lastDiveRotation);
 const rotation=rotations[Math.floor(Math.random()*rotations.length)];
 lastDiveRotation=rotation;stats.attempts++;
 dive={status:'running',p,pos:[...DIVE_MAZE.start],rotation,total:diveDuration(p),started:now,lastStep:now-diveStepMs(p),heading:'up',goatSeen:false,toastUntil:0,dirty:true};
 diveHeld.clear();render();drawDive();updateDiveHud(now);
 $('#dive-screen')?.focus({preventScroll:true});
 $('#dive-screen')?.scrollIntoView({block:'nearest'});
 diveFrame=requestAnimationFrame(diveTick);
}
function abortDive(){if(diveActive())finishDive('aborted',true);}
function finishDive(status,rerender=true){
 if(!dive||dive.status!=='running')return;
 const d=dive;d.status=status;
 if(diveFrame)cancelAnimationFrame(diveFrame);
 diveFrame=0;diveHeld.clear();
 diveState(d.p).seconds+=Math.min(d.total,Math.max(0,(performance.now()-d.started)/1000));
 if(status==='won'){complete();return;}
 if(rerender){render();drawDive();}
}
function diveButton(dir){
 if(!diveActive())return;
 diveMove(dir,performance.now());
 $('#dive-screen')?.focus({preventScroll:true});
}
function diveMove(dir,now){
 if(!diveActive()||!DIVE_VECTORS[dir])return;
 const d=dive;
 if(now-d.started>=d.total*1000){finishDive('lost');return;}
 if(now-d.lastStep<diveStepMs(d.p))return;
 d.lastStep=now;d.heading=dir;
 const [dx,dy]=screenToWorld(...DIVE_VECTORS[dir],d.rotation);
 const [x,y]=[d.pos[0]+dx,d.pos[1]+dy];
 if(DIVE_MAZE.grid[y]?.[x]==='.'){
  d.pos=[x,y];
  if(hasGear(d.p,'geit')&&!d.goatSeen&&x===DIVE_MAZE.goat[0]&&y===DIVE_MAZE.goat[1]){
   d.goatSeen=true;diveState(d.p).goatEncounters++;d.toastUntil=now+4000;save();
  }
  if(x===DIVE_MAZE.goal[0]&&y===DIVE_MAZE.goal[1]){finishDive('won');return;}
 }
 d.dirty=true;
}
function updateDiveHud(now){
 if(!diveActive())return;
 const d=dive,seconds=Math.max(0,d.total-(now-d.started)/1000),percent=100*seconds/d.total;
 const time=$('#dive-time'),fill=$('#dive-meter-fill');
 if(time)time.textContent=Math.ceil(seconds)+' s';
 if(fill){fill.style.width=percent+'%';fill.classList.toggle('low',percent<25);}
 const toast=$('#dive-toast');
 if(toast){toast.hidden=now>=d.toastUntil;toast.textContent=toast.hidden?'':'Huh wat doet die geit hier?';}
 const near=DIVE_MAZE.landmarks.find(l=>Math.abs(l.pos[0]-d.pos[0])+Math.abs(l.pos[1]-d.pos[1])<=1);
 const location=$('#dive-location');
 if(location)location.textContent=near?'Herkenningspunt: '+near.name:'Zoek een doorgang tussen de riffen.';
 const compass=$('#dive-compass');
 if(compass){
  const directions=['N','O','Z','W'];
  ['north','east','south','west'].forEach((side,i)=>{const label=directions[(i-d.rotation+4)%4],el=$('#dive-'+side);el.textContent=label;el.classList.toggle('north',label==='N');});
  compass.style.setProperty('--north-angle',(d.rotation*90)+'deg');
 }
}
function diveTick(now){
 if(!diveActive()){diveFrame=0;return;}
 if(now-dive.started>=dive.total*1000){finishDive('lost');return;}
 if(diveHeld.size)diveMove([...diveHeld.values()].at(-1),now);
 if(!diveActive())return;
 if(dive.dirty){drawDive();dive.dirty=false;}
 updateDiveHud(now);
 diveFrame=requestAnimationFrame(diveTick);
}
document.addEventListener('keydown',e=>{
 if(!diveActive()||e.ctrlKey||e.altKey||e.metaKey)return;
 const key=e.key.length===1?e.key.toLowerCase():e.key,dir=DIVE_KEYS[key];
 if(!dir)return;e.preventDefault();
 if(!diveHeld.has(key)){diveHeld.set(key,dir);diveMove(dir,performance.now());}
});
document.addEventListener('keyup',e=>diveHeld.delete(e.key.length===1?e.key.toLowerCase():e.key));
window.addEventListener('blur',()=>diveHeld.clear());

// Originele, eenvoudige pixelart, rechtstreeks op het canvas getekend.
function drawDive(){
 const canvas=$('#dive-canvas');
 if(!canvas)return;
 const ctx=canvas.getContext('2d');ctx.imageSmoothingEnabled=false;
 const d=dive||{rotation:0,pos:DIVE_MAZE.start,heading:'up',p:progress('q3')};
 const r=d.rotation,T=DIVE_TILE,W=DIVE_BOARD;
 const rect=(x,y,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(Math.round(x),Math.round(y),w,h);};
 const [screenX,screenY]=rotatePoint(...d.pos,r);
 const originX=screenX*T+T/2-W/2,originY=screenY*T+T/2-W/2;
 const cell=(x,y)=>{const [X,Y]=rotatePoint(x,y,r);return [X*T-originX,Y*T-originY];};
 const center=(x,y)=>cell(x,y).map(v=>v+T/2);
 const [px,py]=center(...d.pos);
 const radius=diveRadius(d.p);
 rect(0,0,W,W,'#071a29');
 for(let y=0;y<DIVE_SIZE;y++)for(let x=0;x<DIVE_SIZE;x++){
  const [X,Y]=cell(x,y);
  if(Math.hypot(X+T/2-px,Y+T/2-py)>radius+T)continue;
  const seed=(x*73+y*131+x*y*11)%97;
  if(DIVE_MAZE.grid[y][x]==='#'){
   rect(X,Y,T,T,'#193d46');
   rect(X+1,Y+3,18,15,'#27555a');rect(X+4,Y+1,10,18,'#27555a');
   rect(X+3,Y+4,10,4,'#39676a');rect(X+7,Y+8,9,5,'#2e5b62');
   rect(X+12,Y+14,6,3,'#142d39');rect(X+1,Y+12,5,4,'#20434a');
   if(seed%8===0){rect(X+8,Y+5,3,13,'#936879');rect(X+4,Y+7,11,3,'#ba8091');rect(X+4,Y+3,3,5,'#ba8091');rect(X+12,Y+1,3,7,'#ba8091');}
   else if(seed%9===0){rect(X+7,Y+7,3,9,'#3b917f');rect(X+11,Y+3,3,13,'#438e78');rect(X+15,Y+6,3,10,'#4ca28b');}
  }else{
   rect(X,Y,T,T,seed%2?'#164457':'#17485a');
   rect(X+seed%14,Y+(seed*3)%15,3,1,'#2c6070');if(seed%7===0)rect(X+3,Y+14,2,2,'#759398');
  }
 }
 function landmark(l){
  const [X,Y]=cell(...l.pos);const x=X,y=Y;
  if(Math.hypot(x+10-px,y+10-py)>radius+T)return;
  // Dark plate behind the landmark makes the route markers easy to distinguish.
  rect(x+1,y+1,18,18,'#10313e');
  switch(l.id){
   case 'coral':
    rect(x+8,y+5,4,13,'#f06a63');rect(x+3,y+8,14,4,'#f06a63');rect(x+3,y+3,4,7,'#fa9b7a');rect(x+13,y+2,4,8,'#fa9b7a');rect(x+8,y+2,4,5,'#fa9b7a');break;
   case 'anchor':
    rect(x+8,y+2,4,15,'#a4b9bf');rect(x+6,y+2,8,2,'#c7d7d2');rect(x+4,y+7,12,2,'#c7d7d2');rect(x+3,y+12,3,4,'#a4b9bf');rect(x+14,y+12,3,4,'#a4b9bf');rect(x+5,y+15,10,3,'#a4b9bf');break;
   case 'anemone':
    rect(x+4,y+11,12,6,'#a55fbd');rect(x+3,y+5,3,8,'#da9de2');rect(x+8,y+2,3,11,'#e1a9ee');rect(x+13,y+4,3,9,'#c382d9');rect(x+6,y+8,8,3,'#d58ee5');break;
   case 'wreck':
    rect(x+1,y+7,18,9,'#ad7653');rect(x+4,y+16,12,2,'#784c3c');rect(x+2,y+7,16,2,'#e5ad7f');rect(x+9,y+2,2,11,'#e0b58a');rect(x+11,y+3,5,4,'#f3d9ae');rect(x+5,y+11,5,3,'#553e37');break;
   case 'jelly':
    [[3,3],[11,4],[7,10]].forEach(([a,b])=>{rect(x+a,y+b,6,3,'#f0a3c7');rect(x+a+1,y+b-1,4,2,'#f9d1e4');rect(x+a+1,y+b+3,1,4,'#be9cd5');rect(x+a+4,y+b+3,1,4,'#be9cd5');});break;
   case 'reef':
    rect(x+2,y+10,16,8,'#277f62');rect(x+5,y+4,4,13,'#70ca87');rect(x+11,y+2,4,15,'#59b680');rect(x+3,y+7,4,6,'#93d9a1');rect(x+13,y+6,4,7,'#9bdda0');break;
   case 'shell':
    rect(x+4,y+4,12,12,'#e6bb88');rect(x+2,y+7,16,6,'#f0d7bc');rect(x+8,y+13,4,5,'#efd5ae');rect(x+5,y+5,2,8,'#b98e72');rect(x+9,y+4,2,10,'#b98e72');rect(x+13,y+6,2,7,'#b98e72');break;
  }
 }
 DIVE_MAZE.landmarks.forEach(landmark);
 const [tx,ty]=center(...DIVE_MAZE.goal);
 if(Math.hypot(tx-px,ty-py)<=radius){
  rect(tx-7,ty-6,14,12,'#77b987');rect(tx-4,ty-4,8,8,'#427e65');rect(tx+7,ty-3,5,6,'#a9d6a0');rect(tx-10,ty-9,6,5,'#9bc698');rect(tx-10,ty+4,6,5,'#9bc698');rect(tx+2,ty-10,6,4,'#a2d0a2');rect(tx+3,ty+6,6,4,'#a2d0a2');rect(tx+10,ty-2,1,1,'#142c31');
 }
 if(hasGear(d.p,'geit')){
  let [gx,gy]=center(...DIVE_MAZE.goat);
  if(d.pos[0]===DIVE_MAZE.goat[0]&&d.pos[1]===DIVE_MAZE.goat[1]){gx+=15;gy-=6;}
  if(Math.hypot(gx-px,gy-py)<=radius){
   rect(gx-8,gy-3,12,7,'#eee0ca');rect(gx+3,gy-6,6,8,'#fff0dd');rect(gx+4,gy-9,2,4,'#beac93');rect(gx+8,gy-9,2,4,'#beac93');rect(gx+6,gy-4,2,2,'#253841');rect(gx-7,gy+3,2,6,'#e2ccad');rect(gx+1,gy+3,2,6,'#e2ccad');rect(gx-10,gy-5,3,3,'#e2ccad');rect(gx+6,gy+2,2,3,'#bfa88b');
  }
 }
 // The surface marker is visible only near the starting position.
 const [sx,sy]=center(...DIVE_MAZE.start);
 if(Math.hypot(sx-px,sy-py)<=radius){rect(sx-8,sy-8,16,16,'#206072');rect(sx-6,sy-6,12,2,'#a6d9cd');rect(sx-6,sy+4,12,2,'#a6d9cd');}
 // Diver rotates to face the chosen screen direction.
 ctx.save();ctx.translate(px,py);ctx.rotate(({up:0,right:1,down:2,left:3}[d.heading]||0)*Math.PI/2);
 rect(-6,-5,12,12,'#14232d');rect(-3,-4,6,10,'#e9c85d');rect(-5,-8,10,6,'#bee9e9');rect(-3,-7,6,3,'#6acce2');rect(-6,6,4,5,'#6ed3d7');rect(2,6,4,5,'#6ed3d7');rect(-8,-3,2,7,'#bdd6d7');rect(6,-3,2,7,'#bdd6d7');ctx.restore();
 // The fog reaches full opacity beyond the radius, so unseen corridors stay hidden.
 const fog=ctx.createRadialGradient(px,py,radius*.48,px,py,radius);
 fog.addColorStop(0,'rgba(5,18,30,0)');fog.addColorStop(.68,'rgba(5,18,30,.32)');fog.addColorStop(1,'#05121e');
 ctx.fillStyle=fog;ctx.fillRect(0,0,W,W);
 updateDiveInvader(center,px,py,radius,d);
}
const diveObserver=new MutationObserver(()=>{if(q?.id==='q3'&&view==='main')drawDive();});
document.addEventListener('DOMContentLoaded',()=>{diveObserver.observe(document.querySelector('#app'),{childList:true});drawDive();});
