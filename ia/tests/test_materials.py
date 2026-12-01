"""La fiche matière : ce que la Data a documenté sur une note, rien d'inventé."""

import json

from fastapi.testclient import TestClient

from app import materials
from app.main import app
from app.references import DATA_DIR

client = TestClient(app)


def test_a_documented_note_has_its_sheet():
    sheet = materials.find("bergamote")
    assert sheet["name"] == "Bergamote"
    assert sheet["origin"] == "Calabre, Italie"
    assert sheet["obtained"] == "expression à froid du zeste"
    assert sheet["sources"]


def test_the_sheet_uses_our_note_ids():
    # Chez Ali « fleur_d_oranger » ; chez nous, l'identifiant vient du nom : « fleur-d-oranger »
    assert materials.find("fleur-d-oranger")["name"] == "Fleur d'oranger"


def test_a_precision_in_brackets_does_not_change_the_id():
    # Chez Ali « Sel marin (accord) » ; chez nous, la note s'appelle « sel marin »
    assert materials.find("sel-marin")["name"] == "Sel marin (accord)"


def test_related_notes_are_given_by_name():
    # Ali les range par identifiant (« bergamote », « musc ») ; la marque lit leur nom
    assert materials.find("fleur-d-oranger")["pairsWith"][:2] == ["Bergamote", "Musc blanc"]


def test_a_deduced_fact_is_not_shown_as_a_sourced_one():
    # La tenue de la fleur d'oranger est « déduite de l'étage », pas confirmée par une source
    assert "hold" not in materials.find("fleur-d-oranger")


def test_an_accord_says_what_it_is_instead_of_a_place():
    # Un accord n'a pas d'origine géographique : la fiche reprend ce que la Data en a écrit
    assert materials.find("lait-de-figue")["origin"] == "Accord de synthèse"
    assert materials.find("feuille-de-figuier")["origin"] == "accord reconstitué"


def test_an_origin_the_source_does_not_confirm_is_not_shown():
    notes = json.loads((DATA_DIR / "notes_atelier.json").read_text(encoding="utf-8"))["notes"]
    unsure = [note for note in notes if note["origine_statut"].startswith("provisoire")]
    assert unsure
    for note in unsure:
        assert "origin" not in materials.find(materials.note_id(note["nom_fr"])), note["id"]


def test_a_reference_note_finds_its_sheet_under_another_name():
    # Nos références disent « coco », la fiche de la Data « Noix de coco » : c'est la même matière
    assert materials.find("coco")["name"] == "Noix de coco"
    assert materials.find("musc")["name"] == "Musc blanc"
    assert materials.find("mousse")["name"] == "Mousse de chêne"
    assert materials.find("sauge")["name"] == "Sauge sclarée"


def test_every_other_name_is_declared_by_the_data_team():
    # On ne rapproche deux noms que si data/axes_notes.csv dit « même matière » pour cette note
    declared = (DATA_DIR / "axes_notes.csv").read_text(encoding="utf-8").splitlines()
    for other in materials.SAME_MATERIAL:
        assert any(line.startswith(f"{other},") and "même matière" in line for line in declared), other


def test_an_empty_field_is_left_out_rather_than_invented():
    for sheet in materials.SHEETS.values():
        assert all(value not in ("", None, []) for value in sheet.values())


def test_a_source_is_listed_once():
    # L'origine et l'obtention viennent parfois de la même page : la fiche ne la cite qu'une fois
    for sheet in materials.SHEETS.values():
        sources = sheet.get("sources", [])
        assert len(sources) == len(set(sources)), sheet["noteId"]


def test_an_unknown_note_has_no_sheet():
    assert materials.find("vanille-imaginaire") is None


def test_the_route_answers_the_sheet_or_404():
    assert client.get("/materials/bergamote").json()["name"] == "Bergamote"
    assert client.get("/materials/vanille-imaginaire").status_code == 404


def test_every_sheet_says_where_the_material_is_used():
    # Les trois valeurs du dictionnaire des données de l'équipe Data
    notes = json.loads((DATA_DIR / "notes_atelier.json").read_text(encoding="utf-8"))["notes"]
    for note in notes:
        assert note["usage"] in {"parfum", "arome", "les_deux"}, note["id"]


def test_spearmint_has_a_sheet_for_the_flavour_kit():
    # La note du kit arôme de la démo (#136) : un arôme, sans étage de parfumerie
    sheet = materials.find("menthe-verte")
    assert sheet["name"] == "Menthe verte"
    assert "tier" not in sheet
    # Son origine ne vient que de Wikipédia : elle reste hors de la fiche tant qu'elle n'est pas confirmée
    assert "origin" not in sheet
