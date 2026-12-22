# 🧩 Configuration Documentation Template

This document describes the configuration constants used for defining entity display settings, export options, and related behavior.

## ⚙️ Constants Overview

| Constant                            | 	Type	            | Purpose                                                                                                                                                                                                      |
|-------------------------------------|-----------------|--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| `UI_SETTINGS`                       | 	dict            | 	Defines the configuration for how different entity types are displayed in the user interface — including labels, fields, icons, cards, and templates.                                                        |
| `APP_RDM_DETAIL_SIDE_BAR_TEMPLATES` | 	list[str]       | 	Lists custom templates for invenio standard side bar cards. Only the standard Invenio side bar cards are included. Templates are placed in `/templates/semantic-ui/invenio_app_rdm/records/details/side_bar` |
| `APP_RDM_RECORD_EXPORTERS`          | 	dict[str, dict] | 	Configures available data export formats (e.g. JSON, CSV), including serializer, filename pattern, and MIME type.                                                                                            |
| `ENTITIES`                          | 	list[str]       | 	Lists all entity types recognized by the MEX data model. Used for validation and filtering.                                                                                                                  |
| `TITLE_FIELDS`                      | 	list[str]       | 	Ordered list of field names used to derive a display title for a record (checked in sequence).                                                                                                               |
| `DISCLAIMER`                        | 	str             | 	Generic disclaimer text displayed below metadata, stating that information is provided as-is.                                                                                                                |

## 🧱 UI_SETTINGS

`UI_SETTINGS` defines how different entity types are presented in the user interface, including both records with dedicated landing pages and supporting records.

For entities with dedicated landing pages (i.e. "resource", "activity", "bibliographicresource"), this includes layout (the main section and the side bar), field mapping, icons, labels and templates.

Each entity type can have its own configuration object. Entity types without explicit configuration use the default behaviour.

### 🧩 Structure Overview

```
UI_SETTINGS = {
    "<core_record_type>": {
        "label": "<Display label>",
        "landing_page": True,
        "header": { ... },
        "special_fields": { ... },
        "main": { ... },
        "side_bar": { ... },
    },
    ...
}
```
The landing_page property determines whether records of an entity type have a dedicated landing page. If omitted, the page will render as a supporting record.

### 🧭 Entity Configuration Structure

Each entity configuration (e.g. `UI_SETTINGS["resource"]`) includes the following keys:

| Key            | Required | Type            | Description                                                                                                                                                                                                           |
|----------------|----------|-----------------|-----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| label          | ✓       | str             | User-facing label for this type of records (e.g "Publication")                                                                                                                                                        |
| landing_page   | -        | bool            | Marks the entity type as "core": it has a dedicated landing page, and references to it link there.                                                                                                                    |
| header         | -        | dict            | Record header: type tags, title, description, details and identifiers (see header below).                                                                                                                             |
| special_fields | ✓       | dict[str, dict] | Field metadata outside the cards: URI prefixes for external IDs (used by EXT_IDS). The header itself is configured in `header`.                                                                                       |
| main           | ✓       | dict[str, dict] | Cards in the main section of the landing page                                                                                                                                                                         |
| side_bar       | ✓       | dict[str, dict] | Cards displayed in the side bar (right column) of the record details page - only custom cards are listed here; standard Invenio cards are listed in the `APP_RDM_DETAIL_SIDE_BAR_TEMPLATES` (see: Constants Overview) |

### 🧩 landing_page

If provided, records of this entity type have a dedicated landing page, and references to these records are presented as links to their landing pages.

If omitted, the entity type is treated as a supporting record type.

For example:

```python
UI_SETTINGS = {
    "example_entity": {
        "label": "Example Entity",
        "landing_page": True,
        # Additional entity configuration
    },
}
```

Entity types with dedicated landing pages also require a corresponding icon at `static/icons/<entity_type>-record.svg`.

Changes to whether an entity type has a dedicated landing page are
reflected in newly fetched linked display data without requiring
records to be reindexed.

However, consumers that still rely on indexed display data require
the relevant records to be reindexed before their links reflect the
new configuration.

### 🧩 header

Fields shown above the cards, read from the record values like card properties.

| Key              | Type | Description                                                                                                                          |
|------------------|------|--------------------------------------------------------------------------------------------------------------------------------------|
| tags             | list | Tags after the type tag. `fields` are joined with "/", `label` is the tooltip, and `colors` maps a raw value to a background colour. |
| title            | str  | Field for the page title.                                                                                                            |
| alternativeTitle | str  | Optional field shown under the title.                                                                                                |
| description      | dict | `field`, optional `maxLength` (show more/less), and `labels.empty`.                                                                  |
| details          | list | Properties (`field`, `label`) shown as "Label: value" under the description.                                                         |
| identifiers      | list | Properties shown as ID tags after the missing values toggle.                                                                         |

```python
"header": {
    "tags": [
        {
            "fields": ["mex:resourceTypeGeneral", "mex:resourceTypeSpecific"],
            "label": _("Resource type"),
        },
        {"fields": ["mex:accessRestriction"], "colors": ACCESS_RESTRICTION_COLORS},
    ],
    "title": "mex:title",
    "alternativeTitle": "mex:alternativeTitle",
    "description": {
        "field": "mex:description",
        "maxLength": 600,
        "labels": {"empty": _("noDescription")},
    },
    "details": [
        {"field": "mex:language", "label": _("Language")},
        {"field": "mex:created", "label": _("Created")},
    ],
    "identifiers": [
        {"field": "mex:meshId", "label": "MESH ID"},
    ],
},
```

Only `title` is required. A type without `header` gets just the type tag and title.
The type tag (icon and label) always comes first, from the entity's `label` and
`static/icons/<entity_type>-record.svg`.

### 🧩 special_fields

These fields appear in the template outside of the cards. They are **not** added automatically and must be implemented manually.

```
"special_fields": {
    "TITLE": {"field": "mex:title"},
    "DESCRIPTION": {"field": "mex:description"},
    "ACCESS_RESTRICTION": {"field": "mex:accessRestriction"},
    ...
}
```

| Key      | Required | Type      | Description                                                                                                                                                               |
|----------|----------|-----------|---------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| _key_    | ✓       | str       | Internal identifier for a special field (e.g. "TITLE", "LANGUAGE")                                                                                                        |
| field    | ✓       | str       | Metadata field (e.g. "mex:title")                                                                                                                                         |
| prefixes | -        | list[str] | List of recognised URI prefixes for external link values (used to extract the display value (e.g. `D000026`), from the link (e.g. `http://id.nlm.nih.gov/mesh/D000026`) ) |

#### ✨ ACCESS RESTRICTION COLOUR MAP

The special `ACCESS_RESTRICTION` field includes an additional property, `color_map`, which maps the values of the mex:accessRestriction field to colors used as the background for the access tag.

### 🧩 Cards

Cards are configured separately for the main section (`main`) and
the side bar (`side_bar`) of a landing page.

Only MEx cards are configured here. Standard Invenio side bar
cards are configured through `APP_RDM_DETAIL_SIDE_BAR_TEMPLATES`.

Three approaches to card rendering are supported:

- **Generic cards** — display a configurable list of metadata
  properties using the default React card renderer.
- **Grouped cards** — display multiple sections of metadata
  properties within a single card.
- **Custom cards** — set `renderer` to select a specialised React
  card renderer.

#### Card configuration

| Key          | Required          | Type           | Description                                                                                                                      |
|--------------|-------------------|----------------|----------------------------------------------------------------------------------------------------------------------------------|
| `<card_id>`  | Yes               | str            | Identifier of the card within its column.                                                                                        |
| `title`      | Yes               | str            | Display title of the card.                                                                                                       |
| `icon`       | Yes               | str            | Icon filename, relative to `static/icons/`.                                                                                      |
| `renderer`   | No                | str            | Name of a custom React renderer registered in `CardRenderer.js` (e.g. `"contact"`). Defaults to the generic or grouped renderer. |
| `labels`     | No                | dict[str, str] | Translated labels passed to the renderer as `labels`. `empty` overrides the default "no value" message for the card.             |
| `properties` | For generic cards | list[dict]     | Metadata properties displayed by the card.                                                                                       |
| `components` | For grouped cards | list[dict]     | Sections displayed within the card.                                                                                              |

Custom card renderers may have additional configuration
requirements.

#### Generic cards

Generic cards are the default when no custom renderer or container
type has been specified.

```json
"creators": {
    "title": _("Creators"),
    "icon": "creators.svg",
    "properties": [
        {
            "field": "mex:creator",
            "label": _("creator.singular"),
        },
    ],
},
```

Generic cards support both forward and backwards relationships,
language-aware display values and expandable lists.

#### Grouped cards

Grouped cards allow related properties to be presented in
separate sections within a single card.

```json
"relations": {
    "type": "container",
    "title": "Relations",
    "icon": "relations.svg",
    "components": [
        {
            "title": "Part of",
            "properties": [
                {"field": "mex:isPartOf"},
            ],
        },
        {
            "title": "Includes",
            "properties": [
                {
                    "field": "mex:isPartOf",
                    "is_backwards_linked": True,
                },
            ],
        },
    ],
},
```

Each section supports the following configuration:

| Key | Required | Type | Description |
|---|---|---|---|
| `title` | No | str | Heading displayed above the section. |
| `properties` | Yes | list[dict] | Metadata properties displayed within the section. |

Sections use the same property rendering behaviour as generic
cards.

The existing `"type": "component"` configuration on individual
sections may be retained, but is not required by the React
renderer.

Sections do not currently support independent icons, custom
card renderers or further nested groups.

#### Custom cards

A custom renderer can be specified where the generic or grouped
renderer does not provide the required functionality.

```json
"variables": {
    "title": _("Variables"),
    "icon": "variables.svg",
    "renderer": "variables",
    "labels": {
      "explore": _("exploreVariables"),
      "empty": _("NoVariablesAssociatedWithThisDataset")
    },
    "properties": [
        {"field": "mex:usedIn", "is_backwards_linked": True},
    ],
},
```

No template is needed. Every card receives the same props: its
configuration (with labels translated on the backend), plus shared
page values such as the record id, language and record values.
The renderer picks out what it needs. See
`templates/semantic-ui/invenio_app_rdm/records/details/components/cards/README.md`.

### 🧩 Properties

Each entry in a properties list defines a metadata field and its
display options.

```json
"properties": [
    {"field": "mex:creator", "label": "Author"},
    {"field": "mex:license", "label": "License"},
    {
        "field": "mex:method",
        "labels": {
          "empty": _("methodNotProvided")
        },
    },
]
```

| Key                   | Required | Type           | Description                                                                                            |
|-----------------------|----------|----------------|--------------------------------------------------------------------------------------------------------|
| `field`               | Yes      | str            | Metadata field (e.g. `mex:creator`). Custom renderers may also support derived display properties.     |
| `label`               | No       | str            | Display label. If omitted, values are displayed without a label.                                       |
| `context`             | No       | str            | Translation context for the property label. Defaults to the current entity type.                       |
| `display`             | No       | str            | How values are shown. `"tags"` renders the raw values as tags (e.g. keywords). Defaults to a list.     |
| `labels`              | No       | dict[str, str] | Translated labels for the property. `empty` overrides the card's "no value" message.                   |
| `is_backwards_linked` | No       | bool           | Indicates that the property represents the inverse of the specified relationship. Defaults to `False`. |
| `prefixes`            | No       | list[str]      | Recognised URI prefixes used when normalising external link values.                                    |

`labels.empty` changes the message displayed for missing
values, but does not affect whether the property is hidden when
missing metadata is hidden.

Custom renderers must explicitly implement support for any
additional property display options.

## 🧾 Example Configuration Snippet

Below is an illustrative entity configuration block, illustrating all supported keys and options:

```
UI_SETTINGS = {
    "example_entity": {
        "label": "Example Entity",
        "landing_page": True,
        "header": {
            "title": "mex:title",
            "description": {"field": "mex:description", "maxLength": 600},
        },
        "special_fields": {
            "TITLE": {"field": "mex:title"},
            "DESCRIPTION": {"field": "mex:description"},
        },
        "main": {
            "basic_info": {
                "title": "Basic Information",
                "icon": "info.svg",
                "properties": [
                    {"field": "mex:title", "label": "Title"},
                    {"field": "mex:description", "label": "Description"},
                ],
            },
            "relations": {
                "type": "container",
                "title": "Relations",
                "icon": "relations.svg",
                "components": [
                    {
                        "title": "Part Of",
                        "properties": [{"field": "mex:isPartOf"}],
                    },
                    {
                        "title": "Includes",
                        "properties": [{"field": "mex:isPartOf", "is_backwards_linked": True}],
                    },
                ],
            },
        },
        "side_bar": {
            "contact": {
                "title": "Contact",
                "renderer": "contact",
                "icon": "contact.svg",
                "properties": [{"field": "mex:contact"}],
            },
        },
    },
}
```
