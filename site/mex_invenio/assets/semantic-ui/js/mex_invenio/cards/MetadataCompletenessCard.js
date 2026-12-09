import React from "react";
import { CardContainer } from "./CardContainer";

export const MetadataCompletenessCard = ({
  properties,
  values,
  displayMode,
  onDisplayModeChange,
}) => {
  const total = properties.length;

  const populated = properties.filter(
    ({ field }) => values[field]?.length > 0
  ).length;

  const percentage = total
    ? Math.round((populated / total) * 100)
    : 0;

  return (
    <CardContainer title="Metadata completeness">
      <h2>{percentage}%</h2>

      <progress value={populated} max={total || 1} />

      <p>{populated} of {total} fields populated</p>

      <select
        value={displayMode}
        onChange={e => onDisplayModeChange(e.target.value)}
      >
        <option value="populated">Populated fields</option>
        <option value="all">All fields</option>
        <option value="missing">Missing fields only</option>
      </select>
    </CardContainer>
  );
};
