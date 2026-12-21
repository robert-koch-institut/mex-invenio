import json
import urllib.parse
from functools import wraps

from flask import (
    Blueprint,
    abort,
    current_app,
    g,
    make_response,
    redirect,
    render_template,
    request,
    url_for,
)
from invenio_access.permissions import system_identity
from invenio_pidstore.errors import (
    PIDDoesNotExistError,
    PIDUnregistered,
)
from invenio_rdm_records.proxies import current_rdm_records_service
from invenio_rdm_records.resources.config import (
    error_handlers as rdm_error_handlers,
)

from mex_invenio.record.backwards_display_data import MexBackwardsDisplayData
from mex_invenio.record.display_data import MexDisplayData
from mex_invenio.record.record import MexRecord
from mex_invenio.scripts.downloadable_files import list_downloadable_files
from mex_invenio.services.search import MexSearchOptions


# Decorator which can be used to wrap a function to return JSONP responses.
def jsonp(f):
    """Wraps JSONified output for JSONP."""

    @wraps(f)
    def decorated_function(*args, **kwargs):
        callback = request.args.get("callback", False)
        if callback:
            content = (
                str(callback) + "(" + str(f(*args, **kwargs).data.decode("utf-8")) + ")"
            )
            return current_app.response_class(
                content, mimetype="application/javascript"
            )
        return f(*args, **kwargs)

    return decorated_function


#
# Registration
#
def create_blueprint(app):
    @app.before_request
    def force_search():
        if request.path == "/search":
            return search_global()  # returns a Response, bypassing normal routing
        return None

    """Register blueprint routes on app."""
    blueprint = Blueprint(
        "mex_invenio",
        __name__,
        template_folder="./templates",
    )

    # Ideally we would overwrite /records/<record_id>, however blueprints are loaded
    # in a non-deterministic way. Therefore, there is a redirect in the nginx config
    # that redirects /records/<record_id> to /records/pid/<record_id>.
    # see (/docker/nginx/conf.d/default.conf)
    blueprint.add_url_rule(
        "/records/pid/<record_id>",
        view_func=redirect_to_mex,
    )

    blueprint.add_url_rule(
        "/records/mex/<mex_id>",
        view_func=MexRecord.as_view("mex_view"),
    )

    blueprint.add_url_rule(
        "/records/mex/<mex_id>/json",
        view_func=MexRecord.as_view("mex_json_view"),
        defaults={"as_json": True},
    )

    blueprint.add_url_rule("/search/activities", view_func=search_activities)

    blueprint.add_url_rule(
        "/search/bibliographic-resources", view_func=search_bibliographic_resources
    )

    # this overrides the /search route to point to our global search page
    blueprint.add_url_rule(
        "/search",
        view_func=search_global,
    )

    blueprint.add_url_rule("/search/resources", view_func=search_resources)

    blueprint.add_url_rule("/search/variables", view_func=search_variables)

    blueprint.add_url_rule("/query/api/<resource_type>", view_func=os_query_api)

    blueprint.add_url_rule("/downloads/", view_func=downloads)

    # Pages used to have a URL per language; keep old links and bookmarks working
    blueprint.add_url_rule(
        "/<any(about, contact, 'data-privacy', accessibility, imprint, downloads):page>"
        "/<any(en, de):lang>",
        view_func=legacy_language_url_redirect,
        strict_slashes=False,
    )

    return blueprint


# Add API only endpoint?
def create_api_blueprint(_app):
    blueprint = Blueprint(
        "mex_invenio_api",
        __name__,
    )

    blueprint.add_url_rule(
        "/records/<record_id>/display_data",
        view_func=MexDisplayData.as_view("mex_display_data"),
    )

    blueprint.add_url_rule(
        "/records/<record_id>/display_data/backwards/<field>",
        view_func=MexBackwardsDisplayData.as_view("mex_backwards_display_data"),
    )

    # Map service errors (unknown PID, permission denied, deleted record) to the
    # same JSON responses as the RDM records API.
    for error, handler in rdm_error_handlers.items():
        blueprint.register_error_handler(error, handler)

    return blueprint


def legacy_language_url_redirect(page, lang):
    path = "/downloads/" if page == "downloads" else f"/{page}"
    return redirect(f"{path}?ln={lang}", code=301)


def downloads():
    return render_template(
        "mex_invenio/downloads.html", downloadable_files=list_downloadable_files()
    )


def search_activities():
    return render_template("mex_invenio/search/activities.html")


def search_bibliographic_resources():
    return render_template("mex_invenio/search/bibliographic-resources.html")


def search_global():
    return render_template("mex_invenio/search/global.html")


def search_resources():
    return render_template("mex_invenio/search/resources.html")


def search_variables():
    return render_template("mex_invenio/search/variables.html")


# mapping from URL query arguments on the /query/api/<resource_type> endpoint
# to the resource_type used in the OpenSearch query.
URL_RESOURCE_TYPE_MAP = {
    "bibliographic-resources": "bibliographicresource",
    "activities": "activity",
    "resources": "resource",
    "variables": "variable",
    "global": ["bibliographicresource", "activity", "resource", "variable"],
}


@jsonp
def os_query_api(resource_type):
    """Execute an OpenSearch query for the given resource type."""
    q = None
    # if this is a POST, read the contents out of the body
    if request.method == "POST":
        q = request.json
    # if there is a source param, load the json from it
    elif "source" in request.values:
        try:
            q = json.loads(urllib.parse.unquote(request.values["source"]))
        except ValueError:
            abort(400)

    search_opts = MexSearchOptions()

    if q is None:
        # If no query is provided, use a match_all query
        q = {"query": {"match_all": {}}}

    rt = URL_RESOURCE_TYPE_MAP.get(resource_type)
    if rt is None:
        abort(400, description=f"Resource type '{resource_type}' is not supported.")

    # Define search parameters
    search_params = {"raw": q, "resource_type": rt}

    # Perform the search
    search_result = current_rdm_records_service.search(
        identity=system_identity, params=search_params, search_opts=search_opts
    )

    # print("####################################")
    # print(search_result)
    #
    # print("####################################")
    # print(search_result._results.to_dict())
    #
    # from speaklater import _LazyString
    # def custom_serialiser(obj):
    #     if isinstance(obj, _LazyString):
    #         return str(obj)

    # Access the search results
    result = search_result._results.to_dict()
    response = make_response(json.dumps(result), 200)
    response.headers["Content-Type"] = "application/json"
    return response


def redirect_to_mex(record_id):
    """Redirects to the MEX view based on the record ID.

    Also passes the version id if it is not the latest record.
    """
    record = None

    try:
        record = current_rdm_records_service.read(g.identity, record_id)
    except (PIDDoesNotExistError, PIDUnregistered):
        abort(404)
    except Exception as e:  # pragma: no cover
        current_app.logger.exception("Unknown error occurred.", extra={"error": e})
        abort(500)

    try:
        mex_id = record.data["custom_fields"]["mex:identifier"]
    except Exception as e:  # pragma: no cover
        current_app.logger.exception(f"No mex id for the record {e}.")
        abort(500)

    if not record.data["versions"]["is_latest"]:
        # If the record is not the latest version, include version id
        return redirect(
            url_for(
                ".mex_view", mex_id=mex_id, version_id=record.data["versions"]["index"]
            )
        )

    return redirect(url_for(".mex_view", mex_id=mex_id))
