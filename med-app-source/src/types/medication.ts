export type DoseStatus = 'pending' | 'due' | 'snoozed' | 'taken' | 'missed';

export interface DoseTime {
  id: string;
  time: string; // "HH:MM" 24h format
  label: string; // "Morning", "Evening", etc.
  status: DoseStatus;
  takenAt?: string; // ISO timestamp
  snoozedUntil?: string; // ISO timestamp
  snoozeCount: number;
}

export interface Medication {
  id: string;
  name: string;
  dosage: string;
  category: string;
  notes: string;
  pillsRemaining: number;
  refillAt: number;
  color: MedColor;
  doseTimes: DoseTime[];
  createdAt: string;
}

export type MedColor = 'violet' | 'blue' | 'amber' | 'rose' | 'slate';

export interface AppState {
  patientName: string;
  isSetupComplete: boolean;
  medications: Medication[];
  theme: 'light' | 'dark';
  totalTaken: number;
  totalMissed: number;
  lastResetDate: string; // YYYY-MM-DD
}

export interface AlertInfo {
  medicationId: string;
  doseTimeId: string;
  medicationName: string;
  dosage: string;
  doseLabel: string;
  scheduledTime: string;
}

/** Pending sync operation stored in localStorage when offline */
export interface PendingSync {
  type: 'upsertMedication' | 'deleteMedication' | 'upsertDoseTime' | 'upsertProfile';
  payload: Record<string, unknown>;
  timestamp: string;
}

/** Auth-aware app state extension */
export interface SyncMeta {
  userId: string | null;
  lastSyncedAt: string | null;
  pendingSyncs: PendingSync[];
}
