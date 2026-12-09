import { Alert, Linking } from 'react-native';
import { RJNotificationListener } from '../../modules/rj-notification-listener';

function errorText(err: any): string {
  const code = err?.code as string | undefined;
  if (code === 'FILE_NOT_FOUND') return 'This file is no longer in the app storage.';
  if (code === 'NO_APP') return 'No app on this phone can open this file type.';
  return err?.message || 'Something went wrong.';
}

/** Open, play, save, share preserved files, and launch links / source apps. */
export const FileActions = {
  async open(uri: string, mimeType?: string | null) {
    try {
      await RJNotificationListener.openFile(uri, mimeType);
    } catch (err) {
      Alert.alert('Cannot open file', errorText(err));
    }
  },

  async playVideo(uri: string, title?: string | null, mimeType?: string | null) {
    try {
      if (RJNotificationListener.isAvailable) {
        await RJNotificationListener.playVideoInApp(uri, title);
      } else {
        await RJNotificationListener.openFile(uri, mimeType || 'video/mp4');
      }
    } catch {
      await FileActions.open(uri, mimeType || 'video/mp4');
    }
  },

  async openUrl(url: string) {
    try {
      await Linking.openURL(url);
    } catch {
      Alert.alert('Cannot open link', 'No app on this device can open this link.');
    }
  },

  async openSourceApp(packageName: string, deepLinkUrl?: string | null) {
    try {
      const ok = await RJNotificationListener.openExternalApp(packageName, deepLinkUrl);
      if (!ok && deepLinkUrl) {
        await Linking.openURL(deepLinkUrl);
      }
    } catch {
      if (deepLinkUrl) {
        Linking.openURL(deepLinkUrl).catch(() =>
          Alert.alert('Cannot open app', 'Please check if the app is installed.')
        );
      } else {
        Alert.alert('Cannot open app', 'Please check if the app is installed.');
      }
    }
  },

  async share(uri: string, mimeType?: string | null) {
    try {
      await RJNotificationListener.shareFile(uri, mimeType);
    } catch (err) {
      Alert.alert('Cannot share file', errorText(err));
    }
  },

  /** Copies the file to Gallery (photos/videos) or Downloads (everything else). */
  async saveToPhone(uri: string, name?: string | null, mimeType?: string | null) {
    try {
      const location = await RJNotificationListener.saveToDownloads(uri, name, mimeType);
      Alert.alert('Saved to phone', location ? `Saved to:\n${location}` : 'Saved.');
    } catch (err) {
      Alert.alert('Could not save', errorText(err));
    }
  },

  /** Action sheet with Open / Save / Share. */
  showMenu(uri: string, name: string, mimeType?: string | null, extraInfo?: string) {
    Alert.alert(name, extraInfo, [
      { text: 'Open', onPress: () => FileActions.open(uri, mimeType) },
      { text: 'Save to phone', onPress: () => FileActions.saveToPhone(uri, name, mimeType) },
      { text: 'Share', onPress: () => FileActions.share(uri, mimeType) },
    ], { cancelable: true });
  },
};

export function formatBytes(bytes?: number): string {
  if (!bytes || bytes <= 0) return '';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(k)), sizes.length - 1);
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}
