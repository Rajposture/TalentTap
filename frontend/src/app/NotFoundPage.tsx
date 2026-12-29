import { ArrowLeft, Compass } from 'lucide-react';
import { Link } from 'react-router';
import { Button } from '@/components/ui/Button';

export function NotFoundPage() {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-canvas p-6">
      <div className="surface-content flex max-w-md flex-col items-start gap-4 rounded-[16px] p-6">
        <div className="flex h-10 w-10 items-center justify-center rounded-[10px] border border-primary-border bg-primary-soft text-primary">
          <Compass className="h-5 w-5" aria-hidden="true" />
        </div>
        <div>
          <p className="text-xs font-semibold tracking-wide text-primary uppercase">404</p>
          <h1 className="mt-1 text-lg font-semibold tracking-tight text-ink">Page not found</h1>
          <p className="mt-1 text-sm text-ink-secondary">
            The link you opened does not match any screen in TalentTap. Return to the applicants
            workspace to continue reviewing candidates.
          </p>
        </div>
        <Link to="/applicants">
          <Button variant="primary" size="md">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to Applicants</span>
          </Button>
        </Link>
      </div>
    </div>
  );
}
