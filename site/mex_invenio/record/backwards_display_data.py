from flask import abort, g, jsonify, request
from flask.views import MethodView
from invenio_rdm_records.proxies import current_rdm_records_service

from mex_invenio.record.data_processing import _normalise_linked_data
from mex_invenio.services.display_data import DisplayDataResolver


class MexBackwardsDisplayData(MethodView):
    def get(self, record_id, field):
        normalised = "normalised" in request.args
        try:
            # If "all=true" is present, fetch all records and respond
            all_records = request.args.get("all", "false").lower() == "true"
            page = int(request.args.get("page", 1))
            size = int(request.args.get("size", 20))
        except ValueError:
            abort(400, description="Invalid pagination parameters")

        if page < 1 or not 1 <= size <= 100:
            abort(400, description="Invalid page or size")

        record_item = current_rdm_records_service.read(g.identity, record_id)

        resolver = DisplayDataResolver()

        try:
            result = resolver.resolve_backwards(
                record_item._record,
                field,
                page=page,
                size=size,
                all_records=all_records,
            )
        except ValueError as exc:
            abort(400, description=str(exc))

        if normalised:
            result["items"] = _normalise_linked_data(result["items"])

        return jsonify(result)
