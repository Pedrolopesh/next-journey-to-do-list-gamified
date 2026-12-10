import { QueryClient } from '@tanstack/react-query';

/**
 * Query client for tests: no retries, and cached data is never collected. By default every query
 * leaves a five minute collection timer behind, which keeps the Jest process alive for that long
 * after the last test has finished.
 */
export function createTestQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: Infinity },
      mutations: { retry: false, gcTime: Infinity },
    },
  });
}
