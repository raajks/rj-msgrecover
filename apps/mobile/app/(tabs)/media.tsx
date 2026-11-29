import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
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
          Legitimately accessible attachments preserved with AES-256 encryption
        </Text>
      </View>

      <Card
        variant="outlined"
        onPress={() => router.push('/media/images')}
        style={styles.categoryCard}
      >
        <View style={styles.cardRow}>
          <View style={[styles.iconBox, { backgroundColor: colors.primaryAccent + '15' }]}>
            <Ionicons name="images" size={24} color={colors.primaryAccent} />
          </View>
          <View style={styles.textCol}>
            <Text style={[styles.categoryTitle, { color: colors.primaryText }]}>Images</Text>
            <Text style={[styles.categorySub, { color: colors.secondaryText }]}>JPG, PNG, WebP attachments</Text>
          </View>
          <Badge label="Encrypted" variant="info" size="sm" />
        </View>
      </Card>

      <Card
        variant="outlined"
        onPress={() => router.push('/media/videos')}
        style={styles.categoryCard}
      >
        <View style={styles.cardRow}>
          <View style={[styles.iconBox, { backgroundColor: '#00D2FF15' }]}>
            <Ionicons name="videocam" size={24} color="#00D2FF" />
          </View>
          <View style={styles.textCol}>
            <Text style={[styles.categoryTitle, { color: colors.primaryText }]}>Videos</Text>
            <Text style={[styles.categorySub, { color: colors.secondaryText }]}>MP4, WebM accessible clips</Text>
          </View>
          <Badge label="Vault" variant="info" size="sm" />
        </View>
      </Card>

      <Card
        variant="outlined"
        onPress={() => router.push('/media/documents')}
        style={styles.categoryCard}
      >
        <View style={styles.cardRow}>
          <View style={[styles.iconBox, { backgroundColor: '#FF990015' }]}>
            <Ionicons name="document-text" size={24} color="#FF9900" />
          </View>
          <View style={styles.textCol}>
            <Text style={[styles.categoryTitle, { color: colors.primaryText }]}>Documents</Text>
            <Text style={[styles.categorySub, { color: colors.secondaryText }]}>PDF, DOCX, XLSX shared files</Text>
          </View>
          <Badge label="Protected" variant="info" size="sm" />
        </View>
      </Card>

      <Card
        variant="outlined"
        onPress={() => router.push('/media/audio')}
        style={styles.categoryCard}
      >
        <View style={styles.cardRow}>
          <View style={[styles.iconBox, { backgroundColor: '#00E67615' }]}>
            <Ionicons name="musical-notes" size={24} color="#00E676" />
          </View>
          <View style={styles.textCol}>
            <Text style={[styles.categoryTitle, { color: colors.primaryText }]}>Voice Notes & Audio</Text>
            <Text style={[styles.categorySub, { color: colors.secondaryText }]}>WhatsApp audio, voice notes</Text>
          </View>
          <Badge label="Audio" variant="info" size="sm" />
        </View>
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
    fontSize: 22,
    fontWeight: '800',
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 13,
    lineHeight: 18,
  },
  categoryCard: {
    marginBottom: 12,
    padding: 16,
    borderRadius: 14,
  },
  cardRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconBox: {
    width: 48,
    height: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  textCol: {
    flex: 1,
  },
  categoryTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 4,
  },
  categorySub: {
    fontSize: 12,
  },
});
