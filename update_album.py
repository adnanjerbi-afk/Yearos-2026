"""Herstel en vernieuw het fotoalbum van YEAROS 2026.

Plaats naast index.html in de map die je gebruikt voor GitHub Pages.
Voer uit: py update_album.py
Herhaal dit na het toevoegen, verwijderen of hernoemen van foto's.

Foto's blijven onaangeroerd. Alleen het album, de fotolijst en de
verwijzing naar album.js worden bijgewerkt.
"""
from pathlib import Path
import hashlib
import json
import re
import shutil
import tempfile

ROOT = Path(__file__).resolve().parent
EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp", ".gif", ".avif", ".bmp", ".jfif"}
FOTO_MAP = ROOT / "assets" / "photos" / "finale"
INDEX = ROOT / "assets" / "photos" / "album-index.json"

ALBUM_ITEMS = r"""function makeAlbumItems(rows){
 // Alleen echte paden naar finale-foto's; geen verwijzingen naar archieven.
 const seen=new Set(),items=[];
 for(const row of rows){
  if(typeof row?.src!=='string')continue;
  const src=row.src;
  const parts=src.split('/');
  if(parts.length<4||parts[0]!=='assets'||parts[1]!=='photos'||
     parts[2].toLowerCase()!=='finale'||
     parts.some(part=>!part||part==='.'||part==='..'||part.startsWith('.')))continue;
  const filename=parts.at(-1);
  if(!/\.(?:jpe?g|png|webp|gif|avif|bmp|jfif)$/i.test(filename)||seen.has(src))continue;
  seen.add(src);
  // Bestandsnaam zonder extensie, inclusief eventuele nummering.
  items.push({src,caption:filename.replace(/\.[^.]+$/,'')});
 }
 return items.sort((a,b)=>albumNameSort.compare(a.caption,b.caption)||
                         albumNameSort.compare(a.src,b.src));
}
"""


def natural_key(name):
    return tuple((1, int(part)) if part.isdigit() else (0, part.casefold())
                 for part in re.split(r"([0-9]+)", name))


def main():
    if not (ROOT / "index.html").is_file() or not (ROOT / "album.js").is_file():
        raise SystemExit("Plaats update_album.py naast index.html en album.js.")
    if not FOTO_MAP.is_dir():
        raise SystemExit("Map niet gevonden: " + str(FOTO_MAP) +
                         "\nControleer of je in de juiste YEAROS-map zit. Niets gewijzigd.")

    # Lees de werkelijke namen op schijf, ook bij hoofdletterverschillen op Windows.
    parents = [p for p in FOTO_MAP.parent.iterdir()
               if p.is_dir() and p.name.casefold() == "finale"]
    if len(parents) != 1:
        raise SystemExit("Gebruik precies één map 'finale' in assets/photos.")
    finale = parents[0]
    rows = []
    skipped = []
    for path in finale.rglob("*"):
        if (not path.is_file() or path.suffix.casefold() not in EXTENSIONS
                or any(p.startswith(".") for p in path.relative_to(finale).parts)):
            continue
        if path.is_symlink() or path.stat().st_size == 0:
            skipped.append(path.name)
            continue
        rows.append({"folder": "finale",
                     "src": path.relative_to(ROOT).as_posix(),
                     "name": path.stem})
    rows.sort(key=lambda row: (natural_key(row["name"]), row["src"].casefold(), row["src"]))
    manifest = json.dumps(rows, ensure_ascii=False, indent=2) + "\n"

    album_path = ROOT / "album.js"
    html_path = ROOT / "index.html"
    album = album_path.read_bytes().decode("utf-8")
    html = html_path.read_bytes().decode("utf-8")

    # Werkt voor zowel het oude album (met archieven) als het vernieuwde album.
    section = re.compile(r"(?:function archivePhotoEntries\(\)|function makeAlbumItems\(rows\))\s*\{.*?(?=async function openAlbum\(\))", re.S)
    matches = list(section.finditer(album))
    if len(matches) != 1:
        raise SystemExit("Onbekende albumversie. Niets gewijzigd. Stuur album.js mee.")
    album = section.sub(lambda _: ALBUM_ITEMS, album, count=1)
    album = album.replace(" of in de archiefmappen", "")

    # Laat het lokale Python-album dynamisch werken. Op GitHub Pages is een
    # nieuw versienummer in de URL voldoende om oude fotolijsten te vermijden.
    fetch_pattern = re.compile(r"""fetch\(\s*(['"])(?:/api/album|\.?/?assets/photos/album-index\.json(?:\?[^'"]*)?)\1\s*,\s*\{\s*cache\s*:\s*['"]no-store['"]\s*\}\s*\)""")
    fetches = list(fetch_pattern.finditer(album))
    if len(fetches) != 1:
        raise SystemExit("Onbekende manier waarop het album wordt geladen. Niets gewijzigd. Stuur album.js mee.")
    uses_api = "/api/album" in fetches[0].group(0) and (ROOT / "app.py").is_file()
    if uses_api:
        fetch = "fetch('/api/album',{cache:'no-store'})"
    else:
        version = hashlib.sha256(manifest.encode("utf-8")).hexdigest()[:12]
        fetch = "fetch('./assets/photos/album-index.json?v=" + version + "',{cache:'no-store'})"
        album = album.replace("Start YEAROS via <code>py app.py</code> en probeer het opnieuw.",
                              "Vernieuw de pagina of controleer of album-index.json is gepubliceerd.")
    album = fetch_pattern.sub(lambda _: fetch, album, count=1)

    # Voorkom dat een browser nog de oude album.js gebruikt.
    script_version = hashlib.sha256(album.encode("utf-8")).hexdigest()[:12]
    script_pattern = re.compile(r"""(\bsrc\s*=\s*)(['"])(\.?/?album\.js)(?:\?[^'"]*)?\2""")
    if len(list(script_pattern.finditer(html))) != 1:
        raise SystemExit("album.js niet eenduidig gevonden in index.html. Niets gewijzigd.")
    html = script_pattern.sub(lambda m: m[1]+m[2]+m[3]+"?v="+script_version+m[2], html, count=1)

    changes = {album_path: album.encode("utf-8"),
               html_path: html.encode("utf-8"),
               INDEX: manifest.encode("utf-8")}
    changes = {path: data for path, data in changes.items()
               if not path.exists() or path.read_bytes() != data}
    if changes:
        backup = Path(tempfile.mkdtemp(prefix="yearos-album-backup-"))
        for path in changes:
            if path.exists():
                target = backup / path.relative_to(ROOT)
                target.parent.mkdir(parents=True, exist_ok=True)
                shutil.copy2(path, target)
        for path, data in changes.items():
            path.write_bytes(data)
            print("Bijgewerkt:", path.relative_to(ROOT))
        print("Reservekopie:", backup)
    else:
        print("Het album was al actueel.")

    print(f"\n{len(rows)} foto's gevonden in {finale.relative_to(ROOT)}.")
    for row in rows:
        print(" -", row["name"])
    if skipped:
        print("Lege bestanden of symbolische links overgeslagen:", ", ".join(skipped))
    if not rows:
        print("De fotomap bevat geen ondersteunde afbeeldingen. Het album zal leeg zijn.")
    if uses_api:
        print("Lokaal album: de Python-server blijft de fotomap automatisch uitlezen.")
    else:
        print("Upload of push de gewijzigde bestanden EN de foto's in finale naar GitHub Pages.")
    print("Klaar. De archieven en de overige spelonderdelen zijn niet gewijzigd.")


if __name__ == "__main__":
    main()
