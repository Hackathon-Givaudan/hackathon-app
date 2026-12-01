"""Ce que le service fait de la réponse du modèle. Le modèle est simulé : aucun appel réseau."""

import httpx

from app import llm

TAGS = ["bord de mer", "bougie", "joie"]


def model_answers(monkeypatch, content: str):
    """Fait répondre `content` au modèle, à la place d'un vrai appel."""
    answer = httpx.Response(200, json={"choices": [{"message": {"content": content}}]}, request=httpx.Request("POST", "http://model"))
    monkeypatch.setattr(httpx, "post", lambda *args, **kwargs: answer)
    # Quelle que soit la machine qui lance les tests, il y a une adresse où joindre ce faux modèle
    monkeypatch.setattr(llm, "AI_BASE_URL", "http://model")


def test_tags_from_the_list_are_kept(monkeypatch):
    model_answers(monkeypatch, '{"projet": true, "etiquettes": ["bord de mer", "bougie"]}')
    assert llm.pick_tags("Une bougie, bord de mer", TAGS) == (["bord de mer", "bougie"], "direct")


def test_an_invented_tag_is_dropped(monkeypatch):
    model_answers(monkeypatch, '{"projet": true, "etiquettes": ["bougie", "licorne"]}')
    assert llm.pick_tags("Une bougie", TAGS) == (["bougie"], "direct")


def test_a_tag_written_without_its_accent_is_recognised(monkeypatch):
    # mistral:7b recopie parfois « liberte » pour « liberté » : c'est la même étiquette, pas une invention
    model_answers(monkeypatch, '{"projet": true, "etiquettes": ["fraicheur", "liberte"]}')
    tags = ["fraîcheur", "joie", "liberté"]
    assert llm.pick_tags("Une sensation de liberté et de fraîcheur.", tags) == (["fraîcheur", "liberté"], "direct")


def test_an_accent_is_not_guessed_between_two_tags(monkeypatch):
    # « glace » est un produit, « glacé » une sensation : sans accent ni casse exacte, on ne choisit pas à la place du modèle
    tags = ["glace", "glacé", "joie"]
    model_answers(monkeypatch, '{"projet": true, "etiquettes": ["Glace", "joie"]}')
    assert llm.pick_tags("Une glace", tags) == (["joie"], "direct")
    model_answers(monkeypatch, '{"projet": true, "etiquettes": ["glacé"]}')
    assert llm.pick_tags("Très glacé", tags) == (["glacé"], "direct")


def test_a_text_that_is_not_a_project_gets_no_tag(monkeypatch):
    # Ticket #40 : le modèle choisit parfois des étiquettes au hasard pour un texte sans aucun sens
    model_answers(monkeypatch, '{"projet": false, "etiquettes": ["joie", "bougie"]}')
    assert llm.pick_tags("xyz qsdf", TAGS) == ([], "direct")


def test_an_unusable_answer_is_not_a_verdict(monkeypatch):
    # None veut dire « le modèle n'a rien dit d'exploitable » : le service cherchera lui-même les étiquettes
    model_answers(monkeypatch, "Bonjour !")
    assert llm.pick_tags("Une bougie", TAGS) == (None, "sans_modele")


def test_a_model_that_does_not_answer_is_said_so(monkeypatch):
    def unreachable(*args, **kwargs):
        raise httpx.ConnectError("modèle éteint")

    monkeypatch.setattr(httpx, "post", unreachable)
    monkeypatch.setattr(llm, "AI_BASE_URL", "http://model")
    assert llm.pick_tags("Une bougie", TAGS) == (None, "sans_modele")


def test_tags_that_are_all_invented_are_not_a_reading(monkeypatch):
    model_answers(monkeypatch, '{"projet": true, "etiquettes": ["licorne"]}')
    assert llm.pick_tags("Une bougie", TAGS) == (None, "sans_modele")


def no_call(*args, **kwargs):
    raise AssertionError("le modèle ne doit pas être appelé")


def test_a_cached_reading_is_served_without_calling_the_model(monkeypatch):
    monkeypatch.setattr(llm, "CACHE", {llm.cache_key("Une bougie, bord de mer", TAGS): ["bord de mer", "bougie"]})
    monkeypatch.setattr(httpx, "post", no_call)
    assert llm.pick_tags("Une bougie, bord de mer", TAGS) == (["bord de mer", "bougie"], "cache")


def test_case_and_spaces_do_not_miss_the_cache(monkeypatch):
    monkeypatch.setattr(llm, "CACHE", {llm.cache_key("bord de mer", TAGS): ["bord de mer"]})
    monkeypatch.setattr(httpx, "post", no_call)
    assert llm.pick_tags("  Bord  de MER ", TAGS) == (["bord de mer"], "cache")


def test_a_cached_verdict_stays_a_verdict(monkeypatch):
    # Le modèle avait jugé que ce texte ne décrit aucun projet : le cache rend ce verdict, pas une absence de réponse
    monkeypatch.setattr(llm, "CACHE", {llm.cache_key("xyz qsdf", TAGS): []})
    monkeypatch.setattr(httpx, "post", no_call)
    assert llm.pick_tags("xyz qsdf", TAGS) == ([], "cache")


def test_a_tag_out_of_the_list_is_dropped_from_the_cache_too(monkeypatch):
    # Le fichier est écrit par un script, jamais à la main : s'il l'était quand même, la liste fermée tient
    monkeypatch.setattr(llm, "CACHE", {llm.cache_key("Une bougie", TAGS): ["bougie", "licorne"]})
    assert llm.pick_tags("Une bougie", TAGS) == (["bougie"], "cache")


def test_a_text_out_of_the_cache_goes_to_the_model(monkeypatch):
    monkeypatch.setattr(llm, "CACHE", {llm.cache_key("bord de mer", TAGS): ["bord de mer"]})
    model_answers(monkeypatch, '{"projet": true, "etiquettes": ["joie"]}')
    assert llm.pick_tags("de la joie", TAGS) == (["joie"], "direct")


def test_without_a_model_address_nothing_is_called(monkeypatch):
    # En production il n'y a pas de modèle : hors du cache, le service passe par les mots écrits
    monkeypatch.setattr(llm, "AI_BASE_URL", "")
    monkeypatch.setattr(httpx, "post", no_call)
    assert llm.pick_tags("de la joie", TAGS) == (None, "sans_modele")


def test_the_key_changes_with_the_model_the_prompt_and_the_list(monkeypatch):
    # Une réponse calculée par un autre modèle, un autre prompt ou pour un autre référentiel ne doit pas être resservie
    key = llm.cache_key("bord de mer", TAGS)
    assert llm.cache_key("bord de mer", TAGS + ["hiver"]) != key
    assert llm.cache_key("bord de plage", TAGS) != key
    monkeypatch.setattr(llm, "AI_MODEL", "un-autre-modele")
    assert llm.cache_key("bord de mer", TAGS) != key
    monkeypatch.undo()
    monkeypatch.setattr(llm, "PROMPT", llm.PROMPT + " Réponds vite.")
    assert llm.cache_key("bord de mer", TAGS) != key


def test_the_cache_file_is_read_as_written(tmp_path):
    path = tmp_path / "cache_modele.json"
    path.write_text(
        '{"modele": "mistral:7b", "prompt": "abc", "genere_le": "2026-12-01",'
        ' "lectures": {"cle": {"texte": "bord de mer", "etiquettes": ["bord de mer"]}}}',
        encoding="utf-8",
    )
    assert llm.load_cache(path) == {"cle": ["bord de mer"]}


def test_no_cache_file_means_an_empty_cache(tmp_path):
    assert llm.load_cache(tmp_path / "absent.json") == {}
