import { categories, tones, words } from './data.js';
import {
  applyRating,
  createDefaultState,
  dayKey,
  getDueWords,
  getLast7Days,
  getSelectedWords,
  normalizeState,
} from './logic.js';

const STORAGE_KEY = 'thai-lern-app-v1';
const categoryIds = categories.map((category) => category.id);
const navItems = [
  { id: 'home', label: 'Übersicht', icon: '🏠' },
  { id: 'flashcards', label: 'Karten', icon: '🃏' },
  { id: 'quiz', label: 'Quiz', icon: '❓' },
  { id: 'writing', label: 'Schreiben', icon: '✍️' },
  { id: 'listening', label: 'Hören', icon: '🎧' },
  { id: 'tones', label: 'Töne', icon: '🎵' },
  { id: 'stats', label: 'Statistik', icon: '📊' },
  { id: 'goals', label: 'Lernziele', icon: '🎯' },
];

let state = loadState();
let currentView = 'home';
let toastTimer;
const session = {
  flashcards: { words: [], index: 0, revealed: false },
  quiz: null,
  quizScore: { correct: 0, total: 0 },
  listening: null,
  toneQuiz: null,
  writing: null,
};

const view = document.querySelector('#view');
const nav = document.querySelector('#main-nav');
const settingsPanel = document.querySelector('#settings-panel');
const fontSizeInput = document.querySelector('#font-size');
const fontSizeValue = document.querySelector('#font-size-value');
const adaptiveToggle = document.querySelector('#adaptive-toggle');

init();

function init() {
  renderNav();
  bindGlobalEvents();
  applySettings();
  navigate('home');
}

function bindGlobalEvents() {
  document.addEventListener('click', handleClick);
  document.addEventListener('input', handleInput);
  document.addEventListener('change', handleChange);
  document.addEventListener('submit', handleSubmit);
}

function handleClick(event) {
  const target = event.target.closest('[data-action]');
  if (!target) {
    return;
  }

  const action = target.dataset.action;
  switch (action) {
    case 'toggle-settings':
      settingsPanel.hidden = !settingsPanel.hidden;
      break;
    case 'navigate':
      navigate(target.dataset.view);
      break;
    case 'toggle-category':
      toggleCategory(target.dataset.category);
      break;
    case 'select-all-categories':
      state.settings.selectedCategories = [...categoryIds];
      saveState();
      renderView();
      break;
    case 'start-flashcards':
      startFlashcards(false);
      break;
    case 'practice-all':
      startFlashcards(true);
      break;
    case 'reveal-card':
      session.flashcards.revealed = true;
      renderView();
      break;
    case 'rate':
      rateFlashcard(target.dataset.rating);
      break;
    case 'start-quiz':
      startQuiz();
      break;
    case 'quiz-answer':
      answerQuiz(Number(target.dataset.index));
      break;
    case 'quiz-next':
      session.quiz = createQuizQuestion();
      renderView();
      break;
    case 'start-listening':
      session.listening = createListeningQuestion();
      navigate('listening');
      break;
    case 'listening-play':
      playListening();
      break;
    case 'listening-answer':
      answerListening(Number(target.dataset.index));
      break;
    case 'listening-next':
      session.listening = createListeningQuestion();
      renderView();
      break;
    case 'start-tones':
      session.toneQuiz = createToneQuestion();
      navigate('tones');
      break;
    case 'tone-play':
      playTone(target.dataset.tone);
      break;
    case 'tone-answer':
      answerTone(target.dataset.tone);
      break;
    case 'tone-next':
      session.toneQuiz = createToneQuestion();
      renderView();
      break;
    case 'start-writing':
      session.writing = createWritingExercise();
      navigate('writing');
      break;
    case 'writing-next':
      session.writing = createWritingExercise();
      renderView();
      break;
    case 'writing-clear':
      clearWritingCanvas();
      break;
    case 'writing-toggle-guide':
      session.writing.guide = !session.writing.guide;
      renderView();
      break;
    case 'writing-check':
      checkWriting();
      break;
    case 'writing-solution':
      session.writing.solution = true;
      renderView();
      break;
    case 'speak':
      speakText(target.dataset.text);
      break;
    case 'reset-stats':
      resetStats();
      break;
    default:
      break;
  }
}

function handleInput(event) {
  if (event.target.id === 'font-size') {
    state.settings.fontSize = Number(event.target.value);
    saveState();
    applySettings();
  }
}

function handleChange(event) {
  if (event.target.id === 'adaptive-toggle') {
    state.settings.adaptive = event.target.checked;
    saveState();
    showToast(state.settings.adaptive ? 'Adaptives Wiederholen ist aktiv.' : 'Adaptives Wiederholen ist pausiert.');
  }
}

function handleSubmit(event) {
  if (event.target.id === 'goal-form') {
    event.preventDefault();
    saveDailyGoal();
  }
}

function navigate(viewName) {
  currentView = viewName;
  renderNav();
  renderView();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function renderNav() {
  nav.innerHTML = navItems
    .map(
      (item) => `<button class="nav-button ${currentView === item.id ? 'active' : ''}" data-action="navigate" data-view="${item.id}" aria-current="${currentView === item.id ? 'page' : 'false'}"><span aria-hidden="true">${item.icon}</span><span>${item.label}</span></button>`,
    )
    .join('');
}

function renderView() {
  switch (currentView) {
    case 'flashcards':
      renderFlashcards();
      break;
    case 'quiz':
      renderQuiz();
      break;
    case 'writing':
      renderWriting();
      break;
    case 'listening':
      renderListening();
      break;
    case 'tones':
      renderTones();
      break;
    case 'stats':
      renderStats();
      break;
    case 'goals':
      renderGoals();
      break;
    default:
      renderHome();
      break;
  }

  if (currentView === 'flashcards') {
    bindFlashcardSwipe();
  }
  if (currentView === 'writing') {
    bindWritingCanvas();
  }
}

function renderHome() {
  const due = getDueWords(words, state).length;
  const today = state.stats.byDay[dayKey()] || 0;
  const primaryAction = due > 0 ? 'start-flashcards' : 'practice-all';
  const primaryLabel = due > 0 ? `${due} Karten üben` : 'Trotzdem üben';

  view.innerHTML = `
    <section class="hero">
      <div class="hero-copy">
        <p class="eyebrow">Willkommen zurück</p>
        <h2>Thai in kleinen Schritten lernen.</h2>
        <p>Karteikarten, Hörübungen und adaptive Wiederholungen bringen dich Schritt für Schritt zum Ziel.</p>
        <div class="hero-actions">
          <button class="primary" data-action="${primaryAction}">${primaryLabel}</button>
          <button class="secondary" data-action="start-quiz">Quiz starten</button>
        </div>
      </div>
      <div class="hero-art" aria-hidden="true"><span>ไทย</span><small>ไทยภาษา</small></div>
    </section>
    ${renderStatsCards(due, today)}
    <section class="panel">
      <div class="section-heading">
        <div><h3>Themen wählen</h3><p>Wähle, woran du gerade arbeiten möchtest.</p></div>
        <button class="text-button" data-action="select-all-categories">Alle auswählen</button>
      </div>
      <div class="category-grid">${renderCategoryPicker()}</div>
    </section>
    <section class="panel gesture-panel">
      <div class="section-heading"><div><h3>Karten mit Gesten bewerten</h3><p>Nach dem Aufdecken kannst du wischen oder die Buttons nutzen.</p></div></div>
      <div class="gesture-grid">
        <div><span class="gesture-arrow">→</span><strong>Gewusst</strong><small>rechts wischen</small></div>
        <div><span class="gesture-arrow">←</span><strong>Nicht gewusst</strong><small>links wischen</small></div>
        <div><span class="gesture-arrow">↑</span><strong>Schwer</strong><small>nach oben wischen</small></div>
      </div>
    </section>
    <section class="panel goal-preview">
      <div><p class="eyebrow">Dein Tagesziel</p><h3>${state.stats.byDay[dayKey()] || 0} von ${state.settings.dailyGoal} Antworten</h3><p>Kleines Üben regelmäßig ist effektiver als langes Pauken.</p></div>
      <button class="secondary" data-action="navigate" data-view="goals">Lernziele ansehen</button>
    </section>
  `;
}

function renderStatsCards(due, today) {
  return `
    <section class="stats-grid" aria-label="Kurze Statistik">
      <div class="stat-card"><span class="stat-icon">⏳</span><strong>${due}</strong><small>Karten fällig</small></div>
      <div class="stat-card"><span class="stat-icon">🔥</span><strong>${today}</strong><small>Antworten heute</small></div>
      <div class="stat-card"><span class="stat-icon">🎯</span><strong>${getAccuracy()}%</strong><small>Trefferquote</small></div>
    </section>
  `;
}

function renderCategoryPicker() {
  return categories
    .map((category) => {
      const active = state.settings.selectedCategories.includes(category.id);
      return `<button class="category-chip ${active ? 'active' : ''}" data-action="toggle-category" data-category="${category.id}" aria-pressed="${active}"><span aria-hidden="true">${category.icon}</span><span>${category.name}</span><span class="chip-check">${active ? '✓' : '+'}</span></button>`;
    })
    .join('');
}

function renderFlashcards() {
  const queue = session.flashcards.words;
  const index = session.flashcards.index;
  const revealed = session.flashcards.revealed;

  if (!queue.length) {
    view.innerHTML = `${moduleHeader('Karteikarten', 'Adaptives Üben mit deinen gewählten Themen.')}
      ${emptyState('Alles für jetzt geschafft', 'Keine Karten sind gerade fällig. Du kannst trotzdem alle gewählten Themen üben.', 'practice-all', 'Alle Themen üben')}`;
    return;
  }

  if (index >= queue.length) {
    view.innerHTML = `${moduleHeader('Karteikarten', 'Adaptives Üben mit deinen gewählten Themen.')}
      ${emptyState('Runde abgeschlossen', `Du hast ${queue.length} Karten bewertet. Dein Fortschritt wurde gespeichert.`, 'start-flashcards', 'Neue Runde starten')}`;
    return;
  }

  const word = queue[index];
  const tone = word.tone ? tones.find((item) => item.id === word.tone) : null;
  const disabled = revealed ? '' : 'disabled';

  view.innerHTML = `
    ${moduleHeader('Karteikarten', 'Decke die Antwort auf und bewerte sie mit einer Wischgesten-Richtung.')}
    <div class="session-bar"><span>Karte ${index + 1} von ${queue.length}</span><span>${getDueWords(words, state).length} noch fällig</span></div>
    <div id="flashcard" class="flashcard ${revealed ? 'revealed' : ''}" tabindex="0">
      <div class="swipe-feedback" aria-hidden="true"><span class="swipe-right">Gewusst</span><span class="swipe-left">Nicht gewusst</span><span class="swipe-up">Schwer</span></div>
      <div class="flashcard-top"><span class="badge">${categoryName(word.category)}</span>${tone ? `<span class="badge tone-badge">${tone.name}</span>` : ''}</div>
      ${revealed ? `
        <div class="flashcard-answer">
          <div class="thai-word">${word.thai}</div>
          <div class="romanization">${word.roman}</div>
          <h3>${word.german}</h3>
          <button class="speak-button" data-action="speak" data-text="${escapeAttr(word.thai)}">🔊 Anhören</button>
          ${word.example ? `<div class="example"><span>Beispiel</span><strong>${word.example}</strong><small>${word.exampleGerman}</small><button class="text-button" data-action="speak" data-text="${escapeAttr(word.example)}">Beispiel anhören</button></div>` : ''}
        </div>
      ` : `
        <div class="flashcard-prompt"><span class="prompt-label">Was bedeutet das?</span><h3>${word.german}</h3><p>Thai-Wort aufdecken und dir die Aussprache anhören.</p><button class="primary" data-action="reveal-card">Antwort aufdecken</button></div>
      `}
    </div>
    <div class="rating-buttons">
      <button class="rate-button unknown" data-action="rate" data-rating="unknown" ${disabled}>← Nicht gewusst</button>
      <button class="rate-button hard" data-action="rate" data-rating="hard" ${disabled}>↑ Schwer</button>
      <button class="rate-button knew" data-action="rate" data-rating="knew" ${disabled}>Gewusst →</button>
    </div>
    <p class="hint">Rechts = gewusst · Links = nicht gewusst · Oben = schwer</p>
  `;
}

function renderQuiz() {
  if (!session.quiz) {
    session.quiz = createQuizQuestion();
  }
  const question = session.quiz;
  if (!question) {
    view.innerHTML = `${moduleHeader('Quiz', 'Multiple-Choice mit deinen Themen.')}${emptyState('Keine Themen ausgewählt', 'Wähle auf der Übersicht mindestens ein Thema aus.', 'navigate', 'Themen wählen', 'home')}`;
    return;
  }

  const word = getWord(question.wordId);
  const answered = question.selected !== null;
  const prompt = question.mode === 'thai-to-german'
    ? `<div class="thai-prompt">${word.thai}</div><button class="speak-button" data-action="speak" data-text="${escapeAttr(word.thai)}">🔊 Anhören</button>`
    : `<div class="german-prompt">${word.german}</div><p>Wähle das passende thailändische Wort.</p>`;

  view.innerHTML = `
    ${moduleHeader('Quiz', 'Wechselnde Fragen: Thai zu Deutsch und Deutsch zu Thai.')}
    <div class="session-bar"><span>Frage ${session.quizScore.total + (answered ? 0 : 1)}</span><span>Richtig: ${session.quizScore.correct} / ${session.quizScore.total}</span></div>
    <section class="panel quiz-panel">
      <div class="quiz-prompt">${prompt}</div>
      <div class="answer-list">
        ${question.options.map((option, index) => {
          const isAnswer = option === question.answer;
          const isSelected = option === question.selected;
          const classes = ['answer-option', answered && isAnswer ? 'correct' : '', answered && isSelected && !question.correct ? 'wrong' : ''].filter(Boolean).join(' ');
          return `<button class="${classes}" data-action="quiz-answer" data-index="${index}" ${answered ? 'disabled' : ''}><span>${String.fromCharCode(65 + index)}</span><strong>${option}</strong>${answered && isAnswer ? '<span>✓</span>' : ''}${answered && isSelected && !question.correct ? '<span>×</span>' : ''}</button>`;
        }).join('')}
      </div>
      ${answered ? `<div class="feedback ${question.correct ? 'success' : 'error'}"><strong>${question.correct ? 'Richtig!' : 'Nicht ganz.'}</strong> ${word.thai} · ${word.roman} · ${word.german}</div><button class="primary" data-action="quiz-next">Nächste Frage</button>` : ''}
    </section>
  `;
}

function renderListening() {
  if (!session.listening) {
    session.listening = createListeningQuestion();
  }
  const question = session.listening;
  if (!question) {
    view.innerHTML = `${moduleHeader('Hören', 'Verstehe Thai über die Aussprache.')}${emptyState('Keine Themen ausgewählt', 'Wähle auf der Übersicht mindestens ein Thema aus.', 'navigate', 'Themen wählen', 'home')}`;
    return;
  }

  const word = getWord(question.wordId);
  const answered = question.selected !== null;
  const locked = answered || question.revealed;

  view.innerHTML = `
    ${moduleHeader('Hören', 'Spiele den Ton ab und wähle die richtige Bedeutung.')}
    <section class="panel listening-panel">
      <div class="audio-orb">🎧</div>
      <h3>${answered || question.revealed ? word.german : 'Was hast du gehört?'}</h3>
      <button class="audio-button" data-action="listening-play">▶ Ton abspielen</button>
      <p class="hint">Für bestes Ergebnis wird eine Thai-Sprachstimme deines Geräts verwendet.</p>
      ${answered || question.revealed ? `<div class="solution"><strong>${word.thai}</strong><span>${word.roman}</span><span>${word.german}</span><button class="text-button" data-action="speak" data-text="${escapeAttr(word.thai)}">Nochmal anhören</button></div>` : ''}
      <div class="answer-list">
        ${question.options.map((option, index) => {
          const isAnswer = option === question.answer;
          const isSelected = option === question.selected;
          const classes = ['answer-option', answered && isAnswer ? 'correct' : '', answered && isSelected && !question.correct ? 'wrong' : ''].filter(Boolean).join(' ');
          return `<button class="${classes}" data-action="listening-answer" data-index="${index}" ${locked ? 'disabled' : ''}><span>${String.fromCharCode(65 + index)}</span><strong>${option}</strong></button>`;
        }).join('')}
      </div>
      ${answered ? `<div class="feedback ${question.correct ? 'success' : 'error'}">${question.correct ? 'Richtig verstanden!' : 'Das war nicht die richtige Bedeutung.'}</div><button class="primary" data-action="listening-next">Nächster Ton</button>` : question.revealed ? `<button class="primary" data-action="listening-next">Nächster Ton</button>` : ''}
    </section>
  `;
}

function renderTones() {
  if (!session.toneQuiz) {
    session.toneQuiz = createToneQuestion();
  }
  const question = session.toneQuiz;
  const answered = question.selected !== null;

  view.innerHTML = `
    ${moduleHeader('Töne', 'Thai ist eine Tonsprache: Die Tonhöhe kann die Bedeutung verändern.')}
    <section class="tone-grid">
      ${tones.map((tone) => `<article class="tone-card"><div class="tone-symbol">${tone.symbol}</div><div><span class="badge">${tone.thaiName}</span><h3>${tone.name}</h3><p>${tone.description}</p><div class="tone-example"><strong>${tone.exampleThai}</strong><span>${tone.exampleRoman} · ${tone.exampleGerman}</span><button class="text-button" data-action="tone-play" data-tone="${tone.id}">🔊 Beispiel</button></div></div></article>`).join('')}
    </section>
    <section class="panel tone-quiz-panel">
      <div class="section-heading"><div><p class="eyebrow">Ton-Quiz</p><h3>Welcher Ton ist zu hören?</h3></div><button class="audio-button small" data-action="tone-play" data-tone="${question.toneId}">▶ Abspielen</button></div>
      <div class="answer-list tone-answer-list">
        ${question.options.map((toneId) => {
          const tone = tones.find((item) => item.id === toneId);
          const isAnswer = toneId === question.answer;
          const isSelected = toneId === question.selected;
          const classes = ['answer-option', answered && isAnswer ? 'correct' : '', answered && isSelected && !question.correct ? 'wrong' : ''].filter(Boolean).join(' ');
          return `<button class="${classes}" data-action="tone-answer" data-tone="${toneId}" ${answered ? 'disabled' : ''}><strong>${tone.name}</strong><span>${tone.english}</span></button>`;
        }).join('')}
      </div>
      ${answered ? `<div class="feedback ${question.correct ? 'success' : 'error'}">${question.correct ? 'Richtig!' : 'Noch nicht ganz.'} Beispiel: ${getTone(question.answer).exampleThai} · ${getTone(question.answer).exampleRoman}</div><button class="primary" data-action="tone-next">Nächster Ton</button>` : ''}
    </section>
  `;
}

function renderWriting() {
  if (!session.writing) {
    session.writing = createWritingExercise();
  }
  const exercise = session.writing;
  if (!exercise) {
    view.innerHTML = `${moduleHeader('Schreiben', 'Schreibübungen mit deinen Themen.')}${emptyState('Keine Themen ausgewählt', 'Wähle auf der Übersicht mindestens ein Thema aus.', 'navigate', 'Themen wählen', 'home')}`;
    return;
  }

  const word = getWord(exercise.wordId);
  const feedback = exercise.feedback;

  view.innerHTML = `
    ${moduleHeader('Schreiben', 'Spure das Wort auf der Schreibfläche und tippe es zur Kontrolle ein.')}
    <section class="panel writing-panel">
      <div class="writing-prompt"><span>${word.german}</span><strong>${word.roman}</strong><button class="speak-button" data-action="speak" data-text="${escapeAttr(word.thai)}">🔊 Vorbild anhören</button></div>
      <div class="writing-area">
        <div class="writing-guide ${exercise.guide ? '' : 'is-hidden'}" aria-hidden="true">${word.thai}</div>
        <canvas id="writing-canvas" width="700" height="260" aria-label="Schreibfläche für ${word.thai}"></canvas>
      </div>
      <div class="writing-tools"><button class="secondary" data-action="writing-clear">Löschen</button><button class="secondary" data-action="writing-toggle-guide">${exercise.guide ? 'Vorbild ausblenden' : 'Vorbild einblenden'}</button><button class="secondary" data-action="writing-next">Neues Wort</button></div>
      <div class="writing-check">
        <label for="writing-input">Thai-Wort zur Kontrolle tippen</label>
        <div class="input-row"><input id="writing-input" type="text" lang="th" autocomplete="off" placeholder="Thai-Wort eingeben"><button class="primary" data-action="writing-check">Prüfen</button></div>
      </div>
      ${feedback ? `<div class="feedback ${feedback.correct ? 'success' : 'error'}">${feedback.correct ? 'Richtig geschrieben!' : 'Noch nicht ganz.'} Lösung: <strong>${word.thai}</strong> · ${word.roman}</div>` : ''}
      ${exercise.solution && !feedback ? `<div class="solution"><span>Lösung</span><strong>${word.thai}</strong><span>${word.roman} · ${word.german}</span></div>` : ''}
      ${exercise.solution ? '' : '<button class="text-button" data-action="writing-solution">Lösung anzeigen</button>'}
    </section>
  `;
}

function renderStats() {
  const answers = state.stats.answers;
  const accuracy = getAccuracy();
  const due = getDueWords(words, state).length;
  const mastered = words.filter((word) => (state.progress[word.id]?.box || 0) >= 3).length;
  const today = state.stats.byDay[dayKey()] || 0;
  const days = getLast7Days(state.stats);
  const maxDay = Math.max(...days.map((day) => day.count), 1);
  const categoryRows = [...categories, ...(state.stats.byCategory.tones ? [{ id: 'tones', name: 'Töne', icon: '🎵' }] : [])];

  view.innerHTML = `
    ${moduleHeader('Statistik', 'Dein lokaler Lernfortschritt auf einen Blick.')}
    <section class="stats-grid detailed-stats">
      <div class="stat-card"><span class="stat-icon">📝</span><strong>${answers}</strong><small>Antworten gesamt</small></div>
      <div class="stat-card"><span class="stat-icon">🎯</span><strong>${accuracy}%</strong><small>Trefferquote</small></div>
      <div class="stat-card"><span class="stat-icon">⏳</span><strong>${due}</strong><small>Karten fällig</small></div>
      <div class="stat-card"><span class="stat-icon">🌱</span><strong>${mastered}</strong><small>Wörter gefestigt</small></div>
      <div class="stat-card"><span class="stat-icon">🔥</span><strong>${today}</strong><small>Antworten heute</small></div>
      <div class="stat-card"><span class="stat-icon">💪</span><strong>${state.stats.hard}</strong><small>schwere Antworten</small></div>
    </section>
    <section class="panel chart-panel">
      <div class="section-heading"><div><h3>Letzte 7 Tage</h3><p>Anzahl deiner Antworten pro Tag.</p></div></div>
      <div class="bar-chart">
        ${days.map((day) => `<div class="bar-column"><span class="bar-value">${day.count}</span><div class="bar-track"><div class="bar" style="height:${Math.max(6, Math.round((day.count / maxDay) * 100))}%"></div></div><small>${day.label}</small></div>`).join('')}
      </div>
    </section>
    <section class="panel">
      <div class="section-heading"><div><h3>Themen im Detail</h3><p>Trefferquote pro Kategorie. Schwer zählt als geschafft.</p></div></div>
      <div class="category-stats">
        ${categoryRows.map((category) => {
          const data = state.stats.byCategory[category.id] || { answers: 0, correct: 0 };
          const percent = data.answers ? Math.round((data.correct / data.answers) * 100) : 0;
          return `<div class="category-stat"><div><span>${category.icon} ${category.name}</span><strong>${data.answers ? `${percent}%` : '—'}</strong></div><div class="progress-track"><div class="progress-fill" style="width:${percent}%"></div></div><small>${data.answers || 0} Antworten</small></div>`;
        }).join('')}
      </div>
    </section>
    <button class="danger-button" data-action="reset-stats">Statistik und Fortschritt zurücksetzen</button>
  `;
}

function renderGoals() {
  const today = state.stats.byDay[dayKey()] || 0;
  const mastered = words.filter((word) => (state.progress[word.id]?.box || 0) >= 3).length;
  const activeCategories = categories.filter((category) => (state.stats.byCategory[category.id]?.answers || 0) > 0).length;
  const goals = [
    { title: 'Tagesziel', description: `${today} von ${state.settings.dailyGoal} Antworten heute`, value: today, target: state.settings.dailyGoal },
    { title: 'Erste Schritte', description: 'Sammle deine ersten 10 Antworten', value: state.stats.answers, target: 10 },
    { title: 'Dranbleiben', description: 'Erreiche 50 Antworten overall', value: state.stats.answers, target: 50 },
    { title: 'Wortschatz festigen', description: '5 Wörter in Stufe 3 oder höher', value: mastered, target: 5 },
    { title: 'Themen entdecken', description: `Alle ${categories.length} Themen ausprobieren`, value: activeCategories, target: categories.length },
  ];

  view.innerHTML = `
    ${moduleHeader('Lernziele', 'Setze ein realistisches Tagesziel und behalte deine Meilensteine im Blick.')}
    <section class="panel goal-form-panel">
      <form id="goal-form"><label for="daily-goal">Wie viele Antworten möchtest du pro Tag schaffen?</label><div class="input-row"><input id="daily-goal" type="number" min="1" max="1000" value="${state.settings.dailyGoal}"><button class="primary" type="submit">Tagesziel speichern</button></div></form>
    </section>
    <section class="goals-grid">
      ${goals.map((goal) => goalCard(goal)).join('')}
    </section>
  `;
}

function goalCard(goal) {
  const percent = Math.min(100, Math.round((goal.value / goal.target) * 100));
  const complete = goal.value >= goal.target;
  return `<article class="goal-card ${complete ? 'complete' : ''}"><div class="goal-icon">${complete ? '✓' : '🎯'}</div><div><h3>${goal.title}</h3><p>${goal.description}</p><div class="progress-track"><div class="progress-fill" style="width:${percent}%"></div></div><small>${Math.min(goal.value, goal.target)} / ${goal.target}${complete ? ' · Erreicht!' : ''}</small></div></article>`;
}

function moduleHeader(title, description) {
  return `<section class="module-header"><div><p class="eyebrow">Lernbereich</p><h2>${title}</h2><p>${description}</p></div></section>${renderTopicSummary()}`;
}

function renderTopicSummary() {
  const selected = categories.filter((category) => state.settings.selectedCategories.includes(category.id));
  return `<div class="topic-summary"><span>${selected.map((category) => `${category.icon} ${category.name}`).join(' · ')}</span><button class="text-button" data-action="navigate" data-view="home">Themen ändern</button></div>`;
}

function emptyState(title, text, action, label, viewName) {
  const actionAttribute = viewName ? `data-action="navigate" data-view="${viewName}"` : `data-action="${action}"`;
  return `<section class="panel empty-state"><div class="empty-icon">🌿</div><h3>${title}</h3><p>${text}</p><button class="primary" ${actionAttribute}>${label}</button></section>`;
}

function startFlashcards(practiceAll) {
  const pool = practiceAll ? getSelectedWords(words, state) : getDueWords(words, state);
  session.flashcards = { words: shuffle(pool), index: 0, revealed: false };
  navigate('flashcards');
}

function rateFlashcard(rating) {
  const word = session.flashcards.words[session.flashcards.index];
  if (!word || !session.flashcards.revealed) {
    return;
  }

  state = applyRating(state, word, rating, Date.now());
  saveState();
  session.flashcards.index += 1;
  session.flashcards.revealed = false;
  showToast(rating === 'knew' ? 'Gewusst — gut gemacht!' : rating === 'hard' ? 'Schwer — kommt bald wieder.' : 'Nicht gewusst — wird bald wiederholt.');
  renderView();
}

function bindFlashcardSwipe() {
  const card = document.querySelector('#flashcard');
  if (!card || !session.flashcards.revealed) {
    return;
  }

  let startX = 0;
  let startY = 0;
  let active = false;

  const reset = () => {
    active = false;
    card.style.transform = '';
    card.removeAttribute('data-direction');
  };

  card.addEventListener('pointerdown', (event) => {
    active = true;
    startX = event.clientX;
    startY = event.clientY;
    card.setPointerCapture(event.pointerId);
  });

  card.addEventListener('pointermove', (event) => {
    if (!active) {
      return;
    }
    const deltaX = event.clientX - startX;
    const deltaY = event.clientY - startY;
    card.style.transform = `translate(${deltaX}px, ${deltaY}px) rotate(${deltaX / 25}deg)`;
    if (Math.abs(deltaX) > Math.abs(deltaY)) {
      card.dataset.direction = deltaX > 0 ? 'right' : 'left';
    } else if (deltaY < 0) {
      card.dataset.direction = 'up';
    } else {
      card.removeAttribute('data-direction');
    }
  });

  card.addEventListener('pointerup', (event) => {
    if (!active) {
      return;
    }
    const deltaX = event.clientX - startX;
    const deltaY = event.clientY - startY;
    if (Math.abs(deltaX) > 90 && Math.abs(deltaX) > Math.abs(deltaY)) {
      rateFlashcard(deltaX > 0 ? 'knew' : 'unknown');
      return;
    }
    if (deltaY < -90 && Math.abs(deltaY) > Math.abs(deltaX)) {
      rateFlashcard('hard');
      return;
    }
    reset();
  });

  card.addEventListener('pointercancel', reset);
}

function startQuiz() {
  session.quiz = createQuizQuestion();
  session.quizScore = { correct: 0, total: 0 };
  navigate('quiz');
}

function createQuizQuestion() {
  const pool = getSelectedWords(words, state);
  if (!pool.length) {
    return null;
  }
  const word = randomItem(pool);
  const mode = Math.random() < 0.5 ? 'thai-to-german' : 'german-to-thai';
  const options = shuffle([word, ...shuffle(pool.filter((item) => item.id !== word.id)).slice(0, 3)]);
  return {
    wordId: word.id,
    mode,
    options: options.map((item) => (mode === 'thai-to-german' ? item.german : item.thai)),
    answer: mode === 'thai-to-german' ? word.german : word.thai,
    selected: null,
    correct: null,
  };
}

function answerQuiz(index) {
  const question = session.quiz;
  if (!question || question.selected !== null) {
    return;
  }
  const word = getWord(question.wordId);
  const selected = question.options[index];
  question.selected = selected;
  question.correct = selected === question.answer;
  session.quizScore.total += 1;
  if (question.correct) {
    session.quizScore.correct += 1;
  }
  state = applyRating(state, word, question.correct ? 'knew' : 'unknown', Date.now());
  saveState();
  renderView();
}

function createListeningQuestion() {
  const pool = getSelectedWords(words, state);
  if (!pool.length) {
    return null;
  }
  const word = randomItem(pool);
  const options = shuffle([word, ...shuffle(pool.filter((item) => item.id !== word.id)).slice(0, 3)]).map((item) => item.german);
  return {
    wordId: word.id,
    options,
    answer: word.german,
    selected: null,
    correct: null,
    revealed: false,
  };
}

function playListening() {
  const question = session.listening;
  if (!question) {
    return;
  }
  const word = getWord(question.wordId);
  if (!speakText(word.thai)) {
    question.revealed = true;
    renderView();
  }
}

function answerListening(index) {
  const question = session.listening;
  if (!question || question.selected !== null || question.revealed) {
    return;
  }
  const word = getWord(question.wordId);
  const selected = question.options[index];
  question.selected = selected;
  question.correct = selected === question.answer;
  state = applyRating(state, word, question.correct ? 'knew' : 'unknown', Date.now());
  saveState();
  renderView();
}

function createToneQuestion() {
  const tone = randomItem(tones);
  return {
    toneId: tone.id,
    options: shuffle(tones.map((item) => item.id)),
    answer: tone.id,
    selected: null,
    correct: null,
  };
}

function playTone(toneId) {
  const tone = getTone(toneId);
  if (tone) {
    speakText(tone.exampleThai);
  }
}

function answerTone(toneId) {
  const question = session.toneQuiz;
  if (!question || question.selected !== null) {
    return;
  }
  const tone = getTone(question.toneId);
  question.selected = toneId;
  question.correct = toneId === question.answer;
  state = applyRating(state, { id: `tone-${tone.id}`, category: 'tones' }, question.correct ? 'knew' : 'unknown', Date.now());
  saveState();
  renderView();
}

function createWritingExercise() {
  const pool = getSelectedWords(words, state);
  if (!pool.length) {
    return null;
  }
  const word = randomItem(pool);
  return { wordId: word.id, guide: true, solution: false, feedback: null };
}

function bindWritingCanvas() {
  const canvas = document.querySelector('#writing-canvas');
  if (!canvas) {
    return;
  }
  const context = canvas.getContext('2d');
  context.strokeStyle = '#5b2a86';
  context.lineWidth = 5;
  context.lineCap = 'round';
  context.lineJoin = 'round';
  let drawing = false;

  const position = (event) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  canvas.addEventListener('pointerdown', (event) => {
    drawing = true;
    canvas.setPointerCapture(event.pointerId);
    const point = position(event);
    context.beginPath();
    context.moveTo(point.x, point.y);
  });

  canvas.addEventListener('pointermove', (event) => {
    if (!drawing) {
      return;
    }
    const point = position(event);
    context.lineTo(point.x, point.y);
    context.stroke();
  });

  canvas.addEventListener('pointerup', () => {
    drawing = false;
  });
  canvas.addEventListener('pointercancel', () => {
    drawing = false;
  });
}

function clearWritingCanvas() {
  const canvas = document.querySelector('#writing-canvas');
  if (canvas) {
    canvas.getContext('2d').clearRect(0, 0, canvas.width, canvas.height);
  }
}

function checkWriting() {
  const exercise = session.writing;
  if (!exercise) {
    return;
  }
  const input = document.querySelector('#writing-input');
  const value = input?.value.trim() || '';
  if (!value) {
    showToast('Tippe zuerst das Thai-Wort ein.');
    return;
  }
  const word = getWord(exercise.wordId);
  const correct = normalizeThai(value) === normalizeThai(word.thai);
  exercise.feedback = { correct };
  exercise.solution = true;
  state = applyRating(state, word, correct ? 'knew' : 'unknown', Date.now());
  saveState();
  renderView();
}

function normalizeThai(value) {
  return value.normalize('NFC').replace(/\s+/g, '');
}

function resetStats() {
  if (!window.confirm('Statistik und Lernfortschritt wirklich zurücksetzen?')) {
    return;
  }
  const fresh = createDefaultState(categoryIds);
  state.progress = {};
  state.stats = fresh.stats;
  saveState();
  renderView();
  showToast('Statistik und Fortschritt wurden zurückgesetzt.');
}

function saveDailyGoal() {
  const input = document.querySelector('#daily-goal');
  const value = Math.round(Number(input?.value));
  if (!Number.isFinite(value) || value < 1) {
    showToast('Das Tagesziel muss mindestens 1 sein.');
    return;
  }
  state.settings.dailyGoal = Math.min(1000, value);
  saveState();
  renderView();
  showToast('Tagesziel gespeichert.');
}

function getAccuracy() {
  return state.stats.answers ? Math.round((state.stats.correct / state.stats.answers) * 100) : 0;
}

function getWord(wordId) {
  return words.find((word) => word.id === wordId);
}

function getTone(toneId) {
  return tones.find((tone) => tone.id === toneId);
}

function categoryName(categoryId) {
  return categories.find((category) => category.id === categoryId)?.name || 'Töne';
}

function applySettings() {
  document.documentElement.style.setProperty('--app-font-size', `${state.settings.fontSize}px`);
  fontSizeInput.value = state.settings.fontSize;
  fontSizeValue.value = `${state.settings.fontSize}px`;
  fontSizeValue.textContent = `${state.settings.fontSize}px`;
  adaptiveToggle.checked = state.settings.adaptive;
}

function loadState() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return normalizeState(raw, categoryIds);
  } catch {
    return createDefaultState(categoryIds);
  }
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    showToast('Lokale Speicherung ist in diesem Browser nicht verfügbar.');
  }
}

function speakText(text) {
  if (!('speechSynthesis' in window) || !('SpeechSynthesisUtterance' in window)) {
    showToast('Sprachausgabe wird von diesem Browser nicht unterstützt.');
    return false;
  }
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'th-TH';
  utterance.rate = 0.75;
  const voice = window.speechSynthesis.getVoices().find((item) => item.lang.toLowerCase().startsWith('th'));
  if (voice) {
    utterance.voice = voice;
  }
  window.speechSynthesis.speak(utterance);
  return true;
}

function showToast(message) {
  const toast = document.querySelector('#toast');
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2600);
}

function randomItem(items) {
  return items[Math.floor(Math.random() * items.length)];
}

function shuffle(items) {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(Math.random() * (index + 1));
    [copy[index], copy[randomIndex]] = [copy[randomIndex], copy[index]];
  }
  return copy;
}

function escapeAttr(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[character]);
}
