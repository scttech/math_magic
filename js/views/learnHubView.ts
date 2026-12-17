import '../app/init.ts';
import { renderNav } from '../app/nav.ts';
import { listGradesWithLessons, listTopicsForGrade, getLessonsForTopic } from '../core/lessons.ts';
import { topicLabel, gradeLabel } from '../app/topicLabels.ts';
import { getActiveProfileId } from '../core/profileStore.ts';
import { getTopicStatus } from '../core/lessonProgress.ts';
import { renderRoadmap } from '../app/lessonRoadmap.ts';

interface ViewEls {
  container: HTMLElement;
  gradeSelect: HTMLSelectElement;
}

const els = {} as ViewEls;

function cacheElements() {
  els.gradeSelect = document.getElementById('grade-select') as HTMLSelectElement;
  els.container = document.getElementById('topic-roadmap-container') as HTMLElement;
}

function populateGradeSelect() {
  const grades = listGradesWithLessons();
  els.gradeSelect.innerHTML = grades.map((g) => `<option value="${g}">${gradeLabel(g)}</option>`).join('');
}

function renderTopicRoadmap() {
  const grade = els.gradeSelect.value;
  const topics = listTopicsForGrade(grade);

  if (topics.length === 0) {
    els.container.innerHTML = `<p class="progress-text">No lessons yet for ${gradeLabel(grade)} — check back soon.</p>`;
    return;
  }

  const profileId = getActiveProfileId();
  const nodes = topics.map((topic) => ({
    title: topicLabel(topic),
    status: getTopicStatus(profileId!, getLessonsForTopic(grade, topic)),
    href: `learn-topic.html?grade=${encodeURIComponent(grade)}&topic=${encodeURIComponent(topic)}`,
  }));
  renderRoadmap(els.container, nodes as any);
}

export function init() {
  cacheElements();
  renderNav('learn.html');
  populateGradeSelect();
  renderTopicRoadmap();
  els.gradeSelect.addEventListener('change', renderTopicRoadmap);
}
