import mongoose, { Document, Schema, Types } from 'mongoose';
import { DeviceAuthorizationStatus } from '@rj-msgrecover/shared-types';

export interface IDeviceDocument extends Document {
  userId: Types.ObjectId;
  deviceName: string;
  platform: 'android' | 'ios' | 'other';
  deviceFingerprint: string;
  devicePublicKey: string;
  authorizationStatus: DeviceAuthorizationStatus;
  appVersion: string;
  osVersion: string;
  registeredAt: Date;
  lastSeenAt: Date;
}

const DeviceSchema = new Schema<IDeviceDocument>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required'],
      index: true,
    },
    deviceName: {
      type: String,
      required: [true, 'Device name is required'],
      trim: true,
      maxlength: 120,
    },
    platform: {
      type: String,
      enum: ['android', 'ios', 'other'],
      default: 'android',
    },
    deviceFingerprint: {
      type: String,
      required: [true, 'Device fingerprint is required'],
      trim: true,
    },
    devicePublicKey: {
      type: String,
      required: [true, 'Device public key is required for cryptographic verification'],
    },
    authorizationStatus: {
      type: String,
      enum: ['pending_authorization', 'authorized', 'revoked', 'inactive'],
      default: 'pending_authorization',
      index: true,
    },
    appVersion: {
      type: String,
      default: '1.0.0',
    },
    osVersion: {
      type: String,
      default: '',
    },
    registeredAt: {
      type: Date,
      default: Date.now,
    },
    lastSeenAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

// Compound index: A user has unique fingerprint bindings
DeviceSchema.index({ userId: 1, deviceFingerprint: 1 }, { unique: true });
// Single active authorized device rule enforcement index
DeviceSchema.index({ userId: 1, authorizationStatus: 1 });

export const Device = mongoose.model<IDeviceDocument>('Device', DeviceSchema);
