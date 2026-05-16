/* ═══════════════════════════════════════════════════════
   STACKLOG — script.js
   All functionality: CRUD, filters, search, localStorage
═══════════════════════════════════════════════════════ */

/* ──────────────────────────────────────
   STATE
────────────────────────────────────── */
const STORE_KEY    = 'stacklog_projects_v1';
let projects       = loadProjects();   // all projects from localStorage
let activeFilter   = 'all';            // current status filter
let searchQuery    = '';               // current search string

/* ──────────────────────────────────────
   localStorage HELPERS
────────────────────────────────────── */

// Load projects array from localStorage (or return empty array)
function loadProjects() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    return [];
  }
}

// Save projects array to localStorage
function saveProjects() {
  localStorage.setItem(STORE_KEY, JSON.stringify(projects));
}

/* ──────────────────────────────────────
   NAVBAR DATE
────────────────────────────────────── */
document.getElementById('nav-date').textContent = new Date().toLocaleDateString('en-IN', {
  weekday: 'short', day: 'numeric', month: 'short', year: 'numeric'
});

/* ──────────────────────────────────────
   MODAL LOGIC
────────────────────────────────────── */
const modalOverlay = document.getElementById('modalOverlay');
const modal        = document.getElementById('modal');
const openModalBtn = document.getElementById('openModalBtn');
const closeModalBtn= document.getElementById('closeModalBtn');
const cancelBtn    = document.getElementById('cancelBtn');

// Open modal
function openModal() {
  modalOverlay.classList.add('open');
  document.body.style.overflow = 'hidden';
  // Reset form
  document.getElementById('projectForm').reset();
  document.getElementById('progress-display').textContent = '0%';
}

// Close modal
function closeModal() {
  modalOverlay.classList.remove('open');
  document.body.style.overflow = '';
}

openModalBtn.addEventListener('click', openModal);
closeModalBtn.addEventListener('click', closeModal);
cancelBtn.addEventListener('click', closeModal);

// Close when clicking backdrop
modalOverlay.addEventListener('click', (e) => {
  if (e.target === modalOverlay) closeModal();
});

// Close on Escape key
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeModal();
});

// Live progress display update
document.getElementById('f-progress').addEventListener('input', function () {
  document.getElementById('progress-display').textContent = this.value + '%';
});

/* ──────────────────────────────────────
   ADD PROJECT (Form Submit)
────────────────────────────────────── */
document.getElementById('projectForm').addEventListener('submit', (e) => {
  e.preventDefault();

  // Read form values
  const title    = document.getElementById('f-title').value.trim();
  const status   = document.getElementById('f-status').value;
  const desc     = document.getElementById('f-desc').value.trim();
  const stackRaw = document.getElementById('f-stack').value.trim();
  const github   = document.getElementById('f-github').value.trim();
  const demo     = document.getElementById('f-demo').value.trim();
  const progress = parseInt(document.getElementById('f-progress').value);

  // Validation
  if (!title || !status) return;

  // Parse tech stack — split by comma, trim whitespace, remove empty entries
  const stack = stackRaw
    ? stackRaw.split(',').map(s => s.trim()).filter(Boolean)
    : [];

  // Build project object
  const project = {
    id:       Date.now(),            // unique ID based on timestamp
    title,
    status,
    desc,
    stack,
    github,
    demo,
    progress,
    createdAt: new Date().toISOString()
  };

  // Add to array and save
  projects.unshift(project); // add to beginning so newest shows first
  saveProjects();

  // Close modal and re-render
  closeModal();
  renderAll();
});

/* ──────────────────────────────────────
   DELETE PROJECT
────────────────────────────────────── */
function deleteProject(id) {
  if (!confirm('Delete this project?')) return;
  projects = projects.filter(p => p.id !== id);
  saveProjects();
  renderAll();
}

/* ──────────────────────────────────────
   FILTER TABS
────────────────────────────────────── */
document.getElementById('filterTabs').addEventListener('click', (e) => {
  const tab = e.target.closest('.filter-tab');
  if (!tab) return;

  // Update active tab UI
  document.querySelectorAll('.filter-tab').forEach(t => t.classList.remove('active'));
  tab.classList.add('active');

  activeFilter = tab.dataset.status;
  renderCards();
});

// Clicking stat cards also filters
document.querySelectorAll('.stat-card').forEach(card => {
  card.addEventListener('click', () => {
    const filter = card.dataset.filter;
    activeFilter = filter;

    // Update filter tabs
    document.querySelectorAll('.filter-tab').forEach(t => {
      t.classList.toggle('active', t.dataset.status === filter);
    });

    // Update stat card active state
    document.querySelectorAll('.stat-card').forEach(c => {
      c.classList.toggle('active', c.dataset.filter === filter);
    });

    renderCards();
  });
});

/* ──────────────────────────────────────
   SEARCH
────────────────────────────────────── */
document.getElementById('searchInput').addEventListener('input', (e) => {
  searchQuery = e.target.value.toLowerCase().trim();
  renderCards();
});

/* ──────────────────────────────────────
   RENDER FUNCTIONS
────────────────────────────────────── */

// Get badge class based on status
function getBadgeClass(status) {
  const map = {
    'Learning':  'badge-learning',
    'Building':  'badge-building',
    'Completed': 'badge-completed'
  };
  return map[status] || 'badge-learning';
}

// Build a single project card HTML string
function buildCard(project) {
  const badge = getBadgeClass(project.status);

  // Tech stack tags HTML
  const tagsHTML = project.stack.length
    ? project.stack.map(t => `<span class="stack-tag">${escHtml(t)}</span>`).join('')
    : '';

  // GitHub button — only show if link exists
  const githubBtn = project.github
    ? `<a href="${escHtml(project.github)}" target="_blank" rel="noopener" class="btn-card btn-github">
        ⌥ GitHub
       </a>`
    : `<button class="btn-card btn-github" disabled style="opacity:0.3;cursor:default">⌥ GitHub</button>`;

  // Live Demo button — only show if link exists
  const demoBtn = project.demo
    ? `<a href="${escHtml(project.demo)}" target="_blank" rel="noopener" class="btn-card btn-demo">
        ↗ Live
       </a>`
    : `<button class="btn-card btn-demo" disabled style="opacity:0.3;cursor:default">↗ Live</button>`;

  return `
    <div class="project-card" data-id="${project.id}">

      <!-- Title + Status -->
      <div class="card-top">
        <h3 class="card-title">${escHtml(project.title)}</h3>
        <span class="status-badge ${badge}">${escHtml(project.status)}</span>
      </div>

      <!-- Description -->
      ${project.desc
        ? `<p class="card-desc">${escHtml(project.desc)}</p>`
        : ''}

      <!-- Tech Stack Tags -->
      ${tagsHTML
        ? `<div class="card-stack">${tagsHTML}</div>`
        : ''}

      <!-- Progress Bar -->
      <div class="card-progress">
        <div class="progress-header">
          <span>Progress</span>
          <span>${project.progress}%</span>
        </div>
        <div class="progress-track">
          <div class="progress-fill" style="width:${project.progress}%"></div>
        </div>
      </div>

      <!-- Action Buttons -->
      <div class="card-actions">
        ${githubBtn}
        ${demoBtn}
        <button class="btn-card btn-delete" onclick="deleteProject(${project.id})" title="Delete project">
          ✕
        </button>
      </div>

    </div>
  `;
}

// Render only the project cards (applies filter + search)
function renderCards() {
  const grid       = document.getElementById('projectsGrid');
  const emptyState = document.getElementById('emptyState');

  // Filter by status
  let filtered = activeFilter === 'all'
    ? [...projects]
    : projects.filter(p => p.status === activeFilter);

  // Filter by search query
  if (searchQuery) {
    filtered = filtered.filter(p =>
      p.title.toLowerCase().includes(searchQuery) ||
      p.desc.toLowerCase().includes(searchQuery) ||
      p.stack.some(s => s.toLowerCase().includes(searchQuery))
    );
  }

  // Render cards or empty state
  if (filtered.length === 0) {
    grid.innerHTML = '';
    emptyState.classList.add('visible');
  } else {
    emptyState.classList.remove('visible');
    grid.innerHTML = filtered.map(buildCard).join('');
  }
}

// Render stats + cards
function renderAll() {
  renderStats();
  renderCards();
}

// Update dashboard stat numbers
function renderStats() {
  const total     = projects.length;
  const completed = projects.filter(p => p.status === 'Completed').length;
  const building  = projects.filter(p => p.status === 'Building').length;
  const learning  = projects.filter(p => p.status === 'Learning').length;

  // Animate the numbers changing
  animateCount('stat-total',     total);
  animateCount('stat-completed', completed);
  animateCount('stat-building',  building);
  animateCount('stat-learning',  learning);
}

// Simple number count-up animation
function animateCount(elementId, target) {
  const el      = document.getElementById(elementId);
  const current = parseInt(el.textContent) || 0;
  if (current === target) return;

  const step     = target > current ? 1 : -1;
  const interval = setInterval(() => {
    const val = parseInt(el.textContent) + step;
    el.textContent = val;
    if (val === target) clearInterval(interval);
  }, 40);
}

// Escape HTML to prevent XSS
function escHtml(str) {
  return String(str)
    .replace(/&/g,  '&amp;')
    .replace(/</g,  '&lt;')
    .replace(/>/g,  '&gt;')
    .replace(/"/g,  '&quot;')
    .replace(/'/g,  '&#39;');
}

/* ──────────────────────────────────────
   INIT — render on page load
────────────────────────────────────── */
renderAll();