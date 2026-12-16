import { useQuery } from "@tanstack/react-query";
import { recordsClient } from "./recordsClient";
import { MEX_RECORD_QUERY_KEY } from "./queryKeys";

export const recordQuery = (
  mexId,
  {
    normalised = true,
    ...params
  } = {}
) => {
  const queryParams = {
    ...params,
    ...(normalised ? { normalised: true } : {}),
  };

  return {
    queryKey: [
      ...MEX_RECORD_QUERY_KEY(mexId),
      queryParams,
    ],
    queryFn: () =>
      recordsClient.getRecord(mexId, queryParams),
    enabled: Boolean(mexId),
  };
};

export const useRecord = (mexId, options) =>
  useQuery(recordQuery(mexId, options));
