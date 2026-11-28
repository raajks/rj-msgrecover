import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, TextInput } from 'react-native';
import { useRouter } from 'expo-router';
import { useTheme } from '../../src/theme/ThemeContext';
import { Card } from '../../src/components/Card';
import { Badge } from '../../src/components/Badge';
import { MessageRepository, LocalMessage } from '../../src/repositories/MessageRepository';
import { NotificationService } from '../../src/services/NotificationService';

const FILTER_APPS = ['All', 'WhatsApp', 'Telegram', 'Messenger', 'Instagram', 'Messages'];

export default function MessagesListScreen() {
  const router = useRouter();
  const { colors } = useTheme();

  const [selectedApp, setSelectedApp] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [messages, setMessages] = useState<LocalMessage[]>([]);
  const [loading, setLoading] = useState(true);

  const loadMessages = async () => {
    try {
      const data = await MessageRepository.getAll({
        sourcePackage: selectedApp === 'All' ? undefined : selectedApp,
        searchQuery: searchQuery || undefined,
      });

      // Provide default fallback items if database is freshly initialized
      if (data.length === 0 && !searchQuery && selectedApp === 'All') {
        const sampleEvent = {
          eventId: 'sample-welcome-1',
          sourcePackage: 'com.whatsapp',
          sourceAppName: 'WhatsApp',
          senderName: 'RJ MsgRecover Team',
          messageText: 'Welcome! Incoming notifications from your enabled messaging apps will be preserved here.',
          messageType: 'text' as const,
          receivedAt: Date.now(),
          capturedAt: Date.now(),
          deletionStatus: 'active' as const,
          isGroupConversation: false,
          captureCompleteness: 'full' as const,
        };
        await MessageRepository.save(sampleEvent);
        const refreshed = await MessageRepository.getAll();
        setMessages(refreshed);
      } else {
        setMessages(data);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMessages();

    // Subscribe to live notification arrivals
    const unsubscribe = NotificationService.subscribe(() => {
      loadMessages();
    });

    return () => {
      unsubscribe();
    };
  }, [selectedApp, searchQuery]);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Search Header */}
      <View style={styles.searchBarContainer}>
        <View style={[styles.searchInputWrapper, { backgroundColor: colors.surface, borderColor: colors.cardBorder }]}>
          <Text style={{ fontSize: 16, marginRight: 8 }}>🔍</Text>
          <TextInput
            placeholder="Search by sender or message text..."
            placeholderTextColor={colors.secondaryText}
            value={searchQuery}
            onChangeText={setSearchQuery}
            style={[styles.searchInput, { color: colors.primaryText }]}
          />
        </View>
      </View>

      {/* App Filter Pills */}
      <View style={styles.filtersWrapper}>
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={FILTER_APPS}
          keyExtractor={(item) => item}
          contentContainerStyle={styles.filtersList}
          renderItem={({ item }) => {
            const isSelected = item === selectedApp;
            return (
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => setSelectedApp(item)}
                style={[
                  styles.filterPill,
                  {
                    backgroundColor: isSelected ? colors.primaryAccent : colors.surface,
                    borderColor: isSelected ? colors.primaryAccent : colors.cardBorder,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.filterText,
                    { color: isSelected ? '#FFFFFF' : colors.primaryText },
                  ]}
                >
                  {item}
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
        renderItem={({ item }) => {
          const dateStr = new Date(item.receivedAt).toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
          });

          return (
            <Card
              variant="outlined"
              onPress={() => router.push(`/messages/${item.id}`)}
              style={styles.messageCard}
            >
              <View style={styles.cardHeader}>
                <View style={styles.senderInfo}>
                  <View style={[styles.appAvatar, { backgroundColor: colors.elevatedSurface }]}>
                    <Text style={{ fontSize: 18 }}>
                      {item.sourcePackage.includes('whatsapp') ? '💬' : item.sourcePackage.includes('telegram') ? '✈️' : '✉️'}
                    </Text>
                  </View>
                  <View>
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
                  {item.deletionStatus.includes('dismissed') && (
                    <Badge label="SHADE DISMISSED" variant="warning" size="sm" style={{ marginTop: 4 }} />
                  )}
                </View>
              </View>

              <Text style={[styles.messageBody, { color: colors.secondaryText }]} numberOfLines={2}>
                {item.messageText || '(Empty content)'}
              </Text>

              <View style={styles.cardFooter}>
                <Badge label={item.sourceAppName} variant="neutral" size="sm" />
                <Badge
                  label={item.backupStatus === 'synced' ? 'CLOUD BACKED' : 'OFFLINE STORED'}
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
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 8,
  },
  searchInputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
    height: 48,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
  },
  filtersWrapper: {
    paddingBottom: 10,
  },
  filtersList: {
    paddingHorizontal: 20,
    gap: 8,
  },
  filterPill: {
    paddingVertical: 7,
    paddingHorizontal: 16,
    borderRadius: 20,
    borderWidth: 1,
  },
  filterText: {
    fontSize: 13,
    fontWeight: '600',
  },
  listContent: {
    paddingHorizontal: 20,
    paddingBottom: 30,
  },
  messageCard: {
    marginBottom: 10,
    padding: 16,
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
    gap: 12,
    flex: 1,
  },
  appAvatar: {
    width: 42,
    height: 42,
    borderRadius: 12,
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
  },
  timeText: {
    fontSize: 12,
  },
  messageBody: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 12,
  },
  cardFooter: {
    flexDirection: 'row',
    gap: 8,
  },
});
