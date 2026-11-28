import React from 'react';
import { View, Text, StyleSheet, FlatList } from 'react-native';
import { useTheme } from '../../src/theme/ThemeContext';
import { Card } from '../../src/components/Card';
import { Badge } from '../../src/components/Badge';

interface VideoItem {
  id: string;
  filename: string;
  duration: string;
  sender: string;
  sourceApp: string;
  size: string;
  date: string;
}

const MOCK_VIDEOS: VideoItem[] = [
  { id: 'vid-1', filename: 'demo_screen_recording.mp4', duration: '0:45', sender: 'Rajesh Sharma', sourceApp: 'Telegram', size: '12.4 MB', date: 'Today, 09:20 AM' },
  { id: 'vid-2', filename: 'product_walkthrough_short.mp4', duration: '1:12', sender: 'Dev Team', sourceApp: 'WhatsApp', size: '18.7 MB', date: 'Yesterday' },
];

export default function VideosArchiveScreen() {
  const { colors } = useTheme();

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <FlatList
        data={MOCK_VIDEOS}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        renderItem={({ item }) => (
          <Card variant="outlined" style={styles.card}>
            <View style={[styles.thumbnail, { backgroundColor: colors.elevatedSurface }]}>
              <Text style={{ fontSize: 28 }}>🎬</Text>
              <View style={styles.durationBadge}>
                <Text style={styles.durationText}>{item.duration}</Text>
              </View>
            </View>
            <View style={styles.infoCol}>
              <Text style={[styles.filename, { color: colors.primaryText }]} numberOfLines={1}>
                {item.filename}
              </Text>
              <Text style={[styles.senderText, { color: colors.secondaryText }]}>
                From: {item.sender} ({item.sourceApp})
              </Text>
              <View style={styles.metaRow}>
                <Text style={[styles.metaText, { color: colors.secondaryText }]}>
                  {item.size} • {item.date}
                </Text>
                <Badge label="AES-256 ENCRYPTED" variant="info" size="sm" />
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
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 14,
    marginBottom: 10,
  },
  thumbnail: {
    width: 68,
    height: 68,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  durationBadge: {
    position: 'absolute',
    bottom: 4,
    right: 4,
    backgroundColor: '#00000099',
    paddingHorizontal: 4,
    paddingVertical: 1,
    borderRadius: 4,
  },
  durationText: {
    color: '#FFF',
    fontSize: 10,
    fontWeight: '700',
  },
  infoCol: {
    flex: 1,
  },
  filename: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 2,
  },
  senderText: {
    fontSize: 12,
    marginBottom: 6,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  metaText: {
    fontSize: 11,
  },
});
