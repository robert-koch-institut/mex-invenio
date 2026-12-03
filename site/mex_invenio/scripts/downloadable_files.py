"""Helpers for listing the CSVs mirrored from the bucket's
'downloadable files-<version>' prefix (synced by s3_manager.py), for
the /downloads page.
"""

import json
import os

from flask import current_app

DATAPACKAGE_FILENAME = "datapackage.json"


def list_downloadable_files() -> list[dict]:
    """List the currently-mirrored downloadable CSVs.

    The files, their order, their titles and the date they were generated come from
    the Data Package descriptor (datapackage.json).
    """
    downloadable_files_dir = current_app.config.get("DOWNLOADABLE_FILES_DIR")
    if not downloadable_files_dir or not os.path.isdir(downloadable_files_dir):
        return []

    datapackage_path = os.path.join(downloadable_files_dir, DATAPACKAGE_FILENAME)
    try:
        with open(datapackage_path) as f:
            datapackage = json.load(f)
        resources = datapackage["resources"]
        # The package has a single creation date, which applies to all its files
        generated_at = datapackage.get("created")
    except Exception:
        current_app.logger.exception(
            f"Failed to read downloadable-files descriptor {datapackage_path}."
        )
        return []

    entries = []
    for resource in resources:
        filename = resource.get("path")

        if not isinstance(filename, str) or os.path.basename(filename) != filename:
            current_app.logger.warning(
                f"Skipping downloadable-files resource with invalid path {filename!r}."
            )
            continue

        path = os.path.join(downloadable_files_dir, filename)
        if not os.path.isfile(path):
            current_app.logger.warning(
                f"Skipping downloadable-files resource {filename}: file not found."
            )
            continue

        entry = {
            "filename": filename,
            "title": resource.get("title") or filename,
            "size": os.path.getsize(path),
            "url": f"/downloadable-files/{filename}",
            "generated_at": generated_at,
        }

        entries.append(entry)

    return entries
