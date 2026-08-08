import { useCallback, useState } from 'react';

/** Update React state only when serialized data actually changed (reduces UI flicker). */
export function useStableState(initial) {
  const [state, setRaw] = useState(initial);
  const setStable = useCallback((next) => {
    setRaw((prev) => {
      const value = typeof next === 'function' ? next(prev) : next;
      try {
        if (JSON.stringify(prev) === JSON.stringify(value)) return prev;
      } catch {
        /* fall through */
      }
      return value;
    });
  }, []);
  return [state, setStable];
}
