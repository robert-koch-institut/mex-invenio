import { useMexFetch } from "./useMexFetch";

export const useData = (mexId) => {
  return useMexFetch({
    endpoint: `/records/mex/${mexId}/json?normalised`,
    enabled: Boolean(mexId)
  })
}
