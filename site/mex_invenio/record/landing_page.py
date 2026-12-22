"""Build the landing page config for React from UI_SETTINGS.

Nothing here knows about specific cards: every card gets its UI_SETTINGS
config with labels translated, and the page gets the record values once.
Renderers pick out what they need on the frontend.
"""

from typing import Any

from flask import current_app, url_for
from flask_babel import gettext, npgettext, pgettext
from invenio_i18n.proxies import current_i18n

COLUMNS = ("main", "side_bar")


# Port of the smart_translate macro from mex_detail.
# Centralising in python and performing where possible BEFORE frontend.
def smart_translate(context: str, msgid: str) -> str:
    """Contextually translate labels."""
    if ".singular" in msgid:
        plural_msgid = msgid.replace(".singular", ".plural")
    else:
        plural_msgid = msgid + ".plural"

    plural_result = npgettext(context, msgid, plural_msgid, 1)
    if plural_result != msgid:
        return plural_result

    ctx_result = pgettext(context, msgid)
    if ctx_result != msgid:
        return ctx_result

    return gettext(msgid)


def _labels(config: dict) -> dict[str, str]:
    """Translate a config's optional labels dict, e.g. {"empty": ...}."""
    return {key: gettext(msgid) for key, msgid in config.get("labels", {}).items()}


def _properties(properties: list[dict], context: str) -> list[dict[str, Any]]:
    """Translated property config."""
    return [
        {
            "field": prop["field"],
            "label": smart_translate(prop.get("context", context), prop["label"])
            if "label" in prop
            else None,
            "labels": _labels(prop),
            "display": prop.get("display"),
            "isBackwardsLinked": prop.get("is_backwards_linked", False),
        }
        for prop in properties
    ]


def _card(name: str, card: dict, resource_type: str) -> dict[str, Any]:
    """One card's config, same shape as UI_SETTINGS with labels translated."""
    grouped = card.get("type") == "container"

    result: dict[str, Any] = {
        "name": name,
        "renderer": card.get("renderer", "grouped" if grouped else "generic"),
        "iconSrc": url_for("static", filename="icons/" + card["icon"]),
        "title": smart_translate(resource_type, card["title"])
        if grouped
        else gettext(card["title"]),
        "labels": _labels(card),
    }

    if grouped:
        result["components"] = [
            {
                "title": smart_translate(resource_type, component["title"])
                if "title" in component
                else None,
                "properties": _properties(component["properties"], resource_type),
            }
            for component in card["components"]
        ]
    else:
        result["properties"] = _properties(card["properties"], resource_type)

    return result


def _header(header: dict, settings: dict, resource_type: str) -> dict[str, Any]:
    """Header config: field names plus translated labels, like cards."""
    return {
        "typeLabel": gettext(settings["label"]),
        "typeIconSrc": url_for("static", filename=f"icons/{resource_type}-record.svg"),
        "tags": [
            {**tag, "label": gettext(tag["label"]) if "label" in tag else None}
            for tag in header.get("tags", [])
        ],
        "title": header["title"],
        "alternativeTitle": header.get("alternativeTitle"),
        "description": {
            **header["description"],
            "labels": _labels(header["description"]),
        }
        if "description" in header
        else None,
        "details": _properties(header.get("details", []), resource_type),
        "identifiers": _properties(header.get("identifiers", []), resource_type),
    }


def _header_fields(header: dict) -> set[str]:
    """Every record field the header shows."""
    fields = {header["title"], header.get("alternativeTitle")}
    fields.update(field for tag in header.get("tags", []) for field in tag["fields"])
    if "description" in header:
        fields.add(header["description"]["field"])
    fields.update(prop["field"] for prop in header.get("details", []))
    fields.update(prop["field"] for prop in header.get("identifiers", []))
    fields.discard(None)
    return fields


def _value_fields(card: dict, field_types: dict) -> list[str]:
    """Fields a card shows from the record itself.

    Linked fields ("identifier") are fetched by the frontend from the display
    data API, backwards and forward.
    """
    sections = card.get("components", [card])
    return [
        prop["field"]
        for section in sections
        for prop in section["properties"]
        if not prop.get("is_backwards_linked", False)
        and field_types.get(prop["field"]) != "identifier"
    ]


def build_landing_page(record: dict, data: dict) -> dict[str, Any]:
    """Config and values for the React landing page, cards in UI_SETTINGS order."""
    resource_type = record["metadata"]["resource_type"]["id"]
    settings = current_app.config["UI_SETTINGS"][resource_type]
    columns = {column: settings.get(column, {}) for column in COLUMNS}

    field_types = current_app.config.get("FIELD_TYPES", {}).get(resource_type, {})

    fields = {
        field
        for cards in columns.values()
        for card in cards.values()
        for field in _value_fields(card, field_types)
    }

    header = settings.get("header", {"title": "mex:title"})
    fields |= _header_fields(header)

    return {
        "recordId": record["id"],
        "language": str(current_i18n.language),
        "pageSize": current_app.config.get("VALUES_DISPLAYED_DEFAULT", 3),
        # We have a standard "empty" label
        "labels": {
            "empty": smart_translate(resource_type, "noValueProvided"),
            # Landing page defaults
            "showMissingValues": gettext("showMissingValues"),
            "missingValuesHelpTrigger": gettext("missingValuesHelpTrigger"),
            "missingValuesHelp": gettext("missingValuesHelp"),
            "on": gettext("toggleOn"),
            "off": gettext("toggleOff"),
            # Header labels
            "showMore": gettext("Show more"),
            "showLess": gettext("Show less"),
        },
        "header": _header(header, settings, resource_type),
        # Normalised values for the config's own (non-linked) fields
        "values": {field: data[field] for field in fields if field in data},
        # Raw custom fields, as already served by the record JSON endpoint
        "customFields": record.get("custom_fields", {}),
        "columns": {
            column: [_card(name, card, resource_type) for name, card in cards.items()]
            for column, cards in columns.items()
        },
    }
