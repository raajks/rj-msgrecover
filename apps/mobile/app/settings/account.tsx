import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { useTheme } from '../../src/theme/ThemeContext';
import { Card } from '../../src/components/Card';
import { Button } from '../../src/components/Button';
import { Badge } from '../../src/components/Badge';
import { useAuthStore } from '../../src/store/authStore';

export default function AccountSettingsScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { user, logout } = useAuthStore();

  const handleLogout = () => {
    logout();
    router.replace('/(auth)/login');
  };

  const displayName = user?.name || 'Device Owner';
  const displayEmail = user?.email || 'owner@example.com';
  const initials = displayName
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.primaryText }]}>Account Management</Text>
        <Text style={[styles.subtitle, { color: colors.secondaryText }]}>
          Your user profile and session security
        </Text>
      </View>

      {/* User Profile Card */}
      <Card variant="outlined" style={styles.profileCard}>
        <View style={styles.profileRow}>
          <View style={[styles.avatarBox, { backgroundColor: colors.primaryAccent }]}>
            <Text style={styles.avatarText}>{initials || 'RJ'}</Text>
          </View>
          <View style={styles.profileInfo}>
            <Text style={[styles.userName, { color: colors.primaryText }]}>{displayName}</Text>
            <Text style={[styles.userEmail, { color: colors.secondaryText }]}>{displayEmail}</Text>
            <Badge label="ACTIVE SUBSCRIBER" variant="success" size="sm" style={{ marginTop: 4 }} />
          </View>
        </View>
      </Card>

      {/* Account Details */}
      <Text style={[styles.sectionHeading, { color: colors.primaryText }]}>Security Settings</Text>

      <Card variant="default" style={styles.card}>
        <View style={styles.itemRow}>
          <Text style={[styles.itemLabel, { color: colors.primaryText }]}>Password</Text>
          <Text style={[styles.itemVal, { color: colors.secondaryText }]}>••••••••••••</Text>
        </View>
        <View style={styles.itemRow}>
          <Text style={[styles.itemLabel, { color: colors.primaryText }]}>Password Hashing</Text>
          <Text style={[styles.itemVal, { color: colors.success }]}>Argon2id (64MB)</Text>
        </View>
        <View style={[styles.itemRow, { borderBottomWidth: 0 }]}>
          <Text style={[styles.itemLabel, { color: colors.primaryText }]}>Token Rotation</Text>
          <Text style={[styles.itemVal, { color: colors.primaryText }]}>15m Access / 7d Refresh</Text>
        </View>
      </Card>

      <Button
        title="Log Out of This Device"
        onPress={handleLogout}
        variant="outline"
        style={{ marginTop: 24 }}
      />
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
    fontSize: 24,
    fontWeight: '800',
  },
  subtitle: {
    fontSize: 13,
    marginTop: 4,
  },
  profileCard: {
    padding: 16,
    marginBottom: 24,
  },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  avatarBox: {
    width: 54,
    height: 54,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 20,
    fontWeight: '800',
    color: '#FFF',
  },
  profileInfo: {
    flex: 1,
  },
  userName: {
    fontSize: 17,
    fontWeight: '700',
  },
  userEmail: {
    fontSize: 13,
    marginTop: 2,
  },
  sectionHeading: {
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 8,
  },
  card: {
    padding: 14,
  },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderColor: '#3333',
  },
  itemLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
  itemVal: {
    fontSize: 13,
  },
});
