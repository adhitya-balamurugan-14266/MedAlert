import { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Clock,
  Check,
  AlertTriangle,
  Pill,
  MoreHorizontal,
  Pencil,
  Trash2,
  RefreshCw,
  FileText,
} from 'lucide-react';
import type { Medication, DoseTime, DoseStatus, MedColor } from '@/types/medication';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';

interface MedicationCardProps {
  medication: Medication;
  onDelete: (id: string) => void;
  onEdit: (medication: Medication) => void;
  index: number;
}

const COLOR_MAP: Record<MedColor, { bg: string; border: string; dot: string; badge: string }> = {
  violet: {
    bg: 'bg-violet-500/10 dark:bg-violet-500/15',
    border: 'border-violet-200 dark:border-violet-500/30',
    dot: 'bg-violet-500',
    badge: 'bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300',
  },
  blue: {
    bg: 'bg-blue-500/10 dark:bg-blue-500/15',
    border: 'border-blue-200 dark:border-blue-500/30',
    dot: 'bg-blue-500',
    badge: 'bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300',
  },
  amber: {
    bg: 'bg-amber-500/10 dark:bg-amber-500/15',
    border: 'border-amber-200 dark:border-amber-500/30',
    dot: 'bg-amber-500',
    badge: 'bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300',
  },
  rose: {
    bg: 'bg-rose-500/10 dark:bg-rose-500/15',
    border: 'border-rose-200 dark:border-rose-500/30',
    dot: 'bg-rose-500',
    badge: 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300',
  },
  slate: {
    bg: 'bg-slate-500/10 dark:bg-slate-500/15',
    border: 'border-slate-200 dark:border-slate-500/30',
    dot: 'bg-slate-500',
    badge: 'bg-slate-100 text-slate-700 dark:bg-slate-500/20 dark:text-slate-300',
  },
};

const STATUS_CONFIG: Record<
  DoseStatus,
  { label: string; icon: React.ReactNode; classes: string; pill: string }
> = {
  pending: {
    label: 'Scheduled',
    icon: <Clock className="size-3.5" />,
    classes: 'text-muted-foreground',
    pill: 'bg-muted text-muted-foreground',
  },
  due: {
    label: 'Due Now',
    icon: <AlertTriangle className="size-3.5" />,
    classes: 'text-amber-600 dark:text-amber-400',
    pill: 'bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300',
  },
  snoozed: {
    label: 'Snoozed',
    icon: <Clock className="size-3.5" />,
    classes: 'text-blue-600 dark:text-blue-400',
    pill: 'bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300',
  },
  taken: {
    label: 'Taken',
    icon: <Check className="size-3.5" />,
    classes: 'text-muted-foreground',
    pill: 'bg-muted text-muted-foreground',
  },
  missed: {
    label: 'Missed',
    icon: <AlertTriangle className="size-3.5" />,
    classes: 'text-destructive',
    pill: 'bg-destructive/10 text-destructive',
  },
};

function formatTime(time: string): string {
  const [h, m] = time.split(':').map(Number);
  const period = h >= 12 ? 'PM' : 'AM';
  const hour = h % 12 || 12;
  return `${hour}:${m.toString().padStart(2, '0')} ${period}`;
}

function DoseChip({ dt }: { dt: DoseTime }) {
  const cfg = STATUS_CONFIG[dt.status];
  return (
    <div
      className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${cfg.pill} transition-all duration-300`}
    >
      {cfg.icon}
      <span>{formatTime(dt.time)}</span>
      <span className="opacity-60">·</span>
      <span>{cfg.label}</span>
      {dt.snoozeCount > 0 && dt.status === 'snoozed' && (
        <span className="opacity-60">×{dt.snoozeCount}</span>
      )}
    </div>
  );
}

export function MedicationCard({ medication: med, onDelete, onEdit, index }: MedicationCardProps) {
  const [notesOpen, setNotesOpen] = useState(false);

  const colors = COLOR_MAP[med.color];
  const needsRefill = med.pillsRemaining <= med.refillAt;
  const allTaken = med.doseTimes.every((dt: DoseTime) => dt.status === 'taken');
  const hasDue = med.doseTimes.some((dt: DoseTime) => dt.status === 'due');
  const hasMissed = med.doseTimes.some((dt: DoseTime) => dt.status === 'missed');

  const delayClass = ['delay-75', 'delay-150', 'delay-225', 'delay-300', 'delay-375'][
    Math.min(index, 4)
  ];

  return (
    <div
      className={`
        group relative bg-card border rounded-2xl overflow-hidden
        transition-all duration-300 hover:shadow-lg hover:-translate-y-0.5
        animate-slide-up ${delayClass}
        ${hasDue ? 'border-amber-300 dark:border-amber-500/50 shadow-amber-100 dark:shadow-amber-900/20 shadow-md' : ''}
        ${hasMissed && !hasDue ? 'border-destructive/30' : ''}
        ${!hasDue && !hasMissed ? 'border-border' : ''}
      `}
    >
      {/* Due pulse bar */}
      {hasDue && (
        <div className="absolute top-0 left-0 right-0 h-0.5 bg-amber-400 animate-pulse-ring" />
      )}

      {/* Color accent strip */}
      <div className={`absolute left-0 top-0 bottom-0 w-1 ${colors.dot}`} />

      <div className="pl-5 pr-5 pt-5 pb-4">
        {/* Header row */}
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex items-start gap-3 min-w-0">
            {/* Icon */}
            <div className={`shrink-0 w-10 h-10 rounded-xl ${colors.bg} ${colors.border} border flex items-center justify-center`}>
              <Pill className={`size-5 ${colors.dot.replace('bg-', 'text-')}`} strokeWidth={1.5} />
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-base font-semibold text-foreground leading-tight">
                  {med.name}
                </h3>
                {allTaken && (
                  <span className="inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full bg-muted text-muted-foreground">
                    <Check className="size-3" /> Done
                  </span>
                )}
                {hasDue && (
                  <span className="inline-flex items-center gap-1 text-xs font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300 animate-pulse">
                    <AlertTriangle className="size-3" /> Due Now
                  </span>
                )}
              </div>
              <p className="text-sm text-muted-foreground mt-0.5">{med.dosage}</p>
            </div>
          </div>

          {/* Meatball menu */}
          <div className="shrink-0">
            <DropdownMenu>
              <DropdownMenuTrigger
                aria-label="Medication options"
                className="w-9 h-9 rounded-xl flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              >
                <MoreHorizontal className="size-5" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" side="bottom" sideOffset={6}>
                <DropdownMenuItem
                  className="gap-2.5 py-2.5 px-3 text-sm cursor-pointer"
                  onClick={() => onEdit(med)}
                >
                  <Pencil className="size-4 text-muted-foreground" />
                  Edit
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  variant="destructive"
                  className="gap-2.5 py-2.5 px-3 text-sm cursor-pointer"
                  onClick={() => onDelete(med.id)}
                >
                  <Trash2 className="size-4" />
                  Delete
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {/* Category badge */}
        <div className="mb-3">
          <span className={`inline-block text-xs font-medium px-2.5 py-0.5 rounded-full ${colors.badge}`}>
            {med.category}
          </span>
        </div>

        {/* Dose times */}
        <div className="flex flex-wrap gap-2 mb-4">
          {med.doseTimes.map((dt: DoseTime) => (
            <DoseChip key={dt.id} dt={dt} />
          ))}
        </div>

        {/* Refill warning */}
        {needsRefill && (
          <div className="flex items-center gap-2 mb-3 px-3 py-2 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/25 animate-slide-down">
            <RefreshCw className="size-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
            <p className="text-xs font-medium text-amber-700 dark:text-amber-300">
              Refill soon — {med.pillsRemaining} pill{med.pillsRemaining !== 1 ? 's' : ''} remaining
            </p>
          </div>
        )}

        {/* Pills remaining bar */}
        <div className="mb-3">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs text-muted-foreground">Supply</span>
            <span className="text-xs font-medium text-foreground">
              {med.pillsRemaining} pills
            </span>
          </div>
          <div className="h-1.5 bg-muted rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                needsRefill ? 'bg-amber-400' : colors.dot
              }`}
              style={{ width: `${Math.min(100, (med.pillsRemaining / 90) * 100)}%` }}
            />
          </div>
        </div>

        {/* Notes toggle */}
        {med.notes && (
          <div>
            <button
              onClick={() => setNotesOpen(o => !o)}
              className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors py-1"
              aria-expanded={notesOpen}
            >
              <FileText className="size-3.5" />
              Notes
              {notesOpen ? (
                <ChevronUp className="size-3.5 transition-transform duration-200" />
              ) : (
                <ChevronDown className="size-3.5 transition-transform duration-200" />
              )}
            </button>
            {notesOpen && (
              <div className="notes-content mt-2 px-3 py-2.5 rounded-xl bg-muted/60 border border-border">
                <p className="text-xs text-muted-foreground leading-relaxed">{med.notes}</p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
