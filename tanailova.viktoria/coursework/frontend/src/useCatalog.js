import { useEffect, useState } from 'react';
import { api } from './api.js';

export default function useCatalog({ page, filters, sortBy, direction }) {
  const [response, setResponse] = useState(null);
  const [filterOptions, setFilterOptions] = useState({ types: [], colors: [] });
  const [attempt, setAttempt] = useState(0);

  const params = new URLSearchParams({ page: String(page), sortBy, direction });
  if (filters.priceFrom !== '') params.set('priceFrom', filters.priceFrom);
  if (filters.priceTo !== '') params.set('priceTo', filters.priceTo);
  for (const type of filters.types) params.append('type', type);
  for (const color of filters.colors) params.append('color', color);
  const query = params.toString();

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    async function load() {
      try {
        const data = await api('/catalog?' + query, { signal });
        if (signal.aborted) return;
        setFilterOptions(data.filterOptions);
        setResponse({ query, attempt, data });
      } catch (error) {
        if (!signal.aborted) setResponse({ query, attempt, error: error.message });
      }
    }

    load();
    return () => controller.abort();
  }, [query, attempt]);

  const current =
    response?.query === query && response.attempt === attempt ? response : null;

  return {
    data: current?.data,
    error: current?.error,
    loading: !current,
    filterOptions,
    retry: () => setAttempt((value) => value + 1),
  };
}
