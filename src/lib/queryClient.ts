import { QueryClient } from '@tanstack/react-query';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: Infinity,        // Data never goes stale — only invalidation triggers refetch
      gcTime: 1000 * 60 * 60,     // Keep cache for 1 hour
      retry: 1,
      refetchOnWindowFocus: false,
      refetchOnMount: false,       // Reuse cache when navigating between pages
      refetchOnReconnect: false,
    },
  },
});
