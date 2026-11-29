import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, Switch, TextInput, TouchableOpacity, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../src/theme/ThemeContext';
import { Card } from '../../src/components/Card';
import { Button } from '../../src/components/Button';
import { Badge } from '../../src/components/Badge';
import { MessageRepository } from '../../src/repositories/MessageRepository';
import { SyncQueueRepository } from '../../src/repositories/SyncQueueRepository';
import { CloudSyncService } from '../../src/services/CloudSyncService';

export default function BackupManagerScreen() {
  const { colors } = useTheme();

  const [apiUrl, setApiUrl] = useState(CloudSyncService.getConfig().apiUrl);
  const [wifiOnly, setWifiOnly] = useState(true);
  const [autoSync, setAutoSync] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [lastSyncText, setLastSyncText] = useState('Not synced yet');
  const [connectionStatus, setConnectionStatus] = useState<'idle' | 'checking' | 'connected' | 'error'>('idle');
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

  const handleSaveApiUrl = () => {
    CloudSyncService.configure({ apiUrl: apiUrl.trim() });
    Alert.alert('Configuration Saved', `MongoDB Atlas Sync Endpoint set to: ${apiUrl.trim()}`);
  };

  const handleTestConnection = async () => {
    setConnectionStatus('checking');
    try {
      const cleanUrl = apiUrl.trim().replace(/\/+$/, '');
      const res = await fetch(`${cleanUrl}/api/v1/health`, { method: 'GET' });
      if (res.ok) {
        setConnectionStatus('connected');
        Alert.alert('MongoDB Atlas Connected', 'Successfully reached backend server and verified online database status!');
      } else {
        setConnectionStatus('error');
        Alert.alert('Connection Response', `Server returned HTTP status ${res.status}`);
      }
    } catch (err: any) {
      setConnectionStatus('error');
      Alert.alert('Connection Error', `Could not reach ${apiUrl}. Please verify the host IP or URL.`);
    }
  };

  const handleManualSync = async () => {
    await CloudSyncService.syncNow();
    await loadStats();
  };

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]} contentContainerStyle={styles.content}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerTitleRow}>
          <Ionicons name="leaf" size={26} color="#10B981" style={{ marginRight: 8 }} />
          <Text style={[styles.title, { color: colors.primaryText }]}>MongoDB Atlas Cloud</Text>
        </View>
        <Text style={[styles.subtitle, { color: colors.secondaryText }]}>
          Real-time encrypted synchronization to online MongoDB Atlas database
        </Text>
      </View>

      {/* Sync Status Banner */}
      <Card variant="outlined" style={[styles.statusCard, { borderColor: '#10B98140' }]}>
        <View style={styles.statusHeader}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Ionicons name="cloud-done" size={20} color="#10B981" />
            <Text style={[styles.statusTitle, { color: colors.primaryText }]}>Cloud Database Status</Text>
          </View>
          <Badge label="AES-256 ENCRYPTED" variant="success" size="sm" />
        </View>

        <View style={styles.syncStatsRow}>
          <View style={styles.syncStatCol}>
            <Text style={[styles.syncStatValue, { color: colors.primaryText }]}>
              {stats.syncedMessages}
            </Text>
            <Text style={[styles.syncStatLabel, { color: colors.secondaryText }]}>Synced in Atlas</Text>
          </View>
          <View style={styles.syncStatCol}>
            <Text style={[styles.syncStatValue, { color: colors.primaryText }]}>
              {stats.syncedMedia}
            </Text>
            <Text style={[styles.syncStatLabel, { color: colors.secondaryText }]}>Cloud Media</Text>
          </View>
          <View style={styles.syncStatCol}>
            <Text style={[styles.syncStatValue, { color: stats.pendingJobs > 0 ? colors.warning : colors.primaryText }]}>
              {stats.pendingJobs}
            </Text>
            <Text style={[styles.syncStatLabel, { color: colors.secondaryText }]}>Pending Queue</Text>
          </View>
        </View>

        <View style={styles.syncMetaRow}>
          <Ionicons name="time-outline" size={14} color={colors.secondaryText} style={{ marginRight: 6 }} />
          <Text style={[styles.lastSyncText, { color: colors.secondaryText }]}>
            Last Atlas Backup: {lastSyncText}
          </Text>
        </View>

        <Button
          title={syncing ? 'Synchronizing to MongoDB Atlas...' : 'Sync Now to MongoDB Atlas'}
          onPress={handleManualSync}
          loading={syncing}
          variant="primary"
          style={{ marginTop: 14 }}
        />
      </Card>

      {/* MongoDB Atlas Endpoint Configuration */}
      <Text style={[styles.sectionHeading, { color: colors.primaryText }]}>Online Database Connection</Text>

      <Card variant="default" style={styles.configCard}>
        <Text style={[styles.configLabel, { color: colors.secondaryText }]}>BACKEND API / ATLAS SYNC ENDPOINT</Text>
        <View style={[styles.inputContainer, { backgroundColor: colors.surface, borderColor: colors.cardBorder }]}>
          <Ionicons name="globe-outline" size={18} color={colors.secondaryText} style={{ marginRight: 8 }} />
          <TextInput
            style={[styles.input, { color: colors.primaryText }]}
            value={apiUrl}
            onChangeText={setApiUrl}
            placeholder="http://192.168.1.X:5000 or https://your-server.com"
            placeholderTextColor={colors.secondaryText}
            autoCapitalize="none"
            autoCorrect={false}
          />
        </View>

        <View style={styles.configBtnRow}>
          <TouchableOpacity
            style={[styles.actionBtn, { backgroundColor: colors.surface, borderColor: colors.cardBorder }]}
            onPress={handleTestConnection}
            activeOpacity={0.8}
          >
            <Ionicons
              name={connectionStatus === 'connected' ? 'checkmark-circle' : 'pulse-outline'}
              size={16}
              color={connectionStatus === 'connected' ? colors.success : colors.primaryAccent}
              style={{ marginRight: 6 }}
            />
            <Text style={[styles.actionBtnText, { color: colors.primaryText }]}>Test Ping</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionBtn, { backgroundColor: colors.primaryAccent, borderColor: colors.primaryAccent }]}
            onPress={handleSaveApiUrl}
            activeOpacity={0.8}
          >
            <Ionicons name="save-outline" size={16} color="#FFFFFF" style={{ marginRight: 6 }} />
            <Text style={[styles.actionBtnText, { color: '#FFFFFF' }]}>Save Endpoint</Text>
          </TouchableOpacity>
        </View>
      </Card>

      {/* Sync Preferences */}
      <Text style={[styles.sectionHeading, { color: colors.primaryText }]}>Synchronization Settings</Text>

      <Card variant="default" style={styles.prefCard}>
        <View style={styles.prefRow}>
          <View style={styles.prefTextCol}>
            <Text style={[styles.prefTitle, { color: colors.primaryText }]}>Real-Time Atlas Sync</Text>
            <Text style={[styles.prefSub, { color: colors.secondaryText }]}>
              Instantly push captured notifications to MongoDB Atlas as soon as they arrive
            </Text>
          </View>
          <Switch
            value={autoSync}
            onValueChange={setAutoSync}
            thumbColor={autoSync ? '#10B981' : '#CCCCCC'}
            trackColor={{ true: '#10B98160', false: colors.divider }}
          />
        </View>
      </Card>

      <Card variant="default" style={styles.prefCard}>
        <View style={styles.prefRow}>
          <View style={styles.prefTextCol}>
            <Text style={[styles.prefTitle, { color: colors.primaryText }]}>Wi-Fi Only Sync</Text>
            <Text style={[styles.prefSub, { color: colors.secondaryText }]}>
              Preserve mobile cellular data by uploading large attachments only on Wi-Fi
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

      {/* MongoDB Atlas Info Guide */}
      <Card variant="outlined" style={[styles.infoCard, { borderColor: colors.cardBorder }]}>
        <View style={styles.infoRow}>
          <Ionicons name="information-circle-outline" size={24} color={colors.primaryAccent} style={{ marginRight: 10 }} />
          <View style={{ flex: 1 }}>
            <Text style={[styles.infoTitle, { color: colors.primaryText }]}>How MongoDB Atlas Works Here</Text>
            <Text style={[styles.infoText, { color: colors.secondaryText }]}>
              1. Your phone captures notifications locally with AES-256-GCM encryption.{'\n'}
              2. When online, messages are synchronized to your backend connected to MongoDB Atlas ({'cluster.mongodb.net'}).{'\n'}
              3. You can access or query all recovered chats directly from MongoDB Compass or Atlas Web Dashboard!
            </Text>
          </View>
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
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
  },
  subtitle: {
    fontSize: 13,
    lineHeight: 18,
  },
  statusCard: {
    padding: 18,
    marginBottom: 24,
    borderRadius: 14,
  },
  statusHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  statusTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  syncStatsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF04',
    borderRadius: 12,
  },
  syncStatCol: {
    alignItems: 'center',
  },
  syncStatValue: {
    fontSize: 22,
    fontWeight: '800',
    marginBottom: 4,
  },
  syncStatLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
  syncMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  lastSyncText: {
    fontSize: 12,
  },
  sectionHeading: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 12,
  },
  configCard: {
    padding: 16,
    marginBottom: 20,
    borderRadius: 14,
  },
  configLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 12,
  },
  input: {
    flex: 1,
    fontSize: 13,
  },
  configBtnRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 8,
    borderWidth: 1,
  },
  actionBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  prefCard: {
    padding: 16,
    marginBottom: 12,
    borderRadius: 14,
  },
  prefRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  prefTextCol: {
    flex: 1,
    marginRight: 16,
  },
  prefTitle: {
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 4,
  },
  prefSub: {
    fontSize: 12,
    lineHeight: 16,
  },
  infoCard: {
    padding: 16,
    borderRadius: 14,
    marginTop: 8,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  infoTitle: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 4,
  },
  infoText: {
    fontSize: 12,
    lineHeight: 18,
  },
});
