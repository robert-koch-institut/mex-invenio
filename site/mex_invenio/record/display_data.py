from flask import g, jsonify, request
from flask.views import MethodView
from invenio_rdm_records.proxies import current_rdm_records_service

from mex_invenio.record.data_processing import _normalise_linked_data
from mex_invenio.services.display_data import DisplayDataResolver


# API only endpoint class
class MexDisplayData(MethodView):
    def get(self, record_id):
        normalised = "normalised" in request.args

        record_item = current_rdm_records_service.read(g.identity, record_id)

        resolver = DisplayDataResolver()

        result = resolver.resolve_forward(record_item._record)

        if normalised and result:
            result["linked_records"] = {
                field: _normalise_linked_data(values)
                for field, values in result["linked_records"].items()
            }

        return jsonify(result)
