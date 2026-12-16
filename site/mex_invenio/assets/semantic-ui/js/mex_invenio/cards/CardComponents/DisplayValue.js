import { useState } from 'react';
import { useTranslation } from "react-i18next";
import { Button } from 'semantic-ui-react';

import { getDisplayTitle } from "../displayUtils";
import { ToggleLessAllButton } from "./ToggleLessAllButton";

const DisplayValues = ({
  language = "en",
  maxVisible = 3,
  values,
}) => {
  const { t } = useTranslation();

  const items = Array.isArray(values)
    ? values
    : values == null ? [] : [values];

  const [showAll, setShowAll] = useState(false);

  const total = values.length;
  const visible = showAll ? items : items.slice(0, maxVisible);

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
          key={`display-value=${index}`}
          language={language}
          v={v}
        />
      ))}

      {total > maxVisible && (
        <ToggleLessAllButton
          expanded={showAll}
          onToggle={() => setShowAll(previous => !previous)}
          total={total}
        />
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
  if (v.url && /^https?:\/\//i.test(v.url)) {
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
        aria-label={`Open modal with record ${combinedTitle}`}
        className="link-like"
        data-record-id={v.url}
        onClick={() => supportRecordHandler(v.url, combinedTitle)}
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
