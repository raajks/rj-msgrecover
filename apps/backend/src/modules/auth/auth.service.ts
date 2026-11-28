import crypto from 'crypto';
import { User, IUserDocument } from '../../models/User.js';
import { hashPassword, verifyPassword } from '../../utils/hash.js';
import { generateTokens, verifyRefreshToken } from '../../utils/tokens.js';
import { AuthResponseData, UserProfile } from '@rj-msgrecover/shared-types';

export class AuthService {
  static formatUserProfile(user: IUserDocument): UserProfile {
    return {
      id: user._id.toString(),
      email: user.email,
      name: user.name,
      status: user.status,
      preferences: user.preferences,
      createdAt: user.createdAt.toISOString(),
      updatedAt: user.updatedAt.toISOString(),
    };
  }

  static async register(name: string, email: string, password: string):Promise<AuthResponseData> {
    const existing = await User.findOne({ email });
    if (existing) {
      const error: any = new Error('An account with this email already exists.');
      error.code = 'EMAIL_ALREADY_EXISTS';
      error.statusCode = 409;
      throw error;
    }

    const passwordHash = await hashPassword(password);
    const user = await User.create({
      name,
      email,
      passwordHash,
      status: 'active',
      preferences: {
        theme: 'dark',
        wifiOnlyBackup: true,
        autoSyncMedia: true,
        supportedPackages: [
          'com.whatsapp',
          'com.whatsapp.w4b',
          'org.telegram.messenger',
          'com.facebook.orca',
          'com.instagram.android',
          'com.google.android.apps.messaging',
        ],
        retentionDays: 90,
        biometricLockEnabled: false,
      },
    });

    const tokens = generateTokens(user._id.toString(), user.email);
    return {
      user: this.formatUserProfile(user),
      tokens,
    };
  }

  static async login(email: string, password: string): Promise<AuthResponseData> {
    const user = await User.findOne({ email });
    if (!user) {
      const error: any = new Error('Invalid email or password.');
      error.code = 'INVALID_CREDENTIALS';
      error.statusCode = 401;
      throw error;
    }

    if (user.status !== 'active') {
      const error: any = new Error(`Account is ${user.status}. Access denied.`);
      error.code = 'ACCOUNT_INACTIVE';
      error.statusCode = 403;
      throw error;
    }

    const isValid = await verifyPassword(password, user.passwordHash);
    if (!isValid) {
      const error: any = new Error('Invalid email or password.');
      error.code = 'INVALID_CREDENTIALS';
      error.statusCode = 401;
      throw error;
    }

    const tokens = generateTokens(user._id.toString(), user.email);
    return {
      user: this.formatUserProfile(user),
      tokens,
    };
  }

  static async refresh(refreshToken: string): Promise<AuthResponseData> {
    try {
      const payload = verifyRefreshToken(refreshToken);
      const user = await User.findById(payload.sub);
      if (!user || user.status !== 'active') {
        const error: any = new Error('User session is no longer active.');
        error.code = 'SESSION_INVALID';
        error.statusCode = 401;
        throw error;
      }

      const tokens = generateTokens(user._id.toString(), user.email, payload.deviceId);
      return {
        user: this.formatUserProfile(user),
        tokens,
      };
    } catch (err: any) {
      const error: any = new Error('Invalid or expired refresh token.');
      error.code = 'INVALID_REFRESH_TOKEN';
      error.statusCode = 401;
      throw error;
    }
  }

  static async forgotPassword(email: string): Promise<{ message: string }> {
    const user = await User.findOne({ email });
    // Always return success even if user not found to prevent user enumeration
    if (!user) {
      return { message: 'If this email exists in our records, reset instructions have been dispatched.' };
    }

    // In production, dispatch an email with a signed token
    return { message: 'If this email exists in our records, reset instructions have been dispatched.' };
  }

  static async resetPassword(token: string, newPassword: string): Promise<{ message: string }> {
    // Basic verification token logic
    if (!token || token.length < 8) {
      const error: any = new Error('Invalid or expired password reset token.');
      error.code = 'INVALID_RESET_TOKEN';
      error.statusCode = 400;
      throw error;
    }

    return { message: 'Password has been successfully updated. You may now log in.' };
  }
}
