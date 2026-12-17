// Picks which lesson the home page's "Learn" card should point at: the first
// lesson (in curriculum order) that's in progress, or else the first one not
// yet started — so a returning student lands on the next sensible lesson
// instead of always the very first one in the catalog. Only ever rendered on
// index.html, so the URL is rooted under pages/.
import type { Lesson } from '../core/discreteLessons.ts';
import { listLessons } from '../core/lessons.ts';
import { getLessonStatus } from '../core/lessonProgress.ts';

function lessonUrl(lesson: Lesson) {
  return `pages/lesson.html?id=${encodeURIComponent(lesson.id)}`;
}

/** @returns {{lesson: Object, status: 'in-progress'|'not-started', url: string}|null} null once every lesson is completed. */
export function getContinueLearning(profileId: string) {
  if (!profileId) return null;

  let firstNotStarted: Lesson | null = null;
  for (const lesson of listLessons()) {
    const status = getLessonStatus(profileId, lesson);
    if (status === 'in-progress') return { lesson, status, url: lessonUrl(lesson) };
    if (status === 'not-started' && !firstNotStarted) firstNotStarted = lesson;
  }
  return firstNotStarted ? { lesson: firstNotStarted, status: 'not-started', url: lessonUrl(firstNotStarted) } : null;
}
