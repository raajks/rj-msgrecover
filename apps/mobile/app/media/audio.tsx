import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Alert } from 'react-native';
import { useTheme } from '../../src/theme/ThemeContext';
import { Card } from '../../src/components/Card';
import { Badge } from '../../src/components/Badge';
import { EmptyState } from '../../src/components/EmptyState';
import { MediaRepository, LocalMediaRecord } from '../../src/repositories/MediaRepository';
import { MediaDiscoveryService } from '../../src/services/MediaDiscoveryService';

export default function AudioArchiveScreen() {
  const { colors } = useTheme();
  const [audioItems, setAudioItems] = useState<LocalMediaRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const loadAudio = useCallback(async () => {
    try {
      const allMedia = await MediaRepository.getAll();
      const filtered = allMedia.filter(
        (m) => m.mediaCategory === 'audio' || m.mediaCategory === 'voice_note'
      );
      setAudioItems(filtered);
    } catch (e) {
      // safe fallback
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAudio();
  }, [loadAudio]);

  const handleDelete = (item: LocalMediaRecord) => {
    Alert.alert(
      'Delete Audio Archive',
      `Are you sure you want to delete "${item.originalName}" from your local archive?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            await MediaRepository.delete(item.id);
            await loadAudio();
          },
        },
      ]
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <FlatList
        data={audioItems}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        refreshing={loading}
        onRefresh={loadAudio}
        ListEmptyComponent={
          !loading ? (
            <EmptyState
              title="No Audio Preserved"
              subtitle="Legitimately exposed voice notes and audio clips from notifications will be preserved here."
              iconText="🎵"
            />
          ) : null
        }
        renderItem={({ item }) => (
          <Card variant="outlined" style={styles.card}>
            <TouchableOpacity style={[styles.playButton, { backgroundColor: colors.primaryAccent }]}>
              <Text style={styles.playIcon}>▶</Text>
            </TouchableOpacity>

            <View style={styles.infoCol}>
              <Text style={[styles.title, { color: colors.primaryText }]} numberOfLines={1}>
                {item.originalName}
              </Text>
              <Text style={[styles.senderText, { color: colors.secondaryText }]}>
                {item.senderName || 'Unknown'} ({item.sourceAppName || 'Notification'})
              </Text>
              <View style={styles.metaRow}>
                <Text style={[styles.metaText, { color: colors.secondaryText }]}>
                  {MediaDiscoveryService.formatFileSize(item.fileSize)} • {MediaDiscoveryService.formatTimestamp(item.createdAt)}
                </Text>
                <Badge
                  label={item.mediaCategory === 'voice_note' ? 'VOICE NOTE' : 'AUDIO FILE'}
                  variant="info"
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
  playButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  playIcon: {
    color: '#FFFFFF',
    fontSize: 16,
    marginLeft: 2,
  },
  infoCol: {
    flex: 1,
  },
  title: {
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
