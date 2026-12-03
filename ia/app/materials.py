"""La fiche matière d'une note, pour un univers : origine, obtention, tenue, accords.

Les fiches viennent du travail d'Ali (équipe Data, data/notes_atelier.json). On n'affiche
que ce qui est confirmé par une source : un fait déduit ou vide reste hors de la fiche.
"""

import json
import re

from .references import DATA_DIR, slug

TIERS = {"tete": "Tête", "coeur": "Cœur", "fond": "Fond"}
# Le champ « usage » d'une fiche dit pour quel univers elle est écrite
USAGES = {"parfum": ("parfum", "les_deux"), "arome": ("arome", "les_deux")}
# Ce qu'une fiche ne dit que d'un parfum : la famille olfactive, l'étage et la tenue
PERFUME_ONLY = ("family", "tier", "hold")


def note_id(name: str) -> str:
    """« Sel marin (accord) » devient « sel-marin » : la précision entre parenthèses ne fait pas l'identifiant."""
    return slug(re.sub(r"\s*\(.*?\)", "", name))


# Une note de nos références qui porte un autre nom que sa fiche : la Data les déclare « même matière »
# dans data/axes_notes.csv. « menthe » y est aussi, vers la menthe poivrée, sans être reprise ici. Le Product
# a tranché pour l'arôme DEMO-A-006 seulement : sa menthe est la menthe verte, et la référence la nomme ainsi
# (#195). La menthe de la référence de parfum DEMO-F-018 n'est pas concernée par cette décision.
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


def sheet(note: dict, names: dict[str, str], universe: str) -> dict:
    """Une note d'Ali devient une fiche, avec nos identifiants et sans champ vide.
    `names` : les matières du même univers, pour « va bien avec ». Pour un arôme, rien de ce qui ne décrit qu'un parfum."""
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
    left_out = PERFUME_ONLY if universe == "arome" else ()
    return {key: value for key, value in found.items() if value not in ("", None, []) and key not in left_out}


def load() -> dict[str, dict[str, dict]]:
    """Les fiches de chaque univers : une fiche n'y entre que si son usage le couvre."""
    notes = json.loads((DATA_DIR / "notes_atelier.json").read_text(encoding="utf-8"))["notes"]
    sheets = {}
    for universe, usages in USAGES.items():
        written = [note for note in notes if note["usage"] in usages]
        names = {note["id"]: note["nom_fr"] for note in written}
        found = {note_id(note["nom_fr"]): sheet(note, names, universe) for note in written}
        sheets[universe] = found | {other: found[same] for other, same in SAME_MATERIAL.items() if same in found}
    return sheets


SHEETS = load()


def find(wanted: str, universe: str) -> dict | None:
    """La fiche d'une note pour cet univers, ou rien si elle n'est pas documentée pour lui."""
    return SHEETS[universe].get(wanted)
