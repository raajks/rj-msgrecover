import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  TouchableOpacity,
  Image,
  Modal,
  Dimensions,
  Share,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../src/theme/ThemeContext';
import {
  MessageRepository,
  ConversationThread,
  LocalMessage,
} from '../../src/repositories/MessageRepository';

const { width } = Dimensions.get('window');

export default function ChatConversationScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();

  const [conversation, setConversation] = useState<ConversationThread | null>(null);
  const [singleMessage, setSingleMessage] = useState<LocalMessage | null>(null);
  const [loading, setLoading] = useState(true);

  // Full Screen Photo Modal state
  const [viewPhoto, setViewPhoto] = useState<{
    uri: string;
    sender?: string;
    time?: string;
  } | null>(null);

  const scrollViewRef = useRef<ScrollView>(null);

  useEffect(() => {
    async function loadData() {
      if (!id) return;
      try {
        // 1. Try finding conversation thread
        const thread = await MessageRepository.getConversationById(id);
        if (thread) {
          setConversation(thread);
        } else {
          // 2. Fallback to single message
          const msg = await MessageRepository.getById(id);
          if (msg) {
            setSingleMessage(msg);
          }
        }
      } catch (e) {
        console.warn('Error loading chat:', e);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [id]);

  const handleShareMedia = async (uri: string, title: string) => {
    try {
      await Share.share({
        url: uri,
        message: `Recovered media from ${title} via RJ MsgRecover`,
      });
    } catch {}
  };

  const getAppMeta = (pkg: string) => {
    if (pkg.includes('whatsapp')) return { name: 'WhatsApp', color: '#25D366', icon: 'logo-whatsapp' as const };
    if (pkg.includes('snapchat')) return { name: 'Snapchat', color: '#FFFC00', icon: 'chatbubbles' as const };
    if (pkg.includes('telegram')) return { name: 'Telegram', color: '#0088cc', icon: 'paper-plane' as const };
    if (pkg.includes('instagram')) return { name: 'Instagram', color: '#E1306C', icon: 'logo-instagram' as const };
    if (pkg.includes('messaging') || pkg.includes('sms')) return { name: 'Messages', color: '#9C27B0', icon: 'chatbox-ellipses' as const };
    return { name: 'App', color: '#00A884', icon: 'chatbubble' as const };
  };

  const formatMsgTime = (timestamp: number) => {
    return new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const formatMsgDate = (timestamp: number) => {
    const d = new Date(timestamp);
    const today = new Date();
    if (d.toDateString() === today.toDateString()) return 'Today';
    const yesterday = new Date(today);
    yesterday.setDate(today.getDate() - 1);
    if (d.toDateString() === yesterday.toDateString()) return 'Yesterday';
    return d.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
  };

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: '#0B141B' }]}>
        <ActivityIndicator size="large" color="#00A884" />
      </View>
    );
  }

  // Conversation data or synthesized single message thread
  const messagesList: LocalMessage[] = conversation
    ? conversation.messages
    : singleMessage
    ? [singleMessage]
    : [];

  const chatTitle = conversation?.title || singleMessage?.conversationTitle || singleMessage?.senderName || 'Chat';
  const chatPkg = conversation?.sourcePackage || singleMessage?.sourcePackage || 'com.whatsapp';
  const appMeta = getAppMeta(chatPkg);
  const firstLetter = (chatTitle.charAt(0) || 'U').toUpperCase();

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: '#0B141B' }]}>
      {/* WhatsApp / Instagram Style Top Header */}
      <View style={styles.chatHeader}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backButton}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons name="arrow-back" size={24} color="#E9EDEF" />
        </TouchableOpacity>

        <View style={styles.headerAvatar}>
          <Text style={styles.headerAvatarText}>{firstLetter}</Text>
        </View>

        <View style={styles.headerTitleCol}>
          <Text style={styles.headerTitleText} numberOfLines={1}>
            {chatTitle}
          </Text>
          <View style={styles.headerSubRow}>
            <Ionicons name={appMeta.icon} size={11} color={appMeta.color} style={{ marginRight: 4 }} />
            <Text style={styles.headerSubText}>
              {appMeta.name} • {messagesList.length} message{messagesList.length !== 1 ? 's' : ''} recovered
            </Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.headerActionButton}
          onPress={() => {
            Alert.alert(
              chatTitle,
              `App: ${appMeta.name}\nTotal Messages: ${messagesList.length}\nStorage: Local Secure AES-256`
            );
          }}
        >
          <Ionicons name="information-circle-outline" size={22} color="#8696A0" />
        </TouchableOpacity>
      </View>

      {/* Chat Messages Feed */}
      <ScrollView
        ref={scrollViewRef}
        contentContainerStyle={styles.chatContent}
        onContentSizeChange={() => scrollViewRef.current?.scrollToEnd({ animated: false })}
      >
        {/* Date Divider Pill */}
        <View style={styles.datePillWrapper}>
          <View style={styles.datePill}>
            <Text style={styles.datePillText}>
              {messagesList.length > 0 ? formatMsgDate(messagesList[0].receivedAt) : 'Today'}
            </Text>
          </View>
        </View>

        {/* Security Notice Pill */}
        <View style={styles.securityNoticeBox}>
          <Ionicons name="lock-closed" size={13} color="#E9EDEF" style={{ marginRight: 6 }} />
          <Text style={styles.securityNoticeText}>
            Messages and photos captured safely from notification shade. Stored offline in encrypted vault.
          </Text>
        </View>

        {/* Message Bubbles */}
        {messagesList.map((item, index) => {
          const isDeleted =
            item.deletionStatus.includes('cancelled') || item.deletionStatus.includes('dismissed');
          const timeStr = formatMsgTime(item.receivedAt);
          const showSenderName = conversation?.isGroup && item.senderName && item.senderName !== chatTitle;

          return (
            <View key={item.id || index} style={styles.messageBubbleWrapper}>
              <View style={styles.incomingBubble}>
                {/* Group Sender Name in Accent Color */}
                {showSenderName && (
                  <Text style={styles.senderHeaderName}>{item.senderName}</Text>
                )}

                {/* Recovered Photo / Image Attachment */}
                {item.attachmentUri && (
                  <TouchableOpacity
                    activeOpacity={0.9}
                    onPress={() =>
                      setViewPhoto({
                        uri: item.attachmentUri!,
                        sender: item.senderName,
                        time: timeStr,
                      })
                    }
                    style={styles.bubbleImageContainer}
                  >
                    <Image
                      source={{ uri: item.attachmentUri }}
                      style={styles.bubbleImage}
                      resizeMode="cover"
                    />
                    <View style={styles.imageOverlayBadge}>
                      <Ionicons name="expand" size={13} color="#FFFFFF" />
                      <Text style={styles.imageOverlayBadgeText}>Tap to View Photo</Text>
                    </View>
                  </TouchableOpacity>
                )}

                {/* Document Attachment Indicator */}
                {item.attachmentMimeType && !item.attachmentMimeType.startsWith('image/') && (
                  <TouchableOpacity
                    style={styles.docBox}
                    onPress={() => item.attachmentUri && handleShareMedia(item.attachmentUri, item.senderName)}
                  >
                    <Ionicons name="document-text" size={24} color="#FF9900" style={{ marginRight: 8 }} />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.docNameText} numberOfLines={1}>
                        {item.attachmentUri?.split('/').pop() || 'Document'}
                      </Text>
                      <Text style={styles.docMimeText}>{item.attachmentMimeType}</Text>
                    </View>
                  </TouchableOpacity>
                )}

                {/* Message Body Text */}
                {item.messageText ? (
                  <Text style={styles.bubbleText}>{item.messageText}</Text>
                ) : null}

                {/* Deleted Message Badge */}
                {isDeleted && (
                  <View style={styles.deletedPill}>
                    <Ionicons name="trash-outline" size={12} color="#FF5252" style={{ marginRight: 4 }} />
                    <Text style={styles.deletedPillText}>Preserved (Deleted in chat)</Text>
                  </View>
                )}

                {/* Bubble Footer: Timestamp & Verified Double Check */}
                <View style={styles.bubbleFooter}>
                  <Text style={styles.bubbleTime}>{timeStr}</Text>
                  <Ionicons name="checkmark-done" size={14} color="#53BDEB" style={{ marginLeft: 4 }} />
                </View>
              </View>
            </View>
          );
        })}
      </ScrollView>

      {/* Bottom Read-only Bar */}
      <View style={styles.bottomBar}>
        <Ionicons name="shield-checkmark" size={16} color="#00A884" style={{ marginRight: 8 }} />
        <Text style={styles.bottomBarText}>
          Read-Only Recovery Mode • Preserved independently of {appMeta.name}
        </Text>
      </View>

      {/* FULL SCREEN PHOTO VIEWER MODAL */}
      <Modal
        visible={viewPhoto !== null}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setViewPhoto(null)}
      >
        <View style={styles.photoModalBackdrop}>
          <View style={styles.photoModalHeader}>
            <TouchableOpacity onPress={() => setViewPhoto(null)} style={styles.photoModalCloseBtn}>
              <Ionicons name="close" size={26} color="#FFFFFF" />
            </TouchableOpacity>

            <View style={{ flex: 1, marginHorizontal: 12 }}>
              <Text style={styles.photoModalTitle} numberOfLines={1}>
                {viewPhoto?.sender || chatTitle}
              </Text>
              <Text style={styles.photoModalSub}>{viewPhoto?.time || ''}</Text>
            </View>

            <TouchableOpacity
              onPress={() => viewPhoto && handleShareMedia(viewPhoto.uri, chatTitle)}
              style={styles.photoModalShareBtn}
            >
              <Ionicons name="share-outline" size={22} color="#FFFFFF" />
            </TouchableOpacity>
          </View>

          <View style={styles.photoModalBody}>
            {viewPhoto?.uri ? (
              <Image
                source={{ uri: viewPhoto.uri }}
                style={styles.photoModalFullImage}
                resizeMode="contain"
              />
            ) : null}
          </View>

          <View style={styles.photoModalFooter}>
            <TouchableOpacity
              style={styles.savePhotoButton}
              onPress={() => {
                Alert.alert('Preserved Photo', `Saved locally at:\n${viewPhoto?.uri}`);
              }}
            >
              <Ionicons name="download-outline" size={18} color="#FFFFFF" style={{ marginRight: 6 }} />
              <Text style={styles.savePhotoBtnText}>Saved in App Storage</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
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
  // WhatsApp Style Header
  chatHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1F2C34',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#2B3942',
  },
  backButton: {
    padding: 6,
    marginRight: 6,
  },
  headerAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#164E37',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  headerAvatarText: {
    color: '#00A884',
    fontSize: 18,
    fontWeight: '800',
  },
  headerTitleCol: {
    flex: 1,
  },
  headerTitleText: {
    color: '#E9EDEF',
    fontSize: 16,
    fontWeight: '700',
  },
  headerSubRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  headerSubText: {
    color: '#8696A0',
    fontSize: 12,
  },
  headerActionButton: {
    padding: 6,
  },
  // Chat Content
  chatContent: {
    paddingHorizontal: 14,
    paddingVertical: 14,
    paddingBottom: 40,
  },
  datePillWrapper: {
    alignItems: 'center',
    marginBottom: 12,
  },
  datePill: {
    backgroundColor: '#182229',
    paddingVertical: 4,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#222E35',
  },
  datePillText: {
    color: '#8696A0',
    fontSize: 12,
    fontWeight: '600',
  },
  securityNoticeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#182229',
    borderRadius: 10,
    padding: 10,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#233038',
  },
  securityNoticeText: {
    color: '#8696A0',
    fontSize: 12,
    flex: 1,
    lineHeight: 16,
  },
  // Message Bubbles (WhatsApp Incoming Style)
  messageBubbleWrapper: {
    marginBottom: 10,
    alignItems: 'flex-start',
  },
  incomingBubble: {
    backgroundColor: '#202C33',
    borderRadius: 14,
    borderTopLeftRadius: 3,
    padding: 10,
    maxWidth: width * 0.82,
    borderWidth: 1,
    borderColor: '#2A3942',
  },
  senderHeaderName: {
    color: '#00A884',
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 4,
  },
  bubbleText: {
    color: '#E9EDEF',
    fontSize: 15,
    lineHeight: 21,
    marginBottom: 4,
  },
  bubbleImageContainer: {
    borderRadius: 10,
    overflow: 'hidden',
    marginBottom: 6,
    position: 'relative',
    backgroundColor: '#00000040',
  },
  bubbleImage: {
    width: width * 0.72,
    height: 200,
    borderRadius: 10,
  },
  imageOverlayBadge: {
    position: 'absolute',
    bottom: 6,
    right: 6,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.65)',
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: 6,
    gap: 4,
  },
  imageOverlayBadgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '600',
  },
  docBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#182229',
    padding: 8,
    borderRadius: 8,
    marginBottom: 6,
  },
  docNameText: {
    color: '#E9EDEF',
    fontSize: 13,
    fontWeight: '700',
  },
  docMimeText: {
    color: '#8696A0',
    fontSize: 11,
  },
  deletedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FF525215',
    paddingVertical: 3,
    paddingHorizontal: 6,
    borderRadius: 6,
    marginTop: 4,
    alignSelf: 'flex-start',
  },
  deletedPillText: {
    color: '#FF5252',
    fontSize: 11,
    fontWeight: '600',
  },
  bubbleFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    marginTop: 2,
  },
  bubbleTime: {
    color: '#8696A0',
    fontSize: 11,
  },
  // Bottom Bar
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1F2C34',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderTopWidth: 1,
    borderTopColor: '#2B3942',
  },
  bottomBarText: {
    color: '#8696A0',
    fontSize: 12,
  },
  // Photo Modal
  photoModalBackdrop: {
    flex: 1,
    backgroundColor: '#000000F5',
  },
  photoModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 48,
    paddingBottom: 14,
    backgroundColor: '#111B21',
  },
  photoModalCloseBtn: {
    padding: 4,
  },
  photoModalTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  photoModalSub: {
    color: '#8696A0',
    fontSize: 12,
  },
  photoModalShareBtn: {
    padding: 4,
  },
  photoModalBody: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoModalFullImage: {
    width: '100%',
    height: '100%',
  },
  photoModalFooter: {
    padding: 16,
    backgroundColor: '#111B21',
    alignItems: 'center',
  },
  savePhotoButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#00A884',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 24,
  },
  savePhotoBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
});
