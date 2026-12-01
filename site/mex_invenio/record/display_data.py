from flask import g, jsonify
from flask.views import MethodView
from invenio_rdm_records.proxies import current_rdm_records_service


class MexDisplayData(MethodView):
    def get(self, record_id):
        record_item = current_rdm_records_service.read(
            g.identity,
            record_id,
        )

        return jsonify(record_item._record.display_data)
