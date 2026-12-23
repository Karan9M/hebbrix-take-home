import { QueryClient, queryOptions } from '@tanstack/react-query'
import { getLearnedRules } from '../mock-api'

export const rulesQuery = queryOptions({
  queryKey: ['rules'],
  queryFn: getLearnedRules,
})

export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false, retryOnMount: false, staleTime: Infinity },
      mutations: { retry: false },
    },
  })
}
