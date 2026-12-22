import json

from flask import abort, current_app, g, render_template, request
from flask.views import MethodView
from invenio_pidstore.errors import PIDDoesNotExistError
from invenio_rdm_records.proxies import current_rdm_records_service
from invenio_rdm_records.records.api import RDMRecord
from invenio_rdm_records.resources.serializers import UIJSONSerializer
from invenio_stats import current_stats

from mex_invenio.record.data_processing import normalise_record_data
from mex_invenio.record.landing_page import build_landing_page
from mex_invenio.record.utils import _get_record_by_mex_id, has_landing_page


class MexRecord(MethodView):
    def __init__(self) -> None:
        self.template = "invenio_app_rdm/records/detail.html"

    def get(self, mex_id, as_json=False):
        version_id = request.args.get("version_id", None)
        normalised = "normalised" in request.args

        # Establish the version_id as an integer if it is provided
        if version_id:
            try:
                version_id = int(version_id)
            except ValueError:
                version_id = None

        if version_id:
            # Try to fetch the record by mex_id and version_id
            # Note: RDMRecord.model_cls is used to access the underlying SQLAlchemy model,
            # this is because RDMRecord api methods expect a PID and not a mex_id.
            record = RDMRecord.model_cls.query.filter(
                RDMRecord.model_cls.json["custom_fields"]["mex:identifier"].as_string()
                == mex_id,
                RDMRecord.model_cls.index == version_id,
            ).one_or_none()

            if not record:
                abort(404)
            pid = record.json["id"]
        else:
            # Version_id is not provided, fetch the latest record by mex_id
            try:
                record = _get_record_by_mex_id(mex_id)
            except PIDDoesNotExistError:
                abort(404)
            except Exception:  # pragma: no cover
                abort(500)

            pid = record["id"]  # type: ignore
        record_item = current_rdm_records_service.read(g.identity, pid)

        # emit a record view stats event
        emitter = current_stats.get_event_emitter("record-view")
        if emitter is not None:
            emitter(current_app, record=record_item._record, via_api=False)

        ui_serializer = UIJSONSerializer()
        record_ui = ui_serializer.serialize_object(record_item.data)
        record = json.loads(record_ui)

        data = normalise_record_data(record)
        record_type = (
            record.get("metadata", {}).get("resource_type", {}).get("id", None)
        )

        if as_json:
            if normalised:
                record["normalised"] = data
            return record

        if has_landing_page(record_type):
            return render_template(
                self.template,
                record=record,
                is_preview=False,
                data=data,
                landing_page=build_landing_page(record, data),
            )

        # Return normalised JSON for records without a dedicated landing page.
        record["normalised"] = data
        return record
