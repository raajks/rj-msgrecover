import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image, AppState, AppStateStatus } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../src/theme/ThemeContext';
import { Card } from '../../src/components/Card';
import { Badge } from '../../src/components/Badge';
import { MessageRepository, ArchiveStats, LocalMessage, messagePreview } from '../../src/repositories/MessageRepository';
import { NotificationService } from '../../src/services/NotificationService';
import { CaptureHealth } from '../../modules/rj-notification-listener';
import { appMetaFor } from '../../src/theme/appMeta';

export default function DashboardScreen() {
  const router = useRouter();
  const { colors, toggleTheme, isDark } = useTheme();

  const [health, setHealth] = useState<CaptureHealth | null>(null);
  const [stats, setStats] = useState<ArchiveStats>({
    totalMessages: 0,
    todayMessages: 0,
    totalMedia: 0,
    pendingSync: 0,
    deletedPreserved: 0,
  });

  const [recentMessages, setRecentMessages] = useState<LocalMessage[]>([]);

  const checkPermissionState = useCallback(async () => {
    try {
      setHealth(await NotificationService.getHealth());
    } catch {
      setHealth(null);
    }
  }, []);

  const loadData = useCallback(async () => {
    try {
      await NotificationService.importPending().catch(() => {});
      const s = await MessageRepository.getStats();
      setStats(s);
      const msgs = await MessageRepository.getAll({ limit: 5 });
      setRecentMessages(msgs.slice(0, 5));
    } catch (e) {
      console.warn('Failed to load dashboard data:', e);
    }
  }, []);

  useEffect(() => {
    checkPermissionState();
    loadData();

    // Re-check when app comes to foreground (e.g. returning from Android Settings)
    const subscription = AppState.addEventListener('change', (nextAppState: AppStateStatus) => {
      if (nextAppState === 'active') {
        checkPermissionState();
        loadData();
      }
    });

    // Auto-refresh when notifications are captured in real time
    const unsubscribe = NotificationService.subscribe(() => {
      loadData();
    });

    return () => {
      subscription.remove();
      unsubscribe();
    };
  }, [checkPermissionState, loadData]);

  const setupItems = [
    {
      key: 'notif',
      ok: !!health?.notificationAccess,
      title: 'Notification access',
      why: 'Needed to save incoming messages.',
      action: () => NotificationService.requestPermission(),
    },
    {
      key: 'files',
      ok: !!health?.storageAccess,
      title: 'All files access',
      why: 'Needed to save photos, videos, PDFs and voice notes before the sender deletes them.',
      action: async () => {
        await NotificationService.requestStorageAccess();
        checkPermissionState();
      },
    },
    {
      key: 'battery',
      ok: health ? health.batteryUnrestricted : true,
      title: 'No battery restriction',
      why: 'Stops the phone from killing the capture service in the background.',
      action: () => NotificationService.requestBatteryUnrestricted(),
    },
  ];
  const allSetUp = !!health && setupItems.every((i) => i.ok);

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
            <Text style={[styles.appTagline, { color: colors.secondaryText }]}>Real-Time Message Preservation</Text>
          </View>
        </View>

        <TouchableOpacity
          style={[styles.themeToggle, { backgroundColor: colors.surface, borderColor: colors.cardBorder }]}
          onPress={toggleTheme}
          activeOpacity={0.7}
        >
          <Ionicons name={isDark ? 'moon-outline' : 'sunny-outline'} size={20} color={colors.primaryAccent} />
        </TouchableOpacity>
      </View>

      {/* Setup checklist: all three are needed for complete capture */}
      {!allSetUp ? (
        <Card variant="outlined" style={[styles.permissionBanner, { borderColor: '#FFB800' }]}>
          <View style={styles.healthTitleRow}>
            <Ionicons name="warning" size={20} color="#FFB800" style={{ marginRight: 8 }} />
            <Text style={[styles.permissionTitle, { color: colors.primaryText }]}>Finish setup to save everything</Text>
          </View>
          {setupItems.map((item) => (
            <View key={item.key} style={styles.setupRow}>
              <Ionicons
                name={item.ok ? 'checkmark-circle' : 'ellipse-outline'}
                size={22}
                color={item.ok ? colors.success : colors.secondaryText}
                style={{ marginRight: 10 }}
              />
              <View style={{ flex: 1 }}>
                <Text style={[styles.setupTitle, { color: colors.primaryText }]}>{item.title}</Text>
                <Text style={[styles.permissionText, { color: colors.secondaryText }]}>{item.why}</Text>
              </View>
              {!item.ok && (
                <TouchableOpacity
                  style={[styles.permissionBtn, { backgroundColor: colors.primaryAccent }]}
                  onPress={item.action}
                  activeOpacity={0.8}
                >
                  <Text style={styles.permissionBtnText}>Allow</Text>
                </TouchableOpacity>
              )}
            </View>
          ))}
        </Card>
      ) : (
        <Card variant="outlined" style={[styles.healthBanner, { borderColor: colors.success + '40' }]}>
          <View style={styles.healthRow}>
            <View style={styles.healthTextCol}>
              <View style={styles.healthTitleRow}>
                <View
                  style={[styles.statusDot, { backgroundColor: health?.listenerConnected ? colors.success : colors.warning }]}
                />
                <Text style={[styles.healthTitle, { color: colors.primaryText }]}>
                  {health?.listenerConnected ? 'Capture is running' : 'Waiting for Android to start capture'}
                </Text>
              </View>
              <Text style={[styles.healthSub, { color: colors.secondaryText }]}>
                New messages, photos, videos, documents and voice notes are saved on this phone as they arrive.
              </Text>
            </View>
            <Badge label={health?.listenerConnected ? 'ACTIVE' : 'STARTING'} variant={health?.listenerConnected ? 'success' : 'warning'} size="sm" />
          </View>
        </Card>
      )}

      {/* Statistics Grid */}
      <View style={styles.statsGrid}>
        <Card variant="default" style={styles.statCard}>
          <View style={styles.statIconRow}>
            <Text style={[styles.statLabel, { color: colors.secondaryText }]}>MESSAGES</Text>
            <Ionicons name="chatbubbles-outline" size={16} color={colors.primaryAccent} />
          </View>
          <Text style={[styles.statValue, { color: colors.primaryText }]}>{stats.totalMessages}</Text>
          <Text style={[styles.statSub, { color: colors.success }]}>+{stats.todayMessages} today</Text>
        </Card>

        <Card variant="default" style={styles.statCard}>
          <View style={styles.statIconRow}>
            <Text style={[styles.statLabel, { color: colors.secondaryText }]}>MEDIA FILES</Text>
            <Ionicons name="images-outline" size={16} color="#00D2FF" />
          </View>
          <Text style={[styles.statValue, { color: colors.primaryText }]}>{stats.totalMedia}</Text>
          <Text style={[styles.statSub, { color: colors.primaryAccent }]}>Photos, videos, files</Text>
        </Card>

        <Card
          variant="default"
          style={styles.statCard}
          onPress={() => router.push('/(tabs)/messages?filter=deleted')}
        >
          <View style={styles.statIconRow}>
            <Text style={[styles.statLabel, { color: colors.secondaryText }]}>DELETED BY SENDER</Text>
            <Ionicons name="trash-outline" size={16} color={colors.error} />
          </View>
          <Text style={[styles.statValue, { color: colors.primaryText }]}>{stats.deletedPreserved}</Text>
          <Text style={[styles.statSub, { color: colors.success }]}>Tap to view preserved</Text>
        </Card>

        <Card variant="default" style={styles.statCard}>
          <View style={styles.statIconRow}>
            <Text style={[styles.statLabel, { color: colors.secondaryText }]}>STORAGE</Text>
            <Ionicons name="phone-portrait-outline" size={16} color="#A78BFA" />
          </View>
          <Text style={[styles.statValue, { color: colors.primaryText }]}>Offline</Text>
          <Text style={[styles.statSub, { color: colors.secondaryText }]}>Saved on this phone</Text>
        </Card>
      </View>

      {/* Quick Navigation Hub */}
      <Text style={[styles.sectionHeading, { color: colors.primaryText }]}>Archive Sections</Text>
      <View style={styles.quickNavRow}>
        <TouchableOpacity
          style={[styles.quickNavBtn, { backgroundColor: colors.surface, borderColor: colors.cardBorder }]}
          onPress={() => router.push('/media/images')}
          activeOpacity={0.7}
        >
          <Ionicons name="images" size={24} color={colors.primaryAccent} style={{ marginBottom: 4 }} />
          <Text style={[styles.quickNavLabel, { color: colors.primaryText }]}>Images</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.quickNavBtn, { backgroundColor: colors.surface, borderColor: colors.cardBorder }]}
          onPress={() => router.push('/media/videos')}
          activeOpacity={0.7}
        >
          <Ionicons name="videocam" size={24} color="#00D2FF" style={{ marginBottom: 4 }} />
          <Text style={[styles.quickNavLabel, { color: colors.primaryText }]}>Videos</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.quickNavBtn, { backgroundColor: colors.surface, borderColor: colors.cardBorder }]}
          onPress={() => router.push('/media/documents')}
          activeOpacity={0.7}
        >
          <Ionicons name="document-text" size={24} color="#FF9900" style={{ marginBottom: 4 }} />
          <Text style={[styles.quickNavLabel, { color: colors.primaryText }]}>Docs</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.quickNavBtn, { backgroundColor: colors.surface, borderColor: colors.cardBorder }]}
          onPress={() => router.push('/media/audio')}
          activeOpacity={0.7}
        >
          <Ionicons name="musical-notes" size={24} color="#00E676" style={{ marginBottom: 4 }} />
          <Text style={[styles.quickNavLabel, { color: colors.primaryText }]}>Audio</Text>
        </TouchableOpacity>
      </View>

      {/* Recent Messages Header */}
      <View style={styles.recentHeader}>
        <Text style={[styles.sectionHeading, { color: colors.primaryText }]}>Recent Messages</Text>
        <TouchableOpacity onPress={() => router.push('/(tabs)/messages')}>
          <Text style={[styles.seeAllText, { color: colors.primaryAccent }]}>See All →</Text>
        </TouchableOpacity>
      </View>

      {/* Recent Messages List */}
      {recentMessages.length === 0 ? (
        <Card variant="outlined" style={styles.emptyCard}>
          <Ionicons name="notifications-outline" size={44} color={colors.secondaryText} style={{ marginBottom: 12 }} />
          <Text style={[styles.emptyTitle, { color: colors.primaryText }]}>Waiting for Messages</Text>
          <Text style={[styles.emptySub, { color: colors.secondaryText }]}>
            Send a message from another phone on WhatsApp, Telegram, or SMS to see it captured and preserved here in real time!
          </Text>
        </Card>
      ) : (
        recentMessages.map((msg) => {
          const meta = appMetaFor(msg.sourcePackage, msg.sourceAppName);
          const icon = { name: meta.icon, color: meta.color };
          const isDeleted = msg.deletionStatus === 'deleted_by_sender';

          return (
            <Card
              key={msg.id}
              variant="outlined"
              onPress={() => router.push(`/messages/${msg.id}`)}
              style={styles.messageItem}
            >
              <View style={styles.messageRow}>
                <View style={[styles.appAvatar, { backgroundColor: icon.color + '15' }]}>
                  <Ionicons name={icon.name} size={22} color={icon.color} />
                </View>
                <View style={styles.messageDetails}>
                  <View style={styles.senderRow}>
                    <Text style={[styles.senderName, { color: colors.primaryText, flex: 1, marginRight: 8 }]} numberOfLines={1}>
                      {msg.conversationTitle && msg.conversationTitle !== msg.senderName
                        ? `${msg.senderName} • ${msg.conversationTitle}`
                        : msg.senderName}
                    </Text>
                    <Text style={[styles.messageTime, { color: colors.secondaryText }]}>
                      {new Date(msg.receivedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </Text>
                  </View>
                  <Text style={[styles.messageSnippet, { color: colors.secondaryText }]} numberOfLines={1}>
                    {messagePreview(msg) || '(Empty message)'}
                  </Text>
                  {isDeleted && (
                    <View style={styles.deletedRow}>
                      <Ionicons name="trash-outline" size={12} color={colors.error} style={{ marginRight: 4 }} />
                      <Text style={[styles.deletedTag, { color: colors.error }]}>Deleted by sender • preserved</Text>
                    </View>
                  )}
                </View>
              </View>
            </Card>
          );
        })
      )}

      {/* Online MongoDB Atlas Cloud Card */}
      <Card
        variant="outlined"
        onPress={() => router.push('/(tabs)/backup')}
        style={[styles.cloudCard, { borderColor: '#10B98140' }]}
      >
        <View style={styles.cloudRow}>
          <View style={styles.cloudIconBox}>
            <Ionicons name="cloud-upload" size={24} color="#10B981" />
          </View>
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Text style={[styles.cloudTitle, { color: colors.primaryText }]}>Cloud backup</Text>
              <Badge label="OPTIONAL" variant="info" size="sm" />
            </View>
            <Text style={[styles.cloudSub, { color: colors.secondaryText }]}>
              Everything already works offline. Tap to connect your own backend for cloud backup.
            </Text>
          </View>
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
    marginBottom: 18,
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
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  appTagline: {
    fontSize: 12,
    marginTop: 2,
  },
  themeToggle: {
    width: 42,
    height: 42,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  permissionBanner: {
    marginBottom: 16,
    padding: 16,
    backgroundColor: '#FFB80010',
    borderRadius: 14,
  },
  permissionRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  warningIconBox: {
    marginRight: 12,
    marginTop: 2,
  },
  permissionTitle: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 4,
  },
  permissionText: {
    fontSize: 12,
    lineHeight: 18,
    marginBottom: 10,
  },
  permissionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 8,
    marginLeft: 8,
  },
  setupRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
  },
  setupTitle: {
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 2,
  },
  permissionBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 12,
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
    marginRight: 8,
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
    lineHeight: 17,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 20,
  },
  statCard: {
    flexBasis: '47%',
    padding: 14,
    marginVertical: 0,
    borderRadius: 14,
  },
  statIconRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  statLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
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
    marginBottom: 22,
    gap: 8,
  },
  quickNavBtn: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  quickNavLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  recentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  seeAllText: {
    fontSize: 13,
    fontWeight: '700',
  },
  emptyCard: {
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 6,
  },
  emptySub: {
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 18,
    paddingHorizontal: 12,
  },
  messageItem: {
    marginBottom: 10,
    padding: 14,
    borderRadius: 14,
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
  deletedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  deletedTag: {
    fontSize: 11,
    fontWeight: '600',
  },
  cloudCard: {
    marginTop: 12,
    padding: 16,
    borderRadius: 14,
  },
  cloudRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  cloudIconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#10B98115',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cloudTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  cloudSub: {
    fontSize: 12,
    marginTop: 2,
    lineHeight: 16,
  },
});
