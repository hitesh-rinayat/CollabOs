import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { AiStatus } from '../types';

export function useAiStatus() {
  return useQuery({
    queryKey: ['ai-status'],
    queryFn: () => api<AiStatus>('/ai/status'),
    staleTime: 60_000,
  });
}
