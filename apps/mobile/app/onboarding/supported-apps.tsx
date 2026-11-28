import React, { useState } from 'react';
import { View, Text, StyleSheet, SafeAreaView, FlatList, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { useTheme } from '../../src/theme/ThemeContext';
import { Button } from '../../src/components/Button';
import { Badge } from '../../src/components/Badge';

interface AppItem {
  id: string;
  name: string;
  package: string;
  icon: string;
  enabled: boolean;
}

const DEFAULT_SUPPORTED_APPS: AppItem[] = [
  { id: '1', name: 'WhatsApp', package: 'com.whatsapp', icon: '💬', enabled: true },
  { id: '2', name: 'WhatsApp Business', package: 'com.whatsapp.w4b', icon: '💼', enabled: true },
  { id: '3', name: 'Telegram', package: 'org.telegram.messenger', icon: '✈️', enabled: true },
  { id: '4', name: 'Facebook Messenger', package: 'com.facebook.orca', icon: '⚡', enabled: true },
  { id: '5', name: 'Instagram Direct', package: 'com.instagram.android', icon: '📷', enabled: true },
  { id: '6', name: 'Google Messages', package: 'com.google.android.apps.messaging', icon: '✉️', enabled: true },
  { id: '7', name: 'Signal Private Messenger', package: 'org.thoughtcrime.securesms', icon: '🔒', enabled: false },
];

export default function SupportedAppsScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const [apps, setApps] = useState<AppItem[]>(DEFAULT_SUPPORTED_APPS);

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
                  { backgroundColor: colors.elevatedSurface },
                ]}
              >
                <Text style={styles.appIcon}>{item.icon}</Text>
              </View>
              <View>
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
          onPress={() => router.replace('/(tabs)')}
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
