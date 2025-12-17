import { Router } from 'express';
import { VaultService } from '../services/vault.service.js';
import { CryptoService } from '../services/crypto.service.js';
import { DiscoveryService } from '../services/discovery.service.js';
import type { ApiResponse, TeamSettings, Team } from '@envshare/shared';

export const settingsRouter: Router = Router();

settingsRouter.get('/', async (_req, res) => {
  try {
    const vault = VaultService.getInstance();
    const settings = await vault.getSettings();
    
    const response: ApiResponse<TeamSettings> = {
      success: true,
      data: settings,
    };
    res.json(response);
  } catch (error) {
    res.status(500).json({
      success: false,
      error: (error as Error).message,
    });
  }
});

settingsRouter.put('/', async (req, res) => {
  try {
    const { deviceName, sharingEnabled, port } = req.body;
    const vault = VaultService.getInstance();
    const discovery = DiscoveryService.getInstance();
    
    await vault.updateSettings({
      deviceName,
      sharingEnabled,
      port,
    });
    
    if (sharingEnabled !== undefined) {
      discovery.setSharingEnabled(sharingEnabled);
    }
    
    const settings = await vault.getSettings();
    
    const response: ApiResponse<TeamSettings> = {
      success: true,
      data: settings,
    };
    res.json(response);
  } catch (error) {
    res.status(500).json({
      success: false,
      error: (error as Error).message,
    });
  }
});

settingsRouter.post('/team', async (req, res) => {
  try {
    const { name } = req.body;
    
    if (!name) {
      return res.status(400).json({
        success: false,
        error: 'Team name is required',
      });
    }

    const crypto = CryptoService.getInstance();
    const vault = VaultService.getInstance();
    
    const teamKey = crypto.generateTeamKey();
    const team: Team = {
      id: teamKey.id,
      name,
      createdAt: new Date().toISOString(),
    };
    
    await vault.setTeam(team, teamKey.secret);
    
    const response: ApiResponse<{ team: Team; teamKey: string }> = {
      success: true,
      data: {
        team,
        teamKey: teamKey.fullKey,
      },
    };
    res.status(201).json(response);
  } catch (error) {
    res.status(500).json({
      success: false,
      error: (error as Error).message,
    });
  }
});

settingsRouter.post('/team/join', async (req, res) => {
  try {
    const { teamKey, teamName } = req.body;
    
    if (!teamKey) {
      return res.status(400).json({
        success: false,
        error: 'Team key is required',
      });
    }

    const crypto = CryptoService.getInstance();
    const vault = VaultService.getInstance();
    
    const parsed = crypto.parseTeamKey(teamKey);
    if (!parsed) {
      return res.status(400).json({
        success: false,
        error: 'Invalid team key format',
      });
    }
    
    const team: Team = {
      id: parsed.id,
      name: teamName || `Team ${parsed.id.slice(0, 8)}`,
      createdAt: new Date().toISOString(),
    };
    
    await vault.setTeam(team, parsed.secret);
    
    const response: ApiResponse<Team> = {
      success: true,
      data: team,
    };
    res.json(response);
  } catch (error) {
    res.status(500).json({
      success: false,
      error: (error as Error).message,
    });
  }
});

settingsRouter.delete('/team', async (_req, res) => {
  try {
    const vault = VaultService.getInstance();
    await vault.clearTeam();
    
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: (error as Error).message,
    });
  }
});
