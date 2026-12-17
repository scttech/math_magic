// Per-profile lesson progress: which checkpoints (identified by their index
// in a lesson's blocks array) a student has answered correctly at least once.
// A lesson is "completed" once every checkpoint it contains has been gotten
// right — checkpoints stay ungated/retry-able, so this is purely a status
// signal for the roadmap, never a lock on moving ahead.
import type { LessonStatus } from './types.ts';
import type { Lesson } from './discreteLessons.ts';
import { getProgress, setProgress } from './progressStore.ts';

export function checkpointBlockIndices(lesson: Lesson) {
  const indices: number[] = [];
  lesson.blocks.forEach((block, index: number) => {
    if (block.type === 'checkpoint') indices.push(index);
  });
  return indices;
}

/** Marks one checkpoint (by its block index within the lesson) as answered correctly. Idempotent. */
export function recordCheckpointCorrect(profileId: string, lessonId: string, blockIndex: number) {
  const doc = getProgress(profileId);
  const existing = doc.lessons[lessonId]?.checkpointsCorrect || [];
  if (!existing.includes(blockIndex)) {
    doc.lessons[lessonId] = { checkpointsCorrect: [...existing, blockIndex].sort((a, b) => a - b) };
    setProgress(profileId, doc);
  }
  return doc.lessons[lessonId];
}

export function getLessonStatus(profileId: string, lesson: Lesson): LessonStatus {
  const totalCheckpoints = checkpointBlockIndices(lesson).length;
  if (totalCheckpoints === 0) return 'not-started';
  const doc = getProgress(profileId);
  const correctCount = doc.lessons[lesson.id]?.checkpointsCorrect?.length || 0;
  if (correctCount === 0) return 'not-started';
  if (correctCount >= totalCheckpoints) return 'completed';
  return 'in-progress';
}

/** A topic's status rolls up from its lessons: completed only once every lesson is, not-started only if none have begun. */
export function getTopicStatus(profileId: string, lessonsInTopic: Lesson[]): LessonStatus {
  if (lessonsInTopic.length === 0) return 'not-started';
  const statuses = lessonsInTopic.map((lesson: Lesson) => getLessonStatus(profileId, lesson));
  if (statuses.every((s) => s === 'completed')) return 'completed';
  if (statuses.some((s) => s === 'completed' || s === 'in-progress')) return 'in-progress';
  return 'not-started';
}
