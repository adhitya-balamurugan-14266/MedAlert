import { useState, useEffect, useCallback, useRef } from 'react';
import type { AppState, Medication, DoseTime, DoseStatus, AlertInfo } from '@/types/medication';
import { loadState, saveState, generateMedId, applyDailyReset } from '@/lib/storage';
import { playAlarm, stopAlarm } from '@/lib/alarm';
import { showMedicationNotification } from '@/lib/notifications';
import { useVisibilityRecovery } from '@/hooks/useVisibilityRecovery';
import { useAuth } from '@/hooks/useAuth';
import {
  loadFromCloud,
  upsertProfile,
  upsertMedication,
  replaceDoseTimes,
  updateDoseTimeStatus,
  updateMedicationPills,
  removeMedication,
  pollDueStatuses,
} from '@/lib/datastore';
import { scheduleMedication, unscheduleMedication, scheduleSnooze } from '@/lib/scheduler';

const SNOOZE_MINUTES = 10;

export function useAppState() {
  const { user } = useAuth();
  const userId = user?.user_id ?? null;

  const [state, setState] = useState<AppState>(() => loadState());
  const [activeAlert, setActiveAlert] = useState<AlertInfo | null>(null);
  const alertShownRef = useRef<Set<string>>(new Set());

  const stateRef = useRef(state);
  useEffect(() => { stateRef.current = state; }, [state]);

  // Persist on every state change
  useEffect(() => {
    saveState(state);
  }, [state]);

  // Apply theme to document
  useEffect(() => {
    const root = document.documentElement;
    if (state.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [state.theme]);

  // Load from cloud on mount; cloud wins over localStorage when data exists
  useEffect(() => {
    if (!userId) return;
    loadFromCloud(userId).then(cloudState => {
      if (!cloudState) return;
      const { state: resolved, wasReset } = applyDailyReset(cloudState);
      setState(resolved);
      if (wasReset) {
        upsertProfile(userId, resolved).catch(() => {});
      }
    }).catch(() => {});
  }, [userId]);

  // Stable ref so useVisibilityRecovery can call the latest poll without stale closure
  const pollRef = useRef<() => void>(() => {});

  // Poll DataStore every 30s for doses the job function has marked as 'due'
  useEffect(() => {
    if (!userId) return;

    function pollDoses() {
      pollDueStatuses(userId!).then(dueDoses => {
        if (dueDoses.length === 0) return;
        setState(prev => {
          const needsUpdate = dueDoses.some(({ medicationId, doseTimeId }) => {
            const med = prev.medications.find(m => m.id === medicationId);
            const dt = med?.doseTimes.find(d => d.id === doseTimeId);
            return dt && dt.status !== 'due' && dt.status !== 'taken';
          });
          if (!needsUpdate) return prev;
          return {
            ...prev,
            medications: prev.medications.map((med: Medication) => ({
              ...med,
              doseTimes: med.doseTimes.map((dt: DoseTime) => {
                const isDue = dueDoses.some(
                  d => d.medicationId === med.id && d.doseTimeId === dt.id
                );
                if (isDue && dt.status !== 'taken' && dt.status !== 'due') {
                  return { ...dt, status: 'due' as DoseStatus };
                }
                return dt;
              }),
            })),
          };
        });
      }).catch(() => {});
    }

    pollRef.current = pollDoses;
    pollDoses();
    const interval = setInterval(pollDoses, 30_000);
    return () => clearInterval(interval);
  }, [userId]);

  // Re-poll immediately when tab regains focus (catches cron fires while app was backgrounded)
  useVisibilityRecovery(() => {
    pollRef.current();
  });

  // Alert trigger: fires whenever a dose transitions to 'due' in local state
  useEffect(() => {
    if (activeAlert) return;

    for (const med of state.medications) {
      for (const dt of med.doseTimes) {
        if (dt.status === 'due') {
          const key = `${med.id}-${dt.id}`;
          if (!alertShownRef.current.has(key)) {
            alertShownRef.current.add(key);
            const alert: AlertInfo = {
              medicationId: med.id,
              doseTimeId: dt.id,
              medicationName: med.name,
              dosage: med.dosage,
              doseLabel: dt.label,
              scheduledTime: dt.time,
            };
            setActiveAlert(alert);
            playAlarm();
            showMedicationNotification(med.name, med.dosage, dt.label, dt.time);
            return;
          }
        }
      }
    }
  }, [state.medications, activeAlert]);

  const completeSetup = useCallback((name: string) => {
    setState((prev: AppState) => {
      const next = { ...prev, patientName: name, isSetupComplete: true };
      if (userId) upsertProfile(userId, next).catch(() => {});
      return next;
    });
  }, [userId]);

  const toggleTheme = useCallback(() => {
    setState((prev: AppState) => {
      const next = { ...prev, theme: prev.theme === 'light' ? 'dark' : 'light' } as AppState;
      if (userId) upsertProfile(userId, next).catch(() => {});
      return next;
    });
  }, [userId]);

  const markTaken = useCallback((medicationId: string, doseTimeId: string) => {
    stopAlarm();
    const takenAt = new Date().toISOString();

    const currentMed = stateRef.current.medications.find(m => m.id === medicationId);
    const currentDt = currentMed?.doseTimes.find(dt => dt.id === doseTimeId);

    setState((prev: AppState) => {
      const updatedMeds = prev.medications.map((med: Medication) => {
        if (med.id !== medicationId) return med;
        return {
          ...med,
          pillsRemaining: Math.max(0, med.pillsRemaining - 1),
          doseTimes: med.doseTimes.map((dt: DoseTime) => {
            if (dt.id !== doseTimeId) return dt;
            return { ...dt, status: 'taken' as DoseStatus, takenAt };
          }),
        };
      });
      return { ...prev, medications: updatedMeds, totalTaken: prev.totalTaken + 1 };
    });

    if (userId && currentMed && currentDt) {
      const updatedDt: DoseTime = { ...currentDt, status: 'taken', takenAt };
      updateDoseTimeStatus(updatedDt).catch(() => {});
      updateMedicationPills(medicationId, Math.max(0, currentMed.pillsRemaining - 1)).catch(() => {});
    }

    setActiveAlert(null);
  }, [userId]);

  const snoozeDose = useCallback((medicationId: string, doseTimeId: string) => {
    stopAlarm();
    const snoozedUntil = new Date(Date.now() + SNOOZE_MINUTES * 60_000).toISOString();

    const currentMed = stateRef.current.medications.find(m => m.id === medicationId);
    const currentDt = currentMed?.doseTimes.find(dt => dt.id === doseTimeId);

    setState((prev: AppState) => {
      const updatedMeds = prev.medications.map((med: Medication) => {
        if (med.id !== medicationId) return med;
        return {
          ...med,
          doseTimes: med.doseTimes.map((dt: DoseTime) => {
            if (dt.id !== doseTimeId) return dt;
            return {
              ...dt,
              status: 'snoozed' as DoseStatus,
              snoozedUntil,
              snoozeCount: dt.snoozeCount + 1,
            };
          }),
        };
      });
      return { ...prev, medications: updatedMeds };
    });

    if (userId && currentMed && currentDt) {
      const updatedDt: DoseTime = {
        ...currentDt,
        status: 'snoozed',
        snoozedUntil,
        snoozeCount: currentDt.snoozeCount + 1,
      };
      updateDoseTimeStatus(updatedDt).catch(() => {});
      scheduleSnooze(userId, currentMed, currentDt, snoozedUntil).catch(() => {});
    }

    setActiveAlert(null);
    const key = `${medicationId}-${doseTimeId}`;
    alertShownRef.current.delete(key);
  }, [userId]);

  const dismissAlert = useCallback(() => {
    stopAlarm();
    setActiveAlert(null);
  }, []);

  const addMedication = useCallback((med: Omit<Medication, 'id' | 'createdAt'>) => {
    const newMed: Medication = {
      ...med,
      id: generateMedId(),
      createdAt: new Date().toISOString(),
    };
    setState((prev: AppState) => ({ ...prev, medications: [...prev.medications, newMed] }));

    if (userId) {
      upsertMedication(userId, newMed)
        .then(() => replaceDoseTimes(userId, newMed))
        .catch(() => {});
      scheduleMedication(userId, newMed).catch(() => {});
    }
  }, [userId]);

  const deleteMedication = useCallback((medicationId: string) => {
    setState((prev: AppState) => ({
      ...prev,
      medications: prev.medications.filter((m: Medication) => m.id !== medicationId),
    }));

    if (userId) {
      removeMedication(medicationId).catch(() => {});
      const medToRemove = stateRef.current.medications.find(m => m.id === medicationId);
      if (medToRemove) unscheduleMedication(medToRemove).catch(() => {});
    }
  }, [userId]);

  const editMedication = useCallback((medicationId: string, updates: Omit<Medication, 'id' | 'createdAt'>) => {
    setState((prev: AppState) => ({
      ...prev,
      medications: prev.medications.map((m: Medication) =>
        m.id === medicationId ? { ...m, ...updates } : m
      ),
    }));

    if (userId) {
      const existing = stateRef.current.medications.find(m => m.id === medicationId);
      if (existing) {
        const updated: Medication = { ...existing, ...updates };
        upsertMedication(userId, updated)
          .then(() => replaceDoseTimes(userId, updated))
          .catch(() => {});
        unscheduleMedication(existing)
          .catch(() => {})
          .then(() => scheduleMedication(userId, updated))
          .catch(() => {});
      }
    }
  }, [userId]);

  const triggerDemoAlert = useCallback(() => {
    const med = state.medications[0];
    if (!med) return;
    const dt = med.doseTimes[0];
    if (!dt) return;
    setActiveAlert({
      medicationId: med.id,
      doseTimeId: dt.id,
      medicationName: med.name,
      dosage: med.dosage,
      doseLabel: dt.label,
      scheduledTime: dt.time,
    });
  }, [state.medications]);

  return {
    state,
    activeAlert,
    completeSetup,
    toggleTheme,
    markTaken,
    snoozeDose,
    dismissAlert,
    addMedication,
    deleteMedication,
    editMedication,
    triggerDemoAlert,
  };
}
