"""Ce que le README et l'écran disent des données doit rester vrai quand les données changent."""

from pathlib import Path

from app.materials import SHEETS
from app.references import REFERENCES, slug

ROOT = Path(__file__).parent.parent.parent


def test_the_readme_and_the_about_page_count_the_sheets_as_the_data_does():
    # Chaque fiche ajoutée par la Data change ce nombre : s'il n'est pas mis à jour, ce test le dit
    notes = {slug(label) for reference in REFERENCES["parfum"] for label in reference.notes}
    said = f"{len(notes & set(SHEETS['parfum']))} des {len(notes)} notes de parfum"
    for path in ("README.md", "web/src/spaces/AboutView.tsx"):
        assert said in (ROOT / path).read_text(encoding="utf-8"), f"{path} ne dit pas « {said} »"
