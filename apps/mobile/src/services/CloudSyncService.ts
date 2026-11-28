import { SyncQueueRepository, QueueItem } from '../repositories/SyncQueueRepository';
import { MessageRepository } from '../repositories/MessageRepository';
import { useAuthStore } from '../store/authStore';

export interface SyncConfig {
  apiUrl: string;
  wifiOnly: boolean;
  autoSyncMedia: boolean;
  batchSize: number;
}

export interface SyncProgress {
  isSyncing: boolean;
  lastSyncedAt: Date | null;
  syncedCount: number;
  failedCount: number;
  lastError: string | null;
}

export type SyncStatusListener = (progress: SyncProgress) => void;

class CloudSyncEngine {
  private config: SyncConfig = {
    apiUrl: 'http://10.0.2.2:5000', // Standard Android emulator loopback to host
    wifiOnly: true,
    autoSyncMedia: true,
    batchSize: 50,
  };

  private progress: SyncProgress = {
    isSyncing: false,
    lastSyncedAt: null,
    syncedCount: 0,
    failedCount: 0,
    lastError: null,
  };

  private listeners: Set<SyncStatusListener> = new Set();
  private mockNetworkFetcher?: (url: string, options: any) => Promise<any>;

  public configure(newConfig: Partial<SyncConfig>) {
    this.config = { ...this.config, ...newConfig };
  }

  public getConfig(): SyncConfig {
    return { ...this.config };
  }

  public getProgress(): SyncProgress {
    return { ...this.progress };
  }

  public subscribe(listener: SyncStatusListener): () => void {
    this.listeners.add(listener);
    listener(this.getProgress());
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notify() {
    for (const listener of this.listeners) {
      try {
        listener(this.getProgress());
      } catch (e) {
        // Safe dispatch
      }
    }
  }

  /**
   * For testing without real HTTP server
   */
  public setMockFetcher(fetcher?: (url: string, options: any) => Promise<any>) {
    this.mockNetworkFetcher = fetcher;
  }

  /**
   * Trigger immediate queue drain and synchronization
   */
  public async syncNow(): Promise<{ synced: number; failed: number }> {
    if (this.progress.isSyncing) {
      return { synced: 0, failed: 0 };
    }

    this.progress.isSyncing = true;
    this.progress.lastError = null;
    this.notify();

    let totalSynced = 0;
    let totalFailed = 0;

    try {
      const auth = useAuthStore.getState();
      const token = auth.tokens?.accessToken;
      const deviceId = auth.activeDeviceId;

      const pendingItems = await SyncQueueRepository.getPending(this.config.batchSize);

      if (pendingItems.length === 0) {
        this.progress.isSyncing = false;
        this.notify();
        return { synced: 0, failed: 0 };
      }

      // Group message items for batch sync
      const messageQueueItems: QueueItem[] = [];
      const messagesPayload: any[] = [];

      for (const item of pendingItems) {
        if (item.recordType === 'message' && item.payload) {
          messageQueueItems.push(item);
          messagesPayload.push(item.payload);
        }
      }

      if (messagesPayload.length > 0) {
        const syncUrl = `${this.config.apiUrl}/api/v1/messages/sync`;
        const headers: Record<string, string> = {
          'Content-Type': 'application/json',
        };

        if (token) headers['Authorization'] = `Bearer ${token}`;
        if (deviceId) headers['X-Device-Id'] = deviceId;

        let responseData: any = null;

        if (this.mockNetworkFetcher) {
          responseData = await this.mockNetworkFetcher(syncUrl, {
            method: 'POST',
            headers,
            body: JSON.stringify({ messages: messagesPayload }),
          });
        } else {
          const res = await fetch(syncUrl, {
            method: 'POST',
            headers,
            body: JSON.stringify({ messages: messagesPayload }),
          });

          if (!res.ok) {
            const errBody = await res.json().catch(() => ({}));
            throw new Error(errBody.error?.message || `Sync failed with HTTP ${res.status}`);
          }

          responseData = await res.json();
        }

        // Batch succeeded: update local storage and remove from queue
        for (const item of messageQueueItems) {
          await SyncQueueRepository.markCompleted(item.id);
          await MessageRepository.updateBackupStatus(item.recordId, 'synced');
          totalSynced++;
        }
      }

      this.progress.lastSyncedAt = new Date();
      this.progress.syncedCount += totalSynced;
    } catch (err: any) {
      this.progress.lastError = err.message || 'Unknown network error';
      totalFailed++;
      this.progress.failedCount += totalFailed;
    } finally {
      this.progress.isSyncing = false;
      this.notify();
    }

    return { synced: totalSynced, failed: totalFailed };
  }
}

export const CloudSyncService = new CloudSyncEngine();
