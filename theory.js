'use strict';
// Tijd en puntengrens zijn spelregels, geen officiële CBR-examencriteria.
const THEORY_SECONDS=20;
const THEORY_PASS=6;
let theory=null,theoryTimer=null;
const theoryActive=()=>q?.id==='q3'&&view==='archive'&&activeFile==='rijbewijs';
const theoryStats=p=>p.theoryStats||=( {highscore:0,runs:0,last:null} );
const theoryRemaining=()=>Math.max(0,THEORY_SECONDS-(performance.now()-theory.started)/1000);
function resetTheory(){
 if(theoryTimer!==null)clearInterval(theoryTimer);
 theoryTimer=null;theory=null;
}
function theoryStopTimer(){if(theoryTimer!==null)clearInterval(theoryTimer);theoryTimer=null;}
function theoryMarkup(f,p){
 const stats=theoryStats(p),done=p.solved.includes(f.id);
 const header=`<div class="eyebrow">SPECIALE OPDRACHT / THEORIE</div><h2>${esc(f.title)}</h2><p>${esc(f.body)}</p>`;
 const rewards=done?`<div class="feedback good">✓ Kompas vrijgespeeld.</div>${f.revealPhotos?.length?photos(f.revealPhotos):''}${rewardCard(f.reward)}`:'';
 if(!theory){
  const previous=stats.runs?`<div class="theory-stat-line"><span>Highscore <b>${stats.highscore.toLocaleString('nl-NL')}</b></span><span>Pogingen <b>${stats.runs}</b></span></div>`:'';
  return header+`<div class="theory-start"><div class="theory-sign" aria-hidden="true">L</div><h3>Kunnen jullie de weg op?</h3><div class="theory-rules"><div><b>${THEORY_QUESTIONS.length}</b><small>VRAGEN</small></div><div><b>${THEORY_SECONDS} s</b><small>PER VRAAG</small></div><div><b>${THEORY_PASS}/${THEORY_QUESTIONS.length}</b><small>VOOR KOMPAS</small></div></div><p>Elk juist antwoord is 500 punten waard, plus maximaal 500 punten tijdsbonus. Fouten en te late antwoorden leveren 0 punten op.</p>${previous}<button class="primary" data-action="theory-start">${stats.runs?'Opnieuw examen doen':'Start theorie-examen'} →</button></div>${rewards}`;
 }
 if(theory.phase==='finished'){
  const passed=theory.correct>=THEORY_PASS;
  const items=theory.results.map((r,i)=>`<li class="${r.correct?'correct':'wrong'}"><span>${r.correct?'✓':'×'}</span><div><b>${esc(r.question.topic)}</b><small>${esc(r.question.options[r.question.answer])}</small></div><b>${r.points} pt</b></li>`).join('');
  return header+`<div class="theory-finish ${passed?'passed':'failed'}"><small>UITSLAG / ${passed?'GESLAAGD':'GEZAKT'}</small><h3>${passed?'Natas is trots op jullie!':'Terug naar de rijschool…'}</h3><div class="theory-rules"><div><b>${theory.correct}/${THEORY_QUESTIONS.length}</b><small>GOED</small></div><div><b>${theory.score.toLocaleString('nl-NL')}</b><small>PUNTEN</small></div><div><b>${stats.highscore.toLocaleString('nl-NL')}</b><small>HIGHSCORE</small></div></div><p>${passed?'Het kompas is van jullie.':'Minimaal '+THEORY_PASS+' goede antwoorden om het kompas te verdienen. Probeer het gerust opnieuw.'}</p><button class="primary" data-action="theory-start">Speel opnieuw ↻</button></div><details class="theory-review"><summary>Bekijk de antwoorden</summary><ol>${items}</ol></details>${rewards}`;
 }
 const item=THEORY_QUESTIONS[theory.index],review=theory.phase==='review',result=theory.results.at(-1),seconds=review?result.remaining:theoryRemaining();
 const buttons=item.options.map((option,i)=>{
  const correct=review&&i===item.answer,incorrect=review&&result.selected===i&&!result.correct;
  return `<button class="theory-choice ${correct?'correct':''} ${incorrect?'incorrect':''}" data-theory-answer="${i}" ${review?'disabled':''}><span class="theory-letter">${'ABCD'[i]}</span><span>${esc(option)}</span>${correct?'<b>✓</b>':incorrect?'<b>×</b>':''}</button>`;
 }).join('');
 const feedback=review?`<div class="theory-feedback ${result.correct?'correct':'incorrect'}" role="status"><div><b>${result.correct?'Goed antwoord!':result.selected===-1?'Tijd verstreken!':'Niet helemaal…'}</b><strong>+${result.points} pt</strong></div><p>${esc(item.explanation)}</p></div><button class="primary theory-next" data-action="theory-next">${theory.index===THEORY_QUESTIONS.length-1?'Bekijk uitslag':'Volgende vraag'} →</button>`:'';
 return header+`<div class="theory-game"><div class="theory-hud"><div><small>VRAAG</small><b>${theory.index+1}/${THEORY_QUESTIONS.length}</b></div><div><small>PUNTEN</small><b>${theory.score.toLocaleString('nl-NL')}</b></div><div><small>TIJD</small><b id="theory-time">${Math.ceil(seconds)} s</b></div></div><div class="theory-timer"><i id="theory-timer-fill" style="width:${seconds/THEORY_SECONDS*100}%"></i></div><div class="theory-question"><div class="eyebrow">${esc(item.topic)}</div><h3>${esc(item.question)}</h3></div><div class="theory-choices">${buttons}</div>${feedback}</div>`;
}
function startTheory(){
 if(!theoryActive())return;
 resetTheory();
 theory={phase:'question',index:0,score:0,correct:0,results:[],started:performance.now()};
 render();theory.started=performance.now();theoryTimer=setInterval(theoryTick,100);
}
function theoryTick(){
 if(!theoryActive()||theory?.phase!=='question'){theoryStopTimer();return;}
 const remaining=theoryRemaining();
 if(remaining<=0){answerTheory(-1);return;}
 const time=$('#theory-time'),fill=$('#theory-timer-fill');
 if(time)time.textContent=Math.ceil(remaining)+' s';
 if(fill){fill.style.width=remaining/THEORY_SECONDS*100+'%';fill.classList.toggle('low',remaining<5);}
}
function answerTheory(selected,atClick){
 if(!theoryActive()||theory?.phase!=='question')return;
 if(!Number.isInteger(selected)||selected<-1||selected>3)return;
 const item=THEORY_QUESTIONS[theory.index],remaining=atClick??theoryRemaining();
 if(remaining<=0)selected=-1;
 const correct=selected===item.answer,points=correct?500+Math.round(500*remaining/THEORY_SECONDS):0;
 theoryStopTimer();
 theory.phase='review';theory.correct+=Number(correct);theory.score+=points;
 theory.results.push({question:item,selected,correct,points,remaining});
 render();
}
function nextTheory(){
 if(!theoryActive()||theory?.phase!=='review')return;
 if(theory.index+1>=THEORY_QUESTIONS.length){
  theory.phase='finished';
  const p=progress('q3'),stats=theoryStats(p);
  stats.runs++;stats.highscore=Math.max(stats.highscore,theory.score);stats.last={score:theory.score,correct:theory.correct};
  if(theory.correct>=THEORY_PASS){finishFile(q.files.find(f=>f.id==='rijbewijs'));}else{render();}
  return;
 }
 theory.index++;theory.phase='question';theory.started=performance.now();
 render();theory.started=performance.now();theoryTimer=setInterval(theoryTick,100);
}
