import { supabase } from '@/lib/supabase';
import type { Medication, DoseTime, AppState, MedColor } from '@/types/medication';

// ─── Helpers ─────────────────────────────────────────────────────────────────

function todayStr(): string {
  return new Date().toISOString().slice(0, 10);
}

// ─── Profile ──────────────────────────────────────────────────────────────────

export async function fetchProfile(userId: string): Promise<Partial<AppState> | null> {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single();

  if (error || !data) return null;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const row = data as any;
  return {
    patientName: row.patient_name as string,
    theme: row.theme as 'light' | 'dark',
    totalTaken: row.total_taken as number,
    totalMissed: row.total_missed as number,
    lastResetDate: row.last_reset_date as string,
    isSetupComplete: !!(row.patient_name as string),
  };
}

export async function upsertProfile(
  userId: string,
  profile: Pick<AppState, 'patientName' | 'theme' | 'totalTaken' | 'totalMissed' | 'lastResetDate'>
): Promise<void> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  await (supabase.from('profiles') as any).upsert({
    id: userId,
    patient_name: profile.patientName,
    theme: profile.theme,
    total_taken: profile.totalTaken,
    total_missed: profile.totalMissed,
    last_reset_date: profile.lastResetDate,
    updated_at: new Date().toISOString(),
  });
}

// ─── Medications ──────────────────────────────────────────────────────────────

export async function fetchMedications(userId: string): Promise<Medication[]> {
  const { data: medData, error: medErr } = await supabase
    .from('medications')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: true });

  if (medErr || !medData) return [];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const medRows = medData as any[];

  const { data: dtData } = await supabase
    .from('dose_times')
    .select('*')
    .eq('user_id', userId)
    .eq('date', todayStr());

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const dtRows = (dtData ?? []) as any[];

  return medRows.map((row) => ({
    id: row.id as string,
    name: row.name as string,
    dosage: row.dosage as string,
    category: row.category as string,
    notes: row.notes as string,
    pillsRemaining: row.pills_remaining as number,
    refillAt: row.refill_at as number,
    color: row.color as MedColor,
    createdAt: row.created_at as string,
    doseTimes: dtRows
      .filter((dt) => dt.medication_id === row.id)
      .map(
        (dt): DoseTime => ({
          id: dt.id as string,
          time: dt.time as string,
          label: dt.label as string,
          status: dt.status as DoseTime['status'],
          takenAt: (dt.taken_at as string | null) ?? undefined,
          snoozedUntil: (dt.snoozed_until as string | null) ?? undefined,
          snoozeCount: dt.snooze_count as number,
        })
      ),
  }));
}

export async function upsertMedication(userId: string, med: Medication): Promise<void> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  await (supabase.from('medications') as any).upsert({
    id: med.id,
    user_id: userId,
    name: med.name,
    dosage: med.dosage,
    category: med.category,
    notes: med.notes,
    pills_remaining: med.pillsRemaining,
    refill_at: med.refillAt,
    color: med.color,
    created_at: med.createdAt,
    updated_at: new Date().toISOString(),
  });

  const today = todayStr();
  for (const dt of med.doseTimes) {
    await upsertDoseTime(userId, med.id, dt, today);
  }
}

export async function deleteMedication(medicationId: string): Promise<void> {
  // dose_times cascade-delete via FK in Supabase
  await supabase.from('medications').delete().eq('id', medicationId);
}

// ─── Dose Times ───────────────────────────────────────────────────────────────

export async function upsertDoseTime(
  userId: string,
  medicationId: string,
  dt: DoseTime,
  date = todayStr()
): Promise<void> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  await (supabase.from('dose_times') as any).upsert({
    id: dt.id,
    medication_id: medicationId,
    user_id: userId,
    time: dt.time,
    label: dt.label,
    status: dt.status,
    taken_at: dt.takenAt ?? null,
    snoozed_until: dt.snoozedUntil ?? null,
    snooze_count: dt.snoozeCount,
    date,
    updated_at: new Date().toISOString(),
  });
}

// ─── Full state sync ──────────────────────────────────────────────────────────

/** Push entire local state to Supabase (fire-and-forget safe). */
export async function syncStateToCloud(userId: string, state: AppState): Promise<void> {
  await upsertProfile(userId, {
    patientName: state.patientName,
    theme: state.theme,
    totalTaken: state.totalTaken,
    totalMissed: state.totalMissed,
    lastResetDate: state.lastResetDate,
  });
  for (const med of state.medications) {
    await upsertMedication(userId, med);
  }
}

/** Pull full state from Supabase and merge with local (cloud wins). */
export async function loadStateFromCloud(userId: string): Promise<Partial<AppState> | null> {
  const [profile, medications] = await Promise.all([
    fetchProfile(userId),
    fetchMedications(userId),
  ]);
  if (!profile) return null;
  return { ...profile, medications };
}
