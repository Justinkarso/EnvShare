import Database from 'better-sqlite3';
import path from 'path';
import os from 'os';
import fs from 'fs';
import type { Collection, CollectionSummary, TeamSettings, Team } from '@envshare/shared';
import { DEFAULT_PORT } from '@envshare/shared';

export class VaultService {
  private static instance: VaultService;
  private db: Database.Database | null = null;
  private dataDir: string;

  private constructor() {
    const customDataDir = process.env.ENVSHARE_DATA_DIR;
    
    if (customDataDir) {
      this.dataDir = path.isAbsolute(customDataDir) 
        ? customDataDir 
        : path.resolve(process.cwd(), customDataDir);
    } else {
      this.dataDir = path.join(os.homedir(), '.envshare');
    }
    
    if (!fs.existsSync(this.dataDir)) {
      fs.mkdirSync(this.dataDir, { recursive: true });
    }
    
    console.log(`  Data directory: ${this.dataDir}`);
  }

  static getInstance(): VaultService {
    if (!VaultService.instance) {
      VaultService.instance = new VaultService();
    }
    return VaultService.instance;
  }

  async initialize(): Promise<void> {
    const dbPath = path.join(this.dataDir, 'vault.db');
    this.db = new Database(dbPath);

    this.db.pragma('journal_mode = WAL');

    this.db.exec(`
      CREATE TABLE IF NOT EXISTS collections (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        description TEXT,
        variables TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        version INTEGER DEFAULT 1
      );

      CREATE TABLE IF NOT EXISTS settings (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS team (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        secret TEXT NOT NULL,
        created_at TEXT NOT NULL
      );
    `);

    const deviceName = this.getSetting('deviceName');
    if (!deviceName) {
      const instanceId = process.env.ENVSHARE_INSTANCE || '';
      const baseName = `${os.userInfo().username}-${os.hostname()}`.toLowerCase().replace(/[^a-z0-9-]/g, '-');
      const defaultName = instanceId ? `${baseName}-${instanceId}` : baseName;
      await this.setSetting('deviceName', defaultName);
      await this.setSetting('sharingEnabled', 'true');
      await this.setSetting('port', String(DEFAULT_PORT));
    }
  }

  private getSetting(key: string): string | null {
    if (!this.db) throw new Error('Database not initialized');
    const row = this.db.prepare('SELECT value FROM settings WHERE key = ?').get(key) as { value: string } | undefined;
    return row?.value ?? null;
  }

  private async setSetting(key: string, value: string): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');
    this.db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)').run(key, value);
  }

  async getSettings(): Promise<TeamSettings> {
    if (!this.db) throw new Error('Database not initialized');
    
    const teamRow = this.db.prepare('SELECT id, name, created_at FROM team LIMIT 1').get() as { id: string; name: string; created_at: string } | undefined;
    
    return {
      team: teamRow ? {
        id: teamRow.id,
        name: teamRow.name,
        createdAt: teamRow.created_at,
      } : undefined,
      deviceName: this.getSetting('deviceName') || 'unknown',
      sharingEnabled: this.getSetting('sharingEnabled') === 'true',
      port: parseInt(this.getSetting('port') || String(DEFAULT_PORT), 10),
    };
  }

  async updateSettings(settings: Partial<TeamSettings>): Promise<void> {
    if (settings.deviceName !== undefined) {
      await this.setSetting('deviceName', settings.deviceName);
    }
    if (settings.sharingEnabled !== undefined) {
      await this.setSetting('sharingEnabled', String(settings.sharingEnabled));
    }
    if (settings.port !== undefined) {
      await this.setSetting('port', String(settings.port));
    }
  }

  async setTeam(team: Team, secret: string): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');
    
    this.db.prepare('DELETE FROM team').run();
    
    this.db.prepare(
      'INSERT INTO team (id, name, secret, created_at) VALUES (?, ?, ?, ?)'
    ).run(team.id, team.name, secret, team.createdAt);
  }

  async getTeamSecret(): Promise<string | null> {
    if (!this.db) throw new Error('Database not initialized');
    const row = this.db.prepare('SELECT secret FROM team LIMIT 1').get() as { secret: string } | undefined;
    return row?.secret ?? null;
  }

  async clearTeam(): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');
    this.db.prepare('DELETE FROM team').run();
  }

  async getCollections(): Promise<CollectionSummary[]> {
    if (!this.db) throw new Error('Database not initialized');
    
    const rows = this.db.prepare(`
      SELECT id, name, description, variables, created_at, updated_at
      FROM collections
      ORDER BY updated_at DESC
    `).all() as Array<{
      id: string;
      name: string;
      description: string | null;
      variables: string;
      created_at: string;
      updated_at: string;
    }>;

    return rows.map((row) => ({
      id: row.id,
      name: row.name,
      description: row.description ?? undefined,
      variableCount: JSON.parse(row.variables).length,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }));
  }

  async getCollection(id: string): Promise<Collection | null> {
    if (!this.db) throw new Error('Database not initialized');
    
    const row = this.db.prepare(`
      SELECT id, name, description, variables, created_at, updated_at, version
      FROM collections
      WHERE id = ?
    `).get(id) as {
      id: string;
      name: string;
      description: string | null;
      variables: string;
      created_at: string;
      updated_at: string;
      version: number;
    } | undefined;

    if (!row) return null;

    return {
      id: row.id,
      name: row.name,
      description: row.description ?? undefined,
      variables: JSON.parse(row.variables),
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      version: row.version,
    };
  }

  async saveCollection(collection: Collection): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');
    
    this.db.prepare(`
      INSERT OR REPLACE INTO collections (id, name, description, variables, created_at, updated_at, version)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      collection.id,
      collection.name,
      collection.description ?? null,
      JSON.stringify(collection.variables),
      collection.createdAt,
      collection.updatedAt,
      collection.version
    );
  }

  async deleteCollection(id: string): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');
    this.db.prepare('DELETE FROM collections WHERE id = ?').run(id);
  }

  async getCollectionByName(name: string): Promise<Collection | null> {
    if (!this.db) throw new Error('Database not initialized');
    
    const row = this.db.prepare(`
      SELECT id, name, description, variables, created_at, updated_at, version
      FROM collections
      WHERE LOWER(name) = LOWER(?)
    `).get(name) as {
      id: string;
      name: string;
      description: string | null;
      variables: string;
      created_at: string;
      updated_at: string;
      version: number;
    } | undefined;

    if (!row) return null;

    return {
      id: row.id,
      name: row.name,
      description: row.description ?? undefined,
      variables: JSON.parse(row.variables),
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      version: row.version,
    };
  }

  async collectionNameExists(name: string, excludeId?: string): Promise<boolean> {
    if (!this.db) throw new Error('Database not initialized');
    
    let query = 'SELECT COUNT(*) as count FROM collections WHERE LOWER(name) = LOWER(?)';
    const params: string[] = [name];
    
    if (excludeId) {
      query += ' AND id != ?';
      params.push(excludeId);
    }
    
    const row = this.db.prepare(query).get(...params) as { count: number };
    return row.count > 0;
  }
}
