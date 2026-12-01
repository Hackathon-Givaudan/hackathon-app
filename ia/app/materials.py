"""La fiche matière d'une note : origine, obtention, tenue, accords.

Les fiches viennent du travail d'Ali (équipe Data, data/notes_atelier.json). On n'affiche
que ce qui est confirmé par une source : un fait déduit ou vide reste hors de la fiche.
"""

import json
import re

from .references import DATA_DIR, slug

TIERS = {"tete": "Tête", "coeur": "Cœur", "fond": "Fond"}


def note_id(name: str) -> str:
    """« Sel marin (accord) » devient « sel-marin » : la précision entre parenthèses ne fait pas l'identifiant."""
    return slug(re.sub(r"\s*\(.*?\)", "", name))


# Une note de nos références qui porte un autre nom que sa fiche : la Data les déclare « même matière »
# dans data/axes_notes.csv. « menthe » y est aussi, vers la menthe poivrée : elle attend la confirmation
# du Product, la menthe d'un arôme pouvant être la menthe verte.
SAME_MATERIAL = {
    "coco": "noix-de-coco",
    "mousse": "mousse-de-chene",
    "musc": "musc-blanc",
    "sauge": "sauge-sclaree",
}


def confirmed(note: dict, field: str) -> bool:
    return note.get(f"{field}_statut", "").startswith("confirm")


def origin(note: dict) -> str | None:
    """Un lieu confirmé par la source, ou ce que la Data dit d'un accord : il n'a pas d'origine géographique."""
    status = note.get("origine_statut", "")
    return note.get("origine") if status.startswith(("confirm", "accord")) else None


def sheet(note: dict, names: dict[str, str]) -> dict:
    """Une note d'Ali devient une fiche, avec nos identifiants et sans champ vide."""
    found = {
        "noteId": note_id(note["nom_fr"]),
        "name": note["nom_fr"],
        "family": note.get("famille_nom"),
        "tier": TIERS.get(note.get("etage")),
        "description": note.get("description_client"),
        "material": note.get("matiere"),
        "origin": origin(note),
        "obtained": note.get("obtention"),
        "hold": note.get("tenue") if confirmed(note, "tenue") else None,
        "pairsWith": [names[other] for other in note.get("accords", []) if other in names],
        "vigilance": note.get("vigilance"),
        # Une même page documente parfois l'origine et l'obtention : elle n'est citée qu'une fois
        "sources": list(dict.fromkeys(filter(None, (note.get("source_origine"), note.get("source_obtention"))))),
    }
    return {key: value for key, value in found.items() if value not in ("", None, [])}


def load() -> dict[str, dict]:
    notes = json.loads((DATA_DIR / "notes_atelier.json").read_text(encoding="utf-8"))["notes"]
    names = {note["id"]: note["nom_fr"] for note in notes}
    sheets = {note_id(note["nom_fr"]): sheet(note, names) for note in notes}
    return sheets | {other: sheets[same] for other, same in SAME_MATERIAL.items()}


SHEETS = load()


def find(wanted: str) -> dict | None:
    return SHEETS.get(wanted)
