import { Router } from 'express';
import { VaultService } from '../services/vault.service.js';
import { DiscoveryService } from '../services/discovery.service.js';
import { getLocalIP } from '../utils/network.js';
import { APP_VERSION, DEFAULT_PORT } from '@envshare/shared';
import type { ApiResponse, AppInfo } from '@envshare/shared';

export const infoRouter: Router = Router();

infoRouter.get('/', async (_req, res) => {
  try {
    const vault = VaultService.getInstance();
    const discovery = DiscoveryService.getInstance();
    
    const settings = await vault.getSettings();
    const collections = await vault.getCollections();
    const peers = discovery.getPeers();
    
    const info: AppInfo = {
      version: APP_VERSION,
      deviceName: settings.deviceName,
      localIp: getLocalIP(),
      port: settings.port || DEFAULT_PORT,
      sharingEnabled: settings.sharingEnabled,
      peerCount: peers.length,
      collectionCount: collections.length,
    };
    
    const response: ApiResponse<AppInfo> = {
      success: true,
      data: info,
    };
    res.json(response);
  } catch (error) {
    res.status(500).json({
      success: false,
      error: (error as Error).message,
    });
  }
});
