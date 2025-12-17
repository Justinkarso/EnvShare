import { Router } from 'express';
import { nanoid } from 'nanoid';
import { DiscoveryService } from '../services/discovery.service.js';
import { VaultService } from '../services/vault.service.js';
import { broadcast } from '../websocket/handler.js';
import type { ApiResponse, Peer, Collection, CollectionSummary } from '@envshare/shared';

export const peersRouter: Router = Router();

peersRouter.get('/', async (_req, res) => {
  try {
    const discovery = DiscoveryService.getInstance();
    const peers = discovery.getPeers();
    
    const response: ApiResponse<Peer[]> = {
      success: true,
      data: peers,
    };
    res.json(response);
  } catch (error) {
    res.status(500).json({
      success: false,
      error: (error as Error).message,
    });
  }
});

peersRouter.post('/connect', async (req, res) => {
  try {
    const { host, port } = req.body;
    
    if (!host) {
      return res.status(400).json({
        success: false,
        error: 'Host is required',
      });
    }

    const peerPort = port || 3847;
    const infoResponse = await fetch(`http://${host}:${peerPort}/api/info`, {
      signal: AbortSignal.timeout(5000),
    });
    
    if (!infoResponse.ok) {
      throw new Error('Could not connect to peer');
    }
    
    const infoData = await infoResponse.json() as { success: boolean; data?: { deviceName: string } };
    
    const collectionsResponse = await fetch(`http://${host}:${peerPort}/api/collections`, {
      signal: AbortSignal.timeout(5000),
    });
    const collectionsData = await collectionsResponse.json() as { success: boolean; data?: CollectionSummary[] };
    
    const peer: Peer = {
      id: nanoid(8),
      name: infoData.data?.deviceName || 'Unknown',
      host,
      port: peerPort,
      collections: collectionsData.data || [],
      lastSeen: new Date().toISOString(),
      isOnline: true,
    };
    
    const response: ApiResponse<Peer> = {
      success: true,
      data: peer,
    };
    res.json(response);
  } catch (error) {
    res.status(500).json({
      success: false,
      error: (error as Error).message,
    });
  }
});

peersRouter.get('/:peerId/pull/:collectionId/check', async (req, res) => {
  try {
    const { peerId, collectionId } = req.params;
    
    const discovery = DiscoveryService.getInstance();
    const peer = discovery.getPeer(peerId);
    
    if (!peer) {
      return res.status(404).json({ success: false, error: 'Peer not found' });
    }

    const url = `http://${peer.host}:${peer.port}/api/collections/${collectionId}`;
    const response = await fetch(url, { signal: AbortSignal.timeout(5000) });
    
    if (!response.ok) {
      throw new Error('Failed to fetch collection');
    }
    
    const data = await response.json() as { success: boolean; data?: Collection };
    if (!data.success || !data.data) {
      throw new Error('Collection not found');
    }

    const vault = VaultService.getInstance();
    const existingCollection = await vault.getCollectionByName(data.data.name);
    
    res.json({
      success: true,
      data: {
        remoteCollection: {
          name: data.data.name,
          variableCount: data.data.variables.length,
        },
        conflict: existingCollection ? {
          existingId: existingCollection.id,
          existingName: existingCollection.name,
          existingVariableCount: existingCollection.variables.length,
        } : null,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message });
  }
});

peersRouter.post('/:peerId/pull/:collectionId', async (req, res) => {
  try {
    const { peerId, collectionId } = req.params;
    const { overwrite, newName } = req.body || {};
    
    const discovery = DiscoveryService.getInstance();
    const peer = discovery.getPeer(peerId);
    
    if (!peer) {
      return res.status(404).json({
        success: false,
        error: 'Peer not found',
      });
    }

    const url = `http://${peer.host}:${peer.port}/api/collections/${collectionId}`;
    console.log(`  Pulling collection from ${peer.name}: ${url}`);
    
    const response = await fetch(url, {
      signal: AbortSignal.timeout(10000),
    });
    
    if (!response.ok) {
      throw new Error(`Failed to fetch collection: ${response.statusText}`);
    }
    
    const data = await response.json() as { success: boolean; data?: Collection; error?: string };
    
    if (!data.success || !data.data) {
      throw new Error(data.error || 'Failed to fetch collection');
    }

    const vault = VaultService.getInstance();
    const collectionName = newName || data.data.name;
    
    const existingCollection = await vault.getCollectionByName(collectionName);
    
    if (existingCollection && !overwrite) {
      return res.status(409).json({
        success: false,
        error: 'conflict',
        conflict: {
          existingId: existingCollection.id,
          existingName: existingCollection.name,
          remoteName: data.data.name,
        },
      });
    }

    const localCollection: Collection = {
      ...data.data,
      id: (existingCollection && overwrite) ? existingCollection.id : nanoid(),
      name: collectionName,
      createdAt: (existingCollection && overwrite) ? existingCollection.createdAt : new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      version: (existingCollection && overwrite) ? existingCollection.version + 1 : 1,
    };
    
    await vault.saveCollection(localCollection);
    console.log(`  ${overwrite ? 'Overwrote' : 'Pulled'} "${localCollection.name}" with ${localCollection.variables.length} variables`);
    
    broadcast({
      type: 'collection_updated',
      payload: {
        collection: {
          id: localCollection.id,
          name: localCollection.name,
          description: localCollection.description,
          variableCount: localCollection.variables.length,
          createdAt: localCollection.createdAt,
          updatedAt: localCollection.updatedAt,
        },
      },
      timestamp: new Date().toISOString(),
    });
    
    const apiResponse: ApiResponse<Collection> = {
      success: true,
      data: localCollection,
    };
    res.json(apiResponse);
  } catch (error) {
    console.error('Pull error:', error);
    res.status(500).json({
      success: false,
      error: (error as Error).message,
    });
  }
});

peersRouter.get('/:peerId/collections', async (req, res) => {
  try {
    const { peerId } = req.params;
    
    const discovery = DiscoveryService.getInstance();
    const peer = discovery.getPeer(peerId);
    
    if (!peer) {
      return res.status(404).json({
        success: false,
        error: 'Peer not found',
      });
    }

    const response = await fetch(`http://${peer.host}:${peer.port}/api/collections`, {
      signal: AbortSignal.timeout(5000),
    });
    
    const data = await response.json() as { success: boolean; data?: CollectionSummary[] };
    
    const apiResponse: ApiResponse<CollectionSummary[]> = {
      success: true,
      data: data.data || [],
    };
    res.json(apiResponse);
  } catch (error) {
    res.status(500).json({
      success: false,
      error: (error as Error).message,
    });
  }
});
