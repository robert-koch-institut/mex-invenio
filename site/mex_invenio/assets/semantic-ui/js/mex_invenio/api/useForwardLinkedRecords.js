import { useQuery } from "@tanstack/react-query";
import { recordsClient } from "./recordsClient";
import { RECORD_DISPLAY_DATA_QUERY_KEY } from "./queryKeys";

export const FORWARD_LINKED_RECORDS_QUERY_KEY = (pid) => [
  ...RECORD_DISPLAY_DATA_QUERY_KEY(pid),
  "forward",
];

export const forwardLinkedRecordsQuery = (recordId) => ({
  queryKey: FORWARD_LINKED_RECORDS_QUERY_KEY(recordId),
  queryFn: () =>
    recordsClient.getForwardLinkedRecords(recordId),
  enabled: Boolean(recordId),
});

export const useForwardLinkedRecords = (recordId) =>
  useQuery(forwardLinkedRecordsQuery(recordId));
