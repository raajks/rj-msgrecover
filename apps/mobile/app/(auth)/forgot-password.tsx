import React, { useState } from 'react';
import { View, Text, StyleSheet, SafeAreaView, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { useTheme } from '../../src/theme/ThemeContext';
import { Input } from '../../src/components/Input';
import { Button } from '../../src/components/Button';
import { Badge } from '../../src/components/Badge';

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const { colors } = useTheme();

  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = () => {
    if (!email) return;
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      setSubmitted(true);
    }, 800);
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.content}>
        <View style={styles.header}>
          <Badge label="RECOVERY" variant="warning" />
          <Text style={[styles.title, { color: colors.primaryText }]}>Reset Password</Text>
          <Text style={[styles.subtitle, { color: colors.secondaryText }]}>
            Enter your account email to receive a secure recovery code.
          </Text>
        </View>

        {submitted ? (
          <View style={[styles.successBox, { backgroundColor: colors.success + '20', borderColor: colors.success }]}>
            <Text style={[styles.successTitle, { color: colors.success }]}>Recovery Email Sent</Text>
            <Text style={[styles.successBody, { color: colors.primaryText }]}>
              If an account exists for {email}, you will receive password reset instructions shortly.
            </Text>
            <Button
              title="Return to Login"
              onPress={() => router.push('/(auth)/login')}
              variant="outline"
              style={{ marginTop: 16 }}
            />
          </View>
        ) : (
          <View style={styles.form}>
            <Input
              label="Email Address"
              placeholder="you@example.com"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
            />

            <Button
              title="Send Reset Instructions"
              onPress={handleSubmit}
              loading={loading}
              size="lg"
              style={{ marginTop: 12 }}
            />
          </View>
        )}

        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => router.push('/(auth)/login')}
        >
          <Text style={[styles.backText, { color: colors.secondaryText }]}>
            ← Back to Login
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: 24,
    flex: 1,
    justifyContent: 'center',
  },
  header: {
    marginBottom: 28,
  },
  title: {
    fontSize: 30,
    fontWeight: '800',
    marginTop: 10,
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 22,
  },
  form: {
    marginBottom: 24,
  },
  successBox: {
    padding: 20,
    borderRadius: 16,
    borderWidth: 1.5,
    marginBottom: 24,
  },
  successTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 6,
  },
  successBody: {
    fontSize: 13,
    lineHeight: 20,
  },
  backBtn: {
    alignSelf: 'center',
    padding: 8,
  },
  backText: {
    fontSize: 14,
    fontWeight: '600',
  },
});
