export const Platform = {
  OS: 'android',
  select: (obj: any) => obj.android ?? obj.default,
};

export const NativeModules = {
  RJNotificationModule: {
    isPermissionGranted: jest.fn().mockResolvedValue(true),
    isListenerConnected: jest.fn().mockResolvedValue(true),
    openPermissionSettings: jest.fn().mockResolvedValue(true),
    getSupportedPackages: jest.fn().mockResolvedValue([
      'com.whatsapp',
      'org.telegram.messenger',
    ]),
    setSupportedPackages: jest.fn().mockResolvedValue(true),
  },
};

export class NativeEventEmitter {
  constructor(_nativeModule?: any) {}
  addListener = jest.fn().mockReturnValue({
    remove: jest.fn(),
  });
}
