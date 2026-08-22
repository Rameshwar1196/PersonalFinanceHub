/**
 * Phase-wise Architecture Module
 */
const ArchitectureModule = (() => {
  const CHECKLIST_KEY = 'architecture_phase_checklist';
  const PHASE_CHECKLIST = [
    {
      phase: 'Phase 1 - Foundation',
      items: [
        'Dashboard with expense/income trend and category charts',
        'Expense tracking with CRUD and category filter',
        'Budget management with per-category progress bars',
        'EMI calculator with amortization table',
        'SIP calculator with compound growth chart',
        'Tax calculator (New/Old regime, FY2024-25)',
        'Savings goals with progress tracking',
        'Bill reminders with overdue detection',
        'Email/password auth with SHA-256 hashing',
        'Architecture and API documentation pages',
        'Node.js + Express backend API server',
        'JWT access token + refresh token auth flow',
        'SQLite database with users and sessions tables',
        'Forgot password + reset password email flow',
        'Backend data persistence (user_data table)',
        'Auto-sync all financial data to backend on every write',
        'Load user data from backend on login (cross-browser)',
        'Offline reconnect sync when backend restarts',
      ],
    },
    {
      phase: 'Phase 2 - Onboarding and Consent',
      items: [
        'Mobile OTP login flow',
        'Consent capture before account data fetch',
        'User profile fields (mobile, email, PAN placeholder)',
      ],
    },
    {
      phase: 'Phase 3 - Unified Financial Fetch',
      items: [
        'Fetch EMI details (future payments, due dates, outstanding)',
        'Credit card module (cards, paid/unpaid bills, card EMI tracking)',
        'Bank accounts module (balances, personal loans, repayment schedule)',
      ],
    },
    {
      phase: 'Phase 4 - One-Click Financial Snapshot',
      items: [
        'Single-click refresh for all linked providers',
        'Unified dashboard card for dues in next 30 days',
        'Risk score and payment reminder automation',
      ],
    },
  ];

  function render(targetEl) {
    const container = targetEl || document.getElementById('module-container');
    container.innerHTML = `
      <div class="section-header">
        <h2 class="section-title">🏗️ Phase-wise Architecture</h2>
        <span class="badge badge-info">Current System + Roadmap</span>
      </div>

      <div class="card" style="margin-bottom:20px;">
        <div class="card-title">Current Production Shape</div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px;">
          <span class="chip">Frontend: HTML + CSS + vanilla JS modules</span>
          <span class="chip">Serving: live-server on port 3000</span>
          <span class="chip">Backend: Node.js + Express</span>
          <span class="chip">Database: SQLite</span>
          <span class="chip">Auth: JWT access + refresh tokens</span>
          <span class="chip">Persistence: local cache + backend sync</span>
        </div>
        <p style="font-size:13px;color:var(--clr-text-muted);line-height:1.6;">
          The app is no longer local-only. Core finance data is cached in the browser for responsiveness,
          then persisted per user in SQLite through authenticated API calls so it survives refreshes,
          private windows, and browser changes.
        </p>
      </div>

      <div class="two-col" style="margin-bottom:20px;">
        <div class="card">
          <div class="section-header" style="margin-bottom:10px;">
            <span class="section-title" style="font-size:16px;">Frontend Layer</span>
            <span class="badge badge-primary">Implemented</span>
          </div>
          <div style="display:grid;gap:8px;">
            <span class="chip">Single-page app with hash-based module navigation</span>
            <span class="chip">Modules: dashboard, expenses, budgets, calculators, savings, bills, profile</span>
            <span class="chip">Token-aware API client with refresh retry</span>
            <span class="chip">User-scoped local storage keys</span>
            <span class="chip">Fast local reads for UI responsiveness</span>
          </div>
        </div>

        <div class="card">
          <div class="section-header" style="margin-bottom:10px;">
            <span class="section-title" style="font-size:16px;">Backend Layer</span>
            <span class="badge badge-success">Implemented</span>
          </div>
          <div style="display:grid;gap:8px;">
            <span class="chip">Express routes for auth, profile, health, and user data</span>
            <span class="chip">SQLite tables: users, password_reset_tokens, sessions, user_data</span>
            <span class="chip">bcrypt password hashing with legacy SHA-256 migration path</span>
            <span class="chip">Forgot-password flow with email or local reset URL fallback</span>
            <span class="chip">CORS restricted to local frontend origins</span>
          </div>
        </div>
      </div>

      <div class="card" style="margin-bottom:20px;">
        <div class="section-header" style="margin-bottom:10px;">
          <span class="section-title" style="font-size:16px;">Data Flow</span>
          <span class="badge badge-warning">Current Behavior</span>
        </div>
        <div class="two-col">
          <div>
            <div class="card-title" style="font-size:13px;">Read Path</div>
            <div style="display:grid;gap:8px;">
              <span class="chip">Login returns access token + refresh token</span>
              <span class="chip">App sets the active user scope</span>
              <span class="chip">Stored server snapshot is loaded into local cache</span>
              <span class="chip">Modules read from the local cache only</span>
            </div>
          </div>
          <div>
            <div class="card-title" style="font-size:13px;">Write Path</div>
            <div style="display:grid;gap:8px;">
              <span class="chip">Module writes to local storage immediately</span>
              <span class="chip">Storage batches a sync to /api/data</span>
              <span class="chip">If backend is down, changes stay cached locally</span>
              <span class="chip">Reconnect watcher pushes unsynced changes after recovery</span>
            </div>
          </div>
        </div>
      </div>

      <div class="card" style="margin-bottom:20px;">
        <div class="section-header" style="margin-bottom:10px;">
          <span class="section-title" style="font-size:16px;">Roadmap Summary</span>
          <span class="badge badge-info">Next Evolution</span>
        </div>
        <div class="two-col">
          <div>
            <div class="card-title" style="font-size:13px;">Near Term</div>
            <div style="display:grid;gap:8px;">
              <span class="chip">Move profile updates to authenticated backend APIs</span>
              <span class="chip">Persist domain entities with server-side validation</span>
              <span class="chip">Add export, backup, and restore flows</span>
              <span class="chip">Improve session management and logout invalidation</span>
            </div>
          </div>
          <div>
            <div class="card-title" style="font-size:13px;">Later</div>
            <div style="display:grid;gap:8px;">
              <span class="chip">Consent-driven account integrations</span>
              <span class="chip">Provider adapter layer for banks and brokers</span>
              <span class="chip">Analytics, reminders, and health scoring</span>
              <span class="chip">Scale-out move from SQLite to PostgreSQL when needed</span>
            </div>
          </div>
        </div>
      </div>

      ${renderPhaseChecklistSection()}

      ${renderApiNotesSection()}

      <div class="card" style="margin-bottom:20px;">
        <div class="section-header" style="margin-bottom:10px;">
          <span class="section-title" style="font-size:16px;">Current SQLite Schema</span>
          <span class="badge badge-warning">Implemented</span>
        </div>

        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px;">
          <span class="chip">users</span>
          <span class="chip">password_reset_tokens</span>
          <span class="chip">sessions</span>
          <span class="chip">user_data</span>
        </div>

        <div style="background:#0f172a;color:#e2e8f0;border-radius:12px;padding:14px;font-family:Consolas, 'Courier New', monospace;font-size:12px;line-height:1.65;overflow:auto;">
CREATE TABLE users (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE password_reset_tokens (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  token_hash TEXT NOT NULL,
  expires_at DATETIME NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  refresh_token TEXT NOT NULL,
  expires_at DATETIME NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE user_data (
  user_id TEXT PRIMARY KEY,
  data_json TEXT NOT NULL DEFAULT '{}',
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
        </div>

        <div class="divider"></div>
        <div style="display:grid;gap:8px;">
          <span class="chip">All finance module state is currently stored as one per-user JSON snapshot</span>
          <span class="chip">This keeps the MVP simple but makes partial querying impossible</span>
          <span class="chip">The next schema step is to split snapshot data into typed domain tables</span>
          <span class="chip">SQLite is sufficient for single-machine usage and development</span>
        </div>
      </div>

      <div class="card" style="margin-bottom:20px;">
        <div class="section-header" style="margin-bottom:10px;">
          <span class="section-title" style="font-size:16px;">Recommended Next Refactor</span>
          <span class="badge badge-success">Practical Upgrade Path</span>
        </div>

        <div class="two-col" style="margin-bottom:12px;">
          <div>
            <div class="card-title" style="font-size:13px;">Backend Improvements</div>
            <div style="display:grid;gap:8px;">
              <span class="chip">Add typed APIs for expenses, budgets, bills, savings, and profile</span>
              <span class="chip">Validate payloads server-side instead of storing raw snapshots only</span>
              <span class="chip">Persist refresh sessions properly and revoke on logout</span>
              <span class="chip">Add write audit history for important financial changes</span>
            </div>
          </div>
          <div>
            <div class="card-title" style="font-size:13px;">Frontend Improvements</div>
            <div style="display:grid;gap:8px;">
              <span class="chip">Show sync status in the UI</span>
              <span class="chip">Add optimistic update rollback for failed writes</span>
              <span class="chip">Move profile editing fully to backend persistence</span>
              <span class="chip">Add conflict handling when two browsers edit same account</span>
            </div>
          </div>
        </div>

        <div style="background:#0f172a;color:#e2e8f0;border-radius:12px;padding:14px;font-family:Consolas, 'Courier New', monospace;font-size:12px;line-height:1.65;overflow:auto;">
backend/
  src/
    routes/
      auth.js
      data.js
      expenses.js
      budgets.js
      profile.js
    services/
      sync-service.js
      audit-service.js
    config/
      database.js
      email.js
        </div>

        <div class="divider"></div>
        <div class="card-title" style="font-size:13px;">Refactor Sequence</div>
        <div style="display:grid;gap:8px;margin-top:8px;">
          <span class="chip">1. Keep snapshot sync as the safety net</span>
          <span class="chip">2. Introduce typed expense and budget endpoints</span>
          <span class="chip">3. Migrate profile and bills next</span>
          <span class="chip">4. Split user_data into domain tables gradually</span>
          <span class="chip">5. Revisit PostgreSQL only when multi-user scale demands it</span>
        </div>

        <div class="divider"></div>
        <div style="display:grid;gap:8px;">
          <span class="chip">The current Node + SQLite stack is a valid product base, not just a prototype</span>
          <span class="chip">The rough part was the documentation, not the code path itself</span>
          <span class="chip">Architecture docs should describe what exists today before describing scale-up options</span>
          <span class="chip">Future upgrades should stay incremental to avoid throwing away working code</span>
        </div>
      </div>

      <div class="card" style="margin-bottom:20px;">
        <div class="section-header" style="margin-bottom:10px;">
          <span class="section-title" style="font-size:16px;">Operational Notes</span>
          <span class="badge badge-danger">Current Constraints</span>
        </div>

        <div class="two-col" style="margin-bottom:12px;">
          <div>
            <div class="card-title" style="font-size:13px;">What Works Well</div>
            <div style="display:grid;gap:8px;">
              <span class="chip">Fast local startup with minimal infrastructure</span>
              <span class="chip">Simple restore path because all user state lands in one DB file</span>
              <span class="chip">Good offline tolerance through local cache and reconnect sync</span>
              <span class="chip">Clear separation between auth concerns and finance state persistence</span>
            </div>
          </div>
          <div>
            <div class="card-title" style="font-size:13px;">Known Limits</div>
            <div style="display:grid;gap:8px;">
              <span class="chip">Generic snapshot storage hides per-entity history and validation</span>
              <span class="chip">Concurrent edits across multiple browsers can overwrite newer state</span>
              <span class="chip">No true logout session revocation yet</span>
              <span class="chip">No server-side reporting or aggregation APIs yet</span>
            </div>
          </div>
        </div>

        <div class="divider"></div>
        <div style="background:#0f172a;color:#e2e8f0;border-radius:12px;padding:14px;font-family:Consolas, 'Courier New', monospace;font-size:12px;line-height:1.65;overflow:auto;">
Run locally:
  frontend -> npm start
  backend  -> cd backend && npm run dev

Primary data file:
  backend/data/finance.db

Frontend origin:
  http://localhost:3000

Backend origin:
  http://localhost:4000
        </div>

        <div class="divider"></div>
        <div style="display:grid;gap:8px;">
          <span class="chip">Keep docs aligned with the actual runtime stack to avoid confusion during debugging</span>
          <span class="chip">Treat the checklist below as feature status, not as a replacement for real architecture notes</span>
          <span class="chip">Prefer incremental backend normalization over a full-stack rewrite</span>
        </div>
      </div>

      <div class="two-col">
        <div class="card">
          <div class="section-header" style="margin-bottom:10px;">
            <span class="section-title" style="font-size:16px;">Later Scale Options</span>
          </div>
          <div style="display:grid;gap:8px;">
            <span class="chip">Move from SQLite to PostgreSQL</span>
            <span class="chip">Introduce job processing for reminders and imports</span>
            <span class="chip">Split auth and finance APIs only when operationally necessary</span>
            <span class="chip">Add provider adapters behind a stable internal interface</span>
          </div>
        </div>

        <div class="card">
          <div class="section-header" style="margin-bottom:10px;">
            <span class="section-title" style="font-size:16px;">Security Priorities</span>
          </div>
          <div style="display:grid;gap:8px;">
            <span class="chip">Persist and revoke refresh sessions correctly</span>
            <span class="chip">Mask sensitive values in logs and error messages</span>
            <span class="chip">Back up finance.db before major schema changes</span>
            <span class="chip">Add rate limiting for auth endpoints</span>
            <span class="chip">Record audit history for financial writes</span>
            <span class="chip">Add visible sync and failure status in the UI</span>
          </div>
        </div>
      </div>
    `;

    seedPhase1Completion();
    bindChecklistEvents();
    refreshChecklistProgress();
  }

  function seedPhase1Completion() {
    const phase1 = PHASE_CHECKLIST.find(g => g.phase === 'Phase 1 - Foundation');
    const phase2 = PHASE_CHECKLIST.find(g => g.phase === 'Phase 2 - Onboarding and Consent');
    const state = getChecklistState();

    if (phase1) {
      phase1.items
        .map(item => getChecklistId(phase1.phase, item))
        .forEach(id => { state[id] = true; });
    }

    if (phase2) {
      const donePhase2Items = ['User profile fields (mobile, email, PAN placeholder)'];
      donePhase2Items.forEach(item => {
        const id = getChecklistId(phase2.phase, item);
        state[id] = true;
      });
    }

    saveChecklistState(state);
  }

  function renderPhaseChecklistSection() {
    const state = getChecklistState();
    const total = getAllChecklistIds().length;
    const done = getCompletedCount(state);

    return `
      <div class="card" style="margin-bottom:20px;">
        <div class="section-header" style="margin-bottom:10px; gap:10px; flex-wrap:wrap;">
          <span class="section-title" style="font-size:16px;">Phase-wise Completion Checklist</span>
          <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
            <span id="phase-checklist-progress" class="badge badge-primary">${done}/${total} completed</span>
            <button id="phase-mark-all" class="btn btn-sm btn-success" type="button">Mark All Complete</button>
            <button id="phase-reset-all" class="btn btn-sm btn-outline" type="button">Reset</button>
          </div>
        </div>

        <div style="display:grid;gap:14px;">
          ${PHASE_CHECKLIST.map(group => {
            const groupIds = group.items.map(item => getChecklistId(group.phase, item));
            const groupDone = groupIds.filter(id => !!state[id]).length;
            const allDone = groupDone === groupIds.length;
            const borderColor = allDone ? 'var(--clr-success, #22c55e)' : 'var(--clr-border)';
            return `
            <div style="border:1px solid ${borderColor}; border-radius:12px; padding:12px; background:var(--clr-surface-alt);">
              <div style="display:flex; align-items:center; gap:8px; margin-bottom:10px; flex-wrap:wrap;">
                <span style="font-size:13px; font-weight:700; color:var(--clr-text);">${group.phase}</span>
                ${allDone ? `<span class="badge badge-success">Completed ✓</span>` : `<span class="badge badge-warning">${groupDone}/${groupIds.length}</span>`}
              </div>
              <div style="display:grid; gap:8px;">
                ${group.items.map(item => {
                  const id = getChecklistId(group.phase, item);
                  return `
                    <label style="display:flex; align-items:flex-start; gap:10px; font-size:13px; color:var(--clr-text-muted);">
                      <input type="checkbox" data-checklist-id="${id}" ${state[id] ? 'checked' : ''} style="margin-top:2px;" />
                      <span${state[id] ? ' style="text-decoration:line-through;opacity:0.6;"' : ''}>${item}</span>
                    </label>
                  `;
                }).join('')}
              </div>
            </div>
          `;
          }).join('')}
        </div>
      </div>
    `;
  }

  function renderApiNotesSection() {
    return `
      <div class="card" style="margin-bottom:20px;">
        <div class="section-header" style="margin-bottom:10px;">
          <span class="section-title" style="font-size:16px;">API Notes</span>
          <span class="badge badge-primary">Merged Into Architecture</span>
        </div>

        <div style="font-size:13px;color:var(--clr-text-muted);line-height:1.65;margin-bottom:12px;">
          API endpoints are now treated as implementation notes inside Architecture instead of a separate page.
          The goal is to keep runtime shape, backend behavior, and endpoint contracts in one place.
        </div>

        <div class="two-col" style="margin-bottom:12px;gap:14px;">
          ${renderApiNoteCard('Notebook Note 1', 'Base Runtime', [
            'Base URL: http://localhost:4000/api',
            'Auth model: Bearer access token (JWT)',
            'Protected routes: /auth/me and /data',
            'Refresh retry is handled by the frontend API service',
          ])}
          ${renderApiNoteCard('Notebook Note 2', 'Auth Endpoints', [
            'POST /api/auth/register',
            'POST /api/auth/login',
            'POST /api/auth/forgot-password',
            'POST /api/auth/reset-password',
            'POST /api/auth/refresh',
            'GET /api/auth/me',
          ])}
        </div>

        <div class="two-col" style="margin-bottom:12px;gap:14px;">
          ${renderApiNoteCard('Notebook Note 3', 'Data + Health Notes', [
            'GET /api/data reads the user snapshot from SQLite',
            'PUT /api/data writes the full per-user JSON snapshot',
            'GET /api/health is used by reconnect sync monitoring',
            'Business modules still persist through one generic snapshot route',
          ])}
          ${renderApiNoteCard('Notebook Note 4', 'Why This Matters', [
            'Snapshot persistence is simple and reliable for the current product size',
            'Typed module APIs are the next cleanup step, not an urgent rewrite',
            'This architecture keeps local-first UX while still surviving browser/session loss',
            'API docs should describe what is live now, not only the future target state',
          ])}
        </div>

        <div class="divider"></div>
        <div class="card-title" style="font-size:13px;margin-bottom:8px;">Reference Note</div>
        <div style="background:#0f172a;color:#e2e8f0;border-radius:12px;padding:14px;font-family:Consolas, 'Courier New', monospace;font-size:12px;line-height:1.7;overflow:auto;">
POST /api/auth/login
{
  "email": "user@example.com",
  "password": "StrongPassword123"
}

200 OK
{
  "userId": "6c3b...",
  "email": "user@example.com",
  "name": "User",
  "accessToken": "eyJ...",
  "refreshToken": "eyJ...",
  "expiresIn": 900
}
        </div>
      </div>
    `;
  }

  function renderApiNoteCard(noteLabel, title, lines) {
    return `
      <div style="border:1px solid #cbd5e1;border-radius:14px;padding:14px;background:linear-gradient(180deg,#ffffff 0%,#f8fafc 100%);box-shadow:0 8px 18px rgba(15,23,42,.04);">
        <div style="display:flex;justify-content:space-between;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:10px;">
          <div style="font-size:13px;font-weight:700;color:var(--clr-text);">${title}</div>
          <span class="badge badge-info">${noteLabel}</span>
        </div>
        <div style="display:grid;gap:8px;">
          ${lines.map(line => `<div style="padding:10px 12px;border-radius:10px;background:var(--clr-surface-alt);border:1px solid var(--clr-border);font-size:12px;color:var(--clr-text-muted);line-height:1.55;">${line}</div>`).join('')}
        </div>
      </div>
    `;
  }

  function getChecklistState() {
    return Storage.get(CHECKLIST_KEY, {});
  }

  function saveChecklistState(state) {
    Storage.set(CHECKLIST_KEY, state);
  }

  function getChecklistId(phase, item) {
    return (phase + '_' + item).toLowerCase().replace(/[^a-z0-9]+/g, '_');
  }

  function getAllChecklistIds() {
    return PHASE_CHECKLIST.flatMap(group => group.items.map(item => getChecklistId(group.phase, item)));
  }

  function getCompletedCount(state) {
    const ids = getAllChecklistIds();
    return ids.filter(id => !!state[id]).length;
  }

  function bindChecklistEvents() {
    document.querySelectorAll('input[data-checklist-id]').forEach(input => {
      input.addEventListener('change', () => {
        const id = input.dataset.checklistId;
        const state = getChecklistState();
        state[id] = input.checked;
        saveChecklistState(state);
        refreshChecklistProgress();
      });
    });

    document.getElementById('phase-mark-all')?.addEventListener('click', () => {
      const state = getChecklistState();
      getAllChecklistIds().forEach(id => { state[id] = true; });
      saveChecklistState(state);
      document.querySelectorAll('input[data-checklist-id]').forEach(input => {
        input.checked = true;
      });
      refreshChecklistProgress();
      Helpers.toast('Checklist marked complete.', 'success');
    });

    document.getElementById('phase-reset-all')?.addEventListener('click', () => {
      const state = getChecklistState();
      getAllChecklistIds().forEach(id => { delete state[id]; });
      saveChecklistState(state);
      document.querySelectorAll('input[data-checklist-id]').forEach(input => {
        input.checked = false;
      });
      refreshChecklistProgress();
      Helpers.toast('Checklist reset.', 'warning');
    });
  }

  function refreshChecklistProgress() {
    const progressEl = document.getElementById('phase-checklist-progress');
    if (!progressEl) return;

    const state = getChecklistState();
    const total = getAllChecklistIds().length;
    const done = getCompletedCount(state);
    progressEl.textContent = `${done}/${total} completed`;
  }

  return { render };
})();
