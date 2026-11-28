import { v2 as cloudinary } from 'cloudinary';
import { ENV } from './env.js';
import { logger } from '../utils/logger.js';

if (ENV.CLOUDINARY_CLOUD_NAME && ENV.CLOUDINARY_API_KEY && ENV.CLOUDINARY_API_SECRET) {
  cloudinary.config({
    cloud_name: ENV.CLOUDINARY_CLOUD_NAME,
    api_key: ENV.CLOUDINARY_API_KEY,
    api_secret: ENV.CLOUDINARY_API_SECRET,
    secure: true,
  });
  logger.info('Cloudinary SDK configured successfully');
} else {
  logger.warn('Cloudinary credentials missing in environment. Using simulated signature mode for dev/test.');
}

export interface UploadSignatureResponse {
  timestamp: number;
  signature: string;
  apiKey: string;
  cloudName: string;
  folder: string;
  publicId: string;
  type: 'authenticated';
}

export class CloudinaryService {
  /**
   * Generates backend-signed upload parameters
   * Crucial: API secret is NEVER exposed to the mobile app
   */
  static generateUploadSignature(userId: string, originalFilename: string): UploadSignatureResponse {
    const timestamp = Math.round(new Date().getTime() / 1000);
    const folder = `rj_msgrecover/users/${userId}/media`;
    const cleanName = originalFilename.replace(/[^a-zA-Z0-9_-]/g, '_');
    const publicId = `${folder}/${cleanName}_${Date.now()}`;

    const paramsToSign: Record<string, string | number> = {
      folder,
      public_id: publicId,
      timestamp,
      type: 'authenticated', // Restricts access to signed authenticated URLs
    };

    let signature = 'mock_signature_dev_mode';
    if (ENV.CLOUDINARY_API_SECRET) {
      signature = cloudinary.utils.api_sign_request(paramsToSign, ENV.CLOUDINARY_API_SECRET);
    }

    return {
      timestamp,
      signature,
      apiKey: ENV.CLOUDINARY_API_KEY || 'dev_mock_api_key',
      cloudName: ENV.CLOUDINARY_CLOUD_NAME || 'dev_mock_cloud',
      folder,
      publicId,
      type: 'authenticated',
    };
  }

  /**
   * Generates short-lived signed access URL for private media delivery
   */
  static generateAccessUrl(publicId: string, resourceType: 'image' | 'raw' | 'video' = 'image'): string {
    if (!ENV.CLOUDINARY_API_SECRET || !ENV.CLOUDINARY_CLOUD_NAME) {
      return `https://res.cloudinary.com/demo/${resourceType}/authenticated/${publicId}.jpg`;
    }

    // Signed URL with 10-minute expiry (600 seconds)
    const expiresAt = Math.round(new Date().getTime() / 1000) + 600;

    return cloudinary.url(publicId, {
      resource_type: resourceType,
      type: 'authenticated',
      sign_url: true,
      expires_at: expiresAt,
    });
  }

  /**
   * Deletes asset from Cloudinary
   */
  static async deleteAsset(publicId: string, resourceType: 'image' | 'raw' | 'video' = 'image'): Promise<boolean> {
    try {
      if (!ENV.CLOUDINARY_API_SECRET) return true;
      const res = await cloudinary.uploader.destroy(publicId, {
        resource_type: resourceType,
        type: 'authenticated',
      });
      return res.result === 'ok';
    } catch (err: any) {
      logger.error('Failed to delete asset from Cloudinary', { publicId, error: err.message });
      return false;
    }
  }
}
