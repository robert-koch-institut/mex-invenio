import React from "react";

import {
  CardContainer,
  ResolvedCardProperty,
} from "../CardComponents";

import { useCardData } from "../useCardData";

export const GenericCard = ({
  emptyLabel,
  iconSrc,
  language,
  pageSize = 3,
  properties,
  recordId,
  title,
  values,
}) => {
  const {
    resolveProperty,
    loading,
    error,
  } = useCardData({
    recordId,
    properties,
    values,
    pageSize,
  });

  const resolvedProperties = properties.map(resolveProperty);

  const missing = !loading && !error &&
    resolvedProperties.every(property => property.missing);

  return (
    <CardContainer
      error={error}
      iconSrc={iconSrc}
      loading={loading}
      missing={missing}
      title={title}
    >
      {resolvedProperties.map(property => (
        <ResolvedCardProperty
          key={`${property.field}-${Boolean(property.isBackwardsLinked)}`}
          property={property}
          emptyLabel={emptyLabel}
          language={language}
          pageSize={pageSize}
          recordId={recordId}
        />
      ))}
    </CardContainer>
  );
};
