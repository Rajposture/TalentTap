import { ArrowLeft, Compass } from 'lucide-react';
import { Link } from 'react-router';
import { Button } from '@/components/ui/Button';
import { GlassSurface } from '@/components/ui/GlassSurface';

export function NotFoundPage() {
  return (
    <div className="flex min-h-dvh items-center justify-center p-6">
      <GlassSurface
        intensity="strong"
        refraction
        className="flex max-w-md flex-col items-start gap-4 rounded-[26px] p-7"
      >
        <div className="crystal-well flex h-11 w-11 items-center justify-center rounded-[14px] text-primary">
          <Compass className="h-5 w-5" aria-hidden="true" />
        </div>
        <div>
          <p className="text-xs font-semibold tracking-wide text-primary uppercase">404</p>
          <h1 className="mt-1 text-lg font-semibold tracking-tight text-ink">Page not found</h1>
          <p className="mt-1 text-sm text-ink-secondary">
            The link you opened does not match any screen in TalentTap. Return to the home portal or
            applicants workspace.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link to="/applicants">
            <Button variant="primary" size="md">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Back to Applicants</span>
            </Button>
          </Link>
          <Link to="/">
            <Button variant="tactile" size="md">
              <span>Home</span>
            </Button>
          </Link>
        </div>
      </GlassSurface>
    </div>
  );
}
