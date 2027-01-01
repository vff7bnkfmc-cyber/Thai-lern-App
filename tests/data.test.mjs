import test from 'node:test';
import assert from 'node:assert/strict';
import { categories, tones, words } from '../data.js';

test('Vokabeln, Themen und Töne sind konsistent', () => {
  const categoryIds = new Set(categories.map((category) => category.id));
  const toneIds = new Set(tones.map((tone) => tone.id));
  const wordIds = new Set();

  assert.ok(words.length > 0);
  assert.ok(categories.length > 0);
  assert.ok(tones.length > 0);

  for (const word of words) {
    assert.equal(wordIds.has(word.id), false, `Doppelte ID: ${word.id}`);
    wordIds.add(word.id);
    assert.equal(categoryIds.has(word.category), true, `Unbekannte Kategorie: ${word.id}`);
    if (word.tone) {
      assert.equal(toneIds.has(word.tone), true, `Unbekannter Ton: ${word.id}`);
    }
  }

  for (const category of categories) {
    assert.ok(words.some((word) => word.category === category.id), `Thema ohne Vokabeln: ${category.id}`);
  }

  for (const tone of tones) {
    assert.ok(tone.exampleThai, `Ton ohne Thai-Beispiel: ${tone.id}`);
    assert.ok(tone.exampleRoman, `Ton ohne Romanisierung: ${tone.id}`);
  }
});
