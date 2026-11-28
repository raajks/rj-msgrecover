import mongoose, { Document, Schema, Types } from 'mongoose';
import {
  MediaCategory,
  BackupStatus,
  EncryptionMetadata,
} from '@rj-msgrecover/shared-types';

export interface IMediaDocument extends Document {
  userId: Types.ObjectId;
  deviceId: Types.ObjectId;
  messageId?: Types.ObjectId;
  originalName: string;
  mimeType: string;
  fileSize: number;
  mediaCategory: MediaCategory;
  cloudAssetId?: string;
  resourceType: 'image' | 'raw' | 'video';
  encryptionMetadata?: EncryptionMetadata;
  backupStatus: BackupStatus;
  checksumSha256: string;
  createdAt: Date;
  updatedAt: Date;
}

const EncryptionMetadataSchema = new Schema<EncryptionMetadata>(
  {
    algorithm: { type: String, enum: ['AES-256-GCM'], default: 'AES-256-GCM' },
    iv: { type: String, required: true },
    authTag: { type: String, required: true },
    keyDerivationSalt: { type: String, required: true },
  },
  { _id: false }
);

const MediaSchema = new Schema<IMediaDocument>(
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
    },
    messageId: {
      type: Schema.Types.ObjectId,
      ref: 'Message',
      index: true,
    },
    originalName: {
      type: String,
      required: [true, 'Original filename is required'],
      trim: true,
    },
    mimeType: {
      type: String,
      required: [true, 'MIME type is required'],
    },
    fileSize: {
      type: Number,
      required: [true, 'File size in bytes is required'],
      min: 0,
    },
    mediaCategory: {
      type: String,
      enum: ['image', 'video', 'document', 'audio', 'voice_note', 'other'],
      required: [true, 'Media category is required'],
      index: true,
    },
    cloudAssetId: {
      type: String,
      trim: true,
    },
    resourceType: {
      type: String,
      enum: ['image', 'raw', 'video'],
      default: 'image',
    },
    encryptionMetadata: {
      type: EncryptionMetadataSchema,
    },
    backupStatus: {
      type: String,
      enum: ['pending', 'uploading', 'synced', 'failed', 'excluded'],
      default: 'pending',
    },
    checksumSha256: {
      type: String,
      required: [true, 'SHA-256 checksum is required for verification'],
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

// Compound indexes for user media queries
MediaSchema.index({ userId: 1, mediaCategory: 1, createdAt: -1 });
MediaSchema.index({ userId: 1, checksumSha256: 1 });

export const Media = mongoose.model<IMediaDocument>('Media', MediaSchema);
