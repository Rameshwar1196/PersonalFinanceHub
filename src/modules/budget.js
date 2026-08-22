/**
 * Monthly Budget Planner Module
 */
const BudgetModule = (() => {
  const DEFAULT_CATEGORIES = [
    { id: 'food',        label: 'Food & Dining',    icon: '🍽️', budget: 0 },
    { id: 'transport',   label: 'Transport',         icon: '🚗', budget: 0 },
    { id: 'shopping',    label: 'Shopping',          icon: '🛍️', budget: 0 },
    { id: 'health',      label: 'Health',            icon: '💊', budget: 0 },
    { id: 'utilities',   label: 'Utilities',         icon: '💡', budget: 0 },
    { id: 'rent',        label: 'Rent / Housing',    icon: '🏠', budget: 0 },
    { id: 'education',   label: 'Education',         icon: '📚', budget: 0 },
    { id: 'entertainment',label: 'Entertainment',    icon: '🎬', budget: 0 },
    { id: 'investment',  label: 'Investment',        icon: '📈', budget: 0 },
    { id: 'other',       label: 'Other',             icon: '📦', budget: 0 },
  ];

  let chartInstance = null;
  let selectedMonth = Helpers.currentMonthStr();
  let saveStatusTimer = null;

  function getBudgets() {
    return Storage.get('budgets', {});
  }

  function getMonthBudgets(month) {
    const all = getBudgets();
    return all[month] || DEFAULT_CATEGORIES.map(c => ({ ...c }));
  }

  function saveMonthBudgets(month, cats) {
    const all = getBudgets();
    all[month] = cats;
    Storage.set('budgets', all);
  }

  function getMonthIncome(month) {
    const all = Storage.get('budget_income', {});
    return all[month] || 0;
  }

  function saveMonthIncome(month, income) {
    const all = Storage.get('budget_income', {});
    all[month] = income;
    Storage.set('budget_income', all);
  }

  function render() {
    const container = document.getElementById('module-container');
    container.innerHTML = `
      <div class="section-header">
        <h2 class="section-title">📊 Budget Planner</h2>
        <div style="display:flex;gap:12px;align-items:center;">
          <input type="month" id="budget-month" class="form-control" style="max-width:180px;" value="${selectedMonth}" />
        </div>
      </div>

      <!-- Income Row -->
      <div class="card" style="margin-bottom:20px;">
        <div style="display:flex;align-items:center;gap:16px;flex-wrap:wrap;">
          <div style="flex:1; min-width:200px;">
            <label class="form-label">Monthly Income (₹)</label>
            <div style="display:flex;align-items:center;gap:8px;max-width:260px;">
              <span class="chip" style="font-weight:700;">₹</span>
              <input type="number" id="budget-income" class="form-control" placeholder="Enter your income" />
            </div>
          </div>
          <div id="budget-summary-inline" style="text-align:right;"></div>
        </div>
      </div>

      <!-- Budget rows -->
      <div class="card" style="margin-bottom:20px;" id="budget-rows-card">
        <div class="section-header" style="margin-bottom:16px;">
          <span class="card-title" style="font-size:15px; font-weight:700; color:var(--clr-text);">Category Budgets</span>
          <div style="display:flex; align-items:center; gap:10px;">
            <span id="budget-save-status" style="font-size:12px; color:var(--clr-success); opacity:0; transition:opacity .2s ease;">All budget changes saved</span>
            <button type="button" class="btn btn-primary btn-sm" id="budget-save-btn">💾 Save Budgets</button>
          </div>
        </div>
        <div id="budget-rows"></div>
      </div>

      <!-- Chart -->
      <div class="two-col">
        <div class="card">
          <div class="card-title" id="budget-chart-title">Budget vs Actual Spending</div>
          <div class="chart-container" style="height:300px;">
            <canvas id="budget-bar-chart"></canvas>
          </div>
        </div>
        <div class="card">
          <div class="card-title" id="budget-summary-title">Budget Summary</div>
          <div id="budget-progress-list"></div>
        </div>
      </div>
    `;

    Helpers.makeCollapsible(document.getElementById('budget-chart-title'), { key: 'budget_vs_actual' });
    Helpers.makeCollapsible(document.getElementById('budget-summary-title'), { key: 'budget_summary' });

    document.getElementById('budget-month').addEventListener('change', e => {
      selectedMonth = e.target.value;
      refreshView();
    });
    document.getElementById('budget-income').addEventListener('input', e => {
      saveMonthIncome(selectedMonth, parseFloat(e.target.value) || 0);
      updateInlineSummary();
    });
    document.getElementById('budget-save-btn').addEventListener('click', event => {
      event.preventDefault();
      event.stopPropagation();
      saveBudgets();
    });

    // Guard against implicit submit/reload if Enter is pressed in budget inputs.
    document.getElementById('budget-rows-card')?.addEventListener('keydown', event => {
      if (event.key !== 'Enter') return;
      event.preventDefault();
      event.stopPropagation();
      saveBudgets();
    });

    refreshView();
  }

  function refreshView() {
    const cats   = getMonthBudgets(selectedMonth);
    const income = getMonthIncome(selectedMonth);
    document.getElementById('budget-income').value = income || '';
    renderBudgetRows(cats);
    updateInlineSummary();
    renderBudgetChart(cats);
    renderProgressList(cats);
  }

  function renderBudgetRows(cats) {
    const rowsEl = document.getElementById('budget-rows');
    rowsEl.innerHTML = cats.map((c, i) => `
      <div style="display:flex; align-items:center; gap:12px; padding:10px 0; border-bottom:1px solid var(--clr-border);">
        <span style="font-size:20px; width:28px; text-align:center;">${c.icon}</span>
        <span style="flex:1; font-size:14px; font-weight:500;">${c.label}</span>
        <div style="display:flex;align-items:center;gap:8px;max-width:170px;">
          <span class="chip" style="font-weight:700;">₹</span>
          <input type="number" class="form-control budget-input" data-idx="${i}"
                 placeholder="Budget" min="0"
                 value="${c.budget || ''}" />
        </div>
      </div>
    `).join('');
  }

  function saveBudgets() {
    const cats    = getMonthBudgets(selectedMonth);
    const inputs  = document.querySelectorAll('.budget-input');
    inputs.forEach(inp => {
      const idx = parseInt(inp.dataset.idx, 10);
      cats[idx].budget = parseFloat(inp.value) || 0;
    });
    saveMonthBudgets(selectedMonth, cats);
    updateInlineSummary();
    renderBudgetChart(cats);
    renderProgressList(cats);

    const statusEl = document.getElementById('budget-save-status');
    if (!statusEl) return;
    const savedAt = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    statusEl.textContent = `All budget changes saved at ${savedAt}`;
    statusEl.style.opacity = '1';
    clearTimeout(saveStatusTimer);
    saveStatusTimer = setTimeout(() => {
      statusEl.style.opacity = '0';
    }, 1200);
  }

  function getActualByCategory() {
    const { start, end } = Helpers.getMonthRange(selectedMonth);
    const expenses = Storage.get('expenses', []).filter(e => e.date >= start && e.date <= end);
    const actual = {};
    expenses.forEach(e => { actual[e.category] = (actual[e.category] || 0) + e.amount; });
    return actual;
  }

  function updateInlineSummary() {
    const income  = getMonthIncome(selectedMonth);
    const cats    = getMonthBudgets(selectedMonth);
    const totalBudget = cats.reduce((s,c) => s + (c.budget || 0), 0);
    const actual  = getActualByCategory();
    const totalActual = Object.values(actual).reduce((s,v)=>s+v,0);
    const remaining = income - totalActual;

    const el = document.getElementById('budget-summary-inline');
    if (!el) return;
    el.innerHTML = `
      <div style="font-size:13px; color:var(--clr-text-muted);">Total Budgeted</div>
      <div style="font-size:20px; font-weight:700; color:var(--clr-primary);">${Helpers.formatINR(totalBudget)}</div>
      <div style="font-size:13px; margin-top:6px; color:${remaining >= 0 ? 'var(--clr-success)' : 'var(--clr-danger)'};">
        ${remaining >= 0 ? '✅' : '⚠️'} Balance: ${Helpers.formatINR(remaining)}
      </div>
    `;
  }

  function renderBudgetChart(cats) {
    const ctx = document.getElementById('budget-bar-chart');
    if (!ctx) return;

    const actual  = getActualByCategory();
    const labels  = cats.map(c => c.icon + ' ' + c.label);
    const budgets = cats.map(c => c.budget || 0);
    const actuals = cats.map(c => actual[c.id] || 0);

    if (chartInstance) {
      chartInstance.data.labels = labels;
      chartInstance.data.datasets[0].data = budgets;
      chartInstance.data.datasets[1].data = actuals;
      chartInstance.update('none');
      return;
    }

    chartInstance = new Chart(ctx, {
      type: 'bar',
      data: {
        labels,
        datasets: [
          { label: 'Budget', data: budgets, backgroundColor: 'rgba(79,70,229,.3)', borderColor: '#4f46e5', borderWidth: 2, borderRadius: 4 },
          { label: 'Actual', data: actuals, backgroundColor: 'rgba(239,68,68,.3)', borderColor: '#ef4444', borderWidth: 2, borderRadius: 4 },
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: false,
        plugins: { legend: { position: 'top' }, tooltip: { callbacks: { label: ctx => ' ' + Helpers.formatINR(ctx.raw) } } },
        scales: {
          x: { ticks: { font: { size: 11 } } },
          y: { ticks: { callback: v => '₹' + (v >= 1000 ? (v/1000)+'k' : v) } }
        }
      }
    });
  }

  function renderProgressList(cats) {
    const actual = getActualByCategory();
    const el = document.getElementById('budget-progress-list');
    if (!el) return;

    const existing = el.querySelectorAll('[data-prog-id]');
    const isFirstRender = existing.length !== cats.length;

    if (isFirstRender) {
      el.innerHTML = cats.map(c => {
        const spent  = actual[c.id] || 0;
        const budget = c.budget || 0;
        const pct    = budget ? Helpers.percent(spent, budget) : 0;
        const color  = Helpers.clampColor(pct);
        return `
          <div data-prog-id="${c.id}" style="margin-bottom:14px;">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:5px;">
              <span style="font-size:13px; font-weight:600;">${c.icon} ${c.label}</span>
              <span class="prog-amount" style="font-size:12px; color:var(--clr-text-muted);">${Helpers.formatINR(spent)} / ${Helpers.formatINR(budget)}</span>
            </div>
            <div class="progress-bar-wrap">
              <div class="progress-bar ${color}" style="width:${pct}%"></div>
            </div>
          </div>`;
      }).join('');
      return;
    }

    cats.forEach(c => {
      const row = el.querySelector(`[data-prog-id="${c.id}"]`);
      if (!row) return;
      const spent  = actual[c.id] || 0;
      const budget = c.budget || 0;
      const pct    = budget ? Helpers.percent(spent, budget) : 0;
      const color  = Helpers.clampColor(pct);
      const amountEl = row.querySelector('.prog-amount');
      const barEl    = row.querySelector('.progress-bar');
      if (amountEl) amountEl.textContent = `${Helpers.formatINR(spent)} / ${Helpers.formatINR(budget)}`;
      if (barEl) {
        barEl.style.width = pct + '%';
        barEl.className = 'progress-bar ' + color;
      }
    });
  }

  return { render };
})();
