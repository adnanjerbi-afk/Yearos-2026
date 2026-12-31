"""Tekstupdate voor YEAROS 2026 (v1.7–v1.9 en de GitHub Pages-export).

Plaats dit bestand naast index.html en voer uit: py update_teksten.py
Het script verandert alleen de opgegeven teksten, bewaart reservekopieën
en kan veilig opnieuw worden uitgevoerd.
"""
from pathlib import Path
import re
import shutil
import tempfile

ROOT = Path(__file__).resolve().parent

VERVANGINGEN = {
    "game.js": [
        (
            "Vier kwartalen. Vier werelden. Eén jaar vol herinneringen, rare beslissingen en onnodige voorwerpen. Herstel de vier hoofddossiers in willekeurige volgorde.",
            "Welkom bij de verloren dossiers! Een jaar vol herinneringen verstopt in vier hoofddossiers. Hoe goed kennen jullie Ad? Beantwoord de vragen, los de puzzles op en het resultaat zal voor zich spreken. Succes!",
        ),
        (
            "De hoofdpuzzel is altijd toegankelijk. Dossiers kunnen hints of nutteloze spullen opleveren.",
            "De hoofdpuzzel is altijd toegankelijk. Dossiers kunnen hints opleveren.",
        ),
    ],
    "data/quarters.js": [
        (
            "Het reisverslag van de Ring is in stukken gescheurd. Reconstrueer Frodo’s tocht naar Mount Doom. Zes herinneringen uit januari, februari en maart bevatten aanwijzingen; sommige voorwerpen zijn volstrekt nutteloos.",
            "Het reisverslag van de Ring is in stukken gescheurd. Reconstrueer Frodo’s tocht naar Mount Doom. Zes herinneringen uit januari, februari en maart bevatten aanwijzingen.",
        ),
        ("Oost: de onmogelijke wandeling", "Lekker wandelen door Oost."),
        ("Koning Willem-Alexander", "Koning Willem-Adlexander"),
    ],
}


def main():
    bestanden = [*VERVANGINGEN, "index.html"]
    ontbrekend = [naam for naam in bestanden if not (ROOT / naam).is_file()]
    if ontbrekend:
        raise SystemExit(
            "Plaats update_teksten.py naast index.html in de YEAROS-map. "
            + "Ontbrekend: " + ", ".join(ontbrekend)
        )

    origineel = {naam: (ROOT / naam).read_bytes() for naam in bestanden}
    gewijzigd = dict(origineel)
    fouten = []

    for naam, paren in VERVANGINGEN.items():
        for oud, nieuw in paren:
            a, b = oud.encode("utf-8"), nieuw.encode("utf-8")
            inhoud = gewijzigd[naam]
            if inhoud.count(a) == 1 and b not in inhoud:
                gewijzigd[naam] = inhoud.replace(a, b, 1)
            elif a not in inhoud and inhoud.count(b) == 1:
                continue  # Al aangepast.
            else:
                fouten.append(f"{naam}: {oud[:75]}")

    # Alleen het zichtbare versienummer in het YEAROS-logo verwijderen.
    # Laat het jaartal 2026 en de rest van de HTML intact.
    naam = "index.html"
    inhoud = gewijzigd[naam]
    patroon = rb'(<span>YEAROS\s*<small>2026)\s*/\s*v\d+(?:\.\d+)+(\s*</small>)'
    if re.search(patroon, inhoud):
        gewijzigd[naam] = re.sub(patroon, rb'\g<1>\g<2>', inhoud, count=1)
    elif not re.search(rb'<span>YEAROS\s*<small>2026\s*</small>', inhoud):
        # Ondersteunt ook de kortere zichtbare versieaanduiding.
        kort = rb'(YEAROS\s*//)\s*v\d+(?:\.\d+)+(?=\s*<)'
        if re.search(kort, inhoud, re.IGNORECASE):
            gewijzigd[naam] = re.sub(kort, b'YEAROS', inhoud, count=1, flags=re.IGNORECASE)
        elif not re.search(rb'\bYEAROS\s*<', inhoud, re.IGNORECASE):
            fouten.append("index.html: versienummer niet herkend")

    if fouten:
        print("Geen bestanden gewijzigd. Deze teksten wijken af:")
        for fout in fouten:
            print(" - " + fout)
        raise SystemExit(1)

    wijzigingen = [naam for naam in bestanden if gewijzigd[naam] != origineel[naam]]
    if not wijzigingen:
        print("Alle tekstwijzigingen zijn al toegepast.")
        return

    reserve = Path(tempfile.mkdtemp(prefix="yearos-teksten-backup-"))
    for naam in wijzigingen:
        doel = reserve / naam
        doel.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(ROOT / naam, doel)
    for naam in wijzigingen:
        (ROOT / naam).write_bytes(gewijzigd[naam])
        print("Bijgewerkt:", naam)
    print("Reservekopie:", reserve)
    print("Klaar! De foto's, vormgeving en spelmechanieken zijn ongewijzigd.")


if __name__ == "__main__":
    main()
