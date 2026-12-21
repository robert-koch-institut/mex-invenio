import { useQuery } from "@tanstack/react-query";
import { recordsClient } from "./recordsClient";
import { RECORD_DISPLAY_DATA_QUERY_KEY } from "./queryKeys";

export const FORWARD_LINKED_RECORDS_QUERY_KEY = (pid) => [
  ...RECORD_DISPLAY_DATA_QUERY_KEY(pid),
  "forward",
];

export const forwardLinkedRecordsQuery = (
  recordId,
  { normalised = true } = {}
) => {
  const params = normalised ? { normalised: true } : {};

  return ({
    queryKey: [...FORWARD_LINKED_RECORDS_QUERY_KEY(recordId), params],
    queryFn: () =>
      recordsClient.getForwardLinkedRecords(recordId, params),
    enabled: Boolean(recordId),
  });
};

export const useForwardLinkedRecords = (recordId, options) =>
  useQuery(forwardLinkedRecordsQuery(recordId, options));
