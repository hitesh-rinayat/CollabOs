import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { MetaCategories } from '../types';

export function useMetaCategories() {
  return useQuery({
    queryKey: ['meta-categories'],
    queryFn: () => api<MetaCategories>('/meta/categories'),
    staleTime: 5 * 60_000,
  });
}
