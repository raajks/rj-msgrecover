import { Ionicons } from '@expo/vector-icons';

export interface AppMeta {
  name: string;
  color: string;
  icon: keyof typeof Ionicons.glyphMap;
}

/** Display name, brand colour and icon for a chat app package. */
export function appMetaFor(pkg: string, fallbackName?: string): AppMeta {
  const p = pkg.toLowerCase();
  if (p.includes('whatsapp.w4b')) return { name: 'WA Business', color: '#25D366', icon: 'logo-whatsapp' };
  if (p.includes('whatsapp')) return { name: 'WhatsApp', color: '#25D366', icon: 'logo-whatsapp' };
  if (p.includes('snapchat')) return { name: 'Snapchat', color: '#FFFC00', icon: 'logo-snapchat' };
  if (p.includes('telegram') || p.includes('challegram')) return { name: 'Telegram', color: '#2AABEE', icon: 'paper-plane' };
  if (p.includes('instagram')) return { name: 'Instagram', color: '#E1306C', icon: 'logo-instagram' };
  if (p.includes('facebook.orca') || p.includes('mlite')) return { name: 'Messenger', color: '#0084FF', icon: 'chatbubble-ellipses' };
  if (p.includes('facebook')) return { name: 'Facebook', color: '#1877F2', icon: 'logo-facebook' };
  if (p.includes('securesms')) return { name: 'Signal', color: '#3A76F0', icon: 'shield-checkmark' };
  if (p.includes('discord')) return { name: 'Discord', color: '#5865F2', icon: 'logo-discord' };
  if (p.includes('truecaller')) return { name: 'Truecaller', color: '#0087FF', icon: 'call' };
  if (p.includes('messaging') || p.includes('mms') || p.includes('sms'))
    return { name: 'SMS', color: '#9C27B0', icon: 'chatbox-ellipses' };
  return { name: fallbackName || 'App', color: '#00A884', icon: 'chatbubble' };
}
