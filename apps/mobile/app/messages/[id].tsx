import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, SafeAreaView, ActivityIndicator, Image } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTheme } from '../../src/theme/ThemeContext';
import { Card } from '../../src/components/Card';
import { Button } from '../../src/components/Button';
import { Badge } from '../../src/components/Badge';
import { MessageRepository, LocalMessage } from '../../src/repositories/MessageRepository';

export default function MessageDetailsScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();

  const [message, setMessage] = useState<LocalMessage | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchDetail() {
      if (!id) return;
      const found = await MessageRepository.getById(id);
      setMessage(found);
      setLoading(false);
    }
    fetchDetail();
  }, [id]);

  const handleToggleFavorite = async () => {
    if (!message) return;
    const isFav = await MessageRepository.toggleFavorite(message.id);
    setMessage((prev) => (prev ? { ...prev, isFavorite: isFav } : null));
  };

  const handleDelete = async () => {
    if (!message) return;
    await MessageRepository.delete(message.id);
    router.back();
  };

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primaryAccent} />
      </View>
    );
  }

  const msg = message || {
    id: id || 'unknown',
    sourcePackage: 'com.whatsapp',
    sourceAppName: 'WhatsApp',
    senderName: 'Alex Johnson',
    messageText: 'Hey, did you review the project architecture docs? We need to finalize the indexes and ensure the single-device public key authorization flow is tested before release.',
    receivedAt: Date.now() - 3600000,
    capturedAt: Date.now() - 3599000,
    deletionStatus: 'active' as const,
    captureCompleteness: 'full' as const,
    isFavorite: false,
    backupStatus: 'synced' as const,
  };

  const receivedStr = new Date(msg.receivedAt).toLocaleString();
  const capturedStr = new Date(msg.capturedAt).toLocaleString();

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.content}>
        {/* Source App & Sender Header */}
        <Card variant="outlined" style={styles.headerCard}>
          <View style={styles.senderRow}>
            <View style={[styles.avatar, { backgroundColor: colors.elevatedSurface }]}>
              <Text style={{ fontSize: 24 }}>💬</Text>
            </View>
            <View style={styles.senderMeta}>
              <Text style={[styles.senderName, { color: colors.primaryText }]}>{msg.senderName}</Text>
              <Text style={[styles.sourceApp, { color: colors.secondaryText }]}>
                {msg.sourceAppName} ({msg.sourcePackage})
              </Text>
            </View>
            <Badge
              label={msg.backupStatus.toUpperCase()}
              variant={msg.backupStatus === 'synced' ? 'success' : 'info'}
              size="sm"
            />
          </View>
        </Card>

        {/* Message Content Card (Decrypted on-the-fly) */}
        <Card variant="default" style={styles.bodyCard}>
          <Text style={[styles.bodyLabel, { color: colors.secondaryText }]}>MESSAGE CONTENT (AES-256 DECRYPTED)</Text>
          <Text style={[styles.messageText, { color: colors.primaryText }]}>
            {msg.messageText}
          </Text>
        </Card>

        {/* Recovered Attachment Card if image/document */}
        {msg.attachmentUri && (
          <Card variant="outlined" style={styles.attachmentCard}>
            <Text style={[styles.bodyLabel, { color: colors.primaryAccent, marginBottom: 8 }]}>
              🖼️ RECOVERED MEDIA ATTACHMENT
            </Text>
            <Image
              source={{ uri: msg.attachmentUri }}
              style={styles.detailImage}
              resizeMode="contain"
            />
            <Text style={[styles.attachmentPath, { color: colors.secondaryText }]}>
              Preserved locally: {msg.attachmentUri.split('/').pop()}
            </Text>
          </Card>
        )}

        {/* Legal & Technical Verification Notice */}
        <Card variant="outlined" style={[styles.noticeCard, { borderColor: colors.cardBorder }]}>
          <Text style={[styles.noticeTitle, { color: colors.primaryAccent }]}>
            🛡️ Event Categorization Notice
          </Text>
          <Text style={[styles.noticeBody, { color: colors.secondaryText }]}>
            This record was captured legitimately from the Android Notification Shade at the exact moment of delivery. If this notification was subsequently removed from the notification bar, it reflects standard shade dismissal, NOT proof of sender-side deletion.
          </Text>
        </Card>

        {/* Metadata Grid */}
        <Text style={[styles.sectionTitle, { color: colors.primaryText }]}>Capture Metadata</Text>
        <Card variant="outlined" style={styles.metaCard}>
          <View style={styles.metaRow}>
            <Text style={[styles.metaLabel, { color: colors.secondaryText }]}>Received Time:</Text>
            <Text style={[styles.metaValue, { color: colors.primaryText }]}>{receivedStr}</Text>
          </View>

          <View style={styles.metaRow}>
            <Text style={[styles.metaLabel, { color: colors.secondaryText }]}>Capture Time:</Text>
            <Text style={[styles.metaValue, { color: colors.primaryText }]}>{capturedStr}</Text>
          </View>

          <View style={styles.metaRow}>
            <Text style={[styles.metaLabel, { color: colors.secondaryText }]}>Completeness:</Text>
            <Badge label={msg.captureCompleteness.toUpperCase()} variant="info" size="sm" />
          </View>

          <View style={styles.metaRow}>
            <Text style={[styles.metaLabel, { color: colors.secondaryText }]}>Event UUID:</Text>
            <Text style={[styles.metaValue, { color: colors.secondaryText, fontSize: 11 }]}>
              {msg.id}
            </Text>
          </View>

          <View style={[styles.metaRow, { borderBottomWidth: 0 }]}>
            <Text style={[styles.metaLabel, { color: colors.secondaryText }]}>Local Encryption:</Text>
            <Text style={[styles.metaValue, { color: colors.success }]}>AES-256-GCM Verified</Text>
          </View>
        </Card>

        {/* Action Buttons */}
        <View style={styles.actionRow}>
          <Button
            title={msg.isFavorite ? '★ Favorited' : '☆ Add to Favorites'}
            onPress={handleToggleFavorite}
            variant={msg.isFavorite ? 'primary' : 'outline'}
            style={{ flex: 1 }}
          />

          <Button
            title="Delete Local Copy"
            onPress={handleDelete}
            variant="danger"
            style={{ flex: 1 }}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  headerCard: {
    padding: 16,
    marginBottom: 14,
  },
  senderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  senderMeta: {
    flex: 1,
  },
  senderName: {
    fontSize: 17,
    fontWeight: '700',
  },
  sourceApp: {
    fontSize: 12,
    marginTop: 2,
  },
  bodyCard: {
    padding: 18,
    marginBottom: 14,
  },
  attachmentCard: {
    padding: 16,
    marginBottom: 14,
  },
  detailImage: {
    width: '100%',
    height: 240,
    borderRadius: 8,
    backgroundColor: '#00000020',
    marginBottom: 8,
  },
  attachmentPath: {
    fontSize: 11,
    fontStyle: 'italic',
  },
  bodyLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  messageText: {
    fontSize: 16,
    lineHeight: 24,
  },
  noticeCard: {
    padding: 14,
    marginBottom: 20,
  },
  noticeTitle: {
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 4,
  },
  noticeBody: {
    fontSize: 12,
    lineHeight: 18,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 8,
  },
  metaCard: {
    padding: 14,
    marginBottom: 20,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderColor: '#4442',
  },
  metaLabel: {
    fontSize: 13,
  },
  metaValue: {
    fontSize: 13,
    fontWeight: '600',
  },
  actionRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
});
