import React, { useState } from "react";

import { useBackwardsLinkedRecords } from "../../api";
import { normaliseLinkedRecord } from "../displayUtils";
import { DisplayValue } from "./DisplayValue";
import { ToggleLessAllButton } from "./ToggleLessAllButton";
import { CardValue } from "./CardPrimitives";

// Generalisation of the "simple" part of VariableCard, without the explore button
export const BackwardsDisplayValues = ({
  field,
  items,
  language,
  preview,
  recordId,
}) => {
  const [expanded, setExpanded] = useState(false);

  const full = useBackwardsLinkedRecords(recordId, field, {
    allRecords: true,
    queryOptions: {
      enabled: expanded,
    },
  });

  const visibleItems = expanded && full.data
    ? full.data.items.map(normaliseLinkedRecord)
    : items;

  return (
    <CardValue className="no-scroll-anchor">
      {visibleItems.map((item, index) => (
        <DisplayValue
          key={item.url ?? index}
          language={language}
          v={item}
        />
      ))}

      {expanded && full.error && (
        <p role="alert">{String(full.error)}</p>
      )}

      {(preview.data?.has_more || expanded) && (
        <ToggleLessAllButton
          expanded={expanded}
          loading={expanded && full.isInitialLoading}
          onToggle={() => setExpanded(previous => !previous)}
          total={preview.data?.total}
        />
      )}
    </CardValue>
  );
};
