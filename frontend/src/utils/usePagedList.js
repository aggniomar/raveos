import { useRef, useState } from "react";

/** One page of a long list. It remembers the filters in use, so Next keeps the same search.
    The page shows "error" itself. */
export function usePagedList(fetchPage) {
  const [result, setResult] = useState({ items: [], page: 0, size: 25, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const current = useRef({ filters: {}, page: 0 });
  const latest = useRef(0);

  async function load(filters = {}, page = 0, quiet = false) {
    const request = ++latest.current;
    current.current = { filters, page };
    setLoading(!quiet);
    setError(null);
    try {
      let answer = await fetchPage({ ...filters, page });
      if (answer.items.length === 0 && page > 0) {
        // The last line of the last page is gone: show the page before.
        const lastPage = Math.max(0, Math.ceil(answer.total / answer.size) - 1);
        answer = await fetchPage({ ...filters, page: lastPage });
      }
      if (request === latest.current) {
        current.current = { filters, page: answer.page };
        setResult(answer);
      }
    } catch (err) {
      if (request === latest.current) {
        setError(err);
      }
    } finally {
      if (request === latest.current) {
        setLoading(false);
      }
    }
  }

  return {
    ...result,
    loading,
    error,
    load,
    /** The same page again. The lines stay on the screen meanwhile, unless there were none. */
    reload: () => load(current.current.filters, current.current.page, !error),
    goTo: (page) => load(current.current.filters, page),
  };
}
