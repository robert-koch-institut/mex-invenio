"""Tests of the display data API endpoints.

GET /records/<pid>/display_data resolves a record's forward links at request
time, and GET /records/<pid>/display_data/backwards/<field> lists the records
linking back to it through one field, paginated or (with all=true) in full.

This module runs against the API application, which serves these routes
without the /api prefix the combined deployment puts in front of them.
"""

from typing import cast

import pytest
from flask import current_app
from invenio_access.permissions import system_identity
from invenio_app.factory import create_api
from invenio_rdm_records.proxies import current_rdm_records

from mex_invenio.record.data_processing import _normalise_linked_data
from tests.data import org_unit_data, person_data, resource_data

ORG_UNIT_ID = org_unit_data["identifier"]
# These are lists of strings in the test data, but threw typing errors when I tried to get individual values
MISSING_UNIT_ID = cast("list[str]", resource_data["unitInCharge"])[1]  # never imported
PARENT_RESOURCE_ID = cast("list[str]", resource_data["isPartOf"])[0]
RESOURCE_ID = resource_data["identifier"]
SECOND_RESOURCE_ID = "eT5kQm2RzXbN7cVwYhJ9aP"


# Conftest sets up create_ui, but the display data endpoints are API only, so adding them here.
# If more tests set up API in future we could maybe have conftest set up both, remains to be seen if that's a big performance hit (probs not)
create_app = create_api


def _record_pid(mex_id):
    """Invenio PID of the latest version of the record with a MEx identifier."""
    hits = current_rdm_records.records_service.search(
        system_identity, params={"size": 100}
    ).hits
    pids = [
        hit["id"]
        for hit in hits
        if hit.get("custom_fields", {}).get("mex:identifier") == mex_id
    ]
    assert len(pids) == 1, f"Expected one latest record for {mex_id}, got {pids}"
    return pids[0]


def _forward(client, mex_id):
    response = client.get(f"/records/{_record_pid(mex_id)}/display_data")
    assert response.status_code == 200, response.get_data(as_text=True)
    return response.get_json().get("linked_records", {})


def _backwards(client, mex_id, field, **params: object):
    response = client.get(
        f"/records/{_record_pid(mex_id)}/display_data/backwards/{field}",
        query_string=params,
    )
    assert response.status_code == 200, response.get_data(as_text=True)
    return response.get_json()


def _entry(linked_records, field, link_id):
    entries = [e for e in linked_records.get(field, []) if e["link_id"] == link_id]
    assert len(entries) == 1, f"Expected one {field} entry for {link_id}: {entries}"
    return entries[0]


def _values(entry):
    return [v["value"] for v in entry["display_value"]]


def _import_parent_and_children(import_file):
    import_file(
        "parent-resource",
        {**resource_data, "identifier": PARENT_RESOURCE_ID, "isPartOf": []},
    )
    import_file("resource", resource_data)
    import_file(
        "second-resource",
        {
            **resource_data,
            "identifier": SECOND_RESOURCE_ID,
            "title": [{"value": "Zweite Ressource", "language": "de"}],
        },
    )


@pytest.mark.usefixtures("db", "location", "resource_type_v", "contributors_role_v")
def test_forward_link_resolved_once_target_exists(import_file, client):
    """A forward link shows the no-record text until its target is imported."""
    no_record = str(current_app.config.get("NO_RECORD_STRING", "No record found"))

    import_file("resource", resource_data)

    linked = _forward(client, RESOURCE_ID)
    assert _entry(linked, "mex:unitInCharge", ORG_UNIT_ID) == {
        "link_id": ORG_UNIT_ID,
        "display_value": [{"value": no_record}],
    }

    import_file("org-unit", org_unit_data)

    # No reindex of the resource is needed: the API resolves links per request.
    linked = _forward(client, RESOURCE_ID)
    assert [e["link_id"] for e in linked["mex:unitInCharge"]] == [
        ORG_UNIT_ID,
        MISSING_UNIT_ID,
    ]
    assert _values(_entry(linked, "mex:unitInCharge", ORG_UNIT_ID)) == [
        name["value"] for name in org_unit_data["name"]
    ]
    assert _values(_entry(linked, "mex:unitInCharge", MISSING_UNIT_ID)) == [no_record]


@pytest.mark.usefixtures("db", "location", "resource_type_v", "contributors_role_v")
def test_forward_link_uses_latest_target_version(import_file, client):
    """A forward link shows the title of the newest version of its target."""
    new_name = [{"value": "Neuer Name", "language": "de"}]

    import_file("org-unit", org_unit_data)
    import_file("org-unit-v2", {**org_unit_data, "name": new_name})
    import_file("resource", resource_data)

    linked = _forward(client, RESOURCE_ID)
    assert _values(_entry(linked, "mex:unitInCharge", ORG_UNIT_ID)) == ["Neuer Name"]


@pytest.mark.usefixtures("db", "location", "resource_type_v", "contributors_role_v")
def test_forward_person_links_normalised_in_order(import_file, client):
    """Person links keep their order and get normalised names.

    Plain-string fullNames become value dicts, and contact links also carry
    the linked record's email.
    """
    first_id, second_id = resource_data["creator"]
    contact_id = resource_data["contact"][0]

    import_file(
        "person1", {**person_data, "identifier": first_id, "fullName": ["John Bazooge"]}
    )
    import_file(
        "person2",
        {**person_data, "identifier": second_id, "fullName": ["Jane Bumbles"]},
    )
    import_file(
        "contact",
        {
            **person_data,
            "identifier": contact_id,
            "fullName": ["Kim Kontakt"],
            "email": ["kim@example.org"],
        },
    )
    import_file("resource", resource_data)

    linked = _forward(client, RESOURCE_ID)
    for field in ("mex:creator", "mex:contributor"):
        assert [(e["link_id"], e["display_value"]) for e in linked[field]] == [
            (first_id, [{"value": "John Bazooge"}]),
            (second_id, [{"value": "Jane Bumbles"}]),
        ], field

    contact = _entry(linked, "mex:contact", contact_id)
    assert contact["display_value"] == [{"value": "Kim Kontakt"}]
    assert contact["email"] == ["kim@example.org"]


@pytest.mark.usefixtures("db", "location", "resource_type_v", "contributors_role_v")
def test_backwards_pages_match_fetch_all(import_file, client):
    """Paging through backlinks yields exactly the all=true list, in order."""
    _import_parent_and_children(import_file)

    first = _backwards(client, PARENT_RESOURCE_ID, "mex:isPartOf", page=1, size=1)
    second = _backwards(client, PARENT_RESOURCE_ID, "mex:isPartOf", page=2, size=1)
    everything = _backwards(client, PARENT_RESOURCE_ID, "mex:isPartOf", all="true")

    assert {k: first[k] for k in ("total", "page", "size", "pages", "has_more")} == {
        "total": 2,
        "page": 1,
        "size": 1,
        "pages": 2,
        "has_more": True,
    }
    assert (second["page"], second["has_more"]) == (2, False)
    assert len(first["items"]) == len(second["items"]) == 1

    assert {
        k: everything[k] for k in ("total", "page", "size", "pages", "has_more")
    } == {
        "total": 2,
        "page": 1,
        "size": 2,
        "pages": 1,
        "has_more": False,
    }
    # Records are ordered by their (UUID) model id, not by import order, so only
    # the page/all agreement and the set of identifiers are asserted.
    assert first["items"] + second["items"] == everything["items"]
    assert {item["link_id"] for item in everything["items"]} == {
        RESOURCE_ID,
        SECOND_RESOURCE_ID,
    }
    titles = {item["link_id"]: _values(item) for item in everything["items"]}
    assert titles[SECOND_RESOURCE_ID] == ["Zweite Ressource"]


@pytest.mark.usefixtures("db", "location", "resource_type_v", "contributors_role_v")
def test_backwards_excludes_link_dropped_by_new_version(import_file, client):
    """A link present only in an older version of a record is not listed."""
    import_file(
        "parent-resource",
        {**resource_data, "identifier": PARENT_RESOURCE_ID, "isPartOf": []},
    )
    import_file("resource", resource_data)
    assert [
        item["link_id"]
        for item in _backwards(client, PARENT_RESOURCE_ID, "mex:isPartOf")["items"]
    ] == [RESOURCE_ID]

    import_file("resource-v2", {**resource_data, "isPartOf": []})

    paged = _backwards(client, PARENT_RESOURCE_ID, "mex:isPartOf")
    everything = _backwards(client, PARENT_RESOURCE_ID, "mex:isPartOf", all="true")
    assert (paged["items"], paged["total"], paged["has_more"]) == ([], 0, False)
    assert (everything["items"], everything["total"], everything["pages"]) == (
        [],
        0,
        0,
    )


@pytest.mark.usefixtures("db", "location", "resource_type_v", "contributors_role_v")
def test_backwards_rejects_invalid_requests(import_file, client):
    """Bad pagination and unsupported relationships are client errors."""
    import_file("resource", resource_data)
    url = f"/records/{_record_pid(RESOURCE_ID)}/display_data/backwards"

    for params in (
        {"page": 0},
        {"page": "abc"},
        {"size": 0},
        {"size": 101},
        {"size": "abc"},
    ):
        response = client.get(f"{url}/mex:isPartOf", query_string=params)
        assert response.status_code == 400, params

    assert client.get(f"{url}/mex:notAField").status_code == 400

    backwards_fields = current_app.config["FIELDS_LINKED_BACKWARDS"]
    other_type_fields = {
        field
        for record_type, fields in backwards_fields.items()
        if record_type != "resource"
        for field in fields
    } - set(backwards_fields.get("resource", []))
    assert other_type_fields, "Expected a backwards field of another record type"
    for field in sorted(other_type_fields):
        assert client.get(f"{url}/{field}").status_code == 400, field


@pytest.mark.usefixtures("db", "location", "resource_type_v", "contributors_role_v")
def test_forward_normalised(import_file, client):
    """?normalised returns each forward field in the landing page value shape."""
    no_record = str(current_app.config.get("NO_RECORD_STRING", "No record found"))

    import_file("org-unit", org_unit_data)
    import_file("resource", resource_data)
    url = f"/records/{_record_pid(RESOURCE_ID)}/display_data"

    raw = client.get(url).get_json()["linked_records"]
    response = client.get(url, query_string={"normalised": ""})
    assert response.status_code == 200
    normalised = response.get_json()["linked_records"]

    assert normalised.keys() == raw.keys()
    # Org units have no landing page, so they link by bare MEx identifier.
    assert normalised["mex:unitInCharge"] == [
        {
            "url": ORG_UNIT_ID,
            "display_data": org_unit_data["name"],
            "email": "",
            "core": "",
        },
        {
            "url": MISSING_UNIT_ID,
            "display_data": [{"value": no_record, "language": ""}],
            "email": "",
            "core": "",
        },
    ]


@pytest.mark.usefixtures("db", "location", "resource_type_v", "contributors_role_v")
def test_backwards_normalised(import_file, client):
    """?normalised reshapes backwards items and leaves pagination alone."""
    _import_parent_and_children(import_file)
    url = (
        f"/records/{_record_pid(PARENT_RESOURCE_ID)}"
        "/display_data/backwards/mex:isPartOf"
    )

    for params in ({"page": 1, "size": 1}, {"all": "true"}):
        raw = client.get(url, query_string=params).get_json()
        response = client.get(url, query_string={**params, "normalised": ""})
        assert response.status_code == 200, params
        normalised = response.get_json()

        assert {k: v for k, v in normalised.items() if k != "items"} == {
            k: v for k, v in raw.items() if k != "items"
        }
        assert normalised["items"] == _normalise_linked_data(raw["items"])

    # Resources have a landing page, so they link to it.
    assert {item["url"] for item in normalised["items"]} == {
        f"/records/mex/{RESOURCE_ID}",
        f"/records/mex/{SECOND_RESOURCE_ID}",
    }
    assert {item["core"] for item in normalised["items"]} == {"resource"}


@pytest.mark.usefixtures("db", "location")
def test_unknown_record_is_not_found(client):
    """An unknown Invenio PID is a 404, not a server error."""
    assert client.get("/records/abcde-fghij/display_data").status_code == 404
    assert (
        client.get(
            "/records/abcde-fghij/display_data/backwards/mex:isPartOf"
        ).status_code
        == 404
    )
