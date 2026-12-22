import React, { useEffect, useState } from "react";

const STORAGE_KEY = "showMissingData";

// Shows/hides everything marked hidden_when_missing. Remembers the choice across pages.
export const MissingValuesToggle = ({ labels }) => {
  const [showMissing, setShowMissing] = useState(
    () => localStorage.getItem(STORAGE_KEY) === "true"
  );

  const [helpOpen, setHelpOpen] = useState(false);

  useEffect(() => {
    // The class goes on the page wrapper so it also covers the Jinja header.
    // Temporary until React owns the page layout.
    document
      .getElementById("landing_page")
      ?.classList.toggle("show-missing-data", showMissing);
    localStorage.setItem(STORAGE_KEY, showMissing);
  }, [showMissing]);

  return (
    <div id="missing_values_checkbox_wrapper">
      <div className="toggle-row">
        <label className="toggle">
          <input
            type="checkbox"
            checked={showMissing}
            onChange={event => setShowMissing(event.target.checked)}
          />
          <span className="track">
            <span className="state on muted">{labels.on}</span>
            <span className="thumb" />
            <span className="state off muted">{labels.off}</span>
          </span>
          <span className="label muted">{labels.showMissingValues}</span>
        </label>
      </div>

      {/* Button + aria-expanded/aria-controls is the accessible equivalent of
          details/summary, but lets the help sit on its own full-width row */}
      <button
        type="button"
        className="help-trigger muted"
        aria-expanded={helpOpen}
        aria-controls="missing-values-help"
        onClick={() => setHelpOpen(open => !open)}
      >
        {helpOpen ? "▾" : "▸"} {labels.missingValuesHelpTrigger}
      </button>

      {helpOpen && (
        <p id="missing-values-help" className="help muted">
          {labels.missingValuesHelp}
        </p>
      )}
    </div>
  );
};
