import { Device, IDeviceDocument } from '../../models/Device.js';
import { DeviceRecord } from '@rj-msgrecover/shared-types';

export class DeviceService {
  static formatDevice(device: IDeviceDocument): DeviceRecord {
    return {
      id: device._id.toString(),
      userId: device.userId.toString(),
      deviceName: device.deviceName,
      platform: device.platform,
      deviceFingerprint: device.deviceFingerprint,
      devicePublicKey: device.devicePublicKey,
      authorizationStatus: device.authorizationStatus,
      appVersion: device.appVersion,
      osVersion: device.osVersion,
      registeredAt: device.registeredAt.toISOString(),
      lastSeenAt: device.lastSeenAt.toISOString(),
    };
  }

  static async registerDevice(
    userId: string,
    data: {
      deviceName: string;
      platform: 'android' | 'ios' | 'other';
      deviceFingerprint: string;
      devicePublicKey: string;
      appVersion: string;
      osVersion: string;
    }
  ): Promise<DeviceRecord> {
    // Check if device with this fingerprint exists for the user
    let device = await Device.findOne({
      userId,
      deviceFingerprint: data.deviceFingerprint,
    });

    if (device) {
      device.deviceName = data.deviceName;
      device.devicePublicKey = data.devicePublicKey;
      device.appVersion = data.appVersion;
      device.osVersion = data.osVersion;
      device.lastSeenAt = new Date();
      await device.save();
      return this.formatDevice(device);
    }

    // Check if user currently has an authorized device
    const existingActive = await Device.findOne({
      userId,
      authorizationStatus: 'authorized',
    });

    // Auto-authorize if this is the user's first device; otherwise flag as pending
    const status = existingActive ? 'pending_authorization' : 'authorized';

    device = await Device.create({
      userId,
      ...data,
      authorizationStatus: status,
      registeredAt: new Date(),
      lastSeenAt: new Date(),
    });

    return this.formatDevice(device);
  }

  static async getMyAuthorizedDevice(userId: string): Promise<DeviceRecord | null> {
    const device = await Device.findOne({
      userId,
      authorizationStatus: 'authorized',
    });

    return device ? this.formatDevice(device) : null;
  }

  static async authorizeDevice(userId: string, deviceId: string): Promise<DeviceRecord> {
    const device = await Device.findOne({ _id: deviceId, userId });
    if (!device) {
      const error: any = new Error('Device not found');
      error.code = 'DEVICE_NOT_FOUND';
      error.statusCode = 404;
      throw error;
    }

    // Strict single-active-device policy: Revoke all other active devices for this user
    await Device.updateMany(
      { userId, _id: { $ne: device._id }, authorizationStatus: 'authorized' },
      { $set: { authorizationStatus: 'revoked' } }
    );

    device.authorizationStatus = 'authorized';
    device.lastSeenAt = new Date();
    await device.save();

    return this.formatDevice(device);
  }

  static async revokeDevice(userId: string, deviceId: string): Promise<DeviceRecord> {
    const device = await Device.findOne({ _id: deviceId, userId });
    if (!device) {
      const error: any = new Error('Device not found');
      error.code = 'DEVICE_NOT_FOUND';
      error.statusCode = 404;
      throw error;
    }

    device.authorizationStatus = 'revoked';
    await device.save();

    return this.formatDevice(device);
  }

  static async updateHeartbeat(userId: string, deviceId: string): Promise<{ active: boolean }> {
    const device = await Device.findOne({ _id: deviceId, userId });
    if (!device) {
      const error: any = new Error('Device not found');
      error.code = 'DEVICE_NOT_FOUND';
      error.statusCode = 404;
      throw error;
    }

    device.lastSeenAt = new Date();
    await device.save();

    return { active: device.authorizationStatus === 'authorized' };
  }
}
