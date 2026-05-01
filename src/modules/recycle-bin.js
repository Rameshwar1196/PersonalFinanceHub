const RecycleBinService = (() => {
  const STORAGE_KEY = 'recycle_bin';
  const RETENTION_DAYS = 30;
  const SECTION_META = {
    expenses: { label: 'Expenses', icon: '💸', storageKey: 'expenses' },
    investments: { label: 'Investments', icon: '💼', storageKey: 'investments_records' },
    savings: { label: 'Savings Goals', icon: '🎯', storageKey: 'savings_goals' },
    sip: { label: 'SIP Calculator', icon: '📈', storageKey: 'sip_tracker_funds' },
    bills: { label: 'Bill Reminders', icon: '🔔', storageKey: 'bills' },
    notes: { label: 'Notes', icon: '📝', storageKey: 'notes_items' },
    loans: { label: 'Personal Loans', icon: '🤝', storageKey: 'loans_records' },
    emi_credit_card: { label: 'Credit Card EMI', icon: '💳', storageKey: 'credit_card_emi_tracker' },
    emi_personal_loan: { label: 'Personal Loan EMI', icon: '🏦', storageKey: 'personal_loan_emi_tracker' },
  };

  function addDays(dateStr, days) {
    const date = new Date(dateStr + 'T00:00:00');
    date.setDate(date.getDate() + days);
    return date.toISOString().split('T')[0];
  }

  function getItems() {
    const now = Helpers.todayISO();
    const items = Storage.get(STORAGE_KEY, []) || [];
    const active = items.filter(item => String(item?.expiresAt || '') >= now);
    if (active.length !== items.length) {
      Storage.set(STORAGE_KEY, active);
    }
    return active.sort((a, b) => String(b.deletedAt || '').localeCompare(String(a.deletedAt || '')));
  }

  function saveItems(items) {
    Storage.set(STORAGE_KEY, items);
  }

  function trashRecord(section, record, options = {}) {
    const meta = SECTION_META[section];
    if (!record || !meta) return false;
    const items = getItems().filter(item => !(item.section === section && item.recordId === record.id));
    const deletedAt = Helpers.todayISO();
    items.unshift({
      trashId: Helpers.uid(),
      section,
      sectionLabel: meta.label,
      sectionIcon: meta.icon,
      storageKey: meta.storageKey,
      recordId: record.id,
      title: String(options.title || record.name || record.title || record.desc || record.personName || record.bank || 'Untitled').trim() || 'Untitled',
      subtitle: String(options.subtitle || '').trim(),
      deletedAt,
      expiresAt: addDays(deletedAt, RETENTION_DAYS),
      payload: record,
    });
    saveItems(items);
    return true;
  }

  function restoreItem(trashId) {
    const items = getItems();
    const target = items.find(item => item.trashId === trashId);
    if (!target) return false;
    const list = Storage.get(target.storageKey, []) || [];
    if (!Array.isArray(list)) return false;
    if (!list.some(entry => entry?.id === target.recordId)) {
      list.unshift(target.payload);
      Storage.set(target.storageKey, list);
    }
    saveItems(items.filter(item => item.trashId !== trashId));
    return target;
  }

  function deleteForever(trashId) {
    const items = getItems();
    const target = items.find(item => item.trashId === trashId);
    if (!target) return false;
    saveItems(items.filter(item => item.trashId !== trashId));
    return true;
  }

  function emptyExpired() {
    getItems();
  }

  return {
    getItems,
    trashRecord,
    restoreItem,
    deleteForever,
    emptyExpired,
    retentionDays: RETENTION_DAYS,
  };
})();

const RecycleBinModule = (() => {

  function render() {
    RecycleBinService.emptyExpired();
    const container = document.getElementById('module-container');
    if (!container) return;

    const items = RecycleBinService.getItems();
    container.innerHTML = `
      <div class="section-header">
        <h2 class="section-title">🗑 Recycle Bin</h2>
        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
          <span class="badge badge-warning">Auto-delete after ${RecycleBinService.retentionDays} days</span>
        </div>
      </div>

      <div class="stats-grid" style="margin-bottom:20px;">
        <div class="stat-card warning">
          <div class="stat-label">Items in Bin</div>
          <div class="stat-value">${items.length}</div>
        </div>
        <div class="stat-card primary">
          <div class="stat-label">Retention</div>
          <div class="stat-value">${RecycleBinService.retentionDays} days</div>
        </div>
      </div>

      <div class="card">
        <div class="section-header" style="margin-bottom:12px;">
          <span class="card-title" style="font-size:15px;color:var(--clr-text);">Deleted Records</span>
        </div>
        <div id="recycle-bin-list"></div>
      </div>
    `;

    const listEl = document.getElementById('recycle-bin-list');
    if (!listEl) return;

    if (!items.length) {
      listEl.innerHTML = '<div class="empty-state"><span class="empty-state-icon">🗑</span><p class="empty-state-text">Recycle bin is empty.</p></div>';
      return;
    }

    listEl.innerHTML = `
      <div class="table-wrapper">
        <table class="data-table">
          <thead>
            <tr>
              <th>Section</th>
              <th>Item</th>
              <th>Deleted On</th>
              <th>Deletes In</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            ${items.map(item => `
              <tr>
                <td><span class="chip">${item.sectionIcon} ${item.sectionLabel}</span></td>
                <td>
                  <strong>${escapeHtml(item.title)}</strong>
                  ${item.subtitle ? `<div style="font-size:12px;color:var(--clr-text-muted);margin-top:4px;">${escapeHtml(item.subtitle)}</div>` : ''}
                </td>
                <td>${Helpers.formatDate(item.deletedAt)}</td>
                <td>${formatRemainingDays(item.expiresAt)}</td>
                <td style="white-space:nowrap;text-align:right;">
                  <button type="button" class="btn btn-outline btn-sm" onclick="RecycleBinModule._restore('${item.trashId}')">Restore</button>
                  <button type="button" class="btn btn-danger btn-sm" style="margin-left:6px;" onclick="RecycleBinModule._deleteForever('${item.trashId}')">Delete Forever</button>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  function formatRemainingDays(expiresAt) {
    if (!Helpers.isValidISODate(expiresAt)) return '-';
    const diff = Math.max(0, Math.ceil((new Date(expiresAt + 'T00:00:00') - new Date(Helpers.todayISO() + 'T00:00:00')) / 86400000));
    return diff === 1 ? '1 day' : `${diff} days`;
  }

  function escapeHtml(value) {
    return String(value || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  return {
    render,
    _restore: trashId => {
      const restored = RecycleBinService.restoreItem(trashId);
      if (!restored) {
        Helpers.toast('Recycle bin item not found.', 'error');
        return;
      }
      Helpers.toast(`${restored.sectionLabel} item restored.`, 'success');
      render();
    },
    _deleteForever: trashId => {
      if (!confirm('Delete this item permanently from recycle bin?')) return;
      if (RecycleBinService.deleteForever(trashId)) {
        Helpers.toast('Item deleted permanently.', 'warning');
        render();
      }
    },
  };
})();
