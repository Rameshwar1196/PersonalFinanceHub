/**
 * Savings Goal Tracker Module
 */
const SavingsModule = (() => {
  const GOAL_ICON_KEYWORDS = {
    home: '🏠',
    house: '🏠',
    flat: '🏠',
    apartment: '🏠',
    property: '🏠',
    car: '🚗',
    cars: '🚗',
    bike: '🏍️',
    bikes: '🏍️',
    scooter: '🛵',
    scooty: '🛵',
    travel: '✈️',
    trip: '✈️',
    vacation: '🏖️',
    holiday: '🏖️',
    wedding: '💍',
    marriage: '💍',
    gift: '🎁',
    education: '🎓',
    study: '🎓',
    school: '🎓',
    college: '🎓',
    emergency: '🛟',
    medical: '🏥',
    health: '🏥',
    retirement: '🌴',
    business: '💼',
    laptop: '💻',
    phone: '📱',
    mobile: '📱',
    gold: '🪙',
    baby: '👶',
    family: '👨‍👩‍👧‍👦',
  };
  const collapsedGoalIds = new Set();
  let selectedGoalId = null;

  function getGoals() {
    return Storage.get('savings_goals', []);
  }

  function saveGoals(list) {
    Storage.set('savings_goals', list);
  }

  function render() {
    const container = document.getElementById('module-container');
    container.innerHTML = `
      <div class="section-header">
        <h2 class="section-title">🎯 Savings Goals</h2>
        <button class="btn btn-primary" id="sg-add-btn">+ New Goal</button>
      </div>

      <div id="sg-planner-summary" class="stats-grid" style="margin-bottom:16px;"></div>

      <div id="sg-goals-grid" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:20px;"></div>

      <!-- Add/Edit Modal -->
      <div id="sg-modal" class="modal-overlay" style="display:none;">
        <div class="modal">
          <div class="modal-header">
            <h3 class="modal-title" id="sg-modal-title">New Savings Goal</h3>
            <button class="modal-close" id="sg-modal-close">✕</button>
          </div>
          <div class="form-group">
            <label class="form-label">Goal Name</label>
            <input type="text" id="sg-name" class="form-control" placeholder="e.g. Buy a Car, Emergency Fund…" />
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label">Target Amount (₹)</label>
              <input type="number" id="sg-target" class="form-control" placeholder="0" min="1" />
            </div>
            <div class="form-group">
              <label class="form-label">Current Savings (₹)</label>
              <input type="number" id="sg-current" class="form-control" placeholder="0" min="0" />
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label">Target Date</label>
              <input type="date" id="sg-deadline" class="form-control" min="1000-01-01" max="9999-12-31" />
            </div>
            <div class="form-group">
              <label class="form-label">Planned Monthly Saving (₹)</label>
              <input type="number" id="sg-monthly-plan" class="form-control" placeholder="0" min="0" />
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label">Icon / Emoji</label>
              <div style="display:flex;gap:10px;align-items:center;">
                <input type="text" id="sg-icon" class="form-control" placeholder="Type home, car, bike, wedding… or paste an emoji" maxlength="30" />
                <div id="sg-icon-preview" style="width:52px;height:46px;border:1.5px solid var(--clr-border);border-radius:var(--radius-sm);display:flex;align-items:center;justify-content:center;font-size:24px;background:var(--clr-surface-alt);flex-shrink:0;">🎯</div>
              </div>
              <div style="font-size:12px;color:var(--clr-text-muted);margin-top:6px;">Examples: home → 🏠, car → 🚗, bikes → 🏍️, wedding → 💍</div>
              <div id="sg-icon-suggestions" style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px;"></div>
            </div>
          </div>
          <div style="display:flex;gap:12px;justify-content:flex-end;margin-top:8px;">
            <button class="btn btn-outline" id="sg-cancel-btn">Cancel</button>
            <button class="btn btn-primary" id="sg-save-btn">Save Goal</button>
          </div>
        </div>
      </div>

      <!-- Add Savings Modal -->
      <div id="sg-deposit-modal" class="modal-overlay" style="display:none;">
        <div class="modal">
          <div class="modal-header">
            <h3 class="modal-title">Add Savings</h3>
            <button class="modal-close" id="sg-deposit-close">✕</button>
          </div>
          <div class="form-group">
            <label class="form-label">Amount to Add (₹)</label>
            <input type="number" id="sg-deposit-amount" class="form-control" placeholder="0" min="1" />
          </div>
          <input type="hidden" id="sg-deposit-id" />
          <div style="display:flex;gap:12px;justify-content:flex-end;margin-top:8px;">
            <button class="btn btn-outline" id="sg-deposit-cancel">Cancel</button>
            <button class="btn btn-success" id="sg-deposit-save">Add Savings</button>
          </div>
        </div>
      </div>
    `;

    document.getElementById('sg-add-btn').addEventListener('click', () => openModal());
    document.getElementById('sg-modal-close').addEventListener('click', closeModal);
    document.getElementById('sg-cancel-btn').addEventListener('click', closeModal);
    document.getElementById('sg-save-btn').addEventListener('click', saveGoal);
    document.getElementById('sg-deposit-close').addEventListener('click', closeDepositModal);
    document.getElementById('sg-deposit-cancel').addEventListener('click', closeDepositModal);
    document.getElementById('sg-deposit-save').addEventListener('click', addDeposit);
    bindIconAutocomplete();
    Helpers.enforceDateInput('sg-deadline');

    document.getElementById('sg-goals-grid').addEventListener('click', e => {
      if (e.target.closest('button, a, input, select, label')) return;
      const card = e.target.closest('.sg-goal-card');
      if (!card) return;
      selectedGoalId = selectedGoalId === card.dataset.goalId ? null : card.dataset.goalId;
      renderGoals();
    });

    renderGoals();
  }

  function openModal(goal = null) {
    document.getElementById('sg-modal-title').textContent = goal ? 'Edit Goal' : 'New Savings Goal';
    document.getElementById('sg-name').value    = goal?.name    || '';
    document.getElementById('sg-target').value  = goal?.target  || '';
    document.getElementById('sg-current').value = goal?.current || '';
    document.getElementById('sg-deadline').value = goal?.deadline || '';
    document.getElementById('sg-monthly-plan').value = goal?.monthlyPlan || '';
    document.getElementById('sg-icon').value    = goal?.icon    || '🎯';
    document.getElementById('sg-save-btn').dataset.editId = goal?.id || '';
    document.getElementById('sg-modal').style.display = 'flex';
    updateGoalIconUi();
  }

  function bindIconAutocomplete() {
    const iconInput = document.getElementById('sg-icon');
    const nameInput = document.getElementById('sg-name');
    const suggestionsEl = document.getElementById('sg-icon-suggestions');
    if (!iconInput || !nameInput) return;

    const sync = () => updateGoalIconUi();

    iconInput.addEventListener('input', sync);
    nameInput.addEventListener('input', sync);
    iconInput.addEventListener('blur', () => {
      const resolved = resolveGoalIcon(iconInput.value, nameInput.value, iconInput.value.trim() || '🎯');
      iconInput.value = resolved;
      updateGoalIconUi();
    });

    iconInput.addEventListener('keydown', e => {
      if (e.key !== 'Enter') return;
      const resolved = resolveGoalIcon(iconInput.value, nameInput.value, iconInput.value.trim() || '🎯');
      iconInput.value = resolved;
      updateGoalIconUi();
    });

    suggestionsEl.addEventListener('click', e => {
      const btn = e.target.closest('[data-emoji]');
      if (!btn) return;
      iconInput.value = btn.dataset.emoji || '🎯';
      updateGoalIconUi();
      iconInput.focus();
    });

    updateGoalIconUi();
  }

  function updateGoalIconUi() {
    const iconInput = document.getElementById('sg-icon');
    const nameInput = document.getElementById('sg-name');
    const previewEl = document.getElementById('sg-icon-preview');
    const suggestionsEl = document.getElementById('sg-icon-suggestions');
    if (!iconInput || !nameInput || !previewEl || !suggestionsEl) return;

    const previewIcon = resolveGoalIcon(iconInput.value, nameInput.value, '🎯');
    previewEl.textContent = previewIcon;

    const suggestions = getGoalIconSuggestions(iconInput.value, nameInput.value);
    suggestionsEl.innerHTML = suggestions.map(item => `
      <button type="button" class="btn btn-outline btn-sm" data-emoji="${item.emoji}" data-keyword="${escHtml(item.keyword)}" title="${escHtml(item.label)}" style="padding:6px 10px;gap:8px;">
        <span style="font-size:18px;line-height:1;">${item.emoji}</span>
        <span>${escHtml(item.keyword)}</span>
      </button>`).join('');
  }

  function closeModal() {
    document.getElementById('sg-modal').style.display = 'none';
  }

  function saveGoal() {
    const name     = document.getElementById('sg-name').value.trim();
    const target   = parseFloat(document.getElementById('sg-target').value);
    const current  = parseFloat(document.getElementById('sg-current').value) || 0;
    const deadline = document.getElementById('sg-deadline').value;
    const monthlyPlan = Math.max(0, parseFloat(document.getElementById('sg-monthly-plan').value) || 0);
    const iconInput = document.getElementById('sg-icon').value.trim();
    const icon     = resolveGoalIcon(iconInput, name, '🎯');
    const editId   = document.getElementById('sg-save-btn').dataset.editId;

    if (!name || isNaN(target) || target <= 0) {
      Helpers.toast('Please fill all required fields.', 'error');
      return;
    }

    if (deadline && !Helpers.isValidISODate(deadline)) {
      Helpers.toast('Enter a valid target date. Year must be exactly 4 digits.', 'error');
      return;
    }

    let goals = getGoals();

    if (editId) {
      goals = goals.map(g => g.id === editId ? { ...g, name, target, current, deadline, monthlyPlan, icon } : g);
      Helpers.toast('Goal updated!', 'success');
    } else {
      goals.push({ id: Helpers.uid(), name, target, current, deadline, monthlyPlan, icon, createdAt: Helpers.todayISO() });
      Helpers.toast('Goal created!', 'success');
    }

    saveGoals(goals);
    closeModal();
    renderGoals();
  }

  function resolveGoalIcon(rawInput, goalName, fallback = '🎯') {
    const directMatch = getMappedGoalIcon(rawInput);
    if (directMatch) return directMatch;

    const nameMatch = getMappedGoalIcon(goalName);
    if (nameMatch) return nameMatch;

    const raw = String(rawInput || '').trim();
    return raw || fallback;
  }

  function getGoalIconSuggestions(rawInput, goalName) {
    const phrases = [rawInput, goalName]
      .map(value => normalizeGoalIconKeyword(value))
      .filter(Boolean);
    const tokens = new Set(phrases.flatMap(value => value.split(/\s+/).filter(Boolean)));
    const suggestions = [];
    const seen = new Set();

    tokens.forEach(token => {
      Object.entries(GOAL_ICON_KEYWORDS).forEach(([keyword, emoji]) => {
        if (seen.has(emoji)) return;
        const singularToken = token.endsWith('s') ? token.slice(0, -1) : token;
        if (keyword.includes(token) || keyword.includes(singularToken) || token.includes(keyword)) {
          suggestions.push({ emoji, keyword, label: `${keyword} → ${emoji}` });
          seen.add(emoji);
        }
      });
    });

    const defaults = [
      ['home', '🏠'],
      ['car', '🚗'],
      ['bike', '🏍️'],
      ['travel', '✈️'],
      ['wedding', '💍'],
      ['emergency', '🛟'],
    ];

    defaults.forEach(([keyword, emoji]) => {
      if (seen.has(emoji)) return;
      suggestions.push({ emoji, keyword, label: `${keyword} → ${emoji}` });
      seen.add(emoji);
    });

    return suggestions.slice(0, 6);
  }

  function getMappedGoalIcon(value) {
    const raw = String(value || '').trim();
    if (!raw) return '';

    const normalized = normalizeGoalIconKeyword(raw);
    if (GOAL_ICON_KEYWORDS[normalized]) return GOAL_ICON_KEYWORDS[normalized];

    const words = normalized.split(/\s+/).filter(Boolean);
    for (const word of words) {
      if (GOAL_ICON_KEYWORDS[word]) return GOAL_ICON_KEYWORDS[word];
      const singular = word.endsWith('s') ? word.slice(0, -1) : word;
      if (GOAL_ICON_KEYWORDS[singular]) return GOAL_ICON_KEYWORDS[singular];
    }

    return '';
  }

  function normalizeGoalIconKeyword(value) {
    return String(value || '')
      .toLowerCase()
      .replace(/[^a-z\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function openDepositModal(id) {
    document.getElementById('sg-deposit-id').value = id;
    document.getElementById('sg-deposit-amount').value = '';
    document.getElementById('sg-deposit-modal').style.display = 'flex';
  }

  function closeDepositModal() {
    document.getElementById('sg-deposit-modal').style.display = 'none';
  }

  function addDeposit() {
    const id     = document.getElementById('sg-deposit-id').value;
    const amount = parseFloat(document.getElementById('sg-deposit-amount').value);
    if (isNaN(amount) || amount <= 0) {
      Helpers.toast('Enter a valid amount.', 'error');
      return;
    }
    let goalLabel = 'Savings Goal';
    let goals = getGoals();
    goals = goals.map(g => {
      if (g.id !== id) return g;
      goalLabel = g.name || 'Savings Goal';
      return { ...g, current: Math.min(g.target, (g.current || 0) + amount) };
    });
    saveGoals(goals);
    if (amount > 0 && typeof ExpensesModule !== 'undefined' && typeof ExpensesModule.logAutoExpense === 'function') {
      ExpensesModule.logAutoExpense(`${goalLabel} – Savings`, amount, 'savings', Helpers.todayISO());
    }
    Helpers.toast('Savings added! 🎉', 'success');
    closeDepositModal();
    renderGoals();
  }

  function renderGoals() {
    const goals = getGoals();
    const grid  = document.getElementById('sg-goals-grid');
    renderPlannerSummary(goals);

    if (!goals.length) {
      grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1;"><span class="empty-state-icon">🎯</span><p class="empty-state-text">No savings goals yet. Create your first one!</p></div>`;
      return;
    }

    grid.innerHTML = goals.map(g => {
      const isCollapsed = collapsedGoalIds.has(g.id);
      const pct      = Helpers.percent(g.current, g.target);
      const color    = Helpers.clampColor(pct);
      const achieved = g.current >= g.target;
      const remaining = Math.max(0, (g.target || 0) - (g.current || 0));
      const daysLeft = g.deadline ? Math.ceil((new Date(g.deadline + 'T00:00:00') - new Date()) / 86400000) : null;
      const requiredMonthly = !achieved && daysLeft && daysLeft > 0 ? Math.ceil(remaining / (daysLeft / 30)) : null;
      const requiredWeekly = requiredMonthly ? Math.ceil(requiredMonthly / 4.33) : null;
      const requiredDaily = requiredMonthly ? Math.ceil(requiredMonthly / 30) : null;
      const monthlyPlan = Math.max(0, g.monthlyPlan || 0);
      const onTrack = requiredMonthly && monthlyPlan ? monthlyPlan >= requiredMonthly : null;
      const monthsToGoalAtPlan = !achieved && !g.deadline && monthlyPlan > 0 ? Math.ceil(remaining / monthlyPlan) : null;
      const etaAtPlan = monthsToGoalAtPlan ? addMonthsLabel(monthsToGoalAtPlan) : '';

      return `
        <div class="card sg-goal-card ${selectedGoalId === g.id ? 'is-selected' : ''}" data-goal-id="${g.id}" style="position:relative;" title="${selectedGoalId === g.id ? 'Click to hide goal actions' : 'Click to select this goal and show actions'}">
          ${achieved ? '<div style="position:absolute;top:12px;right:12px;font-size:22px;">🏆</div>' : ''}
          <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:10px;margin-bottom:12px;">
            <div style="display:flex;align-items:center;gap:10px;">
            <span style="font-size:32px;">${g.icon}</span>
            <div>
              <div style="font-size:16px;font-weight:700;">${escHtml(g.name)}</div>
              ${g.deadline ? `<div style="font-size:12px;color:var(--clr-text-muted);">Target: ${Helpers.formatDate(g.deadline)}</div>` : ''}
            </div>
            </div>
            <button class="btn btn-outline btn-sm sg-toggle-btn" title="${isCollapsed ? 'Show full goal details and insights' : 'Hide goal details to keep the list compact'}" onclick="SavingsModule._toggleCollapse('${g.id}')">${isCollapsed ? 'Show more' : 'Show less'}</button>
          </div>

          <div class="sg-card-collapsible ${isCollapsed ? 'is-collapsed' : ''}">
          <div style="display:flex;justify-content:space-between;font-size:13px;color:var(--clr-text-muted);margin-bottom:6px;">
            <span>Saved: <strong style="color:var(--clr-text);">${Helpers.formatINR(g.current)}</strong></span>
            <span>Goal: <strong style="color:var(--clr-text);">${Helpers.formatINR(g.target)}</strong></span>
          </div>

          <div style="display:flex;justify-content:space-between;font-size:13px;color:var(--clr-text-muted);margin-bottom:10px;">
            <span>Need to Save: <strong style="color:var(--clr-primary);">${Helpers.formatINR(remaining)}</strong></span>
            <span>Plan/Month: <strong style="color:var(--clr-text);">${monthlyPlan ? Helpers.formatINR(monthlyPlan) : 'Not set'}</strong></span>
          </div>

          <div class="progress-bar-wrap" style="margin-bottom:8px;">
            <div class="progress-bar ${color}" style="width:${pct}%"></div>
          </div>

          <div style="display:flex;justify-content:space-between;font-size:12px;color:var(--clr-text-muted);margin-bottom:12px;">
            <span>${pct}% complete</span>
            ${daysLeft !== null ? `<span>${daysLeft > 0 ? daysLeft + ' days left' : 'Deadline passed'}</span>` : ''}
          </div>

          ${requiredMonthly ? `
            <div style="font-size:13px;background:var(--clr-surface-alt);padding:10px 12px;border-radius:var(--radius-sm);margin-bottom:12px;color:var(--clr-primary);font-weight:600;">
              Save ~${Helpers.formatINR(requiredMonthly)}/month (${Helpers.formatINR(requiredWeekly)}/week, ${Helpers.formatINR(requiredDaily)}/day) to reach on time.
            </div>
          ` : ''}

          ${onTrack === true ? `<div class="badge badge-success" style="margin-bottom:12px;">On track: Your monthly plan can meet this goal.</div>` : ''}
          ${onTrack === false ? `<div class="badge badge-warning" style="margin-bottom:12px;">Behind plan: Increase monthly saving by ${Helpers.formatINR(requiredMonthly - monthlyPlan)}.</div>` : ''}
          ${monthsToGoalAtPlan ? `<div style="font-size:13px;background:var(--clr-surface-alt);padding:10px 12px;border-radius:var(--radius-sm);margin-bottom:12px;color:var(--clr-text-muted);">At your current monthly plan, you can reach this goal in ~${monthsToGoalAtPlan} months (${etaAtPlan}).</div>` : ''}
          </div>

          <div class="sg-card-actions">
            ${!achieved ? `<button class="btn btn-success btn-sm" title="Record money saved towards this goal" onclick="SavingsModule._addSavings('${g.id}')">+ Add Savings</button>` : '<span class="badge badge-success">✅ Achieved!</span>'}
            <button class="btn btn-outline btn-sm" title="Edit goal name, target, or deadline" onclick="SavingsModule._edit('${g.id}')">✏️ Edit</button>
            <button class="btn btn-danger btn-sm" title="Move this goal to the recycle bin" onclick="SavingsModule._delete('${g.id}')">🗑</button>
          </div>
          ${selectedGoalId === g.id ? '' : '<div class="card-select-hint">Click the card to manage this goal</div>'}
        </div>`;
    }).join('');
  }

  function renderPlannerSummary(goals) {
    const el = document.getElementById('sg-planner-summary');
    if (!el) return;

    const activeGoals = goals.filter(g => (g.current || 0) < (g.target || 0));
    const totalRemaining = activeGoals.reduce((sum, g) => sum + Math.max(0, (g.target || 0) - (g.current || 0)), 0);
    const totalPlannedMonthly = activeGoals.reduce((sum, g) => sum + Math.max(0, g.monthlyPlan || 0), 0);

    const requiredMonthlyByDate = activeGoals.reduce((sum, g) => {
      if (!g.deadline) return sum;
      const daysLeft = Math.ceil((new Date(g.deadline + 'T00:00:00') - new Date()) / 86400000);
      if (daysLeft <= 0) return sum;
      const remaining = Math.max(0, (g.target || 0) - (g.current || 0));
      const requiredMonthly = Math.ceil(remaining / (daysLeft / 30));
      return sum + Math.max(0, requiredMonthly || 0);
    }, 0);

    const goalsWithDeadline = activeGoals.filter(g => !!g.deadline).length;
    const onTrack = requiredMonthlyByDate > 0 ? totalPlannedMonthly >= requiredMonthlyByDate : null;
    const gap = Math.max(0, requiredMonthlyByDate - totalPlannedMonthly);

    el.innerHTML = `
      <div class="stat-card primary">
        <span class="stat-icon">🎯</span>
        <div class="stat-label">Need To Save</div>
        <div class="stat-value">${Helpers.formatINR(Math.round(totalRemaining))}</div>
      </div>
      <div class="stat-card warning">
        <span class="stat-icon">📅</span>
        <div class="stat-label">Required / Month (Dated Goals)</div>
        <div class="stat-value">${Helpers.formatINR(Math.round(requiredMonthlyByDate))}</div>
      </div>
      <div class="stat-card success">
        <span class="stat-icon">💰</span>
        <div class="stat-label">Planned / Month</div>
        <div class="stat-value">${Helpers.formatINR(Math.round(totalPlannedMonthly))}</div>
      </div>
      <div class="stat-card ${onTrack === false ? 'danger' : 'success'}">
        <span class="stat-icon">🧭</span>
        <div class="stat-label">Overall Planner Status</div>
        <div class="stat-value" style="font-size:18px;">${
          onTrack === true
            ? 'On Track'
            : onTrack === false
              ? 'Behind'
              : goalsWithDeadline
                ? 'Plan Needed'
                : 'Flexible'
        }</div>
        <div style="font-size:12px;color:var(--clr-text-muted);margin-top:4px;">
          ${onTrack === false
            ? `Increase by ${Helpers.formatINR(Math.round(gap))}/month`
            : `${goalsWithDeadline} dated goal${goalsWithDeadline === 1 ? '' : 's'}`}
        </div>
      </div>
    `;
  }

  function escHtml(str) {
    return str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }

  function addMonthsLabel(monthsAhead) {
    const d = new Date();
    d.setMonth(d.getMonth() + Math.max(0, monthsAhead));
    return d.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' });
  }

  function toggleCollapse(id) {
    if (!id) return;
    if (collapsedGoalIds.has(id)) {
      collapsedGoalIds.delete(id);
    } else {
      collapsedGoalIds.add(id);
    }
    renderGoals();
  }

  return {
    render,
    _edit:      id => { const g = getGoals().find(x => x.id === id); if (g) openModal(g); },
    _delete:    id => {
      const goal = getGoals().find(x => x.id === id);
      if (!goal) return;
      if (!confirm('Delete this savings goal?')) return;
      RecycleBinService?.trashRecord?.('savings', goal, {
        title: goal.name,
        subtitle: `${Helpers.formatINR(goal.current || 0)} / ${Helpers.formatINR(goal.target || 0)}`,
      });
      collapsedGoalIds.delete(id);
      saveGoals(getGoals().filter(g => g.id !== id));
      Helpers.toast('Goal moved to recycle bin.', 'warning');
      renderGoals();
    },
    _toggleCollapse: toggleCollapse,
    _addSavings: openDepositModal,
    getTotalSaved: () => getGoals().reduce((s,g) => s + (g.current||0), 0),
    getGoals,
  };
})();
