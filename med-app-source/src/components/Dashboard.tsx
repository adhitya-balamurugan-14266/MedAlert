import { useState } from 'react';
import { Plus, Moon, Sun, Pill, Bell, CheckCircle2, AlertTriangle, LogOut } from 'lucide-react';
import { MedicationCard } from './MedicationCard';
import { AddMedicationDialog } from './AddMedicationDialog';
import { EditMedicationDialog } from './EditMedicationDialog';
import { DeleteConfirmationDialog } from './DeleteConfirmationDialog';
import type { Medication } from '@/types/medication';

interface DashboardProps {
  patientName: string;
  medications: Medication[];
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onAddMedication: (med: Omit<Medication, 'id' | 'createdAt'>) => void;
  onDeleteMedication: (id: string) => void;
  onEditMedication: (id: string, updates: Omit<Medication, 'id' | 'createdAt'>) => void;
  onTriggerDemo: () => void;
  onSignOut: () => void;
}

function getGreeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

function formatDate(): string {
  return new Date().toLocaleDateString('en-US', {
    weekday: 'long', month: 'long', day: 'numeric',
  });
}

export function Dashboard({
  patientName,
  medications,
  theme,
  onToggleTheme,
  onAddMedication,
  onDeleteMedication,
  onEditMedication,
  onTriggerDemo,
  onSignOut,
}: DashboardProps) {
  const [addOpen, setAddOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<Medication | null>(null);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

  const pendingDeleteMed = medications.find((m) => m.id === pendingDeleteId) ?? null;

  const totalDoses = medications.reduce((s, m) => s + m.doseTimes.length, 0);
  const takenCount = medications.reduce(
    (s, m) => s + m.doseTimes.filter((dt: import('@/types/medication').DoseTime) => dt.status === 'taken').length, 0
  );
  const dueCount = medications.reduce(
    (s, m) => s + m.doseTimes.filter((dt: import('@/types/medication').DoseTime) => dt.status === 'due').length, 0
  );
  const missedCount = medications.reduce(
    (s, m) => s + m.doseTimes.filter((dt: import('@/types/medication').DoseTime) => dt.status === 'missed').length, 0
  );

  const isDark = theme === 'dark';

  return (
    <div className="min-h-screen bg-background transition-colors duration-400">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-background/80 backdrop-blur-md border-b border-border/50 transition-colors duration-400">
        <div className="max-w-2xl mx-auto px-5 py-4 flex items-center justify-between gap-4">
          {/* Patient greeting */}
          <div className="min-w-0">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-widest mb-0.5">
              {formatDate()}
            </p>
            <h1 className="text-xl font-bold text-foreground leading-tight truncate">
              {getGreeting()}, {patientName}
            </h1>
          </div>

          {/* Right controls */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Demo alert button */}
            <button
              onClick={onTriggerDemo}
              title="Trigger demo alert"
              className="w-9 h-9 rounded-xl bg-muted hover:bg-muted/80 flex items-center justify-center text-muted-foreground hover:text-foreground transition-all duration-200"
            >
              <Bell className="size-4" />
            </button>

            {/* Theme toggle */}
            <button
              onClick={onToggleTheme}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              className="relative w-14 h-7 rounded-full transition-all duration-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
              style={{
                background: isDark
                  ? 'linear-gradient(135deg, #2D1B4E, #845EC2)'
                  : 'linear-gradient(135deg, #C4D4E8, #845EC2)',
              }}
            >
              <span
                className="absolute top-0.5 left-0.5 w-6 h-6 rounded-full bg-white shadow-md flex items-center justify-center transition-all duration-400"
                style={{ transform: isDark ? 'translateX(28px)' : 'translateX(0)' }}
              >
                {isDark
                  ? <Moon className="size-3.5 text-primary" />
                  : <Sun className="size-3.5 text-amber-500" />
                }
              </span>
            </button>

            {/* Sign out */}
            <button
              onClick={onSignOut}
              title="Sign out"
              aria-label="Sign out"
              className="w-9 h-9 rounded-xl bg-muted hover:bg-muted/80 flex items-center justify-center text-muted-foreground hover:text-foreground transition-all duration-200"
            >
              <LogOut className="size-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="max-w-2xl mx-auto px-5 pb-32 pt-5">
        {/* Stats row */}
        <div className="grid grid-cols-3 gap-3 mb-6">
          <div className="bg-card border border-border rounded-2xl px-4 py-3 text-center">
            <div className="flex items-center justify-center gap-1.5 mb-1">
              <CheckCircle2 className="size-3.5 text-primary" />
              <span className="text-xs font-medium text-muted-foreground">Taken</span>
            </div>
            <p className="text-2xl font-bold text-primary">{takenCount}</p>
            <p className="text-xs text-muted-foreground">of {totalDoses} today</p>
          </div>
          <div className="bg-card border border-border rounded-2xl px-4 py-3 text-center">
            <div className="flex items-center justify-center gap-1.5 mb-1">
              <AlertTriangle className="size-3.5 text-amber-500" />
              <span className="text-xs font-medium text-muted-foreground">Due</span>
            </div>
            <p className={`text-2xl font-bold ${dueCount > 0 ? 'text-amber-500' : 'text-foreground'}`}>
              {dueCount}
            </p>
            <p className="text-xs text-muted-foreground">right now</p>
          </div>
          <div className="bg-card border border-border rounded-2xl px-4 py-3 text-center">
            <div className="flex items-center justify-center gap-1.5 mb-1">
              <AlertTriangle className="size-3.5 text-destructive" />
              <span className="text-xs font-medium text-muted-foreground">Missed</span>
            </div>
            <p className={`text-2xl font-bold ${missedCount > 0 ? 'text-destructive' : 'text-foreground'}`}>
              {missedCount}
            </p>
            <p className="text-xs text-muted-foreground">today</p>
          </div>
        </div>

        {/* Section heading */}
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-semibold text-foreground">Your Medications</h2>
          <span className="text-xs text-muted-foreground">{medications.length} total</span>
        </div>

        {/* Medication cards */}
        {medications.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center animate-fade-in">
            <div className="w-16 h-16 rounded-2xl bg-muted flex items-center justify-center mb-4">
              <Pill className="size-8 text-muted-foreground" strokeWidth={1.5} />
            </div>
            <p className="text-base font-medium text-foreground mb-1">No medications yet</p>
            <p className="text-sm text-muted-foreground">
              Tap the + button below to add your first medication.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {medications.map((med, i) => (
              <MedicationCard
                key={med.id}
                medication={med}
                onDelete={onDeleteMedication}
                onEdit={setEditTarget}
                index={i}
              />
            ))}
          </div>
        )}
      </main>

      {/* FAB */}
      <div className="fixed bottom-8 left-1/2 -translate-x-1/2 z-40">
        <button
          onClick={() => setAddOpen(true)}
          aria-label="Add new medication"
          className="w-16 h-16 rounded-full bg-primary text-primary-foreground shadow-2xl shadow-primary/40 flex items-center justify-center transition-all duration-200 hover:scale-110 hover:shadow-primary/50 active:scale-95 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/40"
        >
          <Plus className="size-7" strokeWidth={2.5} />
        </button>
      </div>

      {/* Add medication dialog */}
      <AddMedicationDialog
        open={addOpen}
        onClose={() => setAddOpen(false)}
        onAdd={onAddMedication}
        existingMedications={medications}
      />

      {/* Edit medication dialog */}
      <EditMedicationDialog
        open={editTarget !== null}
        medication={editTarget}
        onClose={() => setEditTarget(null)}
        onSave={onEditMedication}
        existingMedications={medications}
      />
    </div>
  );
}
