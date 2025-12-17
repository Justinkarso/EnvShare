import { WebSocketServer, WebSocket } from 'ws';
import type { Server } from 'http';
import { nanoid } from 'nanoid';
import { APP_VERSION } from '@envshare/shared';
import type { 
  WSMessage, 
  P2PMessage, 
  HandshakePayload,
  CollectionsListPayload,
  RequestCollectionPayload,
  CollectionDataPayload
} from '@envshare/shared';
import { VaultService } from '../services/vault.service.js';
import { CryptoService } from '../services/crypto.service.js';

interface ClientConnection {
  ws: WebSocket;
  id: string;
  isP2P: boolean;
  deviceName?: string;
}

const clients: Map<string, ClientConnection> = new Map();

export function initWebSocket(server: Server): void {
  const wss = new WebSocketServer({ server });

  wss.on('connection', (ws, req) => {
    const isP2P = req.url === '/p2p';
    const clientId = nanoid(8);
    
    const client: ClientConnection = {
      ws,
      id: clientId,
      isP2P,
    };
    
    clients.set(clientId, client);

    if (isP2P) {
      handleP2PConnection(client);
    } else {
      handleClientConnection(client);
    }

    ws.on('close', () => {
      clients.delete(clientId);
    });

    ws.on('error', (error) => {
      console.error(`WebSocket error for ${clientId}:`, error);
      clients.delete(clientId);
    });
  });
}

function handleClientConnection(client: ClientConnection): void {
  client.ws.on('message', (data) => {
    try {
      const message = JSON.parse(data.toString());
      console.log('Client message:', message);
    } catch (error) {
      console.error('Invalid message from client:', error);
    }
  });
}

async function handleP2PConnection(client: ClientConnection): Promise<void> {
  const vault = VaultService.getInstance();
  const crypto = CryptoService.getInstance();

  client.ws.on('message', async (data) => {
    try {
      const message = JSON.parse(data.toString()) as P2PMessage;

      switch (message.type) {
        case 'handshake': {
          const payload = message.payload as HandshakePayload;
          client.deviceName = payload.deviceName;
          
          const settings = await vault.getSettings();
          const collections = await vault.getCollections();
          
          const response: P2PMessage<HandshakePayload & { collections: typeof collections }> = {
            type: 'handshake_ack',
            payload: {
              deviceName: settings.deviceName,
              teamId: settings.team?.id,
              version: APP_VERSION,
              collections,
            },
          };
          client.ws.send(JSON.stringify(response));
          break;
        }

        case 'list_collections': {
          const collections = await vault.getCollections();
          
          const response: P2PMessage<CollectionsListPayload> = {
            type: 'collections_list',
            payload: { collections },
            nonce: message.nonce,
          };
          client.ws.send(JSON.stringify(response));
          break;
        }

        case 'request_collection': {
          const { collectionId, teamKey } = message.payload as RequestCollectionPayload;
          const collection = await vault.getCollection(collectionId);
          
          if (!collection) {
            const errorResponse: P2PMessage = {
              type: 'error',
              payload: { error: 'Collection not found' },
              nonce: message.nonce,
            };
            client.ws.send(JSON.stringify(errorResponse));
            break;
          }

          const ourTeamSecret = await vault.getTeamSecret();
          let encrypted = false;
          let collectionToSend = { ...collection };

          if (ourTeamSecret) {
            const ourHash = crypto.hash(ourTeamSecret);
            if (teamKey !== ourHash) {
              const errorResponse: P2PMessage = {
                type: 'error',
                payload: { error: 'Team key mismatch' },
                nonce: message.nonce,
              };
              client.ws.send(JSON.stringify(errorResponse));
              break;
            }

            collectionToSend.variables = JSON.parse(
              crypto.encrypt(JSON.stringify(collection.variables), ourTeamSecret)
            );
            encrypted = true;
          }

          const response: P2PMessage<CollectionDataPayload> = {
            type: 'collection_data',
            payload: {
              collection: collectionToSend,
              encrypted,
            },
            nonce: message.nonce,
          };
          client.ws.send(JSON.stringify(response));
          break;
        }
      }
    } catch (error) {
      console.error('P2P message error:', error);
    }
  });
}

export function broadcast(message: WSMessage): void {
  const messageStr = JSON.stringify(message);
  
  for (const client of clients.values()) {
    if (!client.isP2P && client.ws.readyState === WebSocket.OPEN) {
      client.ws.send(messageStr);
    }
  }
}

export function getConnectedClients(): number {
  return Array.from(clients.values()).filter((connection) => !connection.isP2P).length;
}
