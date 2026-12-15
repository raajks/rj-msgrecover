import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  Image,
  Dimensions,
  Alert,
} from 'react-native';
import { useRouter, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { MessageRepository, ConversationThread } from '../../src/repositories/MessageRepository';
import { MediaRepository, LocalMediaRecord } from '../../src/repositories/MediaRepository';
import { NotificationService } from '../../src/services/NotificationService';
import { WhatsAppStatusItem, RJNotificationListener } from '../../modules/rj-notification-listener';
import { FileActions, formatBytes } from '../../src/services/FileActions';
import { MediaViewer, ViewerItem } from '../../src/components/MediaViewer';
import { appMetaFor } from '../../src/theme/appMeta';

const { width } = Dimensions.get('window');

const MAIN_TABS = ['Chats', 'Media', 'Files', 'Status'] as const;
type MainTab = (typeof MAIN_TABS)[number];

const FILTER_APPS = [
  { label: 'All', key: 'all' },
  { label: 'Deleted', key: 'deleted' },
  { label: 'WhatsApp', key: 'whatsapp' },
  { label: 'Instagram', key: 'instagram' },
  { label: 'Snapchat', key: 'snapchat' },
  { label: 'Telegram', key: 'telegram' },
  { label: 'Messenger', key: 'facebook' },
  { label: 'SMS', key: 'messaging' },
];

function shortTime(ts: number): string {
  const d = new Date(ts);
  const now = new Date();
  if (d.toDateString() === now.toDateString()) {
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
  const y = new Date(now);
  y.setDate(now.getDate() - 1);
  if (d.toDateString() === y.toDateString()) return 'Yesterday';
  return d.toLocaleDateString([], { day: 'numeric', month: 'short' });
}

export default function MessagesListScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ filter?: string }>();
  const [activeTab, setActiveTab] = useState<MainTab>('Chats');

  const [selectedApp, setSelectedApp] = useState(params.filter === 'deleted' ? 'deleted' : 'all');
  const [searchQuery, setSearchQuery] = useState('');
  const [conversations, setConversations] = useState<ConversationThread[]>([]);
  const [loading, setLoading] = useState(true);

  const [mediaList, setMediaList] = useState<LocalMediaRecord[]>([]);
  const [mediaFilter, setMediaFilter] = useState<'all' | 'image' | 'video'>('all');
  const [fileList, setFileList] = useState<LocalMediaRecord[]>([]);
  const [fileFilter, setFileFilter] = useState<'all' | 'document' | 'audio'>('all');
  const [statuses, setStatuses] = useState<WhatsAppStatusItem[]>([]);
  const [tabLoading, setTabLoading] = useState(false);
  const [storageAccess, setStorageAccess] = useState(true);
  const [failedThumbs, setFailedThumbs] = useState<Record<string, boolean>>({});

  const [viewer, setViewer] = useState<ViewerItem | null>(null);

  useEffect(() => {
    if (params.filter === 'deleted') {
      setActiveTab('Chats');
      setSelectedApp('deleted');
    }
  }, [params.filter]);

  const loadConversations = useCallback(async () => {
    try {
      const data = await MessageRepository.getConversations({
        sourcePackage: selectedApp === 'all' || selectedApp === 'deleted' ? undefined : selectedApp,
        deletedOnly: selectedApp === 'deleted',
        searchQuery: searchQuery.trim() || undefined,
      });
      setConversations(data);
    } catch (e) {
      console.warn('Error loading conversations:', e);
    } finally {
      setLoading(false);
    }
  }, [selectedApp, searchQuery]);

  const loadMedia = useCallback(async () => {
    setTabLoading(true);
    try {
      setMediaList(await MediaRepository.getByCategories(['image', 'video']));
    } finally {
      setTabLoading(false);
    }
  }, []);

  const loadFiles = useCallback(async () => {
    setTabLoading(true);
    try {
      setFileList(await MediaRepository.getByCategories(['document', 'audio', 'voice_note', 'other']));
    } finally {
      setTabLoading(false);
    }
  }, []);

  const loadStatuses = useCallback(async () => {
    setTabLoading(true);
    try {
      const hasAccess = await NotificationService.hasStorageAccess();
      setStatuses(hasAccess ? (await NotificationService.getWhatsAppStatuses()) || [] : []);
    } catch {
      setStatuses([]);
    } finally {
      setTabLoading(false);
    }
  }, []);

  const loadActive = useCallback(() => {
    NotificationService.hasStorageAccess().then(setStorageAccess).catch(() => {});
    if (activeTab === 'Chats') loadConversations();
    else if (activeTab === 'Media') loadMedia();
    else if (activeTab === 'Files') loadFiles();
    else loadStatuses();
  }, [activeTab, loadConversations, loadMedia, loadFiles, loadStatuses]);

  useEffect(() => {
    loadActive();
  }, [loadActive]);

  useFocusEffect(
    useCallback(() => {
      RJNotificationListener.scanMediaNow()
        .catch(() => {})
        .finally(() => NotificationService.importPending().finally(loadActive));
    }, [loadActive])
  );

  useEffect(() => NotificationService.subscribe(loadActive), [loadActive]);

  const refresh = useCallback(async () => {
    await RJNotificationListener.scanMediaNow().catch(() => {});
    await new Promise((r) => setTimeout(r, 800));
    await NotificationService.importPending().catch(() => {});
    loadActive();
  }, [loadActive]);

  const sections = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayMs = today.getTime();
    const yesterdayMs = todayMs - 86400000;
    const groups: { title: string; data: ConversationThread[] }[] = [
      { title: 'Today', data: [] },
      { title: 'Yesterday', data: [] },
      { title: 'Earlier', data: [] },
    ];
    for (const c of conversations) {
      if (c.lastReceivedAt >= todayMs) groups[0].data.push(c);
      else if (c.lastReceivedAt >= yesterdayMs) groups[1].data.push(c);
      else groups[2].data.push(c);
    }
    return groups.filter((g) => g.data.length > 0);
  }, [conversations]);

  const handleSaveStatus = async (item: WhatsAppStatusItem) => {
    try {
      const savedPath = await NotificationService.saveStatusToGallery(item.uri);
      Alert.alert('Status saved', `Saved to:\n${savedPath}`);
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to save status');
    }
  };

  const confirmDeleteMedia = (item: LocalMediaRecord) => {
    Alert.alert('Remove from archive?', item.originalName, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          await MediaRepository.delete(item.id);
          loadActive();
        },
      },
    ]);
  };

  const renderEmpty = (icon: keyof typeof Ionicons.glyphMap, title: string, sub: string) => (
    <View style={styles.emptyContainer}>
      <Ionicons name={icon} size={54} color="#8696A0" style={{ marginBottom: 14 }} />
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.emptySub}>{sub}</Text>
    </View>
  );

  const visibleMedia = mediaList.filter((m) => mediaFilter === 'all' || m.mediaCategory === mediaFilter);
  const visibleFiles = fileList.filter((m) =>
    fileFilter === 'all'
      ? true
      : fileFilter === 'audio'
      ? m.mediaCategory === 'audio' || m.mediaCategory === 'voice_note'
      : m.mediaCategory === 'document' || m.mediaCategory === 'other'
  );

  return (
    <View style={styles.container}>
      <View style={styles.topHeader}>
        <Text style={styles.appTitle}>RJ MsgRecover</Text>
        <TouchableOpacity style={styles.headerIconButton} onPress={refresh} activeOpacity={0.7}>
          <Ionicons name="refresh-outline" size={20} color="#E9EDEF" />
        </TouchableOpacity>
      </View>

      <View style={styles.segmentedContainer}>
        {MAIN_TABS.map((tab) => {
          const isActive = activeTab === tab;
          return (
            <TouchableOpacity
              key={tab}
              onPress={() => setActiveTab(tab)}
              style={[styles.segmentTab, isActive && styles.segmentTabActive]}
              activeOpacity={0.8}
            >
              <Text style={[styles.segmentText, { color: isActive ? '#FFFFFF' : '#8696A0' }]}>{tab}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {activeTab === 'Chats' && (
        <>
          <View style={styles.searchBarContainer}>
            <View style={styles.searchInputWrapper}>
              <Ionicons name="search-outline" size={18} color="#8696A0" style={{ marginRight: 8 }} />
              <TextInput
                placeholder="Search name or message..."
                placeholderTextColor="#8696A0"
                value={searchQuery}
                onChangeText={setSearchQuery}
                style={styles.searchInput}
              />
              {searchQuery.length > 0 && (
                <TouchableOpacity onPress={() => setSearchQuery('')}>
                  <Ionicons name="close-circle" size={18} color="#8696A0" />
                </TouchableOpacity>
              )}
            </View>
          </View>

          <View style={styles.filtersWrapper}>
            <FlatList
              horizontal
              showsHorizontalScrollIndicator={false}
              data={FILTER_APPS}
              keyExtractor={(item) => item.key}
              contentContainerStyle={styles.filtersList}
              renderItem={({ item }) => {
                const isSelected = item.key === selectedApp;
                const isDeletedFilter = item.key === 'deleted';
                const meta =
                  item.key === 'all' || isDeletedFilter
                    ? null
                    : appMetaFor(item.key === 'facebook' ? 'com.facebook.orca' : item.key);
                return (
                  <TouchableOpacity
                    activeOpacity={0.8}
                    onPress={() => setSelectedApp(item.key)}
                    style={[
                      styles.filterPill,
                      isSelected
                        ? isDeletedFilter
                          ? { backgroundColor: '#C62828', borderColor: '#C62828' }
                          : styles.pillActive
                        : styles.pillInactive,
                    ]}
                  >
                    <Ionicons
                      name={isDeletedFilter ? 'trash-outline' : meta ? meta.icon : 'apps-outline'}
                      size={14}
                      color={isSelected ? '#FFFFFF' : isDeletedFilter ? '#FF6B6B' : meta?.color || '#8696A0'}
                      style={{ marginRight: 6 }}
                    />
                    <Text style={[styles.filterText, { color: isSelected ? '#FFFFFF' : '#E9EDEF' }]}>{item.label}</Text>
                  </TouchableOpacity>
                );
              }}
            />
          </View>

          <FlatList
            data={sections}
            keyExtractor={(s) => s.title}
            contentContainerStyle={styles.listContent}
            refreshing={false}
            onRefresh={refresh}
            ListEmptyComponent={
              !loading
                ? renderEmpty(
                    'chatbubbles-outline',
                    searchQuery ? 'No results' : 'No chats yet',
                    searchQuery
                      ? 'Try another name or word.'
                      : 'New messages from WhatsApp, Instagram, Snapchat, Telegram and SMS will appear here as they arrive.'
                  )
                : null
            }
            renderItem={({ item: section }) => (
              <View style={styles.sectionWrapper}>
                <Text style={styles.sectionHeader}>{section.title}</Text>
                {section.data.map((conv) => {
                  const meta = appMetaFor(conv.sourcePackage, conv.sourceAppName);
                  return (
                    <TouchableOpacity
                      key={conv.id}
                      activeOpacity={0.85}
                      onPress={() => router.push(`/messages/${conv.id}`)}
                      style={styles.conversationCard}
                    >
                      <View>
                        {conv.avatarUri ? (
                          <Image source={{ uri: conv.avatarUri }} style={styles.avatar} />
                        ) : (
                          <View style={[styles.avatar, styles.avatarFallback]}>
                            {conv.isGroup ? (
                              <Ionicons name="people" size={22} color="#00A884" />
                            ) : (
                              <Text style={styles.avatarLetter}>{(conv.title.charAt(0) || '?').toUpperCase()}</Text>
                            )}
                          </View>
                        )}
                        <View style={styles.appDot}>
                          <Ionicons name={meta.icon} size={11} color={meta.color} />
                        </View>
                      </View>

                      <View style={styles.convInfoCol}>
                        <View style={styles.convTopRow}>
                          <Text style={styles.convTitle} numberOfLines={1}>
                            {conv.title}
                          </Text>
                          <Text style={styles.convTime}>{shortTime(conv.lastReceivedAt)}</Text>
                        </View>
                        <View style={styles.convBottomRow}>
                          <Text style={styles.convSnippet} numberOfLines={1}>
                            {conv.lastMessageText || ' '}
                          </Text>
                          {conv.deletedCount > 0 && (
                            <View style={styles.deletedBadge}>
                              <Ionicons name="trash" size={10} color="#FF6B6B" />
                              <Text style={styles.deletedBadgeText}>{conv.deletedCount}</Text>
                            </View>
                          )}
                          <View style={styles.countBadge}>
                            <Text style={styles.countText}>{conv.totalMessages}</Text>
                          </View>
                        </View>
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}
          />
        </>
      )}

      {activeTab === 'Media' && (
        <View style={{ flex: 1 }}>
          {!storageAccess && (
            <TouchableOpacity
              style={styles.accessBanner}
              activeOpacity={0.85}
              onPress={async () => {
                await NotificationService.requestStorageAccess();
                loadActive();
              }}
            >
              <Ionicons name="folder-open-outline" size={18} color="#FFB800" style={{ marginRight: 8 }} />
              <Text style={styles.accessBannerText}>
                Enable "All files access" so WhatsApp / Telegram photos & videos appear here automatically.
              </Text>
              <Text style={styles.accessBannerBtn}>Allow</Text>
            </TouchableOpacity>
          )}
          <View style={[styles.subFilterRow, { justifyContent: 'space-between', alignItems: 'center' }]}>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {(['all', 'image', 'video'] as const).map((cat) => (
                <TouchableOpacity
                  key={cat}
                  onPress={() => setMediaFilter(cat)}
                  style={[styles.subPill, mediaFilter === cat && styles.pillActive]}
                >
                  <Text style={[styles.subPillText, mediaFilter === cat && { color: '#FFFFFF' }]}>
                    {cat === 'all' ? 'All' : cat === 'image' ? 'Photos' : 'Videos'}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            {visibleMedia.length > 0 && (
              <TouchableOpacity
                onPress={() => {
                  Alert.alert(
                    'Clear Media List?',
                    'This removes all entries from the Media archive list so only newly received social media items appear.',
                    [
                      { text: 'Cancel', style: 'cancel' },
                      {
                        text: 'Clear All',
                        style: 'destructive',
                        onPress: async () => {
                          await MediaRepository.clearAll();
                          loadMedia();
                        },
                      },
                    ]
                  );
                }}
                style={styles.clearMediaBtn}
              >
                <Ionicons name="trash-outline" size={14} color="#FF6B6B" style={{ marginRight: 4 }} />
                <Text style={styles.clearMediaText}>Clear</Text>
              </TouchableOpacity>
            )}
          </View>
          <FlatList
            data={visibleMedia}
            keyExtractor={(item) => item.id}
            numColumns={3}
            contentContainerStyle={styles.gridContent}
            refreshing={tabLoading}
            onRefresh={refresh}
            ListEmptyComponent={
              !tabLoading
                ? renderEmpty(
                    'images-outline',
                    'No photos or videos yet',
                    'Photos and videos received on WhatsApp / Telegram are copied here as soon as they download — even if the sender deletes them later.'
                  )
                : null
            }
            renderItem={({ item }) => {
              const isVideo = item.mediaCategory === 'video';
              const thumb = isVideo ? item.thumbnailPath : item.filePath;
              const broken = !!failedThumbs[item.id];
              return (
                <TouchableOpacity
                  style={styles.gridItem}
                  activeOpacity={0.8}
                  onLongPress={() => confirmDeleteMedia(item)}
                  onPress={() =>
                    setViewer({
                      uri: item.filePath,
                      thumbnailUri: item.thumbnailPath,
                      mimeType: item.mimeType,
                      name: item.originalName,
                      subtitle: [item.senderName || item.conversationTitle, item.sourceAppName].filter(Boolean).join(' • '),
                    })
                  }
                >
                  {thumb && !broken ? (
                    <Image
                      source={{ uri: thumb }}
                      style={styles.gridThumb}
                      resizeMode="cover"
                      onError={() => setFailedThumbs((prev) => ({ ...prev, [item.id]: true }))}
                    />
                  ) : (
                    <View style={[styles.gridThumb, styles.gridPlaceholder]}>
                      <Ionicons name={isVideo ? 'videocam' : 'image'} size={28} color="#8696A0" />
                    </View>
                  )}
                  {isVideo && (
                    <View style={styles.videoBadge}>
                      <Ionicons name="play" size={12} color="#FFFFFF" />
                    </View>
                  )}
                </TouchableOpacity>
              );
            }}
          />
        </View>
      )}

      {activeTab === 'Files' && (
        <View style={{ flex: 1 }}>
          <View style={styles.subFilterRow}>
            {(['all', 'document', 'audio'] as const).map((cat) => (
              <TouchableOpacity
                key={cat}
                onPress={() => setFileFilter(cat)}
                style={[styles.subPill, fileFilter === cat && styles.pillActive]}
              >
                <Text style={[styles.subPillText, fileFilter === cat && { color: '#FFFFFF' }]}>
                  {cat === 'all' ? 'All' : cat === 'document' ? 'Documents' : 'Audio & Voice'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          <FlatList
            data={visibleFiles}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.listContent}
            refreshing={tabLoading}
            onRefresh={refresh}
            ListEmptyComponent={
              !tabLoading
                ? renderEmpty(
                    'document-text-outline',
                    'No files yet',
                    'PDFs, documents, voice notes and audio received in chats will be saved here.'
                  )
                : null
            }
            renderItem={({ item }) => {
              const isAudio = item.mediaCategory === 'audio' || item.mediaCategory === 'voice_note';
              const ext = item.originalName.split('.').pop()?.toUpperCase().slice(0, 4) || 'FILE';
              return (
                <TouchableOpacity
                  style={styles.fileCard}
                  activeOpacity={0.8}
                  onPress={() => FileActions.showMenu(item.filePath, item.originalName, item.mimeType, formatBytes(item.fileSize))}
                  onLongPress={() => confirmDeleteMedia(item)}
                >
                  <View style={[styles.fileIconBox, isAudio && { backgroundColor: '#00A88425' }]}>
                    {isAudio ? (
                      <Ionicons name={item.mediaCategory === 'voice_note' ? 'mic' : 'musical-notes'} size={20} color="#00A884" />
                    ) : (
                      <Text style={styles.fileExtText}>{ext}</Text>
                    )}
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.fileNameText} numberOfLines={1}>
                      {item.originalName}
                    </Text>
                    <Text style={styles.fileSubText} numberOfLines={1}>
                      {[item.senderName || item.conversationTitle || item.sourceAppName, formatBytes(item.fileSize), shortTime(item.createdAt)]
                        .filter(Boolean)
                        .join(' • ')}
                    </Text>
                  </View>
                  <TouchableOpacity
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                    onPress={() => FileActions.saveToPhone(item.filePath, item.originalName, item.mimeType)}
                  >
                    <Ionicons name="download-outline" size={20} color="#8696A0" />
                  </TouchableOpacity>
                </TouchableOpacity>
              );
            }}
          />
        </View>
      )}

      {activeTab === 'Status' && (
        <FlatList
          data={statuses}
          keyExtractor={(item) => item.id}
          numColumns={2}
          contentContainerStyle={styles.gridContent}
          refreshing={tabLoading}
          onRefresh={loadStatuses}
          ListHeaderComponent={
            !storageAccess ? (
              <TouchableOpacity
                style={styles.accessBanner}
                activeOpacity={0.85}
                onPress={async () => {
                  await NotificationService.requestStorageAccess();
                  loadActive();
                }}
              >
                <Ionicons name="folder-open-outline" size={18} color="#FFB800" style={{ marginRight: 8 }} />
                <Text style={styles.accessBannerText}>
                  Allow "All files access" to view and download WhatsApp Status photos & videos.
                </Text>
                <Text style={styles.accessBannerBtn}>Allow</Text>
              </TouchableOpacity>
            ) : (
              <View style={styles.statusNotice}>
                <Ionicons name="information-circle-outline" size={16} color="#00A884" style={{ marginRight: 6 }} />
                <Text style={styles.statusNoticeText}>
                  View a status in WhatsApp once, then pull down here to refresh.
                </Text>
              </View>
            )
          }
          ListEmptyComponent={
            !tabLoading ? renderEmpty('aperture-outline', 'No statuses found', 'Open WhatsApp and view statuses first.') : null
          }
          renderItem={({ item }) => (
            <View style={styles.statusCard}>
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() =>
                  setViewer({
                    uri: item.uri,
                    thumbnailUri: item.thumbnailUri || undefined,
                    mimeType: item.type === 'video' ? 'video/mp4' : 'image/jpeg',
                    name: item.fileName,
                    subtitle: 'WhatsApp Status',
                  })
                }
                style={styles.statusThumb}
              >
                {item.type === 'image' ? (
                  <Image source={{ uri: item.uri }} style={styles.statusImage} resizeMode="cover" />
                ) : item.thumbnailUri ? (
                  <>
                    <Image source={{ uri: item.thumbnailUri }} style={styles.statusImage} resizeMode="cover" />
                    <View style={styles.statusPlayOverlay}>
                      <Ionicons name="play-circle" size={40} color="#FFFFFF" />
                    </View>
                  </>
                ) : (
                  <View style={[styles.statusImage, styles.gridPlaceholder]}>
                    <Ionicons name="play-circle" size={44} color="#E9EDEF" />
                  </View>
                )}
              </TouchableOpacity>
              <View style={styles.statusActionRow}>
                <Text style={styles.statusDateText}>{shortTime(item.timestamp)}</Text>
                <TouchableOpacity onPress={() => handleSaveStatus(item)} style={styles.saveStatusButton}>
                  <Ionicons name="download" size={16} color="#FFFFFF" />
                </TouchableOpacity>
              </View>
            </View>
          )}
        />
      )}

      <MediaViewer item={viewer} onClose={() => setViewer(null)} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0F161C' },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 12,
  },
  appTitle: { color: '#E9EDEF', fontSize: 20, fontWeight: '800' },
  headerIconButton: { padding: 6 },
  segmentedContainer: {
    flexDirection: 'row',
    backgroundColor: '#182229',
    marginHorizontal: 16,
    borderRadius: 24,
    padding: 4,
    marginBottom: 10,
  },
  segmentTab: { flex: 1, paddingVertical: 9, alignItems: 'center', borderRadius: 20 },
  segmentTabActive: { backgroundColor: '#374248' },
  segmentText: { fontSize: 14, fontWeight: '700' },
  searchBarContainer: { paddingHorizontal: 16, paddingBottom: 8 },
  searchInputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#182229',
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 42,
  },
  searchInput: { flex: 1, color: '#E9EDEF', fontSize: 14 },
  filtersWrapper: { paddingBottom: 8 },
  filtersList: { paddingHorizontal: 16, gap: 8 },
  filterPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 16,
    borderWidth: 1,
  },
  pillActive: { backgroundColor: '#00A884', borderColor: '#00A884' },
  pillInactive: { backgroundColor: '#182229', borderColor: '#222E35' },
  filterText: { fontSize: 12, fontWeight: '700' },
  listContent: { paddingHorizontal: 16, paddingBottom: 36 },
  sectionWrapper: { marginBottom: 10 },
  sectionHeader: { color: '#8696A0', fontSize: 13, fontWeight: '700', marginBottom: 8, marginLeft: 4 },
  conversationCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#182229',
    borderRadius: 16,
    padding: 12,
    marginBottom: 8,
  },
  avatar: { width: 50, height: 50, borderRadius: 25 },
  avatarFallback: { backgroundColor: '#1F3A30', alignItems: 'center', justifyContent: 'center' },
  avatarLetter: { color: '#00A884', fontSize: 20, fontWeight: '800' },
  appDot: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    backgroundColor: '#0F161C',
    borderRadius: 9,
    padding: 3,
  },
  convInfoCol: { flex: 1, marginLeft: 12 },
  convTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  convTitle: { color: '#E9EDEF', fontSize: 15, fontWeight: '700', flex: 1, marginRight: 8 },
  convTime: { color: '#8696A0', fontSize: 12 },
  convBottomRow: { flexDirection: 'row', alignItems: 'center' },
  convSnippet: { color: '#8696A0', fontSize: 13, flex: 1, marginRight: 8 },
  deletedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FF6B6B20',
    borderRadius: 8,
    paddingHorizontal: 5,
    paddingVertical: 1,
    marginRight: 6,
  },
  deletedBadgeText: { color: '#FF6B6B', fontSize: 11, fontWeight: '700', marginLeft: 2 },
  countBadge: { backgroundColor: '#00A884', borderRadius: 10, minWidth: 20, paddingHorizontal: 6, paddingVertical: 1 },
  countText: { color: '#0F161C', fontSize: 11, fontWeight: '800', textAlign: 'center' },
  subFilterRow: { flexDirection: 'row', paddingHorizontal: 16, paddingBottom: 10, gap: 8 },
  subPill: {
    paddingVertical: 5,
    paddingHorizontal: 14,
    borderRadius: 14,
    backgroundColor: '#182229',
    borderWidth: 1,
    borderColor: '#222E35',
  },
  subPillText: { color: '#8696A0', fontSize: 12, fontWeight: '700' },
  gridContent: { paddingHorizontal: 12, paddingBottom: 36 },
  gridItem: { width: (width - 24) / 3, height: (width - 24) / 3, padding: 2 },
  gridThumb: { width: '100%', height: '100%', borderRadius: 6 },
  gridPlaceholder: { backgroundColor: '#182229', alignItems: 'center', justifyContent: 'center' },
  videoBadge: {
    position: 'absolute',
    bottom: 8,
    left: 8,
    backgroundColor: 'rgba(0,0,0,0.6)',
    borderRadius: 10,
    padding: 4,
  },
  fileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#182229',
    padding: 12,
    borderRadius: 14,
    marginBottom: 8,
  },
  fileIconBox: {
    width: 44,
    height: 44,
    borderRadius: 8,
    backgroundColor: '#FF990020',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  fileExtText: { color: '#FF9900', fontSize: 11, fontWeight: '800' },
  fileNameText: { color: '#E9EDEF', fontSize: 14, fontWeight: '700', marginBottom: 3 },
  fileSubText: { color: '#8696A0', fontSize: 12 },
  statusNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#182229',
    padding: 10,
    borderRadius: 10,
    margin: 4,
    marginBottom: 10,
  },
  statusNoticeText: { color: '#8696A0', fontSize: 12, flex: 1 },
  statusCard: {
    width: (width - 32) / 2,
    backgroundColor: '#182229',
    borderRadius: 12,
    margin: 4,
    overflow: 'hidden',
  },
  statusThumb: { width: '100%', height: 180, position: 'relative' },
  statusImage: { width: '100%', height: '100%' },
  statusPlayOverlay: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    marginTop: -22,
    marginLeft: -22,
    backgroundColor: 'rgba(0,0,0,0.45)',
    borderRadius: 24,
    padding: 2,
  },
  accessBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2A2212',
    borderWidth: 1,
    borderColor: '#FFB80055',
    marginHorizontal: 16,
    marginBottom: 10,
    padding: 10,
    borderRadius: 12,
  },
  accessBannerText: { color: '#F5E6B8', fontSize: 12, flex: 1, lineHeight: 16 },
  accessBannerBtn: {
    color: '#0F161C',
    backgroundColor: '#FFB800',
    fontSize: 12,
    fontWeight: '800',
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 8,
    marginLeft: 8,
    overflow: 'hidden',
  },
  clearMediaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#3A1F1F',
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 12,
  },
  clearMediaText: { color: '#FF6B6B', fontSize: 12, fontWeight: '700' },
  statusActionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 10 },
  statusDateText: { color: '#8696A0', fontSize: 11 },
  saveStatusButton: { backgroundColor: '#00A884', padding: 6, borderRadius: 8 },
  emptyContainer: { padding: 32, alignItems: 'center', marginTop: 30 },
  emptyTitle: { color: '#E9EDEF', fontSize: 17, fontWeight: '700', marginBottom: 6 },
  emptySub: { color: '#8696A0', fontSize: 13, textAlign: 'center', lineHeight: 19 },
});
