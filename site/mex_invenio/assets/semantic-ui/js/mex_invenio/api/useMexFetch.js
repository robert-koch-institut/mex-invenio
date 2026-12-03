import { useEffect, useState } from "react";

export const useMexFetch = ({
  endpoint,
  enabled = true
}) => {

    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
      if (!enabled) return;
      console.log("Fetching", endpoint);

      setLoading(true);
      setError(null);

      fetch(endpoint, {
          method: "GET",
          headers: {
              Accept: "application/json",
          },
      })
      .then((res) => {
        if (!res.ok) {
          throw new Error(`Fetch failed: ${res.status}`);
        }

        // Assumes a JSON output - for a TEXT endpoint we'd need
        // to extend the hook contract or add a hook.
        // Alternatively we could return the promise and let each
        // fetch hook make the call on what to do.
        return res.json();
      })
      .then((json) => {
        setData(json);
        setLoading(false);
      })
      .catch((err) => {
        console.error(err);
        setError(err);
        setLoading(false);
      });
  }, [endpoint, enabled]);

    // No convenience methods or metadata
  return { data, loading, error };
}

// Example refactor of `useData`
/*
  const useData = (mexId) => {
    return useMexFetch({
      endpoint: `/records/mex/${mexId}/json?normalised`,
      enabled: Boolean(mexId)
    })
  }
*/

// Alternatively react query/ky could give us this API
// The main benefits (despite slightly more setup)
// are consistency, as well as query caching, refetching hooks,
// easy extension to mutations (PUT/POST) with same API,
// more granular fetching vs loading vs refetching, etc
// ability to parallelise queries easily with same API,
// ability to invalidate queries across several areas as
// side effects if needed.
// Single place (ky) for adding credentials, custom permanent headers, etc
// ky here could easily be replaced with the http from react-invenio-forms
// (see integrations READMEs).
/*
  const useData = (mexId) => {
    const { data, isInitialLoading: loading, error } = useQuery({
      queryKey: ['RKI', 'Records', 'MexRecord', mexId]
      queryFn: () => ky.get(`/records/mex/${mexId}/json?normalised`).json(),
      enabled: Boolean(mexId)
    })

    // This keeps the same API as useData had,
    // but there are more possibilities
    return ({
      data,
      loading,
      error
    })
  }
*/
