import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, SafeAreaView, ScrollView, AppState } from 'react-native';
import { useRouter } from 'expo-router';
import { useTheme } from '../../src/theme/ThemeContext';
import { Button } from '../../src/components/Button';
import { Card } from '../../src/components/Card';
import { Badge } from '../../src/components/Badge';
import { NotificationService } from '../../src/services/NotificationService';

export default function PermissionSetupScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const [notificationGranted, setNotificationGranted] = useState(false);
  const [storageGranted, setStorageGranted] = useState(false);
  const [batteryOk, setBatteryOk] = useState(true);

  const checkStatus = async () => {
    try {
      const health = await NotificationService.getHealth();
      setNotificationGranted(health.notificationAccess);
      setStorageGranted(health.storageAccess);
      setBatteryOk(health.batteryUnrestricted);
    } catch {
      setNotificationGranted(false);
    }
  };

  useEffect(() => {
    checkStatus();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        checkStatus();
      }
    });
    return () => sub.remove();
  }, []);

  const handleGrantNotification = async () => {
    await NotificationService.requestPermission();
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <Badge label="SECURITY & DISCLOSURE" variant="info" />
          <Text style={[styles.title, { color: colors.primaryText }]}>
            Permission Setup
          </Text>
          <Text style={[styles.subtitle, { color: colors.secondaryText }]}>
            Android requires explicit authorization to allow RJ MsgRecover to read incoming notifications.
          </Text>
        </View>

        <Card variant="outlined" style={styles.card}>
          <Text style={[styles.cardTitle, { color: colors.primaryText }]}>
            Why is Notification Access Required?
          </Text>
          <Text style={[styles.cardBody, { color: colors.secondaryText }]}>
            RJ MsgRecover preserves messages by capturing notification events at the moment they appear on your device.
          </Text>
          <View style={styles.bulletItem}>
            <Text style={{ color: colors.primaryAccent, fontSize: 16 }}>✓</Text>
            <Text style={[styles.bulletText, { color: colors.secondaryText }]}>
              Captures sender name, conversation title, and message text.
            </Text>
          </View>
          <View style={styles.bulletItem}>
            <Text style={{ color: colors.primaryAccent, fontSize: 16 }}>✓</Text>
            <Text style={[styles.bulletText, { color: colors.secondaryText }]}>
              Operates locally on your device with AES-256-GCM encryption.
            </Text>
          </View>
        </Card>

        <Card variant="outlined" style={[styles.card, { borderColor: colors.warning + '40' }]}>
          <Text style={[styles.cardTitle, { color: colors.warning }]}>
            Important Legal & Technical Notice
          </Text>
          <Text style={[styles.cardBody, { color: colors.secondaryText }]}>
            • Only messages that arrive as a notification after setup can be saved (not old chats, not chats you had open on screen, not muted chats).{"\n"}
            • Photos, videos, PDFs and voice notes are saved when WhatsApp/Telegram downloads them — keep media auto-download on.{"\n"}
            • Instagram shared links, reels, posts and notification previews can be opened directly; saved Instagram/Snapchat media is also archived.{"\n"}
            • Unopened Snapchat Snaps stay encrypted inside Snapchat per Android OS security; text chats and saved Snap media are shown.{"\n"}
            • A message is marked "deleted by sender" only when the chat app shows "This message was deleted".
          </Text>
        </Card>

        <View style={styles.actionSection}>
          <View style={styles.statusRow}>
            <Text style={[styles.statusLabel, { color: colors.primaryText }]}>
              Notification Listener:
            </Text>
            <Badge
              label={notificationGranted ? 'AUTHORIZED' : 'ACTION REQUIRED'}
              variant={notificationGranted ? 'success' : 'warning'}
            />
          </View>

          <Button
            title={notificationGranted ? 'Access Granted ✓' : 'Enable Notification Access'}
            onPress={handleGrantNotification}
            variant={notificationGranted ? 'secondary' : 'primary'}
            style={{ marginBottom: 12 }}
          />

          <View style={styles.statusRow}>
            <Text style={[styles.statusLabel, { color: colors.primaryText }]}>
              All files access (photos, videos, PDFs):
            </Text>
            <Badge label={storageGranted ? 'ALLOWED' : 'ACTION REQUIRED'} variant={storageGranted ? 'success' : 'warning'} />
          </View>
          <Button
            title={storageGranted ? 'File Access Granted ✓' : 'Allow All Files Access'}
            onPress={async () => {
              await NotificationService.requestStorageAccess();
              checkStatus();
            }}
            variant={storageGranted ? 'secondary' : 'primary'}
            style={{ marginBottom: 12 }}
          />

          <View style={styles.statusRow}>
            <Text style={[styles.statusLabel, { color: colors.primaryText }]}>Run in background:</Text>
            <Badge label={batteryOk ? 'UNRESTRICTED' : 'RESTRICTED'} variant={batteryOk ? 'success' : 'warning'} />
          </View>
          <Button
            title={batteryOk ? 'Battery Unrestricted ✓' : 'Remove Battery Restriction'}
            onPress={() => NotificationService.requestBatteryUnrestricted()}
            variant={batteryOk ? 'secondary' : 'primary'}
            style={{ marginBottom: 12 }}
          />

          <Button
            title="Next: Select Supported Apps"
            onPress={() => router.push('/onboarding/supported-apps')}
            variant={notificationGranted ? 'primary' : 'outline'}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    padding: 24,
  },
  header: {
    marginBottom: 20,
    marginTop: 10,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    marginTop: 10,
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 22,
  },
  card: {
    marginBottom: 16,
    padding: 18,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 8,
  },
  cardBody: {
    fontSize: 14,
    lineHeight: 21,
  },
  bulletItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 10,
  },
  bulletText: {
    fontSize: 13,
    flex: 1,
    lineHeight: 18,
  },
  actionSection: {
    marginTop: 16,
    paddingBottom: 24,
  },
  statusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  statusLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
});
