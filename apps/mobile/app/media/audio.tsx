import React from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity } from 'react-native';
import { useTheme } from '../../src/theme/ThemeContext';
import { Card } from '../../src/components/Card';
import { Badge } from '../../src/components/Badge';

interface AudioItem {
  id: string;
  title: string;
  duration: string;
  sender: string;
  sourceApp: string;
  size: string;
  date: string;
}

const MOCK_AUDIO: AudioItem[] = [
  { id: 'aud-1', title: 'Voice Note #142', duration: '0:32', sender: 'Alex Johnson', sourceApp: 'WhatsApp', size: '210 KB', date: 'Today, 10:48 AM' },
  { id: 'aud-2', title: 'Audio Call Summary Recording', duration: '2:15', sender: 'DevOps Team', sourceApp: 'Telegram', size: '1.4 MB', date: 'Yesterday' },
];

export default function AudioArchiveScreen() {
  const { colors } = useTheme();

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <FlatList
        data={MOCK_AUDIO}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        renderItem={({ item }) => (
          <Card variant="outlined" style={styles.card}>
            <TouchableOpacity style={[styles.playButton, { backgroundColor: colors.primaryAccent }]}>
              <Text style={styles.playIcon}>▶</Text>
            </TouchableOpacity>

            <View style={styles.infoCol}>
              <Text style={[styles.title, { color: colors.primaryText }]}>{item.title}</Text>
              <Text style={[styles.senderText, { color: colors.secondaryText }]}>
                {item.sender} ({item.sourceApp})
              </Text>
              <View style={styles.metaRow}>
                <Text style={[styles.metaText, { color: colors.secondaryText }]}>
                  {item.duration} • {item.size} • {item.date}
                </Text>
                <Badge label="VOICE ARCHIVE" variant="info" size="sm" />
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
  playButton: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playIcon: {
    color: '#FFF',
    fontSize: 14,
    marginLeft: 3,
  },
  infoCol: {
    flex: 1,
  },
  title: {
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
