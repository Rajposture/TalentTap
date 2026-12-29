import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface AdminProfile {
  name: string;
  email: string;
  role: 'Recruiter Admin';
}

export const DEMO_ADMIN_EMAIL =
  (import.meta.env.VITE_DEMO_ADMIN_EMAIL as string | undefined)?.trim() || 'admin@talenttap.in';
export const DEMO_ADMIN_PASSWORD =
  (import.meta.env.VITE_DEMO_ADMIN_PASSWORD as string | undefined)?.trim() || 'TalentTap@2026';

const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL as string | undefined)
  ?.trim()
  .replace(/\/+$/, '');

interface AuthState {
  token: string | null;
  admin: AdminProfile | null;
  isVerifying: boolean;
  login: (email: string, password: string) => Promise<AdminProfile>;
  logout: () => Promise<void>;
  verifySession: () => Promise<boolean>;
  clearSession: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      token: null,
      admin: null,
      isVerifying: false,

      login: async (email: string, password: string) => {
        const normalizedEmail = email.trim().toLowerCase();

        if (apiBaseUrl) {
          let response: Response;
          try {
            response = await fetch(`${apiBaseUrl}/auth/login`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ email: normalizedEmail, password }),
            });
          } catch {
            throw new Error(
              'Could not connect to the TalentTap API server. Ensure the backend is running and try again.'
            );
          }

          if (!response.ok) {
            let message = 'Incorrect admin email or password.';
            try {
              const body = (await response.json()) as { error?: string };
              if (body.error) message = body.error;
            } catch {
              // Use default auth error message
            }
            throw new Error(message);
          }

          const data = (await response.json()) as { token: string; admin: AdminProfile };
          set({ token: data.token, admin: data.admin });
          return data.admin;
        }

        // Local sample-data mode (frontend-only deployment)
        if (
          normalizedEmail !== DEMO_ADMIN_EMAIL.toLowerCase() ||
          password !== DEMO_ADMIN_PASSWORD
        ) {
          throw new Error(
            'Incorrect admin email or password. Use the demo credentials shown below.'
          );
        }

        const admin: AdminProfile = {
          name: 'Priya Subramanian',
          email: DEMO_ADMIN_EMAIL,
          role: 'Recruiter Admin',
        };
        set({ token: 'local-demo-session', admin });
        return admin;
      },

      logout: async () => {
        const token = get().token;
        set({ token: null, admin: null });
        if (apiBaseUrl && token) {
          try {
            await fetch(`${apiBaseUrl}/auth/logout`, {
              method: 'POST',
              headers: { Authorization: `Bearer ${token}` },
            });
          } catch {
            // Ignore network errors during logout
          }
        }
      },

      verifySession: async () => {
        const { token, admin } = get();
        if (!token) return false;

        if (!apiBaseUrl) {
          return Boolean(admin);
        }

        set({ isVerifying: true });
        try {
          const response = await fetch(`${apiBaseUrl}/auth/me`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          if (!response.ok) {
            set({ token: null, admin: null, isVerifying: false });
            return false;
          }
          const data = (await response.json()) as { admin: AdminProfile };
          set({ admin: data.admin, isVerifying: false });
          return true;
        } catch {
          // Keep existing state if server is momentarily unreachable so user sees clear API error banner
          set({ isVerifying: false });
          return Boolean(admin);
        }
      },

      clearSession: () => set({ token: null, admin: null }),
    }),
    {
      name: 'talenttap.auth.v1',
      partialize: (state) => ({
        token: state.token,
        admin: state.admin,
      }),
    }
  )
);
