import React from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity } from 'react-native';
import { useTheme } from '../../src/theme/ThemeContext';
import { Card } from '../../src/components/Card';
import { Badge } from '../../src/components/Badge';

interface ImageItem {
  id: string;
  filename: string;
  sender: string;
  sourceApp: string;
  size: string;
  date: string;
  isBackedUp: boolean;
}

const MOCK_IMAGES: ImageItem[] = [
  { id: 'img-1', filename: 'architecture_diagram_v1.png', sender: 'Alex Johnson', sourceApp: 'WhatsApp', size: '2.4 MB', date: 'Today, 10:45 AM', isBackedUp: true },
  { id: 'img-2', filename: 'invoice_receipt_104.jpg', sender: 'Finance Department', sourceApp: 'Telegram', size: '1.1 MB', date: 'Yesterday', isBackedUp: true },
  { id: 'img-3', filename: 'team_meeting_snapshot.webp', sender: 'Sarah Connor', sourceApp: 'Instagram', size: '850 KB', date: '26 Nov 2026', isBackedUp: false },
  { id: 'img-4', filename: 'profile_avatar_update.png', sender: 'David Miller', sourceApp: 'Messenger', size: '420 KB', date: '25 Nov 2026', isBackedUp: true },
];

export default function ImagesArchiveScreen() {
  const { colors } = useTheme();

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <FlatList
        data={MOCK_IMAGES}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        renderItem={({ item }) => (
          <Card variant="outlined" style={styles.card}>
            <View style={[styles.thumbnail, { backgroundColor: colors.elevatedSurface }]}>
              <Text style={{ fontSize: 32 }}>🖼️</Text>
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
                <Badge
                  label={item.isBackedUp ? 'CLOUD BACKED' : 'LOCAL ONLY'}
                  variant={item.isBackedUp ? 'success' : 'warning'}
                  size="sm"
                />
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
    width: 60,
    height: 60,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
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
