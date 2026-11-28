import { z } from 'zod';

export const logSyncBatchSchema = z.object({
  body: z.object({
    recordIds: z.array(z.string().min(1)).min(1, 'At least one record ID is required'),
    syncType: z.enum(['message', 'media', 'preference', 'consent']),
    status: z.enum(['queued', 'in_progress', 'completed', 'failed']),
    errorCode: z.string().optional(),
    errorMessage: z.string().optional(),
  }),
});

export const syncLogsQuerySchema = z.object({
  query: z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(20),
    status: z.enum(['queued', 'in_progress', 'completed', 'failed']).optional(),
  }),
});

export type LogSyncBatchInput = z.infer<typeof logSyncBatchSchema>['body'];
export type SyncLogsQueryInput = z.infer<typeof syncLogsQuerySchema>['query'];
