/* ========================================
   QuizFlow — App Logic
   ======================================== */

// State
let questions = [];        // full bank from storage
let activeQuestions = [];  // subset used in current session (shuffled/sliced)
let currentIndex = 0;
let score = 0;
let answered = 0;
let userAnswers = [];
let editingIndex = -1;

// Session settings
let shuffleEnabled = false;
let questionCount = 0; // 0 = all

const STORAGE_KEY = 'quizflow_questions';
const STORAGE_VERSION_KEY = 'quizflow_version';
const CURRENT_VERSION = 'v4'; // bump this whenever quiz_data.js is updated

// ========================================
// Initialization
// ========================================

document.addEventListener('DOMContentLoaded', () => {
  flushIfStale();
  loadQuestions();
  renderManageList();
  updateQuizView();
});

function flushIfStale() {
  const storedVersion = localStorage.getItem(STORAGE_VERSION_KEY);
  if (storedVersion !== CURRENT_VERSION) {
    // Stored data is from an older version — wipe it so fresh data loads correctly
    localStorage.removeItem(STORAGE_KEY);
    localStorage.setItem(STORAGE_VERSION_KEY, CURRENT_VERSION);
  }
}

// ========================================
// Local Storage
// ========================================

function loadQuestions() {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    if (data) {
      questions = JSON.parse(data);
    }
  } catch (e) {
    console.error('Failed to load questions:', e);
    questions = [];
  }
}

function saveToStorage() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(questions));
}

// ========================================
// View Switching
// ========================================

function switchView(view) {
  document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));

  document.getElementById(`view-${view}`).classList.add('active');
  document.getElementById(`nav-${view}`).classList.add('active');

  if (view === 'quiz') {
    updateQuizView();
  } else if (view === 'manage') {
    renderManageList();
  }
}

// ========================================
// Quiz Logic
// ========================================

// Fisher-Yates shuffle
function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Show the start card (or empty state)
function updateQuizView() {
  const emptyEl   = document.getElementById('quiz-empty');
  const startEl   = document.getElementById('quiz-start');
  const activeEl  = document.getElementById('quiz-active');
  const resultsEl = document.getElementById('quiz-results');

  [emptyEl, startEl, activeEl, resultsEl].forEach(el => el.classList.add('hidden'));

  if (questions.length === 0) {
    emptyEl.classList.remove('hidden');
    return;
  }

  // Init count to full bank if not set
  if (questionCount === 0) questionCount = questions.length;
  questionCount = Math.min(questionCount, questions.length);

  // Update start card UI
  document.getElementById('start-title').textContent = 'Ready to Quiz?';
  document.getElementById('start-subtitle').textContent = `${questions.length} questions loaded`;
  updateCountDisplay();

  startEl.classList.remove('hidden');
}

function toggleShuffle() {
  shuffleEnabled = !shuffleEnabled;
  const toggle = document.getElementById('shuffle-toggle');
  toggle.classList.toggle('on', shuffleEnabled);
}

function adjustCount(delta) {
  const max = questions.length;
  const step = Math.abs(delta);
  questionCount = Math.max(step, Math.min(max, questionCount + delta));
  updateCountDisplay();
}

function updateCountDisplay() {
  const max = questions.length;
  document.getElementById('count-value').textContent = questionCount;
  document.getElementById('count-desc').textContent =
    questionCount === max ? 'All questions' : `${questionCount} of ${max}`;
}

function startQuiz() {
  // Build active set
  let pool = [...questions];
  if (shuffleEnabled) pool = shuffle(pool);
  activeQuestions = pool.slice(0, questionCount);

  // Reset state
  currentIndex = 0;
  score = 0;
  answered = 0;
  userAnswers = [];

  document.getElementById('quiz-start').classList.add('hidden');
  document.getElementById('quiz-active').classList.remove('hidden');
  renderQuestion();
}

function renderQuestion() {
  const q = activeQuestions[currentIndex];
  const total = activeQuestions.length;

  document.getElementById('progress-text').textContent = `Question ${currentIndex + 1} of ${total}`;
  document.getElementById('score-text').textContent = `Score: ${score}/${answered}`;
  document.getElementById('progress-fill').style.width = `${(currentIndex / total) * 100}%`;

  document.getElementById('question-number').textContent = `Q${currentIndex + 1}`;
  document.getElementById('question-text').textContent = q.question;

  const grid = document.getElementById('choices-grid');
  const letters = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
  grid.innerHTML = '';

  q.choices.forEach((choice, i) => {
    const btn = document.createElement('button');
    btn.className = 'choice-btn';
    btn.id = `choice-${i}`;
    btn.innerHTML = `
      <span class="choice-letter">${letters[i] || i + 1}</span>
      <span class="choice-text">${choice}</span>
    `;
    btn.onclick = () => selectAnswer(i);
    grid.appendChild(btn);
  });

  const explBox = document.getElementById('explanation-box');
  explBox.className = 'explanation-box hidden';
  document.getElementById('question-actions').classList.add('hidden');

  const card = document.getElementById('question-card');
  card.style.animation = 'none';
  card.offsetHeight;
  card.style.animation = 'cardIn 0.4s ease';
}

function selectAnswer(selectedIndex) {
  const q = activeQuestions[currentIndex];
  const isCorrect = selectedIndex === q.correct;

  document.querySelectorAll('.choice-btn').forEach(btn => btn.classList.add('disabled'));
  document.getElementById(`choice-${selectedIndex}`).classList.add(isCorrect ? 'correct' : 'wrong');
  if (!isCorrect) document.getElementById(`choice-${q.correct}`).classList.add('correct');

  answered++;
  if (isCorrect) score++;
  userAnswers.push({ selected: selectedIndex, correct: q.correct, isCorrect });

  const explBox = document.getElementById('explanation-box');
  explBox.classList.remove('hidden', 'correct-explanation', 'wrong-explanation');
  explBox.classList.add(isCorrect ? 'correct-explanation' : 'wrong-explanation');

  document.getElementById('explanation-icon').textContent = isCorrect ? '✅' : '❌';
  document.getElementById('explanation-title').textContent = isCorrect ? 'Correct!' : 'Incorrect';
  document.getElementById('explanation-text').textContent = q.explanation || 'No explanation provided.';

  document.getElementById('question-actions').classList.remove('hidden');
  document.getElementById('score-text').textContent = `Score: ${score}/${answered}`;

  const nextBtn = document.getElementById('btn-next');
  if (currentIndex >= activeQuestions.length - 1) {
    nextBtn.innerHTML = `See Results <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>`;
  } else {
    nextBtn.innerHTML = `Next Question <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>`;
  }
}

function nextQuestion() {
  if (currentIndex >= activeQuestions.length - 1) { showResults(); return; }
  currentIndex++;
  renderQuestion();
}

function showResults() {
  const total = activeQuestions.length;
  const percent = Math.round((score / total) * 100);

  document.getElementById('quiz-active').classList.add('hidden');
  document.getElementById('quiz-results').classList.remove('hidden');

  document.getElementById('results-score-big').textContent = score;
  document.getElementById('results-score-total').textContent = total;
  document.getElementById('results-percent').textContent = `${percent}%`;

  let icon, message;
  if (percent === 100)     { icon = '🏆'; message = 'Perfect score! You aced every single question!'; }
  else if (percent >= 80)  { icon = '🎉'; message = 'Great job! You really know your stuff!'; }
  else if (percent >= 60)  { icon = '👍'; message = 'Good effort! Keep studying to improve.'; }
  else if (percent >= 40)  { icon = '📖'; message = 'Room for improvement. Review the explanations below.'; }
  else                     { icon = '💪'; message = "Don't give up! Review the material and try again."; }

  document.getElementById('results-icon').textContent = icon;
  document.getElementById('results-message').textContent = message;

  const reviewList = document.getElementById('review-list');
  const letters = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
  reviewList.innerHTML = '';

  activeQuestions.forEach((q, i) => {
    const ua = userAnswers[i];
    if (!ua) return;
    const div = document.createElement('div');
    div.className = `review-item ${ua.isCorrect ? 'review-correct' : 'review-wrong'}`;
    const answerHTML = ua.isCorrect
      ? `<p class="review-answer">Your answer: <span class="correct-text">${letters[ua.selected]}. ${q.choices[ua.selected]}</span></p>`
      : `<p class="review-answer">Your answer: <span class="wrong-text">${letters[ua.selected]}. ${q.choices[ua.selected]}</span></p>
         <p class="review-answer">Correct answer: <span class="correct-text">${letters[ua.correct]}. ${q.choices[ua.correct]}</span></p>`;
    div.innerHTML = `
      <p class="review-question">Q${i + 1}. ${q.question}</p>
      ${answerHTML}
      <p class="review-explanation">${q.explanation || 'No explanation provided.'}</p>
    `;
    reviewList.appendChild(div);
  });

  document.getElementById('progress-fill').style.width = '100%';
}

function restartQuiz() {
  document.getElementById('quiz-results').classList.add('hidden');
  updateQuizView();
}

// ========================================
// Manage Questions
// ========================================

function renderManageList() {
  const listEl = document.getElementById('questions-list');
  const emptyEl = document.getElementById('manage-empty');
  const statsBar = document.getElementById('stats-bar');

  // Always clear the list (don't touch emptyEl's DOM position)
  listEl.innerHTML = '';

  if (questions.length === 0) {
    emptyEl.classList.remove('hidden');
    statsBar.classList.add('hidden');
    return;
  }

  emptyEl.classList.add('hidden');
  statsBar.classList.remove('hidden');

  const letters = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];

  questions.forEach((q, i) => {
    const div = document.createElement('div');
    div.className = 'question-item';
    div.innerHTML = `
      <div class="question-item-number">${i + 1}</div>
      <div class="question-item-content">
        <div class="question-item-text">${q.question}</div>
        <div class="question-item-meta">${q.choices.length} choices · Correct: ${letters[q.correct] !== undefined ? letters[q.correct] : q.correct}</div>
      </div>
      <div class="question-item-actions">
        <button class="icon-btn" title="Edit" onclick="editQuestion(${i})">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
        </button>
        <button class="icon-btn delete" title="Delete" onclick="deleteQuestion(${i})">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
        </button>
      </div>
    `;
    listEl.appendChild(div);
  });

  document.getElementById('stat-total').textContent = questions.length;
}

// ========================================
// Confirm Modal (replaces window.confirm — broken on file://)
// ========================================

let confirmCallback = null;

function showConfirm(title, message, onConfirm) {
  document.getElementById('confirm-title').textContent = title;
  document.getElementById('confirm-message').textContent = message;
  document.getElementById('modal-confirm').classList.remove('hidden');

  confirmCallback = onConfirm;

  const okBtn = document.getElementById('confirm-ok-btn');
  // Clone the button to remove any stale event listeners from previous calls
  const newOkBtn = okBtn.cloneNode(true);
  okBtn.parentNode.replaceChild(newOkBtn, okBtn);

  newOkBtn.onclick = () => {
    const cb = confirmCallback; // capture before close nulls it
    confirmCallback = null;
    document.getElementById('modal-confirm').classList.add('hidden');
    if (cb) cb();
  };
}

function closeConfirmModal() {
  confirmCallback = null;
  document.getElementById('modal-confirm').classList.add('hidden');
}

// ========================================
// Add / Edit Question Modal
// ========================================

function openAddModal() {
  editingIndex = -1;
  document.getElementById('modal-add-title').textContent = 'Add Question';
  document.getElementById('btn-save-question').textContent = 'Save Question';
  clearModalInputs();
  document.getElementById('modal-add').classList.remove('hidden');
}

function editQuestion(index) {
  editingIndex = index;
  const q = questions[index];

  document.getElementById('modal-add-title').textContent = 'Edit Question';
  document.getElementById('btn-save-question').textContent = 'Update Question';

  document.getElementById('input-question').value = q.question;
  document.getElementById('input-explanation').value = q.explanation || '';

  const choiceInputs = document.querySelectorAll('.choice-input');
  const radioInputs = document.querySelectorAll('input[name="correct-choice"]');

  choiceInputs.forEach((input, i) => {
    input.value = q.choices[i] || '';
  });

  radioInputs.forEach((radio, i) => {
    radio.checked = i === q.correct;
  });

  document.getElementById('modal-add').classList.remove('hidden');
}

function closeAddModal() {
  document.getElementById('modal-add').classList.add('hidden');
  clearModalInputs();
}

function clearModalInputs() {
  document.getElementById('input-question').value = '';
  document.getElementById('input-explanation').value = '';
  document.querySelectorAll('.choice-input').forEach(input => input.value = '');
  document.querySelector('input[name="correct-choice"][value="0"]').checked = true;
}

function saveQuestion() {
  const questionText = document.getElementById('input-question').value.trim();
  const explanation = document.getElementById('input-explanation').value.trim();

  const choiceInputs = document.querySelectorAll('.choice-input');
  const choices = [];
  choiceInputs.forEach(input => {
    const val = input.value.trim();
    if (val) choices.push(val);
  });

  const correctRadio = document.querySelector('input[name="correct-choice"]:checked');
  const correctIndex = parseInt(correctRadio.value);

  if (!questionText) { showToast('Please enter a question.'); return; }
  if (choices.length < 2) { showToast('Please add at least 2 choices.'); return; }
  if (correctIndex >= choices.length) { showToast('Correct answer index is out of range.'); return; }

  const questionObj = { question: questionText, choices, correct: correctIndex, explanation };

  if (editingIndex >= 0) {
    questions[editingIndex] = questionObj;
    showToast('Question updated!');
  } else {
    questions.push(questionObj);
    showToast('Question added!');
  }

  saveToStorage();
  closeAddModal();
  renderManageList();
}

function deleteQuestion(index) {
  showConfirm(
    'Delete Question',
    `Are you sure you want to delete question ${index + 1}? This cannot be undone.`,
    () => {
      questions.splice(index, 1);
      saveToStorage();
      renderManageList();
      showToast('Question deleted.');
    }
  );
}

// ========================================
// Import / Export / Subject Management
// ========================================

function openImportModal() {
  document.getElementById('input-import').value = '';
  document.getElementById('modal-import').classList.remove('hidden');
}

function closeImportModal() {
  document.getElementById('modal-import').classList.add('hidden');
}

function importQuestions() {
  const raw = document.getElementById('input-import').value.trim();
  if (!raw) { showToast('Please paste some JSON.'); return; }

  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) { showToast('JSON must be an array of question objects.'); return; }

    let imported = 0;
    parsed.forEach(item => {
      if (item.question && Array.isArray(item.choices) && typeof item.correct === 'number') {
        questions.push({ question: item.question, choices: item.choices, correct: item.correct, explanation: item.explanation || '' });
        imported++;
      }
    });

    if (imported === 0) { showToast('No valid questions found in JSON.'); return; }

    saveToStorage();
    closeImportModal();
    renderManageList();
    showToast(`Imported ${imported} question${imported !== 1 ? 's' : ''}!`);
  } catch (e) {
    showToast('Invalid JSON format. Please check your input.');
  }
}

function exportQuestions() {
  if (questions.length === 0) { showToast('No questions to export.'); return; }

  const json = JSON.stringify(questions, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'quizflow_questions.json';
  a.click();
  URL.revokeObjectURL(url);
  showToast('Questions exported!');
}

// Load and APPEND a subject
function loadPredefined(type) {
  if (!PRELOADED_DATA || !PRELOADED_DATA[type]) {
    showToast('Failed to load predefined data.');
    return;
  }
  questions = questions.concat(PRELOADED_DATA[type]);
  saveToStorage();
  renderManageList();
  showToast(`Loaded ${PRELOADED_DATA[type].length} questions.`);
}

// REPLACE existing questions with a subject (with confirmation)
function switchSubject(type) {
  const labels = { contemporary: 'Contemporary World (120 questions)', rizal: 'Life and Works of Rizal (100 questions)' };
  const label = labels[type] || type;

  if (!PRELOADED_DATA || !PRELOADED_DATA[type]) {
    showToast('Failed to load subject data.');
    return;
  }

  showConfirm(
    `Switch to ${label}`,
    `This will replace all ${questions.length} current questions with ${PRELOADED_DATA[type].length} ${label} questions. Continue?`,
    () => {
      questions = [...PRELOADED_DATA[type]];
      saveToStorage();
      renderManageList();
      showToast(`Switched to ${label}!`);
    }
  );
}

// Clear all with confirmation
function confirmClearAll() {
  if (questions.length === 0) { showToast('No questions to clear.'); return; }
  showConfirm(
    'Clear All Questions',
    `Are you sure you want to delete all ${questions.length} questions? This cannot be undone.`,
    () => {
      questions = [];
      saveToStorage();
      renderManageList();
      showToast('All questions cleared.');
    }
  );
}

// ========================================
// Toast
// ========================================

let toastTimeout;

function showToast(message) {
  const toast = document.getElementById('toast');
  const msgEl = document.getElementById('toast-message');

  clearTimeout(toastTimeout);
  toast.classList.remove('show');
  toast.classList.add('hidden');
  void toast.offsetHeight;

  msgEl.textContent = message;
  toast.classList.remove('hidden');

  requestAnimationFrame(() => toast.classList.add('show'));

  toastTimeout = setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => toast.classList.add('hidden'), 300);
  }, 3000);
}
