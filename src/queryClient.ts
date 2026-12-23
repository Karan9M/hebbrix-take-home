import { QueryClient, queryOptions } from '@tanstack/react-query'
import { getLearnedRules } from '../mock-api'

export const rulesQuery = queryOptions({
  queryKey: ['rules'],
  queryFn: getLearnedRules,
})

export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        // The mock runs locally. A failed load stays visible until the manager retries.
        networkMode: 'always',
        retry: false,
        retryOnMount: false,
        refetchOnReconnect: false,
        refetchOnWindowFocus: false,
        staleTime: Infinity,
      },
    },
  })
}
