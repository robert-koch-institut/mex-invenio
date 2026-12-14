from typing import TYPE_CHECKING

from flask import current_app, g
from invenio_pidstore.errors import PIDDoesNotExistError
from invenio_rdm_records.proxies import current_rdm_records_service

if TYPE_CHECKING:  # pragma: no cover
    from invenio_rdm_records.services.results import RDMRecordList


def _get_records_by_field(field_id: str, value) -> list:
    """Fetch records by a specific field and value or values."""
    escaped_field = field_id.replace(":", r"\:")

    if isinstance(value, list):
        values_str = " OR ".join([str(v) for v in value])
        search_query = f"custom_fields.{escaped_field}:({values_str})"
    else:
        search_query = f"custom_fields.{escaped_field}:{value}"

    results: RDMRecordList = current_rdm_records_service.search(
        g.identity, q=search_query, size=1000
    )

    all_records = []

    # Add records from first page
    all_records.extend(list(results))

    # Paginate through remaining pages
    while results.pagination.has_next:
        next_page_obj = results.pagination.next_page
        results = current_rdm_records_service.search(
            g.identity, q=search_query, page=next_page_obj.page, size=next_page_obj.size
        )
        all_records.extend(list(results))

    return all_records


def _get_record_by_mex_id(mex_id):
    """Fetch a record by either a single MEx id or a list of MEx ids."""
    results = _get_records_by_field("mex:identifier", mex_id)

    if isinstance(mex_id, str):
        if not results:
            msg = "rec"
            raise PIDDoesNotExistError(msg, mex_id)

        return results[0] if results else None
    return results


def get_landing_page_record_types() -> set[str]:
    """Return the entity types from UI_SETTINGS with has_landing_page: True."""
    return {
        record_type
        for record_type, settings in current_app.config.get("UI_SETTINGS", {}).items()
        if settings.get("has_landing_page", False)
    }


def has_landing_page(record_type: str | None) -> bool:
    """Does entity type have has_landing_page: True in UI_SETTINGS."""
    return (
        current_app.config.get("UI_SETTINGS", {})
        .get(record_type, {})
        .get("has_landing_page", False)
    )
