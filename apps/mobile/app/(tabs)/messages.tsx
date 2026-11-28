import React, { useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, TextInput } from 'react-native';
import { useRouter } from 'expo-router';
import { useTheme } from '../../src/theme/ThemeContext';
import { Card } from '../../src/components/Card';
import { Badge } from '../../src/components/Badge';

interface MockMessage {
  id: string;
  senderName: string;
  sourceApp: string;
  sourcePackage: string;
  icon: string;
  messageText: string;
  time: string;
  isGroup: boolean;
  groupTitle?: string;
  isDismissed: boolean;
  hasAttachment: boolean;
}

const MOCK_MESSAGES: MockMessage[] = [
  {
    id: '1',
    senderName: 'Alex Johnson',
    sourceApp: 'WhatsApp',
    sourcePackage: 'com.whatsapp',
    icon: '💬',
    messageText: 'Hey, did you review the project architecture docs? We need to finalize the indexes.',
    time: '10:42 AM',
    isGroup: false,
    isDismissed: false,
    hasAttachment: false,
  },
  {
    id: '2',
    senderName: 'Rajesh Sharma',
    sourceApp: 'Telegram',
    sourcePackage: 'org.telegram.messenger',
    icon: '✈️',
    messageText: 'MongoDB compound indexes have been verified and applied to production clusters.',
    time: '09:15 AM',
    isGroup: true,
    groupTitle: 'RJ DevOps Engineering',
    isDismissed: true,
    hasAttachment: false,
  },
  {
    id: '3',
    senderName: 'Sarah Connor',
    sourceApp: 'Instagram',
    sourcePackage: 'com.instagram.android',
    icon: '📷',
    messageText: 'Sent an attachment: project-preview-v2.png',
    time: 'Yesterday',
    isGroup: false,
    isDismissed: false,
    hasAttachment: true,
  },
  {
    id: '4',
    senderName: 'David Miller',
    sourceApp: 'Messenger',
    sourcePackage: 'com.facebook.orca',
    icon: '⚡',
    messageText: 'Can you join the quick sync on Google Meet in 5 mins?',
    time: 'Yesterday',
    isGroup: false,
    isDismissed: false,
    hasAttachment: false,
  },
];

const FILTER_APPS = ['All', 'WhatsApp', 'Telegram', 'Messenger', 'Instagram'];

export default function MessagesListScreen() {
  const router = useRouter();
  const { colors } = useTheme();

  const [selectedApp, setSelectedApp] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredMessages = MOCK_MESSAGES.filter((msg) => {
    const matchesApp = selectedApp === 'All' || msg.sourceApp === selectedApp;
    const matchesSearch =
      msg.senderName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      msg.messageText.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesApp && matchesSearch;
  });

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

      {/* Messages List */}
      <FlatList
        data={filteredMessages}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        renderItem={({ item }) => (
          <Card
            variant="outlined"
            onPress={() => router.push(`/messages/${item.id}`)}
            style={styles.messageCard}
          >
            <View style={styles.cardHeader}>
              <View style={styles.senderInfo}>
                <View style={[styles.appAvatar, { backgroundColor: colors.elevatedSurface }]}>
                  <Text style={{ fontSize: 18 }}>{item.icon}</Text>
                </View>
                <View>
                  <Text style={[styles.senderName, { color: colors.primaryText }]}>
                    {item.senderName}
                  </Text>
                  {item.groupTitle && (
                    <Text style={[styles.groupTitle, { color: colors.secondaryText }]}>
                      in {item.groupTitle}
                    </Text>
                  )}
                </View>
              </View>

              <View style={styles.metaCol}>
                <Text style={[styles.timeText, { color: colors.secondaryText }]}>{item.time}</Text>
                {item.isDismissed && (
                  <Badge label="SHADE DISMISSED" variant="warning" size="sm" style={{ marginTop: 4 }} />
                )}
              </View>
            </View>

            <Text style={[styles.messageBody, { color: colors.secondaryText }]} numberOfLines={2}>
              {item.messageText}
            </Text>

            <View style={styles.cardFooter}>
              <Badge label={item.sourceApp} variant="neutral" size="sm" />
              {item.hasAttachment && (
                <Badge label="📎 Attachment" variant="info" size="sm" />
              )}
            </View>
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
