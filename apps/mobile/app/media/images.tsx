import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Alert, Image } from 'react-native';
import { useTheme } from '../../src/theme/ThemeContext';
import { Card } from '../../src/components/Card';
import { Badge } from '../../src/components/Badge';
import { EmptyState } from '../../src/components/EmptyState';
import { MediaRepository, LocalMediaRecord } from '../../src/repositories/MediaRepository';
import { MediaDiscoveryService } from '../../src/services/MediaDiscoveryService';

export default function ImagesArchiveScreen() {
  const { colors } = useTheme();
  const [images, setImages] = useState<LocalMediaRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const loadImages = useCallback(async () => {
    try {
      const data = await MediaRepository.getByCategory('image');
      setImages(data);
    } catch (e) {
      // safe fallback
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadImages();
  }, [loadImages]);

  const handleDelete = (item: LocalMediaRecord) => {
    Alert.alert(
      'Delete Image Archive',
      `Are you sure you want to delete "${item.originalName}" from your local archive?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            await MediaRepository.delete(item.id);
            await loadImages();
          },
        },
      ]
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <FlatList
        data={images}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        refreshing={loading}
        onRefresh={loadImages}
        ListEmptyComponent={
          !loading ? (
            <EmptyState
              title="No Images Archived"
              subtitle="Accessible images from received notifications and authorized directories will be cataloged here."
              iconText="🖼️"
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
                `Sender: ${item.senderName || 'Unknown'}\nApp: ${item.sourceAppName}\nPreserved file: ${item.filePath}`
              );
            }}
          >
            <View style={[styles.thumbnail, { backgroundColor: colors.elevatedSurface }]}>
              {item.filePath ? (
                <Image
                  source={{ uri: item.filePath }}
                  style={styles.thumbImage}
                  resizeMode="cover"
                />
              ) : (
                <Text style={{ fontSize: 32 }}>🖼️</Text>
              )}
            </View>
            <View style={styles.infoCol}>
              <Text style={[styles.filename, { color: colors.primaryText }]} numberOfLines={1}>
                {item.originalName}
              </Text>
              <Text style={[styles.senderText, { color: colors.secondaryText }]}>
                From: {item.senderName || 'Unknown'} ({item.sourceAppName || 'Notification'})
              </Text>
              <View style={styles.metaRow}>
                <Text style={[styles.metaText, { color: colors.secondaryText }]}>
                  {MediaDiscoveryService.formatFileSize(item.fileSize)} • {MediaDiscoveryService.formatTimestamp(item.createdAt)}
                </Text>
                <Badge
                  label={item.backupStatus === 'synced' ? 'CLOUD BACKED' : 'LOCAL ONLY'}
                  variant={item.backupStatus === 'synced' ? 'success' : 'warning'}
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
    padding: 12,
    marginBottom: 10,
  },
  thumbnail: {
    width: 56,
    height: 56,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
    overflow: 'hidden',
  },
  thumbImage: {
    width: '100%',
    height: '100%',
  },
  infoCol: {
    flex: 1,
  },
  filename: {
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
