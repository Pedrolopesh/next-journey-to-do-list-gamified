import { useCallback, useState } from 'react';

/**
 * State of a pull-to-refresh: the spinner belongs to the gesture only. Tying it to the query's
 * background refetches (after a check, for example) pushes the whole screen down and back.
 */
export function usePullToRefresh(refetch: () => Promise<unknown>) {
  const [refreshing, setRefreshing] = useState(false);
  const onRefresh = useCallback(() => {
    setRefreshing(true);
    void refetch().finally(() => {
      setRefreshing(false);
    });
  }, [refetch]);
  return { refreshing, onRefresh };
}
