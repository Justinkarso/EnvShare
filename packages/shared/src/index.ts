export interface EnvVariable {
  key: string;
  value: string;
  isSecret: boolean;
}

export interface Collection {
  id: string;
  name: string;
  description?: string;
  variables: EnvVariable[];
  createdAt: string;
  updatedAt: string;
  version: number;
}

export interface CollectionSummary {
  id: string;
  name: string;
  description?: string;
  variableCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface Peer {
  id: string;
  name: string;
  host: string;
  port: number;
  collections: CollectionSummary[];
  lastSeen: string;
  isOnline: boolean;
}

export interface PeerConnection {
  peerId: string;
  status: 'connecting' | 'connected' | 'disconnected' | 'error';
  error?: string;
}

export interface Team {
  id: string;
  name: string;
  createdAt: string;
}

export interface TeamSettings {
  team?: Team;
  deviceName: string;
  sharingEnabled: boolean;
  port: number;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}

export interface ImportRequest {
  name: string;
  content: string;
  description?: string;
}

export interface PullRequest {
  peerId: string;
  collectionId: string;
}

export type WSMessageType =
  | 'peer_discovered'
  | 'peer_lost'
  | 'collection_updated'
  | 'collection_deleted'
  | 'sync_request'
  | 'sync_response'
  | 'error';

export interface WSMessage<T = unknown> {
  type: WSMessageType;
  payload: T;
  timestamp: string;
}

export interface PeerDiscoveredPayload {
  peer: Peer;
}

export interface PeerLostPayload {
  peerId: string;
}

export interface CollectionUpdatedPayload {
  collection: CollectionSummary;
}

export interface SyncRequestPayload {
  collectionId: string;
}

export interface SyncResponsePayload {
  collection: Collection;
}

export type P2PMessageType =
  | 'handshake'
  | 'handshake_ack'
  | 'list_collections'
  | 'collections_list'
  | 'request_collection'
  | 'collection_data'
  | 'error';

export interface P2PMessage<T = unknown> {
  type: P2PMessageType;
  payload: T;
  nonce?: string;
}

export interface HandshakePayload {
  deviceName: string;
  teamId?: string;
  version: string;
}

export interface CollectionsListPayload {
  collections: CollectionSummary[];
}

export interface RequestCollectionPayload {
  collectionId: string;
  teamKey?: string;
}

export interface CollectionDataPayload {
  collection: Collection;
  encrypted: boolean;
}

export interface AppInfo {
  version: string;
  deviceName: string;
  localIp: string;
  port: number;
  sharingEnabled: boolean;
  peerCount: number;
  collectionCount: number;
}

export const APP_VERSION = '1.0.0';
export const DEFAULT_PORT = 3847;
export const SERVICE_NAME = 'envshare';
export const SERVICE_TYPE = 'envshare';

