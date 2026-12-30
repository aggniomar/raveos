import { useRef, useState } from "react";

/** For a page that is not split in parts: what it loads, and how that goes. "load" passes its values to the request. */
export function useLoaded(request) {
  const [state, setState] = useState({ data: null, loading: true, error: null });
  const values = useRef([]);
  const latest = useRef(0);

  async function start(quiet) {
    const turn = ++latest.current;
    setState((before) => ({ ...before, loading: !quiet, error: null }));
    try {
      const data = await request(...values.current);
      if (turn === latest.current) {
        setState({ data, loading: false, error: null });
      }
    } catch (error) {
      if (turn === latest.current) {
        setState((before) => ({ ...before, loading: false, error }));
      }
    }
  }

  return {
    ...state,
    load: (...wanted) => {
      values.current = wanted;
      return start(false);
    },
    /** The same again. What is on the screen stays there meanwhile. */
    reload: () => start(Boolean(state.data) && !state.error),
  };
}
