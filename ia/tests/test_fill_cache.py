"""Le script qui remplit le cache : quels textes il demande au modèle. Aucun appel réseau."""

import re
from pathlib import Path

import pytest

from app import llm, notes
from app.llm import Reading
from scripts import fill_cache


@pytest.fixture(autouse=True)
def no_llm(monkeypatch):
    monkeypatch.setattr(notes, "pick_tags", lambda wishes, tags: Reading(None, "sans_modele"))


def test_the_brief_is_written_as_the_front_writes_it():
    heard = [
        {"kind": "ambiance", "label": "bord de mer", "quote": ""},
        {"kind": "usage", "label": "bougie", "quote": ""},
        {"kind": "emotion", "label": "évasion", "quote": ""},
        {"kind": "ambiance", "label": "plage", "quote": ""},
    ]
    # Le produit d'abord, puis l'ambiance, puis l'émotion, quel que soit l'ordre dans lequel le guide les a entendus
    assert fill_cache.brief_text(heard) == "Produit : bougie. Ambiance : bord de mer, plage. Émotion : évasion."


@pytest.mark.parametrize("universe", ["parfum", "arome"])
def test_every_demo_phrase_teaches_the_guide_something(universe):
    # Une phrase du scénario que le guide ne comprendrait pas n'a rien à faire à l'écran
    phrases = fill_cache.PHRASES[universe]
    for step in ("ouvertures", "produit", "moment", "emotion"):
        for said in phrases[step]:
            assert fill_cache.session.next_turn(universe, said, [])["heard"], said


@pytest.mark.parametrize("universe", ["parfum", "arome"])
def test_the_demo_path_ends_with_a_brief_the_cache_covers(universe):
    found = fill_cache.briefs(universe)
    heard: list[dict] = []
    for said in fill_cache.PHRASES[universe]["parcours"][0]:
        heard = fill_cache.session.next_turn(universe, said, heard)["heard"]
    assert fill_cache.brief_text(heard) in found
    assert len(found) == len(set(found))


def test_a_reading_is_kept_under_the_key_the_service_computes(monkeypatch):
    monkeypatch.setattr(llm, "CACHE", {})
    monkeypatch.setattr(llm, "ask_model", lambda text, tags: ["bord de mer"] if "mer" in text else None)
    readings, missed = {}, []
    fill_cache.read("parfum", ["Le matin, au bord de mer.", "azerty"], readings, missed)
    # Sans réponse exploitable, l'entrée ne s'écrit pas : le service passera par les mots écrits
    assert missed == ["azerty"]
    tags = fill_cache.all_tags("parfum")
    assert readings == {
        llm.cache_key("Le matin, au bord de mer.", tags): {
            "univers": "parfum",
            "texte": "Le matin, au bord de mer.",
            "etiquettes": ["bord de mer"],
        }
    }
    assert llm.pick_tags("le matin,  au bord de mer.", tags) == (["bord de mer"], "cache")


def test_the_file_is_written_as_it_is_read_back():
    cache = {
        "modele": "mistral:7b",
        "prompt": "abc",
        "genere_le": "2026-12-01",
        "lectures": {
            "courte": {"univers": "parfum", "texte": "Le matin, au « bord de mer ».", "etiquettes": ["bord de mer"]},
            "vide": {"univers": "arome", "texte": "Plutôt une glace.", "etiquettes": []},
            "longue": {
                "univers": "arome",
                "texte": "Une boisson.",
                "etiquettes": ["boisson protéinée", "rafraîchissant", "réconfortant", "petit-déjeuner", "gourmandise"],
            },
        },
    }
    written = fill_cache.render(cache)
    assert fill_cache.json.loads(written) == cache
    # Une liste qui tient en 80 caractères reste sur sa ligne, comme le veut le contrôle de format du dépôt
    assert '      "etiquettes": ["bord de mer"]\n' in written
    assert all(len(line) <= 80 or '"texte"' in line for line in written.splitlines())


def test_a_reading_already_in_the_file_is_not_asked_again(monkeypatch):
    monkeypatch.setattr(llm, "CACHE", {})
    tags = fill_cache.all_tags("parfum")
    known = {llm.cache_key("Le matin, au bord de mer.", tags): ["bord de mer", "matin"]}
    asked = []
    monkeypatch.setattr(llm, "ask_model", lambda text, tags: asked.append(text) or ["joie"])
    readings, missed = {}, []
    fill_cache.read("parfum", ["Le matin, au bord de mer.", "De la joie."], readings, missed, known)
    # Même modèle, même prompt, même texte : la lecture est reprise. Seul le texte nouveau part au modèle
    assert asked == ["De la joie."]
    assert [reading["etiquettes"] for reading in readings.values()] == [["bord de mer", "matin"], ["joie"]]



def test_the_screen_offers_exactly_the_phrases_the_cache_knows():
    # Les phrases vivent à deux endroits : celles que l'écran propose (web/) et celles que ce script lit.
    # Une différence d'une lettre suffit à sortir du cache : les deux listes doivent rester identiques.
    screen = Path(__file__).parents[2] / "web" / "src" / "shared" / "demo.ts"
    if not screen.exists():
        pytest.skip("le front n'est pas à côté du service : test joué par la CI, sur le dépôt entier")
    source = screen.read_text(encoding="utf-8")
    table = source[source.index("export const DEMO") : source.index("export function demoPhrases")]
    offered = {single or double for single, double in re.findall(r"'((?:[^'\\]|\\.)*)'|\"((?:[^\"\\]|\\.)*)\"", table)}
    known = {text for phrases in fill_cache.PHRASES.values() for step in ("produit", "moment", "emotion") for text in phrases[step]}
    assert offered == known
