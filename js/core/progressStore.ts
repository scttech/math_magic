// Per-profile quiz/worksheet history, stored in localStorage under its own
// key per profile. Reads always run the document through migrate() so a
// schema bump is applied transparently, even to data written by an older
// version of the site.
import type { Attempt, ProgressDoc, WorksheetRecord } from './types.ts';
import { migrate, CURRENT_SCHEMA_VERSION } from './schemaMigrations.ts';
import { generateId } from './id.ts';

function progressKey(profileId: string) {
  return `mathmagic.progress.${profileId}`;
}

/** A fresh progress document with nothing recorded. */
export function emptyDoc(): ProgressDoc {
  return { schemaVersion: CURRENT_SCHEMA_VERSION, attempts: [], worksheets: [], lessons: {}, resolvedMistakes: {}, loginDates: [] };
}

export function getProgress(profileId: string): ProgressDoc {
  try {
    const raw = localStorage.getItem(progressKey(profileId));
    if (!raw) return emptyDoc();
    return migrate(JSON.parse(raw));
  } catch {
    return emptyDoc();
  }
}

export function setProgress(profileId: string, doc: Partial<ProgressDoc>) {
  const migrated = migrate(doc);
  localStorage.setItem(progressKey(profileId), JSON.stringify(migrated));
  return migrated;
}

// Extra fields beyond the common shape (e.g. Duel Mode's `outcome`,
// `opponentName`, `score`/`opponentScore`) pass straight through, so a new
// attempt type can carry its own data without this function growing another
// named parameter every time.
export function recordQuizAttempt(profileId: string, { type = 'quiz', ...fields }: Partial<Attempt>) {
  const doc = getProgress(profileId);
  const attempt: Attempt = { attemptId: generateId('atmp'), type, problems: [], ...fields };
  doc.attempts.push(attempt);
  setProgress(profileId, doc);
  return attempt;
}

export function recordWorksheetGenerated(profileId: string, { grade, topics, difficulty, problemCount, seed, createdAt }: Omit<WorksheetRecord, 'worksheetId' | 'createdAt'> & { createdAt?: string }) {
  const doc = getProgress(profileId);
  const worksheet: WorksheetRecord = {
    worksheetId: generateId('wksh'),
    createdAt: createdAt || new Date().toISOString(),
    grade,
    topics,
    difficulty,
    problemCount,
    seed,
  };
  doc.worksheets.push(worksheet);
  setProgress(profileId, doc);
  return worksheet;
}

export function resetProgress(profileId: string) {
  localStorage.removeItem(progressKey(profileId));
}
