// Shapes of the data the site stores and passes around. Quiz and game attempts are stored as JSON in localStorage, so
// extra fields (a Duel's opponent name, for example) are allowed on the records that vary.

export interface Profile {
  id: string;
  name: string;
  avatarColor: string;
  avatarIcon: string | null;
  createdAt: string;
}

/** One answered question inside an attempt. */
export interface ProblemResult {
  generatorId: string;
  difficulty: string | null;
  seed: number;
  correct: boolean;
  userAnswer?: unknown;
  timeMs?: number;
  promptText?: string;
  answerDisplay?: string;
  choices?: string[];
  shapeId?: string;
  [field: string]: unknown;
}

/** A finished quiz, game or duel. */
export interface Attempt {
  attemptId: string;
  type: string;
  grade?: string | number | null;
  topics?: string[];
  difficulty?: string | null;
  startedAt?: string;
  completedAt?: string;
  problems: ProblemResult[];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  [field: string]: any;
}

export interface WorksheetRecord {
  worksheetId: string;
  createdAt: string;
  grade: string | number;
  topics: string[];
  difficulty: string;
  problemCount: number;
  seed: number;
}

export interface ProgressDoc {
  schemaVersion: number;
  attempts: Attempt[];
  worksheets: WorksheetRecord[];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  lessons: Record<string, any>;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  resolvedMistakes: Record<string, any>;
  loginDates: string[];
}

/** The loosely shaped object that views keep their DOM element references on. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type ElementCache = Record<string, any>;

export interface ExportedProfile extends Profile {
  attempts: Attempt[];
  worksheets: WorksheetRecord[];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  lessons: Record<string, any>;
}

/** The file written by Export and read back by Import. */
export interface ExportDocument {
  schemaVersion: number;
  exportedAt?: string;
  app?: string;
  profiles: ExportedProfile[];
}

/** Which checkpoints of a lesson have been answered correctly. */
export interface LessonProgress {
  checkpointsCorrect: number[];
}

/** A generated problem as the multiple-choice views use it: choices and seed are always present. */
export interface ChoiceProblem {
  promptText: string;
  answerDisplay: string;
  choices: string[];
  seed: number;
  generatorId?: string;
  shapeId?: string;
}

/** How far a student is through a lesson or a topic. */
export type LessonStatus = 'not-started' | 'in-progress' | 'completed';
