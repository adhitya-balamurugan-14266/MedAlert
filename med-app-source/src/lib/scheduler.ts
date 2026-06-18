import type { DoseTime, Medication } from '@/types/medication';

const SCHEDULER_BASE = '/server/med-scheduler';

export async function scheduleDose(
  userId: string,
  med: Pick<Medication, 'id' | 'name' | 'dosage'>,
  dt: DoseTime
): Promise<void> {
  const [hourStr, minuteStr] = dt.time.split(':');
  await fetch(`${SCHEDULER_BASE}/schedule`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      dose_time_id: dt.id,
      medication_id: med.id,
      user_id: userId,
      medication_name: med.name,
      dosage: med.dosage,
      label: dt.label,
      hour: Number(hourStr),
      minute: Number(minuteStr),
    }),
  });
}

export async function unscheduleDose(doseTimeId: string): Promise<void> {
  const cronName = `d_${doseTimeId.slice(-15)}`;
  await fetch(`${SCHEDULER_BASE}/schedule/${cronName}`, {
    method: 'DELETE',
  });
}

export async function scheduleMedication(
  userId: string,
  med: Medication
): Promise<void> {
  await Promise.allSettled(
    med.doseTimes.map(dt => scheduleDose(userId, med, dt))
  );
}

export async function unscheduleMedication(med: Medication): Promise<void> {
  await Promise.allSettled(
    med.doseTimes.map(dt => unscheduleDose(dt.id))
  );
}

export async function scheduleSnooze(
  userId: string,
  med: Pick<Medication, 'id' | 'name' | 'dosage'>,
  dt: DoseTime,
  snoozedUntil: string
): Promise<void> {
  await fetch(`${SCHEDULER_BASE}/snooze`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      dose_time_id: dt.id,
      medication_id: med.id,
      user_id: userId,
      medication_name: med.name,
      dosage: med.dosage,
      label: dt.label,
      snoozed_until: snoozedUntil,
    }),
  });
}
