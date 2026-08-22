/**
 * App entry point — routing, navigation, sidebar
 */
const App = (() => {
  const SESSION_KEY = 'session_user';
  const USERS_KEY = 'auth_users';
  const SIDEBAR_PREFS_KEY = 'sidebar_prefs';
  let appVersionLabel = '1.0.0';
  let appVersionReady = false;
  const SYS_PFX = 'pfh_';

  function getSession() {
    try { return JSON.parse(localStorage.getItem(SYS_PFX + SESSION_KEY)); } catch { return null; }
  }
  function storeSession(v) { localStorage.setItem(SYS_PFX + SESSION_KEY, JSON.stringify(v)); }
  function clearSession() { localStorage.removeItem(SYS_PFX + SESSION_KEY); }
  const MODULE_MAP = {
    dashboard: { label: 'Dashboard',       module: DashboardModule },
    expenses:  { label: 'Expenses',        module: ExpensesModule  },
    budget:    { label: 'Budget Planner',  module: BudgetModule    },
    emi:       { label: 'EMI Calculator',  module: EmiModule       },
    sip:       { label: 'SIP Calculator',  module: SipModule       },
    tax:       { label: 'Tax Estimator',   module: TaxModule       },
    savings:   { label: 'Savings Goals',   module: SavingsModule   },
    investments: { label: 'Investments',   module: InvestmentsModule },
    loans:     { label: 'Personal Loans',  module: LoansModule     },
    bills:     { label: 'Bill Reminders',  module: BillsModule     },
    learning:  { label: 'Learning',        module: LearningModule  },
    profile:   { label: 'My Profile',      module: ProfileModule   },
    info:      { label: 'Project Info',    module: InfoModule      },
    architecture: { label: 'Project Info', module: InfoModule },
    notes: { label: 'Notes', module: NotesModule },
    'recycle-bin': { label: 'Recycle Bin', module: RecycleBinModule },
    'api-endpoints': { label: 'Project Info', module: InfoModule },
  };

  let currentModule = 'dashboard';
  let isBootstrapped = false;
  let syncStatusListenerAttached = false;
  let moduleButtonGuardAttached = false;
  let backendStatusIntervalId = null;
  let navHistory = [];
  let isNavigatingBack = false;
  let hasLoadedModuleOnce = false;

  function init() {
    // Check if user has a reset token
    const resetToken = getUrlParam('reset-password');
    if (resetToken) {
      ForgotPasswordModule.openResetPasswordModal(resetToken);
      return;
    }

    if (isAuthenticated()) {
      enterApp();
      return;
    }
    renderAuthScreen('login');
  }

  function getUrlParam(name) {
    const params = new URLSearchParams(window.location.search);
    return params.get(name);
  }

  async function fetchJson(url) {
    try {
      const response = await fetch(url, { cache: 'no-store' });
      if (!response.ok) return null;
      return await response.json();
    } catch {
      return null;
    }
  }

  async function resolveAppVersion() {
    if (appVersionReady) return appVersionLabel;

    const frontendPkg = await fetchJson('/package.json');
    const backendPkg = await fetchJson('/backend/package.json');

    const frontendVersion = frontendPkg?.version || null;
    const backendVersion = backendPkg?.version || null;

    if (frontendVersion && backendVersion) {
      appVersionLabel = `${frontendVersion} (backend ${backendVersion})`;
    } else if (frontendVersion) {
      appVersionLabel = frontendVersion;
    } else if (backendVersion) {
      appVersionLabel = `backend ${backendVersion}`;
    }

    appVersionReady = true;
    return appVersionLabel;
  }

  function isAuthenticated() {
    // Accept both new backend sessions (with token) and old localStorage-only sessions
    return !!getSession();
  }

  function isBackendAvailable() {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 2000);
    const healthUrl = window.ApiService?.getHealthUrl
      ? window.ApiService.getHealthUrl()
      : 'http://localhost:4000/api/health';

    return fetch(healthUrl, { method: 'GET', signal: controller.signal })
      .then(r => r.ok)
      .catch(() => false)
      .finally(() => clearTimeout(timeoutId));
  }

  function enterApp() {
    stopBackendStatusPolling();
    const session = getSession();
    if (session?.email) Storage.setUser(session.email);
    Storage.loadFromBackend().then(() => {
      _bootApp();
    });
  }

  function _bootApp() {
    const session = getSession();
    document.body.classList.remove('auth-mode');
    const authContainer = document.getElementById('auth-container');
    if (authContainer) authContainer.innerHTML = '';

    setCurrentDate();
    updateSessionUi();
    setupSyncStatusUi();

    if (!isBootstrapped) {
      setupSidebar();
      setupNav();
      setupLogout();
      setupProfileMenu();
      setupThemeToggle();
      isBootstrapped = true;
    }

    setupModuleButtonTypeGuard();
    loadModule(getRouteFromHash() || 'dashboard');
  }

  function normalizeModuleButtons(scope) {
    const root = scope || document.getElementById('module-container');
    if (!root) return;
    root.querySelectorAll('button:not([type])').forEach(button => {
      button.setAttribute('type', 'button');
    });
  }

  function setupModuleButtonTypeGuard() {
    const container = document.getElementById('module-container');
    if (!container) return;
    normalizeModuleButtons(container);

    if (moduleButtonGuardAttached) return;

    container.addEventListener('click', event => {
      const button = event.target instanceof Element
        ? event.target.closest('button')
        : null;
      if (!button || button.hasAttribute('type')) return;
      button.setAttribute('type', 'button');
      event.preventDefault();
    }, true);

    moduleButtonGuardAttached = true;
  }

  function renderAuthScreen(view = 'login') {
    document.body.classList.add('auth-mode');
    const authContainer = document.getElementById('auth-container');
    const syncStatus = document.getElementById('sync-status');
    if (!authContainer) return;
    syncStatus?.classList.add('hidden');

    const isLogin = view === 'login';
    authContainer.innerHTML = isLogin ? renderLoginHtml() : renderRegisterHtml();
    setupBackendStatusBadge();

    if (isLogin) {
      document.getElementById('email-login-form')?.addEventListener('submit', handleLoginSubmit);
      document.getElementById('show-register')?.addEventListener('click', () => renderAuthScreen('register'));
      document.getElementById('forgot-password-btn')?.addEventListener('click', openForgotPasswordScreen);

      setupPasswordToggles();
      setupCapsLockWarnings(['login-password']);
      setupLoginFormValidation();
      return;
    }

    document.getElementById('email-register-form')?.addEventListener('submit', handleRegisterSubmit);
    document.getElementById('show-login')?.addEventListener('click', () => renderAuthScreen('login'));
    setupPasswordToggles();
    setupPasswordStrengthIndicator();
    setupCapsLockWarnings(['register-password', 'register-confirm-password']);
    setupEmailDomainHint('register-email', 'register-email-hint');
  }

  function openForgotPasswordScreen() {
    ForgotPasswordModule.openForgotPasswordModal();
  }

  function setupBackendStatusBadge() {
    const badge = document.getElementById('auth-backend-status');
    const offlineNote = document.getElementById('auth-offline-note');
    if (!badge) {
      stopBackendStatusPolling();
      return;
    }

    const update = async () => {
      const isUp = await isBackendAvailable();
      badge.textContent = isUp
        ? 'Backend: Online (port 4000)'
        : 'Backend: Offline (start backend server)';
      badge.classList.toggle('is-online', isUp);
      badge.classList.toggle('is-offline', !isUp);
      if (offlineNote) {
        offlineNote.classList.toggle('hidden', isUp);
      }
    };

    stopBackendStatusPolling();
    update();
    backendStatusIntervalId = setInterval(update, 5000);
  }

  function stopBackendStatusPolling() {
    if (!backendStatusIntervalId) return;
    clearInterval(backendStatusIntervalId);
    backendStatusIntervalId = null;
  }

  function renderLoginHtml() {
    return `
      <div class="auth-shell">
        <section class="auth-hero">
          <div class="auth-brand-row">
            <span class="auth-brand-mark">₹</span>
            <div>
              <div class="auth-brand-name">FinanceHub</div>
              <div class="auth-brand-tag">Your personal money control center</div>
            </div>
          </div>

          <div class="auth-hero-copy">
            <div class="auth-hero-kicker">LIVE FINANCIAL WORKSPACE</div>
            <h2 class="auth-hero-title">See your expenses, budgets, bills, and savings in one place.</h2>
            <p class="auth-hero-text">Built for everyday tracking with secure sign-in, automatic data sync, and recovery even after browser restarts.</p>
          </div>

          <div class="auth-hero-grid">
            <div class="auth-stat-card">
              <div class="auth-stat-label">Sync Mode</div>
              <div class="auth-stat-value">Live + Offline Safe</div>
            </div>
            <div class="auth-stat-card">
              <div class="auth-stat-label">Storage</div>
              <div class="auth-stat-value">SQLite + Local Cache</div>
            </div>
            <div class="auth-stat-card auth-stat-card-wide">
              <div class="auth-stat-label">Included Modules</div>
              <div class="auth-chip-row">
                <span class="auth-mini-chip">Expenses</span>
                <span class="auth-mini-chip">Budget</span>
                <span class="auth-mini-chip">Bills</span>
                <span class="auth-mini-chip">Savings</span>
                <span class="auth-mini-chip">Investments</span>
                <span class="auth-mini-chip">Tax</span>
              </div>
            </div>
          </div>

          <div class="auth-trust-list">
            <div class="auth-trust-item">Auto-save with reconnect sync</div>
            <div class="auth-trust-item">Reset password support</div>
            <div class="auth-trust-item">Per-user data isolation</div>
          </div>
        </section>

        <section class="auth-card auth-card-rich">
          <div class="auth-card-head">
            <div class="auth-title">Welcome Back</div>
            <div class="auth-subtitle">Sign in to continue to your personal finance workspace.</div>
            <div id="auth-backend-status" class="auth-backend-status" aria-live="polite">Backend: Checking...</div>
            <div id="auth-offline-note" class="auth-backend-status is-offline hidden" aria-live="polite">Offline mode: your data is saved only in this browser.</div>
          </div>

          <form id="email-login-form">
            <div class="form-group">
              <label class="form-label" for="login-email">Email</label>
              <input id="login-email" type="email" class="form-control" placeholder="you@example.com" required />
              <div id="login-email-hint" class="email-domain-hint hidden"></div>
            </div>
            <div class="form-group">
              <label class="form-label" for="login-password">Password</label>
              <div class="auth-password-row">
                <input id="login-password" type="password" class="form-control" placeholder="Enter password" required />
                <button type="button" class="auth-password-toggle" data-target="login-password" aria-label="Show password">Show</button>
              </div>
              <div id="caps-login-password" class="caps-warning hidden">Caps Lock is ON</div>
            </div>
            <button id="login-submit-btn" type="submit" class="btn btn-primary auth-submit-btn" disabled>Login</button>
          </form>

          <div class="auth-inline-actions">
            <button id="forgot-password-btn" type="button" class="btn-link-inline">Forgot your password?</button>
          </div>

          <div class="auth-note auth-note-strong">
            <span>New here?</span>
            <button id="show-register" type="button" class="btn-link-inline">Create your account</button>
          </div>
        </section>
      </div>
    `;
  }

  function renderRegisterHtml() {
    return `
      <div class="auth-shell">
        <section class="auth-hero auth-hero-register">
          <div class="auth-brand-row">
            <span class="auth-brand-mark">₹</span>
            <div>
              <div class="auth-brand-name">FinanceHub</div>
              <div class="auth-brand-tag">Start tracking with a proper finance dashboard</div>
            </div>
          </div>

          <div class="auth-hero-copy">
            <div class="auth-hero-kicker">PERSONAL FINANCE, ORGANIZED</div>
            <h2 class="auth-hero-title">Create one account and keep your money records safe across sessions.</h2>
            <p class="auth-hero-text">Register once to manage recurring bills, savings goals, investments, profile details, and month-wise budgets from a single place.</p>
          </div>

          <div class="auth-hero-grid">
            <div class="auth-stat-card">
              <div class="auth-stat-label">Set Up</div>
              <div class="auth-stat-value">Under 1 Minute</div>
            </div>
            <div class="auth-stat-card">
              <div class="auth-stat-label">Recovery</div>
              <div class="auth-stat-value">Password Reset Ready</div>
            </div>
            <div class="auth-stat-card auth-stat-card-wide">
              <div class="auth-stat-label">What you get</div>
              <div class="auth-chip-row">
                <span class="auth-mini-chip">Dashboard</span>
                <span class="auth-mini-chip">EMI</span>
                <span class="auth-mini-chip">SIP</span>
                <span class="auth-mini-chip">Bills</span>
                <span class="auth-mini-chip">Profile</span>
                <span class="auth-mini-chip">Architecture</span>
              </div>
            </div>
          </div>
        </section>

        <section class="auth-card auth-card-rich">
          <div class="auth-card-head">
            <div class="auth-title">Create Account</div>
            <div class="auth-subtitle">Register with email and password to start your workspace.</div>
            <div id="auth-backend-status" class="auth-backend-status" aria-live="polite">Backend: Checking...</div>
            <div id="auth-offline-note" class="auth-backend-status is-offline hidden" aria-live="polite">Offline mode: your data is saved only in this browser.</div>
          </div>

          <form id="email-register-form">
            <div class="form-group">
              <label class="form-label" for="register-name">Full Name</label>
              <input id="register-name" type="text" class="form-control" placeholder="Your name" required />
            </div>
            <div class="form-group">
              <label class="form-label" for="register-email">Email</label>
              <input id="register-email" type="email" class="form-control" placeholder="you@example.com" required />
              <div id="register-email-hint" class="email-domain-hint hidden"></div>
            </div>
            <div class="form-group">
              <label class="form-label" for="register-password">Password</label>
              <div class="auth-password-row">
                <input id="register-password" type="password" class="form-control" placeholder="Min 8 chars, upper/lower, number, special" required />
                <button type="button" class="auth-password-toggle" data-target="register-password" aria-label="Show password">Show</button>
              </div>
              <div id="caps-register-password" class="caps-warning hidden">Caps Lock is ON</div>
              <div id="password-strength-wrap" class="password-strength-wrap">
                <div class="password-strength-header">
                  <span>Password strength</span>
                  <strong id="password-strength-label">Weak</strong>
                </div>
                <div class="password-strength-bar-bg">
                  <div id="password-strength-bar" class="password-strength-bar"></div>
                </div>
                <ul class="password-rules">
                  <li id="rule-length">At least 8 characters</li>
                  <li id="rule-upper">One uppercase letter</li>
                  <li id="rule-lower">One lowercase letter</li>
                  <li id="rule-number">One number</li>
                  <li id="rule-special">One special character</li>
                </ul>
              </div>
            </div>
            <div class="form-group">
              <label class="form-label" for="register-confirm-password">Confirm Password</label>
              <div class="auth-password-row">
                <input id="register-confirm-password" type="password" class="form-control" placeholder="Re-enter password" required />
                <button type="button" class="auth-password-toggle" data-target="register-confirm-password" aria-label="Show password">Show</button>
              </div>
              <div id="caps-register-confirm-password" class="caps-warning hidden">Caps Lock is ON</div>
            </div>
            <button id="register-submit-btn" type="submit" class="btn btn-primary auth-submit-btn" disabled>Register</button>
          </form>

          <div class="auth-note auth-note-strong">
            <span>Already have an account?</span>
            <button id="show-login" type="button" class="btn-link-inline">Log in</button>
          </div>
        </section>
      </div>
    `;
  }

  async function handleLoginSubmit(event) {
    event.preventDefault();
    const emailInput = document.getElementById('login-email');
    const passwordInput = document.getElementById('login-password');
    const submitBtn = document.getElementById('login-submit-btn');
    const email = (emailInput?.value || '').trim().toLowerCase();
    const password = passwordInput?.value || '';

    if (!isValidEmail(email)) {
      Helpers.toast('Please enter a valid email address.', 'error');
      return;
    }

    if (!password) {
      Helpers.toast('Please enter your password.', 'error');
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = 'Logging in...';

    try {
      const backendUp = await isBackendAvailable();

      if (backendUp) {
        // --- Backend login ---
        const data = await ApiService.login(email, password);
        storeSession({ userId: data.userId, email: data.email, name: data.name, loginAt: new Date().toISOString() });
        ApiService.setTokens(data.accessToken, data.refreshToken);
        Helpers.toast('Logged in successfully!', 'success');
        enterApp();
      } else {
        // --- Fallback: localStorage login ---
        const users = getUsers();
        const user = users.find(u => u.email === email);
        if (!user) {
          Helpers.toast('Backend is offline. Create an account in offline mode first.', 'warning');
          renderAuthScreen('register');
          return;
        }
        const passwordHash = await hashPassword(password);
        if (user.passwordHash !== passwordHash) {
          Helpers.toast('Invalid email or password.', 'error');
          submitBtn.disabled = false;
          submitBtn.textContent = 'Login';
          return;
        }
        storeSession({ email: user.email, name: user.name, loginAt: new Date().toISOString() });
        Helpers.toast('Logged in (offline mode).', 'success');
        enterApp();
      }
    } catch (error) {
      const msg = (error?.message || '').toLowerCase();
      const isCredError = msg.includes('invalid credentials') || msg.includes('401');
      Helpers.toast(isCredError ? 'Invalid email or password.' : 'Login failed. Please try again.', 'error');
      submitBtn.disabled = false;
      submitBtn.textContent = 'Login';
    }
  }

  async function handleRegisterSubmit(event) {
    event.preventDefault();

    const name = (document.getElementById('register-name')?.value || '').trim();
    const email = (document.getElementById('register-email')?.value || '').trim().toLowerCase();
    const password = document.getElementById('register-password')?.value || '';
    const confirmPassword = document.getElementById('register-confirm-password')?.value || '';
    const submitBtn = document.getElementById('register-submit-btn');

    if (!name) {
      Helpers.toast('Please enter your name.', 'error');
      return;
    }

    if (!isValidEmail(email)) {
      Helpers.toast('Please enter a valid email address.', 'error');
      return;
    }

    if (!isValidPassword(password)) {
      Helpers.toast('Use a stronger password with upper/lower, number, and special character.', 'error');
      return;
    }

    if (password !== confirmPassword) {
      Helpers.toast('Passwords do not match.', 'error');
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = 'Registering...';

    try {
      const backendUp = await isBackendAvailable();

      if (backendUp) {
        // --- Backend register ---
        const data = await ApiService.register(email, name, password);
        storeSession({ userId: data.userId, email: data.email, name: data.name, loginAt: new Date().toISOString() });
        ApiService.setTokens(data.accessToken, data.refreshToken);
        Helpers.toast('Registration successful! Logged in.', 'success');
        enterApp();
      } else {
        // --- Fallback: localStorage register ---
        const users = getUsers();
        if (users.some(u => u.email === email)) {
          Helpers.toast('Account already exists. Please login.', 'warning');
          renderAuthScreen('login');
          return;
        }
        const passwordHash = await hashPassword(password);
        users.push({ id: Helpers.uid(), name, email, passwordHash, createdAt: new Date().toISOString() });
        saveUsers(users);
        storeSession({ email, name, loginAt: new Date().toISOString() });
        Helpers.toast('Registered successfully (offline mode)! Logged in.', 'success');
        enterApp();
      }
    } catch (error) {
      if ((error.message || '').includes('already')) {
        Helpers.toast('Account already exists. Please login.', 'warning');
        renderAuthScreen('login');
      } else {
        Helpers.toast(error.message || 'Registration failed', 'error');
      }
      submitBtn.disabled = false;
      submitBtn.textContent = 'Register';
    }
  }

  function getUsers() {
    try { return JSON.parse(localStorage.getItem(SYS_PFX + USERS_KEY)) || []; } catch { return []; }
  }

  function saveUsers(users) {
    localStorage.setItem(SYS_PFX + USERS_KEY, JSON.stringify(users));
  }

  function setupPasswordToggles() {
    document.querySelectorAll('.auth-password-toggle').forEach(btn => {
      btn.addEventListener('click', () => {
        const targetId = btn.dataset.target;
        const input = document.getElementById(targetId);
        if (!input) return;
        const show = input.type === 'password';
        input.type = show ? 'text' : 'password';
        btn.textContent = show ? 'Hide' : 'Show';
      });
    });
  }

  function setupPasswordStrengthIndicator() {
    const input = document.getElementById('register-password');
    const confirmInput = document.getElementById('register-confirm-password');
    const submitButton = document.getElementById('register-submit-btn');
    if (!input) return;

    const updateStrength = () => {
      const status = getPasswordStatus(input.value || '');
      const confirmOk = !!confirmInput && confirmInput.value === input.value && confirmInput.value.length > 0;
      const bar = document.getElementById('password-strength-bar');
      const label = document.getElementById('password-strength-label');

      if (bar) {
        bar.style.width = `${status.score * 20}%`;
        bar.className = `password-strength-bar ${status.level}`;
      }

      if (label) {
        label.textContent = status.level.charAt(0).toUpperCase() + status.level.slice(1);
        label.className = `password-strength-label ${status.level}`;
      }

      setRuleState('rule-length', status.rules.length);
      setRuleState('rule-upper', status.rules.upper);
      setRuleState('rule-lower', status.rules.lower);
      setRuleState('rule-number', status.rules.number);
      setRuleState('rule-special', status.rules.special);

      if (submitButton) {
        submitButton.disabled = !(status.score === 5 && confirmOk);
      }
    };

    input.addEventListener('input', updateStrength);
    confirmInput?.addEventListener('input', updateStrength);
    updateStrength();
  }

  function setupLoginFormValidation() {
    const emailInput = document.getElementById('login-email');
    const passwordInput = document.getElementById('login-password');
    const submitButton = document.getElementById('login-submit-btn');
    if (!emailInput || !passwordInput || !submitButton) return;

    const update = () => {
      const email = (emailInput.value || '').trim().toLowerCase();
      const password = passwordInput.value || '';
      submitButton.disabled = !(isValidEmail(email) && password.length > 0);
    };

    emailInput.addEventListener('input', update);
    passwordInput.addEventListener('input', update);
    setupEmailDomainHint('login-email', 'login-email-hint');
    update();
  }

  function setupEmailDomainHint(inputId, hintId) {
    const input = document.getElementById(inputId);
    const hint = document.getElementById(hintId);
    if (!input || !hint) return;
    input.addEventListener('input', () => {
      const suggestion = getEmailDomainSuggestion((input.value || '').trim().toLowerCase());
      if (suggestion) {
        hint.textContent = 'Did you mean @' + suggestion + '?';
        hint.classList.remove('hidden');
        input.classList.add('input-error');
      } else {
        hint.textContent = '';
        hint.classList.add('hidden');
        input.classList.remove('input-error');
      }
    });
  }

  function getEmailDomainSuggestion(email) {
    const atIdx = email.lastIndexOf('@');
    if (atIdx < 1) return null;
    const domain = email.slice(atIdx + 1);
    if (!domain || domain.length < 4) return null;
    const known = [
      'gmail.com', 'yahoo.com', 'outlook.com', 'hotmail.com', 'icloud.com',
      'live.com', 'rediffmail.com', 'ymail.com', 'protonmail.com', 'zoho.com',
    ];
    if (known.includes(domain)) return null;
    let best = null, bestDist = Infinity;
    for (const candidate of known) {
      const d = emailDomainDistance(domain, candidate);
      if (d < bestDist) { bestDist = d; best = candidate; }
    }
    return bestDist <= 2 ? best : null;
  }

  function emailDomainDistance(a, b) {
    const m = a.length, n = b.length;
    if (Math.abs(m - n) > 3) return Infinity;
    const dp = Array.from({ length: m + 1 }, (_, i) =>
      Array.from({ length: n + 1 }, (_, j) => i || j)
    );
    for (let i = 1; i <= m; i++) {
      for (let j = 1; j <= n; j++) {
        dp[i][j] = a[i - 1] === b[j - 1]
          ? dp[i - 1][j - 1]
          : 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
      }
    }
    return dp[m][n];
  }

  function setupCapsLockWarnings(inputIds) {
    inputIds.forEach(id => {
      const input = document.getElementById(id);
      const warning = document.getElementById(`caps-${id}`);
      if (!input || !warning) return;

      const update = event => {
        const isOn = !!event.getModifierState && event.getModifierState('CapsLock');
        warning.classList.toggle('hidden', !isOn);
      };

      input.addEventListener('keydown', update);
      input.addEventListener('keyup', update);
      input.addEventListener('blur', () => warning.classList.add('hidden'));
    });
  }

  function getPasswordStatus(password) {
    const rules = {
      length: password.length >= 8,
      upper: /[A-Z]/.test(password),
      lower: /[a-z]/.test(password),
      number: /\d/.test(password),
      special: /[^A-Za-z0-9]/.test(password),
    };

    const score = Object.values(rules).filter(Boolean).length;
    let level = 'weak';
    if (score >= 5) level = 'strong';
    else if (score >= 3) level = 'medium';

    return { rules, score, level };
  }

  function setRuleState(id, isValid) {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.toggle('valid', !!isValid);
  }

  async function hashPassword(value) {
    const bytes = new TextEncoder().encode(value);
    const hashBuffer = await crypto.subtle.digest('SHA-256', bytes);
    return Array.from(new Uint8Array(hashBuffer)).map(b => b.toString(16).padStart(2, '0')).join('');
  }

  function isValidPassword(password) {
    if (typeof password !== 'string') return false;
    const strongPassword = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;
    return strongPassword.test(password);
  }

  function setupLogout() {
    const button = document.getElementById('profile-menu-logout');
    button?.addEventListener('click', logout);
  }

  function setupProfileMenu() {
    const wrap = document.getElementById('profile-menu-wrap');
    const trigger = document.getElementById('profile-menu-trigger');
    const dropdown = document.getElementById('profile-menu-dropdown');
    const profileBtn = document.getElementById('profile-menu-my-profile');
    const aboutBtn = document.getElementById('profile-menu-about');
    const aboutClose = document.getElementById('about-modal-close');
    const aboutOk = document.getElementById('about-modal-ok');
    const aboutOpenProfile = document.getElementById('about-open-profile');
    const aboutModal = document.getElementById('about-modal');
    if (!wrap || !trigger || !dropdown) return;

    trigger.addEventListener('click', () => {
      const isOpen = !dropdown.classList.contains('hidden');
      dropdown.classList.toggle('hidden', isOpen);
      trigger.setAttribute('aria-expanded', isOpen ? 'false' : 'true');
    });

    profileBtn?.addEventListener('click', () => {
      dropdown.classList.add('hidden');
      trigger.setAttribute('aria-expanded', 'false');
      loadModule('profile');
    });

    aboutBtn?.addEventListener('click', async () => {
      dropdown.classList.add('hidden');
      trigger.setAttribute('aria-expanded', 'false');
      await openAboutModal();
    });

    aboutClose?.addEventListener('click', closeAboutModal);
    aboutOk?.addEventListener('click', closeAboutModal);
    aboutOpenProfile?.addEventListener('click', () => {
      closeAboutModal();
      loadModule('profile');
    });
    aboutModal?.addEventListener('click', e => {
      if (e.target === aboutModal) closeAboutModal();
    });

    document.addEventListener('click', e => {
      if (dropdown.classList.contains('hidden')) return;
      if (wrap.contains(e.target)) return;
      dropdown.classList.add('hidden');
      trigger.setAttribute('aria-expanded', 'false');
    });
  }

  async function openAboutModal() {
    const modal = document.getElementById('about-modal');
    const emailEl = document.getElementById('about-user-email');
    const nameEl = document.getElementById('about-user-name');
    const versionEl = document.getElementById('about-app-version');
    const session = getSession();
    if (!modal || !emailEl || !nameEl || !versionEl) return;

    emailEl.textContent = session?.email || '-';
    nameEl.textContent = session?.name || '-';
    versionEl.textContent = await resolveAppVersion();
    modal.classList.remove('hidden');
  }

  function closeAboutModal() {
    document.getElementById('about-modal')?.classList.add('hidden');
  }

  function logout() {
    stopBackendStatusPolling();
    clearSession();
    try { ApiService.clearTokens(); } catch(e) {}
    Storage.setUser(null);
    const profileWrap = document.getElementById('profile-menu-wrap');
    const dropdown = document.getElementById('profile-menu-dropdown');
    profileWrap?.classList.add('hidden');
    dropdown?.classList.add('hidden');
    document.getElementById('sync-status')?.classList.add('hidden');
    closeAboutModal();
    Helpers.toast('Logged out.', 'warning');
    renderAuthScreen('login');
  }

  function setupSyncStatusUi() {
    const syncEl = document.getElementById('sync-status');
    if (!syncEl) return;

    const session = getSession();
    if (!session) {
      syncEl.classList.add('hidden');
      return;
    }

    syncEl.classList.remove('hidden');
    updateSyncStatusUi(Storage.getSyncState ? Storage.getSyncState() : { state: 'idle', label: 'Sync idle' });

    if (syncStatusListenerAttached) return;
    window.addEventListener('pfh:sync-status', event => {
      updateSyncStatusUi(event.detail || { state: 'idle', label: 'Sync idle' });
    });
    syncStatusListenerAttached = true;
  }

  function updateSyncStatusUi(detail) {
    const syncEl = document.getElementById('sync-status');
    if (!syncEl) return;

    const state = detail?.state || 'idle';
    const label = detail?.label || 'Sync idle';
    syncEl.textContent = label;
    syncEl.classList.remove('sync-idle', 'sync-loading', 'sync-syncing', 'sync-synced', 'sync-pending', 'sync-offline');
    syncEl.classList.add(`sync-${state}`);
  }

  function updateSessionUi() {
    const user = getSession();
    const profileWrap = document.getElementById('profile-menu-wrap');
    const profileName = document.getElementById('profile-menu-name');
    const profileAvatar = document.getElementById('profile-menu-avatar');
    const profileMetaName = document.getElementById('profile-menu-meta-name');
    const profileMetaEmail = document.getElementById('profile-menu-meta-email');
    if (!user || !profileWrap || !profileName || !profileAvatar) return;

    const displayName = (user.name || user.email || 'My Profile').trim();
    const profile = Storage.get('user_profile', {}) || {};
    const avatarDataUrl = profile.avatarDataUrl || '';

    profileName.textContent = displayName;
    if (avatarDataUrl) {
      profileAvatar.innerHTML = `<img src="${avatarDataUrl}" alt="Profile" />`;
    } else {
      const fallback = displayName.charAt(0).toUpperCase();
      profileAvatar.textContent = fallback || '👤';
    }

    if (profileMetaName) profileMetaName.textContent = displayName;
    if (profileMetaEmail) profileMetaEmail.textContent = user.email || '-';

    profileWrap.classList.remove('hidden');
  }

  function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  }

  function setCurrentDate() {
    const el = document.getElementById('current-date');
    if (el) {
      el.textContent = new Date().toLocaleDateString('en-IN', { weekday:'short', day:'2-digit', month:'short', year:'numeric' });
    }
  }

  function getRouteFromHash() {
    const hash = window.location.hash.replace('#', '');
    return MODULE_MAP[hash] ? hash : null;
  }

  function loadModule(name) {
    if (!MODULE_MAP[name]) return;
    if (hasLoadedModuleOnce && !isNavigatingBack && name !== currentModule) {
      navHistory.push(currentModule);
    }
    hasLoadedModuleOnce = true;
    currentModule = name;
    updateBackButton();

    // Update nav active state
    document.querySelectorAll('.nav-item').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.module === name);
    });

    // Update page title
    document.getElementById('page-title').textContent = MODULE_MAP[name].label;

    // Update hash
    window.location.hash = name;

    // Tag container with current module for CSS theming
    const container = document.getElementById('module-container');
    if (container) container.setAttribute('data-module', name);

    // Render the module
    MODULE_MAP[name].module.render();
    normalizeModuleButtons();

    // Close mobile sidebar
    const sidebar = document.getElementById('sidebar');
    if (sidebar.classList.contains('mobile-open')) {
      sidebar.classList.remove('mobile-open');
    }
  }

  function updateBackButton() {
    const backBtn = document.getElementById('back-btn');
    if (backBtn) backBtn.classList.toggle('hidden', navHistory.length === 0);
  }

  function goBack() {
    const prev = navHistory.pop();
    if (!prev) return;
    isNavigatingBack = true;
    loadModule(prev);
    isNavigatingBack = false;
    updateBackButton();
  }

  function setupNav() {
    document.querySelectorAll('.nav-item').forEach(btn => {
      btn.addEventListener('click', () => loadModule(btn.dataset.module));
    });

    document.getElementById('back-btn')?.addEventListener('click', goBack);

    window.addEventListener('hashchange', () => {
      const route = getRouteFromHash();
      if (route && route !== currentModule) loadModule(route);
    });
  }

  function setupThemeToggle() {
    const btn = document.getElementById('theme-toggle');
    if (!btn) return;

    const applyTheme = theme => {
      document.documentElement.setAttribute('data-theme', theme);
      btn.textContent = theme === 'dark' ? '☀️' : '🌙';
      btn.title = theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode';
      if (window.Chart) {
        Chart.defaults.color = theme === 'dark' ? '#94a3b8' : '#666';
        Chart.defaults.borderColor = theme === 'dark' ? 'rgba(148,163,184,0.15)' : 'rgba(0,0,0,0.1)';
      }
    };

    applyTheme(document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light');

    btn.addEventListener('click', () => {
      const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      localStorage.setItem(SYS_PFX + 'theme', next);
      applyTheme(next);
      // Re-render the active module so charts pick up the new palette
      MODULE_MAP[currentModule]?.module.render();
      normalizeModuleButtons();
    });
  }

  function setupSidebar() {
    const sidebar  = document.getElementById('sidebar');
    const main     = document.getElementById('main-content');
    const toggleBtn = document.getElementById('toggle-sidebar');
    const pinBtn = document.getElementById('pin-sidebar');
    const mobileBtn = document.getElementById('mobile-menu-btn');
    if (!sidebar || !main || !toggleBtn || !pinBtn || !mobileBtn) return;

    const readSidebarPrefs = () => {
      try {
        const parsed = JSON.parse(localStorage.getItem(SYS_PFX + SIDEBAR_PREFS_KEY));
        return {
          collapsed: !!parsed?.collapsed,
          pinned: parsed?.pinned !== false,
        };
      } catch {
        return { collapsed: false, pinned: true };
      }
    };

    const saveSidebarPrefs = prefs => {
      localStorage.setItem(SYS_PFX + SIDEBAR_PREFS_KEY, JSON.stringify(prefs));
    };

    const prefs = readSidebarPrefs();
    let collapsed = prefs.collapsed;
    let pinned = prefs.pinned;

    const applySidebarState = () => {
      sidebar.classList.toggle('collapsed', collapsed);
      main.classList.toggle('sidebar-collapsed', collapsed);
      toggleBtn.textContent = collapsed ? '→' : '←';
      toggleBtn.title = collapsed ? 'Expand sidebar' : 'Collapse sidebar';
      toggleBtn.disabled = pinned;
      toggleBtn.setAttribute('aria-disabled', pinned ? 'true' : 'false');
      pinBtn.textContent = pinned ? '📌' : '📍';
      pinBtn.title = pinned ? 'Unpin sidebar' : 'Pin sidebar';
      sidebar.classList.toggle('sidebar-locked', pinned);
    };

    applySidebarState();
    saveSidebarPrefs({ collapsed, pinned });

    toggleBtn.addEventListener('click', () => {
      if (pinned) {
        Helpers.toast('Sidebar is pinned. Unpin to change.', 'warning');
        return;
      }
      collapsed = !collapsed;
      applySidebarState();
      saveSidebarPrefs({ collapsed, pinned });
    });

    pinBtn.addEventListener('click', () => {
      pinned = !pinned;
      applySidebarState();
      saveSidebarPrefs({ collapsed, pinned });
      Helpers.toast(pinned ? 'Sidebar pinned.' : 'Sidebar unpinned. You can move it now.', 'success');
    });

    mobileBtn.addEventListener('click', () => {
      sidebar.classList.toggle('mobile-open');
    });

    // Close sidebar when clicking outside on mobile
    document.addEventListener('click', e => {
      if (window.innerWidth <= 768 &&
          !sidebar.contains(e.target) &&
          !mobileBtn.contains(e.target)) {
        sidebar.classList.remove('mobile-open');
      }
    });
  }

  return {
    init,
    renderAuthScreen,
    setupPasswordToggles,
    setupCapsLockWarnings,
    isValidPassword,
  };
})();

document.addEventListener('DOMContentLoaded', () => App.init());
