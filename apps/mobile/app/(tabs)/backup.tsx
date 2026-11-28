import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, Switch } from 'react-native';
import { useTheme } from '../../src/theme/ThemeContext';
import { Card } from '../../src/components/Card';
import { Button } from '../../src/components/Button';
import { Badge } from '../../src/components/Badge';
import { MessageRepository } from '../../src/repositories/MessageRepository';
import { SyncQueueRepository } from '../../src/repositories/SyncQueueRepository';
import { CloudSyncService } from '../../src/services/CloudSyncService';

export default function BackupManagerScreen() {
  const { colors } = useTheme();

  const [wifiOnly, setWifiOnly] = useState(true);
  const [autoSyncMedia, setAutoSyncMedia] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [lastSyncText, setLastSyncText] = useState('Not synced yet');
  const [stats, setStats] = useState({
    syncedMessages: 0,
    syncedMedia: 0,
    pendingJobs: 0,
  });

  const loadStats = useCallback(async () => {
    try {
      const archiveStats = await MessageRepository.getStats();
      const queueStats = await SyncQueueRepository.getStats();
      const syncedCount = Math.max(0, archiveStats.totalMessages - archiveStats.pendingSync);

      setStats({
        syncedMessages: syncedCount,
        syncedMedia: archiveStats.totalMedia,
        pendingJobs: queueStats.queued + archiveStats.pendingSync,
      });
    } catch (e) {
      // Fallback
    }
  }, []);

  useEffect(() => {
    loadStats();

    const unsubscribe = CloudSyncService.subscribe((progress) => {
      setSyncing(progress.isSyncing);
      if (progress.lastSyncedAt) {
        setLastSyncText(progress.lastSyncedAt.toLocaleTimeString());
      }
    });

    return unsubscribe;
  }, [loadStats]);

  const handleManualSync = async () => {
    await CloudSyncService.syncNow();
    await loadStats();
  };

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.primaryText }]}>Cloud Backup</Text>
        <Text style={[styles.subtitle, { color: colors.secondaryText }]}>
          Encrypted synchronization to MongoDB Atlas and Cloudinary
        </Text>
      </View>

      {/* Sync Status Banner */}
      <Card variant="outlined" style={[styles.statusCard, { borderColor: colors.primaryAccent + '40' }]}>
        <View style={styles.statusHeader}>
          <Text style={[styles.statusTitle, { color: colors.primaryText }]}>Backup Overview</Text>
          <Badge label="ENCRYPTED AES-256" variant="info" size="sm" />
        </View>

        <View style={styles.syncStatsRow}>
          <View style={styles.syncStatCol}>
            <Text style={[styles.syncStatValue, { color: colors.primaryText }]}>
              {stats.syncedMessages}
            </Text>
            <Text style={[styles.syncStatLabel, { color: colors.secondaryText }]}>Synced Messages</Text>
          </View>
          <View style={styles.syncStatCol}>
            <Text style={[styles.syncStatValue, { color: colors.primaryText }]}>
              {stats.syncedMedia}
            </Text>
            <Text style={[styles.syncStatLabel, { color: colors.secondaryText }]}>Synced Media</Text>
          </View>
          <View style={styles.syncStatCol}>
            <Text style={[styles.syncStatValue, { color: stats.pendingJobs > 0 ? colors.warning : colors.primaryText }]}>
              {stats.pendingJobs}
            </Text>
            <Text style={[styles.syncStatLabel, { color: colors.secondaryText }]}>Pending Jobs</Text>
          </View>
        </View>

        <Text style={[styles.lastSyncText, { color: colors.secondaryText }]}>
          Last backup: {lastSyncText}
        </Text>

        <Button
          title={syncing ? 'Synchronizing...' : 'Sync Now'}
          onPress={handleManualSync}
          loading={syncing}
          variant="primary"
          style={{ marginTop: 14 }}
        />
      </Card>

      {/* Backup Preferences */}
      <Text style={[styles.sectionHeading, { color: colors.primaryText }]}>Backup Preferences</Text>

      <Card variant="default" style={styles.prefCard}>
        <View style={styles.prefRow}>
          <View style={styles.prefTextCol}>
            <Text style={[styles.prefTitle, { color: colors.primaryText }]}>Wi-Fi Only Sync</Text>
            <Text style={[styles.prefSub, { color: colors.secondaryText }]}>
              Preserve mobile data by syncing only on Wi-Fi networks
            </Text>
          </View>
          <Switch
            value={wifiOnly}
            onValueChange={setWifiOnly}
            thumbColor={wifiOnly ? colors.primaryAccent : '#CCCCCC'}
            trackColor={{ true: colors.primaryAccent + '60', false: colors.divider }}
          />
        </View>
      </Card>

      <Card variant="default" style={styles.prefCard}>
        <View style={styles.prefRow}>
          <View style={styles.prefTextCol}>
            <Text style={[styles.prefTitle, { color: colors.primaryText }]}>Auto-Sync Media Files</Text>
            <Text style={[styles.prefSub, { color: colors.secondaryText }]}>
              Automatically upload encrypted images, documents, and audio
            </Text>
          </View>
          <Switch
            value={autoSyncMedia}
            onValueChange={setAutoSyncMedia}
            thumbColor={autoSyncMedia ? colors.primaryAccent : '#CCCCCC'}
            trackColor={{ true: colors.primaryAccent + '60', false: colors.divider }}
          />
        </View>
      </Card>

      {/* WorkManager Status */}
      <Card variant="outlined" style={styles.workerCard}>
        <View style={styles.workerRow}>
          <View>
            <Text style={[styles.workerTitle, { color: colors.primaryText }]}>Android WorkManager Engine</Text>
            <Text style={[styles.workerSub, { color: colors.secondaryText }]}>
              Persistent background queue with exponential backoff retry
            </Text>
          </View>
          <Badge label="ACTIVE" variant="success" size="sm" />
        </View>
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  header: {
    marginBottom: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
  },
  subtitle: {
    fontSize: 13,
    marginTop: 4,
  },
  statusCard: {
    padding: 18,
    marginBottom: 24,
  },
  statusHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  statusTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  syncStatsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 12,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#3333',
    marginBottom: 12,
  },
  syncStatCol: {
    alignItems: 'center',
  },
  syncStatValue: {
    fontSize: 22,
    fontWeight: '800',
  },
  syncStatLabel: {
    fontSize: 11,
    marginTop: 2,
  },
  lastSyncText: {
    fontSize: 12,
    textAlign: 'center',
  },
  sectionHeading: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 12,
  },
  prefCard: {
    padding: 16,
    marginBottom: 10,
  },
  prefRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  prefTextCol: {
    flex: 1,
    paddingRight: 16,
  },
  prefTitle: {
    fontSize: 15,
    fontWeight: '600',
  },
  prefSub: {
    fontSize: 12,
    marginTop: 3,
    lineHeight: 17,
  },
  workerCard: {
    marginTop: 16,
    padding: 16,
  },
  workerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  workerTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  workerSub: {
    fontSize: 12,
    marginTop: 2,
  },
});
