import { useEffect } from 'react';
import { Navigate, useLocation } from 'react-router';
import { useAuthStore } from '@/state/authStore';

export interface AdminRouteProps {
  children: React.ReactNode;
}

/**
 * Protects the recruiter dashboard behind admin authentication.
 * Preserves the requested deep link in `?redirect=` so signing in returns directly to it.
 */
export function AdminRoute({ children }: AdminRouteProps) {
  const token = useAuthStore((s) => s.token);
  const admin = useAuthStore((s) => s.admin);
  const verifySession = useAuthStore((s) => s.verifySession);
  const location = useLocation();

  useEffect(() => {
    if (token) {
      void verifySession();
    }
  }, [token, verifySession]);

  if (!token || !admin) {
    const target = `${location.pathname}${location.search}`;
    const loginUrl =
      target && target !== '/applicants'
        ? `/login?redirect=${encodeURIComponent(target)}`
        : '/login';
    return <Navigate to={loginUrl} replace />;
  }

  return <>{children}</>;
}
