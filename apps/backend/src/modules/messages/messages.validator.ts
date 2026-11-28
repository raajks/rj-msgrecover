import { z } from 'zod';

export const syncMessageItemSchema = z.object({
  eventId: z.string().min(1, 'Event UUID is required for idempotency'),
  sourcePackage: z.string().min(1, 'Source package is required'),
  sourceAppName: z.string().min(1, 'Source app display name is required'),
  senderName: z.string().min(1, 'Sender name is required'),
  conversationTitle: z.string().optional().nullable(),
  messageText: z.string().optional().nullable(),
  messageType: z.enum(['text', 'media', 'system', 'call_log']).default('text'),
  receivedAt: z.number().int().positive('Received timestamp must be a positive integer'),
  capturedAt: z.number().int().positive('Captured timestamp must be a positive integer'),
  deletionStatus: z.enum([
    'active',
    'notification_dismissed_by_user',
    'notification_cancelled_by_system',
    'removed_from_shade',
    'unknown',
  ]).default('active'),
  isGroupConversation: z.boolean().default(false),
  captureCompleteness: z.enum(['full', 'partial_text', 'title_only', 'metadata_only']).default('full'),
});

export const syncBatchSchema = z.object({
  body: z.object({
    messages: z.array(syncMessageItemSchema).min(1, 'At least one message is required for sync'),
  }),
});

export const listMessagesQuerySchema = z.object({
  query: z.object({
    page: z.string().optional().transform((v) => (v ? parseInt(v, 10) : 1)),
    limit: z.string().optional().transform((v) => (v ? parseInt(v, 10) : 20)),
    sourcePackage: z.string().optional(),
    senderName: z.string().optional(),
    search: z.string().optional(),
    backupStatus: z.enum(['pending', 'uploading', 'synced', 'failed', 'excluded']).optional(),
  }),
});

export const messageIdParamSchema = z.object({
  params: z.object({
    id: z.string().min(1, 'Message ID is required'),
  }),
});
