// The person/food/object word lists word-problem templates draw from.
// Shared across every profile in the browser (like site content, not
// per-student progress) under one localStorage key, seeded from defaults on
// first read.
import type { Rng } from './rng.ts';
import { randomInt } from './rng.ts';

const WORD_LISTS_KEY = 'mathmagic.wordLists';

type WordLists = Record<string, string[]>;

export const DEFAULT_WORD_LISTS: WordLists = {
  person: ['Carter', 'Maya', 'Owen', 'Aria', 'Liam', 'Zoe', 'Noah', 'Priya', 'Elena', 'Marcus'],
  food: ['bananas', 'apples', 'strawberries', 'granola', 'rice', 'flour', 'grapes', 'blueberries', 'cheese', 'pasta'],
  object: ['sticker', 'marble', 'pencil', 'trading card', 'book', 'toy car', 'balloon', 'puzzle piece'],
};

const CATEGORIES = Object.keys(DEFAULT_WORD_LISTS);

function readLists(): WordLists | null {
  try {
    const raw = JSON.parse(localStorage.getItem(WORD_LISTS_KEY) ?? 'null');
    if (!raw || typeof raw !== 'object') return null;
    return raw;
  } catch {
    return null;
  }
}

function writeLists(lists: WordLists) {
  localStorage.setItem(WORD_LISTS_KEY, JSON.stringify(lists));
}

function normalize(lists: WordLists) {
  const result: WordLists = {};
  for (const category of CATEGORIES) {
    const list = Array.isArray(lists[category]) ? lists[category].filter((w: unknown) => typeof w === 'string' && w.trim().length > 0) : [];
    result[category] = list.length > 0 ? list : [...DEFAULT_WORD_LISTS[category]];
  }
  return result;
}

/** All word lists, seeding localStorage with defaults on first read. */
export function getWordLists() {
  const existing = readLists();
  if (existing) return normalize(existing);
  const seeded: WordLists = { ...DEFAULT_WORD_LISTS };
  writeLists(seeded);
  return seeded;
}

export function addWord(category: string, word: string) {
  const trimmed = (word || '').trim();
  if (!trimmed || !CATEGORIES.includes(category)) return getWordLists();
  const lists = getWordLists();
  const alreadyThere = lists[category].some((w) => w.toLowerCase() === trimmed.toLowerCase());
  if (!alreadyThere) {
    lists[category] = [...lists[category], trimmed];
    writeLists(lists);
  }
  return lists;
}

/** Removes a word, refusing to empty a category (templates need at least one entry to draw from). */
export function removeWord(category: string, word: string) {
  const lists = getWordLists();
  if (!CATEGORIES.includes(category) || lists[category].length <= 1) return lists;
  lists[category] = lists[category].filter((w) => w !== word);
  writeLists(lists);
  return lists;
}

/**
 * Replace a category's entire word list at once (e.g. a teacher pasting a
 * class roster in for "person"). Trims each entry, drops blanks, de-dupes
 * case-insensitively (keeping the first casing seen), and refuses to leave
 * the category empty — same safety rule as removeWord.
 */
export function setWordList(category: string, words: unknown) {
  if (!CATEGORIES.includes(category) || !Array.isArray(words)) return getWordLists();
  const seen = new Set<string>();
  const cleaned: string[] = [];
  for (const raw of words) {
    const trimmed = typeof raw === 'string' ? raw.trim() : '';
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    cleaned.push(trimmed);
  }
  if (cleaned.length === 0) return getWordLists();
  const lists = getWordLists();
  lists[category] = cleaned;
  writeLists(lists);
  return lists;
}

export function resetCategoryToDefaults(category: string) {
  if (!CATEGORIES.includes(category)) return getWordLists();
  const lists = getWordLists();
  lists[category] = [...DEFAULT_WORD_LISTS[category]];
  writeLists(lists);
  return lists;
}

/**
 * A cursor into each category that starts at a random position (via the
 * given rng) and steps forward by one, wrapping around, every time that
 * category is drawn — so a batch of many problems cycles through every word
 * before any repeats, instead of drawing uniformly at random each time
 * (which tends to feel repetitive on a short list).
 */
export function createWordCycle(rng: Rng) {
  const lists = getWordLists();
  const indexes: Record<string, number> = {};
  for (const category of CATEGORIES) {
    indexes[category] = randomInt(rng, 0, lists[category].length - 1);
  }
  return {
    next(category: string) {
      const list = lists[category];
      const word = list[indexes[category]];
      indexes[category] = (indexes[category] + 1) % list.length;
      return word;
    },
  };
}

export { CATEGORIES as WORD_LIST_CATEGORIES };
