import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MotionConfig } from 'motion/react';
import { BrowserRouter, Route, Routes } from 'react-router';
import { Toaster } from 'sonner';
import { ErrorBoundary } from '@/app/ErrorBoundary';
import { NotFoundPage } from '@/app/NotFoundPage';
import { ApplicantsWorkspace } from '@/features/applicants/ApplicantsWorkspace';
import { AdminLoginPage } from '@/features/portal/AdminLoginPage';
import { AdminRoute } from '@/features/portal/AdminRoute';
import { ApplyPage } from '@/features/portal/ApplyPage';
import { LandingPage } from '@/features/portal/LandingPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

export function App() {
  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <QueryClientProvider client={queryClient}>
          <BrowserRouter basename={import.meta.env.BASE_URL}>
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/login" element={<AdminLoginPage />} />
              <Route path="/apply" element={<ApplyPage />} />
              <Route
                path="/applicants"
                element={
                  <AdminRoute>
                    <ApplicantsWorkspace />
                  </AdminRoute>
                }
              />
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </BrowserRouter>
          <Toaster
            position="bottom-center"
            offset={16}
            mobileOffset={12}
            style={{ pointerEvents: 'auto', zIndex: 100 }}
            toastOptions={{
              className:
                'glass-surface glass-surface-strong pointer-events-auto max-w-[calc(100vw-24px)] text-ink rounded-[18px]',
              style: {
                background:
                  'linear-gradient(145deg, rgba(255, 255, 255, 0.54) 0%, rgba(226, 240, 255, 0.36) 100%)',
                backdropFilter: 'blur(32px) saturate(215%)',
                WebkitBackdropFilter: 'blur(32px) saturate(215%)',
                border: '1px solid rgba(255, 255, 255, 0.85)',
                color: '#0A1628',
                boxShadow:
                  '0 22px 48px -16px rgba(10, 26, 48, 0.28), inset 0 1.5px 0 rgba(255, 255, 255, 0.94)',
              },
            }}
          />
        </QueryClientProvider>
      </MotionConfig>
    </ErrorBoundary>
  );
}
