import { useAuthStore } from '../store/authStore';

export interface ConsentParams {
  consentVersion?: string;
  disclosureVersion?: string;
  notificationAccessGranted: boolean;
  cloudBackupAccepted: boolean;
  mediaAccessGranted: boolean;
}

export class PrivacyService {
  private static getApiUrl(): string {
    return 'http://10.0.2.2:5000'; // Default host emulator loopback
  }

  private static getHeaders(): Record<string, string> {
    const auth = useAuthStore.getState();
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (auth.tokens?.accessToken) {
      headers['Authorization'] = `Bearer ${auth.tokens.accessToken}`;
    }
    if (auth.activeDeviceId) {
      headers['X-Device-Id'] = auth.activeDeviceId;
    }
    return headers;
  }

  static async recordConsent(params: ConsentParams): Promise<boolean> {
    try {
      const res = await fetch(`${this.getApiUrl()}/api/v1/privacy/consent`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify({
          consentVersion: params.consentVersion || '1.0.0',
          disclosureVersion: params.disclosureVersion || '1.0.0',
          notificationAccessGranted: params.notificationAccessGranted,
          cloudBackupAccepted: params.cloudBackupAccepted,
          mediaAccessGranted: params.mediaAccessGranted,
        }),
      });
      return res.ok;
    } catch {
      return false;
    }
  }

  static async getSummary(): Promise<any> {
    try {
      const res = await fetch(`${this.getApiUrl()}/api/v1/privacy/summary`, {
        method: 'GET',
        headers: this.getHeaders(),
      });
      if (!res.ok) return null;
      const data = await res.json();
      return data.data;
    } catch {
      return null;
    }
  }

  static async exportData(): Promise<any> {
    const res = await fetch(`${this.getApiUrl()}/api/v1/privacy/export`, {
      method: 'GET',
      headers: this.getHeaders(),
    });
    if (!res.ok) {
      throw new Error(`Export failed with HTTP ${res.status}`);
    }
    const data = await res.json();
    return data.data;
  }

  static async deleteAccount(confirmation = 'DELETE MY ACCOUNT'): Promise<boolean> {
    const res = await fetch(`${this.getApiUrl()}/api/v1/privacy/account`, {
      method: 'DELETE',
      headers: this.getHeaders(),
      body: JSON.stringify({ confirmation }),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error?.message || `Account deletion failed with HTTP ${res.status}`);
    }

    useAuthStore.getState().logout();
    return true;
  }
}
