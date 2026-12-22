# React card rendering

## Motivation

Historically, MEx landing page cards have been rendered using
Jinja templates, with linked record display data generated during
indexing and stored alongside the indexed record.

This couples the presentation of linked records to the indexing
process, and requires increasingly complex template implementations
as new display requirements are introduced.

Moving card rendering to React and resolving linked display data
through dedicated API endpoints is intended to:

- Reduce the dependency of record presentation on indexing.
- Allow linked record information to be resolved when requested.
- Avoid loading complete backwards-linked record lists when only
  a preview is required.
- Reuse display, interaction and layout components across cards.
- Make alternative card renderers easier to implement.
- Reduce duplication between landing pages and supporting record
  displays.

## Current implementation

As an incremental migration, the landing page layout remains
controlled by Jinja, but MEx cards are rendered by a single React
root (`LandingPage.js`).

`UI_SETTINGS` continues to determine which cards are displayed,
their positions and their metadata properties.

`build_landing_page()` (`site/mex_invenio/record/landing_page.py`)
turns the configuration into a serialisable payload, translating
labels on the backend. It knows nothing about individual card
types. The payload contains:

- `columns`: the cards for `main` and `side_bar`, in configuration
  order, each with its translated config and `renderer`.
- Shared page values: `recordId`, `language`, `pageSize`, the
  default `labels.empty`, normalised `values` for the configured
  non-linked fields, and the record's raw `customFields`.

Linked values (forward and backwards) are not included. Cards
fetch them from the display data API.

The payload is written once to `#landing-page-root` as
`data-landing-page`. Jinja renders one slot per column
(`data-card-column`) containing a placeholder for each card, built
from the same payload.

`LandingPage` portals each column's cards into its slot, rendering
`CardRenderer` with `{ ...shared, ...cardConfig }`.

```text
UI_SETTINGS
    |
    v
build_landing_page()  ->  data-landing-page on #landing-page-root
    |
    v
core_landing_page.html (column slots + placeholders)
    |
    v
LandingPage (single root, portals into slots)
    |
    v
CardRenderer
    |
    v
GenericCard / GroupedCard / Custom renderer
```

The column slots are temporary, until React owns the page layout.

## Linked display data

Display data resolution has been extracted into the Python
`DisplayDataResolver` service, allowing the same resolution logic
to be used by the indexing process and the API.

Forward relationships are available through:

```text
GET /api/records/<record_id>/display_data
```

Backwards relationships are available independently and support
pagination:

```text
GET /api/records/<record_id>/display_data/backwards/<field>?page=1&size=3
```

A complete list can also be requested using `all=true`, primarily
to support the existing "Show all" behaviour.

These endpoints use the Invenio record identifier, rather than
the MEx identifier.

React Query manages the fetching and caching of display data.
All cards are rendered within one React root and share a single
query client, so cards reuse the same forward display data request.

Backwards-linked records are initially fetched as a preview.
The complete list is requested when the user expands it.

Indexed display data has not yet been removed, as other parts of
the application still depend on it.

## Card renderers

### GenericCard

The default renderer displays a configured list of metadata
properties, including both forward and backwards relationships.

### GroupedCard

Displays multiple sections of properties within a single card.

GroupedCard shares its data fetching and property rendering
behaviour with GenericCard, rather than implementing a separate
mechanism for resolving grouped metadata.

### Custom renderers

Custom renderers provide behaviour that cannot be expressed
through the standard property configuration alone.

The currently implemented custom renderers are:

| Renderer      | Purpose                                                       |
|---------------|---------------------------------------------------------------|
| VariablesCard | Related variables and navigation to the variable search page. |
| ContactCard   | Contact details, email interactions and the contact reminder. |
| KeywordsCard  | Specialised presentation of themes and keywords.              |
| CoverageCard  | Derived age range presentation, composed with GenericCard.    |

Where possible, custom renderers should compose or reuse
existing card components rather than reproduce their behaviour.

Not all institution-specific display requirements necessarily
need to become generic configuration options.

## Shared components

The React implementation separates several responsibilities:

| Component                                     | Responsibility                                                                                        |
|-----------------------------------------------|-------------------------------------------------------------------------------------------------------|
| `useCardData`                                 | Fetching display data and resolving configured properties.                                            |
| `ResolvedCardProperty`                        | Rendering a resolved property, including missing values and selecting the appropriate value renderer. |
| `DisplayValue` / `DisplayValues`              | Rendering individual values and collections of values.                                                |
| `BackwardsDisplayValues`                      | Rendering backwards-linked records with expandable previews.                                          |
| `CardContainer`                               | Shared card layout, loading, error and missing states.                                                |
| `CardSection`                                 | Grouping properties within a card.                                                                    |
| `CardProperties`, `CardProperty`, `CardValue` | Shared layout primitives.                                                                             |

These components can also be reused outside of landing page
cards, including in the supporting record modal.

## Extending the card system

Before implementing a new renderer, consider whether the
requirement can be met through:

1. Configuration of a GenericCard.
2. Configuration of a GroupedCard.
3. Composition of an existing renderer with additional
   display behaviour.
4. A new custom renderer.

New custom renderers should be registered in `CardRenderer.js` and
selected with `renderer` in `UI_SETTINGS`. No template is required.

Renderers receive the card's config and the shared page values, and
should derive what they need from those (for example from
`properties`, `values`, `customFields` or `labels`) rather than
requiring new backend props.

## Separation of responsibilities

The intention is to maintain a distinction between the data
model, configuration and presentation layers.

- The **data model** describes the metadata and relationships
  represented by a record.
- **Backend services** resolve records and their relationships.
- **UI_SETTINGS** describes which metadata should be presented
  and how the landing page is configured.
- **`build_landing_page()`** translates configured labels and
  serialises the card configuration and record values for React.
- **Jinja templates** currently provide the page layout, card slots
  and loading placeholders.
- **React components** implement presentation, interaction and
  display-specific transformations.

Presentation-only values do not necessarily need to be added
to the underlying data model. For example, CoverageCard combines
minimum and maximum typical age values into a derived age range
for display.

## Future development

The current approach provides a foundation for further changes:

- Investigate more extensible registration and composition of
  custom renderers.
- Remove dependencies on indexed display data where possible.
- Evaluate the performance and accessibility implications of
  client-side record rendering.
- Lay out the cards in React from `columns`, removing the per-card
  slots, then move the page header into React.
- Generalise keywords as a property-level `display: "tags"` option.
- Allow the institution's entry point to inject its custom renderers
  into `CardRenderer`.
- Optionally fetch record values from an API in parallel instead of
  embedding them in the page.
- Make card width explicit in `UI_SETTINGS` (e.g. `"span": "full"`) instead of
  relying on flex-grow and GroupedCard's hardcoded `long` class.
- Potentially include some way to set max (responsive) column count in the config

These changes can be undertaken independently of the initial
migration of individual cards.
