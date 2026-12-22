"""Tests for the landing page config."""

import json

from mex_invenio.record.landing_page import build_landing_page


def test_build_landing_page(base_app):
    record = {
        "id": "abcde-12345",
        "metadata": {"resource_type": {"id": "resource"}},
        "custom_fields": {"mex:identifier": "mex123"},
    }
    purpose = [{"url": "", "display_data": [{"value": "Purpose", "language": ""}]}]
    contact = [{"url": "x", "display_data": [{"value": "Someone", "language": ""}]}]
    data = {"mex:hasPurpose": purpose, "mex:contact": contact}

    with base_app.test_request_context():
        page = build_landing_page(record, data)

    settings = base_app.config["UI_SETTINGS"]["resource"]
    columns = page["columns"]

    # Same cards, same order as UI_SETTINGS
    assert [c["name"] for c in columns["main"]] == list(settings["main"])
    assert [c["name"] for c in columns["side_bar"]] == list(settings["side_bar"])

    by_name = {c["name"]: c for c in columns["main"] + columns["side_bar"]}
    assert by_name["keywords"]["renderer"] == "generic"
    assert by_name["keywords"]["properties"][1]["display"] == "tags"
    assert by_name["coverage"]["renderer"] == "coverage"
    assert by_name["legal"]["renderer"] == "generic"
    assert by_name["relatedResources"]["renderer"] == "grouped"

    assert by_name["variables"]["labels"]["empty"]
    assert by_name["variables"]["labels"]["explore"]

    assert page["labels"]["empty"]
    assert by_name["methodology"]["properties"][0]["labels"]["empty"]

    # Own values are sent, linked fields are fetched by the frontend
    assert page["values"]["mex:hasPurpose"] == purpose
    assert "mex:contact" not in page["values"]
    assert page["customFields"] == record["custom_fields"]

    assert page["header"]["typeLabel"]
    assert page["header"]["title"] == "mex:title"
    assert "mex:title" in page["values"]

    # Serialisable for the data attribute
    json.dumps(page)
