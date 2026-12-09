import { useMexFetch } from "./useMexFetch";

export const useForwardLinkedRecords = (recordId) => {
  const endpoint =
    `/api/records/${encodeURIComponent(recordId)}/display_data`;

  const enabled = Boolean(recordId);

  return useMexFetch({ endpoint, enabled });
};
