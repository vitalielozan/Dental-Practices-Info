import { useEffect, useState } from 'react';

export default function useDashboardResource(load) {
  const [result, setResult] = useState({ data: null, error: null });
  const [version, setVersion] = useState(0);

  useEffect(() => {
    const request = new AbortController();
    load(request.signal).then((data) => {
      if (!request.signal.aborted) setResult({ data, error: null });
    }).catch((failure) => {
      if (!request.signal.aborted) setResult({ data: null, error: failure });
    });
    return () => request.abort();
  }, [load, version]);

  function refresh() {
    setResult({ data: null, error: null });
    setVersion((previous) => previous + 1);
  }

  function change(update) {
    setResult((previous) => previous.data === null ? previous : { ...previous, data: update(previous.data) });
  }

  return { ...result, refresh, change };
}
