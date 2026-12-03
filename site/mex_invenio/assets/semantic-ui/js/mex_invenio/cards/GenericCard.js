import React from "react";
import { CardContainer } from "./CardContainer";
import { CardProperty } from "./CardProperty";

// TODO probably move these all into cards directory
import { DisplayValues } from "../includes/DisplayValue";

export const GenericCard = ({
  emptyLabel,
  iconSrc,
  language,
  pageSize,
  properties,
  title,
  values,
}) => {
  return (
    <CardContainer
      iconSrc={iconSrc}
      title={title}
    >
      {properties.map(({ field, label }) => {
        const items = values[field] ?? [];

        return (
          <CardProperty
            key={field}
            label={label}
            missing={!items.length}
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
