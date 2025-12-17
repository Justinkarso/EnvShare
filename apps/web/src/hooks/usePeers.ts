import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { peersApi } from '../lib/api';
import toast from 'react-hot-toast';

export function usePeers() {
  return useQuery({
    queryKey: ['peers'],
    queryFn: peersApi.list,
    refetchInterval: 5000,
  });
}

export function useConnectPeer() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ host, port }: { host: string; port?: number }) =>
      peersApi.connect(host, port),
    onSuccess: (peer) => {
      queryClient.invalidateQueries({ queryKey: ['peers'] });
      toast.success(`Connected to ${peer.name}!`);
    },
    onError: (error: Error) => {
      toast.error(error.message);
    },
  });
}

export function usePullCollection() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ peerId, collectionId, overwrite, newName }: { 
      peerId: string; 
      collectionId: string;
      overwrite?: boolean;
      newName?: string;
    }) => peersApi.pull(peerId, collectionId, { overwrite, newName }),
    onSuccess: (collection) => {
      queryClient.invalidateQueries({ queryKey: ['collections'] });
      toast.success(`Pulled "${collection.name}" with ${collection.variables.length} variables!`);
    },
    onError: (error: Error & { conflict?: unknown }) => {
      if (error.message !== 'conflict') {
        toast.error(error.message);
      }
    },
  });
}
