/**
 * Expense Tracker Module
 */
const ExpensesModule = (() => {
  const CATEGORIES = [
    { id: 'food',        label: 'Food & Dining',    icon: '🍽️' },
    { id: 'transport',   label: 'Transport',         icon: '🚗' },
    { id: 'shopping',    label: 'Shopping',          icon: '🛍️' },
    { id: 'health',      label: 'Health',            icon: '💊' },
    { id: 'utilities',   label: 'Utilities',         icon: '💡' },
    { id: 'rent',        label: 'Rent / Housing',    icon: '🏠' },
    { id: 'education',   label: 'Education',         icon: '📚' },
    { id: 'entertainment',label:'Entertainment',     icon: '🎬' },
    { id: 'investment',  label: 'Investment',        icon: '📈' },
    { id: 'savings',     label: 'Savings Goal',      icon: '🎯' },
    { id: 'card_bill',   label: 'Card Bill',          icon: '💳' },
    { id: 'emi_other',   label: 'Other Bill Payment',  icon: '🏦' },
    { id: 'other',       label: 'Other',             icon: '📦' },
  ];

  let chartInstance = null;
  let filterMonth = Helpers.currentMonthStr();
  let showBackfilledOnly = false;

  function getExpenses() {
    return Storage.get('expenses', []);
  }

  function saveExpenses(list) {
    Storage.set('expenses', list);
  }

  function getCategoryMeta(id) {
    return CATEGORIES.find(c => c.id === id) || { label: id, icon: '📦' };
  }

  function render() {
    const container = document.getElementById('module-container');
    container.innerHTML = `
      <div class="section-header expenses-header">
            <h2 class="section-title">💸 Expense Tracker</h2>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button class="btn btn-outline" id="exp-backfilled-filter-btn">${showBackfilledOnly ? 'Show All Entries' : 'Show Backfilled Only'}</button>
              <button class="btn btn-outline" id="exp-backfill-btn">Backfill Paid Entries</button>
              <button class="btn btn-primary" id="exp-add-btn">+ Add Expense</button>
            </div>
          </div>

          <div class="card expenses-filter-card">
            <div class="expenses-filter-group">
              <label class="form-label expenses-filter-label">Filter by Month:</label>
              <input type="month" id="exp-filter-month" class="form-control expenses-filter-input" value="${filterMonth}" />
            </div>
            <div id="exp-total-display" class="expenses-total-display"></div>
          </div>

          <div class="stats-grid expenses-stats-grid" id="exp-stats"></div>

          <div class="two-col expenses-two-col">
            <div class="card expenses-panel expenses-panel-chart">
              <div class="card-title">Spending by Category</div>
              <div class="chart-container expenses-chart-wrap">
                <canvas id="exp-category-chart"></canvas>
              </div>
            </div>
            <div class="card expenses-panel expenses-panel-transactions">
              <div class="card-title">Transactions</div>
              <div id="exp-transactions"></div>
            </div>
          </div>

      <!-- Add Expense Modal -->
      <div id="exp-modal" class="modal-overlay" style="display:none;">
        <div class="modal">
          <div class="modal-header">
            <h3 class="modal-title" id="exp-modal-title">Add Expense</h3>
            <button class="modal-close" id="exp-modal-close">✕</button>
          </div>
          <div class="form-group">
            <label class="form-label">Description</label>
            <input type="text" id="exp-desc" class="form-control" placeholder="e.g. Groceries, Uber ride..." />
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label">Amount (₹)</label>
              <input type="number" id="exp-amount" class="form-control" placeholder="0" min="0" />
            </div>
            <div class="form-group">
              <label class="form-label">Date</label>
              <input type="date" id="exp-date" class="form-control" value="${Helpers.todayISO()}" min="1000-01-01" max="9999-12-31" />
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">Category</label>
            <select id="exp-category" class="form-control">
              ${CATEGORIES.map(c => `<option value="${c.id}">${c.icon} ${c.label}</option>`).join('')}
            </select>
          </div>
          <div style="display:flex; gap:12px; justify-content:flex-end; margin-top:8px;">
            <button class="btn btn-outline" id="exp-cancel-btn">Cancel</button>
            <button class="btn btn-primary" id="exp-save-btn">Save Expense</button>
          </div>
        </div>
      </div>
    `;

    bindEvents();
    Helpers.enforceDateInput('exp-date');
    refreshView();
  }

  function bindEvents() {
    document.getElementById('exp-add-btn').addEventListener('click', () => openModal());
    document.getElementById('exp-backfill-btn').addEventListener('click', backfillPaidEntries);
    document.getElementById('exp-backfilled-filter-btn').addEventListener('click', () => {
      showBackfilledOnly = !showBackfilledOnly;
      refreshView();
      document.getElementById('exp-backfilled-filter-btn').textContent = showBackfilledOnly ? 'Show All Entries' : 'Show Backfilled Only';
    });
    document.getElementById('exp-modal-close').addEventListener('click', closeModal);
    document.getElementById('exp-cancel-btn').addEventListener('click', closeModal);
    document.getElementById('exp-save-btn').addEventListener('click', saveExpense);
    document.getElementById('exp-filter-month').addEventListener('change', e => {
      filterMonth = e.target.value;
      refreshView();
    });
  }

  function openModal(expense = null) {
    document.getElementById('exp-modal-title').textContent = expense ? 'Edit Expense' : 'Add Expense';
    document.getElementById('exp-desc').value    = expense ? expense.desc : '';
    document.getElementById('exp-amount').value  = expense ? expense.amount : '';
    document.getElementById('exp-date').value    = expense ? expense.date : Helpers.todayISO();
    document.getElementById('exp-category').value = expense ? expense.category : 'food';
    document.getElementById('exp-save-btn').dataset.editId = expense ? expense.id : '';
    document.getElementById('exp-modal').style.display = 'flex';
  }

  function closeModal() {
    document.getElementById('exp-modal').style.display = 'none';
  }

  function getFilteredExpenses() {
    let filtered = getExpenses();
    if (filterMonth) {
      const start = `${filterMonth}-01`;
      const end = `${filterMonth}-31`;
      filtered = filtered.filter(e => e.date >= start && e.date <= end);
    }
    if (showBackfilledOnly) {
      filtered = filtered.filter(e => e.backfilled === true);
    }
    return filtered;
  }

  function saveExpense() {
    const desc     = document.getElementById('exp-desc').value.trim();
    const amount   = parseFloat(document.getElementById('exp-amount').value);
    const date     = document.getElementById('exp-date').value;
    const category = document.getElementById('exp-category').value;
    const editId   = document.getElementById('exp-save-btn').dataset.editId;

    if (!desc || isNaN(amount) || amount <= 0 || !date) {
      Helpers.toast('Please fill all fields correctly.', 'error');
      return;
    }

    if (!Helpers.isValidISODate(date)) {
      Helpers.toast('Enter a valid date. Year must be exactly 4 digits.', 'error');
      return;
    }

    let expenses = getExpenses();

    if (editId) {
      expenses = expenses.map(e => e.id === editId ? { ...e, desc, amount, date, category } : e);
      Helpers.toast('Expense updated!', 'success');
    } else {
      expenses.push({ id: Helpers.uid(), desc, amount, date, category });
      Helpers.toast('Expense added!', 'success');
    }

    saveExpenses(expenses);
    closeModal();
    refreshView();
  }

  function refreshView() {
    const expenses = getFilteredExpenses();
    const total = expenses.reduce((s, e) => s + e.amount, 0);

    // Total display
    document.getElementById('exp-total-display').textContent = showBackfilledOnly
      ? `Backfilled Total: ${Helpers.formatINR(total)}`
      : `Total: ${Helpers.formatINR(total)}`;

    // Stats by category
    const byCategory = {};
    expenses.forEach(e => {
      byCategory[e.category] = (byCategory[e.category] || 0) + e.amount;
    });

    const statsEl = document.getElementById('exp-stats');
    const topCats = Object.entries(byCategory).sort((a,b) => b[1]-a[1]).slice(0, 4);
    const tones = ['tone-indigo', 'tone-cyan', 'tone-emerald', 'tone-amber'];
    statsEl.innerHTML = topCats.map(([id, amt]) => {
      const meta = getCategoryMeta(id);
      const tone = tones[Math.abs(id.split('').reduce((sum, ch) => sum + ch.charCodeAt(0), 0)) % tones.length];
      return `
        <div class="stat-card primary expenses-stat-card ${tone}">
          <div class="stat-label">${meta.icon} ${meta.label}</div>
          <div class="stat-value">${Helpers.formatINR(amt)}</div>
        </div>`;
    }).join('');

    // Donut chart
    renderChart(byCategory);

    // Transactions table
    const txEl = document.getElementById('exp-transactions');
    if (!expenses.length) {
      const emptyText = showBackfilledOnly ? 'No backfilled expenses for this filter.' : 'No expenses for this month.';
      txEl.innerHTML = `<div class="empty-state"><span class="empty-state-icon">💸</span><p class="empty-state-text">${emptyText}</p></div>`;
      return;
    }

    const CAT_COLORS = {
      card_bill:     { bg: '#eff6ff', border: '#3b82f6', chip: '#dbeafe', text: '#1d4ed8' },
      emi_other:     { bg: '#f0fdf4', border: '#22c55e', chip: '#dcfce7', text: '#15803d' },
      food:          { bg: '#fff7ed', border: '#fb923c', chip: '#fff0e0', text: '#c2410c' },
      transport:     { bg: '#eff6ff', border: '#60a5fa', chip: '#dbeafe', text: '#1d4ed8' },
      shopping:      { bg: '#fdf4ff', border: '#c084fc', chip: '#f3e8ff', text: '#7e22ce' },
      health:        { bg: '#f0fdf4', border: '#4ade80', chip: '#dcfce7', text: '#15803d' },
      utilities:     { bg: '#fefce8', border: '#facc15', chip: '#fef9c3', text: '#a16207' },
      rent:          { bg: '#fef2f2', border: '#f87171', chip: '#fee2e2', text: '#b91c1c' },
      education:     { bg: '#ecfeff', border: '#22d3ee', chip: '#cffafe', text: '#0e7490' },
      entertainment: { bg: '#eef2ff', border: '#818cf8', chip: '#e0e7ff', text: '#3730a3' },
      investment:    { bg: '#f0fdf4', border: '#34d399', chip: '#d1fae5', text: '#065f46' },
      savings:       { bg: '#fff7ed', border: '#f97316', chip: '#ffedd5', text: '#c2410c' },
      other:         { bg: '#f8fafc', border: '#94a3b8', chip: '#e2e8f0', text: '#475569' },
    };
    const sorted = [...expenses].sort((a,b) => b.date.localeCompare(a.date));
    txEl.innerHTML = `
      <div class="table-wrapper">
        <table class="data-table expenses-tx-table">
          <thead><tr><th>Date</th><th>Description</th><th>Category</th><th>Amount</th><th></th></tr></thead>
          <tbody>
            ${sorted.map(e => {
              const meta = getCategoryMeta(e.category);
              const clr = CAT_COLORS[e.category] || CAT_COLORS.other;
              const backfillSourceLabel = e.backfilled === true ? getBackfillSourceLabel(e) : '';
              return `
                <tr class="expenses-tx-row" style="background:${clr.bg};border-left:3px solid ${clr.border};">
                  <td>${Helpers.formatDate(e.date)}</td>
                  <td>
                    ${escHtml(e.desc)}
                    ${e.backfilled === true ? `<span class="chip expenses-backfilled-chip" title="Source: ${escHtml(backfillSourceLabel)}">Backfilled</span>` : ''}
                  </td>
                  <td><span class="chip expenses-cat-chip" style="background:${clr.chip};color:${clr.text};border-color:${clr.border};">${meta.icon} ${meta.label}</span></td>
                  <td><strong style="color:${clr.text};">${Helpers.formatINR(e.amount)}</strong></td>
                  <td>
                    <button class="btn btn-sm btn-outline" onclick="ExpensesModule._edit('${e.id}')">✏️</button>
                    <button class="btn btn-sm btn-danger" style="margin-left:4px;" onclick="ExpensesModule._delete('${e.id}')">🗑</button>
                  </td>
                </tr>`;
            }).join('')}
          </tbody>
        </table>
      </div>`;
  }

  function renderChart(byCategory) {
    const ctx = document.getElementById('exp-category-chart');
    if (!ctx) return;

    if (chartInstance) { chartInstance.destroy(); chartInstance = null; }

    const labels = [];
    const data   = [];
    const colors = ['#4f46e5','#06b6d4','#10b981','#f59e0b','#ef4444','#8b5cf6','#ec4899','#14b8a6','#f97316','#6366f1'];

    Object.entries(byCategory).forEach(([id, amt], i) => {
      labels.push(getCategoryMeta(id).label);
      data.push(amt);
    });

    if (!data.length) return;

    chartInstance = new Chart(ctx, {
      type: 'doughnut',
      data: { labels, datasets: [{ data, backgroundColor: colors.slice(0, data.length), borderWidth: 2 }] },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'bottom', labels: { font: { size: 12 }, padding: 12 } },
          tooltip: {
            callbacks: {
              label: ctx => ` ${Helpers.formatINR(ctx.raw)} (${Math.round(ctx.parsed / ctx.dataset.data.reduce((a,b)=>a+b,0) * 100)}%)`
            }
          }
        }
      }
    });
  }

  function escHtml(str) {
    return str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }

  function logAutoExpense(desc, amount, category, date) {
    if (!amount || amount <= 0) return;
    const list = getExpenses();
    list.push({
      id: Helpers.uid(),
      desc: String(desc || 'Auto Entry').trim(),
      amount: Math.round(amount * 100) / 100,
      date: date || Helpers.todayISO(),
      category: category || 'other',
      autoLogged: true,
    });
    saveExpenses(list);

    const container = document.getElementById('module-container');
    if (container?.getAttribute('data-module') === 'expenses') {
      render();
    }
  }

  function backfillPaidEntries() {
    const expenses = getExpenses();
    const additions = prepareBackfillAdditions(expenses);

    if (!additions.length) {
      Helpers.toast('No new historical paid entries to backfill.', 'warning');
      return;
    }

    const preview = additions
      .slice(0, 5)
      .map(item => `${item.date} | ${item.desc} | ${Helpers.formatINR(item.amount)}`)
      .join('\n');

    const previewSuffix = additions.length > 5 ? `\n...and ${additions.length - 5} more` : '';
    const confirmMessage = `Backfill preview: ${additions.length} entries will be added.\n\n${preview}${previewSuffix}\n\nProceed?`;
    if (!confirm(confirmMessage)) return;

    saveExpenses(expenses.concat(additions));
    Helpers.toast(`Backfill complete: ${additions.length} entries added.`, 'success');

    const container = document.getElementById('module-container');
    if (container?.getAttribute('data-module') === 'expenses') {
      refreshView();
    }
  }

  function prepareBackfillAdditions(expenses) {
    const baseExpenses = Array.isArray(expenses) ? expenses : getExpenses();
    const existingKeys = new Set(baseExpenses.map(buildExpenseKey));
    const additions = [];

    const addIfMissing = (desc, amount, category, date, source) => {
      const normalizedAmount = Math.round((Number(amount) || 0) * 100) / 100;
      const normalizedDate = String(date || '').trim();
      if (normalizedAmount <= 0 || !Helpers.isValidISODate(normalizedDate)) return;
      const candidate = {
        id: Helpers.uid(),
        desc: String(desc || 'Auto Entry').trim(),
        amount: normalizedAmount,
        date: normalizedDate,
        category: category || 'other',
        autoLogged: true,
        backfilled: true,
        backfillSource: String(source || '').trim().toLowerCase(),
      };
      const key = buildExpenseKey(candidate);
      if (existingKeys.has(key)) return;
      existingKeys.add(key);
      additions.push(candidate);
    };

    const emiItems = []
      .concat(Storage.get('credit_card_emi_tracker', []) || [])
      .concat(Storage.get('personal_loan_emi_tracker', []) || []);

    emiItems.forEach(item => {
      const name = String(item?.name || 'EMI').trim();
      const history = Array.isArray(item?.paymentHistory) ? item.paymentHistory : [];
      history.forEach(entry => {
        const entryDate = String(entry?.date || '').trim();
        const entryAmount = Number(entry?.amount) || 0;
        addIfMissing(`${name} - EMI Payment`, entryAmount, 'emi_other', entryDate, 'emi');
      });

      const fallbackDate = String(item?.lastPaidAt || '').trim();
      const fallbackAmount = Number(item?.lastPaymentReduction) || 0;
      if (fallbackDate && fallbackAmount > 0) {
        addIfMissing(`${name} - EMI Payment`, fallbackAmount, 'emi_other', fallbackDate, 'emi');
      }
    });

    const sipFunds = Storage.get('sip_tracker_funds', []) || [];
    sipFunds.forEach(fund => {
      const paidAt = String(fund?.lastSipPaidAt || '').trim();
      const monthlySip = Number(fund?.monthlySip) || 0;
      if (!paidAt || monthlySip <= 0) return;
      addIfMissing(`${fund?.name || 'SIP Fund'} - SIP Payment`, monthlySip, 'investment', paidAt, 'sip');
    });

    const investments = Storage.get('investments_records', []) || [];
    investments.forEach(item => {
      const paidAt = String(item?.lastPremiumPaidAt || '').trim();
      const premium = Number(item?.annualPremium) || 0;
      if (!paidAt || premium <= 0) return;
      addIfMissing(`${item?.name || 'Investment'} - Premium`, premium, 'investment', paidAt, 'investment');
    });

    return additions;
  }

  function getBackfillSourceLabel(expense) {
    const explicit = String(expense?.backfillSource || '').trim().toLowerCase();
    if (explicit === 'emi') return 'EMI';
    if (explicit === 'sip') return 'SIP';
    if (explicit === 'investment') return 'Investment';

    const desc = String(expense?.desc || '').toLowerCase();
    if (desc.includes('sip payment')) return 'SIP';
    if (desc.includes('emi payment') || String(expense?.category || '').toLowerCase() === 'emi_other') return 'EMI';
    if (desc.includes('premium') || String(expense?.category || '').toLowerCase() === 'investment') return 'Investment';

    return 'Historical';
  }

  function buildExpenseKey(expense) {
    const desc = String(expense?.desc || '').trim().toLowerCase();
    const date = String(expense?.date || '').trim();
    const category = String(expense?.category || 'other').trim().toLowerCase();
    const amount = Number(expense?.amount) || 0;
    return `${desc}|${category}|${date}|${amount.toFixed(2)}`;
  }

  function deleteExpense(id) {
    if (!id) return;
    if (!confirm('Delete this expense?')) return;

    const expense = getExpenses().find(entry => entry.id === id);
    if (!expense) return;
    RecycleBinService?.trashRecord?.('expenses', expense, {
      title: expense.desc,
      subtitle: `${Helpers.formatINR(expense.amount || 0)} • ${expense.date || ''}`,
    });

    const nextExpenses = getExpenses().filter(expense => expense.id !== id);
    saveExpenses(nextExpenses);

    const container = document.getElementById('module-container');
    if (container?.getAttribute('data-module') === 'expenses') {
      refreshView();
    }

    Helpers.toast('Expense moved to recycle bin.', 'success');
  }

  return {
    render,
    logAutoExpense,
    _edit: (id) => {
      const exp = getExpenses().find(e => e.id === id);
      if (exp) openModal(exp);
    },
    _delete: deleteExpense,
    getExpenses,
    getCurrentMonthTotal: () => getFilteredExpenses().reduce((s,e)=>s+e.amount, 0),
    getByCategory: () => {
      const expenses = getFilteredExpenses();
      const byCategory = {};
      expenses.forEach(e => { byCategory[e.category] = (byCategory[e.category] || 0) + e.amount; });
      return byCategory;
    }
  };
})();
