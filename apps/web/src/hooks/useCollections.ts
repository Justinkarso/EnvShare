import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { collectionsApi } from '../lib/api';
import type { Collection } from '@envshare/shared';
import toast from 'react-hot-toast';

export function useCollections() {
  return useQuery({
    queryKey: ['collections'],
    queryFn: collectionsApi.list,
  });
}

export function useCollection(id: string) {
  return useQuery({
    queryKey: ['collections', id],
    queryFn: () => collectionsApi.get(id),
    enabled: !!id,
  });
}

export function useCreateCollection() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: collectionsApi.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['collections'] });
      toast.success('Collection created!');
    },
    onError: (error: Error) => {
      toast.error(error.message);
    },
  });
}

export function useUpdateCollection() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Collection> }) =>
      collectionsApi.update(id, data),
    onSuccess: (updatedCollection) => {
      queryClient.invalidateQueries({ queryKey: ['collections'] });
      queryClient.invalidateQueries({ queryKey: ['collections', updatedCollection.id] });
      toast.success('Collection updated!');
    },
    onError: (error: Error) => {
      toast.error(error.message);
    },
  });
}

export function useDeleteCollection() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: collectionsApi.delete,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['collections'] });
      toast.success('Collection deleted');
    },
    onError: (error: Error) => {
      toast.error(error.message);
    },
  });
}

export function useImportCollection() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: collectionsApi.import,
    onSuccess: (importedCollection) => {
      queryClient.invalidateQueries({ queryKey: ['collections'] });
      toast.success(`Imported ${importedCollection.variables.length} variables!`);
    },
    onError: (error: Error) => {
      toast.error(error.message);
    },
  });
}

export function useExportCollection() {
  return useMutation({
    mutationFn: async (id: string) => {
      const content = await collectionsApi.export(id);
      return { id, content };
    },
    onSuccess: ({ content }, id) => {
      const blob = new Blob([content], { type: 'text/plain' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${id}.env`;
      link.click();
      URL.revokeObjectURL(url);
      toast.success('Exported!');
    },
    onError: (error: Error) => {
      toast.error(error.message);
    },
  });
}
