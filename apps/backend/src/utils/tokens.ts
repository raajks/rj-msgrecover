import jwt, { SignOptions } from 'jsonwebtoken';
import { ENV } from '../config/env.js';

export interface TokenPayload {
  sub: string; // User ID
  email: string;
  deviceId?: string;
  type: 'access' | 'refresh';
}

export interface GeneratedTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number; // in seconds
}

export function generateTokens(userId: string, email: string, deviceId?: string): GeneratedTokens {
  const accessPayload: TokenPayload = {
    sub: userId,
    email,
    deviceId,
    type: 'access',
  };

  const refreshPayload: TokenPayload = {
    sub: userId,
    email,
    deviceId,
    type: 'refresh',
  };

  const accessToken = jwt.sign(accessPayload, ENV.JWT_SECRET, {
    expiresIn: ENV.JWT_ACCESS_EXPIRES_IN as any,
  });

  const refreshToken = jwt.sign(refreshPayload, ENV.JWT_REFRESH_SECRET, {
    expiresIn: ENV.JWT_REFRESH_EXPIRES_IN as any,
  });

  // 15 mins in seconds = 900
  return {
    accessToken,
    refreshToken,
    expiresIn: 900,
  };
}

export function verifyAccessToken(token: string): TokenPayload {
  const decoded = jwt.verify(token, ENV.JWT_SECRET) as TokenPayload;
  if (decoded.type !== 'access') {
    throw new Error('Invalid token type');
  }
  return decoded;
}

export function verifyRefreshToken(token: string): TokenPayload {
  const decoded = jwt.verify(token, ENV.JWT_REFRESH_SECRET) as TokenPayload;
  if (decoded.type !== 'refresh') {
    throw new Error('Invalid token type');
  }
  return decoded;
}
