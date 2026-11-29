import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image } from 'react-native';
import { useRouter } from 'expo-router';
import { useTheme } from '../../src/theme/ThemeContext';
import { Card } from '../../src/components/Card';
import { Badge } from '../../src/components/Badge';

export default function SettingsHubScreen() {
  const router = useRouter();
  const { colors, toggleTheme, isDark } = useTheme();

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]} contentContainerStyle={styles.content}>
      {/* User Header */}
      <Card variant="outlined" onPress={() => router.push('/settings/account')} style={styles.userCard}>
        <View style={styles.userRow}>
          <View style={[styles.avatar, { backgroundColor: colors.primaryAccent }]}>
            <Text style={styles.avatarText}>RJ</Text>
          </View>
          <View style={styles.userMeta}>
            <Text style={[styles.userName, { color: colors.primaryText }]}>Device Owner</Text>
            <Text style={[styles.userEmail, { color: colors.secondaryText }]}>owner@example.com</Text>
          </View>
          <Text style={[styles.arrow, { color: colors.secondaryText }]}>›</Text>
        </View>
      </Card>

      {/* Group 1: Archive & Storage */}
      <Text style={[styles.groupHeader, { color: colors.primaryAccent }]}>ARCHIVE & STORAGE</Text>

      <Card variant="outlined" onPress={() => router.push('/settings/storage')} style={styles.menuItem}>
        <View style={styles.menuRow}>
          <Text style={styles.menuIcon}>💾</Text>
          <View style={styles.menuTextCol}>
            <Text style={[styles.menuTitle, { color: colors.primaryText }]}>Storage Manager</Text>
            <Text style={[styles.menuSub, { color: colors.secondaryText }]}>Cache cleanup, retention period, DB stats</Text>
          </View>
          <Text style={[styles.arrow, { color: colors.secondaryText }]}>›</Text>
        </View>
      </Card>

      <Card variant="outlined" onPress={() => router.push('/onboarding/supported-apps')} style={styles.menuItem}>
        <View style={styles.menuRow}>
          <Text style={styles.menuIcon}>📱</Text>
          <View style={styles.menuTextCol}>
            <Text style={[styles.menuTitle, { color: colors.primaryText }]}>Supported Applications</Text>
            <Text style={[styles.menuSub, { color: colors.secondaryText }]}>Configure which apps to capture</Text>
          </View>
          <Text style={[styles.arrow, { color: colors.secondaryText }]}>›</Text>
        </View>
      </Card>

      {/* Group 2: Security & Hardware */}
      <Text style={[styles.groupHeader, { color: colors.primaryAccent }]}>SECURITY & HARDWARE</Text>

      <Card variant="outlined" onPress={() => router.push('/settings/devices')} style={styles.menuItem}>
        <View style={styles.menuRow}>
          <Text style={styles.menuIcon}>🛡️</Text>
          <View style={styles.menuTextCol}>
            <Text style={[styles.menuTitle, { color: colors.primaryText }]}>Device Authorization</Text>
            <Text style={[styles.menuSub, { color: colors.secondaryText }]}>Single-device binding & cryptographic key</Text>
          </View>
          <Badge label="BOUND" variant="info" size="sm" />
          <Text style={[styles.arrow, { color: colors.secondaryText, marginLeft: 6 }]}>›</Text>
        </View>
      </Card>

      <Card variant="outlined" onPress={() => router.push('/settings/privacy')} style={styles.menuItem}>
        <View style={styles.menuRow}>
          <Text style={styles.menuIcon}>🔐</Text>
          <View style={styles.menuTextCol}>
            <Text style={[styles.menuTitle, { color: colors.primaryText }]}>Privacy & Rights</Text>
            <Text style={[styles.menuSub, { color: colors.secondaryText }]}>Data export, consent logs, account purge</Text>
          </View>
          <Text style={[styles.arrow, { color: colors.secondaryText }]}>›</Text>
        </View>
      </Card>

      {/* Group 3: Preferences */}
      <Text style={[styles.groupHeader, { color: colors.primaryAccent }]}>PREFERENCES</Text>

      <Card variant="outlined" onPress={toggleTheme} style={styles.menuItem}>
        <View style={styles.menuRow}>
          <Text style={styles.menuIcon}>{isDark ? '🌙' : '☀️'}</Text>
          <View style={styles.menuTextCol}>
            <Text style={[styles.menuTitle, { color: colors.primaryText }]}>Appearance Theme</Text>
            <Text style={[styles.menuSub, { color: colors.secondaryText }]}>
              Currently using {isDark ? 'Dark Theme' : 'Light Theme'}
            </Text>
          </View>
          <Badge label={isDark ? 'DARK' : 'LIGHT'} variant="neutral" size="sm" />
        </View>
      </Card>

      {/* Group 4: About */}
      <Text style={[styles.groupHeader, { color: colors.primaryAccent }]}>ABOUT</Text>

      <Card variant="default" style={styles.menuItem}>
        <View style={styles.menuRow}>
          <Image
            source={require('../../assets/logo.png')}
            style={styles.aboutLogo}
            resizeMode="contain"
          />
          <View style={styles.menuTextCol}>
            <Text style={[styles.menuTitle, { color: colors.primaryText }]}>RJ MsgRecover</Text>
            <Text style={[styles.menuSub, { color: colors.secondaryText }]}>v1.0.0 (Encrypted Offline Edition)</Text>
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
  userCard: {
    padding: 16,
    marginBottom: 20,
  },
  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 18,
    fontWeight: '800',
    color: '#FFF',
  },
  userMeta: {
    flex: 1,
  },
  userName: {
    fontSize: 16,
    fontWeight: '700',
  },
  userEmail: {
    fontSize: 13,
    marginTop: 2,
  },
  groupHeader: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginBottom: 8,
    marginTop: 12,
    paddingLeft: 4,
  },
  menuItem: {
    padding: 14,
    marginBottom: 8,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  menuIcon: {
    fontSize: 20,
  },
  aboutLogo: {
    width: 36,
    height: 36,
    borderRadius: 8,
  },
  menuTextCol: {
    flex: 1,
  },
  menuTitle: {
    fontSize: 14,
    fontWeight: '600',
  },
  menuSub: {
    fontSize: 12,
    marginTop: 2,
  },
  arrow: {
    fontSize: 20,
    fontWeight: '600',
  },
});
