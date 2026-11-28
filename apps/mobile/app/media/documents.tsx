import React from 'react';
import { View, Text, StyleSheet, FlatList } from 'react-native';
import { useTheme } from '../../src/theme/ThemeContext';
import { Card } from '../../src/components/Card';
import { Badge } from '../../src/components/Badge';

interface DocItem {
  id: string;
  name: string;
  extension: string;
  sender: string;
  sourceApp: string;
  size: string;
  date: string;
}

const MOCK_DOCS: DocItem[] = [
  { id: 'doc-1', name: 'Database_Schema_Migration_v2.pdf', extension: 'PDF', sender: 'DevOps Lead', sourceApp: 'Telegram', size: '1.8 MB', date: 'Today, 11:00 AM' },
  { id: 'doc-2', name: 'Sprint_24_Task_Checklist.docx', extension: 'DOCX', sender: 'Project Manager', sourceApp: 'WhatsApp', size: '420 KB', date: 'Yesterday' },
  { id: 'doc-3', name: 'Q4_Cloud_Expenditure.xlsx', extension: 'XLSX', sender: 'Finance Bot', sourceApp: 'Telegram', size: '890 KB', date: '26 Nov 2026' },
];

export default function DocumentsArchiveScreen() {
  const { colors } = useTheme();

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <FlatList
        data={MOCK_DOCS}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        renderItem={({ item }) => (
          <Card variant="outlined" style={styles.card}>
            <View style={[styles.docIconBox, { backgroundColor: colors.elevatedSurface }]}>
              <Text style={{ fontSize: 24 }}>📄</Text>
              <Text style={[styles.extText, { color: colors.primaryAccent }]}>{item.extension}</Text>
            </View>
            <View style={styles.infoCol}>
              <Text style={[styles.name, { color: colors.primaryText }]} numberOfLines={1}>
                {item.name}
              </Text>
              <Text style={[styles.senderText, { color: colors.secondaryText }]}>
                {item.sender} • {item.sourceApp}
              </Text>
              <View style={styles.metaRow}>
                <Text style={[styles.metaText, { color: colors.secondaryText }]}>
                  {item.size} • {item.date}
                </Text>
                <Badge label="OFFLINE AVAILABLE" variant="neutral" size="sm" />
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
  docIconBox: {
    width: 54,
    height: 54,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  extText: {
    fontSize: 9,
    fontWeight: '800',
    marginTop: 2,
  },
  infoCol: {
    flex: 1,
  },
  name: {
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
