import React from "react";
import { CardContainer, CardProperty, DisplayValues } from "../CardComponents";
import { useForwardLinkedRecords } from "../../api";
import { normaliseLinkedRecords } from "../displayUtils";

export const GenericCard = ({
  emptyLabel,
  iconSrc,
  language,
  pageSize,
  properties,
  recordId,
  title,
  values,
}) => {
  const {
    data,
    isInitialLoading: loading,
    error
  } = useForwardLinkedRecords(recordId);

  const normalisedValues = {
    ...values,
    ...normaliseLinkedRecords(data?.linked_records),
  }

  const missing = !loading && !error && properties.every(
    ({ field }) => !normalisedValues[field]?.length
  );

  return (
    <CardContainer
      error={error}
      iconSrc={iconSrc}
      loading={loading}
      missing={missing}
      title={title}
    >
      {properties.map(({ field, label }) => {
        const items = normalisedValues[field] ?? [];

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
