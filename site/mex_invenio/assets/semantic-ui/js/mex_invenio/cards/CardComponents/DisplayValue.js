import React, { useState } from 'react';
import { Button } from 'semantic-ui-react';
import { getDisplayTitle } from "../displayUtils"; // TODO potentially prefer a "./utils"


// TODO I've tweaked this but it makes several assumptions about calling code which is not ideal for composable components.
const DisplayValues = ({
  values,
}) => {
  // We need to ensure this check happens BEFORE we attempt to access values as an array
  if (!Array.isArray(values)) {
    values = [values]
  }

  const maxVisible = 3;
  const total = values.length;
  const visible = values.slice(0, maxVisible);
  const hidden = values.slice(maxVisible);
  const [showAll, setShowAll] = useState(false);

  return (
    <div className="card-prop-value"
      style={{
        display: 'flex',
        flexDirection: "column",
        gap: "1rem"
      }}
    >
      {visible.map((v, index) => (
        <DisplayValue
          key={index}
          v={v}
        />
      ))}

      {hidden.length > 0 && (
        <>
          <div className="more-values" style={{ display: showAll ? 'block' : 'none' }}>
            {hidden.map((v, index) => (
              <DisplayValue
                key={maxVisible + index}
                v={v}
              />
            ))}
          </div>

          <Button
            className="link-like"
            onClick={() => setShowAll(!showAll)}
          >
            {showAll ? 'Show less ▲' : `Show all (${total}) ▼`}
          </Button>
        </>
      )}
    </div>
  );
};

const DisplayValue = ({ v, language = "en" }) => {
  const supportRecordHandler = (mex_id, combined_title) => {
    window.dispatchEvent(
      new CustomEvent("supportRecord:update", {
        detail: { mex_id, combined_title }
      })
    );
  };

  // This used to hardcode to en anyway... we can probably make sure these change
  const combinedTitle = getDisplayTitle(v.display_data, language);

  // ─────────────────────────
  // Simple external link
  // ─────────────────────────
  if (v.url && v.url.includes("http")) {
    return (
      <a
        href={v.url}
        title={combinedTitle}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Open link: ${combinedTitle}`}
      >
        {combinedTitle}
      </a>
    );
  }

  // ─────────────────────────
  // Internal link with “core” icon
  // ─────────────────────────
  if (v.url && v.core) {
    return (
      <a
        href={v.url}
        title={combinedTitle}
        aria-label={`Open ${combinedTitle}`}
      >
        <div className="tags">
          <span className="tag">
            <img
              className="ui image icon--text"
              src={`/static/icons/${v.core}-record.svg`}
              alt=""
              role="presentation"
            />
            <span className="sr-only">
              {window.APP_CONFIG?.core_entities?.[v.core] ?? v.core}
            </span>
          </span>
          {combinedTitle}
        </div>
      </a>
    );
  }

  // ─────────────────────────
  // Internal navigation via CustomEvent
  // ─────────────────────────
  if (v.url) {
    return (
      <Button
        className="link-like"
        data-record-id={v.url}
        onClick={() => supportRecordHandler(v.url, combinedTitle)}
        aria-label={`Open modal with record ${combinedTitle}`}
      >
        {combinedTitle}
      </Button>
    );
  }

  // ─────────────────────────
  // Plain text content
  // ─────────────────────────
  return <p>{combinedTitle}</p>;
};

export { DisplayValues, DisplayValue };
