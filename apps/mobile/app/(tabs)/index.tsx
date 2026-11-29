import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image, AppState, AppStateStatus } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../src/theme/ThemeContext';
import { Card } from '../../src/components/Card';
import { Badge } from '../../src/components/Badge';
import { MessageRepository, ArchiveStats, LocalMessage } from '../../src/repositories/MessageRepository';
import { NotificationService } from '../../src/services/NotificationService';
import { CloudSyncService } from '../../src/services/CloudSyncService';

export default function DashboardScreen() {
  const router = useRouter();
  const { colors, toggleTheme, isDark } = useTheme();

  const [isPermissionGranted, setIsPermissionGranted] = useState<boolean>(true);
  const [stats, setStats] = useState<ArchiveStats>({
    totalMessages: 0,
    todayMessages: 0,
    totalMedia: 0,
    pendingSync: 0,
  });

  const [recentMessages, setRecentMessages] = useState<LocalMessage[]>([]);

  const checkPermissionState = useCallback(async () => {
    try {
      const granted = await NotificationService.checkPermission();
      setIsPermissionGranted(granted);
    } catch {
      setIsPermissionGranted(false);
    }
  }, []);

  const loadData = useCallback(async () => {
    try {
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

  const handleOpenPermissionSettings = async () => {
    await NotificationService.requestPermission();
  };

  const getAppIcon = (pkg: string) => {
    if (pkg.includes('whatsapp')) return { name: 'logo-whatsapp' as const, color: '#25D366' };
    if (pkg.includes('telegram')) return { name: 'paper-plane' as const, color: '#0088cc' };
    if (pkg.includes('instagram')) return { name: 'logo-instagram' as const, color: '#E1306C' };
    if (pkg.includes('messenger')) return { name: 'chatbubble-ellipses' as const, color: '#0084FF' };
    if (pkg.includes('messaging') || pkg.includes('sms')) return { name: 'chatbox-ellipses' as const, color: '#9C27B0' };
    return { name: 'notifications' as const, color: colors.primaryAccent };
  };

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

      {/* Permission Status Banner (CRITICAL FOR REAL CAPTURE) */}
      {!isPermissionGranted ? (
        <Card variant="outlined" style={[styles.permissionBanner, { borderColor: '#FFB800' }]}>
          <View style={styles.permissionRow}>
            <View style={styles.warningIconBox}>
              <Ionicons name="warning" size={26} color="#FFB800" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.permissionTitle, { color: colors.primaryText }]}>
                Notification Access Required
              </Text>
              <Text style={[styles.permissionText, { color: colors.secondaryText }]}>
                To capture real incoming WhatsApp, Telegram, and SMS messages, enable RJ MsgRecover in Android Settings.
              </Text>
              <TouchableOpacity
                style={[styles.permissionBtn, { backgroundColor: colors.primaryAccent }]}
                onPress={handleOpenPermissionSettings}
                activeOpacity={0.8}
              >
                <Ionicons name="shield-checkmark" size={16} color="#FFFFFF" style={{ marginRight: 6 }} />
                <Text style={styles.permissionBtnText}>Enable in Android Settings</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Card>
      ) : (
        <Card variant="outlined" style={[styles.healthBanner, { borderColor: colors.success + '40' }]}>
          <View style={styles.healthRow}>
            <View style={styles.healthTextCol}>
              <View style={styles.healthTitleRow}>
                <View style={[styles.statusDot, { backgroundColor: colors.success }]} />
                <Text style={[styles.healthTitle, { color: colors.primaryText }]}>Real-Time Capture Active</Text>
              </View>
              <Text style={[styles.healthSub, { color: colors.secondaryText }]}>
                Monitoring WhatsApp, Telegram, Instagram & SMS. Stored with AES-256 encryption.
              </Text>
            </View>
            <Badge label="ACTIVE" variant="success" size="sm" />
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
          <Text style={[styles.statSub, { color: colors.primaryAccent }]}>Encrypted</Text>
        </Card>

        <Card variant="default" style={styles.statCard}>
          <View style={styles.statIconRow}>
            <Text style={[styles.statLabel, { color: colors.secondaryText }]}>CLOUD ATLAS</Text>
            <Ionicons name="cloud-done-outline" size={16} color="#10B981" />
          </View>
          <Text style={[styles.statValue, { color: colors.primaryText }]}>
            {Math.max(0, stats.totalMessages - stats.pendingSync)}
          </Text>
          <Text style={[styles.statSub, { color: stats.pendingSync > 0 ? colors.warning : colors.success }]}>
            {stats.pendingSync > 0 ? `${stats.pendingSync} pending` : 'All Synced'}
          </Text>
        </Card>

        <Card variant="default" style={styles.statCard}>
          <View style={styles.statIconRow}>
            <Text style={[styles.statLabel, { color: colors.secondaryText }]}>STORAGE</Text>
            <Ionicons name="server-outline" size={16} color="#A78BFA" />
          </View>
          <Text style={[styles.statValue, { color: colors.primaryText }]}>SQLite</Text>
          <Text style={[styles.statSub, { color: colors.secondaryText }]}>Local + Cloud</Text>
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
          const icon = getAppIcon(msg.sourcePackage);
          const isDeleted = msg.deletionStatus.includes('cancelled') || msg.deletionStatus.includes('dismissed');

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
                    <Text style={[styles.senderName, { color: colors.primaryText }]}>{msg.senderName}</Text>
                    <Text style={[styles.messageTime, { color: colors.secondaryText }]}>
                      {new Date(msg.receivedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </Text>
                  </View>
                  <Text style={[styles.messageSnippet, { color: colors.secondaryText }]} numberOfLines={1}>
                    {msg.messageText || '(Empty message)'}
                  </Text>
                  {isDeleted && (
                    <View style={styles.deletedRow}>
                      <Ionicons name="trash-outline" size={12} color={colors.danger} style={{ marginRight: 4 }} />
                      <Text style={[styles.deletedTag, { color: colors.danger }]}>Preserved (Deleted from chat)</Text>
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
              <Text style={[styles.cloudTitle, { color: colors.primaryText }]}>MongoDB Atlas Cloud Database</Text>
              <Badge label="ONLINE" variant="success" size="sm" />
            </View>
            <Text style={[styles.cloudSub, { color: colors.secondaryText }]}>
              Sync your captured messages to cloud MongoDB Atlas. Tap to configure.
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
    alignSelf: 'flex-start',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 8,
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
