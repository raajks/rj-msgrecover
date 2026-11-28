import mongoose, { Document, Schema, Types } from 'mongoose';

export interface IConsentLogDocument extends Document {
  userId: Types.ObjectId;
  deviceId: Types.ObjectId;
  consentVersion: string;
  disclosureVersion: string;
  notificationAccessGranted: boolean;
  cloudBackupAccepted: boolean;
  mediaAccessGranted: boolean;
  acceptedAt: Date;
  revokedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const ConsentLogSchema = new Schema<IConsentLogDocument>(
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
    consentVersion: {
      type: String,
      required: [true, 'Consent policy version is required'],
    },
    disclosureVersion: {
      type: String,
      required: [true, 'In-app disclosure version is required'],
    },
    notificationAccessGranted: {
      type: Boolean,
      required: true,
    },
    cloudBackupAccepted: {
      type: Boolean,
      required: true,
    },
    mediaAccessGranted: {
      type: Boolean,
      required: true,
    },
    acceptedAt: {
      type: Date,
      default: Date.now,
    },
    revokedAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  }
);

ConsentLogSchema.index({ userId: 1, consentVersion: 1 });

export const ConsentLog = mongoose.model<IConsentLogDocument>('ConsentLog', ConsentLogSchema);
