import { useEffect, useState } from 'react';
import { Bell, Clock, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { AlertInfo } from '@/types/medication';
import { stopAlarm } from '@/lib/alarm';

interface AlertOverlayProps {
  alert: AlertInfo;
  onTake: (medicationId: string, doseTimeId: string) => void;
  onSnooze: (medicationId: string, doseTimeId: string) => void;
  onDismiss: () => void;
}

function formatTime(time: string): string {
  const [h, m] = time.split(':').map(Number);
  const period = h >= 12 ? 'PM' : 'AM';
  const hour = h % 12 || 12;
  return `${hour}:${m.toString().padStart(2, '0')} ${period}`;
}

export function AlertOverlay({ alert, onTake, onSnooze, onDismiss }: AlertOverlayProps) {
  const [visible, setVisible] = useState(false);
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setVisible(true), 30);
    return () => clearTimeout(t);
  }, []);

  function handleExit(cb: () => void) {
    setExiting(true);
    setTimeout(cb, 350);
  }

  // Stop alarm if overlay unmounts without explicit action
  useEffect(() => {
    return () => stopAlarm();
  }, []);

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center p-6 transition-all duration-350 ${
        visible && !exiting ? 'opacity-100' : 'opacity-0'
      }`}
      style={{
        background: 'oklch(0.07 0.025 27)',
        animation: 'alert-bg-pulse 2.5s ease-in-out infinite',
      }}
      role="alertdialog"
      aria-modal="true"
      aria-live="assertive"
      aria-label={`Medication due: ${alert.medicationName}, ${alert.dosage}, ${alert.doseLabel} dose`}
      aria-describedby="alert-description"
    >
      {/* Dismiss X */}
      <button
        onClick={() => handleExit(onDismiss)}
        className="absolute top-6 right-6 w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
        aria-label="Dismiss alert"
      >
        <X className="size-5 text-white/70" />
      </button>

      {/* Pulsing rings */}
      <div className="relative flex items-center justify-center mb-10">
        {/* Outer ring 3 */}
        <div
          className="absolute w-52 h-52 rounded-full border-2 border-orange-400/20 animate-pulse-ring"
          style={{ animationDelay: '0ms' }}
        />
        {/* Outer ring 2 */}
        <div
          className="absolute w-40 h-40 rounded-full border-2 border-orange-400/35 animate-pulse-ring"
          style={{ animationDelay: '200ms' }}
        />
        {/* Outer ring 1 */}
        <div
          className="absolute w-28 h-28 rounded-full border-2 border-orange-400/55 animate-pulse-ring"
          style={{ animationDelay: '400ms' }}
        />
        {/* Core icon */}
        <div
          className="relative w-20 h-20 rounded-full bg-orange-500 flex items-center justify-center shadow-2xl animate-pulse-glow"
          style={{ boxShadow: '0 0 0 0 oklch(0.65 0.22 50 / 0.6)' }}
        >
          <Bell className="size-9 text-white" fill="white" strokeWidth={1.5} />
        </div>
      </div>

      {/* Content */}
      <div
        className={`text-center max-w-sm w-full transition-all duration-500 ${
          visible && !exiting ? 'translate-y-0 opacity-100' : 'translate-y-6 opacity-0'
        }`}
      >
        <p className="text-orange-300/80 text-sm font-semibold uppercase tracking-widest mb-3">
          Time to take your medication
        </p>
        <h2 className="text-white text-4xl font-bold tracking-tight mb-2">
          {alert.medicationName}
        </h2>
        <p className="text-orange-200/70 text-xl font-medium mb-1">{alert.dosage}</p>
        <div className="flex items-center justify-center gap-2 text-white/50 text-sm mt-3 mb-10">
          <Clock className="size-4" />
          <span>{alert.doseLabel} dose · Scheduled {formatTime(alert.scheduledTime)}</span>
        </div>

        {/* Actions */}
        <div className="space-y-3">
          <Button
            onClick={() => handleExit(() => onTake(alert.medicationId, alert.doseTimeId))}
            className="w-full h-14 text-lg font-bold rounded-2xl bg-orange-500 hover:bg-orange-400 text-white border-0 shadow-2xl shadow-orange-900/50 transition-all duration-200 hover:scale-[1.02] active:scale-[0.98]"
          >
            ✓ Mark as Taken
          </Button>
          <Button
            onClick={() => handleExit(() => onSnooze(alert.medicationId, alert.doseTimeId))}
            variant="outline"
            className="w-full h-12 text-base font-semibold rounded-2xl border-white/20 bg-white/8 hover:bg-white/15 text-white/80 hover:text-white transition-all duration-200"
          >
            <Clock className="size-4 mr-2" />
            Snooze 10 minutes
          </Button>
        </div>
      </div>

      {/* Bottom hint */}
      <p className="absolute bottom-8 text-white/25 text-xs">
        Tap × to dismiss without action
      </p>
    </div>
  );
}
