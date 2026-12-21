import React, { useState } from 'react';
import { ToggleLessAllButton } from "../../CardComponents";

export const KeywordTags = ({
  keywords,
  maxVisible = 3,
}) => {
  const [showAll, setShowAll] = useState(false);

  const visible = showAll
    ? keywords
    : keywords.slice(0, maxVisible);

  return (
    <>
      <div className="tags">
        {visible.map((keyword, index) => (
          <span
            key={index}
            className="tag"
            style={{ whiteSpace: "unset" }}
          >
            {keyword.value}
          </span>
        ))}
      </div>

      {keywords.length > maxVisible && (
        <ToggleLessAllButton
          expanded={showAll}
          onToggle={() => setShowAll(previous => !previous)}
          total={keywords.length}
        />
      )}
    </>
  );
};
