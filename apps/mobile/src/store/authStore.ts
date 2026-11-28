import { create } from 'zustand';
import { UserProfile, AuthTokens } from '@rj-msgrecover/shared-types';

interface AuthState {
  user: UserProfile | null;
  activeDeviceId: string | null;
  tokens: AuthTokens | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  setAuth: (user: UserProfile, tokens: AuthTokens, activeDeviceId?: string) => void;
  setActiveDeviceId: (deviceId: string) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  activeDeviceId: null,
  tokens: null,
  isAuthenticated: false,
  isLoading: false,
  setAuth: (user, tokens, activeDeviceId) =>
    set({ user, tokens, isAuthenticated: true, activeDeviceId: activeDeviceId || null }),
  setActiveDeviceId: (activeDeviceId) => set({ activeDeviceId }),
  logout: () => set({ user: null, tokens: null, activeDeviceId: null, isAuthenticated: false }),
}));
