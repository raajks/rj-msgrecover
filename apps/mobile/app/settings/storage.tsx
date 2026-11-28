import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { useTheme } from '../../src/theme/ThemeContext';
import { Card } from '../../src/components/Card';
import { Button } from '../../src/components/Button';
import { Badge } from '../../src/components/Badge';

const RETENTION_OPTIONS = ['30 Days', '60 Days', '90 Days', '180 Days', 'Indefinite'];

export default function StorageManagerScreen() {
  const { colors } = useTheme();

  const [retention, setRetention] = useState('90 Days');
  const [clearing, setClearing] = useState(false);
  const [cacheCleared, setCacheCleared] = useState(false);

  const handleClearCache = () => {
    setClearing(true);
    setTimeout(() => {
      setClearing(false);
      setCacheCleared(true);
    }, 1000);
  };

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.primaryText }]}>Storage Management</Text>
        <Text style={[styles.subtitle, { color: colors.secondaryText }]}>
          Manage local encrypted storage and retention policies
        </Text>
      </View>

      {/* Storage Breakdown */}
      <Card variant="outlined" style={styles.card}>
        <Text style={[styles.cardTitle, { color: colors.primaryText }]}>Local Storage Breakdown</Text>

        <View style={styles.storageRow}>
          <Text style={[styles.storageLabel, { color: colors.secondaryText }]}>Encrypted SQLite Database:</Text>
          <Text style={[styles.storageValue, { color: colors.primaryText }]}>14.2 MB</Text>
        </View>

        <View style={styles.storageRow}>
          <Text style={[styles.storageLabel, { color: colors.secondaryText }]}>Archived Media Attachments:</Text>
          <Text style={[styles.storageValue, { color: colors.primaryText }]}>24.2 MB</Text>
        </View>

        <View style={styles.storageRow}>
          <Text style={[styles.storageLabel, { color: colors.secondaryText }]}>Temporary Thumbnails Cache:</Text>
          <Text style={[styles.storageValue, { color: colors.primaryText }]}>{cacheCleared ? '0.0 MB' : '8.6 MB'}</Text>
        </View>

        <View style={[styles.storageRow, { borderBottomWidth: 0 }]}>
          <Text style={[styles.storageTotalLabel, { color: colors.primaryText }]}>Total Used Space:</Text>
          <Text style={[styles.storageTotalValue, { color: colors.primaryAccent }]}>{cacheCleared ? '38.4 MB' : '47.0 MB'}</Text>
        </View>
      </Card>

      {/* Retention Policy Selector */}
      <Text style={[styles.sectionHeading, { color: colors.primaryText }]}>Local Data Retention Policy</Text>
      <Text style={[styles.sectionSub, { color: colors.secondaryText }]}>
        Automatically prune local records older than this period (cloud backups remain preserved)
      </Text>

      <View style={styles.pillsRow}>
        {RETENTION_OPTIONS.map((opt) => {
          const isSelected = opt === retention;
          return (
            <TouchableOpacity
              key={opt}
              onPress={() => setRetention(opt)}
              style={[
                styles.retentionPill,
                {
                  backgroundColor: isSelected ? colors.primaryAccent : colors.surface,
                  borderColor: isSelected ? colors.primaryAccent : colors.cardBorder,
                },
              ]}
            >
              <Text style={[styles.pillText, { color: isSelected ? '#FFFFFF' : colors.primaryText }]}>
                {opt}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Cache Clearance */}
      <Card variant="outlined" style={styles.actionCard}>
        <View style={styles.actionRow}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.actionTitle, { color: colors.primaryText }]}>Clear Temporary Cache</Text>
            <Text style={[styles.actionSub, { color: colors.secondaryText }]}>
              Removes decrypted preview thumbnails without deleting archived message records
            </Text>
          </View>
          <Badge label={cacheCleared ? 'CLEARED' : '8.6 MB'} variant={cacheCleared ? 'success' : 'neutral'} size="sm" />
        </View>

        <Button
          title={cacheCleared ? 'Cache Cleared ✓' : 'Clear Cache Now'}
          onPress={handleClearCache}
          loading={clearing}
          variant="outline"
          disabled={cacheCleared}
          style={{ marginTop: 14 }}
        />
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
  card: {
    padding: 16,
    marginBottom: 24,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 12,
  },
  storageRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderColor: '#3333',
  },
  storageLabel: {
    fontSize: 13,
  },
  storageValue: {
    fontSize: 13,
    fontWeight: '600',
  },
  storageTotalLabel: {
    fontSize: 14,
    fontWeight: '700',
  },
  storageTotalValue: {
    fontSize: 16,
    fontWeight: '800',
  },
  sectionHeading: {
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 4,
  },
  sectionSub: {
    fontSize: 12,
    lineHeight: 18,
    marginBottom: 12,
  },
  pillsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 24,
  },
  retentionPill: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    borderWidth: 1,
  },
  pillText: {
    fontSize: 12,
    fontWeight: '700',
  },
  actionCard: {
    padding: 16,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  actionTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  actionSub: {
    fontSize: 12,
    marginTop: 2,
    lineHeight: 17,
  },
});
