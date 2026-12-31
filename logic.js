export function createDefaultState(categoryIds = []) {
  return {
    settings: {
      fontSize: 18,
      selectedCategories: [...categoryIds],
      adaptive: true,
      dailyGoal: 20,
    },
    progress: {},
    stats: {
      answers: 0,
      correct: 0,
      hard: 0,
      unknown: 0,
      byDay: {},
      byCategory: {},
    },
  };
}

export function normalizeState(raw, categoryIds = []) {
  const defaults = createDefaultState(categoryIds);
  if (!raw || typeof raw !== 'object') {
    return defaults;
  }

  const rawSettings = raw.settings && typeof raw.settings === 'object' ? raw.settings : {};
  const requestedCategories = Array.isArray(rawSettings.selectedCategories)
    ? rawSettings.selectedCategories.filter((id) => categoryIds.includes(id))
    : defaults.settings.selectedCategories;
  const settings = {
    ...defaults.settings,
    ...rawSettings,
    fontSize: Math.round(clamp(Number(rawSettings.fontSize) || defaults.settings.fontSize, 14, 26)),
    dailyGoal: Math.round(clamp(Number(rawSettings.dailyGoal) || defaults.settings.dailyGoal, 1, 1000)),
    selectedCategories: requestedCategories.length ? requestedCategories : defaults.settings.selectedCategories,
    adaptive: typeof rawSettings.adaptive === 'boolean' ? rawSettings.adaptive : true,
  };

  const rawStats = raw.stats && typeof raw.stats === 'object' ? raw.stats : {};
  const stats = {
    answers: nonNegativeNumber(rawStats.answers),
    correct: nonNegativeNumber(rawStats.correct),
    hard: nonNegativeNumber(rawStats.hard),
    unknown: nonNegativeNumber(rawStats.unknown),
    byDay: rawStats.byDay && typeof rawStats.byDay === 'object' ? rawStats.byDay : {},
    byCategory: rawStats.byCategory && typeof rawStats.byCategory === 'object' ? rawStats.byCategory : {},
  };

  return {
    settings,
    progress: raw.progress && typeof raw.progress === 'object' ? raw.progress : {},
    stats,
  };
}

export function createWordProgress() {
  return {
    box: 0,
    due: 0,
    seen: 0,
    correct: 0,
    wrong: 0,
    hard: 0,
    lastRating: null,
  };
}

export function rateWord(progress = {}, rating, now = Date.now()) {
  if (!['knew', 'hard', 'unknown'].includes(rating)) {
    throw new Error('Unbekannte Bewertung');
  }

  const current = { ...createWordProgress(), ...progress };
  let box = current.box;
  let delayMinutes;

  if (rating === 'knew') {
    box = Math.min(5, current.box + 1);
    const intervals = {
      1: 24 * 60,
      2: 3 * 24 * 60,
      3: 7 * 24 * 60,
      4: 16 * 24 * 60,
      5: 35 * 24 * 60,
    };
    delayMinutes = intervals[box];
  } else if (rating === 'hard') {
    box = Math.max(0, current.box - 1);
    delayMinutes = 10;
  } else {
    box = 0;
    delayMinutes = 1;
  }

  const succeeded = rating !== 'unknown';
  return {
    ...current,
    box,
    due: now + delayMinutes * 60_000,
    seen: current.seen + 1,
    correct: current.correct + (succeeded ? 1 : 0),
    wrong: current.wrong + (succeeded ? 0 : 1),
    hard: current.hard + (rating === 'hard' ? 1 : 0),
    lastRating: rating,
  };
}

export function applyRating(state, word, rating, now = Date.now()) {
  const progress = rateWord(state.progress[word.id], rating, now);
  const day = dayKey(new Date(now));
  const succeeded = rating !== 'unknown';
  const previousCategory = state.stats.byCategory[word.category] || {
    answers: 0,
    correct: 0,
    hard: 0,
    unknown: 0,
  };

  const stats = {
    ...state.stats,
    answers: state.stats.answers + 1,
    correct: state.stats.correct + (succeeded ? 1 : 0),
    hard: state.stats.hard + (rating === 'hard' ? 1 : 0),
    unknown: state.stats.unknown + (rating === 'unknown' ? 1 : 0),
    byDay: {
      ...state.stats.byDay,
      [day]: (state.stats.byDay[day] || 0) + 1,
    },
    byCategory: {
      ...state.stats.byCategory,
      [word.category]: {
        answers: previousCategory.answers + 1,
        correct: previousCategory.correct + (succeeded ? 1 : 0),
        hard: previousCategory.hard + (rating === 'hard' ? 1 : 0),
        unknown: previousCategory.unknown + (rating === 'unknown' ? 1 : 0),
      },
    },
  };

  return {
    ...state,
    progress: {
      ...state.progress,
      [word.id]: progress,
    },
    stats,
  };
}

export function getSelectedWords(words, state) {
  return words.filter((word) => state.settings.selectedCategories.includes(word.category));
}

export function getDueWords(words, state, now = Date.now()) {
  const selected = getSelectedWords(words, state);
  if (!state.settings.adaptive) {
    return selected;
  }

  return selected.filter((word) => {
    const progress = state.progress[word.id];
    return (progress?.due ?? 0) <= now;
  });
}

export function dayKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getLast7Days(stats, now = new Date()) {
  const days = [];
  for (let offset = 6; offset >= 0; offset -= 1) {
    const date = new Date(now);
    date.setDate(date.getDate() - offset);
    const key = dayKey(date);
    days.push({
      key,
      label: date.toLocaleDateString('de-DE', { weekday: 'short' }),
      count: stats.byDay[key] || 0,
    });
  }
  return days;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function nonNegativeNumber(value) {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? Math.floor(number) : 0;
}
