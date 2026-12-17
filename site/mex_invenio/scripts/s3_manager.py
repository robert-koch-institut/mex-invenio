"""This script fetches a single dump from an S3 store, generates a diff file
 and imports it to the server.

### How to Run
To execute the script, run:
pipenv run invenio shell site/mex_invenio/scripts/s3_manager.py

### Requirements
Before running the script, there is a number of environment variables you can set:
- **S3 Credentials**:
  - `MEX_IMPORT_BUCKET`: the name of the S3 bucket
  - `MEX_IMPORT_AWS_KEY_ID`: your AWS access key ID
  - `MEX_IMPORT_AWS_SECRET`: your AWS secret access key
  - `MEX_IMPORT_REGION_NAME`: the AWS region where your bucket is located, optional and defaults to
   `eu-central-1`
  - `MEX_IMPORT_ENDPOINT_URL`: optional, if you are using a custom S3 endpoint
- Make sure you also have added email (used for uploading data on mex) in your file via MEX_IMPORT_EMAIL

You can store these credentials in a `.env` file,
"""

import json
import logging
import os
import re
import shutil
import sys
from datetime import datetime, timezone

import boto3
import click
from dotenv import load_dotenv
from flask import current_app
from packaging.version import Version

from mex_invenio.scripts.diff_manager import generate_diff
from mex_invenio.scripts.import_data import import_data
from mex_invenio.scripts.initial_import import initial_import
from mex_invenio.scripts.utils import (
    DOWNLOADABLE_FILES_STATE_KEY,
    _duration_seconds,
    _error_details,
    _read_state,
    _update_state,
    _write_state,
    get_installed_model_version,
    get_subdir_by_order,
    get_timestamp,
    read_json_file,
    setup_file_logging,
    write_json_file,
)

logger = logging.getLogger(__name__)
logger.setLevel(logging.INFO)

envvar_prefix = "MEX_IMPORT_"


def get_s3_client_and_config():
    load_dotenv()

    s3_config = {
        "aws_access_key_id": os.getenv(envvar_prefix + "AWS_KEY_ID"),
        "aws_secret_access_key": os.getenv(envvar_prefix + "AWS_SECRET"),
        "region_name": os.getenv(envvar_prefix + "REGION_NAME", "eu-central-1"),
        "endpoint_url": os.getenv(envvar_prefix + "ENDPOINT_URL"),
    }
    bucket = os.getenv(envvar_prefix + "BUCKET")
    email = os.getenv(envvar_prefix + "EMAIL")

    # Get rid of the None values that weren't provided
    s3_config = {k: v for k, v in s3_config.items() if v is not None}

    if not all(
        [
            bucket,
            email,
            "aws_access_key_id" in s3_config,
            "aws_secret_access_key" in s3_config,
        ]
    ):
        msg = "Missing required configurations (bucket, aws_access_key, aws_secret_key, email)."
        logger.error(msg)
        raise ValueError(msg)

    s3_client = boto3.client("s3", **s3_config)

    return s3_client, email, bucket


def import_pending_diffs(s3_download_folder: str, user_email: str) -> bool:
    """Import all pending diff files in chronological order, oldest first."""
    diffs_root = os.path.join(s3_download_folder, "diffs")

    pending = []
    for dirpath, _, filenames in os.walk(diffs_root):
        if "diff.ndjson" not in filenames or "metadata.json" not in filenames:
            continue

        dir_name = os.path.basename(dirpath)
        if not re.match(r"^\d+$", dir_name):
            continue

        try:
            with open(os.path.join(dirpath, "metadata.json")) as f:
                metadata = json.load(f)
                model_version = metadata["model_version"]
        except Exception as e:
            logger.error(
                f"Skipping {dirpath}: could not read model_version from metadata: {e}"
            )
            continue

        pending.append((dir_name, model_version, os.path.join(dirpath, "diff.ndjson")))

    pending.sort(key=lambda x: x[0])  # oldest timestamp first
    logger.info(f"Found {len(pending)} pending diff(s) to import.")

    for _, model_version, diff_file in pending:
        logger.info(f"Importing {diff_file} (model: {model_version})")
        result = import_data(model_version, user_email, diff_file)

        if not result:
            logger.error(f"Failed to import {diff_file}. Stopping.")
            return False

        diff_dir = os.path.dirname(diff_file)
        rel = os.path.relpath(diff_dir, diffs_root)
        history_path = os.path.join(s3_download_folder, "history", rel)
        os.makedirs(os.path.dirname(history_path), exist_ok=True)
        shutil.move(diff_dir, history_path)
        logger.info(f"Moved {diff_file} to {history_path}")

    return True


METADATA_KEY_PATTERN = re.compile(r"publisher-(\d+\.\d+)/metadata\.json$")


def get_model_metadata_files(contents):
    """Return all bucket entries whose key matches 'publisher-<model_version>/metadata.json'."""
    matches = []
    for bucket_file in contents:
        if METADATA_KEY_PATTERN.search(bucket_file["Key"]):
            matches.append(bucket_file)
    return matches


def is_older_model_version(model_version: str, installed_version: str) -> bool:
    """Whether model_version ('<major>.<minor>') predates the installed one.

    Compared numerically, so '4.10' is newer than '4.9'.
    """
    return Version(model_version) < Version(installed_version)


def sync_downloadable_files(s3_client, s3_bucket, contents, model_version) -> bool:
    """Mirror the bucket's 'downloadable files-<model_version>/' prefix onto disk.

    Downloads every file under that prefix (CSVs and the datapackage.json
    describing them) into a tmp directory, then atomically swaps it into
    Only the installed model version's prefix is synced, so the files of
    older model versions are never downloaded.
    Downloads every file under that prefix (CSVs and the datapackage.json
    describing them) into a tmp directory, then atomically swaps it into
    place so nginx and the /downloads page never see a half-written set.
    The outcome is recorded in the "downloadable_files" section of
    .import_state, which has its own status so a failed download never
    blocks imports.
    Does nothing if DOWNLOADABLE_FILES_DIR isn't configured (e.g. local dev).
    """
    downloadable_files_dir = current_app.config.get("DOWNLOADABLE_FILES_DIR")
    if not downloadable_files_dir:
        return True

    prefix = f"downloadable files-{model_version}/"
    s3_download_folder = current_app.config.get("S3_DOWNLOAD_FOLDER", "s3_downloads")
    os.makedirs(s3_download_folder, exist_ok=True)
    state_file = os.path.join(s3_download_folder, ".import_state")
    started_at = datetime.now(timezone.utc).isoformat()

    def record_state(status: str, **details) -> None:
        finished_at = datetime.now(timezone.utc).isoformat()
        section = {
            "status": status,
            "started_at": started_at,
            "finished_at": finished_at,
            "duration_seconds": _duration_seconds(started_at, finished_at),
            "model_version": model_version,
            "prefix": prefix,
            "directory": downloadable_files_dir,
            **details,
        }
        _update_state(state_file, DOWNLOADABLE_FILES_STATE_KEY, section)

    entries = [e for e in contents if e["Key"].startswith(prefix)]

    if not entries:
        logger.info(f"No downloadable files found for model version {model_version}.")
        record_state("no_files")
        return True

    tmp_dir = f"{downloadable_files_dir}.tmp-{get_timestamp()}"
    os.makedirs(tmp_dir, exist_ok=True)

    filenames = []
    try:
        for entry in entries:
            filename = entry["Key"].removeprefix(prefix)
            if not filename or filename.endswith("/"):
                continue
            s3_client.download_file(
                s3_bucket, entry["Key"], os.path.join(tmp_dir, filename)
            )
            filenames.append(filename)
    except Exception as e:
        logger.error(f"Failed to sync downloadable files: {e}")
        shutil.rmtree(tmp_dir, ignore_errors=True)
        record_state("failed", error=_error_details(e))
        return False

    old_dir = f"{downloadable_files_dir}.old-{get_timestamp()}"
    if os.path.isdir(downloadable_files_dir):
        os.rename(downloadable_files_dir, old_dir)
    os.rename(tmp_dir, downloadable_files_dir)
    if os.path.isdir(old_dir):
        shutil.rmtree(old_dir, ignore_errors=True)

    files = [
        {
            "name": filename,
            "size": os.path.getsize(os.path.join(downloadable_files_dir, filename)),
        }
        for filename in sorted(filenames)
    ]
    record_state(
        "success",
        counts={"files": len(files), "bytes": sum(f["size"] for f in files)},
        files=files,
    )

    logger.info(
        f"Synced {len(files)} downloadable file(s) to {downloadable_files_dir}."
    )
    return True


def _download_items_file(
    s3_client,
    s3_bucket,
    metadata_file,
    download_path,
    model_version,
    dump_folder,
    tmp_dump_path,
):
    """Move the downloaded metadata out of tmp and fetch the matching items.ndjson.

    Returns the final dump directory path on success, or None on failure (in
    which case the permanent download dir is cleaned up).
    """
    perm_download_path = os.path.join(download_path, model_version, dump_folder)
    os.makedirs(os.path.dirname(perm_download_path), exist_ok=True)
    shutil.move(tmp_dump_path, perm_download_path)
    new_items_file = os.path.join(perm_download_path, "items.ndjson")
    new_items_key = metadata_file["Key"].replace("metadata.json", "items.ndjson")

    try:
        s3_client.download_file(s3_bucket, new_items_key, new_items_file)
    except Exception as e:
        logger.error(f"Failed to download file {new_items_file}: {e}")
        shutil.rmtree(perm_download_path)
        return None

    perm_download_folder_name = os.path.join(
        download_path, model_version, dump_folder.removeprefix("draft-")
    )
    os.rename(perm_download_path, perm_download_folder_name)
    return perm_download_folder_name


def _bootstrap_initial_import(
    s3_client,
    s3_bucket,
    metadata_file,
    download_path,
    processed_path,
    s3_download_folder,
    model_version,
    dump_folder,
    tmp_dump_path,
    user_email,
) -> bool:
    """First-ever import for a model version: no processed baseline exists yet.

    generate_diff() can never produce a baseline on its own (it requires one
    to already exist), so a vanilla environment would otherwise loop forever
    on "No processed dump found" without this. Downloads the full dump and
    imports it directly via initial_import.py (no per-record lookups needed -
    nothing can already exist), then seeds processed/ with this same dump so
    tomorrow's run has a baseline to diff against and the normal nightly flow
    takes over from here on.

    Not safely retriable mid-way: if the process dies between initial_import
    succeeding and the processed/ move below, the next run would attempt this
    again against the same (already-imported) file, creating duplicate
    records - initial_import.py does no identifier lookups by design. The
    window between those two steps is minimal (local state write + move).
    """
    downloaded_dir = _download_items_file(
        s3_client,
        s3_bucket,
        metadata_file,
        download_path,
        model_version,
        dump_folder,
        tmp_dump_path,
    )
    if not downloaded_dir:
        return False

    items_file = os.path.join(downloaded_dir, "items.ndjson")
    state_file = os.path.join(s3_download_folder, ".import_state")
    started_at = datetime.now(timezone.utc).isoformat()
    details = {
        "kind": "initial",
        "model_version": model_version,
        "import_file": items_file,
    }
    _write_state(state_file, "in_progress", started_at=started_at, **details)

    counts = None
    error = None
    try:
        counts = initial_import(user_email, items_file)
    except Exception as e:
        logger.exception(f"Initial import failed for {items_file}.")
        error = _error_details(e)

    finished_at = datetime.now(timezone.utc).isoformat()
    details["duration_seconds"] = _duration_seconds(started_at, finished_at)
    if not counts:
        if error:
            details["error"] = error
        _write_state(
            state_file,
            "failed",
            started_at=started_at,
            finished_at=finished_at,
            **details,
        )
        logger.error(
            f"Initial import failed for {items_file}; leaving it in downloaded/ "
            "for the next run to retry."
        )
        return False

    _write_state(
        state_file,
        "success",
        started_at=started_at,
        finished_at=finished_at,
        counts=counts,
        **details,
    )

    rel = os.path.relpath(downloaded_dir, download_path)
    destination = os.path.join(processed_path, rel)
    os.makedirs(os.path.dirname(destination), exist_ok=True)
    shutil.move(downloaded_dir, destination)
    logger.info(
        f"Initial import succeeded; seeded processed baseline at {destination}."
    )
    return True


def _write_public_status(had_download_errors: bool) -> None:
    """Write a small nginx-servable summary of this run's outcome.

    Combines the download outcome (this run) with the last recorded import
    outcome (from import_data.py's own .import_state file, which may be
    older than this run if there was nothing new to import today). Written
    atomically since nginx serves this file directly from the shared volume
    it's mounted on (see helm-invenio's import-job.yaml / web-deployment.yaml).
    The file is public, so only non-sensitive import details (status, kind,
    timestamps, counts) are copied across - not file paths or error messages.
    Does nothing if INVENIO_IMPORT_STATUS_DIR isn't configured (e.g. local dev).
    """
    status_dir = current_app.config.get("IMPORT_STATUS_DIR")
    if not status_dir:
        return

    s3_download_folder = current_app.config.get("S3_DOWNLOAD_FOLDER", "s3_downloads")
    import_state = _read_state(os.path.join(s3_download_folder, ".import_state")) or {}
    import_status = import_state.get("status")

    if had_download_errors or import_status in ("failed", "in_progress"):
        overall_status = "failed"
    else:
        overall_status = "success"

    payload = {
        "last_run_at": datetime.now(timezone.utc).isoformat(),
        "status": overall_status,
        "download": {"status": "failed" if had_download_errors else "success"},
        "import": {
            "status": import_status,
            "kind": import_state.get("kind"),
            "started_at": import_state.get("started_at"),
            "finished_at": import_state.get("finished_at"),
            "counts": import_state.get("counts"),
        },
    }

    try:
        os.makedirs(status_dir, exist_ok=True)
        tmp_path = os.path.join(status_dir, ".import-status.json.tmp")
        write_json_file(tmp_path, payload)
        os.replace(tmp_path, os.path.join(status_dir, "import-status.json"))
    except OSError as e:
        logger.error(f"Failed to write public status file: {e}")


@click.command("manage_s3_files")
def manage_s3_files():
    """Main function to download the latest file from S3, compare, and manage local storage."""
    # Get the download folder from config
    s3_download_folder = current_app.config.get("S3_DOWNLOAD_FOLDER", "s3_downloads")

    # Create directories and set up logging at start
    for sub_dir in ["logs", "downloaded", "processed", "diffs", "history"]:
        sub_dir = os.path.join(s3_download_folder, sub_dir)
        os.makedirs(sub_dir, exist_ok=True)

    log_dir = os.path.join(s3_download_folder, "logs")

    file_handler = setup_file_logging(log_dir, name="s3_manager")
    logger.addHandler(file_handler)
    logger.info("Starting S3 sync.")

    # Load s3_client and config
    try:
        s3_client, user_email, s3_bucket = get_s3_client_and_config()
    except ValueError:
        # Config mis-configured
        _write_public_status(had_download_errors=True)
        return
    except Exception as e:
        logger.error(f"Failed to initialise S3 client: {e}")
        _write_public_status(had_download_errors=True)
        sys.exit(1)

    try:
        response = s3_client.list_objects_v2(Bucket=s3_bucket)
    except Exception as e:
        # Possible network issue, try again
        logger.error(f"Failed to list S3 bucket contents: {e}")
        _write_public_status(had_download_errors=True)
        sys.exit(1)

    if "Contents" not in response:
        logger.info("No files found in the bucket.")
        _write_public_status(had_download_errors=False)
        return

    download_path = os.path.join(s3_download_folder, "downloaded")
    processed_path = os.path.join(s3_download_folder, "processed")

    installed_model_version = get_installed_model_version()
    had_download_errors = False

    if not sync_downloadable_files(
        s3_client, s3_bucket, response["Contents"], installed_model_version
    ):
        had_download_errors = True

    # Get every model-version dump available in the bucket
    metadata_files = get_model_metadata_files(response["Contents"])

    if not metadata_files:
        logger.info("No metadata files found in the bucket.")
        _write_public_status(had_download_errors=had_download_errors)
        return

    for metadata_file in metadata_files:
        # Dumps of older model versions can never be imported, so don't fetch them.
        # The version is in the key, so nothing has to be downloaded to find this out.
        key_version = METADATA_KEY_PATTERN.search(metadata_file["Key"]).group(1)
        if is_older_model_version(key_version, installed_model_version):
            logger.info(
                f"Skipping {metadata_file['Key']}: model version {key_version} is "
                f"older than installed version {installed_model_version}."
            )
            continue

        # Create tmp draft downloaded location for dump
        dump_folder = f"draft-{get_timestamp()}"
        # e.g. s3_downloads/downloaded/tmp/draft-20260430104905
        tmp_dump_path = os.path.join(download_path, "tmp", dump_folder)
        os.makedirs(tmp_dump_path, exist_ok=True)
        logger.info(f"Fetching metadata: {metadata_file['Key']}")

        # Download metadata file
        new_metadata_file = os.path.join(tmp_dump_path, "metadata.json")

        try:
            s3_client.download_file(s3_bucket, metadata_file["Key"], new_metadata_file)
        except Exception as e:
            logger.error(f"Failed to download file {new_metadata_file}: {e}")
            shutil.rmtree(tmp_dump_path)
            had_download_errors = True
            continue

        try:
            new_model_version, new_checksum, new_timestamp = read_json_file(
                new_metadata_file
            )
        except Exception as e:
            logger.error(f"Failed to read file {new_metadata_file}: {e}")
            shutil.rmtree(tmp_dump_path)
            continue

        if new_model_version != installed_model_version:
            # A newer version than we process/diff -- just cache the dump so
            # it's already available locally once this version becomes
            # installed (upgrade transition).
            logger.info(
                f"Model version {new_model_version} is newer than installed "
                f"version {installed_model_version}; downloading only."
            )
            if not _download_items_file(
                s3_client,
                s3_bucket,
                metadata_file,
                download_path,
                new_model_version,
                dump_folder,
                tmp_dump_path,
            ):
                had_download_errors = True
            continue

        # From here on: only for the dump matching the installed model version.

        # Prefer the last processed dump for this model version; fall back to the
        # globally most recent processed dump (of any version) so that the first
        # dump of a newly-introduced model version diffs against the last known
        # good state during a version upgrade.
        last_processed_path = get_subdir_by_order(
            os.path.join(processed_path, new_model_version)
        ) or get_subdir_by_order(processed_path)

        if not last_processed_path:
            logger.info(
                "No processed dump found anywhere - treating this as a "
                "first-time bootstrap for a vanilla environment."
            )
            if not _bootstrap_initial_import(
                s3_client,
                s3_bucket,
                metadata_file,
                download_path,
                processed_path,
                s3_download_folder,
                new_model_version,
                dump_folder,
                tmp_dump_path,
                user_email,
            ):
                had_download_errors = True
            continue

        most_recent_metadata_file = os.path.join(last_processed_path, "metadata.json")

        try:
            _, last_checksum, last_timestamp = read_json_file(most_recent_metadata_file)
        except Exception as e:
            logger.error(f"Failed to read file {most_recent_metadata_file}: {e}")
            shutil.rmtree(tmp_dump_path)
            continue

        # Only download/diff/import if there is a new dump
        if new_checksum == last_checksum and new_timestamp == last_timestamp:
            logger.info(
                "Dump is unchanged (checksum and timestamp match); nothing to import."
            )
            shutil.rmtree(tmp_dump_path)
            continue

        logger.info(
            f"New dump detected (model={new_model_version}, timestamp={new_timestamp}, "
            f"checksum={new_checksum}). Previous: timestamp={last_timestamp}, checksum={last_checksum}."
        )

        if not _download_items_file(
            s3_client,
            s3_bucket,
            metadata_file,
            download_path,
            new_model_version,
            dump_folder,
            tmp_dump_path,
        ):
            had_download_errors = True
            continue

        # Compute diff file
        diff_file = generate_diff(new_model_version)

        if not diff_file:
            logger.error(
                f"Error creating diff file for model version: {new_model_version}."
            )
            continue

        successful_import = import_pending_diffs(s3_download_folder, user_email)

        if not successful_import:
            logger.error("Failed to import pending diffs.")

    logger.info("S3 sync complete.")

    _write_public_status(had_download_errors)

    if had_download_errors:
        sys.exit(1)


if __name__ == "__main__":  # pragma: no cover
    manage_s3_files()
