import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, TextInput, Image } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../src/theme/ThemeContext';
import { Card } from '../../src/components/Card';
import { Badge } from '../../src/components/Badge';
import { MessageRepository, LocalMessage } from '../../src/repositories/MessageRepository';
import { NotificationService } from '../../src/services/NotificationService';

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

  const [selectedApp, setSelectedApp] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [messages, setMessages] = useState<LocalMessage[]>([]);
  const [loading, setLoading] = useState(true);

  const loadMessages = useCallback(async () => {
    try {
      const data = await MessageRepository.getAll({
        sourcePackage: selectedApp === 'All' ? undefined : selectedApp.toLowerCase(),
        searchQuery: searchQuery || undefined,
      });
      setMessages(data);
    } catch (e) {
      console.warn('Error loading messages:', e);
    } finally {
      setLoading(false);
    }
  }, [selectedApp, searchQuery]);

  useEffect(() => {
    loadMessages();

    // Subscribe to live notification arrivals
    const unsubscribe = NotificationService.subscribe(() => {
      loadMessages();
    });

    return () => {
      unsubscribe();
    };
  }, [loadMessages]);

  const getAppStyle = (pkg: string) => {
    if (pkg.includes('whatsapp')) return { name: 'logo-whatsapp' as const, color: '#25D366' };
    if (pkg.includes('snapchat')) return { name: 'chatbubbles' as const, color: '#FFFC00' };
    if (pkg.includes('telegram')) return { name: 'paper-plane' as const, color: '#0088cc' };
    if (pkg.includes('instagram')) return { name: 'logo-instagram' as const, color: '#E1306C' };
    if (pkg.includes('messenger')) return { name: 'chatbubble-ellipses' as const, color: '#0084FF' };
    if (pkg.includes('messaging') || pkg.includes('sms')) return { name: 'chatbox-ellipses' as const, color: '#9C27B0' };
    return { name: 'chatbubble' as const, color: colors.primaryAccent };
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Search Header */}
      <View style={styles.searchBarContainer}>
        <View style={[styles.searchInputWrapper, { backgroundColor: colors.surface, borderColor: colors.cardBorder }]}>
          <Ionicons name="search-outline" size={18} color={colors.secondaryText} style={{ marginRight: 8 }} />
          <TextInput
            placeholder="Search by sender or message text..."
            placeholderTextColor={colors.secondaryText}
            value={searchQuery}
            onChangeText={setSearchQuery}
            style={[styles.searchInput, { color: colors.primaryText }]}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
              <Ionicons name="close-circle" size={18} color={colors.secondaryText} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* App Filter Pills */}
      <View style={styles.filtersWrapper}>
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={FILTER_APPS}
          keyExtractor={(item) => item.label}
          contentContainerStyle={styles.filtersList}
          renderItem={({ item }) => {
            const isSelected = item.key === selectedApp;
            return (
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => setSelectedApp(item.key)}
                style={[
                  styles.filterPill,
                  {
                    backgroundColor: isSelected ? colors.primaryAccent : colors.surface,
                    borderColor: isSelected ? colors.primaryAccent : colors.cardBorder,
                  },
                ]}
              >
                <Ionicons
                  name={item.icon}
                  size={14}
                  color={isSelected ? '#FFFFFF' : item.color || colors.secondaryText}
                  style={{ marginRight: 6 }}
                />
                <Text
                  style={[
                    styles.filterText,
                    { color: isSelected ? '#FFFFFF' : colors.primaryText },
                  ]}
                >
                  {item.label}
                </Text>
              </TouchableOpacity>
            );
          }}
        />
      </View>

      {/* Messages List from Local SQLite */}
      <FlatList
        data={messages}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          !loading ? (
            <Card variant="outlined" style={styles.emptyContainer}>
              <Ionicons name="chatbubbles-outline" size={48} color={colors.secondaryText} style={{ marginBottom: 12 }} />
              <Text style={[styles.emptyTitle, { color: colors.primaryText }]}>No Messages Found</Text>
              <Text style={[styles.emptySub, { color: colors.secondaryText }]}>
                {searchQuery
                  ? 'No messages matched your search query.'
                  : 'Notifications will appear here as soon as incoming messages arrive from WhatsApp, Telegram or SMS.'}
              </Text>
            </Card>
          ) : null
        }
        renderItem={({ item }) => {
          const dateStr = new Date(item.receivedAt).toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
          });
          const appMeta = getAppStyle(item.sourcePackage);
          const isDeleted = item.deletionStatus.includes('cancelled') || item.deletionStatus.includes('dismissed');

          return (
            <Card
              variant="outlined"
              onPress={() => router.push(`/messages/${item.id}`)}
              style={styles.messageCard}
            >
              <View style={styles.cardHeader}>
                <View style={styles.senderInfo}>
                  <View style={[styles.appAvatar, { backgroundColor: appMeta.color + '15' }]}>
                    <Ionicons name={appMeta.name} size={20} color={appMeta.color} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.senderName, { color: colors.primaryText }]}>
                      {item.senderName}
                    </Text>
                    {item.conversationTitle && (
                      <Text style={[styles.groupTitle, { color: colors.secondaryText }]}>
                        in {item.conversationTitle}
                      </Text>
                    )}
                  </View>
                </View>

                <View style={styles.metaCol}>
                  <Text style={[styles.timeText, { color: colors.secondaryText }]}>{dateStr}</Text>
                  {isDeleted && (
                    <Badge label="DELETED" variant="danger" size="sm" style={{ marginTop: 4 }} />
                  )}
                </View>
              </View>

              <Text style={[styles.messageBody, { color: colors.secondaryText }]} numberOfLines={2}>
                {item.messageText || '(Empty content)'}
              </Text>

              {item.attachmentUri && (
                <View style={styles.imagePreviewContainer}>
                  <Image
                    source={{ uri: item.attachmentUri }}
                    style={styles.imagePreview}
                    resizeMode="cover"
                  />
                  <View style={styles.imagePreviewOverlay}>
                    <Ionicons name="image" size={13} color="#FFFFFF" />
                    <Text style={styles.imageOverlayText}>Photo Preserved</Text>
                  </View>
                </View>
              )}

              <View style={styles.cardFooter}>
                <Badge label={item.sourceAppName} variant="neutral" size="sm" />
                <Badge
                  label={item.backupStatus === 'synced' ? 'ATLAS SYNCED' : 'LOCAL SECURE'}
                  variant={item.backupStatus === 'synced' ? 'success' : 'info'}
                  size="sm"
                />
              </View>
            </Card>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  searchBarContainer: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 8,
  },
  searchInputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
  },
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
    paddingVertical: 7,
    paddingHorizontal: 14,
    borderRadius: 20,
    borderWidth: 1,
  },
  filterText: {
    fontSize: 12,
    fontWeight: '700',
  },
  listContent: {
    padding: 16,
    paddingBottom: 32,
  },
  messageCard: {
    marginBottom: 12,
    padding: 14,
    borderRadius: 14,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  senderInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  appAvatar: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  senderName: {
    fontSize: 15,
    fontWeight: '700',
  },
  groupTitle: {
    fontSize: 12,
    marginTop: 2,
  },
  metaCol: {
    alignItems: 'flex-end',
    marginLeft: 8,
  },
  timeText: {
    fontSize: 12,
  },
  messageBody: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 12,
  },
  imagePreviewContainer: {
    marginBottom: 12,
    borderRadius: 10,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: '#00000030',
  },
  imagePreview: {
    width: '100%',
    height: 180,
    borderRadius: 10,
  },
  imagePreviewOverlay: {
    position: 'absolute',
    bottom: 8,
    left: 8,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: 6,
    gap: 4,
  },
  imageOverlayText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '600',
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#FFFFFF08',
    paddingTop: 8,
  },
  emptyContainer: {
    padding: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    marginTop: 20,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 6,
  },
  emptySub: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 18,
    paddingHorizontal: 16,
  },
});
