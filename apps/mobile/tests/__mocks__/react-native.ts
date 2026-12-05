export const Platform = {
  OS: 'android',
  Version: 34,
  select: (obj: any) => obj.android ?? obj.default,
};

/** Native capture store used by the tests: push rows here, the service drains and acks them. */
export const nativeStore = {
  events: [] as any[],
  media: [] as any[],
  ackedEvents: [] as string[],
  ackedMedia: [] as string[],
  reset() {
    this.events = [];
    this.media = [];
    this.ackedEvents = [];
    this.ackedMedia = [];
  },
};

export const NativeModules = {
  RJNotificationModule: {
    isPermissionGranted: jest.fn().mockResolvedValue(true),
    isListenerConnected: jest.fn().mockResolvedValue(true),
    ensureListenerBound: jest.fn().mockResolvedValue(true),
    openPermissionSettings: jest.fn().mockResolvedValue(true),
    hasStorageAccess: jest.fn().mockResolvedValue(true),
    scanMediaNow: jest.fn().mockResolvedValue(true),
    getSupportedPackages: jest.fn().mockResolvedValue(['com.whatsapp', 'org.telegram.messenger']),
    setSupportedPackages: jest.fn().mockResolvedValue(true),
    drainPendingEvents: jest.fn().mockImplementation(async () =>
      nativeStore.events.filter((e) => !nativeStore.ackedEvents.includes(e.eventId))
    ),
    ackEvents: jest.fn().mockImplementation(async (ids: string[]) => {
      nativeStore.ackedEvents.push(...ids);
      return true;
    }),
    drainCapturedMedia: jest.fn().mockImplementation(async () =>
      nativeStore.media.filter((m) => !nativeStore.ackedMedia.includes(m.mediaId))
    ),
    ackMedia: jest.fn().mockImplementation(async (ids: string[]) => {
      nativeStore.ackedMedia.push(...ids);
      return true;
    }),
  },
};

export class NativeEventEmitter {
  constructor(_nativeModule?: any) {}
  addListener = jest.fn().mockReturnValue({
    remove: jest.fn(),
  });
}

export const AppState = {
  addEventListener: jest.fn().mockReturnValue({ remove: jest.fn() }),
};

export const PermissionsAndroid = {
  PERMISSIONS: { READ_EXTERNAL_STORAGE: 'android.permission.READ_EXTERNAL_STORAGE' },
  RESULTS: { GRANTED: 'granted' },
  request: jest.fn().mockResolvedValue('granted'),
};
