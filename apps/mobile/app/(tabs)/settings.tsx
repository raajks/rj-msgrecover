import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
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
            <Text style={[styles.userEmail, { color: colors.secondaryText }]}>Secure Local Profile</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.secondaryText} />
        </View>
      </Card>

      {/* Group 1: Archive & Storage */}
      <Text style={[styles.groupHeader, { color: colors.primaryAccent }]}>ARCHIVE & STORAGE</Text>

      <Card variant="outlined" onPress={() => router.push('/settings/storage')} style={styles.menuItem}>
        <View style={styles.menuRow}>
          <View style={[styles.menuIconBox, { backgroundColor: colors.primaryAccent + '15' }]}>
            <Ionicons name="server-outline" size={20} color={colors.primaryAccent} />
          </View>
          <View style={styles.menuTextCol}>
            <Text style={[styles.menuTitle, { color: colors.primaryText }]}>Storage Manager</Text>
            <Text style={[styles.menuSub, { color: colors.secondaryText }]}>Cache cleanup, retention period, DB stats</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.secondaryText} />
        </View>
      </Card>

      <Card variant="outlined" onPress={() => router.push('/onboarding/supported-apps')} style={styles.menuItem}>
        <View style={styles.menuRow}>
          <View style={[styles.menuIconBox, { backgroundColor: '#00D2FF15' }]}>
            <Ionicons name="apps-outline" size={20} color="#00D2FF" />
          </View>
          <View style={styles.menuTextCol}>
            <Text style={[styles.menuTitle, { color: colors.primaryText }]}>Supported Applications</Text>
            <Text style={[styles.menuSub, { color: colors.secondaryText }]}>Configure WhatsApp, Telegram, Signal & SMS</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.secondaryText} />
        </View>
      </Card>

      <Card variant="outlined" onPress={() => router.push('/(tabs)/backup')} style={styles.menuItem}>
        <View style={styles.menuRow}>
          <View style={[styles.menuIconBox, { backgroundColor: '#10B98115' }]}>
            <Ionicons name="cloud-outline" size={20} color="#10B981" />
          </View>
          <View style={styles.menuTextCol}>
            <Text style={[styles.menuTitle, { color: colors.primaryText }]}>MongoDB Atlas Cloud Sync</Text>
            <Text style={[styles.menuSub, { color: colors.secondaryText }]}>Sync messages to online MongoDB Atlas</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.secondaryText} />
        </View>
      </Card>

      {/* Group 2: Security & Hardware */}
      <Text style={[styles.groupHeader, { color: colors.primaryAccent }]}>SECURITY & HARDWARE</Text>

      <Card variant="outlined" onPress={() => router.push('/settings/devices')} style={styles.menuItem}>
        <View style={styles.menuRow}>
          <View style={[styles.menuIconBox, { backgroundColor: '#A78BFA15' }]}>
            <Ionicons name="shield-checkmark-outline" size={20} color="#A78BFA" />
          </View>
          <View style={styles.menuTextCol}>
            <Text style={[styles.menuTitle, { color: colors.primaryText }]}>Device Authorization</Text>
            <Text style={[styles.menuSub, { color: colors.secondaryText }]}>Single-device binding & cryptographic key</Text>
          </View>
          <Badge label="BOUND" variant="info" size="sm" />
          <Ionicons name="chevron-forward" size={18} color={colors.secondaryText} style={{ marginLeft: 6 }} />
        </View>
      </Card>

      <Card variant="outlined" onPress={() => router.push('/settings/privacy')} style={styles.menuItem}>
        <View style={styles.menuRow}>
          <View style={[styles.menuIconBox, { backgroundColor: '#F43F5E15' }]}>
            <Ionicons name="finger-print-outline" size={20} color="#F43F5E" />
          </View>
          <View style={styles.menuTextCol}>
            <Text style={[styles.menuTitle, { color: colors.primaryText }]}>Privacy & Encryption</Text>
            <Text style={[styles.menuSub, { color: colors.secondaryText }]}>AES-256 local key, consent logs, account purge</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.secondaryText} />
        </View>
      </Card>

      {/* Group 3: Preferences */}
      <Text style={[styles.groupHeader, { color: colors.primaryAccent }]}>PREFERENCES</Text>

      <Card variant="outlined" onPress={toggleTheme} style={styles.menuItem}>
        <View style={styles.menuRow}>
          <View style={[styles.menuIconBox, { backgroundColor: '#FFB80015' }]}>
            <Ionicons name={isDark ? 'moon-outline' : 'sunny-outline'} size={20} color="#FFB800" />
          </View>
          <View style={styles.menuTextCol}>
            <Text style={[styles.menuTitle, { color: colors.primaryText }]}>Appearance Theme</Text>
            <Text style={[styles.menuSub, { color: colors.secondaryText }]}>
              Currently using {isDark ? 'Dark Cyber Neon' : 'Light Mode'}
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
            <Text style={[styles.menuSub, { color: colors.secondaryText }]}>v1.1.0 • Real-Time + MongoDB Atlas</Text>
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
    marginBottom: 20,
    padding: 16,
    borderRadius: 14,
  },
  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  avatarText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800',
  },
  userMeta: {
    flex: 1,
  },
  userName: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 2,
  },
  userEmail: {
    fontSize: 13,
  },
  groupHeader: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
    marginTop: 14,
    marginBottom: 10,
    marginLeft: 4,
  },
  menuItem: {
    marginBottom: 10,
    padding: 14,
    borderRadius: 14,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  menuIconBox: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  menuTextCol: {
    flex: 1,
  },
  menuTitle: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 2,
  },
  menuSub: {
    fontSize: 12,
  },
  aboutLogo: {
    width: 40,
    height: 40,
    borderRadius: 10,
    marginRight: 14,
  },
});
