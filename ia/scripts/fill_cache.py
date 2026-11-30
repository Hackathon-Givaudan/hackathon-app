"""Remplit data/cache_modele.json avec les réponses du vrai modèle (ADR 0015). Jamais à la main.

Depuis ia/, le modèle allumé :  python -m scripts.fill_cache
Pour compter sans rien appeler :  python -m scripts.fill_cache --compte
Pour tout redemander au modèle :  python -m scripts.fill_cache --tout

Le cache doit couvrir les textes que le service envoie vraiment au modèle :
- chaque phrase de data/phrases_demo.json, dite seule pendant la séance ;
- le brief que le front compose quand la séance est finie, pour chaque suite de phrases
  qu'une marque peut cliquer : une ouverture ou un produit, puis ce que le guide demande encore.
Le fichier est réécrit en entier à chaque lancement. Une lecture déjà dans le fichier sous la même clé
(même modèle, même prompt, même référentiel, même texte) est reprise sans rappeler le modèle, sauf avec --tout.
"""

import hashlib
import json
import sys
from datetime import date

from app import llm, session
from app.references import DATA_DIR, all_tags

PHRASES = json.loads((DATA_DIR / "phrases_demo.json").read_text(encoding="utf-8"))
# La question que le guide pose encore, et les phrases qui y répondent
STEPS = {"usage": "produit", "ambiance": "moment", "emotion": "emotion"}
# Les mots du front pour chaque sorte d'idée, dans son ordre : web/src/journey/SessionStep.tsx
KINDS = {"usage": "Produit", "ambiance": "Ambiance", "emotion": "Émotion", "sensation": "Sensation"}
ATTEMPTS = 3


def brief_text(heard: list[dict]) -> str:
    """Le brief tel que le front le compose : « Produit : bougie. Ambiance : bord de mer. »"""
    parts = []
    for kind, word in KINDS.items():
        labels = [idea["label"] for idea in heard if idea["kind"] == kind]
        if labels:
            parts.append(f"{word} : {', '.join(labels)}.")
    return " ".join(parts)


def briefs(universe: str) -> list[str]:
    """Les briefs que les phrases de la démo peuvent composer, sans doublon.

    L'écran propose, à chaque question du guide, les phrases qui y répondent. Si la marque a commencé
    un parcours de démo, il propose aussi la suite de ce parcours (web/src/shared/demo.ts).
    """
    phrases = PHRASES[universe]
    found: list[str] = []

    def follow(said: list[str], heard: list[dict]) -> None:
        turn = session.next_turn(universe, said[-1], heard)
        if turn["done"]:
            text = brief_text(turn["heard"])
            if text not in found:
                found.append(text)
            return
        # Une séance ne dure pas plus de quatre phrases
        if len(said) == 4:
            return
        missing = next(kind for kind, _ in session.QUESTIONS[universe] if not session.known(turn["heard"], kind))
        rest = [text for path in phrases["parcours"] if said[0] == path[0] for text in path]
        for answer in dict.fromkeys(rest + phrases[STEPS[missing]]):
            if answer not in said:
                follow(said + [answer], turn["heard"])

    for start in phrases["ouvertures"] + phrases["produit"]:
        follow([start], [])
    return found


def read(universe: str, texts: list[str], readings: dict, missed: list[str], known: dict | None = None) -> None:
    """Demande au modèle chaque texte, et garde sa réponse sous la clé que le service calculera.
    `known` : les lectures du fichier précédent, à reprendre telles quelles."""
    tags = all_tags(universe)
    for text in texts:
        chosen = (known or {}).get(llm.cache_key(text, tags))
        for _ in range(ATTEMPTS):
            if chosen is not None:
                break
            chosen = llm.ask_model(text, tags)
        if chosen is None:  # rien d'exploitable : l'entrée ne s'écrit pas, le service passera par les mots écrits
            missed.append(text)
            continue
        key = llm.cache_key(text, tags)
        readings[key] = {"univers": universe, "texte": text, "etiquettes": chosen}
        llm.CACHE[key] = chosen
        print(f"{universe:6} {text[:70]:70} {', '.join(chosen) or '(pas un projet)'}", flush=True)


def render(cache: dict) -> str:
    """Le fichier tel que Prettier l'écrirait : une liste d'étiquettes tient sur une ligne jusqu'à 80 caractères."""

    def text(value) -> str:
        return json.dumps(value, ensure_ascii=False)

    def tags_line(tags: list[str]) -> str:
        inline = f'      "etiquettes": [{", ".join(map(text, tags))}]'
        if len(inline) <= 80:
            return inline
        return '      "etiquettes": [\n' + ",\n".join(f"        {text(tag)}" for tag in tags) + "\n      ]"

    readings = ",\n".join(
        f'    {text(key)}: {{\n      "univers": {text(reading["univers"])},\n'
        f'      "texte": {text(reading["texte"])},\n{tags_line(reading["etiquettes"])}\n    }}'
        for key, reading in cache["lectures"].items()
    )
    head = "".join(f'  "{name}": {text(cache[name])},\n' for name in ("modele", "prompt", "genere_le"))
    return f'{{\n{head}  "lectures": {{\n{readings}\n  }}\n}}\n'


def main() -> None:
    count_only = "--compte" in sys.argv
    readings: dict = {}
    missed: list[str] = []
    known = {} if "--tout" in sys.argv else dict(llm.CACHE)
    llm.CACHE.clear()  # le nouveau fichier ne garde que les textes encore utiles

    for universe, phrases in PHRASES.items():
        said = [text for step in ("ouvertures", "produit", "moment", "emotion") for text in phrases[step]]
        if count_only:
            print(f"{universe} : {len(said)} phrases, {len(briefs(universe))} briefs au plus (comptés sans modèle)")
            continue
        read(universe, said, readings, missed, known)
        # Les briefs se composent avec ce que le guide entend en production : les phrases sont déjà en cache
        read(universe, briefs(universe), readings, missed, known)
    if count_only:
        return

    cache = {
        "modele": llm.AI_MODEL,
        "prompt": hashlib.sha256(llm.PROMPT.encode()).hexdigest()[:12],
        "genere_le": date.today().isoformat(),
        "lectures": dict(sorted(readings.items(), key=lambda item: (item[1]["univers"], item[1]["texte"]))),
    }
    (DATA_DIR / "cache_modele.json").write_text(render(cache), encoding="utf-8")
    print(f"\n{len(readings)} lectures écrites, {len(missed)} sans réponse exploitable")
    for text in missed:
        print(f"  sans réponse : {text}")


if __name__ == "__main__":
    main()
