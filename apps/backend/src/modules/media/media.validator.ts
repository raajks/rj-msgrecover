import { z } from 'zod';

export const requestUploadSignatureSchema = z.object({
  body: z.object({
    originalFilename: z.string().min(1, 'Original filename is required').max(255),
    mimeType: z.string().min(1, 'MIME type is required'),
    fileSize: z.number().int().positive('File size must be positive'),
    mediaCategory: z.enum(['image', 'video', 'document', 'audio', 'voice_note', 'other']),
    checksumSha256: z.string().length(64, 'SHA-256 checksum must be 64 characters hex'),
    messageId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid message MongoDB ID').optional(),
  }),
});

export const completeUploadSchema = z.object({
  body: z.object({
    originalName: z.string().min(1).max(255),
    mimeType: z.string().min(1),
    fileSize: z.number().int().positive(),
    mediaCategory: z.enum(['image', 'video', 'document', 'audio', 'voice_note', 'other']),
    cloudAssetId: z.string().min(1, 'Cloud asset ID / public ID is required'),
    resourceType: z.enum(['image', 'raw', 'video']).default('image'),
    checksumSha256: z.string().length(64),
    messageId: z.string().regex(/^[0-9a-fA-F]{24}$/).optional(),
    encryptionMetadata: z
      .object({
        algorithm: z.enum(['AES-256-GCM']),
        iv: z.string().min(1),
        authTag: z.string().min(1),
        keyDerivationSalt: z.string().min(1),
      })
      .optional(),
  }),
});

export const listMediaQuerySchema = z.object({
  query: z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    category: z.enum(['image', 'video', 'document', 'audio', 'voice_note', 'other']).optional(),
    backupStatus: z.enum(['pending', 'uploading', 'synced', 'failed', 'excluded']).optional(),
  }),
});

export const mediaIdParamSchema = z.object({
  params: z.object({
    id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid media ID format'),
  }),
});

export type RequestUploadSignatureInput = z.infer<typeof requestUploadSignatureSchema>['body'];
export type CompleteUploadInput = z.infer<typeof completeUploadSchema>['body'];
export type ListMediaQueryInput = z.infer<typeof listMediaQuerySchema>['query'];
