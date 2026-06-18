import { useState } from 'react';
import { Pill, ArrowRight, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface SetupViewProps {
  onComplete: (name: string) => void;
}

export function SetupView({ onComplete }: SetupViewProps) {
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Please enter your name to continue.');
      return;
    }
    setSubmitting(true);
    setTimeout(() => onComplete(trimmed), 400);
  }

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6 animate-fade-in">
      {/* Background gradient orbs */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-96 h-96 rounded-full bg-primary/8 blur-3xl" />
        <div className="absolute -bottom-40 -left-40 w-96 h-96 rounded-full bg-primary/5 blur-3xl" />
      </div>

      <div className="relative w-full max-w-md">
        {/* Logo mark */}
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
        <div className="text-center mb-10 animate-slide-up">
          <h1 className="text-4xl font-bold tracking-tight text-foreground mb-3">
            Med Alert
          </h1>
          <p className="text-muted-foreground text-lg leading-relaxed">
            Your personal medication companion.<br />
            Never miss a dose again.
          </p>
        </div>

        {/* Card */}
        <div className="bg-card border border-border rounded-3xl p-8 shadow-xl shadow-black/5 animate-scale-in delay-150">
          <div className="mb-6">
            <h2 className="text-xl font-semibold text-foreground mb-1">Let's get started</h2>
            <p className="text-sm text-muted-foreground">
              We'll personalize your reminders just for you.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="patient-name" className="text-sm font-medium text-foreground">
                Your name
              </Label>
              <Input
                id="patient-name"
                type="text"
                placeholder="e.g. Margaret Chen"
                value={name}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                  setName(e.target.value);
                  if (error) setError('');
                }}
                className="h-12 text-base rounded-xl border-border bg-background focus-visible:ring-primary/40 focus-visible:ring-2"
                autoFocus
                autoComplete="name"
                disabled={submitting}
              />
              {error && (
                <p className="text-sm text-destructive animate-slide-down">{error}</p>
              )}
            </div>

            <Button
              type="submit"
              className="w-full h-12 text-base font-semibold rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground shadow-lg shadow-primary/25 transition-all duration-200 hover:shadow-xl hover:shadow-primary/30 hover:-translate-y-0.5"
              disabled={submitting}
            >
              {submitting ? (
                <span className="flex items-center gap-2">
                  <span className="size-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
                  Setting up…
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  Continue
                  <ArrowRight className="size-4" />
                </span>
              )}
            </Button>
          </form>
        </div>

        {/* Sample data note */}
        <p className="text-center text-xs text-muted-foreground mt-6 animate-fade-in delay-300">
          Sample medications are pre-loaded so you can explore right away.
        </p>
      </div>
    </div>
  );
}
