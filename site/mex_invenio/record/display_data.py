from flask import g, jsonify
from flask.views import MethodView
from invenio_rdm_records.proxies import current_rdm_records_service
from invenio_search import current_search_client
from invenio_search.utils import build_alias_name


class MexDisplayData(MethodView):
    def get(self, record_id):
        record_item = current_rdm_records_service.read(
            g.identity,
            record_id,
        )

        record = record_item._record

        res = current_search_client.get(
            index=build_alias_name(record.index._name),
            id=record.id,
            params={"_source_includes": "display_data"},
        )

        return jsonify(res["_source"]["display_data"])
