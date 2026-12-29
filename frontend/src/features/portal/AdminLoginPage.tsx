import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, ArrowLeft, Eye, EyeOff, KeyRound, Lock, Mail } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router';
import { toast } from 'sonner';
import { z } from 'zod';
import { Button } from '@/components/ui/Button';
import { GlassSurface } from '@/components/ui/GlassSurface';
import { DEMO_ADMIN_EMAIL, DEMO_ADMIN_PASSWORD, useAuthStore } from '@/state/authStore';

const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid admin email address.'),
  password: z.string().min(1, 'Enter your password.'),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export function AdminLoginPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const login = useAuthStore((s) => s.login);
  const token = useAuthStore((s) => s.token);
  const admin = useAuthStore((s) => s.admin);

  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const redirectTo = searchParams.get('redirect') || '/applicants';

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  if (token && admin) {
    return <Navigate to={redirectTo} replace />;
  }

  const handleFillDemo = () => {
    setAuthError(null);
    setValue('email', DEMO_ADMIN_EMAIL, { shouldValidate: true });
    setValue('password', DEMO_ADMIN_PASSWORD, { shouldValidate: true });
  };

  const onSubmit = handleSubmit(async (values) => {
    setAuthError(null);
    setSubmitting(true);
    try {
      const signedIn = await login(values.email, values.password);
      toast.success(`Welcome back, ${signedIn.name}.`);
      navigate(redirectTo, { replace: true });
    } catch (error) {
      setAuthError(
        error instanceof Error ? error.message : 'Unable to sign in. Please check your credentials.'
      );
    } finally {
      setSubmitting(false);
    }
  });

  return (
    <div className="mx-auto flex min-h-dvh max-w-lg flex-col justify-center px-4 py-8">
      <div className="mb-4 flex items-center justify-between">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 rounded-[10px] px-2.5 py-1.5 text-xs font-medium text-ink-secondary transition-colors hover:bg-white/40 hover:text-ink"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back to home</span>
        </Link>

        <Link
          to="/apply"
          className="text-xs font-medium text-primary transition-colors hover:underline"
        >
          Apply as candidate →
        </Link>
      </div>

      <GlassSurface intensity="strong" refraction className="rounded-[26px] p-6 sm:p-8">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-[13px] border border-white/80 bg-white/55 p-1 shadow-xs backdrop-blur-sm">
            <img
              src={`${import.meta.env.BASE_URL}logo.png`}
              alt="TalentTap logo"
              className="h-full w-full object-contain"
            />
          </div>
          <div>
            <h1 className="text-[20px] leading-tight font-semibold tracking-[-0.024em] text-ink">
              Admin sign in
            </h1>
            <p className="mt-0.5 text-xs text-ink-secondary">
              Access the TalentTap recruiter pipeline &amp; analytics
            </p>
          </div>
        </div>

        {authError ? (
          <div
            role="alert"
            className="mt-5 flex items-start gap-2.5 rounded-[14px] border border-status-rejected-border bg-status-rejected-bg/85 px-3.5 py-3 text-xs text-status-rejected-fg backdrop-blur-sm"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{authError}</span>
          </div>
        ) : null}

        <form onSubmit={(e) => void onSubmit(e)} className="mt-5 flex flex-col gap-4" noValidate>
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-ink">Admin email</span>
            <div className="relative">
              <Mail
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-ink-muted"
                aria-hidden="true"
              />
              <input
                type="email"
                autoComplete="email"
                placeholder="admin@talenttap.in"
                {...register('email')}
                className="crystal-well h-10 w-full rounded-[12px] pr-3.5 pl-10 text-sm text-ink placeholder:text-ink-muted transition-colors focus:border-primary focus:bg-white/75 focus:outline-none"
              />
            </div>
            {errors.email ? (
              <span className="text-xs font-medium text-status-rejected-fg">
                {errors.email.message}
              </span>
            ) : null}
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-ink">Password</span>
            <div className="relative">
              <Lock
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-ink-muted"
                aria-hidden="true"
              />
              <input
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="Enter admin password"
                {...register('password')}
                className="crystal-well h-10 w-full rounded-[12px] pr-10 pl-10 text-sm text-ink placeholder:text-ink-muted transition-colors focus:border-primary focus:bg-white/75 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer rounded-[8px] p-1 text-ink-secondary hover:bg-white/50 hover:text-ink"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
            {errors.password ? (
              <span className="text-xs font-medium text-status-rejected-fg">
                {errors.password.message}
              </span>
            ) : null}
          </label>

          <Button type="submit" variant="primary" size="lg" loading={submitting} className="mt-1">
            Sign in to dashboard
          </Button>
        </form>

        {/* Reviewer / Demo Credentials Helper */}
        <div className="crystal-well mt-6 rounded-[16px] p-3.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-ink">
              <KeyRound className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              <span>Default admin credentials</span>
            </div>
            <Button variant="tactile" size="xs" onClick={handleFillDemo}>
              Fill credentials
            </Button>
          </div>
          <div className="mt-2 grid grid-cols-1 gap-1 text-xs text-ink-secondary sm:grid-cols-2">
            <div>
              Email: <code className="font-semibold text-ink">{DEMO_ADMIN_EMAIL}</code>
            </div>
            <div>
              Password: <code className="font-semibold text-ink">{DEMO_ADMIN_PASSWORD}</code>
            </div>
          </div>
        </div>
      </GlassSurface>
    </div>
  );
}
