import { useMemo } from 'react';
import { useQueries } from "@tanstack/react-query";

import {
  useForwardLinkedRecords,
  backwardsLinkedRecordsQuery,
} from "../api";

// Where a property's values come from
const getItems = (property, { preview, customFields, forwardValues }) => {
  if (property.isBackwardsLinked) {
    return preview?.data?.items ?? [];
  }

  if (property.display === "tags") {
    // Tags show raw values, one per tag (normalising groups them into one entry)
    return customFields[property.field] ?? [];
  }

  return forwardValues[property.field] ?? [];
};


export const useCardData = ({
  customFields = {},
  recordId,
  properties,
  values = {},
  pageSize = 3,
}) => {
  // Skip the forward query for exclusively backwards-linked cards.
  // We don't distinguish record-based metadata from forward
  // relationships here, since the forward query is shared per record.
  const hasForwardProperties = useMemo(() => properties.some(
    property => !property.isBackwardsLinked
  ), [properties]);

  const forward = useForwardLinkedRecords(
    hasForwardProperties ? recordId : undefined
  );

  const backwardsProperties = useMemo(() => properties.filter(
    property => property.isBackwardsLinked
  ), [properties]);

  const backwardsQueries = useQueries({
    queries: backwardsProperties.map(property =>
      backwardsLinkedRecordsQuery(recordId, property.field, {
        size: property.pageSize ?? pageSize,
      })
    ),
  });

  const forwardValues = useMemo( () => ({
    ...values,
    ...forward.data?.linked_records,
  }), [values, forward.data]);

  const previews = new Map(
    backwardsProperties.map((property, index) => [
      property,
      backwardsQueries[index],
    ])
  );

  const resolveProperty = property => {
    const preview = previews.get(property);
    const items = getItems(
      property,
      {
        preview,
        customFields,
        forwardValues
      });

    return {
      ...property,
      items,
      preview,
      missing: !items.length,
    };
  };

  return {
    resolveProperty,
    loading: forward.isInitialLoading ||
      backwardsQueries.some(query => query.isInitialLoading),
    error: forward.error ||
      backwardsQueries.find(query => query.error)?.error,
  };
};
