"""Des envies aux notes.

Tout est déterministe, sauf pick_tags qui interroge le modèle.
Aucune note n'est inventée : tout vient des fichiers de data/.
"""

import re

from .llm import Source, pick_tags
from .references import REFERENCES, Reference, all_tags, slug

MAX_NOTES = 6

# Ce qui refuse le mot qui suit : « pas une bougie », « sans sucre », « ni vanille »
NEGATIONS = {"pas", "sans", "ni", "jamais", "aucun", "aucune"}
# Les petits mots qui s'intercalent entre la négation et ce qu'elle refuse : « pas une », « pas de », « pas trop »
FILLERS = {"un", "une", "de", "d", "du", "des", "le", "la", "les", "l", "trop", "tres", "si", "aucun", "aucune"}
# Avec une majuscule devant un autre mot à majuscule, ces mots ouvrent un nom : « Maison Vasseur », « Atelier Nori »
NAME_OPENERS = {"Maison", "Atelier", "Jardin", "Boutique", "Hôtel", "Villa", "Domaine", "Chalet"}
# Un mot courant pour ce que le référentiel nomme autrement. Le plus long d'abord.
SYNONYMS = {"parfum": {"baume parfumé": "parfum solide", "baume": "parfum solide"}, "arome": {}}


def spelled(text: str) -> str:
    """Comme slug, mais garde les accents : « glace » (le produit) n'est pas « glacé » (la sensation)."""
    return re.sub(r"\W+", "-", text.lower()).strip("-")


def mentions(wishes: str, tag: str, normalise=slug) -> bool:
    """L'étiquette figure-t-elle telle quelle dans les envies ? « été » oui, « spray d'ambiance » non pour « ambiance »."""
    return f"-{normalise(tag)}-" in f"-{normalise(wishes)}-"


def affirmed(wishes: str) -> str:
    """Ce que la marque dit vouloir : son texte, sans le mot qu'une négation refuse, ni le mot qui ouvre un nom.

    « Pas une bougie, un savon » garde le savon. « Maison Vasseur lance un parfum » n'a pas parlé de sa maison.
    Une négation ne franchit pas la ponctuation, et « pas seulement une bougie » ne refuse pas la bougie.
    """
    words = re.findall(r"\w+|[^\w\s]", wishes)
    dropped = set()
    for place, word in enumerate(words):
        if slug(word) in NEGATIONS:
            # Le premier vrai mot après la négation : on saute les apostrophes et les petits mots
            after = next(
                (at for at in range(place + 1, len(words)) if words[at] not in "'’" and slug(words[at]) not in FILLERS),
                None,
            )
            if after is not None and words[after][0].isalnum():
                dropped.add(after)
        following = words[place + 1] if place + 1 < len(words) else ""
        if word in NAME_OPENERS and following[:1].isupper():
            dropped.add(place)
    return " ".join(word for place, word in enumerate(words) if place not in dropped)


def written_tags(universe: str, wishes: str) -> list[str]:
    """Étiquettes du référentiel que la marque a écrites telles quelles dans ses envies, sans ce qu'elle refuse."""
    tags = all_tags(universe)
    wishes = affirmed(wishes)
    exact = [tag for tag in tags if mentions(wishes, tag, spelled)]
    # Sans les accents (« ete »), sauf si l'orthographe exacte a déjà tranché
    loose = [tag for tag in tags if mentions(wishes, tag) and slug(tag) not in {slug(kept) for kept in exact}]
    # « un baume » : la marque nomme un produit que le référentiel appelle « parfum solide »
    named = [tag for word, tag in SYNONYMS[universe].items() if mentions(wishes, word, spelled)]
    found = exact + loose + [tag for tag in dict.fromkeys(named) if tag not in exact + loose]
    # « boisson » s'efface devant « boisson protéinée » : la formulation la plus longue l'emporte
    return [tag for tag in found if not any(tag != other and mentions(other, tag) for other in found)]


def variant(label: str, other: str) -> bool:
    """« menthe » et « menthe verte » sont la même matière sous deux formes : un nom commence par l'autre.
    « baie rose » n'est pas une variante de « rose »."""
    short, long = sorted((slug(label), slug(other)), key=len)
    return long.startswith(f"{short}-")


def find_tags(universe: str, wishes: str) -> tuple[list[str], Source]:
    """Étiquettes qui correspondent aux envies : les mots de la marque, puis ce que le modèle ajoute.
    Avec elles, d'où vient la lecture du modèle."""
    written = written_tags(universe, wishes)
    chosen, source = pick_tags(wishes, all_tags(universe))
    if chosen is None:  # le modèle n'a rien dit d'exploitable
        return written, source
    if not chosen:  # son verdict : ce texte ne décrit aucun projet
        return [], source
    # Les mots écrits par la marque restent ; le modèle ajoute ce qu'elle a dit autrement, jamais ce qu'elle a refusé
    wanted = affirmed(wishes)
    refused = [tag for tag in chosen if mentions(wishes, tag) and not mentions(wanted, tag)]
    return written + [tag for tag in chosen if tag not in written + refused], source


def propose_notes(universe: str, wishes: str) -> tuple[list[dict], Source]:
    """Geste 1 : propose jusqu'à 6 notes, chacune avec l'étiquette qui la justifie, et la source de la lecture."""
    references = REFERENCES[universe]
    tags, source = find_tags(universe, wishes)

    def rarity(tag: str) -> float:
        """Une étiquette rare départage mieux : « bord de mer » (2 références) pèse plus que « bougie » (11)."""
        return 1 / sum(tag in reference.tags for reference in references)

    def shared(reference: Reference) -> list[str]:
        """Étiquettes voulues que la référence porte, la plus rare d'abord."""
        return sorted((tag for tag in tags if tag in reference.tags), key=rarity, reverse=True)

    def reason(reference: Reference) -> str:
        """Une ambiance ou une émotion s'évoque ; un produit, on dit seulement qu'il convient."""
        evoked = [tag for tag in shared(reference) if tag not in reference.uses]
        return f"Évoque « {evoked[0]} »" if evoked else f"Convient pour : {shared(reference)[0]}"

    def score(reference: Reference) -> float:
        """L'usage compte moitié moins : il dit où ira la création, pas ce qu'elle doit évoquer."""
        return sum(rarity(tag) / (2 if tag in reference.uses else 1) for tag in shared(reference))

    # Le produit demandé : celui que la marque a écrit, sinon celui que le modèle a compris
    all_uses = {use for reference in references for use in reference.uses}
    written = written_tags(universe, wishes)
    named = {tag for tag in written if tag in all_uses} or {tag for tag in tags if tag in all_uses}

    def suits(reference: Reference) -> bool:
        """La référence est-elle faite pour le produit demandé ?"""
        return bool(named & set(reference.uses))

    def evokes(reference: Reference) -> bool:
        """La référence porte-t-elle une envie de la marque, en plus du produit ?"""
        return any(tag not in reference.uses for tag in shared(reference))

    # Les références proches de la meilleure (au moins la moitié de son score), trois au plus
    ranked = sorted(references, key=score, reverse=True)
    close = [reference for reference in ranked[:3] if score(reference) and score(reference) >= score(ranked[0]) / 2]
    # Le produit départage : la meilleure référence faite pour lui ouvre la liste si elle évoque aussi une envie
    made = sorted(filter(suits, references), key=score, reverse=True)[:1]
    if made and evokes(made[0]):
        close = (made + [reference for reference in close if reference not in made])[:3]

    # Une note de chaque référence à tour de rôle : deux envies différentes reçoivent chacune leurs notes.
    # Une note déjà dans le kit, ou sa variante, laisse sa place à la suivante
    notes: list[dict] = []
    for rank in range(MAX_NOTES):
        for reference in close:
            if rank >= len(reference.notes) or len(notes) == MAX_NOTES:
                continue
            label = reference.notes[rank]
            if any(slug(label) == note["id"] or variant(label, note["label"]) for note in notes):
                continue
            notes.append(
                {
                    "id": slug(label),
                    "label": label,
                    "family": reference.family,
                    "reason": reason(reference),
                }
            )
    return notes, source
