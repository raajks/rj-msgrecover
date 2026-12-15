import { Platform } from 'react-native';
import * as SQLite from 'expo-sqlite';
import {
  CREATE_MESSAGES_TABLE,
  CREATE_MEDIA_TABLE,
  CREATE_SYNC_QUEUE_TABLE,
  CREATE_INDEXES,
  COLUMN_MIGRATIONS,
} from './schema';

export interface SqliteDbInterface {
  execAsync(sql: string): Promise<void>;
  runAsync(sql: string, ...args: any[]): Promise<{ changes: number; lastInsertRowId: number }>;
  getAllAsync<T = any>(sql: string, ...args: any[]): Promise<T[]>;
  getFirstAsync<T = any>(sql: string, ...args: any[]): Promise<T | null>;
}

export class DatabaseManager {
  private static db: SqliteDbInterface | null = null;
  private static isInitialized = false;

  static async getDatabase(): Promise<SqliteDbInterface> {
    if (this.db && this.isInitialized) {
      return this.db;
    }

    if (Platform.OS === 'android' || Platform.OS === 'ios') {
      try {
        const expoDb = await SQLite.openDatabaseAsync('rj_msgrecover.db');
        this.db = expoDb as unknown as SqliteDbInterface;
      } catch (err) {
        console.warn('Native SQLite open failed, using in-memory mock', err);
        this.db = this.createMockDatabase();
      }
    } else {
      // In web/test environments, provide in-memory SQL mock
      this.db = this.createMockDatabase();
    }

    await this.initSchema(this.db);
    this.isInitialized = true;
    return this.db;
  }

  private static async initSchema(database: SqliteDbInterface): Promise<void> {
    await database.execAsync(CREATE_MESSAGES_TABLE);
    await database.execAsync(CREATE_MEDIA_TABLE);
    await database.execAsync(CREATE_SYNC_QUEUE_TABLE);
    await database.execAsync(CREATE_INDEXES);

    // Add columns introduced after the first release (existing installs keep their data).
    for (const table of ['messages', 'media']) {
      let existing: string[] = [];
      try {
        const cols = await database.getAllAsync<{ name: string }>(`PRAGMA table_info(${table})`);
        existing = cols.map((c) => c.name);
      } catch {}
      for (const m of COLUMN_MIGRATIONS.filter((x) => x.table === table)) {
        if (existing.includes(m.column)) continue;
        try {
          await database.execAsync(`ALTER TABLE ${m.table} ADD COLUMN ${m.column} ${m.type};`);
        } catch {}
      }
    }

    // Cleanup legacy "System Event" rows (older versions created one per swiped notification)
    try {
      await database.execAsync(
        "DELETE FROM messages WHERE sender_name = 'System Event' OR message_type = 'system';"
      );
      // Cleanup unlinked Instagram/Snapchat gallery rows that were captured from DCIM/Pictures
      await database.execAsync(
        "DELETE FROM media WHERE message_id IS NULL AND source_app_name IN ('Instagram', 'Snapchat');"
      );
    } catch {}
  }

  /**
   * In-memory mock for web preview or test runners
   */
  private static createMockDatabase(): SqliteDbInterface {
    const memoryStore: Record<string, any[]> = {
      messages: [],
      sync_queue: [],
    };

    return {
      execAsync: async () => {},
      runAsync: async (sql: string, ...args: any[]) => {
        if (sql.includes('INSERT') && sql.includes('INTO messages')) {
          memoryStore.messages.push({
            id: args[0],
            source_package: args[1],
            source_app_name: args[2],
            sender_name: args[3],
            conversation_title: args[4],
            message_text_encrypted: args[5],
            message_type: args[6],
            received_at: args[7],
            captured_at: args[8],
            deletion_status: args[9],
            is_group_conversation: args[10],
            capture_completeness: args[11],
            is_favorite: args[12],
            backup_status: args[13],
            attachment_uri: args[14],
            attachment_mime_type: args[15],
            created_at: args[16],
            updated_at: args[17],
          });
        } else if (sql.includes('INSERT') && sql.includes('INTO sync_queue')) {
          memoryStore.sync_queue.push({
            id: args[0],
            record_id: args[1],
            record_type: args[2],
            payload: args[3],
            status: args[4],
            retry_count: args[5],
            created_at: args[6],
          });
        } else if (sql.includes('DELETE FROM messages WHERE id =')) {
          const id = args[0];
          memoryStore.messages = memoryStore.messages.filter((m) => m.id !== id);
        } else if (sql.includes('UPDATE messages SET is_favorite')) {
          const fav = args[0];
          const id = args[1];
          const item = memoryStore.messages.find((m) => m.id === id);
          if (item) item.is_favorite = fav;
        }
        return { changes: 1, lastInsertRowId: 1 };
      },
      getAllAsync: async <T>(sql: string, ...args: any[]): Promise<T[]> => {
        if (sql.includes('FROM messages')) {
          return memoryStore.messages as unknown as T[];
        }
        if (sql.includes('FROM sync_queue')) {
          return memoryStore.sync_queue as unknown as T[];
        }
        return [] as T[];
      },
      getFirstAsync: async <T>(sql: string, ...args: any[]): Promise<T | null> => {
        if (sql.includes('FROM messages WHERE id =')) {
          const id = args[0];
          const found = memoryStore.messages.find((m) => m.id === id);
          return (found as unknown as T) || null;
        }
        return null;
      },
    };
  }
}
