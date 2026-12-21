import React from "react";

import { DisplayValues } from "./DisplayValue";
import { BackwardsDisplayValues } from "./BackwardsDisplayValues";
import { CardProperty, CardValue } from "./CardPrimitives";

export const ResolvedCardProperty = ({
  property,
  emptyLabel,
  language,
  pageSize,
  recordId,
}) => {
  const {
    field,
    label,
    items,
    missing,
    preview,
    isBackwardsLinked,
    emptyLabel: propertyEmptyLabel,
  } = property;

  const renderCardContents = () => {
    if (missing) {
      return (
        <CardValue>
          <i className="muted">
            {/* If the property specifies its own emptyLabel use it, else fallback to main emptyLabel */}
            {propertyEmptyLabel ?? emptyLabel}
          </i>
        </CardValue>
      )
    }

    if (isBackwardsLinked) {
      return (
        <BackwardsDisplayValues
          field={field}
          items={items}
          language={language}
          preview={preview}
          recordId={recordId}
        />
      )
    }

    return (
      <DisplayValues
        values={items}
        language={language}
        // See useCardData, we allow per-property pageSize
        maxVisible={property.pageSize ?? pageSize}
      />
    )
  }

  return (
    <CardProperty
      label={label}
      missing={missing}
    >
      {renderCardContents()}
    </CardProperty>
  );
};
