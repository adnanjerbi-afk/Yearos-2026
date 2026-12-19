'use strict';
// Q4 — twee aparte archiefopdrachten. Geen van beide blokkeert de collectie.
function initQ4(){
 const p=progress('q4');
 if(p.q4Version===3)return;
 if(p.q4Version===2){
  // Alleen de gewijzigde armbandjesvraag en muziekronde opnieuw speelbaar maken.
  const changed=new Set(['bracelets','muziek']);
  p.solved=p.solved.filter(id=>!changed.has(id));
  p.rewards=p.rewards.filter(id=>!changed.has(id));
 }else{
  p.opened=[];p.solved=[];p.rewards=[];
 }
 delete p.braceletDraft;delete p.braceletFound;delete p.music;
 p.q4Version=3;
}
const q4Active=id=>q?.id==='q4'&&view==='archive'&&activeFile===id;
const braceletKey=x=>normalize(x).replace(/[^a-z0-9]/g,'');
// Neem alleen een nog niet gevonden exemplaar aan, ook bij identieke teksten.
function nextBracelet(guess,found,answers){
 const remaining=[...answers];
 for(const item of found){
  const i=remaining.findIndex(a=>braceletKey(a)===braceletKey(item));
  if(i>=0)remaining.splice(i,1);
 }
 const key=braceletKey(guess);
 return key?remaining.find(a=>braceletKey(a)===key):undefined;
}
function braceletsMarkup(f,p){
 const done=p.solved.includes(f.id);
 const header=`<div class="eyebrow">RAADSEL / ${done?'VERWERKT':'OPEN'}</div><h2>${esc(f.title)}</h2><p>${esc(f.body)}</p>`;
 const found=done?(p.braceletFound?.length===f.answers.length?p.braceletFound:f.answers):(p.braceletFound||[]);
 const list=`<div class="bracelet-count" aria-live="polite">${found.length} / ${f.answers.length} gevonden</div><ul class="bracelet-list" aria-label="Gevonden armbandjes">${found.map(a=>`<li class="bracelet-result"><span aria-hidden="true">●</span><b>${esc(a)}</b><span aria-hidden="true">●</span></li>`).join('')}</ul>`;
 if(done)return header+list+`<div class="feedback good">✓ ${esc(f.success)}</div>${f.revealPhotos?.length?photos(f.revealPhotos):''}${rewardCard(f.reward)}`;
 return header+list+`<form id="bracelets-form"><label for="bracelet-answer">Welk armbandje herinneren jullie je?</label><div class="inputrow"><input id="bracelet-answer" autocomplete="off" placeholder="Type een armbandje…" required maxlength="80"><button class="primary" type="submit">Controleer →</button></div></form>`;
}
function submitBracelets(){
 if(!q4Active('bracelets'))return;
 const p=progress('q4'),f=q.files.find(x=>x.id==='bracelets');
 if(p.solved.includes(f.id))return;
 const input=$('#bracelet-answer');
 const found=p.braceletFound||=[];
 const match=nextBracelet(input.value,found,f.answers);
 // Fout of te vaak genoemd: geen melding, geen lijstwijziging.
 if(match===undefined){input.focus();input.select();return;}
 found.push(match);
 if(found.length===f.answers.length)finishFile(f);
 else{render();$('#bracelet-answer')?.focus();}
}
const musicState=p=>p.music||=( {index:0,results:[],phase:'idle',draft:''} );
const musicCorrect=m=>m.results.filter(r=>r.correct).length;
// 80% genormaliseerde tekenovereenkomst. Geen straf voor hoofdletters,
 // leestekens, spaties, gangbare samentrekkingen en kleine typefouten.
const MUSIC_SIMILARITY_THRESHOLD=0.8;
function musicKey(x){
 return normalize(x).replace(/[’'‘`]/g,'').replace(/[^a-z0-9]+/g,' ')
  .replace(/\b(im|ill|arent|dont|cant|wont|isnt|youll|youre|nobodys|theyre|thats|gonna|wanna|tryin|til|till|k)\b/g,w=>({
   im:'i am',ill:'i will',arent:'are not',dont:'do not',cant:'cannot',wont:'will not',isnt:'is not',
   youll:'you will',youre:'you are',nobodys:'nobody is',theyre:'they are',thats:'that is',gonna:'going to',
   wanna:'want to',tryin:'trying',til:'until',till:'until',k:'ik'
  }[w])).replace(/\bcan not\b/g,'cannot').replace(/\s+/g,' ').trim();
}
function musicSimilarity(a,b){
 a=a.replace(/\s+/g,'');b=b.replace(/\s+/g,'');
 const total=Math.max(a.length,b.length);
 if(!total)return 0;
 let prev=Array.from({length:b.length+1},(_,i)=>i);
 for(let i=1;i<=a.length;i++){
  const row=[i];
  for(let j=1;j<=b.length;j++)row[j]=Math.min(row[j-1]+1,prev[j]+1,prev[j-1]+(a[i-1]===b[j-1]?0:1));
  prev=row;
 }
 return 1-prev[b.length]/total;
}
function musicMatches(track,value){
 let n=musicKey(value);
 const cue=musicKey(track.cue);
 if(cue&&n.startsWith(cue+' '))n=n.slice(cue.length+1);
 if(!n||n===cue)return false;
 return [track.answer,...(track.alternates||[])].some(a=>musicSimilarity(n,musicKey(a))+1e-10>=MUSIC_SIMILARITY_THRESHOLD);
}
function musicMarkup(f,p){
 const m=musicState(p),n=MUSIC_QUESTIONS.length,done=p.solved.includes(f.id);
 const header=`<div class="eyebrow">SPECIALE OPDRACHT / MUZIEK</div><h2>${esc(f.title)}</h2><p>${esc(f.body)}</p>`;
 const reward=done?`<div class="feedback good">✓ Muziekronde voltooid.</div>${f.revealPhotos?.length?photos(f.revealPhotos):''}${rewardCard(f.reward)}`:'';
 if(m.phase==='idle')return header+`<div class="music-console"><div class="music-vinyl" aria-hidden="true">♫</div><h3>Maak het tekstfragment af</h3><p>Acht nummers, geen timer. Zing mee of vul samen het ontbrekende stukje in. Je mag een nummer overslaan.</p><button class="primary" data-action="music-start">Start muziekronde →</button></div>${reward}`;
 if(m.phase==='finished'){
  const score=musicCorrect(m);
  return header+`<div class="music-console"><div class="music-vinyl" aria-hidden="true">♫</div><h3>Encore!</h3><div class="music-score">${score} / ${n}</div><p>nummers goed afgemaakt.</p><button class="primary" data-action="music-start">Nog een ronde ↻</button></div><div class="music-results">${MUSIC_QUESTIONS.map((t,i)=>`<div><span class="${m.results[i]?.correct?'music-correct':'music-missed'}">${m.results[i]?.correct?'✓':'–'}</span><b>${m.results[i]?.correct?esc(t.title):'Nummer '+(i+1)+' — overgeslagen'}</b></div>`).join('')}</div>${reward}`;
 }
 const track=MUSIC_QUESTIONS[m.index],review=m.phase==='review',result=m.results[m.index];
 return header+`<div class="music-console"><div class="music-topline"><span>NUMMER ${m.index+1} / ${n}</span><span>${musicCorrect(m)} goed</span></div><div class="theory-progress music-progress"><i style="width:${(m.index+(review?1:0))/n*100}%"></i></div><div class="music-vinyl" aria-hidden="true">♫</div>${review&&result.correct?`<h3>${esc(track.title)}</h3><p class="music-artist">${esc(track.artist)}</p>`:''}<div class="music-lyric"><p>${esc(track.cue)}</p><b>${review?esc(track.answer):'…'}</b></div>${review?`<div class="feedback ${result.correct?'good':''}" role="status">${result.correct?'✓ Helemaal goed!':'Overgeslagen — dit was het antwoord.'}</div><button class="primary" data-action="music-next">${m.index+1===n?'Bekijk de uitslag':'Volgend nummer'} →</button>`:`<form id="music-form"><label for="music-answer">Maak de zin af:</label><div class="inputrow"><input id="music-answer" value="${attr(m.draft||'')}" placeholder="Typ de ontbrekende tekst…" autocomplete="off" required maxlength="180"><button class="primary" type="submit">Controleer</button></div></form>${message?`<p role="status" class="feedback">${esc(message)}</p>`:''}<button class="quiet" data-action="music-skip">Nummer overslaan →</button>`}</div>`;
}
function submitMusic(){
 if(!q4Active('muziek'))return;
 const p=progress('q4'),m=musicState(p);
 if(m.phase!=='question')return;
 const value=$('#music-answer').value.trim();
 if(!value)return;
 m.draft=value;
 if(musicMatches(MUSIC_QUESTIONS[m.index],value))musicReview(true);
 else{message='Nog niet helemaal. Probeer opnieuw!';render();$('#music-answer')?.focus();}
}
function musicReview(correct){
 const m=musicState(progress('q4'));
 if(m.phase!=='question')return;
 m.results[m.index]={correct};m.phase='review';m.draft='';message='';render();
}
function musicAction(action){
 if(!q4Active('muziek'))return;
 const p=progress('q4'),m=musicState(p);
 if(action==='music-start'){p.music={index:0,results:[],phase:'question',draft:''};message='';render();return;}
 if(action==='music-skip'){musicReview(false);return;}
 if(action==='music-next'&&m.phase==='review'){
  if(m.index+1>=MUSIC_QUESTIONS.length){m.phase='finished';finishFile(q.files.find(f=>f.id==='muziek'));}
  else{m.index++;m.phase='question';message='';render();}
 }
}
