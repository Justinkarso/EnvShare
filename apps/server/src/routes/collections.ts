import { Router } from 'express';
import { VaultService } from '../services/vault.service.js';
import { parseEnvContent, stringifyEnv } from '../utils/env-parser.js';
import { nanoid } from 'nanoid';
import { broadcast } from '../websocket/handler.js';
import type { Collection, CollectionSummary, ApiResponse } from '@envshare/shared';

export const collectionsRouter: Router = Router();

collectionsRouter.get('/', async (_req, res) => {
  try {
    const vault = VaultService.getInstance();
    const collections = await vault.getCollections();
    
    const response: ApiResponse<CollectionSummary[]> = {
      success: true,
      data: collections,
    };
    res.json(response);
  } catch (error) {
    res.status(500).json({
      success: false,
      error: (error as Error).message,
    });
  }
});

collectionsRouter.get('/:id', async (req, res) => {
  try {
    const vault = VaultService.getInstance();
    const collection = await vault.getCollection(req.params.id);
    
    if (!collection) {
      return res.status(404).json({
        success: false,
        error: 'Collection not found',
      });
    }

    const response: ApiResponse<Collection> = {
      success: true,
      data: collection,
    };
    res.json(response);
  } catch (error) {
    res.status(500).json({
      success: false,
      error: (error as Error).message,
    });
  }
});

collectionsRouter.post('/', async (req, res) => {
  try {
    const { name, description, variables = [] } = req.body;
    
    if (!name) {
      return res.status(400).json({
        success: false,
        error: 'Name is required',
      });
    }

    const vault = VaultService.getInstance();
    
    const exists = await vault.collectionNameExists(name);
    if (exists) {
      return res.status(409).json({
        success: false,
        error: `A collection named "${name}" already exists`,
      });
    }
    
    const now = new Date().toISOString();
    
    const collection: Collection = {
      id: nanoid(),
      name,
      description,
      variables,
      createdAt: now,
      updatedAt: now,
      version: 1,
    };

    await vault.saveCollection(collection);
    
    broadcast({
      type: 'collection_updated',
      payload: {
        collection: {
          id: collection.id,
          name: collection.name,
          description: collection.description,
          variableCount: collection.variables.length,
          createdAt: collection.createdAt,
          updatedAt: collection.updatedAt,
        },
      },
      timestamp: now,
    });

    const response: ApiResponse<Collection> = {
      success: true,
      data: collection,
    };
    res.status(201).json(response);
  } catch (error) {
    res.status(500).json({
      success: false,
      error: (error as Error).message,
    });
  }
});

collectionsRouter.put('/:id', async (req, res) => {
  try {
    const vault = VaultService.getInstance();
    const existing = await vault.getCollection(req.params.id);
    
    if (!existing) {
      return res.status(404).json({
        success: false,
        error: 'Collection not found',
      });
    }

    const { name, description, variables } = req.body;
    const now = new Date().toISOString();
    
    const updated: Collection = {
      ...existing,
      name: name ?? existing.name,
      description: description ?? existing.description,
      variables: variables ?? existing.variables,
      updatedAt: now,
      version: existing.version + 1,
    };

    await vault.saveCollection(updated);

    broadcast({
      type: 'collection_updated',
      payload: {
        collection: {
          id: updated.id,
          name: updated.name,
          description: updated.description,
          variableCount: updated.variables.length,
          createdAt: updated.createdAt,
          updatedAt: updated.updatedAt,
        },
      },
      timestamp: now,
    });

    const response: ApiResponse<Collection> = {
      success: true,
      data: updated,
    };
    res.json(response);
  } catch (error) {
    res.status(500).json({
      success: false,
      error: (error as Error).message,
    });
  }
});

collectionsRouter.delete('/:id', async (req, res) => {
  try {
    const vault = VaultService.getInstance();
    const existing = await vault.getCollection(req.params.id);
    
    if (!existing) {
      return res.status(404).json({
        success: false,
        error: 'Collection not found',
      });
    }

    await vault.deleteCollection(req.params.id);

    broadcast({
      type: 'collection_deleted',
      payload: { collectionId: req.params.id },
      timestamp: new Date().toISOString(),
    });

    res.json({ success: true });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: (error as Error).message,
    });
  }
});

collectionsRouter.post('/import', async (req, res) => {
  try {
    const { name, content, description } = req.body;
    
    if (!name || !content) {
      return res.status(400).json({
        success: false,
        error: 'Name and content are required',
      });
    }

    const vault = VaultService.getInstance();
    
    const exists = await vault.collectionNameExists(name);
    if (exists) {
      return res.status(409).json({
        success: false,
        error: `A collection named "${name}" already exists`,
      });
    }

    const variables = parseEnvContent(content);
    const now = new Date().toISOString();
    
    const collection: Collection = {
      id: nanoid(),
      name,
      description,
      variables,
      createdAt: now,
      updatedAt: now,
      version: 1,
    };

    await vault.saveCollection(collection);

    broadcast({
      type: 'collection_updated',
      payload: {
        collection: {
          id: collection.id,
          name: collection.name,
          description: collection.description,
          variableCount: collection.variables.length,
          createdAt: collection.createdAt,
          updatedAt: collection.updatedAt,
        },
      },
      timestamp: now,
    });

    const response: ApiResponse<Collection> = {
      success: true,
      data: collection,
    };
    res.status(201).json(response);
  } catch (error) {
    res.status(500).json({
      success: false,
      error: (error as Error).message,
    });
  }
});

collectionsRouter.get('/:id/export', async (req, res) => {
  try {
    const vault = VaultService.getInstance();
    const collection = await vault.getCollection(req.params.id);
    
    if (!collection) {
      return res.status(404).json({
        success: false,
        error: 'Collection not found',
      });
    }

    const envContent = stringifyEnv(collection.variables);
    
    res.setHeader('Content-Type', 'text/plain');
    res.setHeader('Content-Disposition', `attachment; filename="${collection.name}.env"`);
    res.send(envContent);
  } catch (error) {
    res.status(500).json({
      success: false,
      error: (error as Error).message,
    });
  }
});
