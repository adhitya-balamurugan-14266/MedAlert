import type { AppState, Medication, DoseTime } from '@/types/medication';

const STORAGE_KEY = 'med-reminder-state';

function generateId(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}

function todayStr(): string {
  return new Date().toISOString().slice(0, 10);
}

const DEFAULT_STATE: AppState = {
  patientName: '',
  isSetupComplete: false,
  medications: [],
  theme: 'light',
  totalTaken: 0,
  totalMissed: 0,
  lastResetDate: todayStr(),
};

/** Ensure a persisted medication has all required fields (schema migration guard). */
function migrateMedication(med: Partial<Medication> & { id: string }): Medication {
  return {
    id: med.id,
    name: typeof med.name === 'string' && med.name.trim() ? med.name : 'Unknown',
    dosage: typeof med.dosage === 'string' && med.dosage.trim() ? med.dosage : '—',
    category: typeof med.category === 'string' ? med.category : 'General',
    notes: typeof med.notes === 'string' ? med.notes : '',
    pillsRemaining: typeof med.pillsRemaining === 'number' && med.pillsRemaining >= 0 ? med.pillsRemaining : 0,
    refillAt: typeof med.refillAt === 'number' && med.refillAt >= 0 ? med.refillAt : 7,
    color: (['violet', 'blue', 'amber', 'rose', 'slate'] as const).includes(med.color as never)
      ? (med.color as Medication['color'])
      : 'slate',
    doseTimes: Array.isArray(med.doseTimes)
      ? med.doseTimes.map((dt: Partial<DoseTime> & { id?: string }) => ({
          id: dt.id ?? generateId(),
          time: typeof dt.time === 'string' ? dt.time : '08:00',
          label: typeof dt.label === 'string' ? dt.label : 'Dose',
          status: (['pending', 'due', 'snoozed', 'taken', 'missed'] as const).includes(dt.status as never)
            ? (dt.status as DoseTime['status'])
            : 'pending',
          snoozeCount: typeof dt.snoozeCount === 'number' ? dt.snoozeCount : 0,
          takenAt: dt.takenAt,
          snoozedUntil: dt.snoozedUntil,
        }))
      : [{ id: generateId(), time: '08:00', label: 'Morning', status: 'pending' as const, snoozeCount: 0 }],
    createdAt: typeof med.createdAt === 'string' ? med.createdAt : new Date().toISOString(),
  };
}

/** Resets daily counters and dose statuses if the stored date is not today. */
export function applyDailyReset(state: AppState): { state: AppState; wasReset: boolean } {
  if (state.lastResetDate === todayStr()) return { state, wasReset: false };
  return {
    wasReset: true,
    state: {
      ...state,
      totalTaken: 0,
      totalMissed: 0,
      lastResetDate: todayStr(),
      medications: state.medications.map((med: Medication) => ({
        ...med,
        doseTimes: med.doseTimes.map((dt: DoseTime) => ({
          ...dt,
          status: 'pending' as const,
          takenAt: undefined,
          snoozedUntil: undefined,
          snoozeCount: 0,
        })),
      })),
    },
  };
}

export function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_STATE };
    const parsed = JSON.parse(raw) as Partial<AppState>;

    const state: AppState = {
      patientName: typeof parsed.patientName === 'string' ? parsed.patientName : '',
      isSetupComplete: typeof parsed.isSetupComplete === 'boolean' ? parsed.isSetupComplete : false,
      theme: parsed.theme === 'dark' ? 'dark' : 'light',
      totalTaken: typeof parsed.totalTaken === 'number' ? parsed.totalTaken : 0,
      totalMissed: typeof parsed.totalMissed === 'number' ? parsed.totalMissed : 0,
      lastResetDate: typeof parsed.lastResetDate === 'string' ? parsed.lastResetDate : todayStr(),
      medications: Array.isArray(parsed.medications)
        ? parsed.medications.map((m: Partial<Medication> & { id?: string }) =>
            migrateMedication({ ...m, id: m.id ?? generateId() })
          )
        : [...DEFAULT_STATE.medications],
    };

    return applyDailyReset(state).state;
  } catch {
    return { ...DEFAULT_STATE };
  }
}

export function saveState(state: AppState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage errors
  }
}

export function generateMedId(): string {
  return generateId();
}
