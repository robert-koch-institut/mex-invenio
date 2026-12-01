from flask import current_app

from mex_invenio.record.utils import has_landing_page

from mex_invenio.services.record_lookup import MexRecordLookup, normalize_display_value


class DisplayDataResolver:
    def __init__(self, record_lookup=None) -> None:
        self.record_lookup = (
            record_lookup if record_lookup is not None else MexRecordLookup()
        )

    def resolve(self, record):
        """Generate display data from linked records."""
        record_type = record.get("metadata", {}).get("resource_type", {}).get("id", "")
        if not record_type:
            # log.append("No resource type found, skipping linked records data")
            return None

        # Get the record type to determine which fields to process
        FIELDS_LINKED_BACKWARDS = current_app.config.get("FIELDS_LINKED_BACKWARDS", {})

        # if not FIELDS_LINKED_BACKWARDS:
        #    log.append("No backwards linked records configuration found")

        linked_records_data = {}

        linked_records = self._get_linked_records(record)
        linked_records_data.update(linked_records)

        # Process backward-linked records
        mex_id = record.get("custom_fields", {}).get("mex:identifier")
        if mex_id and record_type in FIELDS_LINKED_BACKWARDS:
            field_items = FIELDS_LINKED_BACKWARDS[record_type]
            backwards_linked = self._get_records_linked_backwards(
                record, mex_id, field_items
            )
            linked_records_data["backwards_linked"] = backwards_linked

        # Return the linked records data directly (keeping same shape as before for backwards compatibility)
        return {"linked_records": linked_records_data} if linked_records_data else {}

    def _get_linked_records(self, record):
        """Get forward-linked records for a record during dumping."""
        records_fields = {}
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
        linked_records_map = {}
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

            for linked_record_id in linked_record_ids:
                display_value = False
                linked_record = linked_records_map.get(linked_record_id)

                field_value = {
                    "link_id": linked_record_id,
                }

                if linked_record:
                    record_type = (
                        linked_record.get("metadata", {})
                        .get("resource_type", {})
                        .get("id", None)
                    )

                    if has_landing_page(record_type):
                        field_value["core"] = record_type

                    # Try to find display value from props
                    if "TITLE_FIELDS" not in current_app.config:
                        # log.append(
                        #    "I don't know which fields are the titles; returning not changed."
                        # )
                        return records_fields
                    for title_field in current_app.config.get("TITLE_FIELDS", []):
                        if title_field in linked_record.get("custom_fields", {}):
                            display_value = linked_record["custom_fields"][title_field]
                            break
                    if not display_value:
                        display_value = [{"value": linked_record_id}]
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

    def _get_records_linked_backwards(self, record, mex_id, field_items):
        """Get backward-linked records for a record during display data lookup."""
        records_fields = {}

        for field in field_items:
            # Find records that reference this mex_id in the given field
            # print("field: ", field)
            linked_records = self.record_lookup.records_by_custom_field(
                record, field, mex_id
            )
            # print("linked_records: ", linked_records)

            if not linked_records:
                continue

            field_values = []
            for r in linked_records:
                display_value = None
                record_json = r.json if hasattr(r, "json") else r
                # print("record_json: ", record_json)

                record_type = (
                    record_json.get("metadata", {})
                    .get("resource_type", {})
                    .get("id", None)
                )

                record_core = record_type if has_landing_page(record_type) else None

                if "TITLE_FIELDS" not in current_app.config:
                    # log.append(
                    #    "I don't know which fields are the titles; returning not changed."
                    # )
                    return records_fields
                for f in current_app.config.get("TITLE_FIELDS", []):
                    display_value = record_json.get("custom_fields", {}).get(f, None)
                    if display_value:
                        field_values.append(
                            {
                                "link_id": record_json.get("custom_fields", {}).get(
                                    "mex:identifier"
                                ),
                                "display_value": normalize_display_value(display_value),
                                "core": record_core or "",
                            }
                        )
                        break

                if display_value is None:
                    identifier = record_json.get("custom_fields", {}).get(
                        "mex:identifier"
                    )
                    field_values.append(
                        {
                            "link_id": identifier,
                            "display_value": [{"value": identifier}]
                            if identifier
                            else [{"value": "Unknown"}],
                            "core": record_core or "",
                        }
                    )

            if field_values:
                records_fields[field] = field_values

        return records_fields
