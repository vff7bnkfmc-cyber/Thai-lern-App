import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyRating,
  createDefaultState,
  getDueWords,
  normalizeState,
  rateWord,
} from '../logic.js';

const categoryIds = ['a', 'b'];
const sampleWords = [
  { id: 'one', category: 'a' },
  { id: 'two', category: 'b' },
];
const now = 1_700_000_000_000;

test('normalizeState begrenzt Einstellungen und filtert Themen', () => {
  const state = normalizeState(
    {
      settings: {
        fontSize: 99,
        dailyGoal: 500,
        adaptive: false,
        selectedCategories: ['a', 'invalid'],
      },
    },
    categoryIds,
  );

  assert.equal(state.settings.fontSize, 26);
  assert.equal(state.settings.dailyGoal, 500);
  assert.equal(state.settings.adaptive, false);
  assert.deepEqual(state.settings.selectedCategories, ['a']);
});

test('rateWord plant gewusst, schwer und nicht gewusst adaptiv', () => {
  const known = rateWord({}, 'knew', now);
  assert.equal(known.box, 1);
  assert.ok(known.due > now);

  const hard = rateWord(known, 'hard', now);
  assert.equal(hard.box, 0);
  assert.equal(hard.due, now + 10 * 60_000);

  const unknown = rateWord(hard, 'unknown', now);
  assert.equal(unknown.box, 0);
  assert.equal(unknown.due, now + 60_000);
});

test('applyRating aktualisiert Statistik und Kategorie', () => {
  let state = createDefaultState(categoryIds);
  state = applyRating(state, sampleWords[0], 'hard', now);

  assert.equal(state.stats.answers, 1);
  assert.equal(state.stats.correct, 1);
  assert.equal(state.stats.hard, 1);
  assert.equal(state.stats.byCategory.a.answers, 1);
  assert.equal(state.progress.one.hard, 1);

  state = applyRating(state, sampleWords[1], 'unknown', now);
  assert.equal(state.stats.answers, 2);
  assert.equal(state.stats.correct, 1);
  assert.equal(state.stats.unknown, 1);
  assert.equal(state.stats.byCategory.b.unknown, 1);
});

test('getDueWords respektiert Themen und adaptive Fälligkeit', () => {
  const state = createDefaultState(categoryIds);
  state.settings.selectedCategories = ['a'];
  assert.deepEqual(getDueWords(sampleWords, state, now).map((word) => word.id), ['one']);

  state.settings.selectedCategories = ['a', 'b'];
  state.progress.one = { due: now + 1000 };
  state.progress.two = { due: now - 1 };
  assert.deepEqual(getDueWords(sampleWords, state, now).map((word) => word.id), ['two']);

  state.settings.adaptive = false;
  assert.deepEqual(getDueWords(sampleWords, state, now).map((word) => word.id), ['one', 'two']);
});
