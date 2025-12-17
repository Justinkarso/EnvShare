import { Bonjour } from 'bonjour-service';
import { nanoid } from 'nanoid';
import { SERVICE_TYPE, APP_VERSION } from '@envshare/shared';
import type { Peer, CollectionSummary } from '@envshare/shared';
import { broadcast } from '../websocket/handler.js';

type BonjourInstance = InstanceType<typeof Bonjour>;

export class DiscoveryService {
  private static instance: DiscoveryService;
  private bonjour: BonjourInstance | null = null;
  private browser: ReturnType<BonjourInstance['find']> | null = null;
  private publishedService: ReturnType<BonjourInstance['publish']> | null = null;
  private peers: Map<string, Peer> = new Map();
  private deviceId: string;
  private refreshInterval: ReturnType<typeof setInterval> | null = null;
  private isSharing: boolean = true;
  private currentPort: number = 0;
  private currentDeviceName: string = '';

  private constructor() {
    this.deviceId = nanoid(8);
  }

  static getInstance(): DiscoveryService {
    if (!DiscoveryService.instance) {
      DiscoveryService.instance = new DiscoveryService();
    }
    return DiscoveryService.instance;
  }

  start(port: number, deviceName: string): void {
    this.currentPort = port;
    this.currentDeviceName = deviceName;
    this.bonjour = new Bonjour();

    this.publishService();

    console.log(`  Publishing service: ${deviceName} on port ${port}`);

    this.browser = this.bonjour.find({ type: SERVICE_TYPE }, (service) => {
      this.handleServiceFound(service);
    });

    this.browser.on('down', (service: any) => {
      this.handleServiceLost(service);
    });

    this.refreshInterval = setInterval(() => {
      this.refreshAllPeerCollections();
    }, 5000);
  }

  private async refreshAllPeerCollections(): Promise<void> {
    for (const peer of this.peers.values()) {
      try {
        await this.fetchPeerCollections(peer);
      } catch {
        // might be temporarily unavailable
      }
    }
  }

  async fetchPeerCollections(peer: Peer): Promise<void> {
    const hostsToTry = [peer.host, '127.0.0.1', 'localhost'];

    for (const host of hostsToTry) {
      try {
        const url = `http://${host}:${peer.port}/api/collections`;
        const response = await fetch(url, {
          signal: AbortSignal.timeout(2000),
        });
        
        if (response.ok) {
          const data = await response.json() as { success: boolean; data?: CollectionSummary[] };
          if (data.success && Array.isArray(data.data)) {
            const previousCount = peer.collections.length;
            peer.collections = data.data;
            peer.lastSeen = new Date().toISOString();
            
            if (host !== peer.host) {
              peer.host = host;
            }
            
            if (previousCount !== peer.collections.length) {
              console.log(`  Peer ${peer.name} has ${peer.collections.length} collection(s)`);
              broadcast({
                type: 'peer_discovered',
                payload: { peer },
                timestamp: new Date().toISOString(),
              });
            }
            return;
          }
        }
      } catch {
        continue;
      }
    }
  }

  private async handleServiceFound(service: any): Promise<void> {
    const txt = service.txt as { deviceId?: string; deviceName?: string; version?: string };
    if (txt.deviceId === this.deviceId) {
      return;
    }

    const peerId = txt.deviceId || service.name;
    
    let host = service.host;
    if (service.addresses && service.addresses.length > 0) {
      const ipv4Address = service.addresses.find((addr: string) => !addr.includes(':'));
      const nonLinkLocalAddress = service.addresses.find((addr: string) => !addr.startsWith('fe80'));
      host = ipv4Address || nonLinkLocalAddress || service.addresses[0];
    }
    
    if (this.peers.has(peerId)) {
      return;
    }

    const peer: Peer = {
      id: peerId,
      name: txt.deviceName || service.name,
      host,
      port: service.port,
      collections: [],
      lastSeen: new Date().toISOString(),
      isOnline: true,
    };

    this.peers.set(peerId, peer);
    console.log(`  Discovered peer: ${peer.name} (${peer.host}:${peer.port})`);

    await this.fetchPeerCollections(peer);

    broadcast({
      type: 'peer_discovered',
      payload: { peer },
      timestamp: new Date().toISOString(),
    });
  }

  private handleServiceLost(service: any): void {
    const txt = service.txt as { deviceId?: string };
    const peerId = txt.deviceId || service.name;

    if (this.peers.has(peerId)) {
      const peer = this.peers.get(peerId)!;
      this.peers.delete(peerId);
      console.log(`  Peer left: ${peer.name}`);

      broadcast({
        type: 'peer_lost',
        payload: { peerId },
        timestamp: new Date().toISOString(),
      });
    }
  }

  private publishService(): void {
    if (!this.bonjour || this.publishedService) return;
    
    this.publishedService = this.bonjour.publish({
      name: `${this.currentDeviceName}-${this.deviceId}`,
      type: SERVICE_TYPE,
      port: this.currentPort,
      txt: {
        version: APP_VERSION,
        deviceId: this.deviceId,
        deviceName: this.currentDeviceName,
      },
    });
    this.isSharing = true;
  }

  private unpublishService(): void {
    if (this.publishedService && typeof this.publishedService.stop === 'function') {
      this.publishedService.stop();
      this.publishedService = null;
    }
    this.isSharing = false;
  }

  setSharingEnabled(enabled: boolean): void {
    if (enabled && !this.isSharing) {
      this.publishService();
      console.log('  Sharing enabled - now discoverable');
    } else if (!enabled && this.isSharing) {
      this.unpublishService();
      console.log('  Sharing disabled - now hidden');
    }
  }

  getIsSharing(): boolean {
    return this.isSharing;
  }

  getPeers(): Peer[] {
    return Array.from(this.peers.values());
  }

  getPeer(peerId: string): Peer | undefined {
    return this.peers.get(peerId);
  }

  updatePeerCollections(peerId: string, collections: CollectionSummary[]): void {
    const peer = this.peers.get(peerId);
    if (peer) {
      peer.collections = collections;
      peer.lastSeen = new Date().toISOString();
    }
  }

  stop(): void {
    if (this.refreshInterval) {
      clearInterval(this.refreshInterval);
      this.refreshInterval = null;
    }

    if (this.browser) {
      this.browser.stop();
      this.browser = null;
    }

    if (this.publishedService && typeof this.publishedService.stop === 'function') {
      this.publishedService.stop();
      this.publishedService = null;
    }

    if (this.bonjour) {
      this.bonjour.destroy();
      this.bonjour = null;
    }

    this.peers.clear();
    console.log('  Discovery stopped');
  }
}
