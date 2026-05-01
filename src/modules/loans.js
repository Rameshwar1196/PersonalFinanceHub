/**
 * Personal Loans Tracker — Loans Given & Loans Taken
 */
const LoansModule = (() => {
  const STORAGE_KEY = 'loans_records';
  const COMPOUND_FREQ_OPTIONS = [
    { value: 'monthly',     label: 'Monthly (n=12)' },
    { value: 'quarterly',   label: 'Quarterly (n=4)' },
    { value: 'half-yearly', label: 'Half-Yearly (n=2)' },
    { value: 'yearly',      label: 'Yearly (n=1)' },
  ];
  const FREQ_N = { monthly: 12, quarterly: 4, 'half-yearly': 2, yearly: 1 };

  let activeTab = 'given';
  let editingId = null;

  function getLoans() { return Storage.get(STORAGE_KEY, []); }
  function saveLoans(list) { Storage.set(STORAGE_KEY, list); }

  function calcInterest(loan) {
    const P = Number(loan.principal) || 0;
    const R = Number(loan.interestRate) || 0;
    const dateGiven = loan.dateGiven || Helpers.todayISO();
    const dueDate   = loan.dueDate   || Helpers.todayISO();

    const msPerYear = 365.25 * 24 * 3600 * 1000;
    const t = Math.max(0, (new Date(dueDate) - new Date(dateGiven)) / msPerYear);

    let interest = 0;
    if (loan.interestType === 'compound') {
      const n = FREQ_N[loan.compoundFrequency] || 12;
      const r = R / 100;
      interest = P * Math.pow(1 + r / n, n * t) - P;
    } else {
      interest = (P * R * t) / 100;
    }
    return Math.round(interest * 100) / 100;
  }

  function calcTotal(loan) {
    return Math.round(((Number(loan.principal) || 0) + calcInterest(loan)) * 100) / 100;
  }

  function calcBalance(loan) {
    return Math.max(0, calcTotal(loan) - (Number(loan.amountPaid) || 0));
  }

  function loanStatus(loan) {
    if ((Number(loan.amountPaid) || 0) >= calcTotal(loan) && calcTotal(loan) > 0) return 'closed';
    if (loan.dueDate && loan.dueDate < Helpers.todayISO()) return 'overdue';
    return 'active';
  }

  function getSummary() {
    const loans = getLoans();
    const given = loans.filter(l => l.type === 'given');
    const taken = loans.filter(l => l.type === 'taken');
    const totalReceivable = given.reduce((s, l) => s + calcBalance(l), 0);
    const totalPayable    = taken.reduce((s, l) => s + calcBalance(l), 0);
    return { totalReceivable, totalPayable, net: totalReceivable - totalPayable, givenCount: given.length, takenCount: taken.length };
  }

  function render() {
    const container = document.getElementById('module-container');
    container.innerHTML = `
      <div class="section-header" style="margin-bottom:20px;">
        <h2 class="section-title">🤝 Personal Loans Tracker</h2>
        <button class="btn btn-primary" id="loan-add-btn">+ Add Loan</button>
      </div>

      <!-- Summary Cards -->
      <div class="stats-grid" id="loan-summary-cards" style="margin-bottom:24px;"></div>

      <!-- Tabs -->
      <div class="card" style="margin-bottom:0;padding-bottom:0;">
        <div style="display:flex;gap:0;border-bottom:2px solid var(--clr-border);">
          <button class="loan-tab-btn" data-tab="given"  style="flex:1;padding:12px;font-weight:700;border:none;background:none;cursor:pointer;border-bottom:3px solid transparent;transition:all .2s;">
            📤 Loans Given
          </button>
          <button class="loan-tab-btn" data-tab="taken"  style="flex:1;padding:12px;font-weight:700;border:none;background:none;cursor:pointer;border-bottom:3px solid transparent;transition:all .2s;">
            📥 Loans Taken
          </button>
        </div>
      </div>

      <!-- Filter + Table -->
      <div class="card" style="margin-top:0;border-top:none;border-top-left-radius:0;border-top-right-radius:0;">
        <div style="display:flex;gap:12px;align-items:center;margin-bottom:16px;flex-wrap:wrap;">
          <select id="loan-status-filter" class="form-control" style="max-width:180px;padding:6px 12px;">
            <option value="all">All Status</option>
            <option value="active">Active</option>
            <option value="overdue">Overdue</option>
            <option value="closed">Closed</option>
          </select>
          <input type="text" id="loan-search" class="form-control" placeholder="Search by name…" style="max-width:240px;" />
        </div>
        <div id="loans-table-wrap"></div>
      </div>

      <!-- Add / Edit Loan Modal -->
      <div id="loan-modal" class="modal-overlay" style="display:none;">
        <div class="modal" style="max-width:600px;width:95%;">
          <div class="modal-header">
            <h3 class="modal-title" id="loan-modal-title">Add Loan</h3>
            <button class="modal-close" id="loan-modal-close">✕</button>
          </div>
          <div style="display:flex;gap:8px;margin-bottom:16px;">
            <button class="btn btn-sm" id="lm-type-given"  style="flex:1;">📤 Loan Given</button>
            <button class="btn btn-sm" id="lm-type-taken"  style="flex:1;">📥 Loan Taken</button>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" id="lm-person-label">Person Name</label>
              <input type="text" id="lm-person" class="form-control" placeholder="Name" />
            </div>
            <div class="form-group">
              <label class="form-label">Principal Amount (₹)</label>
              <input type="number" id="lm-principal" class="form-control" placeholder="0" min="0" />
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label">Date Given / Taken</label>
              <input type="date" id="lm-date-given" class="form-control" min="1000-01-01" max="9999-12-31" />
            </div>
            <div class="form-group">
              <label class="form-label">Due / Repayment Date</label>
              <input type="date" id="lm-due-date" class="form-control" min="1000-01-01" max="9999-12-31" />
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label">Interest Rate (% p.a.)</label>
              <input type="number" id="lm-rate" class="form-control" placeholder="0" min="0" step="0.01" />
            </div>
            <div class="form-group">
              <label class="form-label">Interest Type</label>
              <select id="lm-interest-type" class="form-control">
                <option value="simple">Simple Interest</option>
                <option value="compound">Compound Interest</option>
              </select>
            </div>
          </div>
          <div class="form-group" id="lm-compound-freq-row" style="display:none;">
            <label class="form-label">Compounding Frequency</label>
            <select id="lm-compound-freq" class="form-control">
              ${COMPOUND_FREQ_OPTIONS.map(o => `<option value="${o.value}">${o.label}</option>`).join('')}
            </select>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label">Amount Paid / Received So Far (₹)</label>
              <input type="number" id="lm-amount-paid" class="form-control" placeholder="0" min="0" />
            </div>
            <div class="form-group">
              <label class="form-label">Reminder Date (optional)</label>
              <input type="date" id="lm-reminder-date" class="form-control" min="1000-01-01" max="9999-12-31" />
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">Notes (optional)</label>
            <textarea id="lm-notes" class="form-control" rows="2" placeholder="Purpose, terms, etc."></textarea>
          </div>
          <!-- Live Interest Preview -->
          <div id="lm-interest-preview" style="background:var(--clr-bg-alt,#f8f9fa);border-radius:8px;padding:12px;margin-bottom:12px;font-size:13px;display:none;">
          </div>
          <div style="display:flex;gap:12px;justify-content:flex-end;">
            <button class="btn btn-outline" id="loan-cancel-btn">Cancel</button>
            <button class="btn btn-primary" id="loan-save-btn">Save Loan</button>
          </div>
        </div>
      </div>

      <!-- Payment History Modal -->
      <div id="loan-payment-modal" class="modal-overlay" style="display:none;">
        <div class="modal" style="max-width:520px;width:95%;">
          <div class="modal-header">
            <h3 class="modal-title" id="lpm-title">Payment History</h3>
            <button class="modal-close" id="lpm-close">✕</button>
          </div>
          <div id="lpm-summary" style="margin-bottom:16px;background:var(--clr-bg-alt,#f8f9fa);border-radius:8px;padding:12px;font-size:13px;"></div>
          <div class="form-row" style="margin-bottom:8px;">
            <div class="form-group">
              <label class="form-label">Date</label>
              <input type="date" id="lpm-pay-date" class="form-control" min="1000-01-01" max="9999-12-31" />
            </div>
            <div class="form-group">
              <label class="form-label">Amount (₹)</label>
              <input type="number" id="lpm-pay-amount" class="form-control" placeholder="0" min="0" />
            </div>
          </div>
          <div class="form-group" style="margin-bottom:12px;">
            <label class="form-label">Notes</label>
            <input type="text" id="lpm-pay-notes" class="form-control" placeholder="e.g. UPI, part payment…" />
          </div>
          <div style="display:flex;gap:10px;justify-content:flex-end;margin-bottom:16px;">
            <button class="btn btn-primary btn-sm" id="lpm-pay-save-btn">Record Payment</button>
          </div>
          <div id="lpm-history-list"></div>
        </div>
      </div>
    `;

    renderSummaryCards();
    renderTabActive();
    renderTable();
    bindEvents();
  }

  function renderSummaryCards() {
    const s = getSummary();
    const netPositive = s.net >= 0;
    document.getElementById('loan-summary-cards').innerHTML = `
      <div class="stat-card success">
        <span class="stat-icon">📤</span>
        <div class="stat-label">Total Receivable</div>
        <div class="stat-value">${Helpers.formatINR(Math.round(s.totalReceivable))}</div>
        <div style="font-size:12px;color:var(--clr-text-muted);margin-top:4px;">${s.givenCount} loan${s.givenCount !== 1 ? 's' : ''} given</div>
      </div>
      <div class="stat-card danger">
        <span class="stat-icon">📥</span>
        <div class="stat-label">Total Payable</div>
        <div class="stat-value">${Helpers.formatINR(Math.round(s.totalPayable))}</div>
        <div style="font-size:12px;color:var(--clr-text-muted);margin-top:4px;">${s.takenCount} loan${s.takenCount !== 1 ? 's' : ''} taken</div>
      </div>
      <div class="stat-card ${netPositive ? 'primary' : 'warning'}">
        <span class="stat-icon">${netPositive ? '✅' : '⚠️'}</span>
        <div class="stat-label">Net Position</div>
        <div class="stat-value" style="color:${netPositive ? 'var(--clr-success)' : 'var(--clr-danger);'};">${netPositive ? '+' : ''}${Helpers.formatINR(Math.round(s.net))}</div>
        <div style="font-size:12px;color:var(--clr-text-muted);margin-top:4px;">${netPositive ? 'You are owed more' : 'You owe more'}</div>
      </div>
    `;
  }

  function renderTabActive() {
    document.querySelectorAll('.loan-tab-btn').forEach(btn => {
      const isActive = btn.dataset.tab === activeTab;
      btn.style.borderBottomColor = isActive ? 'var(--clr-primary)' : 'transparent';
      btn.style.color = isActive ? 'var(--clr-primary)' : 'var(--clr-text-muted)';
    });
  }

  function renderTable() {
    const wrap    = document.getElementById('loans-table-wrap');
    const filter  = document.getElementById('loan-status-filter')?.value || 'all';
    const search  = (document.getElementById('loan-search')?.value || '').toLowerCase();
    const loans   = getLoans().filter(l => {
      if (l.type !== activeTab) return false;
      const status = loanStatus(l);
      if (filter !== 'all' && status !== filter) return false;
      if (search && !l.personName.toLowerCase().includes(search)) return false;
      return true;
    });

    if (!loans.length) {
      wrap.innerHTML = `<div class="empty-state" style="padding:32px 0;">
        <span class="empty-state-icon">${activeTab === 'given' ? '📤' : '📥'}</span>
        <p class="empty-state-text">No ${activeTab === 'given' ? 'loans given' : 'loans taken'} recorded yet.</p>
      </div>`;
      return;
    }

    const personLabel = activeTab === 'given' ? 'Borrower' : 'Lender';
    const amtLabel    = activeTab === 'given' ? 'Receivable' : 'Payable';
    const paidLabel   = activeTab === 'given' ? 'Received' : 'Paid';
    const balLabel    = activeTab === 'given' ? 'Balance Due' : 'Outstanding';

    wrap.innerHTML = `
      <div style="overflow-x:auto;">
        <table style="width:100%;border-collapse:collapse;font-size:13px;">
          <thead>
            <tr style="border-bottom:2px solid var(--clr-border);text-align:left;">
              <th style="padding:10px 12px;">${personLabel}</th>
              <th style="padding:10px 12px;">Principal</th>
              <th style="padding:10px 12px;">Interest</th>
              <th style="padding:10px 12px;">Total ${amtLabel}</th>
              <th style="padding:10px 12px;">${paidLabel}</th>
              <th style="padding:10px 12px;">${balLabel}</th>
              <th style="padding:10px 12px;">Due Date</th>
              <th style="padding:10px 12px;">Status</th>
              <th style="padding:10px 12px;">Actions</th>
            </tr>
          </thead>
          <tbody>
            ${loans.map(l => renderLoanRow(l)).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  function renderLoanRow(loan) {
    const interest  = calcInterest(loan);
    const total     = calcTotal(loan);
    const balance   = calcBalance(loan);
    const status    = loanStatus(loan);
    const badgeColor = { active: '#2563eb', overdue: '#dc2626', closed: '#16a34a' }[status];
    const today     = Helpers.todayISO();
    const isReminder = loan.reminderDate && loan.reminderDate === today;

    return `
      <tr style="border-bottom:1px solid var(--clr-border);">
        <td style="padding:10px 12px;font-weight:600;">${escHtml(loan.personName)}
          ${isReminder ? '<span title="Reminder today" style="margin-left:4px;">🔔</span>' : ''}
        </td>
        <td style="padding:10px 12px;">${Helpers.formatINR(Number(loan.principal))}</td>
        <td style="padding:10px 12px;">${Helpers.formatINR(interest)}</td>
        <td style="padding:10px 12px;font-weight:700;">${Helpers.formatINR(total)}</td>
        <td style="padding:10px 12px;color:var(--clr-success);">${Helpers.formatINR(Number(loan.amountPaid) || 0)}</td>
        <td style="padding:10px 12px;font-weight:700;color:${balance > 0 ? 'var(--clr-danger)' : 'var(--clr-success)'};">${Helpers.formatINR(balance)}</td>
        <td style="padding:10px 12px;white-space:nowrap;">${loan.dueDate ? Helpers.formatDate(loan.dueDate) : '—'}</td>
        <td style="padding:10px 12px;">
          <span style="background:${badgeColor};color:#fff;padding:2px 10px;border-radius:20px;font-size:11px;font-weight:700;text-transform:uppercase;">
            ${status}
          </span>
        </td>
        <td style="padding:10px 12px;white-space:nowrap;">
          <button class="btn btn-sm btn-outline" data-action="payment" data-id="${loan.id}" title="Payment history">💰</button>
          <button class="btn btn-sm btn-outline" data-action="edit" data-id="${loan.id}" style="margin-left:4px;" title="Edit">✏️</button>
          <button class="btn btn-sm btn-outline" data-action="delete" data-id="${loan.id}" style="margin-left:4px;color:var(--clr-danger);" title="Delete">🗑️</button>
        </td>
      </tr>
    `;
  }

  function openModal(loan) {
    editingId = loan ? loan.id : null;
    const isEdit = !!loan;
    const type   = loan ? loan.type : activeTab;

    document.getElementById('loan-modal-title').textContent = isEdit ? 'Edit Loan' : 'Add Loan';
    document.getElementById('lm-person').value        = loan?.personName    || '';
    document.getElementById('lm-principal').value     = loan?.principal     || '';
    document.getElementById('lm-date-given').value    = loan?.dateGiven     || Helpers.todayISO();
    document.getElementById('lm-due-date').value      = loan?.dueDate       || '';
    document.getElementById('lm-rate').value          = loan?.interestRate  || '';
    document.getElementById('lm-interest-type').value = loan?.interestType  || 'simple';
    document.getElementById('lm-compound-freq').value = loan?.compoundFrequency || 'monthly';
    document.getElementById('lm-amount-paid').value   = loan?.amountPaid    || '';
    document.getElementById('lm-reminder-date').value = loan?.reminderDate  || '';
    document.getElementById('lm-notes').value         = loan?.notes         || '';

    setModalType(type);
    toggleCompoundFreq();
    updateInterestPreview();
    document.getElementById('loan-modal').style.display = 'flex';
  }

  function setModalType(type) {
    const givenBtn = document.getElementById('lm-type-given');
    const takenBtn = document.getElementById('lm-type-taken');
    givenBtn.className = `btn btn-sm${type === 'given' ? ' btn-primary' : ' btn-outline'}`;
    takenBtn.className = `btn btn-sm${type === 'taken' ? ' btn-primary' : ' btn-outline'}`;
    givenBtn.dataset.selected = type === 'given' ? '1' : '';
    takenBtn.dataset.selected = type === 'taken' ? '1' : '';
    document.getElementById('lm-person-label').textContent = type === 'given' ? 'Borrower Name' : 'Lender Name';
  }

  function getModalType() {
    return document.getElementById('lm-type-given').dataset.selected ? 'given' : 'taken';
  }

  function closeModal() {
    document.getElementById('loan-modal').style.display = 'none';
    document.getElementById('lm-interest-preview').style.display = 'none';
    editingId = null;
  }

  function toggleCompoundFreq() {
    const isCompound = document.getElementById('lm-interest-type').value === 'compound';
    document.getElementById('lm-compound-freq-row').style.display = isCompound ? '' : 'none';
  }

  function updateInterestPreview() {
    const P    = parseFloat(document.getElementById('lm-principal').value) || 0;
    const R    = parseFloat(document.getElementById('lm-rate').value) || 0;
    const type = document.getElementById('lm-interest-type').value;
    const cf   = document.getElementById('lm-compound-freq').value;
    const d1   = document.getElementById('lm-date-given').value;
    const d2   = document.getElementById('lm-due-date').value;

    const previewEl = document.getElementById('lm-interest-preview');
    if (!P || !d1 || !d2 || d2 <= d1) { previewEl.style.display = 'none'; return; }

    const stub = { principal: P, interestRate: R, interestType: type, compoundFrequency: cf, dateGiven: d1, dueDate: d2 };
    const interest = calcInterest(stub);
    const total    = P + interest;

    previewEl.style.display = '';
    const msPerYear = 365.25 * 24 * 3600 * 1000;
    const t = Math.max(0, (new Date(d2) - new Date(d1)) / msPerYear);
    const yrs = Math.floor(t);
    const mos = Math.round((t - yrs) * 12);
    const durStr = yrs > 0 ? `${yrs}y ${mos}m` : `${mos}m`;

    previewEl.innerHTML = `
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:12px;">
        <div><div style="color:var(--clr-text-muted);margin-bottom:2px;">Duration</div><strong>${durStr}</strong></div>
        <div><div style="color:var(--clr-text-muted);margin-bottom:2px;">Interest (${type === 'simple' ? 'SI' : 'CI'})</div><strong>${Helpers.formatINR(interest)}</strong></div>
        <div><div style="color:var(--clr-text-muted);margin-bottom:2px;">Total Amount</div><strong style="color:var(--clr-primary);">${Helpers.formatINR(total)}</strong></div>
      </div>`;
  }

  function saveLoan() {
    const personName = document.getElementById('lm-person').value.trim();
    const principal  = parseFloat(document.getElementById('lm-principal').value);
    const dateGiven  = document.getElementById('lm-date-given').value;

    if (!personName) { Helpers.toast('Person name is required.', 'error'); return; }
    if (!principal || principal <= 0) { Helpers.toast('Principal amount must be positive.', 'error'); return; }
    if (!dateGiven) { Helpers.toast('Date given/taken is required.', 'error'); return; }

    const loans = getLoans();
    const now   = new Date().toISOString();

    const loanData = {
      type:              getModalType(),
      personName,
      principal,
      dateGiven,
      dueDate:           document.getElementById('lm-due-date').value          || '',
      interestRate:      parseFloat(document.getElementById('lm-rate').value)  || 0,
      interestType:      document.getElementById('lm-interest-type').value,
      compoundFrequency: document.getElementById('lm-compound-freq').value,
      amountPaid:        parseFloat(document.getElementById('lm-amount-paid').value) || 0,
      reminderDate:      document.getElementById('lm-reminder-date').value     || '',
      notes:             document.getElementById('lm-notes').value.trim(),
    };

    if (editingId) {
      const idx = loans.findIndex(l => l.id === editingId);
      if (idx >= 0) {
        loans[idx] = { ...loans[idx], ...loanData, updatedAt: now };
      }
    } else {
      loans.push({ id: Helpers.uid(), ...loanData, paymentHistory: [], createdAt: now });
    }

    saveLoans(loans);
    closeModal();
    renderSummaryCards();
    renderTable();
    Helpers.toast(editingId ? 'Loan updated.' : 'Loan added successfully.', 'success');
  }

  function deleteLoan(id) {
    const loan = getLoans().find(x => x.id === id);
    if (!loan) return;
    if (!confirm('Delete this loan?')) return;
    RecycleBinService?.trashRecord?.('loans', loan, {
      title: loan.personName,
      subtitle: `${loan.type || 'loan'} • ${Helpers.formatINR(loan.principal || 0)}`,
    });
    saveLoans(getLoans().filter(l => l.id !== id));
    renderSummaryCards();
    renderTable();
    Helpers.toast('Loan moved to recycle bin.', 'success');
  }

  function openPaymentModal(id) {
    const loan = getLoans().find(l => l.id === id);
    if (!loan) return;

    document.getElementById('lpm-pay-date').value   = Helpers.todayISO();
    document.getElementById('lpm-pay-amount').value = '';
    document.getElementById('lpm-pay-notes').value  = '';
    document.getElementById('loan-payment-modal').dataset.loanId = id;

    renderPaymentModal(loan);
    document.getElementById('loan-payment-modal').style.display = 'flex';
  }

  function renderPaymentModal(loan) {
    const interest = calcInterest(loan);
    const total    = calcTotal(loan);
    const balance  = calcBalance(loan);
    const isGiven  = loan.type === 'given';

    document.getElementById('lpm-title').textContent = `💰 ${escHtml(loan.personName)} — Payment History`;
    document.getElementById('lpm-summary').innerHTML = `
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(110px,1fr));gap:10px;font-size:13px;">
        <div><span style="color:var(--clr-text-muted);">Principal</span><br/><strong>${Helpers.formatINR(Number(loan.principal))}</strong></div>
        <div><span style="color:var(--clr-text-muted);">Interest</span><br/><strong>${Helpers.formatINR(interest)}</strong></div>
        <div><span style="color:var(--clr-text-muted);">Total</span><br/><strong>${Helpers.formatINR(total)}</strong></div>
        <div><span style="color:var(--clr-text-muted);">${isGiven ? 'Received' : 'Paid'}</span><br/><strong style="color:var(--clr-success);">${Helpers.formatINR(Number(loan.amountPaid) || 0)}</strong></div>
        <div><span style="color:var(--clr-text-muted);">Balance</span><br/><strong style="color:${balance > 0 ? 'var(--clr-danger)' : 'var(--clr-success)'};">${Helpers.formatINR(balance)}</strong></div>
      </div>`;

    const history = (loan.paymentHistory || []).slice().reverse();
    if (!history.length) {
      document.getElementById('lpm-history-list').innerHTML = `<p style="color:var(--clr-text-muted);font-size:13px;text-align:center;">No payments recorded yet.</p>`;
      return;
    }

    document.getElementById('lpm-history-list').innerHTML = `
      <div style="font-size:13px;font-weight:700;margin-bottom:8px;">Payments</div>
      ${history.map(p => `
        <div style="display:flex;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid var(--clr-border);">
          <span style="flex:1;color:var(--clr-text-muted);">${Helpers.formatDate(p.date)}</span>
          <span style="font-weight:700;color:var(--clr-success);">+${Helpers.formatINR(p.amount)}</span>
          <span style="color:var(--clr-text-muted);font-size:12px;">${escHtml(p.notes || '')}</span>
          <button class="btn btn-sm" style="color:var(--clr-danger);background:none;border:none;cursor:pointer;" data-action="del-payment" data-pid="${p.id}">✕</button>
        </div>`).join('')}
    `;
  }

  function recordPayment() {
    const loanId = document.getElementById('loan-payment-modal').dataset.loanId;
    const date   = document.getElementById('lpm-pay-date').value;
    const amount = parseFloat(document.getElementById('lpm-pay-amount').value);
    const notes  = document.getElementById('lpm-pay-notes').value.trim();

    if (!date)   { Helpers.toast('Select a payment date.', 'error'); return; }
    if (!amount || amount <= 0) { Helpers.toast('Enter a valid amount.', 'error'); return; }

    const loans = getLoans();
    const idx   = loans.findIndex(l => l.id === loanId);
    if (idx < 0) return;

    const payment = { id: Helpers.uid(), date, amount, notes };
    loans[idx].paymentHistory = [...(loans[idx].paymentHistory || []), payment];
    loans[idx].amountPaid     = (Number(loans[idx].amountPaid) || 0) + amount;
    saveLoans(loans);

    document.getElementById('lpm-pay-amount').value = '';
    document.getElementById('lpm-pay-notes').value  = '';
    renderPaymentModal(loans[idx]);
    renderSummaryCards();
    renderTable();
    Helpers.toast('Payment recorded.', 'success');
  }

  function deletePayment(loanId, paymentId) {
    const loans = getLoans();
    const idx   = loans.findIndex(l => l.id === loanId);
    if (idx < 0) return;

    const payment = (loans[idx].paymentHistory || []).find(p => p.id === paymentId);
    if (!payment) return;

    loans[idx].paymentHistory = loans[idx].paymentHistory.filter(p => p.id !== paymentId);
    loans[idx].amountPaid = Math.max(0, (Number(loans[idx].amountPaid) || 0) - payment.amount);
    saveLoans(loans);

    renderPaymentModal(loans[idx]);
    renderSummaryCards();
    renderTable();
    Helpers.toast('Payment removed.', 'success');
  }

  function bindEvents() {
    document.getElementById('loan-add-btn').addEventListener('click', () => openModal(null));
    document.getElementById('loan-modal-close').addEventListener('click', closeModal);
    document.getElementById('loan-cancel-btn').addEventListener('click', closeModal);
    document.getElementById('loan-save-btn').addEventListener('click', saveLoan);

    document.getElementById('lm-type-given').addEventListener('click', () => setModalType('given'));
    document.getElementById('lm-type-taken').addEventListener('click', () => setModalType('taken'));

    document.getElementById('lm-interest-type').addEventListener('change', () => { toggleCompoundFreq(); updateInterestPreview(); });
    document.getElementById('lm-principal').addEventListener('input', updateInterestPreview);
    document.getElementById('lm-rate').addEventListener('input', updateInterestPreview);
    document.getElementById('lm-date-given').addEventListener('change', updateInterestPreview);
    document.getElementById('lm-due-date').addEventListener('change', updateInterestPreview);
    document.getElementById('lm-compound-freq').addEventListener('change', updateInterestPreview);

    document.getElementById('lpm-close').addEventListener('click', () => {
      document.getElementById('loan-payment-modal').style.display = 'none';
    });
    document.getElementById('lpm-pay-save-btn').addEventListener('click', recordPayment);

    document.querySelectorAll('.loan-tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        activeTab = btn.dataset.tab;
        renderTabActive();
        renderTable();
      });
    });

    document.getElementById('loan-status-filter').addEventListener('change', renderTable);
    document.getElementById('loan-search').addEventListener('input', renderTable);

    document.getElementById('loan-modal').addEventListener('click', e => {
      if (e.target === document.getElementById('loan-modal')) closeModal();
    });
    document.getElementById('loan-payment-modal').addEventListener('click', e => {
      if (e.target === document.getElementById('loan-payment-modal'))
        document.getElementById('loan-payment-modal').style.display = 'none';
    });

    document.getElementById('loans-table-wrap').addEventListener('click', handleTableAction);
    document.getElementById('lpm-history-list').addEventListener('click', handlePaymentAction);
  }

  function handleTableAction(e) {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const { action, id } = btn.dataset;
    const loans = getLoans();
    const loan  = loans.find(l => l.id === id);
    if (!loan) return;

    if (action === 'edit')    openModal(loan);
    if (action === 'delete')  deleteLoan(id);
    if (action === 'payment') openPaymentModal(id);
  }

  function handlePaymentAction(e) {
    const btn = e.target.closest('[data-action="del-payment"]');
    if (!btn) return;
    const loanId     = document.getElementById('loan-payment-modal').dataset.loanId;
    const paymentId  = btn.dataset.pid;
    if (confirm('Remove this payment entry?')) deletePayment(loanId, paymentId);
  }

  function escHtml(str) {
    if (!str) return '';
    return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }

  return { render, getSummary };
})();
