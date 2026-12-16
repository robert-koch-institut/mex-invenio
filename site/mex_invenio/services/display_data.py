from typing import Any

from flask import current_app

from mex_invenio.record.utils import has_landing_page
from mex_invenio.services.record_lookup import MexRecordLookup, normalize_display_value


class DisplayDataResolver:
    def __init__(
        self,
        record_lookup=None,
    ) -> None:
        self.record_lookup = (
            record_lookup if record_lookup is not None else MexRecordLookup()
        )

    ## Resolve all, including all backwards linked records
    def resolve(self, record):
        record_type = record.get("metadata", {}).get("resource_type", {}).get("id")

        if not record_type:
            return {}

        display_data = self.resolve_forward(record)
        linked_records = display_data.get("linked_records", {})

        mex_id = record.get("custom_fields", {}).get("mex:identifier")

        backwards_fields = current_app.config.get("FIELDS_LINKED_BACKWARDS", {})

        ## Non paginated, just fetch everything
        # Turning this bit off would remove _just_ backwards links from the indexer
        if mex_id and record_type in backwards_fields:
            linked_records["backwards_linked"] = self._get_records_linked_backwards(
                record,
                mex_id,
                backwards_fields[record_type],
            )

        return {"linked_records": linked_records} if linked_records else {}

    ## Resolve all forwards linked data... bit confusing that this API
    # isn't paginated where the other one is I guess
    def resolve_forward(self, record):
        record_type = record.get("metadata", {}).get("resource_type", {}).get("id")

        if not record_type:
            return {}

        linked_records = self._get_linked_records(record)

        return {"linked_records": linked_records} if linked_records else {}

    ## Resolve JUST backwards linked records (for a given field) in a paginated manner
    def resolve_backwards(
        self,
        record,
        field,
        *,
        page=1,
        size=20,
        # If this is true, ignore pagination and return everything, here for parity with old landing page.
        all_records=False,
    ):
        mex_id = self._validate_backwards_relationship(record, field)

        if all_records:
            records = self.record_lookup.records_by_custom_field(record, field, mex_id)

            total = len(records)
            output_page = 1
            output_size = total
            pages = 1 if total else 0
            has_more = False
        else:
            pagination = self.record_lookup.paginated_records_by_custom_field(
                record,
                field,
                mex_id,
                page=page,
                size=size,
            )

            records = pagination.items
            total = pagination.total
            output_page = pagination.page
            output_size = pagination.per_page
            pages = pagination.pages
            has_more = pagination.has_next

        return {
            "items": self._format_backward_records(records),
            "total": total,
            "page": output_page,
            "size": output_size,
            "pages": pages,
            "has_more": has_more,
        }

    # Helper method extracting the validation that a particular field is valid as a backwards linked field, and returning the resolved/validated mex_id
    def _validate_backwards_relationship(self, record, field):
        mex_id = record.get("custom_fields", {}).get("mex:identifier")

        record_type = record.get("metadata", {}).get("resource_type", {}).get("id")

        backwards_fields = current_app.config.get("FIELDS_LINKED_BACKWARDS", {})

        supported_fields = {
            field_name for fields in backwards_fields.values() for field_name in fields
        }

        if field not in supported_fields:
            error_string = f"'{field}' is not a supported backwards relationship"
            raise ValueError(error_string)

        if field not in backwards_fields.get(record_type, []):
            error_string = (
                f"Backwards relationship '{field}' is not supported "
                f"for resource type '{record_type}'"
            )
            raise ValueError(error_string)

        if not mex_id:
            error_string = "Record has no MEx identifier"
            raise ValueError(error_string)

        return mex_id

    def _get_linked_records(self, record) -> dict[str, list[dict[str, Any]]]:
        """Get forward-linked records for a record during dumping."""
        records_fields: dict[str, list[dict[str, Any]]] = {}
        cf = record.get("custom_fields", {})
        record_type = record.get("metadata", {}).get("resource_type", {}).get("id", "")
        linked_record_ids = []
        record_linked_fields = []

        # Collect all linked record IDs
        for field in cf:
            if (
                current_app.config["FIELD_TYPES"].get(record_type, {}).get(field, "")
                == "identifier"
            ):
                linked_ids = cf.get(field)
                if linked_ids is not None:
                    record_linked_fields.append(field)
                    if isinstance(linked_ids, list):
                        linked_record_ids.extend(linked_ids)
                    else:
                        linked_record_ids.append(linked_ids)

        # Remove duplicates and batch fetch all linked records
        unique_linked_ids = list(set(linked_record_ids))
        if not unique_linked_ids:
            return records_fields

        linked_records = self.record_lookup.records_by_mex_identifiers(
            record, unique_linked_ids
        )
        # print("linked_records: ", linked_records)
        linked_records_map: dict[str, dict[str, Any]] = {}
        for r in linked_records:
            mex_id = r.json.get("custom_fields", {}).get("mex:identifier")
            if mex_id:
                linked_records_map[mex_id] = r.json

        # Process each field
        for field in record_linked_fields:
            raw_value = cf.get(field)
            if not raw_value:
                continue

            # TODO
            # This check was reinserted after if became clear that single values
            # were being passed. Should this not happen after normalisation?
            linked_record_ids = (
                raw_value if isinstance(raw_value, list) else [raw_value]
            )
            field_values = []

            # Deduplicate here, as this can be accessed independently now
            for linked_record_id in dict.fromkeys(linked_record_ids):
                linked_record = linked_records_map.get(linked_record_id)

                field_value = {
                    "link_id": linked_record_id,
                }

                if linked_record is not None:
                    record_type = (
                        linked_record.get("metadata", {})
                        .get("resource_type", {})
                        .get("id", None)
                    )

                    if has_landing_page(record_type):
                        field_value["core"] = record_type

                    # Try to find display value from props
                    display_value = (
                        self._get_record_title(linked_record) or linked_record_id
                    )
                else:
                    display_value = [
                        {
                            "value": current_app.config.get(
                                "NO_RECORD_STRING", "No record found"
                            ),
                        }
                    ]

                field_value["display_value"] = normalize_display_value(display_value)

                # Handle email for contact fields
                if linked_record and field == "mex:contact":
                    email = linked_record.get("custom_fields", {}).get("mex:email", "")
                    if email:
                        field_value["email"] = email

                field_values.append(field_value)

            if field_values:
                records_fields[field] = field_values

        return records_fields

    # Fetch records that are backwards linked (ALL)
    def _get_records_linked_backwards(self, record, mex_id, field_items):
        records_fields = {}

        for field in field_items:
            linked_records = self.record_lookup.records_by_custom_field(
                record, field, mex_id
            )

            field_values = self._format_backward_records(linked_records)

            if field_values:
                records_fields[field] = field_values

        return records_fields

    # Format backwards linked records (allowing for separate pagination)
    def _format_backward_records(self, linked_records):
        return [self._format_backward_record(record) for record in linked_records]

    def _format_backward_record(self, record):
        record_json = record.json if hasattr(record, "json") else record

        record_type = record_json.get("metadata", {}).get("resource_type", {}).get("id")

        record_core = record_type if has_landing_page(record_type) else ""
        identifier = record_json.get("custom_fields", {}).get("mex:identifier")

        record_title = self._get_record_title(record_json)
        display_value = record_title or identifier or "Unknown"

        return {
            "link_id": identifier,
            "display_value": normalize_display_value(display_value),
            "core": record_core,
        }

    # Return the first configured title field from configured title fields
    def _get_record_title(self, record_json):
        custom_fields = record_json.get("custom_fields", {})

        for field in current_app.config.get("TITLE_FIELDS", []):
            value = custom_fields.get(field)

            if value:
                return value

        return None
