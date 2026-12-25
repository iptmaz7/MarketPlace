import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../api';
import { getProductPresentation } from '../utils/products';

const empty = { items: [], page: 1, totalPages: 0, totalCount: 0 };

export function usePagedList(fetchPage, delay = 0) {
  const [data, setData] = useState(empty);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const active = useRef(null);

  const load = useCallback(async (page = 1) => {
    active.current?.abort();
    const controller = new AbortController();
    active.current = controller;
    setLoading(true);
    setError('');
    try {
      const result = await fetchPage(page, controller.signal);
      if (!controller.signal.aborted) setData(result);
    } catch (err) {
      if (!controller.signal.aborted) setError(err.message);
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }, [fetchPage]);

  useEffect(() => {
    const timer = setTimeout(() => load(), delay);
    return () => {
      clearTimeout(timer);
      active.current?.abort();
    };
  }, [load, delay]);

  const replaceItem = item => setData(current => ({
    ...current,
    items: current.items.map(entry => entry.id === item.id ? item : entry),
  }));

  return { ...data, error, loading, load, replaceItem };
}

export function useCatalog({ search, category, authorId, ids }) {
  const fetchPage = useCallback(async (page, signal) => {
    const result = await api.getProducts({ search, category, authorId, ids }, page, signal);
    return { ...result, items: result.items.map(getProductPresentation) };
  }, [search, category, authorId, ids]);
  return usePagedList(fetchPage, search ? 250 : 0);
}
