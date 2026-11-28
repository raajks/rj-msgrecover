import { z } from 'zod';

export const recordConsentSchema = z.object({
  body: z.object({
    consentVersion: z.string().min(1, 'Consent policy version is required'),
    disclosureVersion: z.string().min(1, 'In-app disclosure version is required'),
    notificationAccessGranted: z.boolean(),
    cloudBackupAccepted: z.boolean(),
    mediaAccessGranted: z.boolean(),
    revoked: z.boolean().optional(),
  }),
});

export const deleteAccountSchema = z.object({
  body: z.object({
    confirmation: z.literal('DELETE MY ACCOUNT', {
      errorMap: () => ({ message: 'Confirmation must exactly match "DELETE MY ACCOUNT"' }),
    }),
    password: z.string().optional(),
  }),
});

export type RecordConsentInput = z.infer<typeof recordConsentSchema>['body'];
export type DeleteAccountInput = z.infer<typeof deleteAccountSchema>['body'];
