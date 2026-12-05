import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Image,
  Dimensions,
  ActivityIndicator,
} from 'react-native';
import { useLocalSearchParams, useRouter, Stack } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import {
  MessageRepository,
  ConversationThread,
  LocalMessage,
} from '../../src/repositories/MessageRepository';
import { NotificationService } from '../../src/services/NotificationService';
import { FileActions, formatBytes } from '../../src/services/FileActions';
import { MediaViewer, ViewerItem } from '../../src/components/MediaViewer';
import { appMetaFor } from '../../src/theme/appMeta';

const { width } = Dimensions.get('window');

type Row =
  | { kind: 'date'; key: string; label: string }
  | { kind: 'msg'; key: string; msg: LocalMessage };

const GENERIC_MEDIA_TEXT =
  /^(📷|🎥|📹|🎤|🎙️?|🎵|🎧|📄|📎|👾)?\s*(photo|video|gif|audio|voice message|document|image|sticker)?\s*(\(\d+:\d+\))?$/i;

function dayLabel(ts: number): string {
  const d = new Date(ts);
  const today = new Date();
  if (d.toDateString() === today.toDateString()) return 'Today';
  const y = new Date(today);
  y.setDate(today.getDate() - 1);
  if (d.toDateString() === y.toDateString()) return 'Yesterday';
  return d.toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' });
}

function timeLabel(ts: number): string {
  return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function kindOf(m: LocalMessage): 'image' | 'video' | 'audio' | 'document' | null {
  const mime = m.attachmentMimeType || '';
  if (m.attachmentUri) {
    if (mime.startsWith('image/')) return 'image';
    if (mime.startsWith('video/')) return 'video';
    if (mime.startsWith('audio/')) return 'audio';
    return 'document';
  }
  return null;
}

export default function ChatConversationScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();

  const [conversation, setConversation] = useState<ConversationThread | null>(null);
  const [loading, setLoading] = useState(true);
  const [viewer, setViewer] = useState<ViewerItem | null>(null);

  const load = useCallback(async () => {
    if (!id) return;
    try {
      let thread = await MessageRepository.getConversationById(id);
      if (!thread) {
        // Opened from a single message (dashboard / search): show its whole chat.
        const msg = await MessageRepository.getById(id);
        if (msg) {
          thread = await MessageRepository.getConversationById(MessageRepository.conversationIdForMessage(msg));
        }
      }
      setConversation(thread);
    } catch (e) {
      console.warn('Error loading chat:', e);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
    return NotificationService.subscribe(load);
  }, [load]);

  const rows: Row[] = useMemo(() => {
    if (!conversation) return [];
    const out: Row[] = [];
    let lastDay = '';
    for (const m of conversation.messages) {
      const day = new Date(m.receivedAt).toDateString();
      if (day !== lastDay) {
        out.push({ kind: 'date', key: `d-${day}`, label: dayLabel(m.receivedAt) });
        lastDay = day;
      }
      out.push({ kind: 'msg', key: m.id, msg: m });
    }
    return out.reverse(); // inverted list: newest at the bottom
  }, [conversation]);

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: '#0B141B' }]}>
        <ActivityIndicator size="large" color="#00A884" />
      </View>
    );
  }

  const title = conversation?.title || 'Chat';
  const appMeta = appMetaFor(conversation?.sourcePackage || '');

  const renderAttachment = (m: LocalMessage, outgoing: boolean) => {
    const kind = kindOf(m);
    const uri = m.attachmentUri!;
    const subtitle = `${m.senderName} • ${dayLabel(m.receivedAt)} ${timeLabel(m.receivedAt)}`;

    if (kind === 'image') {
      return (
        <TouchableOpacity
          activeOpacity={0.9}
          style={styles.mediaBox}
          onPress={() => setViewer({ uri, mimeType: m.attachmentMimeType, name: m.attachmentName || 'Photo', subtitle })}
        >
          <Image source={{ uri }} style={styles.mediaImage} resizeMode="cover" />
        </TouchableOpacity>
      );
    }
    if (kind === 'video') {
      return (
        <TouchableOpacity
          activeOpacity={0.9}
          style={styles.mediaBox}
          onPress={() =>
            setViewer({
              uri,
              thumbnailUri: m.thumbnailUri,
              mimeType: m.attachmentMimeType,
              name: m.attachmentName || 'Video',
              subtitle,
            })
          }
        >
          {m.thumbnailUri ? (
            <Image source={{ uri: m.thumbnailUri }} style={styles.mediaImage} resizeMode="cover" />
          ) : (
            <View style={[styles.mediaImage, styles.mediaPlaceholder]}>
              <Ionicons name="videocam" size={40} color="#8696A0" />
            </View>
          )}
          <View style={styles.playBadge}>
            <Ionicons name="play" size={26} color="#FFFFFF" />
          </View>
        </TouchableOpacity>
      );
    }
    const isAudio = kind === 'audio';
    const ext = (m.attachmentName || uri).split('.').pop()?.toUpperCase().slice(0, 4) || 'FILE';
    return (
      <TouchableOpacity
        style={[styles.fileBox, outgoing && { backgroundColor: '#025144' }]}
        activeOpacity={0.8}
        onPress={() =>
          isAudio
            ? FileActions.open(uri, m.attachmentMimeType)
            : FileActions.showMenu(uri, m.attachmentName || 'Document', m.attachmentMimeType, formatBytes(m.attachmentSize))
        }
        onLongPress={() => FileActions.showMenu(uri, m.attachmentName || 'File', m.attachmentMimeType, formatBytes(m.attachmentSize))}
      >
        <View style={[styles.fileIcon, isAudio && { backgroundColor: '#00A88430' }]}>
          {isAudio ? (
            <Ionicons name={m.mediaHint === 'voice' ? 'mic' : 'play'} size={22} color="#00A884" />
          ) : (
            <Text style={styles.fileExt}>{ext}</Text>
          )}
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.fileName} numberOfLines={2}>
            {isAudio ? (m.mediaHint === 'voice' ? 'Voice message' : m.attachmentName || 'Audio') : m.attachmentName || 'Document'}
          </Text>
          <Text style={styles.fileMeta}>
            {[formatBytes(m.attachmentSize), isAudio ? 'Tap to play' : 'Tap to open / save'].filter(Boolean).join(' • ')}
          </Text>
        </View>
        <TouchableOpacity
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          onPress={() => FileActions.saveToPhone(uri, m.attachmentName, m.attachmentMimeType)}
        >
          <Ionicons name="download-outline" size={20} color="#8696A0" />
        </TouchableOpacity>
      </TouchableOpacity>
    );
  };

  const renderMessage = (m: LocalMessage) => {
    if (m.deletionStatus === 'deletion_notice') {
      return (
        <View style={styles.noticeWrap}>
          <View style={styles.noticePill}>
            <Ionicons name="ban-outline" size={13} color="#FFB4A9" style={{ marginRight: 6 }} />
            <Text style={styles.noticeText}>
              {m.senderName} deleted a message at {timeLabel(m.receivedAt)}. The original is kept above.
            </Text>
          </View>
        </View>
      );
    }

    const outgoing = m.senderName === 'You';
    const hasFile = !!m.attachmentUri;
    const pendingMedia = !hasFile && !!m.mediaHint;
    const showText = !!m.messageText && !(hasFile && GENERIC_MEDIA_TEXT.test(m.messageText.trim()));
    const deleted = m.deletionStatus === 'deleted_by_sender';

    return (
      <View style={[styles.bubbleRow, outgoing ? { alignItems: 'flex-end' } : { alignItems: 'flex-start' }]}>
        <View
          style={[
            styles.bubble,
            outgoing ? styles.bubbleOut : styles.bubbleIn,
            deleted && styles.bubbleDeleted,
          ]}
        >
          {conversation?.isGroup && !outgoing && (
            <Text style={styles.senderName}>{m.senderName}</Text>
          )}

          {hasFile && renderAttachment(m, outgoing)}

          {pendingMedia && (
            <View style={styles.pendingBox}>
              <Ionicons name="cloud-offline-outline" size={16} color="#8696A0" style={{ marginRight: 6 }} />
              <Text style={styles.pendingText}>
                {m.mediaHint === 'document' && m.attachmentName ? m.attachmentName : 'File'} not saved yet — it is copied
                when the chat app downloads it (turn on auto-download and All files access).
              </Text>
            </View>
          )}

          {showText ? <Text style={styles.bubbleText}>{m.messageText}</Text> : null}

          {deleted && (
            <View style={styles.deletedPill}>
              <Ionicons name="trash-outline" size={12} color="#FF6B6B" style={{ marginRight: 4 }} />
              <Text style={styles.deletedText}>Deleted by sender • preserved here</Text>
            </View>
          )}

          <Text style={styles.bubbleTime}>{timeLabel(m.receivedAt)}</Text>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: '#0B141B' }]} edges={['top', 'bottom']}>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
          <Ionicons name="arrow-back" size={24} color="#E9EDEF" />
        </TouchableOpacity>
        {conversation?.avatarUri ? (
          <Image source={{ uri: conversation.avatarUri }} style={styles.headerAvatar} />
        ) : (
          <View style={[styles.headerAvatar, styles.avatarFallback]}>
            <Text style={styles.avatarLetter}>{(title.charAt(0) || '?').toUpperCase()}</Text>
          </View>
        )}
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle} numberOfLines={1}>
            {title}
          </Text>
          <View style={styles.headerSubRow}>
            <Ionicons name={appMeta.icon} size={11} color={appMeta.color} style={{ marginRight: 4 }} />
            <Text style={styles.headerSub} numberOfLines={1}>
              {appMeta.name} • {conversation?.totalMessages ?? 0} saved
              {conversation && conversation.deletedCount > 0 ? ` • ${conversation.deletedCount} deleted by sender` : ''}
            </Text>
          </View>
        </View>
      </View>

      {conversation ? (
        <FlatList
          data={rows}
          inverted
          keyExtractor={(r) => r.key}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) =>
            item.kind === 'date' ? (
              <View style={styles.dateWrap}>
                <Text style={styles.dateText}>{item.label}</Text>
              </View>
            ) : (
              renderMessage(item.msg)
            )
          }
        />
      ) : (
        <View style={styles.center}>
          <Text style={{ color: '#8696A0' }}>This chat has no saved messages.</Text>
        </View>
      )}

      <View style={styles.bottomBar}>
        <Ionicons name="lock-closed" size={13} color="#00A884" style={{ marginRight: 6 }} />
        <Text style={styles.bottomText}>Read-only copy saved on this phone</Text>
      </View>

      <MediaViewer item={viewer} onClose={() => setViewer(null)} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1F2C34',
    paddingHorizontal: 10,
    paddingVertical: 10,
  },
  backBtn: { padding: 6, marginRight: 4 },
  headerAvatar: { width: 40, height: 40, borderRadius: 20, marginRight: 10 },
  avatarFallback: { backgroundColor: '#164E37', alignItems: 'center', justifyContent: 'center' },
  avatarLetter: { color: '#00A884', fontSize: 18, fontWeight: '800' },
  headerTitle: { color: '#E9EDEF', fontSize: 16, fontWeight: '700' },
  headerSubRow: { flexDirection: 'row', alignItems: 'center', marginTop: 2 },
  headerSub: { color: '#8696A0', fontSize: 12, flexShrink: 1 },
  listContent: { paddingHorizontal: 10, paddingVertical: 12 },
  dateWrap: { alignItems: 'center', marginVertical: 10 },
  dateText: {
    color: '#8696A0',
    fontSize: 12,
    backgroundColor: '#182229',
    paddingVertical: 4,
    paddingHorizontal: 12,
    borderRadius: 10,
    overflow: 'hidden',
  },
  bubbleRow: { marginBottom: 6 },
  bubble: { borderRadius: 12, padding: 8, maxWidth: width * 0.8, minWidth: 80 },
  bubbleIn: { backgroundColor: '#202C33', borderTopLeftRadius: 3 },
  bubbleOut: { backgroundColor: '#005C4B', borderTopRightRadius: 3 },
  bubbleDeleted: { borderWidth: 1, borderColor: '#FF6B6B60' },
  senderName: { color: '#53BDEB', fontSize: 12, fontWeight: '700', marginBottom: 3 },
  bubbleText: { color: '#E9EDEF', fontSize: 15, lineHeight: 21 },
  bubbleTime: { color: '#8696A0', fontSize: 10, alignSelf: 'flex-end', marginTop: 3 },
  mediaBox: { borderRadius: 8, overflow: 'hidden', marginBottom: 4 },
  mediaImage: { width: width * 0.68, height: width * 0.68, borderRadius: 8, backgroundColor: '#00000040' },
  mediaPlaceholder: { alignItems: 'center', justifyContent: 'center' },
  playBadge: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    marginTop: -26,
    marginLeft: -26,
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: 'rgba(0,0,0,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  fileBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#182229',
    borderRadius: 8,
    padding: 8,
    marginBottom: 4,
    width: width * 0.68,
  },
  fileIcon: {
    width: 42,
    height: 42,
    borderRadius: 8,
    backgroundColor: '#FF990025',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  fileExt: { color: '#FF9900', fontSize: 11, fontWeight: '800' },
  fileName: { color: '#E9EDEF', fontSize: 13, fontWeight: '700' },
  fileMeta: { color: '#8696A0', fontSize: 11, marginTop: 2 },
  pendingBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#00000030',
    borderRadius: 8,
    padding: 8,
    marginBottom: 4,
  },
  pendingText: { color: '#8696A0', fontSize: 11, flex: 1, lineHeight: 15 },
  deletedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: '#FF6B6B18',
    paddingVertical: 2,
    paddingHorizontal: 6,
    borderRadius: 6,
    marginTop: 4,
  },
  deletedText: { color: '#FF6B6B', fontSize: 11, fontWeight: '700' },
  noticeWrap: { alignItems: 'center', marginVertical: 6 },
  noticePill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#3A1F1F',
    borderRadius: 10,
    paddingVertical: 5,
    paddingHorizontal: 10,
    maxWidth: width * 0.9,
  },
  noticeText: { color: '#FFB4A9', fontSize: 12, flexShrink: 1 },
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1F2C34',
    paddingVertical: 9,
  },
  bottomText: { color: '#8696A0', fontSize: 12 },
});
