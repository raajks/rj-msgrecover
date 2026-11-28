import mongoose, { Document, Schema, Types } from 'mongoose';
import { SyncType, SyncLogStatus } from '@rj-msgrecover/shared-types';

export interface ISyncLogDocument extends Document {
  userId: Types.ObjectId;
  deviceId: Types.ObjectId;
  recordId: string;
  syncType: SyncType;
  status: SyncLogStatus;
  retryCount: number;
  lastAttemptAt?: Date;
  completedAt?: Date;
  errorCode?: string;
  errorMessage?: string;
  createdAt: Date;
  updatedAt: Date;
}

const SyncLogSchema = new Schema<ISyncLogDocument>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required'],
      index: true,
    },
    deviceId: {
      type: Schema.Types.ObjectId,
      ref: 'Device',
      required: [true, 'Device ID is required'],
      index: true,
    },
    recordId: {
      type: String,
      required: [true, 'Record ID is required'],
    },
    syncType: {
      type: String,
      enum: ['message', 'media', 'preference', 'consent'],
      required: [true, 'Sync type is required'],
    },
    status: {
      type: String,
      enum: ['queued', 'in_progress', 'completed', 'failed'],
      default: 'queued',
      index: true,
    },
    retryCount: {
      type: Number,
      default: 0,
    },
    lastAttemptAt: {
      type: Date,
    },
    completedAt: {
      type: Date,
    },
    errorCode: {
      type: String,
    },
    errorMessage: {
      type: String,
    },
  },
  {
    timestamps: true,
  }
);

SyncLogSchema.index({ userId: 1, deviceId: 1, status: 1 });

export const SyncLog = mongoose.model<ISyncLogDocument>('SyncLog', SyncLogSchema);
