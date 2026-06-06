/**
 * CalmSpace - Student Mental Wellness Tracker
 * Application Logic & Controller
 */

// --- Global Application State ---
let state = {
  name: '',
  exam: '',
  onboarded: false,
  goals: [],
  moodLogs: [],
  streak: 0,
  lastLogDate: '',
  geminiKey: '',
  theme: 'dark'
};

// --- Constant Definitions ---
const DUMMY_QUOTES = [
  "Take a deep breath. You are capable of doing hard things.",
  "Your exam score is a measure of study, not a measure of your worth as a human.",
  "One topic at a time, one day at a time. The universe supports your growth.",
  "Syllabus coverage is a marathon, not a sprint. Pace yourself and sleep tonight.",
  "Mock test marks are diagnostic, not final decrees. Celebrate your mistakes as growth.",
  "Be kind to your mind. A rested brain recalls concepts infinitely better than a burned-out one.",
  "You are preparing for your future, but your present well-being matters just as much."
];

const JOURNAL_PROMPTS = [
  "What is one concept or topic you successfully understood today?",
  "Write down three things you are grateful for, no matter how small.",
  "Describe a difficult topic that caused you stress, and how you will tackle it calmly tomorrow.",
  "Who is someone you can talk to when exam pressure gets too heavy?",
  "List two strengths you have that have nothing to do with test scores.",
  "What is a small victory or progress you made today that made you proud?",
  "If your best friend was feeling this exam stress, what comforting words would you tell them?"
];

// Target dates for major competitive and board exams (Typical schedules)
const EXAM_DATES = {
  'JEE': { name: 'JEE Main (2027 Session 1)', date: '2027-01-24T09:00:00', icon: '🚀' },
  'NEET': { name: 'NEET UG (2027)', date: '2027-05-02T14:00:00', icon: '🩺' },
  'Boards': { name: 'CBSE Board Exams (2027)', date: '2027-02-15T10:30:00', icon: '📝' },
  'UPSC': { name: 'UPSC Civil Services Prelims (2027)', date: '2027-05-30T09:30:00', icon: '🏛️' },
  'GATE/CAT': { name: 'GATE / CAT Exams', date: '2026-11-29T09:00:00', icon: '🎓' }, // CAT Nov 2026
  'Other': { name: 'General Board/Term Prep', date: '2026-10-15T09:00:00', icon: '📖' }
};

// --- Initialization ---
document.addEventListener('DOMContentLoaded', () => {
  loadState();
  initTheme();
  setupEventListeners();
  initSPA();
  initExamCalendar();
  startGlobalCountdowns();
});

// --- Theme Management ---
function initTheme() {
  const body = document.body;
  const desktopBtn = document.getElementById('theme-toggle');
  const mobileBtn = document.getElementById('theme-toggle-mobile');

  if (state.theme === 'light') {
    body.classList.add('light-theme');
    desktopBtn.textContent = '☀️ Switch Theme';
    mobileBtn.textContent = '☀️';
  } else {
    body.classList.remove('light-theme');
    desktopBtn.textContent = '🌙 Switch Theme';
    mobileBtn.textContent = '🌙';
  }
}

function toggleTheme() {
  const body = document.body;
  const desktopBtn = document.getElementById('theme-toggle');
  const mobileBtn = document.getElementById('theme-toggle-mobile');

  if (body.classList.contains('light-theme')) {
    body.classList.remove('light-theme');
    state.theme = 'dark';
    desktopBtn.textContent = '🌙 Switch Theme';
    mobileBtn.textContent = '🌙';
  } else {
    body.classList.add('light-theme');
    state.theme = 'light';
    desktopBtn.textContent = '☀️ Switch Theme';
    mobileBtn.textContent = '☀️';
  }
  saveState();
}

// --- Load and Save State ---
function loadState() {
  const saved = localStorage.getItem('calmspace_state');
  if (saved) {
    try {
      state = { ...state, ...JSON.parse(saved) };
    } catch (e) {
      console.error('Error parsing local storage state', e);
    }
  }
}

function saveState() {
  localStorage.setItem('calmspace_state', JSON.stringify(state));
}

// --- Single Page App Routing & Guarding ---
function initSPA() {
  const sidebarItems = document.querySelectorAll('.sidebar-menu .menu-item');
  
  sidebarItems.forEach(item => {
    item.addEventListener('click', () => {
      const targetView = item.getAttribute('data-target');
      navigateTo(targetView);
    });
  });

  // Check onboarding status
  if (!state.onboarded) {
    // Hide sidebar on landing / onboarding
    document.getElementById('sidebar-nav').style.display = 'none';
    document.querySelector('.mobile-header').style.display = 'none';
    document.querySelector('.main-content').style.marginLeft = '0';
    navigateTo('landing-view');
  } else {
    setupUserInterfaceDetails();
    navigateTo('dashboard-view');
  }
}

function navigateTo(viewId) {
  // Guard the dashboard if not onboarded
  if (!state.onboarded && viewId !== 'landing-view' && viewId !== 'onboarding-view') {
    viewId = 'landing-view';
  }

  // Deactivate all sections
  document.querySelectorAll('.view-section').forEach(section => {
    section.classList.remove('active');
  });

  // Activate target section
  const targetSection = document.getElementById(viewId);
  if (targetSection) {
    targetSection.classList.add('active');
  }

  // Update active class in sidebar menu
  document.querySelectorAll('.sidebar-menu .menu-item').forEach(item => {
    if (item.getAttribute('data-target') === viewId) {
      item.classList.add('active');
    } else {
      item.classList.remove('active');
    }
  });

  // Close mobile sidebar if open
  document.getElementById('sidebar-nav').classList.remove('active');

  // Specific view initializations
  if (viewId === 'dashboard-view') {
    initDashboard();
  } else if (viewId === 'progress-view') {
    renderCharts();
  } else if (viewId === 'settings-view') {
    loadSettingsPage();
  }
}

function setupUserInterfaceDetails() {
  // Show navigation sidebars if onboarded
  if (window.innerWidth > 1024) {
    document.getElementById('sidebar-nav').style.display = 'flex';
    document.querySelector('.main-content').style.marginLeft = '280px';
  } else {
    document.getElementById('sidebar-nav').style.display = 'flex';
    document.querySelector('.mobile-header').style.display = 'flex';
    document.querySelector('.main-content').style.marginLeft = '0';
  }

  // Set avatar & info in sidebar footer
  const navName = document.getElementById('nav-user-name');
  const navExam = document.getElementById('nav-user-exam');
  const navAvatar = document.getElementById('nav-user-avatar');

  if (state.name) {
    navName.textContent = state.name;
    navAvatar.textContent = state.name.charAt(0).toUpperCase();
  }
  navExam.textContent = `Target: ${state.exam || 'Set Exam'}`;
}

// --- Event Listeners Setup ---
function setupEventListeners() {
  // Mobile navigation hamburger toggle
  const sidebar = document.getElementById('sidebar-nav');
  const sidebarToggle = document.getElementById('sidebar-toggle');
  
  if (sidebarToggle) {
    sidebarToggle.addEventListener('click', () => {
      sidebar.classList.toggle('active');
    });
  }

  // Theme Toggles
  document.getElementById('theme-toggle').addEventListener('click', toggleTheme);
  document.getElementById('theme-toggle-mobile').addEventListener('click', toggleTheme);

  // Landing view button
  document.getElementById('btn-start-onboarding').addEventListener('click', () => {
    navigateTo('onboarding-view');
    initOnboardingWizard();
  });

  // Onboarding interactions
  initOnboardingEvents();

  // Dashboard shortcuts
  document.getElementById('dash-btn-checkin').addEventListener('click', () => navigateTo('mood-view'));
  document.getElementById('dash-btn-breathe').addEventListener('click', () => navigateTo('wellness-view'));
  document.getElementById('dash-btn-calendar').addEventListener('click', () => navigateTo('calendar-view'));
  document.getElementById('dash-btn-helplines').addEventListener('click', () => {
    navigateTo('resource-view');
    switchResourceTab('helplines-tab');
  });

  // Mood logging options & submit
  initMoodLoggingEvents();

  // Wellness breathing & timer
  initWellnessToolsEvents();

  // Chatbot Drawer interactions
  initChatbotDrawerEvents();

  // Resource Tab switching
  const tabBtns = document.querySelectorAll('.resource-tab-btn');
  tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const tabTarget = btn.getAttribute('data-tab');
      switchResourceTab(tabTarget);
    });
  });

  // Settings Save & Reset
  document.getElementById('btn-save-settings').addEventListener('click', saveSettingsFromPage);
  document.getElementById('btn-reset-data').addEventListener('click', resetAllUserData);
}

// --- Onboarding Wizard Logic ---
let onboardingStep = 1;
let selectedExamOnboard = '';
let selectedGoalsOnboard = [];
let selectedMoodOnboard = 3;

function initOnboardingWizard() {
  onboardingStep = 1;
  selectedExamOnboard = '';
  selectedGoalsOnboard = [];
  selectedMoodOnboard = 3;

  updateOnboardingStepDisplay();
}

function initOnboardingEvents() {
  const examBtns = document.querySelectorAll('#onboarding-step-1 .option-select-btn');
  examBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      examBtns.forEach(b => b.classList.remove('selected'));
      btn.classList.add('selected');
      selectedExamOnboard = btn.getAttribute('data-value');
    });
  });

  const goalBtns = document.querySelectorAll('#onboarding-step-2 .option-select-btn');
  goalBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      btn.classList.toggle('selected');
      const val = btn.getAttribute('data-value');
      if (btn.classList.contains('selected')) {
        selectedGoalsOnboard.push(val);
      } else {
        selectedGoalsOnboard = selectedGoalsOnboard.filter(g => g !== val);
      }
    });
  });

  const moodBtns = document.querySelectorAll('#onboarding-step-3 .option-select-btn');
  moodBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      moodBtns.forEach(b => b.classList.remove('selected'));
      btn.classList.add('selected');
      selectedMoodOnboard = parseInt(btn.getAttribute('data-value'));
    });
  });

  const nextBtn = document.getElementById('btn-onboarding-next');
  const prevBtn = document.getElementById('btn-onboarding-prev');

  nextBtn.addEventListener('click', () => {
    if (onboardingStep === 1) {
      const nameInput = document.getElementById('onboarding-name').value.trim();
      if (!nameInput) {
        alert('Please fill in your name.');
        return;
      }
      if (!selectedExamOnboard) {
        alert('Please select your target exam.');
        return;
      }
      state.name = nameInput;
      state.exam = selectedExamOnboard;
      onboardingStep = 2;
    } else if (onboardingStep === 2) {
      if (selectedGoalsOnboard.length === 0) {
        alert('Please select at least one wellness goal.');
        return;
      }
      state.goals = selectedGoalsOnboard;
      onboardingStep = 3;
    } else if (onboardingStep === 3) {
      // Complete Onboarding
      state.onboarded = true;
      state.streak = 1;
      
      const now = new Date();
      state.lastLogDate = now.toISOString().split('T')[0];

      // Add baseline mood entry
      state.moodLogs = [{
        date: state.lastLogDate,
        mood: selectedMoodOnboard,
        stress: 4,
        sleep: 7,
        triggers: ['Initial Setup'],
        journal: 'Started CalmSpace wellness tracker today. Ready to take care of my mind!'
      }];

      saveState();
      setupUserInterfaceDetails();
      navigateTo('dashboard-view');
      alert(`Welcome to CalmSpace, ${state.name}! Your dashboard is now ready.`);
      return;
    }
    updateOnboardingStepDisplay();
  });

  prevBtn.addEventListener('click', () => {
    if (onboardingStep > 1) {
      onboardingStep--;
      updateOnboardingStepDisplay();
    }
  });
}

function updateOnboardingStepDisplay() {
  document.querySelectorAll('.onboarding-step').forEach((step, idx) => {
    if (idx + 1 === onboardingStep) {
      step.classList.add('active');
    } else {
      step.classList.remove('active');
    }
  });

  const progress = document.getElementById('onboarding-progress');
  const prevBtn = document.getElementById('btn-onboarding-prev');
  const nextBtn = document.getElementById('btn-onboarding-next');

  if (onboardingStep === 1) {
    progress.style.width = '33%';
    prevBtn.style.visibility = 'hidden';
    nextBtn.textContent = 'Next';
  } else if (onboardingStep === 2) {
    progress.style.width = '66%';
    prevBtn.style.visibility = 'visible';
    nextBtn.textContent = 'Next';
  } else if (onboardingStep === 3) {
    progress.style.width = '100%';
    prevBtn.style.visibility = 'visible';
    nextBtn.textContent = 'Complete Setup 🧘';
  }
}

// --- Dashboard Logic ---
function initDashboard() {
  // Greeting name
  document.getElementById('dash-greeting').textContent = `Hello, ${state.name}! 👋`;
  
  // Random daily quote
  const quoteDisplay = document.getElementById('dash-quote');
  const randomIndex = Math.floor(Math.random() * DUMMY_QUOTES.length);
  quoteDisplay.textContent = `"${DUMMY_QUOTES[randomIndex]}"`;

  // Streak counter
  document.getElementById('dash-streak-val').textContent = state.streak;

  // Last logged mood
  const moodVal = document.getElementById('dash-mood-val');
  if (state.moodLogs.length > 0) {
    const lastLog = state.moodLogs[state.moodLogs.length - 1];
    const moodLabels = { 1: '😔 Awful', 2: '😟 Anxious', 3: '😐 Neutral', 4: '🙂 Hopeful', 5: '😁 Excellent' };
    moodVal.textContent = moodLabels[lastLog.mood] || 'Neutral';
  } else {
    moodVal.textContent = 'None';
  }

  // Dashboard countdown target
  const countdownTitle = document.getElementById('dash-countdown-title');
  const countdownVal = document.getElementById('dash-countdown-val');
  const countdownSub = document.getElementById('dash-countdown-subtitle');

  const examKey = state.exam || 'Other';
  const examMeta = EXAM_DATES[examKey] || EXAM_DATES['Other'];
  
  countdownTitle.textContent = `${examMeta.icon} Next Target: ${examMeta.name}`;
  
  const targetDate = new Date(examMeta.date);
  const diffDays = Math.ceil((targetDate - new Date()) / (1000 * 60 * 60 * 24));

  if (diffDays > 0) {
    countdownVal.textContent = diffDays;
    countdownSub.textContent = 'Days remaining';
  } else {
    countdownVal.textContent = 'Completed';
    countdownSub.textContent = 'Best of luck!';
  }
}

// --- Mood Logging Details ---
let selectedMoodValue = 0;
let selectedTriggers = [];

function initMoodLoggingEvents() {
  // Mood Emojis
  const moodButtons = document.querySelectorAll('.mood-select-row .mood-btn');
  moodButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      moodButtons.forEach(b => b.classList.remove('selected'));
      btn.classList.add('selected');
      selectedMoodValue = parseInt(btn.getAttribute('data-value'));
    });
  });

  // Triggers Chips
  const triggerChips = document.querySelectorAll('.trigger-grid .trigger-chip');
  triggerChips.forEach(chip => {
    chip.addEventListener('click', () => {
      chip.classList.toggle('selected');
      const val = chip.getAttribute('data-value');
      if (chip.classList.contains('selected')) {
        selectedTriggers.push(val);
      } else {
        selectedTriggers = selectedTriggers.filter(t => t !== val);
      }
    });
  });

  // New prompt click
  const promptText = document.getElementById('journal-prompt-display');
  document.getElementById('btn-new-prompt').addEventListener('click', () => {
    const randIdx = Math.floor(Math.random() * JOURNAL_PROMPTS.length);
    promptText.textContent = JOURNAL_PROMPTS[randIdx];
  });

  // Save log
  document.getElementById('btn-save-mood').addEventListener('click', saveDailyWellnessLog);
}

function saveDailyWellnessLog() {
  if (selectedMoodValue === 0) {
    alert('Please select a mood emoji.');
    return;
  }

  const stressVal = parseInt(document.getElementById('stress-range').value);
  const sleepVal = parseFloat(document.getElementById('sleep-hours').value) || 7;
  const journalVal = document.getElementById('journal-entry').value.trim();

  const now = new Date();
  const todayStr = now.toISOString().split('T')[0];

  const newLog = {
    date: todayStr,
    mood: selectedMoodValue,
    stress: stressVal,
    sleep: sleepVal,
    triggers: [...selectedTriggers],
    journal: journalVal
  };

  // Check if logged today already
  const indexToday = state.moodLogs.findIndex(log => log.date === todayStr);
  if (indexToday !== -1) {
    // Overwrite today's entry
    state.moodLogs[indexToday] = newLog;
  } else {
    // Add new entry
    state.moodLogs.push(newLog);

    // Calculate streak
    const yesterday = new Date();
    yesterday.setDate(now.getDate() - 1);
    const yesterdayStr = yesterday.toISOString().split('T')[0];

    if (state.lastLogDate === yesterdayStr) {
      state.streak++;
    } else if (state.lastLogDate !== todayStr) {
      // Broke streak or brand new
      state.streak = 1;
    }
    state.lastLogDate = todayStr;
  }

  saveState();

  // Success message feedback
  const successLabel = document.getElementById('mood-log-success');
  successLabel.style.display = 'block';
  setTimeout(() => {
    successLabel.style.display = 'none';
    navigateTo('dashboard-view');
  }, 2500);

  // Clear fields
  selectedMoodValue = 0;
  selectedTriggers = [];
  document.querySelectorAll('.mood-select-row .mood-btn').forEach(b => b.classList.remove('selected'));
  document.querySelectorAll('.trigger-grid .trigger-chip').forEach(c => c.classList.remove('selected'));
  document.getElementById('journal-entry').value = '';
}

// --- Wellness Tools (Breathing and Pomodoro Study Timer) ---
let breathingInterval = null;
let breathingSessionActive = false;
let breathingStateIdx = 0;

function initWellnessToolsEvents() {
  // Breathing
  document.getElementById('btn-breath-start').addEventListener('click', startBreathingSession);
  document.getElementById('btn-breath-stop').addEventListener('click', stopBreathingSession);

  // Pomodoro Timer
  document.getElementById('btn-timer-start').addEventListener('click', startFocusTimer);
  document.getElementById('btn-timer-pause').addEventListener('click', pauseFocusTimer);
  document.getElementById('btn-timer-reset').addEventListener('click', resetFocusTimer);
  document.getElementById('dash-btn-timer-toggle').addEventListener('click', toggleDashboardTimer);
}

// Mindful Breathing Pacer Logic
function startBreathingSession() {
  if (breathingSessionActive) return;
  
  breathingSessionActive = true;
  breathingStateIdx = 0;
  document.getElementById('btn-breath-start').style.display = 'none';
  document.getElementById('btn-breath-stop').style.display = 'inline-flex';
  
  runBreathingCycle();
}

function stopBreathingSession() {
  breathingSessionActive = false;
  if (breathingInterval) clearTimeout(breathingInterval);
  
  const container = document.getElementById('breath-container');
  const label = document.getElementById('breathing-label');
  
  container.classList.remove('inhale', 'hold', 'exhale');
  label.textContent = 'Ready';
  
  document.getElementById('btn-breath-start').style.display = 'inline-flex';
  document.getElementById('btn-breath-stop').style.display = 'none';
}

function runBreathingCycle() {
  if (!breathingSessionActive) return;

  const pattern = document.getElementById('breathing-pattern').value;
  const container = document.getElementById('breath-container');
  const label = document.getElementById('breathing-label');

  let cycle = [];
  
  if (pattern === 'box') {
    // Inhale 4s -> Hold 4s -> Exhale 4s -> Hold 4s
    cycle = [
      { action: 'inhale', text: 'Inhale...', duration: 4000 },
      { action: 'hold', text: 'Hold Breath...', duration: 4000 },
      { action: 'exhale', text: 'Exhale...', duration: 4000 },
      { action: 'hold', text: 'Hold Empty...', duration: 4000 }
    ];
  } else if (pattern === '478') {
    // Inhale 4s -> Hold 7s -> Exhale 8s
    cycle = [
      { action: 'inhale', text: 'Inhale...', duration: 4000 },
      { action: 'hold', text: 'Hold Breath...', duration: 7000 },
      { action: 'exhale', text: 'Exhale...', duration: 8000 }
    ];
  } else {
    // Equal: Inhale 4s -> Exhale 4s
    cycle = [
      { action: 'inhale', text: 'Inhale...', duration: 4000 },
      { action: 'exhale', text: 'Exhale...', duration: 4000 }
    ];
  }

  const currentStep = cycle[breathingStateIdx % cycle.length];
  
  container.classList.remove('inhale', 'hold', 'exhale');
  container.classList.add(currentStep.action);
  label.textContent = currentStep.text;

  // Setup transitions programmatically depending on the specific duration to sync animation
  const innerNode = document.getElementById('breathing-node');
  innerNode.style.transitionDuration = `${currentStep.duration}ms`;

  breathingStateIdx++;
  
  breathingInterval = setTimeout(runBreathingCycle, currentStep.duration);
}

// Study Focus Timer Logic
let timerInterval = null;
let timerRunning = false;
let isStudyMode = true; // true = study duration, false = break duration
let timerTimeLeft = 25 * 60; // seconds

function updateTimerProgressDisplay() {
  const mins = Math.floor(timerTimeLeft / 60);
  const secs = timerTimeLeft % 60;
  const timeStr = `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  
  // Update UI Elements
  document.getElementById('timer-time-display').textContent = timeStr;
  document.getElementById('dash-timer-clock').textContent = timeStr;
  document.title = `(${timeStr}) CalmSpace`;

  // Update SVG dash offset
  const studyDur = parseFloat(document.getElementById('timer-study-dur').value) || 25;
  const breakDur = parseFloat(document.getElementById('timer-break-dur').value) || 5;
  const totalLimitSecs = (isStudyMode ? studyDur : breakDur) * 60;
  
  const percentage = (timerTimeLeft / totalLimitSecs);
  const dashOffset = 628 * (1 - percentage);
  
  const progressCircle = document.getElementById('timer-progress');
  progressCircle.style.strokeDashoffset = dashOffset;
  
  if (isStudyMode) {
    progressCircle.classList.remove('break-active');
    document.getElementById('timer-mode-label').textContent = 'STUDY TIME';
    document.getElementById('dash-timer-state').textContent = '📝 Study Sprint Active';
    document.getElementById('dash-timer-state').style.color = 'var(--primary)';
  } else {
    progressCircle.classList.add('break-active');
    document.getElementById('timer-mode-label').textContent = 'REST BREAK';
    document.getElementById('dash-timer-state').textContent = '🌿 Rest & Recharge';
    document.getElementById('dash-timer-state').style.color = 'var(--accent-teal)';
  }
}

function startFocusTimer() {
  if (timerRunning) return;
  
  timerRunning = true;
  document.getElementById('btn-timer-start').style.display = 'none';
  document.getElementById('btn-timer-pause').style.display = 'inline-flex';
  document.getElementById('dash-btn-timer-toggle').textContent = 'Pause Focus';

  timerInterval = setInterval(() => {
    if (timerTimeLeft > 0) {
      timerTimeLeft--;
      updateTimerProgressDisplay();
    } else {
      // Period completed
      handleTimerPeriodFinished();
    }
  }, 1000);
}

function pauseFocusTimer() {
  timerRunning = false;
  clearInterval(timerInterval);
  document.getElementById('btn-timer-start').style.display = 'inline-flex';
  document.getElementById('btn-timer-pause').style.display = 'none';
  document.getElementById('dash-btn-timer-toggle').textContent = 'Start Focus';
  document.getElementById('dash-timer-state').textContent = 'Timer paused';
  document.getElementById('dash-timer-state').style.color = 'var(--text-secondary)';
}

function resetFocusTimer() {
  pauseFocusTimer();
  isStudyMode = true;
  const studyDur = parseFloat(document.getElementById('timer-study-dur').value) || 25;
  timerTimeLeft = studyDur * 60;
  updateTimerProgressDisplay();
  document.title = "CalmSpace | Student Exam Mental Wellness Companion";
}

function toggleDashboardTimer() {
  if (timerRunning) {
    pauseFocusTimer();
  } else {
    startFocusTimer();
  }
}

function handleTimerPeriodFinished() {
  pauseFocusTimer();
  
  // Play alert audio
  const alertSound = document.getElementById('timer-alert-sound');
  if (alertSound) {
    alertSound.play().catch(err => console.log('Audio playback permission blocker', err));
  }

  // Switch modes
  const studyDur = parseFloat(document.getElementById('timer-study-dur').value) || 25;
  const breakDur = parseFloat(document.getElementById('timer-break-dur').value) || 5;

  if (isStudyMode) {
    alert('Focus period completed! Time to take a restful study break. Stand up, stretch, or practice breathing.');
    isStudyMode = false;
    timerTimeLeft = breakDur * 60;
  } else {
    alert('Break is over. Ready to begin your next productive study session?');
    isStudyMode = true;
    timerTimeLeft = studyDur * 60;
  }
  
  updateTimerProgressDisplay();
  startFocusTimer();
}

// --- Visualizing Charts (Progress View) ---
function renderCharts() {
  const svg = document.getElementById('mood-chart');
  if (!svg) return;

  // Clear previous lines
  svg.innerHTML = `
    <defs>
      <linearGradient id="chart-gradient" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="var(--primary)" stop-opacity="0.3"></stop>
        <stop offset="100%" stop-color="var(--primary)" stop-opacity="0.0"></stop>
      </linearGradient>
    </defs>
  `;

  const logs = state.moodLogs.slice(-7); // Get up to last 7 logs
  if (logs.length === 0) {
    // Show empty message inside chart
    const textNode = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    textNode.setAttribute('x', '300');
    textNode.setAttribute('y', '150');
    textNode.setAttribute('text-anchor', 'middle');
    textNode.setAttribute('fill', 'var(--text-muted)');
    textNode.textContent = 'Add mood logs to display your wellness progress chart.';
    svg.appendChild(textNode);
    return;
  }

  const width = 600;
  const height = 300;
  const paddingLeft = 50;
  const paddingRight = 30;
  const paddingTop = 40;
  const paddingBottom = 40;

  const chartWidth = width - paddingLeft - paddingRight;
  const chartHeight = height - paddingTop - paddingBottom;

  // Draw Grid Lines (Y values 1 to 5)
  for (let i = 1; i <= 5; i++) {
    const yVal = paddingTop + chartHeight - ((i - 1) / 4) * chartHeight;
    
    // Line
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    line.setAttribute('x1', paddingLeft.toString());
    line.setAttribute('y1', yVal.toString());
    line.setAttribute('x2', (width - paddingRight).toString());
    line.setAttribute('y2', yVal.toString());
    line.setAttribute('class', 'chart-grid-line');
    svg.appendChild(line);

    // Label
    const yLabel = { 1: '😔 Awful', 2: '😟', 3: '😐', 4: '🙂', 5: '😁' };
    const label = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    label.setAttribute('x', (paddingLeft - 15).toString());
    label.setAttribute('y', (yVal + 4).toString());
    label.setAttribute('text-anchor', 'end');
    label.setAttribute('class', 'chart-text');
    label.textContent = yLabel[i] || i.toString();
    svg.appendChild(label);
  }

  // Draw X labels and gather points
  const points = [];
  const triggerFrequencies = {};

  logs.forEach((log, index) => {
    // X Coordinate spacing
    const xVal = paddingLeft + (index / Math.max(1, logs.length - 1)) * chartWidth;
    
    // Y Coordinate spacing (mood values 1 to 5 mapped to chartHeight)
    const moodMapped = Math.max(1, Math.min(5, log.mood));
    const yVal = paddingTop + chartHeight - ((moodMapped - 1) / 4) * chartHeight;
    
    points.push({ x: xVal, y: yVal, mood: log.mood, date: log.date });

    // Count triggers
    if (log.triggers) {
      log.triggers.forEach(trig => {
        if (trig !== 'Initial Setup') {
          triggerFrequencies[trig] = (triggerFrequencies[trig] || 0) + 1;
        }
      });
    }

    // Draw Date Label on X Axis
    const label = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    label.setAttribute('x', xVal.toString());
    label.setAttribute('y', (height - paddingBottom + 20).toString());
    label.setAttribute('text-anchor', 'middle');
    label.setAttribute('class', 'chart-text');
    
    // Format date string as MM/DD
    const dateParts = log.date.split('-');
    label.textContent = dateParts.length > 2 ? `${dateParts[1]}/${dateParts[2]}` : log.date;
    svg.appendChild(label);
  });

  // Construct Line Path
  let dLine = '';
  let dArea = `M ${points[0].x} ${(paddingTop + chartHeight)} `;

  points.forEach((pt, index) => {
    if (index === 0) {
      dLine += `M ${pt.x} ${pt.y} `;
      dArea += `L ${pt.x} ${pt.y} `;
    } else {
      dLine += `L ${pt.x} ${pt.y} `;
      dArea += `L ${pt.x} ${pt.y} `;
    }
  });

  dArea += `L ${points[points.length - 1].x} ${(paddingTop + chartHeight)} Z`;

  // Add Area Path
  const areaPath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  areaPath.setAttribute('d', dArea);
  areaPath.setAttribute('class', 'chart-path-area');
  svg.appendChild(areaPath);

  // Add Line Path
  const linePath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  linePath.setAttribute('d', dLine);
  linePath.setAttribute('class', 'chart-path-line');
  svg.appendChild(linePath);

  // Add Interactive Dots
  points.forEach(pt => {
    const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    dot.setAttribute('cx', pt.x.toString());
    dot.setAttribute('cy', pt.y.toString());
    dot.setAttribute('r', '5');
    dot.setAttribute('class', 'chart-dot');
    
    const moodText = { 1: 'Awful', 2: 'Anxious', 3: 'Neutral', 4: 'Hopeful', 5: 'Excellent' };
    dot.setAttribute('title', `${pt.date}: Mood was ${moodText[pt.mood]}`);
    dot.addEventListener('click', () => {
      alert(`Daily Log Summary:\nDate: ${pt.date}\nMood: ${moodText[pt.mood]}`);
    });
    
    svg.appendChild(dot);
  });

  // Render Trigger statistics bar chart in right column
  renderTriggersStats(triggerFrequencies);
}

function renderTriggersStats(frequencies) {
  const container = document.getElementById('trigger-stats-container');
  if (!container) return;

  container.innerHTML = '';

  const sortedTrigs = Object.entries(frequencies).sort((a, b) => b[1] - a[1]);

  if (sortedTrigs.length === 0) {
    container.innerHTML = `<p style="font-size: 0.9rem; color: var(--text-muted); font-style: italic; text-align: center; margin-top: 32px;">No triggers logged yet. Check in daily to build insights!</p>`;
    return;
  }

  const maxVal = Math.max(...Object.values(frequencies));

  sortedTrigs.forEach(([name, count]) => {
    const pct = maxVal > 0 ? (count / maxVal) * 100 : 0;
    
    const row = document.createElement('div');
    row.className = 'trigger-stat-item';
    row.innerHTML = `
      <div class="trigger-stat-header">
        <span>${name}</span>
        <strong>${count} log(s)</strong>
      </div>
      <div class="trigger-stat-bar-outer">
        <div class="trigger-stat-bar-inner" style="width: ${pct}%"></div>
      </div>
    `;
    container.appendChild(row);
  });
}

// --- Exam Calendar & Countdowns ---
function initExamCalendar() {
  const container = document.getElementById('exam-cards-container');
  if (!container) return;

  container.innerHTML = '';

  Object.entries(EXAM_DATES).forEach(([key, value]) => {
    const card = document.createElement('div');
    card.className = 'card exam-card-detailed';
    card.setAttribute('id', `exam-card-${key}`);
    card.innerHTML = `
      <div class="exam-logo-box">
        <span class="exam-icon">${value.icon}</span>
        <div class="exam-meta">
          <h3>${value.name}</h3>
          <p>Target Date: ${new Date(value.date).toLocaleDateString('en-IN', { dateStyle: 'medium' })}</p>
        </div>
      </div>
      
      <div class="countdown-box">
        <div class="countdown-item">
          <span class="countdown-val" id="cd-${key}-days">--</span>
          <span class="countdown-lbl">Days</span>
        </div>
        <div class="countdown-item">
          <span class="countdown-val" id="cd-${key}-hours">--</span>
          <span class="countdown-lbl">Hrs</span>
        </div>
        <div class="countdown-item">
          <span class="countdown-val" id="cd-${key}-mins">--</span>
          <span class="countdown-lbl">Mins</span>
        </div>
      </div>

      <button class="btn btn-teal" onclick="triggerQuickCalm('${key}')" style="width: 100%; font-size: 0.85rem; padding: 8px;">
        Quick Calm 🌬️
      </button>
    `;
    container.appendChild(card);
  });
}

function startGlobalCountdowns() {
  function updateAllClocks() {
    const now = new Date();
    Object.entries(EXAM_DATES).forEach(([key, value]) => {
      const target = new Date(value.date);
      const diffMs = target - now;

      const dNode = document.getElementById(`cd-${key}-days`);
      const hNode = document.getElementById(`cd-${key}-hours`);
      const mNode = document.getElementById(`cd-${key}-mins`);

      if (!dNode || !hNode || !mNode) return;

      if (diffMs > 0) {
        const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));
        const hours = Math.floor((diffMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        const mins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));

        dNode.textContent = days;
        hNode.textContent = hours.toString().padStart(2, '0');
        mNode.textContent = mins.toString().padStart(2, '0');
      } else {
        dNode.textContent = '00';
        hNode.textContent = '00';
        mNode.textContent = '00';
      }
    });
  }

  updateAllClocks();
  setInterval(updateAllClocks, 60000); // Update every minute
}

// Quick Calm action next to countdown
window.triggerQuickCalm = function(examKey) {
  const details = EXAM_DATES[examKey];
  alert(`Taking a breath helper for ${details.name}. Redirecting you to the deep breathing pacer. Let go of the countdown!`);
  navigateTo('wellness-view');
  document.getElementById('breathing-pattern').value = 'box';
  startBreathingSession();
};

// --- Resource Tab Switch ---
function switchResourceTab(tabId) {
  document.querySelectorAll('.resource-tab-pane').forEach(pane => {
    pane.style.display = 'none';
  });
  
  const activePane = document.getElementById(tabId);
  if (activePane) activePane.style.display = 'block';

  document.querySelectorAll('.resource-tab-btn').forEach(btn => {
    if (btn.getAttribute('data-tab') === tabId) {
      btn.classList.add('active');
    } else {
      btn.classList.remove('active');
    }
  });
}

// --- Settings Management ---
function loadSettingsPage() {
  document.getElementById('settings-name').value = state.name || '';
  document.getElementById('settings-exam').value = state.exam || 'Other';
  document.getElementById('settings-gemini-key').value = state.geminiKey || '';
}

function saveSettingsFromPage() {
  const nameVal = document.getElementById('settings-name').value.trim();
  const examVal = document.getElementById('settings-exam').value;
  const keyVal = document.getElementById('settings-gemini-key').value.trim();

  if (!nameVal) {
    alert('Please enter a nickname.');
    return;
  }

  state.name = nameVal;
  state.exam = examVal;
  state.geminiKey = keyVal;

  saveState();
  setupUserInterfaceDetails();

  // Show Saved Toast
  const toast = document.getElementById('settings-status');
  toast.style.display = 'block';
  setTimeout(() => {
    toast.style.display = 'none';
    navigateTo('dashboard-view');
  }, 2000);
}

function resetAllUserData() {
  const conf = confirm('⚠️ WARNING: This will permanently delete all your logged moods, journal entries, streaks, and settings from this browser. Are you sure you want to proceed?');
  if (conf) {
    localStorage.removeItem('calmspace_state');
    alert('All data reset successfully. Returning to setup.');
    location.reload();
  }
}

// --- AI Chatbot Drawer (ZenBot Counselor) ---
function initChatbotDrawerEvents() {
  const bubbleTrigger = document.getElementById('chat-trigger-btn');
  const chatBoard = document.getElementById('chat-board');
  const chatClose = document.getElementById('chat-close-btn');

  // Open/Close
  bubbleTrigger.addEventListener('click', () => {
    chatBoard.classList.toggle('active');
  });

  chatClose.addEventListener('click', () => {
    chatBoard.classList.remove('active');
  });

  // Send message
  document.getElementById('chat-btn-send').addEventListener('click', submitChatbotMessage);
  document.getElementById('chat-user-input').addEventListener('keypress', (e) => {
    if (e.key === 'Enter') submitChatbotMessage();
  });

  // Suggestion chips clicks
  const chips = document.querySelectorAll('.chat-chips .chat-chip');
  chips.forEach(chip => {
    chip.addEventListener('click', () => {
      const msg = chip.getAttribute('data-msg');
      submitMessageDirectly(msg);
    });
  });

  // Modal alert close
  document.getElementById('crisis-modal-close').addEventListener('click', () => {
    document.getElementById('crisis-modal').classList.remove('active');
  });
}

function appendChatMessage(sender, text) {
  const box = document.getElementById('chat-messages-box');
  const msg = document.createElement('div');
  msg.className = `chat-msg ${sender}`;
  msg.textContent = text;
  box.appendChild(msg);

  // Scroll to bottom
  box.scrollTop = box.scrollHeight;
}

function submitChatbotMessage() {
  const input = document.getElementById('chat-user-input');
  const text = input.value.trim();
  if (!text) return;

  input.value = '';
  submitMessageDirectly(text);
}

function submitMessageDirectly(messageText) {
  appendChatMessage('user', messageText);

  // Check for crisis trigger words
  if (checkForCrisisTriggers(messageText)) {
    triggerCrisisAlertPopup();
    return;
  }

  // Set typing indicator
  appendChatMessage('bot', 'Thinking...');
  const box = document.getElementById('chat-messages-box');
  const lastBotBubble = box.lastChild;

  // Decide if local counselor or Gemini API
  if (state.geminiKey) {
    queryGeminiAPI(messageText, lastBotBubble);
  } else {
    // Rule based counselor delay
    setTimeout(() => {
      const reply = generateRuleBasedWellnessReply(messageText);
      lastBotBubble.textContent = reply;
      box.scrollTop = box.scrollHeight;
    }, 1000);
  }
}

// Crisis word checking
function checkForCrisisTriggers(text) {
  const lower = text.toLowerCase();
  const badWords = [
    'suicide', 'kill myself', 'die', 'end it', 'end my life', 'hurt myself', 
    'self harm', 'cutting', 'hanging', 'jumping off', 'take my life', 'wanna die'
  ];
  return badWords.some(word => lower.includes(word));
}

function triggerCrisisAlertPopup() {
  // Pop the alert overlay
  document.getElementById('crisis-modal').classList.add('active');
  
  // Clear any Thinking indicator
  const box = document.getElementById('chat-messages-box');
  if (box.lastChild && box.lastChild.textContent === 'Thinking...') {
    box.removeChild(box.lastChild);
  }

  appendChatMessage('bot', 'Please reach out to one of the resources. I am an AI bot and cannot replace human professional counseling. Your life is valuable. Call Tele-MANAS at 14416 immediately.');
}

// Rule based smart local counselor
function generateRuleBasedWellnessReply(userText) {
  const text = userText.toLowerCase();
  
  if (text.includes('stressed') || text.includes('burnout') || text.includes('pressure') || text.includes('anxious') || text.includes('scared')) {
    return `It is completely natural to feel pressured during exam season. Try this right now: Close your eyes, inhale for 4 seconds, hold for 4, and exhale for 4. Repeat this 3 times. Also, remember that studying in 50-minute sprints with 10-minute rest breaks keeps your cortisol levels low. You are doing great!`;
  }
  
  if (text.includes('sleep') || text.includes('insomnia') || text.includes('tired') || text.includes('night')) {
    return `Exam anxiety often manifests as sleep disruption. To help tonight: 1) Avoid all study and phone screens 45 minutes before bed. 2) Do a 'brain-dump' journal entry in CalmSpace to write down your tomorrow plan, letting your mind rest. Rest is a major weapon for score improvement!`;
  }

  if (text.includes('fail') || text.includes('mock') || text.includes('marks') || text.includes('rank') || text.includes('percentile')) {
    return `Mock test marks are diagnostic charts, not predictions of your future. Every wrong answer you find right now is a blessing—it is a concept you get to master before the actual exam day. Focus on review analysis rather than the final score digit.`;
  }

  if (text.includes('parent') || text.includes('expectations') || text.includes('family') || text.includes('peer')) {
    return `Navigating expectations from parents or comparing yourself to classmates can feel extremely isolating. Try to remind yourself that your path is unique. Focus on beating your own past performance rather than chasing standard class curves. Have you tried discussing how you feel with a trusted sibling or teacher?`;
  }

  if (text.includes('breathe') || text.includes('exercise') || text.includes('calm')) {
    return `I highly recommend using our Breathing Pacer in the Wellness Toolbox section. You can choose Box breathing for concentration or 4-7-8 for sleep/relaxation. It only takes 2 minutes to reset your racing pulse.`;
  }

  if (text.includes('hello') || text.includes('hi') || text.includes('hey')) {
    return `Hello! How is your study prep and mental space feeling today? Let me know how I can support you.`;
  }

  return `I hear you. Preparing for major exams can be tough. Remember to take small regular breaks, drink water, and keep a steady sleep routine. Is there a specific issue like syllabus load, sleep, or mock tests you'd like to discuss?`;
}

// Fetch content from Google's Gemini API
async function queryGeminiAPI(messageText, bubbleNode) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${state.geminiKey}`;

  // Build structural prompt with rules
  const systemInstruction = `You are ZenBot, a compassionate and supportive mental health counselor helper for Indian students preparing for stressful exams like JEE, NEET, Boards, UPSC, GATE, CAT.
The student's name is ${state.name} and they are targeting ${state.exam}.
Give very supportive, brief (max 3-4 sentences), evidence-based coping advice. Mention actionable wellness steps (e.g. breathing pacer, study timers, sleep schedules, gratitude journal).
Keep your tone warm, reassuring, and non-judgmental.
CRITICAL: If the student hints at suicide, self-harm, or severe depression, strongly urge them to call Tele-MANAS (14416) or Kiran (1800-599-0019) immediately.`;

  const requestBody = {
    contents: [
      {
        parts: [
          { text: messageText }
        ]
      }
    ],
    systemInstruction: {
      parts: [
        { text: systemInstruction }
      ]
    }
  };

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(requestBody)
    });

    if (!response.ok) {
      throw new Error(`API returned status ${response.status}`);
    }

    const data = await response.json();
    const replyText = data.candidates?.[0]?.content?.parts?.[0]?.text;
    
    if (replyText) {
      bubbleNode.textContent = replyText.trim();
    } else {
      bubbleNode.textContent = "I processed your thoughts, but I had trouble formulating a response. Remember to breathe and take care of yourself.";
    }

  } catch (error) {
    console.error('Gemini API fetch error', error);
    // Fallback on local replies
    bubbleNode.textContent = generateRuleBasedWellnessReply(messageText) + "\n\n(Local Fallback: Gemini connection failed. Please check your API key in Settings)";
  }

  const box = document.getElementById('chat-messages-box');
  box.scrollTop = box.scrollHeight;
}
