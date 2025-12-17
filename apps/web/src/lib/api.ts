import type { 
  Collection, 
  CollectionSummary, 
  Peer, 
  TeamSettings, 
  AppInfo,
  ApiResponse 
} from '@envshare/shared';

const API_BASE = '/api';

async function handleResponse<T>(response: Response): Promise<T> {
  const data = await response.json() as ApiResponse<T>;
  
  if (!data.success) {
    throw new Error(data.error || 'An error occurred');
  }
  
  return data.data as T;
}

export const collectionsApi = {
  list: async (): Promise<CollectionSummary[]> => {
    const response = await fetch(`${API_BASE}/collections`);
    return handleResponse(response);
  },

  get: async (id: string): Promise<Collection> => {
    const response = await fetch(`${API_BASE}/collections/${id}`);
    return handleResponse(response);
  },

  create: async (data: { name: string; description?: string }): Promise<Collection> => {
    const response = await fetch(`${API_BASE}/collections`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    return handleResponse(response);
  },

  update: async (id: string, data: Partial<Collection>): Promise<Collection> => {
    const response = await fetch(`${API_BASE}/collections/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    return handleResponse(response);
  },

  delete: async (id: string): Promise<void> => {
    const response = await fetch(`${API_BASE}/collections/${id}`, {
      method: 'DELETE',
    });
    await handleResponse(response);
  },

  import: async (data: { name: string; content: string; description?: string }): Promise<Collection> => {
    const response = await fetch(`${API_BASE}/collections/import`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    return handleResponse(response);
  },

  export: async (id: string): Promise<string> => {
    const response = await fetch(`${API_BASE}/collections/${id}/export`);
    return response.text();
  },
};

export const peersApi = {
  list: async (): Promise<Peer[]> => {
    const response = await fetch(`${API_BASE}/peers`);
    return handleResponse(response);
  },

  connect: async (host: string, port?: number): Promise<Peer> => {
    const response = await fetch(`${API_BASE}/peers/connect`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ host, port }),
    });
    return handleResponse(response);
  },

  pull: async (peerId: string, collectionId: string, options?: { overwrite?: boolean; newName?: string }): Promise<Collection> => {
    const response = await fetch(`${API_BASE}/peers/${peerId}/pull/${collectionId}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(options || {}),
    });
    
    if (response.status === 409) {
      const data = await response.json();
      const error = new Error('conflict') as Error & { conflict: unknown };
      error.conflict = data.conflict;
      throw error;
    }
    
    return handleResponse(response);
  },

  getCollections: async (peerId: string): Promise<CollectionSummary[]> => {
    const response = await fetch(`${API_BASE}/peers/${peerId}/collections`);
    return handleResponse(response);
  },
};

export const settingsApi = {
  get: async (): Promise<TeamSettings> => {
    const response = await fetch(`${API_BASE}/settings`);
    return handleResponse(response);
  },

  update: async (data: Partial<TeamSettings>): Promise<TeamSettings> => {
    const response = await fetch(`${API_BASE}/settings`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    return handleResponse(response);
  },

  createTeam: async (name: string): Promise<{ team: TeamSettings['team']; teamKey: string }> => {
    const response = await fetch(`${API_BASE}/settings/team`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name }),
    });
    return handleResponse(response);
  },

  joinTeam: async (teamKey: string, teamName?: string): Promise<TeamSettings['team']> => {
    const response = await fetch(`${API_BASE}/settings/team/join`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ teamKey, teamName }),
    });
    return handleResponse(response);
  },

  leaveTeam: async (): Promise<void> => {
    const response = await fetch(`${API_BASE}/settings/team`, {
      method: 'DELETE',
    });
    await handleResponse(response);
  },
};

export const infoApi = {
  get: async (): Promise<AppInfo> => {
    const response = await fetch(`${API_BASE}/info`);
    return handleResponse(response);
  },
};
