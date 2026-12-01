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
    """Les références qui contiennent une note validée, la plus proche d'abord.

    Une référence sans aucune note écartée passe devant : la marque ne doit pas retrouver ce qu'elle a refusé.
    Ensuite, celle qui contient le plus de notes validées, une note aimée comptant double d'une note
    gardée « un peu ». À égalité, celle qui a le plus de notes aimées, puis celle dont l'usage est demandé.
    """

    def rank(reference: Reference) -> tuple[bool, int, int, int]:
        loved = len(kept_in(reference, loved_note_ids))
        return (
            not kept_in(reference, rejected_note_ids),
            len(kept_in(reference, note_ids)) + loved,
            loved,
            sum(mentions(wishes, use) for use in reference.uses),
        )

    return sorted((ref for ref in REFERENCES[universe] if kept_in(ref, note_ids)), key=rank, reverse=True)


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


def versions(universe: str, reference: Reference) -> list[dict]:
    """Les versions de la formule : plus fraîche, plus chaude. La règle est dans data/deux_versions.md.

    Chaque version met en avant deux notes de la formule : les plus fraîches, ou les plus chaudes.
    À égalité, l'ordre alphabétique de l'identifiant. Une version n'existe que si la formule a une note
    qui la porte : sans note chaude, pas de version « plus chaude ». Les notes gardées par la marque ne
    changent rien ici. Pas de dosage : les proportions sont fixées par le parfumeur. Les arômes n'ont pas ces axes.
    """
    if universe != "parfum":
        return []

    def accent(axis: int) -> list[str]:
        return sorted(reference.notes, key=lambda label: (-AXES.get(slug(label), (0, 0))[axis], slug(label)))[:2]

    def marked(labels: list[str], axis: int) -> bool:
        return AXES.get(slug(labels[0]), (0, 0))[axis] >= MARKED

    fresher, warmer = accent(0), accent(1)
    if set(fresher) == set(warmer):
        # Les mêmes notes sont les plus fraîches et les plus chaudes : une seule version est possible
        return [{"id": "A", "title": "Version A, plus fraîche", "accent": fresher, "why": f"Met en avant {listed(fresher)}."}]

    fresh, warm = marked(fresher, 0), marked(warmer, 1)
    found = []
    if fresh:
        why = f"Met en avant {listed(fresher)}." if warm else f"Cette formule n'a pas de note chaude : elle met en avant {listed(fresher)}."
        found.append({"id": "A", "title": "Version A, plus fraîche", "accent": fresher, "why": why})
    if warm:
        why = f"Met en avant {listed(warmer)}." if fresh else f"Cette formule n'a pas de note fraîche : elle met en avant {listed(warmer)}."
        found.append({"id": "B", "title": "Version B, plus chaude", "accent": warmer, "why": why})
    return found


EXPERTS = {"parfum": "parfumeur", "arome": "aromaticien"}


def contained(reference: Reference, note_ids: list[str], loved_note_ids: list[str]) -> str:
    """Les notes validées que la référence contient. Si la marque en aime certaines et d'autres « un peu »,
    la phrase le dit : « A, que vous aimez, et B, que vous aimez un peu »."""
    kept = kept_in(reference, note_ids)
    loved = [label for label in kept if slug(label) in loved_note_ids]
    liked = [label for label in kept if label not in loved]
    if not loved or not liked:
        return listed(kept)
    return f"{listed(loved)}, que vous aimez, et {listed(liked)}, que vous aimez un peu"


def explain(
    universe: str,
    reference: Reference,
    note_ids: list[str],
    rejected_note_ids: list[str],
    loved_note_ids: list[str],
    passed: bool,
) -> str:
    """La phrase du code : les notes validées retrouvées, et ce que les notes écartées ont changé au choix.

    `passed` : une référence a été passée parce qu'elle contenait une note écartée. La phrase le dit, pour que
    « la plus proche » reste vrai. Si la référence proposée en contient une elle-même, c'est que toutes en
    contenaient : la phrase commence par là.
    """
    rejected = kept_in(reference, rejected_note_ids)
    contains = f"elle contient {contained(reference, note_ids, loved_note_ids)} (famille {reference.family})"
    if rejected:
        return (
            "Toutes nos références qui contiennent vos notes contiennent aussi une note que vous avez écartée. "
            f"{reference.name} est la plus proche de vos choix : {contains}. "
            f"Elle contient aussi {listed(rejected)} : "
            f"votre {EXPERTS[universe]} pourra {'la' if len(rejected) == 1 else 'les'} retirer."
        )
    among = "Parmi nos références sans note écartée" if passed else "Parmi nos références existantes"
    return f"{among}, {reference.name} est la plus proche de vos choix : {contains}."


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
    passed = any(kept_in(other, rejected_note_ids) for other in found)

    # Le niveau (Tête, Cœur, Fond…) tient lieu de famille : c'est ce que l'écran de la formule affiche
    labels = [(tier, label) for tier, tier_labels in reference.tiers.items() for label in tier_labels]
    formula = {
        "id": reference.id,
        "name": reference.name,
        "notes": [
            {"note": {"id": slug(label), "label": label, "family": tier}, "share": share}
            for (tier, label), share in zip(labels, shares(len(labels)))
        ],
        "explanation": explain(universe, reference, note_ids, rejected_note_ids, loved_note_ids, passed),
        "source": reference.source,
        "nearby": nearby(universe, wishes, note_ids, rejected_note_ids, loved_note_ids),
        "versions": versions(universe, reference),
    }
    written = write(formula) if write else None
    if written and cites_only(written, reference, universe):
        formula["explanation"] = written
    return formula
