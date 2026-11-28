import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { useTheme } from '../../src/theme/ThemeContext';
import { Card } from '../../src/components/Card';
import { Badge } from '../../src/components/Badge';

export default function DashboardScreen() {
  const router = useRouter();
  const { colors, toggleTheme, isDark } = useTheme();

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]} contentContainerStyle={styles.content}>
      {/* Top Welcome Bar */}
      <View style={styles.topBar}>
        <View>
          <Text style={[styles.appTitle, { color: colors.primaryText }]}>RJ MsgRecover</Text>
          <Text style={[styles.appTagline, { color: colors.secondaryText }]}>Your Messages. Preserved.</Text>
        </View>

        <TouchableOpacity
          style={[styles.themeToggle, { backgroundColor: colors.surface, borderColor: colors.cardBorder }]}
          onPress={toggleTheme}
        >
          <Text style={{ fontSize: 16 }}>{isDark ? '🌙' : '☀️'}</Text>
        </TouchableOpacity>
      </View>

      {/* Backup Health Banner */}
      <Card variant="outlined" style={[styles.healthBanner, { borderColor: colors.success + '40' }]}>
        <View style={styles.healthRow}>
          <View style={styles.healthTextCol}>
            <View style={styles.healthTitleRow}>
              <View style={[styles.statusDot, { backgroundColor: colors.success }]} />
              <Text style={[styles.healthTitle, { color: colors.primaryText }]}>Archive System Active</Text>
            </View>
            <Text style={[styles.healthSub, { color: colors.secondaryText }]}>
              Notification listener running. Next cloud sync: On Wi-Fi
            </Text>
          </View>
          <Badge label="HEALTHY" variant="success" size="sm" />
        </View>
      </Card>

      {/* Statistics Grid */}
      <View style={styles.statsGrid}>
        <Card variant="default" style={styles.statCard}>
          <Text style={[styles.statLabel, { color: colors.secondaryText }]}>MESSAGES</Text>
          <Text style={[styles.statValue, { color: colors.primaryText }]}>1,420</Text>
          <Text style={[styles.statSub, { color: colors.success }]}>+28 today</Text>
        </Card>

        <Card variant="default" style={styles.statCard}>
          <Text style={[styles.statLabel, { color: colors.secondaryText }]}>MEDIA FILES</Text>
          <Text style={[styles.statValue, { color: colors.primaryText }]}>84</Text>
          <Text style={[styles.statSub, { color: colors.primaryAccent }]}>Encrypted</Text>
        </Card>

        <Card variant="default" style={styles.statCard}>
          <Text style={[styles.statLabel, { color: colors.secondaryText }]}>PENDING SYNC</Text>
          <Text style={[styles.statValue, { color: colors.warning }]}>3</Text>
          <Text style={[styles.statSub, { color: colors.secondaryText }]}>Queued</Text>
        </Card>

        <Card variant="default" style={styles.statCard}>
          <Text style={[styles.statLabel, { color: colors.secondaryText }]}>LOCAL STORAGE</Text>
          <Text style={[styles.statValue, { color: colors.primaryText }]}>38.4 MB</Text>
          <Text style={[styles.statSub, { color: colors.secondaryText }]}>SQLite AES-GCM</Text>
        </Card>
      </View>

      {/* Quick Navigation Hub */}
      <Text style={[styles.sectionHeading, { color: colors.primaryText }]}>Archive Sections</Text>
      <View style={styles.quickNavRow}>
        <TouchableOpacity
          style={[styles.quickNavBtn, { backgroundColor: colors.surface, borderColor: colors.cardBorder }]}
          onPress={() => router.push('/media/images')}
        >
          <Text style={styles.quickNavIcon}>🖼️</Text>
          <Text style={[styles.quickNavLabel, { color: colors.primaryText }]}>Images</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.quickNavBtn, { backgroundColor: colors.surface, borderColor: colors.cardBorder }]}
          onPress={() => router.push('/media/videos')}
        >
          <Text style={styles.quickNavIcon}>🎬</Text>
          <Text style={[styles.quickNavLabel, { color: colors.primaryText }]}>Videos</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.quickNavBtn, { backgroundColor: colors.surface, borderColor: colors.cardBorder }]}
          onPress={() => router.push('/media/documents')}
        >
          <Text style={styles.quickNavIcon}>📄</Text>
          <Text style={[styles.quickNavLabel, { color: colors.primaryText }]}>Docs</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.quickNavBtn, { backgroundColor: colors.surface, borderColor: colors.cardBorder }]}
          onPress={() => router.push('/media/audio')}
        >
          <Text style={styles.quickNavIcon}>🎵</Text>
          <Text style={[styles.quickNavLabel, { color: colors.primaryText }]}>Audio</Text>
        </TouchableOpacity>
      </View>

      {/* Recent Activity List */}
      <View style={styles.recentHeader}>
        <Text style={[styles.sectionHeading, { color: colors.primaryText }]}>Recent Messages</Text>
        <TouchableOpacity onPress={() => router.push('/(tabs)/messages')}>
          <Text style={[styles.seeAllText, { color: colors.primaryAccent }]}>See All →</Text>
        </TouchableOpacity>
      </View>

      <Card
        variant="outlined"
        onPress={() => router.push('/messages/1')}
        style={styles.messageItem}
      >
        <View style={styles.messageRow}>
          <View style={[styles.appAvatar, { backgroundColor: colors.elevatedSurface }]}>
            <Text style={{ fontSize: 18 }}>💬</Text>
          </View>
          <View style={styles.messageDetails}>
            <View style={styles.senderRow}>
              <Text style={[styles.senderName, { color: colors.primaryText }]}>Alex Johnson</Text>
              <Text style={[styles.messageTime, { color: colors.secondaryText }]}>10:42 AM</Text>
            </View>
            <Text style={[styles.messageSnippet, { color: colors.secondaryText }]} numberOfLines={1}>
              Hey, did you review the project architecture docs?
            </Text>
          </View>
        </View>
      </Card>

      <Card
        variant="outlined"
        onPress={() => router.push('/messages/2')}
        style={styles.messageItem}
      >
        <View style={styles.messageRow}>
          <View style={[styles.appAvatar, { backgroundColor: colors.elevatedSurface }]}>
            <Text style={{ fontSize: 18 }}>✈️</Text>
          </View>
          <View style={styles.messageDetails}>
            <View style={styles.senderRow}>
              <Text style={[styles.senderName, { color: colors.primaryText }]}>Dev Team Group</Text>
              <Text style={[styles.messageTime, { color: colors.secondaryText }]}>Yesterday</Text>
            </View>
            <Text style={[styles.messageSnippet, { color: colors.secondaryText }]} numberOfLines={1}>
              Raj: MongoDB compound indexes have been verified!
            </Text>
          </View>
        </View>
      </Card>

      {/* Active Device Info Card */}
      <Card variant="outlined" style={styles.deviceCard}>
        <View style={styles.deviceRow}>
          <View>
            <Text style={[styles.deviceTitle, { color: colors.primaryText }]}>Authorized Capture Device</Text>
            <Text style={[styles.deviceName, { color: colors.secondaryText }]}>Samsung Galaxy S24 Ultra (Android 14)</Text>
          </View>
          <Badge label="BOUND" variant="info" size="sm" />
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
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  appTitle: {
    fontSize: 24,
    fontWeight: '800',
  },
  appTagline: {
    fontSize: 13,
    marginTop: 2,
  },
  themeToggle: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  healthBanner: {
    marginBottom: 16,
    padding: 14,
  },
  healthRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  healthTextCol: {
    flex: 1,
  },
  healthTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },
  healthTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  healthSub: {
    fontSize: 12,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 20,
  },
  statCard: {
    flexBasis: '47%',
    padding: 16,
    marginVertical: 0,
  },
  statLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  statValue: {
    fontSize: 24,
    fontWeight: '800',
    marginBottom: 4,
  },
  statSub: {
    fontSize: 12,
    fontWeight: '600',
  },
  sectionHeading: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 12,
  },
  quickNavRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 24,
    gap: 8,
  },
  quickNavBtn: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 14,
    borderRadius: 14,
    borderWidth: 1,
  },
  quickNavIcon: {
    fontSize: 22,
    marginBottom: 4,
  },
  quickNavLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  recentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  seeAllText: {
    fontSize: 13,
    fontWeight: '700',
  },
  messageItem: {
    marginBottom: 10,
    padding: 14,
  },
  messageRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  appAvatar: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  messageDetails: {
    flex: 1,
  },
  senderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  senderName: {
    fontSize: 15,
    fontWeight: '700',
  },
  messageTime: {
    fontSize: 12,
  },
  messageSnippet: {
    fontSize: 13,
  },
  deviceCard: {
    marginTop: 10,
    padding: 16,
  },
  deviceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  deviceTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  deviceName: {
    fontSize: 12,
    marginTop: 2,
  },
});
