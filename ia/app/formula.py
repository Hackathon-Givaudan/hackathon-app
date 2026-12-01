"""Des notes validées à une formule : la référence de la banque la plus proche, avec son explication.

Rien n'est inventé : la formule est une référence existante de data/, jamais du sur-mesure.
Tout est déterministe. Un rédacteur (le modèle) peut proposer l'explication, mais elle n'est gardée
que si elle ne cite aucune note absente de la formule ; sinon la phrase construite ici la remplace.
"""

import csv
from collections.abc import Callable

from .notes import mentions
from .references import DATA_DIR, REFERENCES, Reference, slug

# Reçoit les faits de la formule, renvoie une explication, ou None s'il ne répond pas
Writer = Callable[[dict], str | None]


def listed(labels: list[str]) -> str:
    """« sel marin, algue et bergamote »."""
    return labels[0] if len(labels) == 1 else f"{', '.join(labels[:-1])} et {labels[-1]}"


def shares(count: int) -> list[int]:
    """Parts entières et égales, dont la somme vaut 100. Illustratives : la banque ne donne pas de proportions."""
    return [100 // count + (1 if rank < 100 % count else 0) for rank in range(count)]


def kept_in(reference: Reference, note_ids: list[str]) -> list[str]:
    """Les notes de la référence que la marque a validées, ou écartées, selon la liste donnée."""
    return [label for label in reference.notes if slug(label) in note_ids]


def ranked(
    universe: str, wishes: str, note_ids: list[str], rejected_note_ids: list[str], loved_note_ids: list[str]
) -> list[Reference]:
    """Les références qui contiennent une note validée : celle à proposer, puis les autres, la plus proche d'abord.

    La plus proche contient le plus de notes validées, une note aimée comptant double d'une note qui laisse
    la marque neutre. À égalité, celle qui a le plus de notes aimées, puis celle dont l'usage est demandé.

    Si la plus proche contient une note écartée, la plus proche de celles qui n'en ont aucune ne passe devant
    que si la marque n'y perd rien de ce qu'elle préfère : autant de notes aimées, ou autant de notes validées
    quand la plus proche n'en a aucune d'aimée. La marque doit d'abord reconnaître son projet ; une note
    écartée se retire (décision du Product, 1er décembre).
    """

    def closeness(reference: Reference) -> tuple[int, int, int]:
        loved = len(kept_in(reference, loved_note_ids))
        return (
            len(kept_in(reference, note_ids)) + loved,
            loved,
            sum(mentions(wishes, use) for use in reference.uses),
        )

    found = sorted((ref for ref in REFERENCES[universe] if kept_in(ref, note_ids)), key=closeness, reverse=True)
    spared = next((ref for ref in found if not kept_in(ref, rejected_note_ids)), None)
    if spared is None or spared is found[0]:
        return found
    # Ce que la marque préfère dans la plus proche : ses notes aimées, sinon toutes ses notes validées
    preferred = loved_note_ids if kept_in(found[0], loved_note_ids) else note_ids
    if len(kept_in(spared, preferred)) < len(kept_in(found[0], preferred)):
        return found
    return [spared, *(ref for ref in found if ref is not spared)]


def nearby(
    universe: str, wishes: str, note_ids: list[str], rejected_note_ids: list[str], loved_note_ids: list[str]
) -> list[dict]:
    """Jusqu'à trois références proches, la proposée en premier, dans l'ordre de `ranked`.
    Après la proposée, une référence qui contient une note écartée n'est pas montrée."""
    found = ranked(universe, wishes, note_ids, rejected_note_ids, loved_note_ids)
    shown = [ref for place, ref in enumerate(found) if place == 0 or not kept_in(ref, rejected_note_ids)]
    return [
        {
            "id": reference.id,
            "name": reference.name,
            "family": reference.family,
            "shared": kept_in(reference, note_ids),
            "why": f"Contient {listed(kept_in(reference, note_ids))}.",
        }
        for reference in shown[:3]
    ]


def load_axes() -> dict[str, tuple[int, int]]:
    """La fraîcheur et la chaleur de chaque note de parfum, estimées par l'équipe Data (data/axes_notes.csv)."""
    with (DATA_DIR / "axes_notes.csv").open(encoding="utf-8") as file:
        return {row["note_id"]: (int(row["fraicheur"]), int(row["chaleur"])) for row in csv.DictReader(file)}


AXES = load_axes()


# À partir de 3 sur 5, une note est franchement fraîche, ou franchement chaude
MARKED = 3


def versions(
    universe: str,
    reference: Reference,
    rejected_note_ids: list[str] | None = None,
    neutral_note_ids: list[str] | None = None,
) -> list[dict]:
    """Les versions de la formule : plus fraîche, plus chaude. La règle est dans data/deux_versions.md.

    Chaque version met en avant deux notes de la formule : les plus fraîches, ou les plus chaudes.
    À égalité, l'ordre alphabétique de l'identifiant. Une version n'existe que si la formule a une note
    qui la porte : sans note chaude, pas de version « plus chaude ».

    Une note que la marque a écartée ne porte pas une version et n'est pas mise en avant : le parfumeur
    la retirera. Une note qui la laisse neutre non plus : elle la garde, elle ne la veut pas en avant.
    Pas de dosage : les proportions sont fixées par le parfumeur. Les arômes n'ont pas ces axes.
    """
    if universe != "parfum":
        return []
    rejected = set(rejected_note_ids or [])
    neutral = set(neutral_note_ids or [])
    # Décisions du Product du 1er décembre : ni une note écartée, ni une note neutre ne passe en avant
    notes = [label for label in reference.notes if slug(label) not in rejected | neutral]

    def axis_of(label: str, axis: int) -> int:
        return AXES.get(slug(label), (0, 0))[axis]

    def accent(axis: int) -> list[str]:
        return sorted(notes, key=lambda label: (-axis_of(label, axis), slug(label)))[:2]

    def marked(labels: list[str], axis: int) -> bool:
        return bool(labels) and axis_of(labels[0], axis) >= MARKED

    def lacks(axis: int, word: str) -> str:
        """« Cette formule n'a pas de note chaude », ou pourquoi aucune ne porte la version : écartée, ou neutre."""
        gone = [label for label in reference.notes if slug(label) in rejected | neutral and axis_of(label, axis) >= MARKED]
        if not gone:
            return f"Cette formule n'a pas de note {word}"
        one = len(gone) == 1
        if all(slug(label) in rejected for label in gone):
            left = "la note que vous avez écartée" if one else "les notes que vous avez écartées"
            return f"Sans {left} ({listed(gone)}), cette formule n'a pas de note {word}"
        if all(slug(label) in neutral for label in gone):
            if one:
                return f"La seule note {word} de cette formule ({gone[0]}) vous laisse neutre"
            return f"Les notes {word}s de cette formule ({listed(gone)}) vous laissent neutre"
        return f"Les notes {word}s de cette formule ({listed(gone)}) sont écartées ou neutres pour vous"

    fresher, warmer = accent(0), accent(1)
    fresh, warm = marked(fresher, 0), marked(warmer, 1)
    if fresh and warm and set(fresher) == set(warmer):
        # Les mêmes notes sont les plus fraîches et les plus chaudes : une seule version est possible
        return [{"id": "A", "title": "Version A, plus fraîche", "accent": fresher, "why": f"Met en avant {listed(fresher)}."}]

    found = []
    if fresh:
        why = f"Met en avant {listed(fresher)}." if warm else f"{lacks(1, 'chaude')} : elle met en avant {listed(fresher)}."
        found.append({"id": "A", "title": "Version A, plus fraîche", "accent": fresher, "why": why})
    if warm:
        why = f"Met en avant {listed(warmer)}." if fresh else f"{lacks(0, 'fraîche')} : elle met en avant {listed(warmer)}."
        found.append({"id": "B", "title": "Version B, plus chaude", "accent": warmer, "why": why})
    return found


EXPERTS = {"parfum": "parfumeur", "arome": "aromaticien"}


def contained(reference: Reference, note_ids: list[str], loved_note_ids: list[str]) -> str:
    """Les notes validées que la référence contient. Si la marque en aime certaines et que d'autres la laissent
    neutre, la phrase le dit : « A, que vous aimez, et B, qui vous laisse neutre »."""
    kept = kept_in(reference, note_ids)
    loved = [label for label in kept if slug(label) in loved_note_ids]
    liked = [label for label in kept if label not in loved]
    if not loved or not liked:
        return listed(kept)
    neutral = "qui vous laisse neutre" if len(liked) == 1 else "qui vous laissent neutre"
    return f"{listed(loved)}, que vous aimez, et {listed(liked)}, {neutral}"


def warn(universe: str, reference: Reference, rejected_note_ids: list[str]) -> str | None:
    """L'avertissement, à lire avant l'explication : la formule contient une note que la marque a écartée."""
    rejected = kept_in(reference, rejected_note_ids)
    if not rejected:
        return None
    one = len(rejected) == 1
    return (
        f"{reference.name} contient {'une note que vous avez écartée' if one else 'des notes que vous avez écartées'} : "
        f"{listed(rejected)}. Votre {EXPERTS[universe]} pourra {'la' if one else 'les'} retirer."
    )


def explain(
    universe: str, found: list[Reference], note_ids: list[str], rejected_note_ids: list[str], loved_note_ids: list[str]
) -> str:
    """La phrase du code : les notes validées retrouvées dans la référence proposée, la première de `found`,
    et ce que les notes écartées ont changé au choix, pour que « la plus proche » reste vrai."""
    reference = found[0]
    closest = (
        f"{reference.name} est la plus proche de vos choix : "
        f"elle contient {contained(reference, note_ids, loved_note_ids)} (famille {reference.family})."
    )
    spared = next((other for other in found if not kept_in(other, rejected_note_ids)), None)
    if spared is None:
        return f"Toutes nos références qui contiennent vos notes contiennent aussi une note que vous avez écartée. {closest}"
    if spared is not reference:
        # Une référence sans note écartée existe, mais la marque y perdrait ce qu'elle préfère
        fewer = "que vous aimez" if kept_in(reference, loved_note_ids) else "que vous avez gardées"
        return f"{closest} Sans note écartée, la plus proche est {spared.name}, qui contient moins de notes {fewer}."
    passed = any(kept_in(other, rejected_note_ids) for other in found)
    return f"{'Parmi nos références sans note écartée' if passed else 'Parmi nos références existantes'}, {closest}"


def cites_only(text: str, reference: Reference, universe: str) -> bool:
    """Vrai si le texte ne cite aucune note du référentiel absente de la formule."""
    # Les notes de la formule sont retirées d'abord, les plus longues en tête :
    # « musc blanc » ne doit pas être lu comme la note « musc » d'une autre référence
    remaining = f" {text.lower()} "
    for label in sorted(reference.notes, key=len, reverse=True):
        remaining = remaining.replace(label.lower(), " ")
    others = {label for other in REFERENCES[universe] for label in other.notes} - set(reference.notes)
    return not any(mentions(remaining, label) for label in others)


def propose_formula(
    universe: str,
    wishes: str,
    note_ids: list[str],
    rejected_note_ids: list[str] | None = None,
    write: Writer | None = None,
    loved_note_ids: list[str] | None = None,
) -> dict | None:
    """Geste 3 : la formule au format Formula de openapi.yaml, ou None si aucune référence ne contient ces notes."""
    rejected_note_ids = rejected_note_ids or []
    # Une note aimée est d'abord une note gardée : une préférence pour une note retirée ne compte pas
    loved_note_ids = [note for note in loved_note_ids or [] if note in note_ids]
    found = ranked(universe, wishes, note_ids, rejected_note_ids, loved_note_ids)
    if not found:
        return None
    reference = found[0]

    # Le niveau (Tête, Cœur, Fond…) tient lieu de famille : c'est ce que l'écran de la formule affiche
    labels = [(tier, label) for tier, tier_labels in reference.tiers.items() for label in tier_labels]
    formula = {
        "id": reference.id,
        "name": reference.name,
        "notes": [
            {"note": {"id": slug(label), "label": label, "family": tier}, "share": share}
            for (tier, label), share in zip(labels, shares(len(labels)))
        ],
        "explanation": explain(universe, found, note_ids, rejected_note_ids, loved_note_ids),
        "source": reference.source,
        "nearby": nearby(universe, wishes, note_ids, rejected_note_ids, loved_note_ids),
        # Une note gardée sans être aimée est une note « Neutre »
        "versions": versions(
            universe, reference, rejected_note_ids, [note for note in note_ids if note not in loved_note_ids]
        ),
    }
    warning = warn(universe, reference, rejected_note_ids)
    if warning:
        formula["warning"] = warning
    written = write(formula) if write else None
    if written and cites_only(written, reference, universe):
        formula["explanation"] = written
    return formula
