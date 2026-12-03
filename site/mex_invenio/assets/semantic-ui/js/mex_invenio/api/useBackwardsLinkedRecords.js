import { useMexFetch } from "./useMexFetch";

export const useBackwardsLinkedRecords = (
  recordId,
  field,
  { page = 1, size = 3 } = {}
) => {
  const endpoint =
    `/api/records/${encodeURIComponent(recordId)}` +
    `/display_data/backwards/${encodeURIComponent(field)}` +
    `?page=${page}&size=${size}`;

  const enabled = Boolean(recordId && field);

  // Current implementation
  return useMexFetch({ endpoint, enabled });
};


// TODO: React Query proof of concept
/*
const query = useQuery({
  queryKey: [
    "backwardsLinkedRecords",
    recordId,
    field,
    page,
    size
  ],
  queryFn: async ({ signal }) => {
    const response = await fetch(endpoint, { signal });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    return response.json();
  },
  enabled
});

    return {
        data: query.data,
        loading: query.isLoading,
        error: query.error
    };
*/
