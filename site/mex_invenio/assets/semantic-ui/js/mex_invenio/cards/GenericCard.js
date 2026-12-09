import React from "react";
import { CardContainer } from "./CardContainer";
import { CardProperty } from "./CardProperty";

// TODO probably move these all into cards directory
import { DisplayValues } from "../includes/DisplayValue";

export const GenericCard = ({
  displayMode,
  emptyLabel,
  error,
  iconSrc,
  language,
  loading,
  pageSize,
  properties,
  title,
  values,
}) => {
  const visibleProperties = properties.filter(({ field }) => {
    const populated = Boolean(values[field]?.length);

    switch (displayMode) {
      case "populated":
        return populated;
      case "missing":
        return !populated;
      default:
        return true;
    }
  });

  return (
    <CardContainer
      error={error}
      iconSrc={iconSrc}
      loading={loading}
      title={title}
    >
      {visibleProperties.map(({ field, label }) => {
        const items = values[field] ?? [];

        return (
          <CardProperty
            key={field}
            label={label}
            // Only deal with missing when not using displayMode
            missing={!items.length && displayMode === undefined}
          >
            {items.length ? (
              <DisplayValues
                values={items}
                language={language}
                maxVisible={pageSize}
              />
            ) : (
              <div className="card-prop-value">
                <i className="muted">{emptyLabel}</i>
              </div>
            )}
          </CardProperty>
        );
      })}
    </CardContainer>
  );
};
