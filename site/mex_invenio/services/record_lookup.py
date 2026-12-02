from __future__ import annotations

from typing import TYPE_CHECKING

from sqlalchemy import and_

if TYPE_CHECKING:
    from flask_sqlalchemy.pagination import Pagination
    from invenio_rdm_records.records.models import RDMRecordMetadata


# Splitting out display data generation requires SOME lookup methods shared with the MexDumper
def normalize_display_value(display_value):
    """Normalize display_value to ensure consistent object structure.

    Args:
        display_value: Can be a string, dict, or list of strings/dicts

    Returns:
        List of dicts with 'language' and 'value' keys
    """
    if display_value is None:
        return []

    if not isinstance(display_value, list):
        display_value = [display_value]

    normalized_values = []
    for item in display_value:
        if isinstance(item, dict) and "value" in item:
            # Already in correct format
            normalized_values.append(item)
        elif isinstance(item, str):
            # Convert string to object format
            normalized_values.append({"value": item})
        else:
            # Fallback for other types
            normalized_values.append({"value": str(item)})

    return normalized_values


## Log was unused in these methods in MexDumper, we would need to pass the logger in to add it back
class MexRecordLookup:
    def __init__(self) -> None:
        self._record_cache: dict[str, RDMRecordMetadata] = {}

    def invalidate(self, mex_id):
        self._record_cache.pop(mex_id, None)

    def records_by_mex_identifiers(self, source, mex_ids):
        results = []

        query_for = []
        for mex_id in mex_ids:
            if self._record_cache.get(mex_id):
                # log.append("Cache hit for MEx ID: " + mex_id)
                results.append(self._record_cache[mex_id])
            else:
                query_for.append(mex_id)

        if len(query_for) == 0:
            return results

        # log.append("Querying for MEx IDs: " + str(query_for))
        db_query = self.latest_versions_query(source).filter(
            source.model_cls.json["custom_fields"]
            .op("->>")("mex:identifier")
            .in_(query_for),
        )
        db_results = db_query.all()
        # log.append("DB results found: " + str(len(db_results)))

        for res in db_results:
            mex_id = res.json.get("custom_fields", {}).get("mex:identifier")
            self._record_cache[mex_id] = res
            results.append(res)

        return results

    def latest_versions_query(self, source):
        """Query the latest version of each record.

        The records table has a row per version, so without this a record is found
        once per version, and through links that only its older versions have.
        """
        model = source.model_cls
        state = source.versions_model_cls
        return model.query.join(
            state,
            and_(state.parent_id == model.parent_id, state.latest_id == model.id),
        )

    def _query_records_by_custom_field(self, source, name, value):
        # PERFORMANCE FIX: Use @> (contains) operator instead of ? (key exists) operator
        # The @> operator uses the GIN index on custom_fields, providing ~4000x speedup

        # Check if the field is configured as multiple=True (array field)
        from sqlalchemy import cast
        from sqlalchemy.dialects.postgresql import JSONB

        from mex_invenio.custom_fields.custom_fields import RDM_CUSTOM_FIELDS_BY_NAME

        field_config = RDM_CUSTOM_FIELDS_BY_NAME.get(name)

        # Determine if field stores arrays or single values
        is_multiple = (
            getattr(field_config, "_multiple", False) if field_config else True
        )

        # For array fields (multiple=True), match array structure: {"field": ["value"]}
        # For single-value fields, match plain value: {"field": "value"}
        # Use .op('@>') to explicitly use the JSONB containment operator
        if is_multiple:
            # Array field: wrap value in array
            db_query = self.latest_versions_query(source).filter(
                source.model_cls.json["custom_fields"].op("@>")(
                    cast({name: [value]}, JSONB)
                )
            )
        else:
            # Single-value field: use plain value
            db_query = self.latest_versions_query(source).filter(
                source.model_cls.json["custom_fields"].op("@>")(
                    cast({name: value}, JSONB)
                )
            )

        return db_query

    # Split out record getter to call to query with .all()
    def records_by_custom_field(self, source, name, value):
        return self._query_records_by_custom_field(source, name, value).all()

    # And a paged response
    def paginated_records_by_custom_field(
        self,
        source,
        name,
        value,
        *,
        page=1,
        size=20,
    ) -> Pagination:
        return (
            self._query_records_by_custom_field(source, name, value)
            .order_by(source.model_cls.id)
            .paginate(
                page=page,
                per_page=size,
                max_per_page=100,
                error_out=False,
            )
        )
