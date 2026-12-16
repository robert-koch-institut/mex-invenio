import { useQuery, useQueries } from "@tanstack/react-query";
import { recordsClient } from "./recordsClient";
import { RECORD_DISPLAY_DATA_QUERY_KEY } from "./queryKeys";

export const BACKWARDS_LINKED_RECORDS_QUERY_KEY = (recordId, field) => [...RECORD_DISPLAY_DATA_QUERY_KEY(recordId), "backwards", field]

export const backwardsLinkedRecordsQuery = (
  recordId,
  field,
  {
    page = 1,
    size = 3,
    allRecords = false,
  } = {}
) => {
  const params = allRecords ? { all: true } : { page, size };

  return {
    queryKey: [
      ...BACKWARDS_LINKED_RECORDS_QUERY_KEY(recordId, field),
      params,
    ],
    queryFn: () =>
      recordsClient.getBackwardsLinkedRecords(recordId, field, params),
    enabled: Boolean(recordId && field),
  };
};

export const useBackwardsLinkedRecords = (recordId, field, options) =>
  useQuery(backwardsLinkedRecordsQuery(recordId, field, options));

export const usePreviewBackwardsLinkedQueries = (
  recordId,
  field,
  {
    previewSize = 3
  } = {}
) => {
  const [preview, full] = useQueries({
    queries: [
      backwardsLinkedRecordsQuery(recordId, field, { size: previewSize }),
      backwardsLinkedRecordsQuery(recordId, field, { allRecords: true }),
    ],
  });
  return { preview, full }
};
