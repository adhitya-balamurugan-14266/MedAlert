import { useEffect, useState } from 'react';
import { Pill, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

type Mode = 'signin' | 'signup';

export function AuthView() {
  const [mode, setMode] = useState<Mode>('signin');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  // Mount the Catalyst embedded login widget whenever sign-in tab is active
  useEffect(() => {
    if (mode === 'signin') {
      window.catalyst?.auth.signIn('catalyst-login-container');
    }
  }, [mode]);

  function switchMode(m: Mode) {
    setMode(m);
    setError('');
    setSuccess(false);
  }

  async function handleSignUp(e: React.FormEvent) {
    e.preventDefault();
    setError('');

    if (!lastName.trim()) { setError('Last name is required.'); return; }
    if (!email.trim()) { setError('Email address is required.'); return; }

    setLoading(true);
    try {
      const response = await window.catalyst.auth.signUp({
        first_name: firstName.trim() || undefined,
        last_name: lastName.trim(),
        email_id: email.trim(),
        platform_type: 'web',
        redirect_url: `${window.location.origin}/app/index.html`,
      });

      if (response.status === 200) {
        setSuccess(true);
      } else {
        setError('Signup failed. Please try again.');
      }
    } catch (err: unknown) {
      const msg = err && typeof err === 'object' && 'message' in err
        ? String((err as { message: unknown }).message)
        : 'Signup failed. Please try again.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6 animate-fade-in">
      {/* Background orbs */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-96 h-96 rounded-full bg-primary/8 blur-3xl" />
        <div className="absolute -bottom-40 -left-40 w-96 h-96 rounded-full bg-primary/5 blur-3xl" />
      </div>

      <div className="relative w-full max-w-md">
        {/* Logo */}
        <div className="flex justify-center mb-10 animate-slide-down">
          <div className="relative">
            <div className="w-20 h-20 rounded-3xl bg-primary flex items-center justify-center shadow-2xl shadow-primary/30">
              <Pill className="size-10 text-primary-foreground" strokeWidth={1.5} />
            </div>
            <div className="absolute -top-1 -right-1 w-6 h-6 rounded-full bg-amber-400 flex items-center justify-center shadow-lg">
              <Sparkles className="size-3 text-white" />
            </div>
          </div>
        </div>

        {/* Heading */}
        <div className="text-center mb-8 animate-slide-up">
          <h1 className="text-4xl font-bold tracking-tight text-foreground mb-2">Med Alert</h1>
          <p className="text-muted-foreground text-base">
            {mode === 'signin' ? 'Welcome back. Sign in to continue.' : 'Create your account to get started.'}
          </p>
        </div>

        {/* Card */}
        <div className="bg-card border border-border rounded-3xl p-8 shadow-xl shadow-black/5 animate-scale-in">
          {/* Mode toggle */}
          <div className="flex rounded-2xl bg-muted p-1 mb-6">
            <button
              type="button"
              onClick={() => switchMode('signin')}
              className={`flex-1 py-2 text-sm font-semibold rounded-xl transition-all duration-200 ${
                mode === 'signin'
                  ? 'bg-card text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => switchMode('signup')}
              className={`flex-1 py-2 text-sm font-semibold rounded-xl transition-all duration-200 ${
                mode === 'signup'
                  ? 'bg-card text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Create Account
            </button>
          </div>

          {/* Sign In — Catalyst embedded widget */}
          <div
            id="catalyst-login-container"
            className={`min-h-[300px] ${mode === 'signin' ? 'block' : 'hidden'}`}
          />

          {/* Sign Up — custom form */}
          {mode === 'signup' && (
            success ? (
              <div className="flex flex-col items-center justify-center py-10 text-center gap-4">
                <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center">
                  <Sparkles className="size-6 text-primary" />
                </div>
                <div>
                  <p className="text-base font-semibold text-foreground mb-1">Check your email</p>
                  <p className="text-sm text-muted-foreground">
                    We sent a verification link to <span className="font-medium text-foreground">{email}</span>.
                    Click it to activate your account, then sign in.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => switchMode('signin')}
                  className="text-sm font-medium text-primary hover:underline"
                >
                  Back to Sign In
                </button>
              </div>
            ) : (
              <form onSubmit={handleSignUp} className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="signup-firstname" className="text-sm font-medium">First name</Label>
                    <Input
                      id="signup-firstname"
                      type="text"
                      placeholder="e.g. Jane"
                      value={firstName}
                      onChange={e => { setFirstName(e.target.value); setError(''); }}
                      className="h-11 rounded-xl"
                      autoComplete="given-name"
                      disabled={loading}
                      autoFocus
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="signup-lastname" className="text-sm font-medium">
                      Last name <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      id="signup-lastname"
                      type="text"
                      placeholder="e.g. Smith"
                      value={lastName}
                      onChange={e => { setLastName(e.target.value); setError(''); }}
                      className="h-11 rounded-xl"
                      autoComplete="family-name"
                      disabled={loading}
                      required
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="signup-email" className="text-sm font-medium">
                    Email address <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="signup-email"
                    type="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={e => { setEmail(e.target.value); setError(''); }}
                    className="h-11 rounded-xl"
                    autoComplete="email"
                    disabled={loading}
                    required
                  />
                </div>

                {error && (
                  <p className="text-sm text-destructive">{error}</p>
                )}

                <Button
                  type="submit"
                  disabled={loading}
                  className="w-full h-12 text-base font-semibold rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground shadow-lg shadow-primary/25 transition-all duration-200 hover:shadow-xl hover:-translate-y-0.5 mt-2"
                >
                  {loading ? (
                    <span className="flex items-center gap-2">
                      <span className="size-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
                      Creating account…
                    </span>
                  ) : (
                    'Create Account'
                  )}
                </Button>

                <p className="text-xs text-center text-muted-foreground pt-1">
                  A verification email will be sent to activate your account.
                </p>
              </form>
            )
          )}
        </div>

        <p className="text-center text-xs text-muted-foreground mt-6">
          Your data is encrypted and synced securely.
        </p>
      </div>
    </div>
  );
}
