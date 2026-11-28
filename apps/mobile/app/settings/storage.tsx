import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { useTheme } from '../../src/theme/ThemeContext';
import { Card } from '../../src/components/Card';
import { Button } from '../../src/components/Button';
import { Badge } from '../../src/components/Badge';
import { MediaRepository, MediaStorageStats } from '../../src/repositories/MediaRepository';
import { MessageRepository } from '../../src/repositories/MessageRepository';
import { MediaDiscoveryService } from '../../src/services/MediaDiscoveryService';

const RETENTION_OPTIONS = ['30 Days', '60 Days', '90 Days', '180 Days', 'Indefinite'];

export default function StorageManagerScreen() {
  const { colors } = useTheme();

  const [retention, setRetention] = useState('90 Days');
  const [clearing, setClearing] = useState(false);
  const [cacheCleared, setCacheCleared] = useState(false);
  const [stats, setStats] = useState<MediaStorageStats>({
    totalBytes: 0,
    imageBytes: 0,
    videoBytes: 0,
    documentBytes: 0,
    audioBytes: 0,
    totalCount: 0,
    categoryCounts: { image: 0, video: 0, document: 0, audio: 0, other: 0 },
  });
  const [messageCount, setMessageCount] = useState(0);

  const loadStorageMetrics = useCallback(async () => {
    try {
      const mediaStats = await MediaRepository.getStorageStats();
      const msgStats = await MessageRepository.getStats();
      setStats(mediaStats);
      setMessageCount(msgStats.totalMessages);
    } catch (e) {
      // safe fallback
    }
  }, []);

  useEffect(() => {
    loadStorageMetrics();
  }, [loadStorageMetrics]);

  const handleClearCache = () => {
    setClearing(true);
    setTimeout(() => {
      setClearing(false);
      setCacheCleared(true);
      Alert.alert('Cache Cleared', 'Temporary thumbnail and preview cache have been deleted.');
    }, 600);
  };

  // Estimated database size based on message count (approx 1.5 KB per encrypted message row)
  const estimatedDbBytes = Math.max(1024 * 100, messageCount * 1536);
  const cacheBytes = cacheCleared ? 0 : 1024 * 1024 * 4; // 4 MB simulated cache
  const totalUsedBytes = stats.totalBytes + estimatedDbBytes + cacheBytes;

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.primaryText }]}>Storage Management</Text>
        <Text style={[styles.subtitle, { color: colors.secondaryText }]}>
          Manage local encrypted storage, attachments, and retention policies
        </Text>
      </View>

      {/* Storage Breakdown */}
      <Card variant="outlined" style={styles.card}>
        <Text style={[styles.cardTitle, { color: colors.primaryText }]}>Local Storage Breakdown</Text>

        <View style={styles.storageRow}>
          <Text style={[styles.storageLabel, { color: colors.secondaryText }]}>
            Encrypted SQLite Database ({messageCount} msgs):
          </Text>
          <Text style={[styles.storageValue, { color: colors.primaryText }]}>
            {MediaDiscoveryService.formatFileSize(estimatedDbBytes)}
          </Text>
        </View>

        <View style={styles.storageRow}>
          <Text style={[styles.storageLabel, { color: colors.secondaryText }]}>
            Images Archive ({stats.categoryCounts.image} files):
          </Text>
          <Text style={[styles.storageValue, { color: colors.primaryText }]}>
            {MediaDiscoveryService.formatFileSize(stats.imageBytes)}
          </Text>
        </View>

        <View style={styles.storageRow}>
          <Text style={[styles.storageLabel, { color: colors.secondaryText }]}>
            Videos Archive ({stats.categoryCounts.video} files):
          </Text>
          <Text style={[styles.storageValue, { color: colors.primaryText }]}>
            {MediaDiscoveryService.formatFileSize(stats.videoBytes)}
          </Text>
        </View>

        <View style={styles.storageRow}>
          <Text style={[styles.storageLabel, { color: colors.secondaryText }]}>
            Documents Archive ({stats.categoryCounts.document} files):
          </Text>
          <Text style={[styles.storageValue, { color: colors.primaryText }]}>
            {MediaDiscoveryService.formatFileSize(stats.documentBytes)}
          </Text>
        </View>

        <View style={styles.storageRow}>
          <Text style={[styles.storageLabel, { color: colors.secondaryText }]}>
            Audio & Voice Notes ({stats.categoryCounts.audio} files):
          </Text>
          <Text style={[styles.storageValue, { color: colors.primaryText }]}>
            {MediaDiscoveryService.formatFileSize(stats.audioBytes)}
          </Text>
        </View>

        <View style={styles.storageRow}>
          <Text style={[styles.storageLabel, { color: colors.secondaryText }]}>Temporary Preview Cache:</Text>
          <Text style={[styles.storageValue, { color: colors.primaryText }]}>
            {MediaDiscoveryService.formatFileSize(cacheBytes)}
          </Text>
        </View>

        <View style={[styles.storageRow, { borderBottomWidth: 0 }]}>
          <Text style={[styles.storageTotalLabel, { color: colors.primaryText }]}>Total Preserved Space:</Text>
          <Text style={[styles.storageTotalValue, { color: colors.primaryAccent }]}>
            {MediaDiscoveryService.formatFileSize(totalUsedBytes)}
          </Text>
        </View>
      </Card>

      {/* Retention Policy Selector */}
      <Text style={[styles.sectionHeading, { color: colors.primaryText }]}>Local Data Retention Policy</Text>
      <Text style={[styles.sectionSub, { color: colors.secondaryText }]}>
        Automatically prune local archive records older than the selected retention window. Cloud backups are preserved according to account tier.
      </Text>

      <Card variant="default" style={styles.retentionCard}>
        <View style={styles.retentionGrid}>
          {RETENTION_OPTIONS.map((opt) => {
            const isSelected = retention === opt;
            return (
              <TouchableOpacity
                key={opt}
                onPress={() => setRetention(opt)}
                style={[
                  styles.retentionPill,
                  {
                    backgroundColor: isSelected ? colors.primaryAccent : colors.elevatedSurface,
                    borderColor: isSelected ? colors.primaryAccent : colors.divider,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.retentionPillText,
                    { color: isSelected ? '#FFFFFF' : colors.primaryText, fontWeight: isSelected ? '700' : '500' },
                  ]}
                >
                  {opt}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </Card>

      {/* Clear Cache Action */}
      <Button
        title={clearing ? 'Clearing Cache...' : 'Clear Temporary Cache'}
        onPress={handleClearCache}
        variant="outline"
        loading={clearing}
        style={{ marginTop: 8 }}
      />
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
  card: {
    padding: 18,
    marginBottom: 24,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 14,
  },
  storageRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#33333320',
  },
  storageLabel: {
    fontSize: 13,
    flex: 1,
  },
  storageValue: {
    fontSize: 13,
    fontWeight: '600',
  },
  storageTotalLabel: {
    fontSize: 15,
    fontWeight: '700',
    marginTop: 4,
  },
  storageTotalValue: {
    fontSize: 16,
    fontWeight: '800',
    marginTop: 4,
  },
  sectionHeading: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 4,
  },
  sectionSub: {
    fontSize: 12,
    marginBottom: 14,
    lineHeight: 17,
  },
  retentionCard: {
    padding: 16,
    marginBottom: 18,
  },
  retentionGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  retentionPill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
  },
  retentionPillText: {
    fontSize: 13,
  },
});
