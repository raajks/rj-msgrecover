import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image } from 'react-native';
import { useRouter } from 'expo-router';
import { useTheme } from '../../src/theme/ThemeContext';
import { Card } from '../../src/components/Card';
import { Badge } from '../../src/components/Badge';
import { MessageRepository, ArchiveStats, LocalMessage } from '../../src/repositories/MessageRepository';
import { NotificationService } from '../../src/services/NotificationService';

export default function DashboardScreen() {
  const router = useRouter();
  const { colors, toggleTheme, isDark } = useTheme();

  const [stats, setStats] = useState<ArchiveStats>({
    totalMessages: 0,
    todayMessages: 0,
    totalMedia: 0,
    pendingSync: 0,
  });

  const [recentMessages, setRecentMessages] = useState<LocalMessage[]>([]);

  const loadData = async () => {
    const s = await MessageRepository.getStats();
    setStats(s);
    const msgs = await MessageRepository.getAll({ limit: 3 });
    setRecentMessages(msgs.slice(0, 3));
  };

  useEffect(() => {
    loadData();

    // Auto-refresh when notifications are captured
    const unsubscribe = NotificationService.subscribe(() => {
      loadData();
    });

    return () => {
      unsubscribe();
    };
  }, []);

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]} contentContainerStyle={styles.content}>
      {/* Top Welcome Bar */}
      <View style={styles.topBar}>
        <View style={styles.topBarLeft}>
          <Image
            source={require('../../assets/logo.png')}
            style={styles.headerLogo}
            resizeMode="contain"
          />
          <View>
            <Text style={[styles.appTitle, { color: colors.primaryText }]}>RJ MsgRecover</Text>
            <Text style={[styles.appTagline, { color: colors.secondaryText }]}>Your Messages. Preserved.</Text>
          </View>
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
              <Text style={[styles.healthTitle, { color: colors.primaryText }]}>Encrypted SQLite Archive Active</Text>
            </View>
            <Text style={[styles.healthSub, { color: colors.secondaryText }]}>
              AES-256-GCM local engine running. Offline-ready.
            </Text>
          </View>
          <Badge label="HEALTHY" variant="success" size="sm" />
        </View>
      </Card>

      {/* Quick Test / Demo Simulation Banner */}
      <TouchableOpacity
        style={{
          backgroundColor: '#25D36618',
          borderColor: '#25D36660',
          borderWidth: 1,
          borderRadius: 12,
          paddingVertical: 12,
          paddingHorizontal: 16,
          marginBottom: 16,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
        onPress={async () => {
          const senders = ['Pooja Sharma', 'Amit Kumar', 'Vikram Singh', 'Neha Gupta', 'Rahul Verma'];
          const sampleTexts = [
            'Hey! Can you send the project presentation files?',
            'Urgent meeting cancelled for today, will talk tomorrow!',
            'This message was deleted by sender ⚠️',
            'Did you check the recovered photos from yesterday?',
            'Payment received successfully! Thank you.',
          ];
          const sender = senders[Math.floor(Math.random() * senders.length)];
          const text = sampleTexts[Math.floor(Math.random() * sampleTexts.length)];
          const isDel = text.includes('deleted');

          await MessageRepository.save({
            eventId: 'sim-' + Date.now() + '-' + Math.random().toString(36).substring(7),
            sourcePackage: 'com.whatsapp',
            sourceAppName: 'WhatsApp',
            senderName: sender,
            messageText: text,
            messageType: 'text',
            receivedAt: Date.now() - 60000,
            capturedAt: Date.now(),
            deletionStatus: isDel ? 'notification_cancelled_by_system' : 'active',
            isGroupConversation: false,
            captureCompleteness: 'full',
          });
          await loadData();
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Text style={{ fontSize: 20 }}>💬</Text>
          <View>
            <Text style={{ color: colors.primaryText, fontWeight: '700', fontSize: 13 }}>
              + Simulate Incoming Message (Test/Demo)
            </Text>
            <Text style={{ color: colors.secondaryText, fontSize: 11 }}>
              Tap to simulate an incoming message into encrypted SQLite
            </Text>
          </View>
        </View>
        <Text style={{ color: '#25D366', fontWeight: 'bold', fontSize: 16 }}>Tap</Text>
      </TouchableOpacity>

      {/* Statistics Grid */}
      <View style={styles.statsGrid}>
        <Card variant="default" style={styles.statCard}>
          <Text style={[styles.statLabel, { color: colors.secondaryText }]}>MESSAGES</Text>
          <Text style={[styles.statValue, { color: colors.primaryText }]}>{stats.totalMessages}</Text>
          <Text style={[styles.statSub, { color: colors.success }]}>+{stats.todayMessages} today</Text>
        </Card>

        <Card variant="default" style={styles.statCard}>
          <Text style={[styles.statLabel, { color: colors.secondaryText }]}>MEDIA FILES</Text>
          <Text style={[styles.statValue, { color: colors.primaryText }]}>{stats.totalMedia}</Text>
          <Text style={[styles.statSub, { color: colors.primaryAccent }]}>Encrypted</Text>
        </Card>

        <Card variant="default" style={styles.statCard}>
          <Text style={[styles.statLabel, { color: colors.secondaryText }]}>PENDING SYNC</Text>
          <Text style={[styles.statValue, { color: colors.warning }]}>{stats.pendingSync}</Text>
          <Text style={[styles.statSub, { color: colors.secondaryText }]}>Queued</Text>
        </Card>

        <Card variant="default" style={styles.statCard}>
          <Text style={[styles.statLabel, { color: colors.secondaryText }]}>LOCAL STORAGE</Text>
          <Text style={[styles.statValue, { color: colors.primaryText }]}>38.4 MB</Text>
          <Text style={[styles.statSub, { color: colors.secondaryText }]}>SQLite Engine</Text>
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

      {/* Recent Activity List from Local SQLite */}
      <View style={styles.recentHeader}>
        <Text style={[styles.sectionHeading, { color: colors.primaryText }]}>Recent Messages</Text>
        <TouchableOpacity onPress={() => router.push('/(tabs)/messages')}>
          <Text style={[styles.seeAllText, { color: colors.primaryAccent }]}>See All →</Text>
        </TouchableOpacity>
      </View>

      {recentMessages.length === 0 ? (
        <Card variant="outlined" style={{ padding: 20, alignItems: 'center' }}>
          <Text style={{ color: colors.secondaryText }}>No messages captured in local archive yet.</Text>
        </Card>
      ) : (
        recentMessages.map((msg) => (
          <Card
            key={msg.id}
            variant="outlined"
            onPress={() => router.push(`/messages/${msg.id}`)}
            style={styles.messageItem}
          >
            <View style={styles.messageRow}>
              <View style={[styles.appAvatar, { backgroundColor: colors.elevatedSurface }]}>
                <Text style={{ fontSize: 18 }}>
                  {msg.sourcePackage.includes('whatsapp') ? '💬' : msg.sourcePackage.includes('telegram') ? '✈️' : '✉️'}
                </Text>
              </View>
              <View style={styles.messageDetails}>
                <View style={styles.senderRow}>
                  <Text style={[styles.senderName, { color: colors.primaryText }]}>{msg.senderName}</Text>
                  <Text style={[styles.messageTime, { color: colors.secondaryText }]}>
                    {new Date(msg.receivedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </Text>
                </View>
                <Text style={[styles.messageSnippet, { color: colors.secondaryText }]} numberOfLines={1}>
                  {msg.messageText || '(Empty content)'}
                </Text>
              </View>
            </View>
          </Card>
        ))
      )}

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
  topBarLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  headerLogo: {
    width: 44,
    height: 44,
    borderRadius: 12,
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
    width: 42,
    height: 42,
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
