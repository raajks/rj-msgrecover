import mongoose, { Document, Schema, Types } from 'mongoose';
import {
  DeletionStatus,
  BackupStatus,
  CaptureCompletenessStatus,
} from '@rj-msgrecover/shared-types';

export interface IMessageDocument extends Document {
  userId: Types.ObjectId;
  deviceId: Types.ObjectId;
  eventId: string;
  sourcePackage: string;
  sourceAppName: string;
  senderName: string;
  conversationTitle?: string;
  messageText?: string;
  messageType: 'text' | 'media' | 'system' | 'call_log';
  receivedAt: Date;
  capturedAt: Date;
  deletionStatus: DeletionStatus;
  isGroupConversation: boolean;
  mediaIds: Types.ObjectId[];
  backupStatus: BackupStatus;
  captureCompleteness: CaptureCompletenessStatus;
  isFavorite: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const MessageSchema = new Schema<IMessageDocument>(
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
    eventId: {
      type: String,
      required: [true, 'Client event UUID is required for idempotency'],
      trim: true,
    },
    sourcePackage: {
      type: String,
      required: [true, 'Source package identifier is required'],
      index: true,
    },
    sourceAppName: {
      type: String,
      required: [true, 'Source app display name is required'],
    },
    senderName: {
      type: String,
      required: [true, 'Sender name is required'],
      index: true,
    },
    conversationTitle: {
      type: String,
      default: '',
    },
    messageText: {
      type: String,
      default: '',
    },
    messageType: {
      type: String,
      enum: ['text', 'media', 'system', 'call_log'],
      default: 'text',
    },
    receivedAt: {
      type: Date,
      required: [true, 'Notification received timestamp is required'],
      index: true,
    },
    capturedAt: {
      type: Date,
      required: [true, 'Local capture timestamp is required'],
    },
    deletionStatus: {
      type: String,
      enum: [
        'active',
        'notification_dismissed_by_user',
        'notification_cancelled_by_system',
        'removed_from_shade',
        'unknown',
      ],
      default: 'active',
    },
    isGroupConversation: {
      type: Boolean,
      default: false,
    },
    mediaIds: [
      {
        type: Schema.Types.ObjectId,
        ref: 'Media',
      },
    ],
    backupStatus: {
      type: String,
      enum: ['pending', 'uploading', 'synced', 'failed', 'excluded'],
      default: 'synced',
    },
    captureCompleteness: {
      type: String,
      enum: ['full', 'partial_text', 'title_only', 'metadata_only'],
      default: 'full',
    },
    isFavorite: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

// Compound indexes for high-performance querying and idempotency
MessageSchema.index({ userId: 1, eventId: 1 }, { unique: true });
MessageSchema.index({ userId: 1, receivedAt: -1 });
MessageSchema.index({ userId: 1, sourcePackage: 1, receivedAt: -1 });
MessageSchema.index({ userId: 1, senderName: 1, receivedAt: -1 });

export const Message = mongoose.model<IMessageDocument>('Message', MessageSchema);
