/**
 * Bill Reminders Dashboard Module
 */
const BillsModule = (() => {
  const CATEGORIES = ['Utilities','Rent','Mobile','Internet','Insurance','Credit Card','EMI','Subscriptions','Other'];
  const EMI_TRACKER_KEYS = {
    creditCard: 'credit_card_emi_tracker',
    personalLoan: 'personal_loan_emi_tracker',
  };

  function getBills() {
    return Storage.get('bills', []);
  }

  function saveBills(list) {
    Storage.set('bills', list);
  }

  function render() {
    const container = document.getElementById('module-container');
    container.innerHTML = `
      <div class="section-header">
        <h2 class="section-title">🔔 Bill Reminders</h2>
        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
          <label class="form-label" for="bill-month" style="margin:0;">View Month</label>
          <input type="month" id="bill-month" class="form-control" style="width:160px;padding:6px 12px;" />
          <button class="btn btn-primary" id="bill-add-btn">+ Add Bill</button>
        </div>
      </div>

      <!-- Summary stats -->
      <div class="stats-grid" id="bill-stats" style="margin-bottom:20px;"></div>

      <!-- Bills Table -->
      <div class="card">
        <div class="section-header" style="margin-bottom:12px;">
          <span class="card-title" style="color:var(--clr-text);font-size:15px;font-weight:700;">Upcoming Bills</span>
          <select id="bill-filter" class="form-control" style="max-width:180px;padding:6px 12px;">
            <option value="all">All Bills</option>
            <option value="due">Due / Overdue</option>
            <option value="upcoming">Upcoming (7 days)</option>
          </select>
        </div>
        <div id="bills-list"></div>
      </div>

      <!-- Add/Edit Bill Modal -->
      <div id="bill-modal" class="modal-overlay" style="display:none;">
        <div class="modal">
          <div class="modal-header">
            <h3 class="modal-title" id="bill-modal-title">Add Bill</h3>
            <button class="modal-close" id="bill-modal-close">✕</button>
          </div>
          <div class="form-group">
            <label class="form-label">Bill Name</label>
            <input type="text" id="bill-name" class="form-control" placeholder="e.g. Electricity, Netflix…" />
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label">Amount (₹)</label>
              <input type="number" id="bill-amount" class="form-control" placeholder="0" min="0" />
            </div>
            <div class="form-group">
              <label class="form-label">Due Date</label>
              <input type="date" id="bill-due" class="form-control" min="1000-01-01" max="9999-12-31" />
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label">Category</label>
              <select id="bill-category" class="form-control">
                ${CATEGORIES.map(c => `<option value="${c}">${c}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Recurrence</label>
              <select id="bill-recurrence" class="form-control">
                <option value="once">One-time</option>
                <option value="monthly" selected>Monthly</option>
                <option value="quarterly">Quarterly</option>
                <option value="yearly">Yearly</option>
              </select>
            </div>
          </div>
          <div class="form-group">
            <div style="display:flex;align-items:center;gap:10px;">
              <input type="checkbox" id="bill-paid-checkbox" style="width:18px;height:18px;cursor:pointer;" />
              <label class="form-label" for="bill-paid-checkbox" style="margin:0;cursor:pointer;">Mark as Paid</label>
            </div>
          </div>
          <div class="form-group" id="bill-paid-date-group" style="display:none;">
            <label class="form-label" for="bill-paid-date">Paid Date</label>
            <input type="date" id="bill-paid-date" class="form-control" min="1000-01-01" max="9999-12-31" />
          </div>
          <div style="display:flex;gap:12px;justify-content:flex-end;margin-top:8px;">
            <button class="btn btn-outline" id="bill-cancel-btn">Cancel</button>
            <button class="btn btn-primary" id="bill-save-btn">Save Bill</button>
          </div>
        </div>
      </div>
    `;

    document.getElementById('bill-add-btn').addEventListener('click', () => openModal());
    document.getElementById('bill-month').value = Helpers.currentMonthStr();
    document.getElementById('bill-month').addEventListener('change', () => {
      renderStats();
      renderBillsList();
    });
    document.getElementById('bill-modal-close').addEventListener('click', closeModal);
    document.getElementById('bill-cancel-btn').addEventListener('click', closeModal);
    document.getElementById('bill-save-btn').addEventListener('click', saveBill);
    document.getElementById('bill-filter').addEventListener('change', renderBillsList);
    document.getElementById('bill-paid-checkbox').addEventListener('change', (e) => {
      document.getElementById('bill-paid-date-group').style.display = e.target.checked ? 'block' : 'none';
      if (e.target.checked && !document.getElementById('bill-paid-date').value) {
        document.getElementById('bill-paid-date').value = Helpers.todayISO();
      }
    });
    Helpers.enforceDateInput('bill-due');

    renderStats();
    renderBillsList();
  }

  function openModal(bill = null) {
    document.getElementById('bill-modal-title').textContent = bill ? 'Edit Bill' : 'Add Bill';
    document.getElementById('bill-name').value        = bill?.name       || '';
    document.getElementById('bill-amount').value      = bill?.amount     || '';
    document.getElementById('bill-due').value         = bill?.due        || Helpers.todayISO();
    document.getElementById('bill-category').value    = bill?.category   || 'Utilities';
    document.getElementById('bill-recurrence').value  = bill?.recurrence || 'monthly';
    document.getElementById('bill-paid-checkbox').checked = bill?.paid || false;
    document.getElementById('bill-paid-date').value = bill?.paidDate || Helpers.todayISO();
    document.getElementById('bill-paid-date-group').style.display = (bill?.paid) ? 'block' : 'none';
    document.getElementById('bill-save-btn').dataset.editId = bill?.id || '';
    document.getElementById('bill-modal').style.display = 'flex';
  }

  function closeModal() {
    document.getElementById('bill-modal').style.display = 'none';
  }

  function saveBill() {
    const name       = document.getElementById('bill-name').value.trim();
    const amount     = parseFloat(document.getElementById('bill-amount').value);
    const due        = document.getElementById('bill-due').value;
    const category   = document.getElementById('bill-category').value;
    const recurrence = document.getElementById('bill-recurrence').value;
    const paid       = document.getElementById('bill-paid-checkbox').checked;
    const paidDate   = paid ? document.getElementById('bill-paid-date').value : '';
    const editId     = document.getElementById('bill-save-btn').dataset.editId;

    if (!name || isNaN(amount) || amount <= 0 || !due) {
      Helpers.toast('Please fill all fields correctly.', 'error');
      return;
    }

    if (!Helpers.isValidISODate(due)) {
      Helpers.toast('Enter a valid due date. Year must be exactly 4 digits.', 'error');
      return;
    }

    if (paid && paidDate && !Helpers.isValidISODate(paidDate)) {
      Helpers.toast('Enter a valid paid date. Year must be exactly 4 digits.', 'error');
      return;
    }

    let bills = getBills();

    if (editId) {
      bills = bills.map(b => b.id === editId ? { ...b, name, amount, due, category, recurrence, paid, paidDate } : b);
      Helpers.toast('Bill updated!', 'success');
    } else {
      bills.push({ id: Helpers.uid(), name, amount, due, category, recurrence, paid, paidDate });
      Helpers.toast('Bill added!', 'success');
    }

    saveBills(bills);
    closeModal();
    renderStats();
    renderBillsList();
  }

  function markPaid(id) {
    let bills = getBills().map(b => {
      if (b.id !== id) return b;
      // If recurring, bump the due date forward
      if (b.recurrence === 'monthly') {
        const next = bumpDate(b.due, 1);
        return { ...b, due: next, paid: false };
      } else if (b.recurrence === 'quarterly') {
        const next = bumpDate(b.due, 3);
        return { ...b, due: next, paid: false };
      } else if (b.recurrence === 'yearly') {
        const next = bumpDateYears(b.due, 1);
        return { ...b, due: next, paid: false };
      }
      return { ...b, paid: true };
    });
    saveBills(bills);
    Helpers.toast('Marked as paid ✅', 'success');
    renderStats();
    renderBillsList();
  }

  function setEmiPaidState(kind, itemId, installmentId, paid) {
    if (typeof EmiModule === 'undefined' || !EmiModule._setInstallmentPaid) {
      Helpers.toast('EMI payment action is not available.', 'error');
      return;
    }

    const updated = EmiModule._setInstallmentPaid(kind, itemId, installmentId, paid);
    if (!updated) {
      Helpers.toast('Unable to update EMI installment.', 'error');
      return;
    }

    Helpers.toast(paid ? 'EMI installment marked as paid.' : 'EMI installment marked as unpaid.', 'success');
    renderStats();
    renderBillsList();
  }

  function bumpDate(dateStr, months) {
    const d = new Date(dateStr + 'T00:00:00');
    d.setMonth(d.getMonth() + months);
    return d.toISOString().split('T')[0];
  }

  function bumpDateYears(dateStr, years) {
    const d = new Date(dateStr + 'T00:00:00');
    d.setFullYear(d.getFullYear() + years);
    return d.toISOString().split('T')[0];
  }

  function getStatus(bill) {
    if (bill.paid) return 'paid';
    const today = Helpers.todayISO();
    const dueDate = bill.dueDate || bill.due;
    if (dueDate < today) return 'overdue';
    const diff = Math.ceil((new Date(dueDate + 'T00:00:00') - new Date(today + 'T00:00:00')) / 86400000);
    if (diff <= 7) return 'due-soon';
    return 'upcoming';
  }

  function getSelectedMonthKey() {
    const selected = String(document.getElementById('bill-month')?.value || '').trim();
    return /^\d{4}-\d{2}$/.test(selected) ? selected : Helpers.currentMonthStr();
  }

  function getSortedInstallments(item) {
    if (!Array.isArray(item?.installments)) return [];
    return item.installments
      .map(inst => ({
        id: inst.id || Helpers.uid(),
        dueDate: String(inst.dueDate || ''),
        emiAmount: Number(inst.emiAmount || 0),
        paymentState: String(inst.paymentState || 'unpaid'),
      }))
      .sort((a, b) => (a.dueDate || '').localeCompare(b.dueDate || ''));
  }

  function getEmiDueItems(monthKey) {
    const emiItems = [];
    ['creditCard', 'personalLoan'].forEach(kind => {
      const trackerItems = Storage.get(EMI_TRACKER_KEYS[kind], []);
      trackerItems.forEach(item => {
        const installments = getSortedInstallments(item);
        const installment = installments.find(inst => (inst.dueDate || '').slice(0, 7) === monthKey);
        if (!installment) return;
        emiItems.push({
          id: `emi-${item.id}-${installment.id}`,
          name: item.name,
          category: kind === 'creditCard' ? 'Credit Card EMI' : 'Personal Loan EMI',
          due: installment.dueDate,
          dueDate: installment.dueDate,
          amount: installment.emiAmount || 0,
          paid: installment.paymentState === 'paid',
          recurrence: 'monthly',
          source: 'EMI Tracker',
          readonly: true,
          emiKind: kind,
          emiItemId: item.id,
          emiInstallmentId: installment.id,
        });
      });
    });
    return emiItems;
  }

  function getManualBillItems(monthKey) {
    const monthRange = Helpers.getMonthRange(monthKey);
    return getBills()
      .filter(bill => bill.due >= monthRange.start && bill.due <= monthRange.end)
      .map(bill => ({
        ...bill,
        dueDate: bill.due,
        source: 'Bill Reminders',
        readonly: false,
      }));
  }

  function getCarryForwardOverdueManualBills(monthKey) {
    const monthRange = Helpers.getMonthRange(monthKey);
    const today = Helpers.todayISO();
    return getBills()
      .filter(bill => !bill.paid && bill.due < monthRange.start && bill.due < today)
      .map(bill => ({
        ...bill,
        dueDate: bill.due,
        source: 'Bill Reminders',
        readonly: false,
        carryForward: true,
      }));
  }

  function getConsolidatedMonthBills() {
    const monthKey = getSelectedMonthKey();
    return getManualBillItems(monthKey)
      .concat(getCarryForwardOverdueManualBills(monthKey))
      .concat(getEmiDueItems(monthKey))
      .sort((a, b) => (a.dueDate || '').localeCompare(b.dueDate || ''));
  }

  function renderStats() {
    const monthKey = getSelectedMonthKey();
    const allBills = getConsolidatedMonthBills();
    const monthRange = Helpers.getMonthRange(monthKey);
    const unpaidBills = allBills.filter(b => !b.paid);
    const unpaidMonthBills = allBills.filter(b => !b.paid && (b.dueDate || b.due) >= monthRange.start && (b.dueDate || b.due) <= monthRange.end);
    const today   = Helpers.todayISO();
    const week    = new Date(); week.setDate(week.getDate() + 7);
    const weekStr = week.toISOString().split('T')[0];

    const overdue  = unpaidBills.filter(b => (b.dueDate || b.due) < today);
    const dueSoon  = unpaidBills.filter(b => {
      const dueDate = b.dueDate || b.due;
      return dueDate >= today && dueDate <= weekStr;
    });
    const monthTotal = unpaidMonthBills
      .reduce((s,b) => s + (b.amount || 0), 0);
    const totalOutstanding = monthTotal;

    const carryForwardOverdueCount = unpaidBills.filter(b => b.carryForward).length;

    const el = document.getElementById('bill-stats');
    el.innerHTML = `
      <div class="stat-card danger">
        <span class="stat-icon">🚨</span>
        <div class="stat-label">Overdue Bills</div>
        <div class="stat-value">${overdue.length}</div>
        ${carryForwardOverdueCount > 0 ? `<div style="font-size:12px;color:var(--clr-text-muted);margin-top:4px;">${carryForwardOverdueCount} carry-forward</div>` : ''}
      </div>
      <div class="stat-card warning">
        <span class="stat-icon">⏰</span>
        <div class="stat-label">Due This Week</div>
        <div class="stat-value">${dueSoon.length}</div>
      </div>
      <div class="stat-card primary">
        <span class="stat-icon">📅</span>
        <div class="stat-label">This Month Total</div>
        <div class="stat-value">${Helpers.formatINR(monthTotal)}</div>
      </div>
      <div class="stat-card success">
        <span class="stat-icon">💳</span>
        <div class="stat-label">Total Outstanding</div>
        <div class="stat-value">${Helpers.formatINR(totalOutstanding)}</div>
      </div>
    `;
  }

  function renderBillsList() {
    const filter = document.getElementById('bill-filter')?.value || 'all';
    let bills = getConsolidatedMonthBills();
    const today  = Helpers.todayISO();
    const week   = new Date(); week.setDate(week.getDate() + 7);
    const weekStr = week.toISOString().split('T')[0];

    if (filter === 'due')      bills = bills.filter(b => !b.paid && (b.dueDate || b.due) <= today);
    if (filter === 'upcoming') bills = bills.filter(b => !b.paid && (b.dueDate || b.due) > today && (b.dueDate || b.due) <= weekStr);

    bills.sort((a,b) => (a.dueDate || a.due).localeCompare(b.dueDate || b.due));

    const el = document.getElementById('bills-list');
    if (!bills.length) {
      el.innerHTML = `<div class="empty-state"><span class="empty-state-icon">🔔</span><p class="empty-state-text">No bills found for the selected month.</p></div>`;
      return;
    }

    el.innerHTML = `
      <div class="table-wrapper">
        <table class="data-table">
          <thead><tr><th>Bill</th><th>Category</th><th>Due Date</th><th>Amount</th><th>Outstanding</th><th>Status</th><th>Source</th><th></th></tr></thead>
          <tbody>
            ${bills.map(b => {
              const status = getStatus(b);
              const badge = status === 'overdue'   ? '<span class="badge badge-danger">Overdue</span>'
                          : status === 'due-soon'  ? '<span class="badge badge-warning">Due Soon</span>'
                          : status === 'paid'      ? '<span class="badge badge-success">Paid</span>'
                          : '<span class="badge badge-info">Upcoming</span>';
              const outstanding = b.paid ? 0 : b.amount;
              const outstandingColor = outstanding > 0 ? 'color:var(--clr-danger);font-weight:600;' : 'color:var(--clr-success);';
              return `
                <tr>
                  <td><strong>${escHtml(b.name)}</strong></td>
                  <td><span class="chip">${b.category}</span></td>
                  <td>${Helpers.formatDate(b.dueDate || b.due)}</td>
                  <td><strong>${Helpers.formatINR(b.amount || 0)}</strong></td>
                  <td style="${outstandingColor}">${Helpers.formatINR(outstanding)}</td>
                  <td>${badge}</td>
                  <td><span class="chip">${escHtml(b.source || 'Bill Reminders')}</span></td>
                  <td style="white-space:nowrap;">
                    ${b.readonly ? `<button class="btn btn-sm ${b.paid ? 'btn-outline' : 'btn-success'}" onclick="BillsModule._setEmiPaidState('${b.emiKind}','${b.emiItemId}','${b.emiInstallmentId}', ${b.paid ? 'false' : 'true'})">${b.paid ? '↺ Unpaid' : '✓ Paid'}</button>` : ''}
                    ${!b.paid && !b.readonly ? `<button class="btn btn-sm btn-success" onclick="BillsModule._markPaid('${b.id}')">✓ Paid</button>` : ''}
                    ${!b.readonly ? `<button class="btn btn-sm btn-outline" style="margin-left:4px;" onclick="BillsModule._edit('${b.id}')">✏️</button>` : ''}
                    ${!b.readonly ? `<button class="btn btn-sm btn-danger" style="margin-left:4px;" onclick="BillsModule._delete('${b.id}')">🗑</button>` : ''}
                  </td>
                </tr>`;
            }).join('')}
          </tbody>
        </table>
      </div>`;
  }

  function escHtml(str) {
    return str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }

  return {
    render,
    _edit:     id => { const b = getBills().find(x => x.id === id); if(b) openModal(b); },
    _delete:   id => {
      const bill = getBills().find(x => x.id === id);
      if (!bill) return;
      if (!confirm('Delete this bill?')) return;
      RecycleBinService?.trashRecord?.('bills', bill, {
        title: bill.name,
        subtitle: `${Helpers.formatINR(bill.amount || 0)} • ${bill.due || ''}`,
      });
      saveBills(getBills().filter(b => b.id !== id));
      Helpers.toast('Bill moved to recycle bin.', 'warning');
      renderStats();
      renderBillsList();
    },
    _markPaid: markPaid,
    _setEmiPaidState: setEmiPaidState,
    _getBills: getBills,
    getOverdueCount: () => getBills().filter(b => !b.paid && b.due < Helpers.todayISO()).length,
    getPendingTotal:  () => getBills().filter(b => !b.paid).reduce((s,b)=>s+b.amount, 0),
  };
})();
