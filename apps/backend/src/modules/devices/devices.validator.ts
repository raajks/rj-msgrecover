import { z } from 'zod';

export const registerDeviceSchema = z.object({
  body: z.object({
    deviceName: z.string().trim().min(1, 'Device name is required').max(120),
    platform: z.enum(['android', 'ios', 'other']).default('android'),
    deviceFingerprint: z.string().trim().min(8, 'Device fingerprint must be at least 8 characters'),
    devicePublicKey: z.string().trim().min(16, 'Cryptographic public key required for signature verification'),
    appVersion: z.string().default('1.0.0'),
    osVersion: z.string().default(''),
  }),
});

export const authorizeDeviceSchema = z.object({
  body: z.object({
    deviceId: z.string().min(1, 'Device ID is required'),
  }),
});

export const revokeDeviceSchema = z.object({
  body: z.object({
    deviceId: z.string().min(1, 'Device ID is required'),
  }),
});
