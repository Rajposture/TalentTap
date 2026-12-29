import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MotionConfig } from 'motion/react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router';
import { Toaster } from 'sonner';
import { ErrorBoundary } from '@/app/ErrorBoundary';
import { NotFoundPage } from '@/app/NotFoundPage';
import { ApplicantsWorkspace } from '@/features/applicants/ApplicantsWorkspace';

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
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<Navigate to="/applicants" replace />} />
              <Route path="/applicants" element={<ApplicantsWorkspace />} />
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
                'pointer-events-auto max-w-[calc(100vw-24px)] border border-border bg-surface text-ink shadow-lg rounded-[12px]',
            }}
          />
        </QueryClientProvider>
      </MotionConfig>
    </ErrorBoundary>
  );
}
