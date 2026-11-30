"""Ce que le service fait de la réponse du modèle. Le modèle est simulé : aucun appel réseau."""

import httpx

from app import llm

TAGS = ["bord de mer", "bougie", "joie"]


def model_answers(monkeypatch, content: str):
    """Fait répondre `content` au modèle, à la place d'un vrai appel."""
    answer = httpx.Response(200, json={"choices": [{"message": {"content": content}}]}, request=httpx.Request("POST", "http://model"))
    monkeypatch.setattr(httpx, "post", lambda *args, **kwargs: answer)


def test_tags_from_the_list_are_kept(monkeypatch):
    model_answers(monkeypatch, '{"projet": true, "etiquettes": ["bord de mer", "bougie"]}')
    assert llm.pick_tags("Une bougie, bord de mer", TAGS) == (["bord de mer", "bougie"], "direct")


def test_an_invented_tag_is_dropped(monkeypatch):
    model_answers(monkeypatch, '{"projet": true, "etiquettes": ["bougie", "licorne"]}')
    assert llm.pick_tags("Une bougie", TAGS) == (["bougie"], "direct")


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
    assert llm.pick_tags("Une bougie", TAGS) == (None, "sans_modele")


def test_tags_that_are_all_invented_are_not_a_reading(monkeypatch):
    model_answers(monkeypatch, '{"projet": true, "etiquettes": ["licorne"]}')
    assert llm.pick_tags("Une bougie", TAGS) == (None, "sans_modele")
