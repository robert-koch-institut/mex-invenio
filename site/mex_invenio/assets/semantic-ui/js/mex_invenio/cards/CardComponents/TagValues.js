import React, { useState } from 'react';
import { ToggleLessAllButton } from "./ToggleLessAllButton";

// Raw values shown as tags, e.g. keywords. Values may be strings or { value, language }.
export const TagValues = ({
  values,
  maxVisible = 3,
}) => {
  const [showAll, setShowAll] = useState(false);

  const visible = showAll
    ? values
    : values.slice(0, maxVisible);

  return (
    <>
      <div className="tags">
        {visible.map((tag, index) => (
          <span
            key={index}
            className="tag"
            style={{ whiteSpace: "unset" }}
          >
            {tag.value ?? tag}
          </span>
        ))}
      </div>

      {values.length > maxVisible && (
        <ToggleLessAllButton
          expanded={showAll}
          onToggle={() => setShowAll(previous => !previous)}
          total={values.length}
        />
      )}
    </>
  );
};
