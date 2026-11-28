import React from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { useTheme } from '../../src/theme/ThemeContext';
import { Card } from '../../src/components/Card';
import { Badge } from '../../src/components/Badge';

interface ConversationThread {
  id: string;
  name: string;
  app: string;
  icon: string;
  lastMessage: string;
  totalMessages: number;
  lastTime: string;
}

const MOCK_CONVERSATIONS: ConversationThread[] = [
  {
    id: 'conv-1',
    name: 'Alex Johnson',
    app: 'WhatsApp',
    icon: '💬',
    lastMessage: 'Hey, did you review the project architecture docs?',
    totalMessages: 42,
    lastTime: '10:42 AM',
  },
  {
    id: 'conv-2',
    name: 'RJ DevOps Engineering',
    app: 'Telegram',
    icon: '✈️',
    lastMessage: 'MongoDB compound indexes have been verified...',
    totalMessages: 128,
    lastTime: '09:15 AM',
  },
  {
    id: 'conv-3',
    name: 'Sarah Connor',
    app: 'Instagram',
    icon: '📷',
    lastMessage: 'Sent an attachment: project-preview-v2.png',
    totalMessages: 15,
    lastTime: 'Yesterday',
  },
];

export default function ConversationsScreen() {
  const router = useRouter();
  const { colors } = useTheme();

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <FlatList
        data={MOCK_CONVERSATIONS}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        renderItem={({ item }) => (
          <Card
            variant="outlined"
            onPress={() => router.push('/(tabs)/messages')}
            style={styles.card}
          >
            <View style={styles.row}>
              <View style={[styles.avatar, { backgroundColor: colors.elevatedSurface }]}>
                <Text style={{ fontSize: 20 }}>{item.icon}</Text>
              </View>
              <View style={styles.infoCol}>
                <View style={styles.topRow}>
                  <Text style={[styles.name, { color: colors.primaryText }]}>{item.name}</Text>
                  <Text style={[styles.time, { color: colors.secondaryText }]}>{item.lastTime}</Text>
                </View>
                <Text style={[styles.lastMsg, { color: colors.secondaryText }]} numberOfLines={1}>
                  {item.lastMessage}
                </Text>
                <View style={styles.bottomRow}>
                  <Badge label={item.app} variant="neutral" size="sm" />
                  <Badge label={`${item.totalMessages} Messages`} variant="info" size="sm" />
                </View>
              </View>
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
  listContent: {
    padding: 20,
  },
  card: {
    marginBottom: 10,
    padding: 14,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatar: {
    width: 46,
    height: 46,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoCol: {
    flex: 1,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  name: {
    fontSize: 15,
    fontWeight: '700',
  },
  time: {
    fontSize: 12,
  },
  lastMsg: {
    fontSize: 13,
    marginBottom: 8,
  },
  bottomRow: {
    flexDirection: 'row',
    gap: 6,
  },
});
