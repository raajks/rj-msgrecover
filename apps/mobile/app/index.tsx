import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { DarkThemeColors } from '../src/theme/colors';

export default function SplashScreen() {
  const router = useRouter();

  return (
    <View style={styles.container}>
      <View style={styles.logoContainer}>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>RJ</Text>
        </View>
        <Text style={styles.title}>RJ MsgRecover</Text>
        <Text style={styles.tagline}>Your Messages. Preserved.</Text>
      </View>

      <View style={styles.disclaimerContainer}>
        <Text style={styles.disclaimerTitle}>Legitimate Personal Archive</Text>
        <Text style={styles.disclaimerText}>
          Captures accessible notifications from your selected messaging apps with full transparency.
          Encrypted, private, and device-bound.
        </Text>
      </View>

      <TouchableOpacity
        style={styles.ctaButton}
        activeOpacity={0.85}
        onPress={() => router.replace('/(tabs)')}
      >
        <Text style={styles.ctaButtonText}>Enter Dashboard</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: DarkThemeColors.background,
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingVertical: 48,
  },
  logoContainer: {
    alignItems: 'center',
    marginTop: 80,
  },
  badge: {
    width: 68,
    height: 68,
    borderRadius: 20,
    backgroundColor: DarkThemeColors.primaryAccent,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
    shadowColor: DarkThemeColors.primaryAccent,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 8,
  },
  badgeText: {
    fontSize: 26,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 1,
  },
  title: {
    fontSize: 30,
    fontWeight: '700',
    color: DarkThemeColors.primaryText,
    letterSpacing: 0.5,
  },
  tagline: {
    fontSize: 16,
    color: DarkThemeColors.secondaryText,
    marginTop: 6,
  },
  disclaimerContainer: {
    backgroundColor: DarkThemeColors.surface,
    padding: 18,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: DarkThemeColors.cardBorder,
  },
  disclaimerTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: DarkThemeColors.primaryAccent,
    marginBottom: 6,
  },
  disclaimerText: {
    fontSize: 13,
    lineHeight: 19,
    color: DarkThemeColors.secondaryText,
  },
  ctaButton: {
    backgroundColor: DarkThemeColors.primaryAccent,
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: DarkThemeColors.primaryAccent,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 4,
  },
  ctaButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
});
