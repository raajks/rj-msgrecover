import React, { useState, useEffect } from 'react';
import { Modal, View, Text, Image, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { FileActions } from '../services/FileActions';

export interface ViewerItem {
  uri: string;
  /** For videos: still image shown in the viewer. */
  thumbnailUri?: string;
  mimeType?: string;
  name: string;
  subtitle?: string;
}

interface Props {
  item: ViewerItem | null;
  onClose: () => void;
}

/** Full screen viewer for preserved photos and videos with In-App Play / Save / Share / Open actions. */
export function MediaViewer({ item, onClose }: Props) {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [item?.uri]);

  const isVideo = !!item?.mimeType?.startsWith('video/') || /\.(mp4|3gp|mkv|webm|mov)$/i.test(item?.uri || '');
  const previewUri = isVideo ? item?.thumbnailUri : item?.uri;

  const handlePrimaryTap = () => {
    if (!item) return;
    if (isVideo) {
      FileActions.playVideo(item.uri, item.name, item.mimeType);
    }
  };

  return (
    <Modal visible={item !== null} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose} style={styles.iconBtn} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
            <Ionicons name="close" size={26} color="#FFFFFF" />
          </TouchableOpacity>
          <View style={{ flex: 1, marginHorizontal: 12 }}>
            <Text style={styles.title} numberOfLines={1}>
              {item?.name}
            </Text>
            {item?.subtitle ? (
              <Text style={styles.subtitle} numberOfLines={1}>
                {item.subtitle}
              </Text>
            ) : null}
          </View>
        </View>

        <TouchableOpacity
          style={styles.body}
          activeOpacity={isVideo ? 0.8 : 1}
          onPress={handlePrimaryTap}
        >
          {previewUri && !imgError ? (
            <Image
              source={{ uri: previewUri }}
              style={styles.image}
              resizeMode="contain"
              onError={() => setImgError(true)}
            />
          ) : (
            <View style={styles.fallbackBox}>
              <Ionicons name={isVideo ? 'videocam' : 'image'} size={76} color="#8696A0" />
              <Text style={styles.fallbackText}>
                {isVideo ? 'Tap Play to watch this video inside the app' : 'Image preview unavailable — try Open below'}
              </Text>
            </View>
          )}
          {isVideo && (
            <View style={styles.playOverlay}>
              <Ionicons name="play" size={42} color="#FFFFFF" />
            </View>
          )}
        </TouchableOpacity>

        <View style={styles.footer}>
          {isVideo && (
            <Action icon="play-circle-outline" label="Play" onPress={handlePrimaryTap} />
          )}
          <Action icon="download-outline" label="Save to phone" onPress={() => item && FileActions.saveToPhone(item.uri, item.name, item.mimeType)} />
          <Action icon="share-social-outline" label="Share" onPress={() => item && FileActions.share(item.uri, item.mimeType)} />
          <Action icon="open-outline" label="Open app" onPress={() => item && FileActions.open(item.uri, item.mimeType)} />
        </View>
      </View>
    </Modal>
  );
}

function Action({ icon, label, onPress }: { icon: keyof typeof Ionicons.glyphMap; label: string; onPress: () => void }) {
  return (
    <TouchableOpacity style={styles.action} onPress={onPress} activeOpacity={0.7}>
      <Ionicons name={icon} size={22} color="#FFFFFF" />
      <Text style={styles.actionText}>{label}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: '#000000F2' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 44,
    paddingBottom: 12,
    backgroundColor: '#111B21',
  },
  iconBtn: { padding: 4 },
  title: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
  subtitle: { color: '#8696A0', fontSize: 12, marginTop: 2 },
  body: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  image: { width: '100%', height: '100%' },
  fallbackBox: { alignItems: 'center', paddingHorizontal: 32 },
  fallbackText: { color: '#8696A0', fontSize: 13, textAlign: 'center', marginTop: 12 },
  playOverlay: {
    position: 'absolute',
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(0,0,0,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 14,
    paddingBottom: 24,
    backgroundColor: '#111B21',
  },
  action: { alignItems: 'center', paddingHorizontal: 12 },
  actionText: { color: '#E9EDEF', fontSize: 12, marginTop: 4, fontWeight: '600' },
});
