import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert } from 'react-native';
import { useTheme } from '../../src/theme/ThemeContext';
import { Card } from '../../src/components/Card';
import { Button } from '../../src/components/Button';
import { Badge } from '../../src/components/Badge';

export default function DeviceManagementScreen() {
  const { colors } = useTheme();

  const [revoked, setRevoked] = useState(false);

  const handleRevoke = () => {
    Alert.alert(
      'Revoke Device Authorization',
      'Are you sure you want to revoke this device? It will immediately lose synchronization access to your cloud account.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Revoke Access',
          style: 'destructive',
          onPress: () => setRevoked(true),
        },
      ]
    );
  };

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.primaryText }]}>Device Management</Text>
        <Text style={[styles.subtitle, { color: colors.secondaryText }]}>
          Cryptographic single-device binding and active authorization status
        </Text>
      </View>

      {/* Active Device Card */}
      <Card variant="outlined" style={[styles.deviceCard, { borderColor: revoked ? colors.error : colors.primaryAccent }]}>
        <View style={styles.topRow}>
          <View>
            <Text style={[styles.deviceName, { color: colors.primaryText }]}>Samsung Galaxy S24 Ultra</Text>
            <Text style={[styles.devicePlatform, { color: colors.secondaryText }]}>Android 14 (API 34) • App v1.0.0</Text>
          </View>
          <Badge
            label={revoked ? 'REVOKED' : 'CURRENT & AUTHORIZED'}
            variant={revoked ? 'error' : 'success'}
          />
        </View>

        <View style={styles.divider} />

        <View style={styles.infoRow}>
          <Text style={[styles.infoLabel, { color: colors.secondaryText }]}>Authorization Mode:</Text>
          <Text style={[styles.infoValue, { color: colors.primaryText }]}>Single-Active Hardware Bound</Text>
        </View>

        <View style={styles.infoRow}>
          <Text style={[styles.infoLabel, { color: colors.secondaryText }]}>Public Key Fingerprint:</Text>
          <Text style={[styles.infoValue, { color: colors.secondaryText, fontSize: 11 }]}>
            SHA256:7e8b94f...c1204d9a
          </Text>
        </View>

        <View style={styles.infoRow}>
          <Text style={[styles.infoLabel, { color: colors.secondaryText }]}>Last Heartbeat:</Text>
          <Text style={[styles.infoValue, { color: colors.success }]}>Active (2 mins ago)</Text>
        </View>

        <View style={[styles.infoRow, { borderBottomWidth: 0 }]}>
          <Text style={[styles.infoLabel, { color: colors.secondaryText }]}>Initial Registration:</Text>
          <Text style={[styles.infoValue, { color: colors.primaryText }]}>28 Nov 2026</Text>
        </View>
      </Card>

      {/* Security Explanation */}
      <Card variant="outlined" style={styles.policyCard}>
        <Text style={[styles.policyTitle, { color: colors.primaryAccent }]}>
          🔐 Single Device Enforcement Policy
        </Text>
        <Text style={[styles.policyBody, { color: colors.secondaryText }]}>
          To protect user privacy and prevent unauthorized account access, our backend strictly permits only ONE authorized device per user. If you switch to a new phone, the previous device must be revoked or replaced through public-key verification.
        </Text>
      </Card>

      {!revoked ? (
        <Button
          title="Revoke This Device"
          onPress={handleRevoke}
          variant="danger"
          style={{ marginTop: 12 }}
        />
      ) : (
        <Card variant="default" style={styles.revokedBox}>
          <Text style={[styles.revokedText, { color: colors.error }]}>
            This device has been revoked. Re-authorization via SMS/Email verification is required to resume cloud uploads.
          </Text>
        </Card>
      )}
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
    lineHeight: 18,
  },
  deviceCard: {
    padding: 18,
    marginBottom: 18,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 14,
  },
  deviceName: {
    fontSize: 16,
    fontWeight: '700',
  },
  devicePlatform: {
    fontSize: 12,
    marginTop: 3,
  },
  divider: {
    height: 1,
    backgroundColor: '#3333',
    marginVertical: 6,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderColor: '#3333',
  },
  infoLabel: {
    fontSize: 13,
  },
  infoValue: {
    fontSize: 13,
    fontWeight: '600',
  },
  policyCard: {
    padding: 16,
    marginBottom: 16,
  },
  policyTitle: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 6,
  },
  policyBody: {
    fontSize: 12,
    lineHeight: 18,
  },
  revokedBox: {
    padding: 16,
    borderRadius: 14,
    marginTop: 12,
  },
  revokedText: {
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
    lineHeight: 19,
  },
});
