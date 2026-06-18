import type { Medication } from '@/types/medication';

export interface TimeEntry {
  time: string;
  label: string;
}

export interface ValidationResult {
  valid: boolean;
  error: string;
  field?: 'name' | 'dosage' | 'pills' | 'times' | 'general';
}

const VALID_TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

/**
 * Normalise a medication name for duplicate comparison:
 * lowercase, collapse whitespace, strip punctuation.
 */
function normaliseName(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, ' ').replace(/[^a-z0-9 ]/g, '');
}

/**
 * Check whether two time strings (HH:MM) are the same.
 */
function sameTime(a: string, b: string): boolean {
  return a.trim() === b.trim();
}

/**
 * Full validation for a medication create/edit form.
 *
 * @param name         Medication name entered by the user
 * @param dosage       Dosage string
 * @param pillsStr     Pills remaining as a raw string (from <input type="number">)
 * @param times        Array of dose time entries
 * @param allMeds      All existing medications (for duplicate detection)
 * @param editingId    When editing, the id of the medication being edited (excluded from dup check)
 */
export function validateMedication(
  name: string,
  dosage: string,
  pillsStr: string,
  times: TimeEntry[],
  allMeds: Medication[],
  editingId?: string,
): ValidationResult {
  const trimmedName = name.trim();
  const trimmedDosage = dosage.trim();

  // ── Name ──────────────────────────────────────────────────────────────────
  if (!trimmedName) {
    return { valid: false, error: 'Medication name is required.', field: 'name' };
  }
  if (trimmedName.length < 2) {
    return { valid: false, error: 'Medication name must be at least 2 characters.', field: 'name' };
  }
  if (trimmedName.length > 80) {
    return { valid: false, error: 'Medication name must be 80 characters or fewer.', field: 'name' };
  }

  // ── Dosage ────────────────────────────────────────────────────────────────
  if (!trimmedDosage) {
    return { valid: false, error: 'Dosage is required (e.g. "10 mg" or "500 mg").', field: 'dosage' };
  }
  if (trimmedDosage.length > 40) {
    return { valid: false, error: 'Dosage must be 40 characters or fewer.', field: 'dosage' };
  }

  // ── Pills remaining ───────────────────────────────────────────────────────
  const pillsNum = parseInt(pillsStr, 10);
  if (pillsStr.trim() === '' || isNaN(pillsNum)) {
    return { valid: false, error: 'Pills remaining must be a number.', field: 'pills' };
  }
  if (pillsNum < 0) {
    return { valid: false, error: 'Pills remaining cannot be negative.', field: 'pills' };
  }
  if (pillsNum > 9999) {
    return { valid: false, error: 'Pills remaining seems too high — please double-check.', field: 'pills' };
  }

  // ── Dose times ────────────────────────────────────────────────────────────
  if (times.length === 0) {
    return { valid: false, error: 'Add at least one dose time.', field: 'times' };
  }
  if (times.length > 10) {
    return { valid: false, error: 'A medication can have at most 10 dose times.', field: 'times' };
  }

  for (let i = 0; i < times.length; i++) {
    const t = times[i];
    if (!t.time || !VALID_TIME_RE.test(t.time)) {
      return {
        valid: false,
        error: `Dose time #${i + 1} has an invalid time format. Use HH:MM (24-hour).`,
        field: 'times',
      };
    }
    if (!t.label.trim()) {
      return {
        valid: false,
        error: `Dose time #${i + 1} needs a label (e.g. "Morning").`,
        field: 'times',
      };
    }
    if (t.label.trim().length > 30) {
      return {
        valid: false,
        error: `Label for dose time #${i + 1} must be 30 characters or fewer.`,
        field: 'times',
      };
    }
  }

  // Duplicate times within the same medication
  for (let i = 0; i < times.length; i++) {
    for (let j = i + 1; j < times.length; j++) {
      if (sameTime(times[i].time, times[j].time)) {
        return {
          valid: false,
          error: `Dose times #${i + 1} and #${j + 1} are the same. Each dose time must be unique.`,
          field: 'times',
        };
      }
    }
  }

  // ── Duplicate medication name check ───────────────────────────────────────
  const normNew = normaliseName(trimmedName);
  const duplicate = allMeds.find(
    (m) => m.id !== editingId && normaliseName(m.name) === normNew,
  );
  if (duplicate) {
    return {
      valid: false,
      error: `A medication named "${duplicate.name}" already exists. Please use a different name.`,
      field: 'name',
    };
  }

  // ── Duplicate schedule check (same name+dosage+times across medications) ──
  const newTimesSet = times.map((t) => t.time.trim()).sort().join(',');
  const schedDuplicate = allMeds.find((m) => {
    if (m.id === editingId) return false;
    if (normaliseName(m.name) !== normNew) return false; // already caught above
    const existingTimesSet = m.doseTimes.map((dt) => dt.time.trim()).sort().join(',');
    return existingTimesSet === newTimesSet;
  });
  if (schedDuplicate) {
    return {
      valid: false,
      error: `This medication already has the same schedule. Please adjust the dose times.`,
      field: 'times',
    };
  }

  return { valid: true, error: '' };
}

/**
 * Lightweight check: does a medication with this name already exist?
 * Returns the conflicting medication or undefined.
 */
export function findDuplicateName(
  name: string,
  allMeds: Medication[],
  editingId?: string,
): Medication | undefined {
  const norm = normaliseName(name);
  return allMeds.find((m) => m.id !== editingId && normaliseName(m.name) === norm);
}
