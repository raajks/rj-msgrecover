import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  Image,
  Modal,
  Dimensions,
  Alert,
  ActivityIndicator,
  Share,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../src/theme/ThemeContext';
import { Card } from '../../src/components/Card';
import { Badge } from '../../src/components/Badge';
import {
  MessageRepository,
  ConversationThread,
  LocalMessage,
} from '../../src/repositories/MessageRepository';
import { MediaRepository, LocalMediaRecord } from '../../src/repositories/MediaRepository';
import { NotificationService } from '../../src/services/NotificationService';
import { WhatsAppStatusItem } from '../../modules/rj-notification-listener';
import { MediaDiscoveryService } from '../../src/services/MediaDiscoveryService';

const { width } = Dimensions.get('window');

const MAIN_TABS = ['Chat', 'Media', 'Status', 'Files'] as const;
type MainTab = (typeof MAIN_TABS)[number];

const FILTER_APPS = [
  { label: 'All', key: 'All', icon: 'apps-outline' as const },
  { label: 'WhatsApp', key: 'whatsapp', icon: 'logo-whatsapp' as const, color: '#25D366' },
  { label: 'Snapchat', key: 'snapchat', icon: 'chatbubbles' as const, color: '#FFFC00' },
  { label: 'Telegram', key: 'telegram', icon: 'paper-plane-outline' as const, color: '#0088cc' },
  { label: 'Instagram', key: 'instagram', icon: 'logo-instagram' as const, color: '#E1306C' },
  { label: 'Messages', key: 'messaging', icon: 'chatbox-outline' as const, color: '#9C27B0' },
];

export default function MessagesListScreen() {
  const router = useRouter();
  const { colors } = useTheme();

  // Active top segmented tab
  const [activeTab, setActiveTab] = useState<MainTab>('Chat');

  // Chat tab state
  const [selectedApp, setSelectedApp] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [conversations, setConversations] = useState<ConversationThread[]>([]);
  const [loading, setLoading] = useState(true);

  // Media tab state
  const [mediaList, setMediaList] = useState<LocalMediaRecord[]>([]);
  const [mediaFilter, setMediaFilter] = useState<'all' | 'image' | 'video'>('all');
  const [mediaLoading, setMediaLoading] = useState(false);

  // Status tab state
  const [statuses, setStatuses] = useState<WhatsAppStatusItem[]>([]);
  const [statusLoading, setStatusLoading] = useState(false);

  // Files tab state
  const [fileList, setFileList] = useState<LocalMediaRecord[]>([]);
  const [filesLoading, setFilesLoading] = useState(false);

  // Full Screen Media Viewer Modal state
  const [viewerItem, setViewerItem] = useState<{
    uri: string;
    title: string;
    sender?: string;
    appName?: string;
  } | null>(null);

  // Load conversations for Chat tab
  const loadConversations = useCallback(async () => {
    try {
      const data = await MessageRepository.getConversations({
        sourcePackage: selectedApp === 'All' ? undefined : selectedApp.toLowerCase(),
        searchQuery: searchQuery || undefined,
      });
      setConversations(data);
    } catch (e) {
      console.warn('Error loading conversations:', e);
    } finally {
      setLoading(false);
    }
  }, [selectedApp, searchQuery]);

  // Load Media for Media tab
  const loadMedia = useCallback(async () => {
    setMediaLoading(true);
    try {
      const allMedia = await MediaRepository.getAll();
      const filtered = allMedia.filter(
        (m) =>
          m.mediaCategory === 'image' ||
          m.mediaCategory === 'video' ||
          m.filePath.endsWith('.jpg') ||
          m.filePath.endsWith('.png') ||
          m.filePath.endsWith('.mp4')
      );
      setMediaList(filtered);
    } catch {
      // safe fallback
    } finally {
      setMediaLoading(false);
    }
  }, []);

  // Load Statuses for Status tab
  const loadStatuses = useCallback(async () => {
    setStatusLoading(true);
    try {
      const list = await NotificationService.getWhatsAppStatuses();
      setStatuses(list || []);
    } catch {
      setStatuses([]);
    } finally {
      setStatusLoading(false);
    }
  }, []);

  // Load Files for Files tab
  const loadFiles = useCallback(async () => {
    setFilesLoading(true);
    try {
      const docs = await MediaRepository.getByCategory('document');
      setFileList(docs);
    } catch {
      // safe fallback
    } finally {
      setFilesLoading(false);
    }
  }, []);

  useEffect(() => {
    if (activeTab === 'Chat') {
      loadConversations();
    } else if (activeTab === 'Media') {
      loadMedia();
    } else if (activeTab === 'Status') {
      loadStatuses();
    } else if (activeTab === 'Files') {
      loadFiles();
    }
  }, [activeTab, loadConversations, loadMedia, loadStatuses, loadFiles]);

  useEffect(() => {
    // Live notification subscriber
    const unsubscribe = NotificationService.subscribe(() => {
      loadConversations();
      if (activeTab === 'Media') loadMedia();
    });

    return () => {
      unsubscribe();
    };
  }, [loadConversations, loadMedia, activeTab]);

  const handleSaveStatus = async (item: WhatsAppStatusItem) => {
    try {
      const savedPath = await NotificationService.saveStatusToGallery(item.uri);
      Alert.alert('Status Saved', `Saved to Gallery / Downloads:\n${savedPath}`);
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to save status');
    }
  };

  const handleShareMedia = async (uri: string, title: string) => {
    try {
      await Share.share({
        url: uri,
        message: `Recovered attachment: ${title} via RJ MsgRecover`,
      });
    } catch {}
  };

  const getAppStyle = (pkg: string) => {
    if (pkg.includes('whatsapp')) return { name: 'logo-whatsapp' as const, color: '#25D366' };
    if (pkg.includes('snapchat')) return { name: 'chatbubbles' as const, color: '#FFFC00' };
    if (pkg.includes('telegram')) return { name: 'paper-plane' as const, color: '#0088cc' };
    if (pkg.includes('instagram')) return { name: 'logo-instagram' as const, color: '#E1306C' };
    if (pkg.includes('messenger')) return { name: 'chatbubble-ellipses' as const, color: '#0084FF' };
    if (pkg.includes('messaging') || pkg.includes('sms'))
      return { name: 'chatbox-ellipses' as const, color: '#9C27B0' };
    return { name: 'chatbubble' as const, color: colors.primaryAccent };
  };

  const formatTime = (ts: number) => {
    const d = new Date(ts);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  // Group conversations into Date Sections: "Today", "Yesterday", "Earlier"
  const getSectionedConversations = () => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayMs = today.getTime();
    const yesterdayMs = todayMs - 86400000;

    const sections: { title: string; data: ConversationThread[] }[] = [];
    const todayItems: ConversationThread[] = [];
    const yesterdayItems: ConversationThread[] = [];
    const earlierItems: ConversationThread[] = [];

    for (const conv of conversations) {
      if (conv.lastReceivedAt >= todayMs) {
        todayItems.push(conv);
      } else if (conv.lastReceivedAt >= yesterdayMs) {
        yesterdayItems.push(conv);
      } else {
        earlierItems.push(conv);
      }
    }

    if (todayItems.length > 0) sections.push({ title: 'Today', data: todayItems });
    if (yesterdayItems.length > 0) sections.push({ title: 'Yesterday', data: yesterdayItems });
    if (earlierItems.length > 0) sections.push({ title: 'Earlier', data: earlierItems });

    return sections;
  };

  return (
    <View style={[styles.container, { backgroundColor: '#0F161C' }]}>
      {/* Top Header */}
      <View style={styles.topHeader}>
        <View style={styles.headerLeft}>
          <Text style={styles.appTitle}>RJ MsgRecover</Text>
        </View>
        <View style={styles.headerRight}>
          <TouchableOpacity
            style={styles.headerIconButton}
            onPress={() => loadConversations()}
            activeOpacity={0.7}
          >
            <Ionicons name="refresh-outline" size={20} color="#E9EDEF" />
          </TouchableOpacity>
          <View style={styles.crownBadge}>
            <Ionicons name="shield-checkmark" size={14} color="#00A884" />
            <Text style={styles.crownText}>ACTIVE</Text>
          </View>
        </View>
      </View>

      {/* Segmented Top Bar: [ Chat ] [ Media ] [ Status ] [ Files ] */}
      <View style={styles.segmentedContainer}>
        {MAIN_TABS.map((tab) => {
          const isActive = activeTab === tab;
          return (
            <TouchableOpacity
              key={tab}
              onPress={() => setActiveTab(tab)}
              style={[
                styles.segmentTab,
                isActive && styles.segmentTabActive,
              ]}
              activeOpacity={0.8}
            >
              <Text
                style={[
                  styles.segmentText,
                  isActive ? styles.segmentTextActive : styles.segmentTextInactive,
                ]}
              >
                {tab}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Search Header for Chat & Media */}
      {activeTab === 'Chat' && (
        <View style={styles.searchBarContainer}>
          <View style={styles.searchInputWrapper}>
            <Ionicons name="search-outline" size={18} color="#8696A0" style={{ marginRight: 8 }} />
            <TextInput
              placeholder="Search chat or contact..."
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
      )}

      {/* App Filter Pills for Chat Tab */}
      {activeTab === 'Chat' && (
        <View style={styles.filtersWrapper}>
          <FlatList
            horizontal
            showsHorizontalScrollIndicator={false}
            data={FILTER_APPS}
            keyExtractor={(item) => item.key}
            contentContainerStyle={styles.filtersList}
            renderItem={({ item }) => {
              const isSelected = item.key === selectedApp;
              return (
                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={() => setSelectedApp(item.key)}
                  style={[
                    styles.filterPill,
                    isSelected ? styles.filterPillActive : styles.filterPillInactive,
                  ]}
                >
                  <Ionicons
                    name={item.icon}
                    size={14}
                    color={isSelected ? '#FFFFFF' : item.color || '#8696A0'}
                    style={{ marginRight: 6 }}
                  />
                  <Text
                    style={[
                      styles.filterText,
                      { color: isSelected ? '#FFFFFF' : '#E9EDEF' },
                    ]}
                  >
                    {item.label}
                  </Text>
                </TouchableOpacity>
              );
            }}
          />
        </View>
      )}

      {/* TAB 1: CHAT CONVERSATIONS LIST */}
      {activeTab === 'Chat' && (
        <FlatList
          data={getSectionedConversations()}
          keyExtractor={(section) => section.title}
          contentContainerStyle={styles.listContent}
          refreshing={loading}
          onRefresh={loadConversations}
          ListEmptyComponent={
            !loading ? (
              <View style={styles.emptyContainer}>
                <Ionicons name="chatbubbles-outline" size={54} color="#8696A0" style={{ marginBottom: 14 }} />
                <Text style={styles.emptyTitle}>No Chats Yet</Text>
                <Text style={styles.emptySub}>
                  Incoming messages from WhatsApp, Snapchat, Instagram, and Telegram will appear here grouped neatly by Person and Group.
                </Text>
              </View>
            ) : null
          }
          renderItem={({ item: section }) => (
            <View style={styles.sectionWrapper}>
              <Text style={styles.sectionHeader}>{section.title}</Text>
              {section.data.map((conv) => {
                const appMeta = getAppStyle(conv.sourcePackage);
                const firstLetter = (conv.title.charAt(0) || 'U').toUpperCase();

                return (
                  <TouchableOpacity
                    key={conv.id}
                    activeOpacity={0.85}
                    onPress={() => router.push(`/messages/${conv.id}`)}
                    style={styles.conversationCard}
                  >
                    {/* Circular Avatar */}
                    <View
                      style={[
                        styles.avatarCircle,
                        { backgroundColor: conv.isGroup ? '#164E37' : '#1F3A30' },
                      ]}
                    >
                      <Text style={styles.avatarLetter}>{firstLetter}</Text>
                    </View>

                    {/* Middle Info Col */}
                    <View style={styles.convInfoCol}>
                      <View style={styles.convTopRow}>
                        <Text style={styles.convTitle} numberOfLines={1}>
                          {conv.title}
                        </Text>
                        <Text style={styles.convTime}>{formatTime(conv.lastReceivedAt)}</Text>
                      </View>

                      <View style={styles.convBottomRow}>
                        <Text style={styles.convSnippet} numberOfLines={1}>
                          {conv.hasMedia && !conv.lastMessageText.includes('📷') ? '📷 ' : ''}
                          {conv.lastMessageText || 'Tap to view chat'}
                        </Text>
                        <View style={styles.appMiniBadge}>
                          <Ionicons name={appMeta.name} size={13} color={appMeta.color} />
                        </View>
                      </View>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}
        />
      )}

      {/* TAB 2: MEDIA GALLERY (PHOTOS & VIDEOS) */}
      {activeTab === 'Media' && (
        <View style={{ flex: 1 }}>
          {/* Sub Filters */}
          <View style={styles.mediaFilterRow}>
            {(['all', 'image', 'video'] as const).map((cat) => (
              <TouchableOpacity
                key={cat}
                onPress={() => setMediaFilter(cat)}
                style={[
                  styles.mediaSubFilterPill,
                  mediaFilter === cat && styles.mediaSubFilterPillActive,
                ]}
              >
                <Text
                  style={[
                    styles.mediaSubFilterText,
                    mediaFilter === cat && styles.mediaSubFilterTextActive,
                  ]}
                >
                  {cat === 'all' ? 'All Media' : cat === 'image' ? 'Photos' : 'Videos'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <FlatList
            data={mediaList.filter((m) =>
              mediaFilter === 'all' ? true : m.mediaCategory === mediaFilter
            )}
            keyExtractor={(item) => item.id}
            numColumns={3}
            contentContainerStyle={styles.mediaGridContent}
            refreshing={mediaLoading}
            onRefresh={loadMedia}
            ListEmptyComponent={
              !mediaLoading ? (
                <View style={styles.emptyContainer}>
                  <Ionicons name="images-outline" size={54} color="#8696A0" style={{ marginBottom: 14 }} />
                  <Text style={styles.emptyTitle}>No Media Preserved Yet</Text>
                  <Text style={styles.emptySub}>
                    Photos and videos received via WhatsApp or Instagram will be saved offline and displayed here even if deleted by sender.
                  </Text>
                </View>
              ) : null
            }
            renderItem={({ item }) => (
              <TouchableOpacity
                style={styles.mediaGridItem}
                activeOpacity={0.8}
                onPress={() =>
                  setViewerItem({
                    uri: item.filePath,
                    title: item.originalName,
                    sender: item.senderName,
                    appName: item.sourceAppName,
                  })
                }
              >
                {item.filePath ? (
                  <Image source={{ uri: item.filePath }} style={styles.mediaGridThumb} resizeMode="cover" />
                ) : (
                  <View style={styles.mediaThumbPlaceholder}>
                    <Ionicons name="image" size={32} color="#8696A0" />
                  </View>
                )}
                {item.mediaCategory === 'video' && (
                  <View style={styles.videoOverlayBadge}>
                    <Ionicons name="play" size={14} color="#FFFFFF" />
                  </View>
                )}
              </TouchableOpacity>
            )}
          />
        </View>
      )}

      {/* TAB 3: WHATSAPP STATUS & STORIES SAVER */}
      {activeTab === 'Status' && (
        <View style={{ flex: 1 }}>
          <View style={styles.statusHeaderNotice}>
            <Ionicons name="sparkles" size={16} color="#00A884" style={{ marginRight: 6 }} />
            <Text style={styles.statusNoticeText}>
              View & download recent WhatsApp stories and statuses permanently.
            </Text>
          </View>

          <FlatList
            data={statuses}
            keyExtractor={(item) => item.id}
            numColumns={2}
            contentContainerStyle={styles.statusGridContent}
            refreshing={statusLoading}
            onRefresh={loadStatuses}
            ListEmptyComponent={
              !statusLoading ? (
                <View style={styles.emptyContainer}>
                  <Ionicons name="aperture-outline" size={54} color="#8696A0" style={{ marginBottom: 14 }} />
                  <Text style={styles.emptyTitle}>No Active Statuses Found</Text>
                  <Text style={styles.emptySub}>
                    Open WhatsApp and view status stories once. They will instantly appear here ready to save to your phone gallery!
                  </Text>
                </View>
              ) : null
            }
            renderItem={({ item }) => (
              <View style={styles.statusCard}>
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={() =>
                    setViewerItem({
                      uri: item.uri,
                      title: item.fileName,
                      appName: 'WhatsApp Status',
                    })
                  }
                  style={styles.statusThumbContainer}
                >
                  <Image source={{ uri: item.uri }} style={styles.statusImage} resizeMode="cover" />
                  {item.type === 'video' && (
                    <View style={styles.statusVideoIcon}>
                      <Ionicons name="videocam" size={16} color="#FFFFFF" />
                    </View>
                  )}
                </TouchableOpacity>

                <View style={styles.statusActionRow}>
                  <Text style={styles.statusDateText}>
                    {new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </Text>
                  <TouchableOpacity
                    onPress={() => handleSaveStatus(item)}
                    style={styles.saveStatusButton}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <Ionicons name="download" size={16} color="#FFFFFF" />
                  </TouchableOpacity>
                </View>
              </View>
            )}
          />
        </View>
      )}

      {/* TAB 4: FILES & DOCUMENTS ARCHIVE */}
      {activeTab === 'Files' && (
        <FlatList
          data={fileList}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          refreshing={filesLoading}
          onRefresh={loadFiles}
          ListEmptyComponent={
            !filesLoading ? (
              <View style={styles.emptyContainer}>
                <Ionicons name="document-text-outline" size={54} color="#8696A0" style={{ marginBottom: 14 }} />
                <Text style={styles.emptyTitle}>No Documents Archived</Text>
                <Text style={styles.emptySub}>
                  PDFs, DOCX, XLSX, and documents received from chats will be saved and cataloged here.
                </Text>
              </View>
            ) : null
          }
          renderItem={({ item }) => {
            const ext = item.originalName.split('.').pop()?.toUpperCase() || 'FILE';
            return (
              <TouchableOpacity
                style={styles.fileCard}
                activeOpacity={0.8}
                onPress={() => {
                  Alert.alert(
                    item.originalName,
                    `Sender: ${item.senderName || 'Unknown'}\nApp: ${item.sourceAppName}\nSaved: ${item.filePath}`,
                    [
                      { text: 'Close', style: 'cancel' },
                      {
                        text: 'Share',
                        onPress: () => handleShareMedia(item.filePath, item.originalName),
                      },
                    ]
                  );
                }}
              >
                <View style={styles.fileIconBox}>
                  <Text style={styles.fileExtText}>{ext}</Text>
                </View>
                <View style={styles.fileInfoCol}>
                  <Text style={styles.fileNameText} numberOfLines={1}>
                    {item.originalName}
                  </Text>
                  <Text style={styles.fileSubText}>
                    {item.senderName || 'Unknown'} • {MediaDiscoveryService.formatFileSize(item.fileSize)}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color="#8696A0" />
              </TouchableOpacity>
            );
          }}
        />
      )}

      {/* FULL SCREEN PHOTO / MEDIA VIEWER MODAL */}
      <Modal
        visible={viewerItem !== null}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setViewerItem(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setViewerItem(null)} style={styles.modalCloseButton}>
              <Ionicons name="close" size={26} color="#FFFFFF" />
            </TouchableOpacity>
            <View style={{ flex: 1, marginHorizontal: 12 }}>
              <Text style={styles.modalTitle} numberOfLines={1}>
                {viewerItem?.title}
              </Text>
              {viewerItem?.sender && (
                <Text style={styles.modalSubTitle}>
                  From: {viewerItem.sender} ({viewerItem.appName})
                </Text>
              )}
            </View>
            <TouchableOpacity
              onPress={() => viewerItem && handleShareMedia(viewerItem.uri, viewerItem.title)}
              style={styles.modalShareButton}
            >
              <Ionicons name="share-outline" size={22} color="#FFFFFF" />
            </TouchableOpacity>
          </View>

          <View style={styles.modalBody}>
            {viewerItem?.uri ? (
              <Image
                source={{ uri: viewerItem.uri }}
                style={styles.fullScreenImage}
                resizeMode="contain"
              />
            ) : null}
          </View>

          <View style={styles.modalFooter}>
            <Text style={styles.modalFooterNotice}>
              🛡️ Stored securely in RJ MsgRecover private archive.
            </Text>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 12,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  appTitle: {
    color: '#E9EDEF',
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  headerIconButton: {
    padding: 6,
  },
  crownBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#00A88420',
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 12,
    gap: 4,
  },
  crownText: {
    color: '#00A884',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  // Segmented Bar: [ Chat ] [ Media ] [ Status ] [ Files ]
  segmentedContainer: {
    flexDirection: 'row',
    backgroundColor: '#182229',
    marginHorizontal: 16,
    borderRadius: 24,
    padding: 4,
    marginBottom: 10,
  },
  segmentTab: {
    flex: 1,
    paddingVertical: 9,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 20,
  },
  segmentTabActive: {
    backgroundColor: '#374248',
  },
  segmentText: {
    fontSize: 14,
    fontWeight: '700',
  },
  segmentTextActive: {
    color: '#FFFFFF',
  },
  segmentTextInactive: {
    color: '#8696A0',
  },
  // Search bar
  searchBarContainer: {
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  searchInputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#182229',
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 42,
    borderWidth: 1,
    borderColor: '#222E35',
  },
  searchInput: {
    flex: 1,
    color: '#E9EDEF',
    fontSize: 14,
  },
  // App filters
  filtersWrapper: {
    paddingBottom: 8,
  },
  filtersList: {
    paddingHorizontal: 16,
    gap: 8,
  },
  filterPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 16,
    borderWidth: 1,
  },
  filterPillActive: {
    backgroundColor: '#00A884',
    borderColor: '#00A884',
  },
  filterPillInactive: {
    backgroundColor: '#182229',
    borderColor: '#222E35',
  },
  filterText: {
    fontSize: 12,
    fontWeight: '700',
  },
  // Conversation List Content
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 36,
  },
  sectionWrapper: {
    marginBottom: 14,
  },
  sectionHeader: {
    color: '#8696A0',
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 8,
    marginLeft: 4,
  },
  conversationCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#182229',
    borderRadius: 16,
    padding: 13,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#222E35',
  },
  avatarCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  avatarLetter: {
    color: '#00A884',
    fontSize: 20,
    fontWeight: '800',
  },
  convInfoCol: {
    flex: 1,
  },
  convTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  convTitle: {
    color: '#E9EDEF',
    fontSize: 15,
    fontWeight: '700',
    flex: 1,
    marginRight: 8,
  },
  convTime: {
    color: '#8696A0',
    fontSize: 12,
    fontWeight: '500',
  },
  convBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  convSnippet: {
    color: '#8696A0',
    fontSize: 13,
    flex: 1,
    marginRight: 8,
  },
  appMiniBadge: {
    padding: 3,
  },
  // Media Tab
  mediaFilterRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingBottom: 10,
    gap: 8,
  },
  mediaSubFilterPill: {
    paddingVertical: 5,
    paddingHorizontal: 14,
    borderRadius: 14,
    backgroundColor: '#182229',
    borderWidth: 1,
    borderColor: '#222E35',
  },
  mediaSubFilterPillActive: {
    backgroundColor: '#00A884',
    borderColor: '#00A884',
  },
  mediaSubFilterText: {
    color: '#8696A0',
    fontSize: 12,
    fontWeight: '600',
  },
  mediaSubFilterTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  mediaGridContent: {
    paddingHorizontal: 12,
    paddingBottom: 36,
  },
  mediaGridItem: {
    width: (width - 32) / 3,
    height: (width - 32) / 3,
    padding: 3,
    position: 'relative',
  },
  mediaGridThumb: {
    width: '100%',
    height: '100%',
    borderRadius: 8,
  },
  mediaThumbPlaceholder: {
    width: '100%',
    height: '100%',
    borderRadius: 8,
    backgroundColor: '#182229',
    alignItems: 'center',
    justifyContent: 'center',
  },
  videoOverlayBadge: {
    position: 'absolute',
    bottom: 6,
    left: 6,
    backgroundColor: 'rgba(0,0,0,0.6)',
    borderRadius: 10,
    padding: 3,
  },
  // Status Tab
  statusHeaderNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#182229',
    marginHorizontal: 16,
    padding: 10,
    borderRadius: 10,
    marginBottom: 12,
  },
  statusNoticeText: {
    color: '#8696A0',
    fontSize: 12,
    flex: 1,
  },
  statusGridContent: {
    paddingHorizontal: 12,
    paddingBottom: 36,
  },
  statusCard: {
    width: (width - 36) / 2,
    backgroundColor: '#182229',
    borderRadius: 12,
    margin: 4,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#222E35',
  },
  statusThumbContainer: {
    width: '100%',
    height: 180,
    position: 'relative',
  },
  statusImage: {
    width: '100%',
    height: '100%',
  },
  statusVideoIcon: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: 'rgba(0,0,0,0.65)',
    borderRadius: 12,
    padding: 4,
  },
  statusActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 10,
  },
  statusDateText: {
    color: '#8696A0',
    fontSize: 11,
  },
  saveStatusButton: {
    backgroundColor: '#00A884',
    padding: 6,
    borderRadius: 8,
  },
  // Files Tab
  fileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#182229',
    padding: 14,
    borderRadius: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#222E35',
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
  fileExtText: {
    color: '#FF9900',
    fontSize: 11,
    fontWeight: '800',
  },
  fileInfoCol: {
    flex: 1,
  },
  fileNameText: {
    color: '#E9EDEF',
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 3,
  },
  fileSubText: {
    color: '#8696A0',
    fontSize: 12,
  },
  // Empty State
  emptyContainer: {
    padding: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 40,
  },
  emptyTitle: {
    color: '#E9EDEF',
    fontSize: 17,
    fontWeight: '700',
    marginBottom: 6,
  },
  emptySub: {
    color: '#8696A0',
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 18,
    paddingHorizontal: 20,
  },
  // Modal Full Screen Viewer
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.95)',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 48,
    paddingBottom: 14,
    backgroundColor: '#111B21',
  },
  modalCloseButton: {
    padding: 4,
  },
  modalTitle: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  modalSubTitle: {
    color: '#8696A0',
    fontSize: 12,
  },
  modalShareButton: {
    padding: 4,
  },
  modalBody: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fullScreenImage: {
    width: '100%',
    height: '100%',
  },
  modalFooter: {
    padding: 16,
    backgroundColor: '#111B21',
    alignItems: 'center',
  },
  modalFooterNotice: {
    color: '#8696A0',
    fontSize: 12,
  },
});
