from flask import g, jsonify
from flask.views import MethodView
from invenio_rdm_records.proxies import current_rdm_records_service

from mex_invenio.services.display_data import DisplayDataResolver


# API only endpoint class
class MexDisplayData(MethodView):
    def get(self, record_id):
        record_item = current_rdm_records_service.read(g.identity, record_id)

        resolver = DisplayDataResolver()

        return jsonify(resolver.resolve_forward(record_item._record))
