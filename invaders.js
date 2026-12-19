'use strict';
// Verzameling is globaal: één save voor alle vier kwartalen.
function hasInvader(id){return state.invaders.includes(id);}
function initInvaders(){
 const ids=new Set(INVADERS.map(i=>i.id));
 state.invaders=[...new Set((Array.isArray(state.invaders)?state.invaders:[]).filter(id=>ids.has(id)))];
 // De oude Q4-scanner is vervallen. Alleen de Kers bepaalt of Q4 hersteld is.
 if(state.quarters.q4)progress('q4').complete=hasInvader(6);
}
function invaderSpot(id,position='',extra='',hidden=false){
 const i=INVADERS.find(x=>x.id===id);
 if(!i||hasInvader(id))return '';
 return `<button type="button" class="invader-hidden ${extra}" data-invader="${id}" aria-label="Mozaïek verzamelen" ${position?'style="'+position+'"':''} ${hidden?'hidden':''}><img src="${i.src}" alt="" draggable="false"></button>`;
}
function invaderDock(id,align='right'){
 const spot=invaderSpot(id);
 return spot?`<div class="invader-dock ${align==='left'?'invader-left':''}">${spot}</div>`:'';
}
function archiveInvaders(p,f){
 if(!f)return '';
 const solved=p.solved.includes(f.id);
 const placement={
  q1:{lotr:solved?3:0,roltrap:9,pictionary:solved?20:0,oost:solved?25:0},
  q2:{artemis:11,pokeball:solved?7:0,hubo:solved?19:0,boot:q.id==='q2'&&casinoState(p).boatRuns?4:0},
  q3:{madnes:8,duinen:solved?22:0,geit:solved?14:0,rijbewijs:solved?15:0},
  q4:{bracelets:21,steffie:solved?24:0}
 };
 const id=placement[q.id]?.[f.id];
 return id?invaderDock(id,[3,7,14,19,21].includes(id)?'left':'right'):'';
}
function collectionMain(p){
 const m=q.main;
 const found=state.invaders.length;
 const slots=INVADERS.map(i=>{
  const got=hasInvader(i.id);
  return `<article class="invader-tile ${got?'found':''}"><span class="invader-number">#${String(i.id).padStart(2,'0')}</span><div class="invader-image">${got?`<img src="${i.src}" alt="${esc(i.name)}">`:'<span aria-label="Nog niet gevonden">?</span>'}</div><small>${got?esc(i.name):'—'}</small></article>`;
 }).join('');
 return `<section class="panel invader-collection"><div class="sectionhead"><div><div class="eyebrow">PARIJS / VERZAMELARCHIEF</div><h2>${esc(m.title)}</h2></div><strong id="invader-count">${found} / ${INVADERS.length}</strong></div><div class="invader-collection-meter"><i style="width:${found/INVADERS.length*100}%"></i></div>${p.complete?`<div class="reveal invader-reveal" id="kers-reveal"><div class="eyebrow">✓ DOSSIER HERSTELD</div><img class="kers-reveal-icon" src="assets/invaders/06_kers.png" alt=""><h2>${esc(m.revealTitle)}</h2><p>${esc(m.reveal)}</p>${photos(m.photos)}<button class="primary" data-action="home">Terug naar de vier werelden →</button></div>`:''}<div class="invader-gallery">${slots}</div>${invaderDock(6)}</section>`;
}
function collectInvader(id,button){
 if(hasInvader(id)||!INVADERS.some(i=>i.id===id))return;
 // De Kers is uitsluitend op het collectie-scherm te verzamelen.
 if(id===6&&(q?.id!=='q4'||view!=='main'))return;
 state.invaders.push(id);
 button.remove();
 if(id===6){
  progress('q4').complete=true;
  message='';render();
  $('#kers-reveal')?.scrollIntoView({block:'nearest'});
 }else save(); // Geen toast, geluid, animatie of her-render van actieve minigames.
}
function updateDiveInvader(center,px,py,radius,d){
 const button=$('[data-invader="2"].dive-invader');
 if(!button)return;
 const [x,y]=center(13,2);
 const visible=d.status==='running'&&Math.hypot(x-px,y-py)<=radius*.82;
 button.hidden=!visible;
 if(visible){button.style.left=x/DIVE_BOARD*100+'%';button.style.top=y/DIVE_BOARD*100+'%';}
}
