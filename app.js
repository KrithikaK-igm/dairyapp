/**
 * AuraDiary — Core JavaScript Controller
 * Implements Glassmorphic personal diary features:
 * - Mock User Authentication (Local Storage)
 * - Single Page Routing & Animations
 * - Diary Entry CRUD (Create, Read, Search, Delete)
 * - Dynamic Search Filters & Search Stats
 * - Mood selector interface
 * - Toast alert notification system
 */

// --- STATE MANAGEMENT ---
let currentUser = null;
let activeEntries = [];
let searchFilter = '';

// --- DOM ELEMENTS SELECTION ---
const dom = {
  // Sections
  authSection: document.getElementById('auth-section'),
  dashboardSection: document.getElementById('dashboard-section'),
  writeSection: document.getElementById('write-section'),

  // Auth Cards
  loginCard: document.getElementById('login-card'),
  registerCard: document.getElementById('register-card'),

  // Forms
  loginForm: document.getElementById('login-form'),
  registerForm: document.getElementById('register-form'),
  diaryForm: document.getElementById('diary-form'),

  // Navigation Links / Switchers
  linkToRegister: document.getElementById('link-to-register'),
  linkToLogin: document.getElementById('link-to-login'),
  usernameDisplay: document.getElementById('username-display'),
  btnLogout: document.getElementById('btn-logout'),

  // Dashboard Controls
  btnNewEntry: document.getElementById('btn-new-entry'),
  searchInput: document.getElementById('search-input'),
  btnClearSearch: document.getElementById('btn-clear-search'),
  entriesFeed: document.getElementById('entries-feed'),
  statTotalCount: document.getElementById('stat-total-count'),
  statDominantMood: document.getElementById('stat-dominant-mood'),

  // Write Workspace
  writeTitleAction: document.getElementById('write-title-action'),
  btnWriteBack: document.getElementById('btn-write-back'),
  btnDiscard: document.getElementById('btn-discard'),
  entryIdField: document.getElementById('entry-id-field'),
  entryTitle: document.getElementById('entry-title'),
  entryMood: document.getElementById('entry-mood'),
  moodSelectorContainer: document.getElementById('mood-selector-container'),
  entryContent: document.getElementById('entry-content'),
  entryTags: document.getElementById('entry-tags'),

  // Delete Modal
  deleteModal: document.getElementById('delete-modal'),
  deleteEntryId: document.getElementById('delete-entry-id'),
  btnDeleteCancel: document.getElementById('btn-delete-cancel'),
  btnDeleteConfirm: document.getElementById('btn-delete-confirm'),

  // Alert/Toast Container
  toastContainer: document.getElementById('toast-container')
};

// --- INITIALIZER ---
document.addEventListener('DOMContentLoaded', () => {
  setupEventListeners();
  checkAuthSession();
});

// --- EVENT LISTENERS REGISTRATION ---
function setupEventListeners() {
  // Auth Screen Toggles
  dom.linkToRegister.addEventListener('click', (e) => {
    e.preventDefault();
    toggleAuthCards('register');
  });

  dom.linkToLogin.addEventListener('click', (e) => {
    e.preventDefault();
    toggleAuthCards('login');
  });

  // Auth Submission handlers
  dom.loginForm.addEventListener('submit', handleLoginSubmit);
  dom.registerForm.addEventListener('submit', handleRegisterSubmit);
  dom.btnLogout.addEventListener('click', handleLogout);

  // View Switching
  dom.btnNewEntry.addEventListener('click', () => openWriteWorkspace());
  dom.btnWriteBack.addEventListener('click', showDashboard);
  dom.btnDiscard.addEventListener('click', () => {
    if (confirm('Discard changes and return to dashboard?')) {
      showDashboard();
    }
  });

  // Mood Selector Handler
  dom.moodSelectorContainer.addEventListener('click', handleMoodSelect);

  // Diary Submission Handler
  dom.diaryForm.addEventListener('submit', handleDiarySubmit);

  // Search & Filter
  dom.searchInput.addEventListener('input', (e) => {
    searchFilter = e.target.value.toLowerCase().trim();
    if (searchFilter.length > 0) {
      dom.btnClearSearch.classList.remove('hidden');
    } else {
      dom.btnClearSearch.classList.add('hidden');
    }
    renderEntries();
  });

  dom.btnClearSearch.addEventListener('click', () => {
    dom.searchInput.value = '';
    searchFilter = '';
    dom.btnClearSearch.classList.add('hidden');
    renderEntries();
  });

  // Modal Actions
  dom.btnDeleteCancel.addEventListener('click', closeDeleteModal);
  dom.btnDeleteConfirm.addEventListener('click', confirmDeleteEntry);
  dom.deleteModal.addEventListener('click', (e) => {
    if (e.target === dom.deleteModal) closeDeleteModal();
  });
}

// --- VIEW ROUTING & TOGGLES ---
function toggleAuthCards(target) {
  if (target === 'register') {
    dom.loginCard.classList.remove('active');
    dom.registerCard.classList.add('active');
  } else {
    dom.registerCard.classList.remove('active');
    dom.loginCard.classList.add('active');
  }
}

function showDashboard() {
  dom.authSection.classList.add('hidden');
  dom.writeSection.classList.add('hidden');
  dom.dashboardSection.classList.remove('hidden');
  loadUserEntries();
}

function showAuth() {
  dom.dashboardSection.classList.add('hidden');
  dom.writeSection.classList.add('hidden');
  dom.authSection.classList.remove('hidden');
}

// --- TOAST NOTIFICATIONS ---
function showToast(message, type = 'info') {
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  
  let iconClass = 'fa-solid fa-circle-info';
  if (type === 'success') iconClass = 'fa-solid fa-circle-check';
  if (type === 'error') iconClass = 'fa-solid fa-triangle-exclamation';

  toast.innerHTML = `
    <i class="${iconClass}"></i>
    <span class="toast-msg">${message}</span>
  `;

  dom.toastContainer.appendChild(toast);

  // Auto remove after animation completes
  setTimeout(() => {
    toast.remove();
  }, 4000);
}

// --- AUTHENTICATION ACTIONS ---
function checkAuthSession() {
  const sessionUser = sessionStorage.getItem('aura_active_user');
  if (sessionUser) {
    currentUser = JSON.parse(sessionUser);
    dom.usernameDisplay.textContent = currentUser.name;
    showDashboard();
  } else {
    showAuth();
  }
}

function handleRegisterSubmit(e) {
  e.preventDefault();
  const name = document.getElementById('register-name').value.trim();
  const email = document.getElementById('register-email').value.trim().toLowerCase();
  const password = document.getElementById('register-password').value;

  if (password.length < 6) {
    showToast('Password must be at least 6 characters.', 'error');
    return;
  }

  // Retrieve user list from database
  let users = JSON.parse(localStorage.getItem('diary_users')) || [];
  
  // Verify duplicates
  const userExists = users.some(u => u.email === email);
  if (userExists) {
    showToast('Email address already registered.', 'error');
    return;
  }

  // Add User
  const newUser = { id: Date.now().toString(), name, email, password };
  users.push(newUser);
  localStorage.setItem('diary_users', JSON.stringify(users));

  showToast('Account created successfully! Please sign in.', 'success');
  dom.registerForm.reset();
  toggleAuthCards('login');
}

function handleLoginSubmit(e) {
  e.preventDefault();
  const email = document.getElementById('login-email').value.trim().toLowerCase();
  const password = document.getElementById('login-password').value;

  const users = JSON.parse(localStorage.getItem('diary_users')) || [];
  const user = users.find(u => u.email === email && u.password === password);

  if (!user) {
    showToast('Invalid email or password.', 'error');
    return;
  }

  // Save active session
  currentUser = { id: user.id, name: user.name, email: user.email };
  sessionStorage.setItem('aura_active_user', JSON.stringify(currentUser));

  dom.usernameDisplay.textContent = currentUser.name;
  showToast(`Welcome back, ${user.name}!`, 'success');
  dom.loginForm.reset();
  showDashboard();
}

function handleLogout() {
  currentUser = null;
  activeEntries = [];
  sessionStorage.removeItem('aura_active_user');
  showToast('You have been logged out.', 'info');
  showAuth();
}

// --- DIARY WORKSPACE CONTROL ---
function openWriteWorkspace(entry = null) {
  dom.diaryForm.reset();
  
  // Clear any active mood selection, set default to Happy
  document.querySelectorAll('.mood-btn').forEach(btn => btn.classList.remove('active'));
  const defaultMoodBtn = document.querySelector(`.mood-btn[data-mood="Happy"]`);
  if (defaultMoodBtn) defaultMoodBtn.classList.add('active');
  dom.entryMood.value = 'Happy';

  if (entry) {
    // EDIT MODE
    dom.writeTitleAction.textContent = 'Edit Journal Entry';
    dom.entryIdField.value = entry.id;
    dom.entryTitle.value = entry.title;
    dom.entryContent.value = entry.content;
    dom.entryTags.value = entry.tags ? entry.tags.join(', ') : '';
    
    // Set matching mood
    const activeMoodBtn = document.querySelector(`.mood-btn[data-mood="${entry.mood}"]`);
    if (activeMoodBtn) {
      document.querySelectorAll('.mood-btn').forEach(btn => btn.classList.remove('active'));
      activeMoodBtn.classList.add('active');
      dom.entryMood.value = entry.mood;
    }
  } else {
    // CREATE MODE
    dom.writeTitleAction.textContent = 'Write New Journal';
    dom.entryIdField.value = '';
  }

  dom.dashboardSection.classList.add('hidden');
  dom.writeSection.classList.remove('hidden');
}

function handleMoodSelect(e) {
  const btn = e.target.closest('.mood-btn');
  if (!btn) return;

  document.querySelectorAll('.mood-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  dom.entryMood.value = btn.dataset.mood;
}

function handleDiarySubmit(e) {
  e.preventDefault();
  
  const id = dom.entryIdField.value;
  const title = dom.entryTitle.value.trim();
  const mood = dom.entryMood.value;
  const content = dom.entryContent.value.trim();
  
  // Parse tags (split by comma, trim spaces, remove empty elements)
  const tags = dom.entryTags.value
    .split(',')
    .map(tag => tag.trim().toLowerCase())
    .filter(tag => tag.length > 0);

  let entries = JSON.parse(localStorage.getItem('diary_entries')) || [];

  if (id) {
    // UPDATE OPERATION
    entries = entries.map(item => {
      if (item.id === id && item.userId === currentUser.id) {
        return {
          ...item,
          title,
          mood,
          content,
          tags,
          updatedAt: new Date().toISOString()
        };
      }
      return item;
    });
    showToast('Journal updated successfully!', 'success');
  } else {
    // CREATE OPERATION
    const newEntry = {
      id: Date.now().toString(),
      userId: currentUser.id,
      title,
      mood,
      content,
      tags,
      createdAt: new Date().toISOString()
    };
    entries.unshift(newEntry);
    showToast('New memory saved to your AuraDiary!', 'success');
  }

  localStorage.setItem('diary_entries', JSON.stringify(entries));
  dom.diaryForm.reset();
  showDashboard();
}

// --- CRUD: LOAD, FILTER, & RENDER ---
function loadUserEntries() {
  const allEntries = JSON.parse(localStorage.getItem('diary_entries')) || [];
  // Filter only entries that belong to current logged-in user
  activeEntries = allEntries.filter(entry => entry.userId === currentUser.id);
  
  // Sort by date descending
  activeEntries.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  
  updateDashboardStats();
  renderEntries();
}

function updateDashboardStats() {
  dom.statTotalCount.textContent = activeEntries.length;

  if (activeEntries.length === 0) {
    dom.statDominantMood.textContent = '—';
    return;
  }

  // Count occurrences of each mood
  const counts = {};
  activeEntries.forEach(e => {
    counts[e.mood] = (counts[e.mood] || 0) + 1;
  });

  // Find mood with max count
  let dominantMood = '';
  let maxCount = 0;
  for (const [mood, count] of Object.entries(counts)) {
    if (count > maxCount) {
      maxCount = count;
      dominantMood = mood;
    }
  }

  // Assign Emoji to dominant mood
  const emojiMap = {
    Happy: '😊',
    Peaceful: '🍃',
    Excited: '✨',
    Melancholy: '🌧️',
    Anxious: '💭',
    Productive: '🔥'
  };

  dom.statDominantMood.textContent = `${emojiMap[dominantMood] || ''} ${dominantMood}`;
}

function renderEntries() {
  dom.entriesFeed.innerHTML = '';

  // Filter based on search input
  const filtered = activeEntries.filter(entry => {
    const matchesTitle = entry.title.toLowerCase().includes(searchFilter);
    const matchesContent = entry.content.toLowerCase().includes(searchFilter);
    const matchesTags = entry.tags && entry.tags.some(tag => tag.includes(searchFilter));
    const matchesMood = entry.mood.toLowerCase().includes(searchFilter);
    return matchesTitle || matchesContent || matchesTags || matchesMood;
  });

  if (filtered.length === 0) {
    dom.entriesFeed.innerHTML = `
      <div class="no-entries-card glass-card">
        <i class="fa-solid fa-magnifying-glass-minus"></i>
        <h3>No matching memories found</h3>
        <p>Try refining your search text or add tags to your entries.</p>
      </div>
    `;
    return;
  }

  const moodEmojis = {
    Happy: '😊',
    Peaceful: '🍃',
    Excited: '✨',
    Melancholy: '🌧️',
    Anxious: '💭',
    Productive: '🔥'
  };

  filtered.forEach(entry => {
    const dateFormatted = new Date(entry.createdAt).toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });

    const card = document.createElement('article');
    card.className = `glass-card diary-card mood-${entry.mood.toLowerCase()}`;
    card.id = `entry-card-${entry.id}`;

    // Tags rendering
    const tagsHtml = entry.tags && entry.tags.length > 0 
      ? `<div class="card-tags">${entry.tags.map(t => `<span class="tag-pill">#${t}</span>`).join('')}</div>`
      : '';

    card.innerHTML = `
      <div class="card-top">
        <div class="card-title-group" style="cursor: pointer;" onclick="toggleCardExpand('${entry.id}')">
          <h2>${escapeHTML(entry.title)}</h2>
          <span class="card-date">${dateFormatted}</span>
        </div>
        <div class="card-actions-wrapper">
          <button class="card-btn edit-btn" onclick="editEntry('${entry.id}')" title="Edit entry">
            <i class="fa-regular fa-pen-to-square"></i>
          </button>
          <button class="card-btn delete-btn" onclick="openDeleteModal('${entry.id}')" title="Delete entry">
            <i class="fa-regular fa-trash-can"></i>
          </button>
        </div>
      </div>
      
      <div>
        <span class="card-mood-pill">
          <span class="emoji">${moodEmojis[entry.mood] || '📝'}</span>
          <span>${entry.mood}</span>
        </span>
      </div>

      <div class="card-body" onclick="toggleCardExpand('${entry.id}')" style="cursor: pointer;">${escapeHTML(entry.content)}</div>
      
      ${tagsHtml}
    `;

    dom.entriesFeed.appendChild(card);
  });
}

// Global functions exposed to window object for card actions
window.toggleCardExpand = (id) => {
  const card = document.getElementById(`entry-card-${id}`);
  if (card) {
    card.classList.toggle('expanded');
  }
};

window.editEntry = (id) => {
  const entry = activeEntries.find(e => e.id === id);
  if (entry) {
    openWriteWorkspace(entry);
  }
};

// --- DELETE MODAL & ACTION HANDLERS ---
window.openDeleteModal = (id) => {
  dom.deleteEntryId.value = id;
  dom.deleteModal.classList.remove('hidden');
};

function closeDeleteModal() {
  dom.deleteModal.classList.add('hidden');
  dom.deleteEntryId.value = '';
}

function confirmDeleteEntry() {
  const id = dom.deleteEntryId.value;
  if (!id) return;

  let entries = JSON.parse(localStorage.getItem('diary_entries')) || [];
  entries = entries.filter(entry => !(entry.id === id && entry.userId === currentUser.id));
  
  localStorage.setItem('diary_entries', JSON.stringify(entries));
  showToast('Memory permanently removed from your diary.', 'info');
  
  closeDeleteModal();
  loadUserEntries();
}

// --- HELPER FUNCTIONS ---
function escapeHTML(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
