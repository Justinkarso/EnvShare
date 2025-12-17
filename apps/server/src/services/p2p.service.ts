import WebSocket from 'ws';
import { nanoid } from 'nanoid';
import { APP_VERSION } from '@envshare/shared';
import type { 
  Peer, 
  Collection, 
  CollectionSummary,
  P2PMessage,
  HandshakePayload,
  CollectionsListPayload,
  RequestCollectionPayload,
  CollectionDataPayload 
} from '@envshare/shared';
import { DiscoveryService } from './discovery.service.js';
import { VaultService } from './vault.service.js';
import { CryptoService } from './crypto.service.js';

export class P2PService {
  private static instance: P2PService;
  private connections: Map<string, WebSocket> = new Map();
  private pendingRequests: Map<string, { resolve: (data: unknown) => void; reject: (error: Error) => void }> = new Map();

  private constructor() {}

  static getInstance(): P2PService {
    if (!P2PService.instance) {
      P2PService.instance = new P2PService();
    }
    return P2PService.instance;
  }

  async connectToPeer(host: string, port: number): Promise<Peer> {
    const url = `ws://${host}:${port}/p2p`;
    
    return new Promise((resolve, reject) => {
      const ws = new WebSocket(url);
      const connectionTimeout = setTimeout(() => {
        ws.close();
        reject(new Error('Connection timeout'));
      }, 10000);

      ws.on('open', async () => {
        clearTimeout(connectionTimeout);
        
        const vault = VaultService.getInstance();
        const settings = await vault.getSettings();
        const handshake: P2PMessage<HandshakePayload> = {
          type: 'handshake',
          payload: {
            deviceName: settings.deviceName,
            teamId: settings.team?.id,
            version: APP_VERSION,
          },
        };
        ws.send(JSON.stringify(handshake));
      });

      ws.on('message', async (data) => {
        try {
          const message = JSON.parse(data.toString()) as P2PMessage;
          
          if (message.type === 'handshake_ack') {
            const payload = message.payload as HandshakePayload & { collections: CollectionSummary[] };
            
            const peer: Peer = {
              id: nanoid(8),
              name: payload.deviceName,
              host,
              port,
              collections: payload.collections || [],
              lastSeen: new Date().toISOString(),
              isOnline: true,
            };

            this.connections.set(peer.id, ws);
            this.setupMessageHandler(peer.id, ws);
            resolve(peer);
          }
        } catch (error) {
          console.error('P2P message error:', error);
        }
      });

      ws.on('error', (error) => {
        clearTimeout(connectionTimeout);
        reject(error);
      });

      ws.on('close', () => {
        clearTimeout(connectionTimeout);
      });
    });
  }

  private setupMessageHandler(peerId: string, ws: WebSocket): void {
    ws.on('message', async (data) => {
      try {
        const message = JSON.parse(data.toString()) as P2PMessage;
        
        if (message.nonce && this.pendingRequests.has(message.nonce)) {
          const { resolve } = this.pendingRequests.get(message.nonce)!;
          this.pendingRequests.delete(message.nonce);
          resolve(message.payload);
        }
      } catch (error) {
        console.error('P2P message error:', error);
      }
    });

    ws.on('close', () => {
      this.connections.delete(peerId);
    });
  }

  async listPeerCollections(peerId: string): Promise<CollectionSummary[]> {
    const discovery = DiscoveryService.getInstance();
    const discoveredPeer = discovery.getPeer(peerId);
    
    if (discoveredPeer && !this.connections.has(peerId)) {
      const peer = await this.connectToPeer(discoveredPeer.host, discoveredPeer.port);
      return peer.collections;
    }

    const ws = this.connections.get(peerId);
    if (!ws) {
      throw new Error('Peer not connected');
    }

    const nonce = nanoid();
    const request: P2PMessage = {
      type: 'list_collections',
      payload: {},
      nonce,
    };

    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        this.pendingRequests.delete(nonce);
        reject(new Error('Request timeout'));
      }, 10000);

      this.pendingRequests.set(nonce, {
        resolve: (data) => {
          clearTimeout(timeout);
          resolve((data as CollectionsListPayload).collections);
        },
        reject: (error) => {
          clearTimeout(timeout);
          reject(error);
        },
      });

      ws.send(JSON.stringify(request));
    });
  }

  async pullCollection(peerId: string, collectionId: string): Promise<Collection> {
    const discovery = DiscoveryService.getInstance();
    const discoveredPeer = discovery.getPeer(peerId);
    
    if (discoveredPeer && !this.connections.has(peerId)) {
      await this.connectToPeer(discoveredPeer.host, discoveredPeer.port);
    }

    const ws = this.connections.get(peerId);
    if (!ws) {
      throw new Error('Peer not connected');
    }

    const vault = VaultService.getInstance();
    const teamSecret = await vault.getTeamSecret();

    const nonce = nanoid();
    const request: P2PMessage<RequestCollectionPayload> = {
      type: 'request_collection',
      payload: {
        collectionId,
        teamKey: teamSecret ? CryptoService.getInstance().hash(teamSecret) : undefined,
      },
      nonce,
    };

    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        this.pendingRequests.delete(nonce);
        reject(new Error('Request timeout'));
      }, 30000);

      this.pendingRequests.set(nonce, {
        resolve: async (data) => {
          clearTimeout(timeout);
          const payload = data as CollectionDataPayload;
          
          let collection = payload.collection;
          
          if (payload.encrypted && teamSecret) {
            const crypto = CryptoService.getInstance();
            const decrypted = crypto.decrypt(JSON.stringify(collection.variables), teamSecret);
            if (decrypted) {
              collection.variables = JSON.parse(decrypted);
            } else {
              reject(new Error('Failed to decrypt collection'));
              return;
            }
          }

          collection.id = nanoid();
          await vault.saveCollection(collection);
          
          resolve(collection);
        },
        reject: (error) => {
          clearTimeout(timeout);
          reject(error);
        },
      });

      ws.send(JSON.stringify(request));
    });
  }

  disconnect(peerId: string): void {
    const ws = this.connections.get(peerId);
    if (ws) {
      ws.close();
      this.connections.delete(peerId);
    }
  }

  disconnectAll(): void {
    for (const ws of this.connections.values()) {
      ws.close();
    }
    this.connections.clear();
  }
}

