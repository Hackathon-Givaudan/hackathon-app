"""Ce que le modèle change vraiment au parcours : à ce que le guide entend, puis au kit.

Depuis ia/ :  python -m evaluation.model_value
Avec le modèle allumé, pour mesurer aussi des envies libres :  python -m evaluation.model_value --libre

Sans option, tout se lit dans le cache : aucun modèle n'est appelé.
"""

import json
import sys

from app import llm, notes, session
from app.references import DATA_DIR
from scripts import fill_cache


def heard(universe: str, said: str) -> list[str]:
    return [idea["label"] for idea in session.next_turn(universe, said, [])["heard"]]


def kit(universe: str, wishes: str) -> list[str]:
    return [note["label"] for note in notes.propose_notes(universe, wishes)[0]]


def without_model(function, *args):
    """Le même calcul, sans cache ni modèle : seuls les mots écrits par la marque comptent."""
    cache, url = llm.CACHE, llm.AI_BASE_URL
    llm.CACHE, llm.AI_BASE_URL = {}, ""
    try:
        return function(*args)
    finally:
        llm.CACHE, llm.AI_BASE_URL = cache, url


def count(texts: list[tuple[str, str]], function) -> int:
    return sum(function(universe, text) != without_model(function, universe, text) for universe, text in texts)


def main() -> None:
    said = [
        (universe, text)
        for universe, phrases in fill_cache.PHRASES.items()
        for step in ("ouvertures", "produit", "moment", "emotion")
        for text in phrases[step]
    ]
    briefs = [(universe, text) for universe in fill_cache.PHRASES for text in fill_cache.briefs(universe)]
    print("Les phrases de la démo, lues dans le cache")
    print(f"  ce que le guide entend change avec le modèle : {count(said, heard)} phrase(s) sur {len(said)}")
    print(f"  le kit change avec le modèle : {count(briefs, kit)} brief(s) sur {len(briefs)}")

    if "--libre" not in sys.argv:
        return
    cases = json.loads((DATA_DIR.parent / "evaluation" / "envies.json").read_text(encoding="utf-8"))
    free = [(case["universe"], case["wishes"]) for case in cases]
    llm.CACHE = {}
    print(f"Des envies libres, avec {llm.AI_MODEL} en direct")
    print(f"  ce que le guide entend change avec le modèle : {count(free, heard)} envie(s) sur {len(free)}")
    print(f"  le kit change, le texte envoyé d'un bloc : {count(free, kit)} envie(s) sur {len(free)}")
    nothing = [text for universe, text in free if kit(universe, text) and not without_model(kit, universe, text)]
    print(f"  aucune note sans le modèle, un kit avec lui : {len(nothing)}")
    for text in nothing:
        print(f"    {text}")


if __name__ == "__main__":
    main()
