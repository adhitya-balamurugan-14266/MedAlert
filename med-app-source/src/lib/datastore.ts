import type { AppState, Medication, DoseTime } from '@/types/medication';

// ── ROWID cache ──────────────────────────────────────────────────────────────
// Maps our app IDs to Catalyst ROWIDs so we can update/delete existing rows.

const ROWID_KEY = 'med-rowids';

interface RowIdCache {
  meds: Record<string, string>;      // medication.id → ROWID
  dts: Record<string, string>;       // doseTime.id → ROWID
  medDts: Record<string, string[]>;  // medication.id → [doseTime.id, ...]
  profile: string | null;
}

function loadCache(): RowIdCache {
  try {
    const raw = localStorage.getItem(ROWID_KEY);
    if (!raw) return { meds: {}, dts: {}, medDts: {}, profile: null };
    return JSON.parse(raw) as RowIdCache;
  } catch {
    return { meds: {}, dts: {}, medDts: {}, profile: null };
  }
}

function saveCache(c: RowIdCache): void {
  localStorage.setItem(ROWID_KEY, JSON.stringify(c));
}

// ── SDK shortcuts ────────────────────────────────────────────────────────────

function tbl(name: string) {
  return window.catalyst.table.tableId(name);
}

function zcql() {
  return window.catalyst.ZCatalystQL;
}

// ── UserProfiles ─────────────────────────────────────────────────────────────

export async function upsertProfile(userId: string, state: AppState): Promise<void> {
  const cache = loadCache();
  const data = {
    user_id: userId,
    patient_name: state.patientName,
    theme: state.theme,
    is_setup_complete: String(state.isSetupComplete),
    total_taken: state.totalTaken,
    total_missed: state.totalMissed,
    last_reset_date: state.lastResetDate,
  };

  if (cache.profile) {
    await tbl('UserProfiles').updateRow([{ ROWID: Number(cache.profile), ...data }]);
  } else {
    const resp = await tbl('UserProfiles').addRow([data]);
    cache.profile = String((resp.content as Array<{ ROWID: number }>)[0].ROWID);
    saveCache(cache);
  }
}

// ── Medications ──────────────────────────────────────────────────────────────

export async function upsertMedication(userId: string, med: Medication): Promise<void> {
  const cache = loadCache();
  const data = {
    medication_id: med.id,
    user_id: userId,
    name: med.name,
    dosage: med.dosage,
    category: med.category,
    notes: med.notes,
    pills_remaining: med.pillsRemaining,
    refill_at: med.refillAt,
    color: med.color,
    created_at: med.createdAt,
  };

  if (cache.meds[med.id]) {
    await tbl('Medications').updateRow([{ ROWID: Number(cache.meds[med.id]), ...data }]);
  } else {
    const resp = await tbl('Medications').addRow([data]);
    cache.meds[med.id] = String((resp.content as Array<{ ROWID: number }>)[0].ROWID);
    saveCache(cache);
  }
}

export async function updateMedicationPills(medId: string, pillsRemaining: number): Promise<void> {
  const cache = loadCache();
  const rowid = cache.meds[medId];
  if (!rowid) return;
  await tbl('Medications').updateRow([{ ROWID: Number(rowid), pills_remaining: pillsRemaining }]);
}

// ── DoseTimes ────────────────────────────────────────────────────────────────

// Deletes all existing DoseTimes for a medication and inserts the current set.
// Called when adding or editing a medication (dose time list may have changed).
export async function replaceDoseTimes(userId: string, med: Medication): Promise<void> {
  const cache = loadCache();

  // Delete previous rows
  const oldDtIds = cache.medDts[med.id] ?? [];
  const oldRowIds = oldDtIds.map(id => cache.dts[id]).filter(Boolean).map(Number);
  if (oldRowIds.length > 0) {
    await tbl('DoseTimes').deleteRows(oldRowIds);
    oldDtIds.forEach(id => delete cache.dts[id]);
  }

  // Insert current rows
  if (med.doseTimes.length > 0) {
    const rows = med.doseTimes.map(dt => ({
      dose_time_id: dt.id,
      medication_id: med.id,
      user_id: userId,
      time_dose: dt.time,
      label: dt.label,
      status: dt.status,
      taken_at: dt.takenAt ?? '',
      snoozed_until: dt.snoozedUntil ?? '',
      snooze_count: dt.snoozeCount,
    }));
    const resp = await tbl('DoseTimes').addRow(rows);
    (resp.content as Array<{ ROWID: number }>).forEach((row, i) => {
      cache.dts[med.doseTimes[i].id] = String(row.ROWID);
    });
  }

  cache.medDts[med.id] = med.doseTimes.map(dt => dt.id);
  saveCache(cache);
}

export async function updateDoseTimeStatus(dt: DoseTime): Promise<void> {
  const cache = loadCache();
  const rowid = cache.dts[dt.id];
  if (!rowid) return;
  await tbl('DoseTimes').updateRow([{
    ROWID: Number(rowid),
    status: dt.status,
    taken_at: dt.takenAt ?? '',
    snoozed_until: dt.snoozedUntil ?? '',
    snooze_count: dt.snoozeCount,
  }]);
}

// ── Delete medication + its dose times ───────────────────────────────────────

export async function removeMedication(medId: string): Promise<void> {
  const cache = loadCache();

  const dtIds = cache.medDts[medId] ?? [];
  const dtRowIds = dtIds.map(id => cache.dts[id]).filter(Boolean).map(Number);
  if (dtRowIds.length > 0) {
    await tbl('DoseTimes').deleteRows(dtRowIds);
    dtIds.forEach(id => delete cache.dts[id]);
  }
  delete cache.medDts[medId];

  const medRowId = cache.meds[medId];
  if (medRowId) {
    await tbl('Medications').rowId(medRowId).delete();
    delete cache.meds[medId];
  }

  saveCache(cache);
}

// ── Poll for due doses (called every 30s by the client) ──────────────────────

export async function pollDueStatuses(
  userId: string
): Promise<Array<{ medicationId: string; doseTimeId: string }>> {
  if (!window.catalyst?.ZCatalystQL) return [];
  try {
    const resp = await zcql().executeQuery(
      `SELECT dose_time_id, medication_id FROM DoseTimes WHERE user_id = '${userId}' AND status = 'due'`
    );
    const rows = resp.content as Array<{ DoseTimes: Record<string, unknown> }>;
    return rows.map(r => ({
      medicationId: String(r.DoseTimes.medication_id),
      doseTimeId: String(r.DoseTimes.dose_time_id),
    }));
  } catch {
    return [];
  }
}

// ── Load all data from cloud ──────────────────────────────────────────────────

export async function loadFromCloud(userId: string): Promise<AppState | null> {
  if (!window.catalyst?.ZCatalystQL) return null;

  try {
    const [profileResp, medResp, dtResp] = await Promise.all([
      zcql().executeQuery(`SELECT * FROM UserProfiles WHERE user_id = '${userId}'`),
      zcql().executeQuery(`SELECT * FROM Medications WHERE user_id = '${userId}'`),
      zcql().executeQuery(`SELECT * FROM DoseTimes WHERE user_id = '${userId}'`),
    ]);

    const profileRows = profileResp.content as Array<{ UserProfiles: Record<string, unknown> }>;
    if (!profileRows.length) return null;

    const profile = profileRows[0].UserProfiles;
    const cache: RowIdCache = { meds: {}, dts: {}, medDts: {}, profile: String(profile.ROWID) };

    // Build medications
    const medRows = medResp.content as Array<{ Medications: Record<string, unknown> }>;
    const medications: Medication[] = medRows.map(r => {
      const row = r.Medications;
      const medId = String(row.medication_id);
      cache.meds[medId] = String(row.ROWID);
      return {
        id: medId,
        name: String(row.name ?? ''),
        dosage: String(row.dosage ?? ''),
        category: String(row.category ?? 'General'),
        notes: String(row.notes ?? ''),
        pillsRemaining: Number(row.pills_remaining ?? 0),
        refillAt: Number(row.refill_at ?? 7),
        color: (['violet', 'blue', 'amber', 'rose', 'slate'].includes(String(row.color))
          ? String(row.color)
          : 'slate') as Medication['color'],
        createdAt: String(row.created_at ?? new Date().toISOString()),
        doseTimes: [],
      };
    });

    // Build dose times and attach to medications
    const dtByMedId: Record<string, DoseTime[]> = {};
    const dtRows = dtResp.content as Array<{ DoseTimes: Record<string, unknown> }>;
    dtRows.forEach(r => {
      const row = r.DoseTimes;
      const dtId = String(row.dose_time_id);
      const medId = String(row.medication_id);
      cache.dts[dtId] = String(row.ROWID);
      if (!dtByMedId[medId]) dtByMedId[medId] = [];
      dtByMedId[medId].push({
        id: dtId,
        time: String(row.time_dose ?? '08:00'),
        label: String(row.label ?? 'Dose'),
        status: String(row.status ?? 'pending') as DoseTime['status'],
        takenAt: row.taken_at ? String(row.taken_at) : undefined,
        snoozedUntil: row.snoozed_until ? String(row.snoozed_until) : undefined,
        snoozeCount: Number(row.snooze_count ?? 0),
      });
    });

    medications.forEach(med => {
      med.doseTimes = dtByMedId[med.id] ?? [];
      cache.medDts[med.id] = med.doseTimes.map(dt => dt.id);
    });

    saveCache(cache);

    return {
      patientName: String(profile.patient_name ?? ''),
      isSetupComplete: profile.is_setup_complete === 'true',
      theme: profile.theme === 'dark' ? 'dark' : 'light',
      totalTaken: Number(profile.total_taken ?? 0),
      totalMissed: Number(profile.total_missed ?? 0),
      lastResetDate: String(profile.last_reset_date ?? new Date().toISOString().slice(0, 10)),
      medications,
    };
  } catch {
    return null;
  }
}
