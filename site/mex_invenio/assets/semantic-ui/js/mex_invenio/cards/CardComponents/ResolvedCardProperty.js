import React from "react";

import { DisplayValues } from "./DisplayValue";
import { TagValues } from "./TagValues";
import { BackwardsDisplayValues } from "./BackwardsDisplayValues";
import { CardProperty, CardValue } from "./CardPrimitives";

export const ResolvedCardProperty = ({
  property,
  labels = {},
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
    labels: propertyLabels = {},
  } = property;

  const renderCardContents = () => {
    if (missing) {
      return (
        <CardValue>
          <i className="muted">
            {/* Property level empty label or the card/page default */}
            {propertyLabels.empty ?? labels.empty}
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

    if (property.display === "tags") {
      return (
        <CardValue>
          <TagValues values={items} maxVisible={property.pageSize ?? pageSize} />
        </CardValue>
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
