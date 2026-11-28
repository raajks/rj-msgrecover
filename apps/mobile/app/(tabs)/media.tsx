import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { useTheme } from '../../src/theme/ThemeContext';
import { Card } from '../../src/components/Card';
import { Badge } from '../../src/components/Badge';

export default function MediaHubScreen() {
  const router = useRouter();
  const { colors } = useTheme();

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.primaryText }]}>Media Archive</Text>
        <Text style={[styles.subtitle, { color: colors.secondaryText }]}>
          Legitimately accessible attachments preserved with encryption
        </Text>
      </View>

      <Card
        variant="outlined"
        onPress={() => router.push('/media/images')}
        style={styles.categoryCard}
      >
        <View style={styles.cardRow}>
          <View style={[styles.iconBox, { backgroundColor: colors.elevatedSurface }]}>
            <Text style={{ fontSize: 26 }}>🖼️</Text>
          </View>
          <View style={styles.textCol}>
            <Text style={[styles.categoryTitle, { color: colors.primaryText }]}>Images</Text>
            <Text style={[styles.categorySub, { color: colors.secondaryText }]}>JPG, PNG, WebP attachments</Text>
          </View>
          <Badge label="48 Files" variant="info" size="sm" />
        </View>
      </Card>

      <Card
        variant="outlined"
        onPress={() => router.push('/media/videos')}
        style={styles.categoryCard}
      >
        <View style={styles.cardRow}>
          <View style={[styles.iconBox, { backgroundColor: colors.elevatedSurface }]}>
            <Text style={{ fontSize: 26 }}>🎬</Text>
          </View>
          <View style={styles.textCol}>
            <Text style={[styles.categoryTitle, { color: colors.primaryText }]}>Videos</Text>
            <Text style={[styles.categorySub, { color: colors.secondaryText }]}>MP4, WebM accessible clips</Text>
          </View>
          <Badge label="12 Files" variant="info" size="sm" />
        </View>
      </Card>

      <Card
        variant="outlined"
        onPress={() => router.push('/media/documents')}
        style={styles.categoryCard}
      >
        <View style={styles.cardRow}>
          <View style={[styles.iconBox, { backgroundColor: colors.elevatedSurface }]}>
            <Text style={{ fontSize: 26 }}>📄</Text>
          </View>
          <View style={styles.textCol}>
            <Text style={[styles.categoryTitle, { color: colors.primaryText }]}>Documents</Text>
            <Text style={[styles.categorySub, { color: colors.secondaryText }]}>PDF, DOCX, XLSX shared files</Text>
          </View>
          <Badge label="16 Files" variant="info" size="sm" />
        </View>
      </Card>

      <Card
        variant="outlined"
        onPress={() => router.push('/media/audio')}
        style={styles.categoryCard}
      >
        <View style={styles.cardRow}>
          <View style={[styles.iconBox, { backgroundColor: colors.elevatedSurface }]}>
            <Text style={{ fontSize: 26 }}>🎵</Text>
          </View>
          <View style={styles.textCol}>
            <Text style={[styles.categoryTitle, { color: colors.primaryText }]}>Audio & Voice Notes</Text>
            <Text style={[styles.categorySub, { color: colors.secondaryText }]}>MP3, AAC, OGG audio clips</Text>
          </View>
          <Badge label="8 Files" variant="info" size="sm" />
        </View>
      </Card>

      <Card variant="outlined" style={[styles.disclaimerCard, { borderColor: colors.cardBorder }]}>
        <Text style={[styles.disclaimerTitle, { color: colors.primaryAccent }]}>
          ℹ️ Media Accessibility Notice
        </Text>
        <Text style={[styles.disclaimerText, { color: colors.secondaryText }]}>
          Notification media attachments are only archived when legitimately exposed through standard Android public storage or sharing providers. Files deleted from the sender device before local storage access cannot be retrieved.
        </Text>
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  header: {
    marginBottom: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
  },
  subtitle: {
    fontSize: 13,
    marginTop: 4,
    lineHeight: 18,
  },
  categoryCard: {
    marginBottom: 12,
    padding: 16,
  },
  cardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  iconBox: {
    width: 52,
    height: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textCol: {
    flex: 1,
  },
  categoryTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  categorySub: {
    fontSize: 12,
    marginTop: 2,
  },
  disclaimerCard: {
    marginTop: 16,
    padding: 16,
  },
  disclaimerTitle: {
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 6,
  },
  disclaimerText: {
    fontSize: 12,
    lineHeight: 18,
  },
});
