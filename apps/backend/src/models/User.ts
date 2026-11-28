import mongoose, { Document, Schema } from 'mongoose';
import { UserAccountStatus, UserPreferences } from '@rj-msgrecover/shared-types';

export interface IUserDocument extends Document {
  name: string;
  email: string;
  passwordHash: string;
  status: UserAccountStatus;
  preferences: UserPreferences;
  createdAt: Date;
  updatedAt: Date;
}

const UserPreferencesSchema = new Schema<UserPreferences>(
  {
    theme: { type: String, enum: ['light', 'dark', 'system'], default: 'dark' },
    wifiOnlyBackup: { type: Boolean, default: true },
    autoSyncMedia: { type: Boolean, default: true },
    supportedPackages: {
      type: [String],
      default: [
        'com.whatsapp',
        'com.whatsapp.w4b',
        'org.telegram.messenger',
        'com.facebook.orca',
        'com.instagram.android',
        'com.google.android.apps.messaging',
      ],
    },
    retentionDays: { type: Number, default: 90 },
    biometricLockEnabled: { type: Boolean, default: false },
  },
  { _id: false }
);

const UserSchema = new Schema<IUserDocument>(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: 2,
      maxlength: 100,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    passwordHash: {
      type: String,
      required: [true, 'Password hash is required'],
    },
    status: {
      type: String,
      enum: ['active', 'suspended', 'pending_deletion'],
      default: 'active',
      index: true,
    },
    preferences: {
      type: UserPreferencesSchema,
      default: () => ({}),
    },
  },
  {
    timestamps: true,
  }
);

export const User = mongoose.model<IUserDocument>('User', UserSchema);
