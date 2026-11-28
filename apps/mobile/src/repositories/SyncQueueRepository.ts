import { DatabaseManager } from '../database/DatabaseManager';

export interface QueueItem {
  id: string;
  recordId: string;
  recordType: 'message' | 'media';
  payload: any;
  status: 'queued' | 'syncing' | 'failed';
  retryCount: number;
  lastError?: string;
  createdAt: number;
}

export class SyncQueueRepository {
  static async enqueue(
    recordId: string,
    recordType: 'message' | 'media',
    payload: any
  ): Promise<void> {
    const db = await DatabaseManager.getDatabase();
    const id = `queue-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const now = Date.now();

    await db.runAsync(
      `INSERT OR REPLACE INTO sync_queue (
        id, record_id, record_type, payload, status, retry_count, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      id,
      recordId,
      recordType,
      JSON.stringify(payload),
      'queued',
      0,
      now
    );
  }

  static async getPending(limit = 50): Promise<QueueItem[]> {
    const db = await DatabaseManager.getDatabase();
    const rows = await db.getAllAsync<any>(
      `SELECT * FROM sync_queue WHERE status = 'queued' ORDER BY created_at ASC`
    );

    return rows.slice(0, limit).map((row) => ({
      id: row.id,
      recordId: row.record_id,
      recordType: row.record_type,
      payload: JSON.parse(row.payload),
      status: row.status,
      retryCount: row.retry_count,
      lastError: row.last_error,
      createdAt: row.created_at,
    }));
  }

  static async markCompleted(id: string): Promise<void> {
    const db = await DatabaseManager.getDatabase();
    await db.runAsync(`DELETE FROM sync_queue WHERE id = ?`, id);
  }

  static async markFailed(id: string, error: string): Promise<void> {
    const db = await DatabaseManager.getDatabase();
    await db.runAsync(
      `UPDATE sync_queue SET status = 'failed', retry_count = retry_count + 1, last_error = ? WHERE id = ?`,
      error,
      id
    );
  }

  static async getStats(): Promise<{ queued: number; failed: number; total: number }> {
    const db = await DatabaseManager.getDatabase();
    const rows = await db.getAllAsync<any>(
      `SELECT status, count(*) as count FROM sync_queue GROUP BY status`
    );

    let queued = 0;
    let failed = 0;

    for (const r of rows) {
      if (r.status === 'queued') queued = r.count;
      if (r.status === 'failed') failed = r.count;
    }

    return { queued, failed, total: queued + failed };
  }
}
