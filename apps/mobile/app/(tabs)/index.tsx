import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { DarkThemeColors } from '../../src/theme/colors';

export default function DashboardScreen() {
  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={styles.greeting}>Archive Overview</Text>
        <Text style={styles.subtext}>Real-time local status & backup health</Text>
      </View>

      <View style={styles.statsGrid}>
        <View style={styles.statCard}>
          <Text style={styles.statLabel}>Archived Messages</Text>
          <Text style={styles.statValue}>0</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statLabel}>Archived Media</Text>
          <Text style={styles.statValue}>0</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statLabel}>Pending Backup</Text>
          <Text style={[styles.statValue, { color: DarkThemeColors.warning }]}>0</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statLabel}>Backup Health</Text>
          <Text style={[styles.statValue, { color: DarkThemeColors.success, fontSize: 18 }]}>Healthy</Text>
        </View>
      </View>

      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>Active Device</Text>
        <Text style={styles.sectionBody}>Authorized Single Device: Primary Android Phone</Text>
        <Text style={styles.statusBadge}>Authorization: Active</Text>
      </View>

      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>Supported Applications</Text>
        <Text style={styles.sectionBody}>WhatsApp, Telegram, Messenger, Instagram, Google Messages</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: DarkThemeColors.background,
  },
  content: {
    padding: 20,
  },
  header: {
    marginBottom: 20,
  },
  greeting: {
    fontSize: 24,
    fontWeight: '700',
    color: DarkThemeColors.primaryText,
  },
  subtext: {
    fontSize: 14,
    color: DarkThemeColors.secondaryText,
    marginTop: 4,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 20,
  },
  statCard: {
    flexBasis: '47%',
    backgroundColor: DarkThemeColors.surface,
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: DarkThemeColors.cardBorder,
  },
  statLabel: {
    fontSize: 12,
    color: DarkThemeColors.secondaryText,
    marginBottom: 8,
  },
  statValue: {
    fontSize: 24,
    fontWeight: '700',
    color: DarkThemeColors.primaryText,
  },
  sectionCard: {
    backgroundColor: DarkThemeColors.surface,
    padding: 18,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: DarkThemeColors.cardBorder,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: DarkThemeColors.primaryText,
    marginBottom: 6,
  },
  sectionBody: {
    fontSize: 14,
    color: DarkThemeColors.secondaryText,
    lineHeight: 20,
  },
  statusBadge: {
    marginTop: 8,
    fontSize: 12,
    fontWeight: '600',
    color: DarkThemeColors.success,
  },
});
