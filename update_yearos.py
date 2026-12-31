"""Voer uit naast index.html van YEAROS 1.8. Ook geschikt voor de Pages-export."""
from pathlib import Path
import tempfile, json, shutil
root = Path(__file__).resolve().parent
def read(name):
    return (root/name).read_text(encoding="utf-8-sig")
changes = {}
def edit(name, old, new):
    s = changes[name] if name in changes else read(name)
    if s.count(old)!=1:
        raise SystemExit(f"Afwijkende versie van {name}. Er is niets gewijzigd.")
    changes[name]=s.replace(old,new)
def patch():
    def route(old,new): edit('q1.js',old,new)
    route('id===id)).filter(Boolean);','''id===id));
 const count=picked.filter(Boolean).length;
 const gap=p.picks.indexOf(null);
 const segments=picked.map(c=>c?c.x*16.42+','+c.y*8.96:'').join(' ').split('  ').map(x=>x.trim()).filter(Boolean);''')
    route('p.picks.includes(c.id)||p.picks.length>=m.answer.length','!p.picks.includes(c.id)&&count>=m.answer.length')
    route('Rode cirkels zijn gekozen haltes.', '''Klik opnieuw op een rode halte om die te vervangen.${gap>=0?' De volgende keuze komt op plek '+(gap+1)+'.':''}''')
    s=changes['q1.js']
    lines=s[s.index('<polyline points="${picked'):s.index('</svg>',s.index('<polyline points="${picked'))]
    route(lines,"${segments.map(line=>`"+lines.replace("${picked.map(c=>`${c.x*16.42},${c.y*8.96}`).join(' ')}","${line}")+"`).join('')}")
    route('''<div class="slot"><small>${i+1}</small><b>${esc(picked[i]?.name||'—')}</b></div>''','''<button type="button" class="slot ${gap===i?'gap':''}" ${picked[i]?`data-pick="${picked[i].id}" title="Halte ${i+1} vervangen"`:'disabled'}><small>${i+1}</small><b>${esc(picked[i]?.name||(gap===i?'Kies halte':'—'))}</b></button>''')
    route('${p.picks.length} / ${m.answer.length}', '${count} / ${m.answer.length}')
    route('controls(p.picks.length===m.answer.length)','controls(count===m.answer.length)')
    edit('game.js','function archive(p)', '''// YEAROS 1.9
function skipControl(f,p){
 if(!f)return '';
 const available=f.kind==='music'?p.music?.phase==='question':
   f.kind==='theory'?theory?.phase==='question':
   ['quiz','code','bracelets'].includes(f.kind)&&!p.solved.includes(f.id);
 return available?'<div class="skip-line"><button type="button" data-action="assist" title="Overslaan en goed rekenen" aria-label="Overslaan en goed rekenen">»</button></div>':'';
}
function assist(f,p){
 if(!skipControl(f,p))return;
 const time=f.kind==='theory'?theoryRemaining():0;
 if(!confirm('Deze vraag overslaan en goed rekenen?'))return;
 if(f.kind==='theory')answerTheory(THEORY_QUESTIONS[theory.index].answer,Math.max(0.01,time));
 else if(f.kind==='music')musicReview(true);
 else finishFile(f);
}
function changeStop(p,id){
 const i=p.picks.indexOf(id),gap=p.picks.indexOf(null);
 if(i>=0)p.picks[i]=null;
 else if(gap>=0)p.picks[gap]=id;
 else if(p.picks.length<q.main.answer.length)p.picks.push(id);
}
function archive(p)''')
    edit('game.js','${archiveInvaders(p,f)}','${archiveInvaders(p,f)}${skipControl(f,p)}')
    edit('game.js','if(d.pick){',"""if(d.action==='assist'){assist(f,p);return;}
if(d.pick&&q.id==='q1'){
 const scroller=$('.middle-scroll'),x=scroller?.scrollLeft||0;
 changeStop(p,d.pick);message='';render();
 if(scroller)$('.middle-scroll').scrollLeft=x;
 return;
}
if(d.pick){""")
    edit('game.js',"case 'undo':p.picks.pop();","case 'undo':while(p.picks.at(-1)===null)p.picks.pop();p.picks.pop();")
    edit('theory.js','function answerTheory(selected){','function answerTheory(selected,atClick){')
    edit('theory.js','[theory.index],remaining=theoryRemaining();','[theory.index],remaining=atClick??theoryRemaining();')
    edit('q4.js','<button class="quiet" data-action="music-skip">Nummer overslaan →</button>','')
    edit('q4.js'," if(action==='music-skip'){musicReview(false);return;}",'')
    edit('q4.js',' Je mag een nummer overslaan.','')
    s=read('album.js')
    edit('album.js',s[s.index('function archivePhotoEntries()'):s.index('async function openAlbum')],"""function makeAlbumItems(rows){
 return rows.filter(r=>r.folder==='finale')
  .sort((a,b)=>albumNameSort.compare(a.name,b.name)||albumNameSort.compare(a.src,b.src))
  .map(r=>({src:r.src,caption:r.name}));
}
""")
    edit('album.js',' of in de archiefmappen','')
    changes['style.css']=read('style.css')+"""
.skip-line{display:flex;justify-content:flex-end;margin-top:8px}
.skip-line button{font:18px/1 system-ui;background:transparent;color:inherit;opacity:.48;padding:4px;width:32px;height:30px;border:0;cursor:pointer}
.skip-line button:hover,.skip-line button:focus-visible{opacity:1;text-decoration:underline}
.q1-slots button.slot{font:inherit;color:inherit;cursor:pointer}
.q1-slots button.slot:disabled{cursor:default;opacity:.75}
.q1-slots button.slot.gap,.q1-slots button.slot:enabled:hover{outline:2px dashed currentColor;outline-offset:-3px}
.legend-pin.visited{border-color:#a63326}
"""
    if (root/'app.py').exists() and "for folder in ('q1', 'q2', 'q3', 'q4', 'finale'):" in read('app.py'):
        edit('app.py',"for folder in ('q1', 'q2', 'q3', 'q4', 'finale'):","for folder in ('finale',):")
if not (root/'game.js').exists():
    raise SystemExit("Zet update_yearos.py naast index.html en game.js.")
if '// YEAROS 1.9' not in read('game.js'):
    patch()
if 'album-index.json' in read('album.js'):
    folder=root/'assets/photos/finale'
    rows=[]
    for f in sorted(folder.rglob('*')):
        if f.is_file() and f.suffix.lower() in {'.jpg','.jpeg','.png','.webp','.gif','.avif','.bmp'} and not any(p.startswith('.') for p in f.relative_to(folder).parts):
            rows.append(dict(folder='finale',src=f.relative_to(root).as_posix(),name=f.stem))
    changes['assets/photos/album-index.json']=json.dumps(rows,ensure_ascii=False,indent=2)
    print(len(rows),'albumfoto’s gevonden.')
if changes:
    backup=Path(tempfile.mkdtemp(prefix='yearos-backup-'))
    print('Reservekopie:',backup)
    for name in changes:
        if (root/name).exists():
            (backup/name).parent.mkdir(parents=True,exist_ok=True)
            shutil.copy2(root/name,backup/name)
    for name,s in changes.items():
        (root/name).write_text(s,encoding='utf-8')
print('YEAROS 1.9 is klaar.')
