import '../app/init.ts';
import { renderNav } from '../app/nav.ts';
import { getLessonsForTopic } from '../core/lessons.ts';
import { topicLabel, gradeLabel } from '../app/topicLabels.ts';
import { getActiveProfileId } from '../core/profileStore.ts';
import { getLessonStatus } from '../core/lessonProgress.ts';
import { renderRoadmap } from '../app/lessonRoadmap.ts';

function escapeHtml(str: string) {
  return str.replace(/[&<>"']/g, (c: string) => (({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }) as Record<string, string>)[c]);
}

export function init() {
  renderNav('learn.html');

  const params = new URLSearchParams(window.location.search);
  const grade = params.get('grade');
  const topic = params.get('topic');
  const lessons = grade && topic ? getLessonsForTopic(grade, topic) : [];

  if (lessons.length === 0) {
    document.getElementById('lesson-roadmap-container')!.hidden = true;
    document.getElementById('topic-not-found')!.hidden = false;
    return;
  }

  const title = `${gradeLabel(grade!)} — ${topicLabel(topic!)}`;
  document.title = `Math Magic — ${topicLabel(topic!)}`;
  document.getElementById('topic-title')!.innerHTML = escapeHtml(title);

  const profileId = getActiveProfileId();
  const nodes = lessons.map((lesson) => ({
    title: lesson.title,
    status: getLessonStatus(profileId!, lesson),
    href: `lesson.html?id=${encodeURIComponent(lesson.id)}`,
  }));
  renderRoadmap(document.getElementById('lesson-roadmap-container') as HTMLElement, nodes as any);
}
