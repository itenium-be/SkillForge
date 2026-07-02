import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { fetchGridConfig, saveGridConfig, type GridConfig } from '@/api/gridConfig';

const DEFAULT_DEBOUNCE_MS = 500;

export function useGridConfigSync(gridKey: string, defaults: GridConfig, debounceMs = DEFAULT_DEBOUNCE_MS) {
  const [config, setConfig] = useState<GridConfig>(defaults);
  const [isHydrated, setIsHydrated] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const skipNextSaveRef = useRef(true);

  const { data, isSuccess } = useQuery({
    queryKey: ['grid-config', gridKey],
    queryFn: () => fetchGridConfig(gridKey),
  });

  useEffect(() => {
    if (isSuccess) {
      setConfig(data ?? defaults);
      setIsHydrated(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only re-hydrate when the query result changes, not on every defaults identity change
  }, [isSuccess, data]);

  useEffect(() => {
    if (!isHydrated) {
      return;
    }

    if (skipNextSaveRef.current) {
      skipNextSaveRef.current = false;
      return;
    }

    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      void saveGridConfig(gridKey, config);
    }, debounceMs);

    return () => clearTimeout(debounceRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- gridKey/debounceMs are stable for the lifetime of a grid
  }, [config, isHydrated]);

  return { config, setConfig, isHydrated };
}
