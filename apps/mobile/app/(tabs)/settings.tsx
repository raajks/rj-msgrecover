import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { DarkThemeColors } from '../../src/theme/colors';

export default function SettingsScreen() {
  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.section}>
        <Text style={styles.sectionHeader}>ARCHIVE PREFERENCES</Text>
        <View style={styles.settingItem}>
          <Text style={styles.settingLabel}>Wi-Fi Only Cloud Sync</Text>
          <Text style={styles.settingValue}>Enabled</Text>
        </View>
        <View style={styles.settingItem}>
          <Text style={styles.settingLabel}>Data Retention Period</Text>
          <Text style={styles.settingValue}>90 Days</Text>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionHeader}>PRIVACY & SECURITY</Text>
        <View style={styles.settingItem}>
          <Text style={styles.settingLabel}>Local Database Encryption</Text>
          <Text style={[styles.settingValue, { color: DarkThemeColors.success }]}>AES-256-GCM</Text>
        </View>
        <View style={styles.settingItem}>
          <Text style={styles.settingLabel}>Notification Access Permission</Text>
          <Text style={styles.settingValue}>Configurable in Setup</Text>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionHeader}>ABOUT</Text>
        <View style={styles.settingItem}>
          <Text style={styles.settingLabel}>App Version</Text>
          <Text style={styles.settingValue}>1.0.0 (Build 1)</Text>
        </View>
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
  section: {
    marginBottom: 24,
  },
  sectionHeader: {
    fontSize: 12,
    fontWeight: '700',
    color: DarkThemeColors.primaryAccent,
    letterSpacing: 0.8,
    marginBottom: 8,
    paddingLeft: 4,
  },
  settingItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: DarkThemeColors.surface,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: DarkThemeColors.cardBorder,
    marginBottom: 8,
  },
  settingLabel: {
    fontSize: 14,
    color: DarkThemeColors.primaryText,
    fontWeight: '500',
  },
  settingValue: {
    fontSize: 14,
    color: DarkThemeColors.secondaryText,
  },
});
