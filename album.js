'use strict';
// Finale: alleen zichtbaar als de vier hoofddossiers zijn hersteld.
let album = {phase:'idle',items:[],index:0,request:0};
const allDossiersComplete=()=>QUARTERS.every(x=>progress(x.id).complete);
const albumActive=()=>!q&&view==='album'&&allDossiersComplete();
const albumUrl=src=>src.split('/').map(encodeURIComponent).join('/');
const albumNameSort=new Intl.Collator('nl',{numeric:true,sensitivity:'base'});
function archivePhotoEntries(){
 const list=[];
 for(const quarter of QUARTERS){
  for(const file of quarter.files){
   for(const prop of ['promptPhotos','photos','revealPhotos']){
    for(const photo of file[prop]||[])list.push(photo);
   }
  }
  for(const photo of quarter.main.photos||[])list.push(photo);
 }
 return list;
}
function makeAlbumItems(rows){
 const available=new Map(rows.map(row=>[row.src,row]));
 const archiveEntries=archivePhotoEntries();
 const captions=new Map(archiveEntries.map(photo=>[photo.src,photo.caption]));
 const archiveByHash=new Map(archiveEntries.flatMap(photo=>{
  const hash=available.get(photo.src)?.hash;
  return hash?[[hash,photo.caption]]:[];
 }));
 const seen=new Set(),items=[];
 const add=row=>{
  if(!row)return;
  const id=row.hash?'sha256:'+row.hash:row.src;
  if(seen.has(id))return;
  seen.add(id);
  items.push({src:row.src,caption:captions.get(row.src)||archiveByHash.get(row.hash)||row.name});
 };
 // De finale-map is leidend: nummer je bestanden om zelf de volgorde te kiezen.
 const selected=rows.filter(row=>row.folder==='finale').sort((a,b)=>albumNameSort.compare(a.src,b.src));
 selected.forEach(add);
 // Alle beschikbare archieffoto's worden toegevoegd voor zover ze er nog niet in staan.
 archiveEntries.forEach(photo=>add(available.get(photo.src)));
 return items;
}
async function openAlbum(){
 if(!allDossiersComplete())return;
 resetTheory();resetDive();resetBoat();resetWalk();
 q=null;view='album';activeFile=null;message='';state.current='album';
 const request=album.request+1;
 album={phase:'loading',items:[],index:0,request};
 render();
 try{
  const response=await fetch('./assets/photos/album-index.json',{cache:'no-store'});
  if(!response.ok)throw new Error('Fotoalbum niet beschikbaar');
  const rows=await response.json();
  if(!Array.isArray(rows))throw new Error('Ongeldige fotolijst');
  if(album.request!==request||!albumActive())return;
  album.items=makeAlbumItems(rows);
  album.phase='ready';render();
 }catch{
  if(album.request!==request||!albumActive())return;
  album.phase='error';render();
 }
}
function selectAlbum(index){
 if(!albumActive()||album.phase!=='ready'||!Number.isInteger(index)||index<0||index>=album.items.length)return;
 album.index=index;render();
}
function moveAlbum(delta){selectAlbum(album.index+delta);}
function renderAlbum(){
 document.body.dataset.theme='home';
 const {phase,items,index}=album;
 const header=`<section class="album-header"><button class="back" data-action="album-home">← Alle kwartalen</button><div class="eyebrow">✓ JAARARCHIEF HERSTELD / 2026</div><h1>2026 in beeld.</h1><p>Een jaar vol herinneringen. Bedankt allemaal!</p></section>`;
 if(phase==='loading'){app.innerHTML=header+'<section class="panel empty"><p role="status">Fotoalbum laden…</p></section>';return;}
 if(phase==='error'){app.innerHTML=header+`<section class="panel empty"><h2>Het fotoalbum kan niet worden geladen.</h2><p>De fotolijst kon niet worden geladen. Vernieuw de pagina of probeer later opnieuw.</p><button class="primary" data-action="album">Opnieuw laden</button></section>`;return;}
 if(!items.length){app.innerHTML=header+`<section class="panel empty"><span class="big-icon">▧</span><h2>Het fotoalbum wacht nog op foto's.</h2><p>Plaats je foto's in <code>assets/photos/finale</code> of in de archiefmappen.</p><button class="primary" data-action="album">Vernieuw het album</button></section>`;return;}
 const current=items[index],n=items.length;
 const from=Math.max(0,Math.min(index-3,n-7)),until=Math.min(n,from+7);
 const thumbs=items.slice(from,until).map((photo,j)=>{
  const i=from+j;
  return `<button class="album-thumb ${i===index?'active':''}" data-album-index="${i}" aria-label="Foto ${i+1}" aria-current="${i===index?'true':'false'}"><img src="${attr(albumUrl(photo.src))}" alt="" loading="lazy"></button>`;
 }).join('');
 app.innerHTML=header+`<section class="panel album-panel"><div class="album-viewer"><button class="album-arrow" data-action="album-prev" aria-label="Vorige foto" ${index===0?'disabled':''}>‹</button><figure class="album-frame"><img src="${attr(albumUrl(current.src))}" alt="${attr(current.caption)}"></figure><button class="album-arrow" data-action="album-next" aria-label="Volgende foto" ${index===n-1?'disabled':''}>›</button></div><div class="album-meta" aria-live="polite"><span>${esc(current.caption||'')}</span><b>${index+1} / ${n}</b></div><div class="album-thumbs" style="--thumbs:${Math.min(n,7)}">${thumbs}</div><div class="album-bottom"><span>← / → Gebruik de pijltjestoetsen om te bladeren</span><button class="quiet" data-action="album-home">Terug naar de dossiers</button></div></section>`;
}
document.addEventListener('keydown',e=>{
 if(!albumActive()||album.phase!=='ready'||e.ctrlKey||e.altKey||e.metaKey||!['ArrowLeft','ArrowRight'].includes(e.key))return;
 e.preventDefault();moveAlbum(e.key==='ArrowLeft'?-1:1);
});
