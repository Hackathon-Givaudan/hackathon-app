"""Tests de la formule, sans modèle de langage : le choix de la référence, les parts, l'explication."""

import pytest
from fastapi.testclient import TestClient

from app.formula import AXES, MARKED, propose_formula, versions
from app.main import app
from app.references import REFERENCES, slug

client = TestClient(app)


def test_validated_notes_lead_to_the_closest_reference():
    formula = propose_formula("parfum", "Une bougie, bord de mer", ["sel-marin", "algue"])
    assert formula["name"] == "Écume Saline"
    assert "sel marin et algue" in formula["explanation"]


def test_the_formula_has_the_fields_of_the_contract():
    formula = propose_formula("parfum", "Une bougie, bord de mer", ["sel-marin"])
    assert set(formula) == {"id", "name", "notes", "explanation", "source", "nearby", "versions"}
    for item in formula["notes"]:
        assert set(item) == {"note", "share"}
        assert set(item["note"]) == {"id", "label", "family"}


@pytest.mark.parametrize("universe", ["parfum", "arome"])
def test_shares_sum_to_100_for_every_reference(universe):
    for reference in REFERENCES[universe]:
        formula = propose_formula(universe, "sans importance", [slug(reference.notes[0])])
        assert sum(item["share"] for item in formula["notes"]) == 100
        assert all(item["share"] >= 1 for item in formula["notes"])


def test_an_unknown_note_gives_no_formula():
    assert propose_formula("parfum", "Une bougie", ["note-inventee"]) is None


def test_a_tie_goes_to_the_reference_made_for_the_wanted_use():
    # « bergamote » est dans Écume Saline (bougie) et dans Savon d'Atelier (savon)
    assert propose_formula("parfum", "Produit : bougie.", ["bergamote"])["name"] == "Écume Saline"
    assert propose_formula("parfum", "Produit : savon.", ["bergamote"])["name"] == "Savon d'Atelier"


def test_the_closest_reference_stays_when_a_clean_one_would_lose_a_loved_note():
    # Décision du Product du 1er décembre : la marque doit reconnaître son projet.
    # Écume Saline contient les deux notes aimées, et l'algue écartée. Figuier, sans elle, n'en contient qu'une.
    formula = propose_formula(
        "parfum", "Produit : bougie.", ["sel-marin", "bergamote"], ["algue"], loved_note_ids=["sel-marin", "bergamote"]
    )
    assert formula["name"] == "Écume Saline"
    assert formula["warning"] == (
        "Écume Saline contient une note que vous avez écartée : algue. Votre parfumeur pourra la retirer."
    )
    assert formula["explanation"] == (
        "Écume Saline est la plus proche de vos choix : elle contient sel marin et bergamote (famille Aquatique). "
        "Sans note écartée, la plus proche est Figuier, qui contient moins de notes que vous aimez."
    )


def test_a_reference_without_a_rejected_note_comes_first_when_it_keeps_as_many_loved_notes():
    # La seule note aimée, la bergamote, est aussi dans Figuier, qui n'a pas l'algue : rien d'aimé n'est perdu
    formula = propose_formula(
        "parfum", "Produit : bougie.", ["sel-marin", "bergamote"], ["algue"], loved_note_ids=["bergamote"]
    )
    assert formula["name"] == "Figuier"
    assert "warning" not in formula
    # « La plus proche » ne serait pas vrai sans le dire : Écume Saline a été passée
    assert formula["explanation"].startswith("Parmi nos références sans note écartée, Figuier est la plus proche")


def test_without_a_loved_note_the_kept_notes_decide():
    # Aucune note aimée : Écume Saline contient deux notes gardées, Figuier une seule
    formula = propose_formula("parfum", "Produit : bougie.", ["sel-marin", "bergamote"], ["algue"])
    assert formula["name"] == "Écume Saline"
    assert formula["explanation"].endswith(
        "Sans note écartée, la plus proche est Figuier, qui contient moins de notes que vous avez gardées."
    )


def test_at_equal_distance_the_reference_without_a_rejected_note_wins():
    # La bergamote seule : Écume Saline et Figuier en sont aussi proches l'une que l'autre, Figuier n'a pas l'algue
    formula = propose_formula("parfum", "Produit : bougie.", ["bergamote"], ["algue"])
    assert formula["name"] == "Figuier"
    assert "warning" not in formula


def test_nearby_references_leave_out_those_with_a_rejected_note():
    formula = propose_formula(
        "parfum", "Produit : bougie.", ["sel-marin", "bergamote"], ["algue"], loved_note_ids=["bergamote"]
    )
    assert "Écume Saline" not in [reference["name"] for reference in formula["nearby"]]
    assert formula["nearby"][0]["name"] == formula["name"]


def test_the_alternative_without_a_rejected_note_is_shown_next_to_the_proposed_one():
    formula = propose_formula("parfum", "Produit : bougie.", ["sel-marin", "bergamote"], ["algue"])
    assert [reference["name"] for reference in formula["nearby"]][:2] == ["Écume Saline", "Figuier"]


def test_when_every_reference_has_a_rejected_note_the_explanation_says_so():
    # Le sel marin n'existe que dans Écume Saline, qui contient aussi l'algue
    formula = propose_formula("parfum", "Une bougie", ["sel-marin"], ["algue"])
    assert formula["name"] == "Écume Saline"
    assert formula["warning"].startswith("Écume Saline contient une note que vous avez écartée : algue.")
    assert formula["explanation"] == (
        "Toutes nos références qui contiennent vos notes contiennent aussi une note que vous avez écartée. "
        "Écume Saline est la plus proche de vos choix : elle contient sel marin (famille Aquatique)."
    )
    assert formula["nearby"][0]["name"] == "Écume Saline"


def test_several_rejected_notes_are_all_named():
    formula = propose_formula("parfum", "Une bougie", ["sel-marin"], ["algue", "bois-flotte"])
    assert formula["warning"] == (
        "Écume Saline contient des notes que vous avez écartées : algue et bois flotté. "
        "Votre parfumeur pourra les retirer."
    )


def test_a_flavour_brand_reads_about_its_flavourist():
    # Une note d'arôme présente dans une seule référence, écartée avec une autre note de cette référence
    flavours = REFERENCES["arome"]
    reference, kept = next(
        (reference, label)
        for reference in flavours
        for label in reference.notes
        if sum(label in other.notes for other in flavours) == 1
    )
    rejected = next(label for label in reference.notes if label != kept)
    formula = propose_formula("arome", "Produit : yaourt.", [slug(kept)], [slug(rejected)])
    assert formula["warning"].endswith("Votre aromaticien pourra la retirer.")


def test_no_rejected_note_no_warning():
    formula = propose_formula("parfum", "Une bougie", ["sel-marin", "algue"])
    assert "warning" not in formula
    assert "écartée" not in formula["explanation"]


def test_a_rejected_note_no_reference_contains_changes_nothing_to_the_sentence():
    # Le lait de figue écarté n'est dans aucune référence qui contient le sel marin : rien n'a été passé
    formula = propose_formula("parfum", "Une bougie", ["sel-marin"], ["lait-de-figue"])
    assert formula["explanation"].startswith("Parmi nos références existantes, Écume Saline")


def test_the_opening_sentence_stays_true_when_several_references_are_tied():
    # Vanille gardée, cardamome écartée : d'autres références ont la vanille sans la cardamome, l'une d'elles est proposée
    formula = propose_formula("parfum", "Produit : parfum.", ["vanille"], ["cardamome"])
    assert "cardamome" not in [slug(item["note"]["label"]) for item in formula["notes"]]


def test_a_written_explanation_that_cites_an_absent_note_is_replaced():
    # « vanille » n'est pas dans Écume Saline : la phrase du rédacteur est rejetée
    def write(formula):
        return "Un accord marin relevé de vanille."

    formula = propose_formula("parfum", "Une bougie", ["sel-marin"], write=write)
    assert formula["explanation"].startswith("Parmi nos références existantes, Écume Saline")


def test_a_written_explanation_that_cites_only_the_formula_is_kept():
    # « musc blanc » est dans la formule : il ne doit pas être lu comme la note « musc » d'une autre référence
    def write(formula):
        return "Sel marin et musc blanc, pour une bougie qui évoque le large."

    formula = propose_formula("parfum", "Une bougie", ["sel-marin"], write=write)
    assert formula["explanation"] == "Sel marin et musc blanc, pour une bougie qui évoque le large."


def test_a_writer_that_does_not_answer_leaves_the_sentence_of_the_code():
    formula = propose_formula("parfum", "Une bougie", ["sel-marin"], write=lambda formula: None)
    assert formula["explanation"].startswith("Parmi nos références existantes")


def test_the_route_answers_a_formula():
    body = {"universe": "arome", "wishes": "Produit : yaourt.", "noteIds": ["vanille"], "rejectedNoteIds": []}
    response = client.post("/formula", json=body)
    assert response.status_code == 200
    assert response.json()["source"] == "fictif démo"


def test_the_route_answers_422_when_no_reference_holds_the_notes():
    response = client.post("/formula", json={"universe": "parfum", "wishes": "Une bougie", "noteIds": ["note-inventee"]})
    assert response.status_code == 422
    assert response.json() == {"detail": "Aucune référence ne contient ces notes"}


def test_the_route_refuses_an_empty_list_of_notes():
    response = client.post("/formula", json={"universe": "parfum", "wishes": "Une bougie", "noteIds": []})
    assert response.status_code == 422


def test_three_nearby_references_start_with_the_proposed_one():
    formula = propose_formula("parfum", "", ["sel-marin", "algue", "bergamote"])
    nearby = formula["nearby"]
    assert nearby[0]["id"] == formula["id"]
    assert 1 <= len(nearby) <= 3 and len({reference["id"] for reference in nearby}) == len(nearby)
    # Chacune dit ce qu'elle partage avec les notes gardées
    assert all(reference["shared"] and reference["why"] for reference in nearby)


def test_two_versions_follow_the_rule_of_the_data_team():
    # L'exemple de ia/data/deux_versions.md : DEMO-F-012
    kept = ["feuille-de-figuier", "bergamote", "lait-de-figue", "cedre", "coco"]
    formula = propose_formula("parfum", "", kept, loved_note_ids=kept)
    assert formula["id"] == "DEMO-F-012"
    fresher, warmer = formula["versions"]
    assert fresher["accent"] == ["bergamote", "feuille de figuier"]
    assert warmer["accent"] == ["coco", "lait de figue"]


def test_the_accent_comes_from_the_whole_formula_not_from_the_kept_notes():
    # Décision du Product du 30 novembre : la marque n'a gardé que des notes fraîches,
    # la version chaude met quand même en avant les notes chaudes de la formule
    kept = ["feuille-de-figuier", "bergamote", "lait-de-figue"]
    formula = propose_formula("parfum", "", kept, loved_note_ids=kept)
    assert formula["id"] == "DEMO-F-012"
    fresher, warmer = formula["versions"]
    assert fresher["accent"] == ["bergamote", "feuille de figuier"]
    assert warmer["accent"] == ["coco", "lait de figue"]


def test_a_formula_without_a_warm_note_has_a_single_version():
    # Le kit du parcours de démo mène à Écume Saline, dont la note la plus chaude vaut 2 sur 5 :
    # pas de version « plus chaude » qui mettrait en avant l'algue et la bergamote
    kept = ["sel-marin", "bergamote", "algue", "menthe-aquatique"]
    formula = propose_formula("parfum", "", kept, loved_note_ids=kept)
    assert formula["name"] == "Écume Saline"
    assert [version["id"] for version in formula["versions"]] == ["A"]
    assert formula["versions"][0]["accent"] == ["bergamote", "menthe aquatique"]
    assert "pas de note chaude" in formula["versions"][0]["why"]


def test_a_formula_without_a_fresh_note_has_only_the_warmer_version():
    reference = next(reference for reference in REFERENCES["parfum"] if reference.name == "Feu de Bois")
    found = versions("parfum", reference)
    assert [version["id"] for version in found] == ["B"]
    assert "pas de note fraîche" in found[0]["why"]


def test_no_version_puts_forward_a_note_that_is_not_what_it_says():
    # Sur les 20 références : la première note d'accent est vraiment fraîche (version A) ou chaude (version B)
    for reference in REFERENCES["parfum"]:
        for version in versions("parfum", reference):
            axis = 0 if version["id"] == "A" else 1
            assert AXES[slug(version["accent"][0])][axis] >= MARKED, (reference.name, version["id"])


def test_a_version_never_puts_forward_a_note_the_brand_rejected():
    # Décision du Product du 1er décembre, sur les 20 références et chacune de leurs notes écartée à son tour
    for reference in REFERENCES["parfum"]:
        for rejected in reference.notes:
            for version in versions("parfum", reference, [slug(rejected)]):
                assert rejected not in version["accent"], (reference.name, rejected)
                axis = 0 if version["id"] == "A" else 1
                assert AXES[slug(version["accent"][0])][axis] >= MARKED, (reference.name, rejected)


def test_the_accent_moves_to_the_next_note_when_the_first_one_is_rejected():
    reference = next(reference for reference in REFERENCES["parfum"] if reference.name == "Figuier")
    fresher, warmer = versions("parfum", reference, ["bergamote"])
    assert fresher["accent"] == ["feuille de figuier", "cèdre"]
    assert warmer["accent"] == ["coco", "lait de figue"]


def test_a_rejected_note_does_not_carry_a_version():
    # Le cas du test utilisateur du 1er décembre : dans Cuir Satin, la framboise est la seule note fraîche.
    # Écartée, il ne reste que la version plus chaude, et la phrase dit pourquoi
    reference = next(reference for reference in REFERENCES["parfum"] if reference.name == "Cuir Satin")
    assert [version["id"] for version in versions("parfum", reference)] == ["A", "B"]
    found = versions("parfum", reference, ["framboise"])
    assert [version["id"] for version in found] == ["B"]
    assert found[0]["why"] == (
        "Sans la note que vous avez écartée (framboise), cette formule n'a pas de note fraîche : "
        "elle met en avant ambre et cuir."
    )


def test_the_formula_gives_its_rejected_notes_to_its_versions():
    # La formule proposée contient deux notes écartées : l'avertissement les nomme, aucune version ne les met en avant
    formula = propose_formula(
        "parfum",
        "",
        ["sel-marin", "bergamote", "feuille-de-figuier", "lait-de-figue"],
        rejected_note_ids=["algue", "menthe-aquatique"],
        loved_note_ids=["sel-marin", "bergamote"],
    )
    assert formula["name"] == "Écume Saline"
    assert "algue et menthe aquatique" in formula["warning"]
    assert [version["accent"] for version in formula["versions"]] == [["bergamote", "bois flotté"]]


def test_a_neutral_note_is_kept_for_the_formula_but_never_put_forward():
    # Décision du Product du 1er décembre au soir. La marque aime la feuille de figuier ; la bergamote la laisse neutre
    formula = propose_formula(
        "parfum", "", ["feuille-de-figuier", "bergamote"], loved_note_ids=["feuille-de-figuier"]
    )
    # La bergamote compte toujours pour choisir la formule…
    assert formula["name"] == "Figuier"
    # … mais la version plus fraîche ne la met plus en avant
    fresher = formula["versions"][0]
    assert fresher["id"] == "A"
    assert fresher["accent"] == ["feuille de figuier", "cèdre"]


def test_a_neutral_note_does_not_carry_a_version():
    # Dans Cuir Satin, la framboise est la seule note fraîche. Neutre, elle ne suffit pas à faire une version
    reference = next(reference for reference in REFERENCES["parfum"] if reference.name == "Cuir Satin")
    found = versions("parfum", reference, [], ["framboise"])
    assert [version["id"] for version in found] == ["B"]
    assert found[0]["why"] == (
        "La seule note fraîche de cette formule (framboise) vous laisse neutre : elle met en avant ambre et cuir."
    )


def test_no_version_puts_forward_a_neutral_note():
    # Sur les 20 références et chacune de leurs notes rendue neutre à son tour
    for reference in REFERENCES["parfum"]:
        for neutral in reference.notes:
            for version in versions("parfum", reference, [], [slug(neutral)]):
                assert neutral not in version["accent"], (reference.name, neutral)
                axis = 0 if version["id"] == "A" else 1
                assert AXES[slug(version["accent"][0])][axis] >= MARKED, (reference.name, neutral)


def test_a_flavour_formula_has_no_versions():
    # Les axes fraîcheur et chaleur n'existent que pour les parfums
    reference = REFERENCES["arome"][0]
    formula = propose_formula("arome", "", [slug(label) for label in reference.notes])
    assert formula["versions"] == []


def test_a_loved_note_weighs_more_than_one_liked_a_little():
    # Retour du test du 1er décembre : une note aimée et une note gardée sans plus donnaient le même résultat
    kept = ["sel-marin", "feuille-de-figuier"]
    # Écume Saline et Figuier contiennent chacune une des deux notes : la banque les départageait par son ordre
    assert propose_formula("parfum", "Produit : bougie.", kept)["name"] == "Écume Saline"
    loved = propose_formula("parfum", "Produit : bougie.", kept, loved_note_ids=["feuille-de-figuier"])
    assert loved["name"] == "Figuier"


def test_the_explanation_tells_loved_notes_from_the_others():
    formula = propose_formula(
        "parfum", "Produit : bougie.", ["feuille-de-figuier", "bergamote"], loved_note_ids=["feuille-de-figuier"]
    )
    assert "elle contient feuille de figuier, que vous aimez, et bergamote, qui vous laisse neutre" in formula["explanation"]
    # Quand toutes les notes gardées sont aimées, la phrase ne change pas
    same = propose_formula(
        "parfum", "Produit : bougie.", ["feuille-de-figuier", "bergamote"], loved_note_ids=["feuille-de-figuier", "bergamote"]
    )
    assert "elle contient feuille de figuier et bergamote (famille Verte)" in same["explanation"]


def test_the_route_answers_the_warning():
    body = {"universe": "parfum", "wishes": "Une bougie", "noteIds": ["sel-marin"], "rejectedNoteIds": ["algue"]}
    assert client.post("/formula", json=body).json()["warning"].startswith("Écume Saline contient une note")
    assert "warning" not in client.post("/formula", json={**body, "rejectedNoteIds": []}).json()


def test_the_route_takes_the_loved_notes():
    body = {"universe": "parfum", "wishes": "Produit : bougie.", "noteIds": ["sel-marin", "feuille-de-figuier"]}
    assert client.post("/formula", json=body).json()["name"] == "Écume Saline"
    assert client.post("/formula", json={**body, "lovedNoteIds": ["feuille-de-figuier"]}).json()["name"] == "Figuier"
