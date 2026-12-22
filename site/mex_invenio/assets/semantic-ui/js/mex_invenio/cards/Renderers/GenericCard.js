import React from "react";

import {
  CardContainer,
  ResolvedCardProperty,
} from "../CardComponents";

import { useCardData } from "../useCardData";

export const GenericCard = ({
  customFields = {},
  iconSrc,
  labels = {},
  language,
  pageSize = 3,
  properties,
  recordId,
  title,
  values,
}) => {
  const {
    error,
    loading,
    resolveProperty,
  } = useCardData({
    customFields,
    pageSize,
    properties,
    recordId,
    values,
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
          labels={labels}
          language={language}
          pageSize={pageSize}
          property={property}
          recordId={recordId}
        />
      ))}
    </CardContainer>
  );
};
