import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, SafeAreaView, FlatList, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../src/theme/ThemeContext';
import { Button } from '../../src/components/Button';
import { Badge } from '../../src/components/Badge';
import { NotificationService } from '../../src/services/NotificationService';

interface AppItem {
  id: string;
  name: string;
  package: string;
  iconName: keyof typeof Ionicons.glyphMap;
  iconColor: string;
  enabled: boolean;
}

const DEFAULT_SUPPORTED_APPS: AppItem[] = [
  { id: '1', name: 'WhatsApp', package: 'com.whatsapp', iconName: 'logo-whatsapp', iconColor: '#25D366', enabled: true },
  { id: '2', name: 'WhatsApp Business', package: 'com.whatsapp.w4b', iconName: 'logo-whatsapp', iconColor: '#128C7E', enabled: true },
  { id: '3', name: 'Telegram', package: 'org.telegram.messenger', iconName: 'paper-plane', iconColor: '#0088cc', enabled: true },
  { id: '4', name: 'Facebook Messenger', package: 'com.facebook.orca', iconName: 'chatbubble-ellipses', iconColor: '#0084FF', enabled: true },
  { id: '5', name: 'Instagram Direct', package: 'com.instagram.android', iconName: 'logo-instagram', iconColor: '#E1306C', enabled: true },
  { id: '6', name: 'Google Messages & SMS', package: 'com.google.android.apps.messaging', iconName: 'chatbox-ellipses', iconColor: '#9C27B0', enabled: true },
  { id: '7', name: 'Signal Private Messenger', package: 'org.thoughtcrime.securesms', iconName: 'shield-checkmark', iconColor: '#3A76F0', enabled: true },
  { id: '8', name: 'Snapchat', package: 'com.snapchat.android', iconName: 'logo-snapchat', iconColor: '#FFFC00', enabled: true },
  { id: '9', name: 'Truecaller Chat', package: 'com.truecaller', iconName: 'call', iconColor: '#0087FF', enabled: true },
  { id: '10', name: 'Samsung Messages', package: 'com.samsung.android.messaging', iconName: 'chatbox-ellipses', iconColor: '#1428A0', enabled: true },
];

export default function SupportedAppsScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const [apps, setApps] = useState<AppItem[]>(DEFAULT_SUPPORTED_APPS);

  // Show what the capture service is currently watching.
  useEffect(() => {
    NotificationService.getSupportedPackages()
      .then((pkgs) => {
        if (pkgs.length === 0) return;
        setApps((prev) => prev.map((a) => ({ ...a, enabled: pkgs.includes(a.package) })));
      })
      .catch(() => {});
  }, []);

  const finish = async () => {
    try {
      const current = await NotificationService.getSupportedPackages();
      const listed = new Set(apps.map((a) => a.package));
      // Keep packages not shown on this screen, apply the toggles for the listed ones.
      const next = current.filter((p) => !listed.has(p)).concat(apps.filter((a) => a.enabled).map((a) => a.package));
      await NotificationService.updateSupportedPackages(next);
    } catch {}
    router.replace('/(tabs)');
  };

  const toggleApp = (id: string) => {
    setApps((prev) =>
      prev.map((app) => (app.id === id ? { ...app, enabled: !app.enabled } : app))
    );
  };

  const selectedCount = apps.filter((a) => a.enabled).length;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <Badge label="CONFIGURABLE CAPTURE" variant="info" />
        <Text style={[styles.title, { color: colors.primaryText }]}>
          Supported Apps
        </Text>
        <Text style={[styles.subtitle, { color: colors.secondaryText }]}>
          Choose the messaging applications you want RJ MsgRecover to monitor and archive.
        </Text>
      </View>

      <FlatList
        data={apps}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        renderItem={({ item }) => (
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => toggleApp(item.id)}
            style={[
              styles.appRow,
              {
                backgroundColor: colors.surface,
                borderColor: item.enabled ? colors.primaryAccent : colors.cardBorder,
              },
            ]}
          >
            <View style={styles.appInfo}>
              <View
                style={[
                  styles.iconBox,
                  { backgroundColor: item.iconColor + '15' },
                ]}
              >
                <Ionicons name={item.iconName} size={22} color={item.iconColor} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.appName, { color: colors.primaryText }]}>
                  {item.name}
                </Text>
                <Text style={[styles.appPackage, { color: colors.secondaryText }]}>
                  {item.package}
                </Text>
              </View>
            </View>

            <View
              style={[
                styles.checkbox,
                {
                  backgroundColor: item.enabled ? colors.primaryAccent : 'transparent',
                  borderColor: item.enabled ? colors.primaryAccent : colors.cardBorder,
                },
              ]}
            >
              {item.enabled && <Text style={styles.checkmark}>✓</Text>}
            </View>
          </TouchableOpacity>
        )}
      />

      <View style={styles.footer}>
        <Button
          title={`Finish Setup (${selectedCount} Apps Selected)`}
          onPress={finish}
          size="lg"
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 24,
    paddingTop: 24,
    paddingBottom: 16,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    marginTop: 10,
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
  },
  listContent: {
    paddingHorizontal: 24,
    paddingBottom: 16,
  },
  appRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    borderRadius: 16,
    borderWidth: 1.5,
    marginBottom: 10,
  },
  appInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  appIcon: {
    fontSize: 20,
  },
  appName: {
    fontSize: 15,
    fontWeight: '700',
  },
  appPackage: {
    fontSize: 12,
    marginTop: 2,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 8,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkmark: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  footer: {
    paddingHorizontal: 24,
    paddingBottom: 28,
    paddingTop: 12,
  },
});
