import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Alert } from 'react-native';
import { useTheme } from '../../src/theme/ThemeContext';
import { Card } from '../../src/components/Card';
import { Badge } from '../../src/components/Badge';
import { EmptyState } from '../../src/components/EmptyState';
import { MediaRepository, LocalMediaRecord } from '../../src/repositories/MediaRepository';
import { MediaDiscoveryService } from '../../src/services/MediaDiscoveryService';

export default function DocumentsArchiveScreen() {
  const { colors } = useTheme();
  const [docs, setDocs] = useState<LocalMediaRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const loadDocs = useCallback(async () => {
    try {
      const data = await MediaRepository.getByCategory('document');
      setDocs(data);
    } catch (e) {
      // safe fallback
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDocs();
  }, [loadDocs]);

  const handleDelete = (item: LocalMediaRecord) => {
    Alert.alert(
      'Delete Document Archive',
      `Are you sure you want to delete "${item.originalName}" from your local archive?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            await MediaRepository.delete(item.id);
            await loadDocs();
          },
        },
      ]
    );
  };

  const getExtension = (name: string) => {
    return name.split('.').pop()?.toUpperCase() || 'DOC';
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <FlatList
        data={docs}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        refreshing={loading}
        onRefresh={loadDocs}
        ListEmptyComponent={
          !loading ? (
            <EmptyState
              title="No Documents Archived"
              subtitle="Accessible PDF, DOC, XLS, and text files preserved from notifications will be listed here."
              iconText="📄"
            />
          ) : null
        }
        renderItem={({ item }) => (
          <Card
            variant="outlined"
            style={styles.card}
            onPress={() => {
              Alert.alert(
                item.originalName,
                `Sender: ${item.senderName || 'Unknown'}\nApp: ${item.sourceAppName}\nSaved Path: ${item.filePath}\nStatus: Preserved securely`
              );
            }}
          >
            <View style={[styles.docIconBox, { backgroundColor: colors.elevatedSurface }]}>
              <Text style={{ fontSize: 24 }}>📄</Text>
              <Text style={[styles.extText, { color: colors.primaryAccent }]}>
                {getExtension(item.originalName)}
              </Text>
            </View>
            <View style={styles.infoCol}>
              <Text style={[styles.name, { color: colors.primaryText }]} numberOfLines={1}>
                {item.originalName}
              </Text>
              <Text style={[styles.senderText, { color: colors.secondaryText }]}>
                {item.senderName || 'Unknown'} • {item.sourceAppName || 'Notification'}
              </Text>
              <View style={styles.metaRow}>
                <Text style={[styles.metaText, { color: colors.secondaryText }]}>
                  {MediaDiscoveryService.formatFileSize(item.fileSize)} • {MediaDiscoveryService.formatTimestamp(item.createdAt)}
                </Text>
                <Badge
                  label={item.backupStatus === 'synced' ? 'CLOUD BACKED' : 'OFFLINE ARCHIVE'}
                  variant={item.backupStatus === 'synced' ? 'success' : 'neutral'}
                  size="sm"
                />
              </View>
            </View>
            <TouchableOpacity onPress={() => handleDelete(item)} style={styles.deleteButton}>
              <Text style={styles.deleteText}>✕</Text>
            </TouchableOpacity>
          </Card>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  listContent: {
    padding: 16,
    paddingBottom: 32,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    marginBottom: 10,
  },
  docIconBox: {
    width: 52,
    height: 52,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  extText: {
    fontSize: 9,
    fontWeight: '800',
    marginTop: 2,
  },
  infoCol: {
    flex: 1,
  },
  name: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 3,
  },
  senderText: {
    fontSize: 12,
    marginBottom: 6,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingRight: 8,
  },
  metaText: {
    fontSize: 11,
  },
  deleteButton: {
    padding: 8,
  },
  deleteText: {
    color: '#888888',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
