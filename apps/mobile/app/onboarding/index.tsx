import React, { useState } from 'react';
import { View, Text, StyleSheet, SafeAreaView, Dimensions, Image } from 'react-native';
import { useRouter } from 'expo-router';
import { useTheme } from '../../src/theme/ThemeContext';
import { Button } from '../../src/components/Button';
import { Card } from '../../src/components/Card';

const SLIDES = [
  {
    badge: '01 / ARCHIVE',
    title: 'Your Messages.\nPreserved.',
    description:
      'Capture and archive notification messages from your chosen messaging apps before they disappear from your notification shade.',
    highlight: 'Legitimate personal notification archive for device owners.',
  },
  {
    badge: '02 / BOUNDARIES',
    title: 'Transparent\nSecurity.',
    description:
      'We strictly respect Android privacy. We never hack third-party databases, bypass end-to-end encryption, or access hidden files.',
    highlight: 'Only accessible notification events are captured.',
  },
  {
    badge: '03 / ENCRYPTED',
    title: 'Owner-Controlled\nPrivacy.',
    description:
      'All local data is encrypted with AES-256-GCM. Optional cloud backup is bound to your single authorized hardware device.',
    highlight: 'Your data belongs exclusively to you.',
  },
];

export default function OnboardingScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const [currentSlide, setCurrentSlide] = useState(0);

  const isLast = currentSlide === SLIDES.length - 1;

  const handleNext = () => {
    if (isLast) {
      router.push('/onboarding/permission-setup');
    } else {
      setCurrentSlide((prev) => prev + 1);
    }
  };

  const slide = SLIDES[currentSlide];

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <Text style={[styles.stepIndicator, { color: colors.primaryAccent }]}>
          {slide.badge}
        </Text>
        <Text
          style={[styles.skipText, { color: colors.secondaryText }]}
          onPress={() => router.push('/onboarding/permission-setup')}
        >
          Skip
        </Text>
      </View>

      <View style={styles.content}>
        <View
          style={[
            styles.illustrationBox,
            { backgroundColor: colors.surface, borderColor: colors.cardBorder },
          ]}
        >
          {currentSlide === 0 ? (
            <Image
              source={require('../../assets/logo.png')}
              style={{ width: 84, height: 84, borderRadius: 20 }}
              resizeMode="contain"
            />
          ) : (
            <View style={[styles.iconCircle, { backgroundColor: colors.primaryAccent }]}>
              <Text style={styles.iconText}>{currentSlide === 1 ? '🛡️' : '🔐'}</Text>
            </View>
          )}
        </View>

        <Text style={[styles.title, { color: colors.primaryText }]}>{slide.title}</Text>
        <Text style={[styles.description, { color: colors.secondaryText }]}>
          {slide.description}
        </Text>

        <Card variant="outlined" style={styles.highlightCard}>
          <Text style={[styles.highlightText, { color: colors.primaryAccent }]}>
            💡 {slide.highlight}
          </Text>
        </Card>
      </View>

      <View style={styles.footer}>
        <View style={styles.dotsRow}>
          {SLIDES.map((_, idx) => (
            <View
              key={idx}
              style={[
                styles.dot,
                {
                  backgroundColor:
                    idx === currentSlide ? colors.primaryAccent : colors.divider,
                  width: idx === currentSlide ? 24 : 8,
                },
              ]}
            />
          ))}
        </View>

        <Button
          title={isLast ? 'Continue to Permissions' : 'Next Step'}
          onPress={handleNext}
          size="lg"
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'space-between',
    paddingHorizontal: 24,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 24,
  },
  stepIndicator: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1,
  },
  skipText: {
    fontSize: 14,
    fontWeight: '600',
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    paddingVertical: 20,
  },
  illustrationBox: {
    width: 90,
    height: 90,
    borderRadius: 24,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  iconCircle: {
    width: 54,
    height: 54,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconText: {
    fontSize: 24,
  },
  title: {
    fontSize: 32,
    fontWeight: '800',
    lineHeight: 40,
    letterSpacing: -0.5,
    marginBottom: 12,
  },
  description: {
    fontSize: 16,
    lineHeight: 24,
    marginBottom: 20,
  },
  highlightCard: {
    marginTop: 8,
    padding: 14,
  },
  highlightText: {
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 18,
  },
  footer: {
    paddingBottom: 32,
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
    gap: 6,
  },
  dot: {
    height: 8,
    borderRadius: 4,
  },
});
