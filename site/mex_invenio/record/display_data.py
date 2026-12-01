from flask import g, jsonify
from flask.views import MethodView
from invenio_rdm_records.proxies import current_rdm_records_service

from mex_invenio.services.display_data import DisplayDataResolver


class MexDisplayData(MethodView):
    def get(self, record_id):
        record_item = current_rdm_records_service.read(
            g.identity,
            record_id,
        )

        record = record_item._record

        display_data_resolver = DisplayDataResolver()
        data = display_data_resolver.resolve(record)
        return jsonify(data)
