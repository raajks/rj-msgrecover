import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { DarkThemeColors } from '../src/theme/colors';

export default function SplashScreen() {
  const router = useRouter();

  return (
    <View style={styles.container}>
      <View style={styles.logoContainer}>
        <Image
          source={require('../assets/logo.png')}
          style={styles.logoImage}
          resizeMode="contain"
        />
        <Text style={styles.title}>RJ MsgRecover</Text>
        <Text style={styles.tagline}>Your Messages. Preserved.</Text>
      </View>

      <View style={styles.disclaimerContainer}>
        <View style={styles.disclaimerHeader}>
          <Ionicons name="shield-checkmark" size={20} color={DarkThemeColors.primaryAccent} style={{ marginRight: 8 }} />
          <Text style={styles.disclaimerTitle}>Legitimate Personal Archive</Text>
        </View>
        <Text style={styles.disclaimerText}>
          Real-time notification capture with local AES-256 encryption & optional online MongoDB Atlas cloud synchronization.
        </Text>
      </View>

      <TouchableOpacity
        style={styles.ctaButton}
        activeOpacity={0.85}
        onPress={() => router.replace('/(tabs)')}
      >
        <Text style={styles.ctaButtonText}>Enter Dashboard</Text>
        <Ionicons name="arrow-forward" size={18} color="#FFFFFF" style={{ marginLeft: 8 }} />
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
  logoImage: {
    width: 88,
    height: 88,
    borderRadius: 22,
    marginBottom: 18,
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
  disclaimerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  disclaimerTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: DarkThemeColors.primaryAccent,
  },
  disclaimerText: {
    fontSize: 13,
    lineHeight: 19,
    color: DarkThemeColors.secondaryText,
  },
  ctaButton: {
    backgroundColor: DarkThemeColors.primaryAccent,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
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
