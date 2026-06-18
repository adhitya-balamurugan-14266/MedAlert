import { useState, useEffect } from 'react';
import { Plus, X, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import type { Medication, MedColor, DoseStatus } from '@/types/medication';
import { validateMedication, type TimeEntry } from '@/lib/validation';

interface EditMedicationDialogProps {
  open: boolean;
  medication: Medication | null;
  onClose: () => void;
  onSave: (id: string, updates: Omit<Medication, 'id' | 'createdAt'>) => void;
  existingMedications: Medication[];
}

const COLORS: MedColor[] = ['violet', 'blue', 'amber', 'rose', 'slate'];
const COLOR_LABELS: Record<MedColor, string> = { violet: 'Violet', blue: 'Blue', amber: 'Amber', rose: 'Rose', slate: 'Slate' };
const COLOR_DOT: Record<MedColor, string> = { violet: 'bg-violet-500', blue: 'bg-blue-500', amber: 'bg-amber-500', rose: 'bg-rose-500', slate: 'bg-slate-500' };

export function EditMedicationDialog({ open, medication, onClose, onSave, existingMedications }: EditMedicationDialogProps) {
  const [name, setName] = useState('');
  const [dosage, setDosage] = useState('');
  const [category, setCategory] = useState('');
  const [notes, setNotes] = useState('');
  const [pills, setPills] = useState('30');
  const [color, setColor] = useState<MedColor>('violet');
  const [times, setTimes] = useState<TimeEntry[]>([{ time: '08:00', label: 'Morning' }]);
  const [error, setError] = useState('');
  const [errorField, setErrorField] = useState<string | undefined>();

  // Populate fields when medication changes
  useEffect(() => {
    if (medication) {
      setName(medication.name);
      setDosage(medication.dosage);
      setCategory(medication.category);
      setNotes(medication.notes);
      setPills(String(medication.pillsRemaining));
      setColor(medication.color);
      setTimes(medication.doseTimes.map(dt => ({ time: dt.time, label: dt.label })));
      setError('');
      setErrorField(undefined);
    }
  }, [medication]);

  function clearError() { setError(''); setErrorField(undefined); }
  function handleClose() { clearError(); onClose(); }

  function addTime() { setTimes(t => [...t, { time: '12:00', label: 'Afternoon' }]); }
  function removeTime(i: number) { setTimes(t => t.filter((_, idx) => idx !== i)); clearError(); }
  function updateTime(i: number, field: 'time' | 'label', val: string) {
    setTimes(t => t.map((item, idx) => idx === i ? { ...item, [field]: val } : item));
    clearError();
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!medication) return;

    const result = validateMedication(name, dosage, pills, times, existingMedications, medication.id);
    if (!result.valid) {
      setError(result.error);
      setErrorField(result.field);
      return;
    }

    // Preserve existing doseTime ids/status where possible, create new ones for added times
    const existingTimes = medication.doseTimes;
    const updatedDoseTimes = times.map((t, i) => {
      const existing = existingTimes[i];
      if (existing) {
        return { ...existing, time: t.time, label: t.label.trim() || 'Dose' };
      }
      return {
        id: Math.random().toString(36).slice(2) + Date.now().toString(36),
        time: t.time,
        label: t.label.trim() || 'Dose',
        status: 'pending' as DoseStatus,
        snoozeCount: 0,
      };
    });

    onSave(medication.id, {
      name: name.trim(),
      dosage: dosage.trim(),
      category: category.trim() || 'General',
      notes: notes.trim(),
      pillsRemaining: Math.max(0, parseInt(pills, 10)),
      refillAt: medication.refillAt,
      color,
      doseTimes: updatedDoseTimes,
    });
    onClose();
  }

  const hasError = (field: string) => errorField === field && !!error;

  return (
    <Dialog open={open} onOpenChange={(o: boolean) => !o && handleClose()}>
      <DialogContent className="max-w-md rounded-3xl border-border bg-card p-0 overflow-hidden">
        <DialogHeader className="px-6 pt-6 pb-4 border-b border-border">
          <DialogTitle className="text-xl font-semibold">Edit Medication</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <div className="px-6 py-5 space-y-4 max-h-[60vh] overflow-y-auto">

            {/* Name */}
            <div className="space-y-1.5">
              <Label className="text-sm font-medium">Medication name *</Label>
              <Input
                value={name}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => { setName(e.target.value); clearError(); }}
                placeholder="e.g. Lisinopril"
                className={`h-10 rounded-xl ${hasError('name') ? 'border-destructive focus-visible:ring-destructive' : ''}`}
                aria-invalid={hasError('name')}
              />
              {hasError('name') && (
                <p className="flex items-center gap-1.5 text-xs text-destructive">
                  <AlertCircle className="size-3.5 shrink-0" />{error}
                </p>
              )}
            </div>

            {/* Dosage */}
            <div className="space-y-1.5">
              <Label className="text-sm font-medium">Dosage *</Label>
              <Input
                value={dosage}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => { setDosage(e.target.value); clearError(); }}
                placeholder="e.g. 10 mg"
                className={`h-10 rounded-xl ${hasError('dosage') ? 'border-destructive focus-visible:ring-destructive' : ''}`}
                aria-invalid={hasError('dosage')}
              />
              {hasError('dosage') && (
                <p className="flex items-center gap-1.5 text-xs text-destructive">
                  <AlertCircle className="size-3.5 shrink-0" />{error}
                </p>
              )}
            </div>

            {/* Category + Pills */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-sm font-medium">Category</Label>
                <Input
                  value={category}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => setCategory(e.target.value)}
                  placeholder="e.g. Heart Health"
                  className="h-10 rounded-xl"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-sm font-medium">Pills remaining</Label>
                <Input
                  type="number"
                  min="0"
                  max="9999"
                  value={pills}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => { setPills(e.target.value); clearError(); }}
                  className={`h-10 rounded-xl ${hasError('pills') ? 'border-destructive focus-visible:ring-destructive' : ''}`}
                  aria-invalid={hasError('pills')}
                />
                {hasError('pills') && (
                  <p className="flex items-center gap-1.5 text-xs text-destructive">
                    <AlertCircle className="size-3.5 shrink-0" />{error}
                  </p>
                )}
              </div>
            </div>

            {/* Color */}
            <div className="space-y-1.5">
              <Label className="text-sm font-medium">Color</Label>
              <div className="flex gap-2">
                {COLORS.map(c => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setColor(c)}
                    className={`w-8 h-8 rounded-full ${COLOR_DOT[c]} transition-all duration-150 ${color === c ? 'ring-2 ring-offset-2 ring-primary scale-110' : 'opacity-60 hover:opacity-100'}`}
                    aria-label={COLOR_LABELS[c]}
                  />
                ))}
              </div>
            </div>

            {/* Dose times */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label className="text-sm font-medium">Dose times *</Label>
                <button
                  type="button"
                  onClick={addTime}
                  disabled={times.length >= 10}
                  className="text-xs text-primary hover:text-primary/80 font-medium flex items-center gap-1 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <Plus className="size-3" /> Add time
                </button>
              </div>
              {times.map((t, i) => (
                <div key={i} className="flex gap-2 items-center">
                  <Input
                    type="time"
                    value={t.time}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => updateTime(i, 'time', e.target.value)}
                    className={`h-9 rounded-xl flex-1 ${hasError('times') ? 'border-destructive/50' : ''}`}
                  />
                  <Input
                    value={t.label}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => updateTime(i, 'label', e.target.value)}
                    placeholder="Label"
                    maxLength={30}
                    className={`h-9 rounded-xl flex-1 ${hasError('times') ? 'border-destructive/50' : ''}`}
                  />
                  {times.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeTime(i)}
                      className="w-8 h-8 rounded-lg hover:bg-destructive/10 flex items-center justify-center text-muted-foreground hover:text-destructive transition-colors"
                      aria-label={`Remove dose time ${i + 1}`}
                    >
                      <X className="size-4" />
                    </button>
                  )}
                </div>
              ))}
              {hasError('times') && (
                <p className="flex items-center gap-1.5 text-xs text-destructive">
                  <AlertCircle className="size-3.5 shrink-0" />{error}
                </p>
              )}
            </div>

            {/* Notes */}
            <div className="space-y-1.5">
              <Label className="text-sm font-medium">Notes</Label>
              <Input
                value={notes}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setNotes(e.target.value)}
                placeholder="Special instructions…"
                className="h-10 rounded-xl"
              />
            </div>

            {/* General error (not field-specific) */}
            {error && !errorField && (
              <div className="flex items-start gap-2 rounded-xl bg-destructive/10 border border-destructive/20 px-3 py-2.5">
                <AlertCircle className="size-4 text-destructive shrink-0 mt-0.5" />
                <p className="text-sm text-destructive">{error}</p>
              </div>
            )}
          </div>

          <div className="px-6 py-4 border-t border-border flex gap-3">
            <Button type="button" variant="outline" onClick={handleClose} className="flex-1 h-10 rounded-xl">
              Cancel
            </Button>
            <Button type="submit" className="flex-1 h-10 rounded-xl bg-primary text-primary-foreground font-semibold">
              Save Changes
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
