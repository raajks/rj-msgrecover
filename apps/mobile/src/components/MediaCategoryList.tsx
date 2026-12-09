import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Alert, Image, Dimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { EmptyState } from './EmptyState';
import { MediaRepository, LocalMediaRecord } from '../repositories/MediaRepository';
import { NotificationService } from '../services/NotificationService';
import { FileActions, formatBytes } from '../services/FileActions';
import { MediaDiscoveryService } from '../services/MediaDiscoveryService';
import { MediaViewer, ViewerItem } from './MediaViewer';

const { width } = Dimensions.get('window');

interface Props {
  categories: string[];
  layout: 'grid' | 'list';
  emptyTitle: string;
  emptySubtitle: string;
  emptyIcon: string;
}

/** Archive screen for one kind of preserved file (photos, videos, documents, audio). */
export function MediaCategoryList({ categories, layout, emptyTitle, emptySubtitle, emptyIcon }: Props) {
  const { colors } = useTheme();
  const [items, setItems] = useState<LocalMediaRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewer, setViewer] = useState<ViewerItem | null>(null);
  const [failedThumbs, setFailedThumbs] = useState<Record<string, boolean>>({});
  const key = categories.join(',');

  const load = useCallback(async () => {
    try {
      setItems(await MediaRepository.getByCategories(key.split(',')));
    } catch {
      // keep current list
    } finally {
      setLoading(false);
    }
  }, [key]);

  useEffect(() => {
    NotificationService.importPending().finally(load);
    return NotificationService.subscribe(load);
  }, [load]);

  const handleDelete = (item: LocalMediaRecord) => {
    Alert.alert('Remove from archive?', `"${item.originalName}" will be removed from this app's list.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          await MediaRepository.delete(item.id);
          load();
        },
      },
    ]);
  };

  const subtitleFor = (item: LocalMediaRecord) =>
    [item.senderName || item.conversationTitle || 'Unknown sender', item.sourceAppName].filter(Boolean).join(' • ');

  const onOpen = (item: LocalMediaRecord) => {
    if (item.mediaCategory === 'image' || item.mediaCategory === 'video') {
      setViewer({
        uri: item.filePath,
        thumbnailUri: item.thumbnailPath,
        mimeType: item.mimeType,
        name: item.originalName,
        subtitle: subtitleFor(item),
      });
    } else {
      FileActions.showMenu(item.filePath, item.originalName, item.mimeType, `${subtitleFor(item)}\n${formatBytes(item.fileSize)}`);
    }
  };

  const empty = !loading ? <EmptyState title={emptyTitle} subtitle={emptySubtitle} iconText={emptyIcon} /> : null;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {layout === 'grid' ? (
        <FlatList
          key="grid"
          data={items}
          keyExtractor={(item) => item.id}
          numColumns={3}
          contentContainerStyle={styles.gridContent}
          refreshing={loading}
          onRefresh={load}
          ListEmptyComponent={empty}
          renderItem={({ item }) => {
            const isVideo = item.mediaCategory === 'video';
            const thumb = isVideo ? item.thumbnailPath : item.filePath;
            const broken = !!failedThumbs[item.id];
            return (
              <TouchableOpacity style={styles.gridItem} onPress={() => onOpen(item)} onLongPress={() => handleDelete(item)}>
                {thumb && !broken ? (
                  <Image
                    source={{ uri: thumb }}
                    style={styles.gridThumb}
                    resizeMode="cover"
                    onError={() => setFailedThumbs((prev) => ({ ...prev, [item.id]: true }))}
                  />
                ) : (
                  <View style={[styles.gridThumb, { backgroundColor: colors.elevatedSurface, alignItems: 'center', justifyContent: 'center' }]}>
                    <Ionicons name={isVideo ? 'videocam' : 'image'} size={28} color={colors.secondaryText} />
                  </View>
                )}
                {isVideo && (
                  <View style={styles.playBadge}>
                    <Ionicons name="play" size={12} color="#FFFFFF" />
                  </View>
                )}
              </TouchableOpacity>
            );
          }}
        />
      ) : (
        <FlatList
          key="list"
          data={items}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          refreshing={loading}
          onRefresh={load}
          ListEmptyComponent={empty}
          renderItem={({ item }) => {
            const isAudio = item.mediaCategory === 'audio' || item.mediaCategory === 'voice_note';
            const ext = item.originalName.split('.').pop()?.toUpperCase().slice(0, 4) || 'FILE';
            return (
              <TouchableOpacity
                style={[styles.row, { backgroundColor: colors.surface, borderColor: colors.cardBorder }]}
                onPress={() => onOpen(item)}
                onLongPress={() => handleDelete(item)}
              >
                <View style={[styles.iconBox, { backgroundColor: isAudio ? '#00A88425' : '#FF990020' }]}>
                  {isAudio ? (
                    <Ionicons name={item.mediaCategory === 'voice_note' ? 'mic' : 'musical-notes'} size={20} color="#00A884" />
                  ) : (
                    <Text style={styles.extText}>{ext}</Text>
                  )}
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.name, { color: colors.primaryText }]} numberOfLines={1}>
                    {item.originalName}
                  </Text>
                  <Text style={[styles.meta, { color: colors.secondaryText }]} numberOfLines={1}>
                    {subtitleFor(item)}
                  </Text>
                  <Text style={[styles.meta, { color: colors.secondaryText }]}>
                    {[formatBytes(item.fileSize), MediaDiscoveryService.formatTimestamp(item.createdAt)].filter(Boolean).join(' • ')}
                  </Text>
                </View>
                <TouchableOpacity
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  onPress={() => FileActions.saveToPhone(item.filePath, item.originalName, item.mimeType)}
                >
                  <Ionicons name="download-outline" size={22} color={colors.primaryAccent} />
                </TouchableOpacity>
              </TouchableOpacity>
            );
          }}
        />
      )}
      <MediaViewer item={viewer} onClose={() => setViewer(null)} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  gridContent: { padding: 8, paddingBottom: 32 },
  gridItem: { width: (width - 16) / 3, height: (width - 16) / 3, padding: 2 },
  gridThumb: { width: '100%', height: '100%', borderRadius: 6 },
  playBadge: {
    position: 'absolute',
    bottom: 8,
    left: 8,
    backgroundColor: 'rgba(0,0,0,0.6)',
    borderRadius: 10,
    padding: 4,
  },
  listContent: { padding: 16, paddingBottom: 32 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 10,
  },
  iconBox: { width: 46, height: 46, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  extText: { color: '#FF9900', fontSize: 11, fontWeight: '800' },
  name: { fontSize: 14, fontWeight: '700', marginBottom: 2 },
  meta: { fontSize: 12 },
});
