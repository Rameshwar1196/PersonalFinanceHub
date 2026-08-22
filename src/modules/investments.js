/**
 * Investments Module
 */
const InvestmentsModule = (() => {
  const STORAGE_KEY = 'investments_records';
  const MAX_DOC_SIZE_BYTES = 1024 * 1024;
  const MAX_DOC_COUNT = 3;
  const HISTORY_COLLAPSE_LIMIT = 6;
  let pendingUploadDocs = [];
  const collapsedInvestmentIds = new Set();
  let selectedInvestmentId = null;
  const historyExpandedState = new Map();
  const historySectionCollapsedState = new Map();
  let historyUndoState = null;
  let historyUndoTimer = null;
  let activeHistoryModalId = '';

  function getInvestments() {
    const items = Storage.get(STORAGE_KEY, []);
    return Array.isArray(items) ? items.map(applyComputedFieldsToInvestment) : [];
  }

  function saveInvestments(items) {
    const normalized = Array.isArray(items) ? items.map(applyComputedFieldsToInvestment) : [];
    Storage.set(STORAGE_KEY, normalized);
  }

  function isPremiumDrivenInvestment(item) {
    const category = String(item?.category || '').toLowerCase();
    return category === 'lic' || category === 'term-life';
  }

  function getPaidPremiumTotal(item) {
    const history = Array.isArray(item?.paymentHistory) ? item.paymentHistory : [];
    const total = history.reduce((sum, entry) => {
      if (!entry) return sum;
      const amount = Number(entry.amount) || 0;
      return amount > 0 ? sum + amount : sum;
    }, 0);
    return Math.round(total * 100) / 100;
  }

  function applyComputedFieldsToInvestment(item) {
    if (!item || typeof item !== 'object') return item;
    if (!isPremiumDrivenInvestment(item)) {
      return {
        ...item,
        value: Math.max(0, Number(item.value) || 0),
      };
    }
    return {
      ...item,
      value: getPaidPremiumTotal(item),
    };
  }

  function render() {
    const container = document.getElementById('module-container');
    if (!container) return;

    container.innerHTML = `
      <div class="investments-page">
        <div class="section-header">
          <h2 class="section-title">Investments</h2>
          <button class="btn btn-primary" id="inv-add-btn">+ Add Investment</button>
        </div>

        <div id="inv-summary" class="stats-grid"></div>

        <div class="section-header" style="margin-top:16px;">
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" class="btn btn-outline btn-sm inv-filter active" data-filter="all">All</button>
            <button type="button" class="btn btn-outline btn-sm inv-filter" data-filter="lic">🛡 LIC</button>
            <button type="button" class="btn btn-outline btn-sm inv-filter" data-filter="term-life">Term Life</button>
            <button type="button" class="btn btn-outline btn-sm inv-filter" data-filter="other">Other</button>
            <button type="button" class="btn btn-outline btn-sm" id="inv-bulk-generate-btn">Bulk Update</button>
          </div>
        </div>

        <div id="inv-grid" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:16px;"></div>
      </div>

      <div id="inv-modal" class="modal-overlay" style="display:none;">
        <div class="modal" style="max-height:85vh;overflow-y:auto;">
          <div class="modal-header">
            <h3 class="modal-title" id="inv-modal-title">Add Investment</h3>
            <button class="modal-close" id="inv-modal-close">x</button>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="inv-category">Type</label>
              <select id="inv-category" class="form-control">
                <option value="lic">LIC</option>
                <option value="term-life">Term Life</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="inv-name">Plan / Investment Name</label>
              <input id="inv-name" type="text" class="form-control" placeholder="e.g. Jeevan Anand, Index Fund" />
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="inv-provider">Provider</label>
              <input id="inv-provider" type="text" class="form-control" placeholder="e.g. LIC, HDFC Life" />
            </div>
            <div class="form-group">
              <label class="form-label" for="inv-value">Current Value (INR) - Auto from paid premiums (LIC/Term)</label>
              <input id="inv-value" type="number" class="form-control" min="0" step="1" placeholder="0" readonly />
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="inv-premium-per-due">Premium Amount Per Due (INR)</label>
              <input id="inv-premium-per-due" type="number" class="form-control" min="0" step="1" placeholder="0" />
              <label class="form-label" for="inv-annual-premium" style="margin-top:8px;">Annual Premium / Contribution (INR) - Auto</label>
              <input id="inv-annual-premium" type="number" class="form-control" min="0" step="1" placeholder="0" readonly />
            </div>
            <div class="form-group">
              <label class="form-label" for="inv-next-due">Next Due Date (Auto from Plan)</label>
              <input id="inv-next-due" type="date" class="form-control" min="1000-01-01" max="9999-12-31" readonly />
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="inv-frequency">Premium Frequency</label>
              <select id="inv-frequency" class="form-control">
                <option value="monthly">Monthly</option>
                <option value="quarterly">Quarterly</option>
                <option value="half-yearly">Half-Yearly</option>
                <option value="yearly" selected>Yearly</option>
              </select>
              <div id="inv-premium-breakup" style="font-size:12px;color:var(--clr-text-muted);margin-top:6px;">Per due premium: ₹0 (Yearly)</div>
            </div>
            <div class="form-group">
              <label class="form-label" for="inv-docs">Upload Documents (PDF/Image)</label>
              <input id="inv-docs" type="file" class="form-control" accept=".pdf,.png,.jpg,.jpeg,.webp" multiple />
              <div id="inv-docs-hint" style="font-size:12px;color:var(--clr-text-muted);margin-top:4px;">Max ${MAX_DOC_COUNT} files, up to 1MB each.</div>
              <div id="inv-docs-list" style="margin-top:8px;"></div>
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="inv-start-date">Start Date</label>
              <input id="inv-start-date" type="date" class="form-control" min="1000-01-01" max="9999-12-31" />
            </div>
            <div class="form-group">
              <label class="form-label" for="inv-maturity-date">Maturity Date</label>
              <input id="inv-maturity-date" type="date" class="form-control" min="1000-01-01" max="9999-12-31" />
            </div>
          </div>

          <div class="form-group">
            <label class="form-label" for="inv-notes">Notes</label>
            <textarea id="inv-notes" class="form-control" rows="3" placeholder="Optional notes"></textarea>
          </div>

          <div id="inv-bulk-history-toggle-wrap" style="display:none;margin-top:8px;display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" class="btn btn-outline btn-sm" id="inv-open-manage-btn">Open Manage Page</button>
          </div>

          <div style="display:flex;gap:12px;justify-content:flex-end;margin-top:8px;">
            <button class="btn btn-outline" id="inv-cancel-btn">Cancel</button>
            <button class="btn btn-primary" id="inv-save-btn" data-edit-id="">Save</button>
          </div>
        </div>
      </div>

      <div id="inv-contrib-modal" class="modal-overlay" style="display:none;">
        <div class="modal">
          <div class="modal-header">
            <h3 class="modal-title">Add Contribution</h3>
            <button class="modal-close" id="inv-contrib-close">x</button>
          </div>
          <div class="form-group">
            <label class="form-label" for="inv-contrib-amount">Amount (INR)</label>
            <input id="inv-contrib-amount" type="number" class="form-control" min="1" step="1" placeholder="0" />
            <input id="inv-contrib-id" type="hidden" />
          </div>
          <div style="display:flex;gap:12px;justify-content:flex-end;margin-top:8px;">
            <button class="btn btn-outline" id="inv-contrib-cancel">Cancel</button>
            <button class="btn btn-success" id="inv-contrib-save">Add</button>
          </div>
        </div>
      </div>

      <div id="inv-doc-preview-modal" class="modal-overlay" style="display:none;">
        <div class="modal" style="max-width:900px;width:95%;">
          <div class="modal-header">
            <h3 class="modal-title" id="inv-doc-preview-title">Document Preview</h3>
            <button class="modal-close" id="inv-doc-preview-close">x</button>
          </div>
          <div id="inv-doc-preview-body" style="max-height:70vh;overflow:auto;"></div>
          <div style="display:flex;justify-content:flex-end;margin-top:12px;">
            <button class="btn btn-outline" id="inv-doc-preview-close-btn">Close</button>
          </div>
        </div>
      </div>

      <div id="inv-history-modal" class="modal-overlay" style="display:none;">
        <div class="modal" style="max-width:820px;width:95%;max-height:82vh;overflow:hidden;display:flex;flex-direction:column;">
          <div class="modal-header">
            <h3 class="modal-title" id="inv-history-title">Premium History</h3>
            <button class="modal-close" id="inv-history-close">x</button>
          </div>
          <div id="inv-history-body" style="overflow-y:auto;max-height:calc(82vh - 120px);"></div>
          <div style="display:flex;justify-content:flex-end;margin-top:12px;">
            <button class="btn btn-outline" id="inv-history-close-btn">Close</button>
          </div>
        </div>
      </div>

      <div id="inv-bulk-update-modal" class="modal-overlay" style="display:none;">
        <div class="modal" style="max-width:900px;max-height:85vh;overflow-y:auto;">
          <div class="modal-header">
            <h3 class="modal-title">Update and Generate Premium Plan</h3>
            <button class="modal-close" id="inv-bulk-update-close">x</button>
          </div>

          <div style="margin-bottom:16px;border:1px solid var(--clr-border);border-radius:var(--radius-md);padding:12px;background:var(--clr-surface-alt);">
            <div style="display:flex;align-items:center;gap:10px;margin-bottom:12px;">
              <input type="checkbox" id="inv-bulk-create-new" style="width:18px;height:18px;cursor:pointer;" />
              <label for="inv-bulk-create-new" style="cursor:pointer;font-weight:600;">Create New Investment Account</label>
            </div>

            <div id="inv-bulk-create-fields" style="display:none;gap:12px;flex-wrap:wrap;">
              <div class="form-group" style="flex:1;min-width:200px;">
                <label class="form-label" for="inv-bulk-create-name">Investment Name</label>
                <input type="text" id="inv-bulk-create-name" class="form-control" placeholder="e.g., LIC Plan, Term Cover" />
              </div>
              <div class="form-group" style="flex:1;min-width:200px;">
                <label class="form-label" for="inv-bulk-create-provider">Provider</label>
                <input type="text" id="inv-bulk-create-provider" class="form-control" placeholder="e.g., LIC, HDFC Life" />
              </div>
            </div>
          </div>

          <div style="margin-bottom:16px;">
            <div style="font-size:13px;color:var(--clr-text-muted);margin-bottom:12px;">Select an existing investment to update its premium plan:</div>
            <div style="max-height:180px;overflow-y:auto;border:1px solid var(--clr-border);border-radius:var(--radius-md);padding:10px;" id="inv-bulk-update-list"></div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="inv-bulk-category">Investment Type</label>
              <select id="inv-bulk-category" class="form-control">
                <option value="lic">LIC</option>
                <option value="term-life">Term Life</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="inv-bulk-frequency">Frequency</label>
              <select id="inv-bulk-frequency" class="form-control">
                <option value="monthly">Monthly</option>
                <option value="quarterly">Quarterly</option>
                <option value="half-yearly">Half-Yearly</option>
                <option value="yearly" selected>Yearly</option>
              </select>
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="inv-bulk-amount">Annual Premium (₹)</label>
              <input type="text" inputmode="decimal" id="inv-bulk-amount" class="form-control" placeholder="e.g., 225000 or 2,25,000" />
              <div id="inv-bulk-per-due-hint" style="font-size:12px;color:var(--clr-text-muted);margin-top:6px;">Per due premium: ₹0</div>
            </div>
            <div class="form-group">
              <label class="form-label" for="inv-bulk-paid-until">Paid Until Date (optional)</label>
              <input type="date" id="inv-bulk-paid-until" class="form-control" min="1000-01-01" max="9999-12-31" />
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="inv-bulk-start-date">Investment Start Date</label>
              <input type="date" id="inv-bulk-start-date" class="form-control" min="1000-01-01" max="9999-12-31" />
            </div>
            <div class="form-group">
              <label class="form-label" for="inv-bulk-end-date">Investment End Date</label>
              <input type="date" id="inv-bulk-end-date" class="form-control" min="1000-01-01" max="9999-12-31" />
            </div>
          </div>

          <div style="background:var(--clr-surface-alt);padding:12px;border-radius:var(--radius-md);margin-bottom:12px;">
            <div style="display:flex;gap:16px;flex-wrap:wrap;">
              <div style="flex:1;min-width:150px;">
                <div style="font-size:12px;color:var(--clr-text-muted);margin-bottom:4px;">Total Investments</div>
                <div style="font-size:20px;font-weight:700;color:var(--clr-primary);" id="inv-bulk-total-count">0</div>
              </div>
              <div style="flex:1;min-width:150px;">
                <div style="font-size:12px;color:var(--clr-text-muted);margin-bottom:4px;">Planned Premium Total</div>
                <div style="font-size:20px;font-weight:700;color:var(--clr-primary);" id="inv-bulk-total-amount">₹0</div>
              </div>
              <div style="flex:1;min-width:150px;">
                <div style="font-size:12px;color:var(--clr-text-muted);margin-bottom:4px;">Paid / Unpaid</div>
                <div style="font-size:16px;font-weight:700;">
                  <span style="color:var(--clr-success);" id="inv-bulk-paid-count">0</span> / <span style="color:var(--clr-danger);" id="inv-bulk-unpaid-count">0</span>
                </div>
              </div>
            </div>
          </div>

          <div style="display:flex;gap:12px;justify-content:flex-end;margin-top:12px;">
            <button class="btn btn-outline" id="inv-bulk-update-cancel">Cancel</button>
            <button class="btn btn-primary" id="inv-bulk-update-apply">Update and Generate Plan</button>
          </div>
        </div>
      </div>
    `;

    document.getElementById('inv-add-btn')?.addEventListener('click', () => openModal());
    document.getElementById('inv-grid')?.addEventListener('click', e => {
      if (e.target.closest('button, a, input, select, label')) return;
      const tile = e.target.closest('.inv-tile');
      if (!tile) return;
      selectedInvestmentId = selectedInvestmentId === tile.dataset.invId ? null : tile.dataset.invId;
      renderCards(getActiveFilter());
    });
    document.getElementById('inv-modal-close')?.addEventListener('click', closeModal);
    document.getElementById('inv-cancel-btn')?.addEventListener('click', closeModal);
    document.getElementById('inv-save-btn')?.addEventListener('click', saveInvestment);

    document.getElementById('inv-contrib-close')?.addEventListener('click', closeContributionModal);
    document.getElementById('inv-contrib-cancel')?.addEventListener('click', closeContributionModal);
    document.getElementById('inv-contrib-save')?.addEventListener('click', saveContribution);
    document.getElementById('inv-docs')?.addEventListener('change', updateDocumentHint);
    document.getElementById('inv-frequency')?.addEventListener('change', updatePremiumBreakupPreview);
    document.getElementById('inv-premium-per-due')?.addEventListener('input', updatePremiumBreakupPreview);
    document.getElementById('inv-doc-preview-close')?.addEventListener('click', closeDocPreviewModal);
    document.getElementById('inv-doc-preview-close-btn')?.addEventListener('click', closeDocPreviewModal);
    document.getElementById('inv-history-close')?.addEventListener('click', closeHistoryModal);
    document.getElementById('inv-history-close-btn')?.addEventListener('click', closeHistoryModal);
    document.getElementById('inv-open-manage-btn')?.addEventListener('click', openManageFromEditModal);
    document.getElementById('inv-bulk-generate-btn')?.addEventListener('click', () => openBulkUpdateModal(''));
    document.getElementById('inv-bulk-update-close')?.addEventListener('click', closeBulkUpdateModal);
    document.getElementById('inv-bulk-update-cancel')?.addEventListener('click', closeBulkUpdateModal);
    document.getElementById('inv-bulk-update-apply')?.addEventListener('click', applyBulkUpdatePlans);
    document.getElementById('inv-bulk-create-new')?.addEventListener('change', event => {
      const showCreate = Boolean(event.target?.checked);
      const fields = document.getElementById('inv-bulk-create-fields');
      if (fields) fields.style.display = showCreate ? 'flex' : 'none';
      if (showCreate) {
        document.querySelectorAll('.inv-bulk-check').forEach(el => {
          el.checked = false;
        });
      } else {
        syncBulkFormFromSelection();
      }
    });

    document.querySelectorAll('.inv-filter').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.inv-filter').forEach(x => x.classList.remove('active'));
        btn.classList.add('active');
        renderCards(btn.dataset.filter || 'all');
      });
    });

    Helpers.enforceDateInput('inv-next-due');
    Helpers.enforceDateInput('inv-start-date');
    Helpers.enforceDateInput('inv-maturity-date');
    Helpers.enforceDateInput('inv-bulk-paid-until');
    Helpers.enforceDateInput('inv-bulk-start-date');
    Helpers.enforceDateInput('inv-bulk-end-date');

    renderSummary();
    renderCards('all');
    updatePremiumBreakupPreview();
  }

  function openModal(item = null) {
    document.getElementById('inv-modal-title').textContent = item ? 'Edit Investment' : 'Add Investment';
    document.getElementById('inv-category').value = item?.category || 'lic';
    document.getElementById('inv-name').value = item?.name || '';
    document.getElementById('inv-provider').value = item?.provider || '';
    document.getElementById('inv-value').value = item?.value || '';
    document.getElementById('inv-premium-per-due').value = getPremiumPerDue(item?.annualPremium || 0, item?.frequency || 'yearly') || '';
    document.getElementById('inv-annual-premium').value = item?.annualPremium || '';
    document.getElementById('inv-next-due').value = item?.nextDue || '';
    document.getElementById('inv-frequency').value = item?.frequency || 'yearly';
    document.getElementById('inv-start-date').value = item?.startDate || '';
    document.getElementById('inv-maturity-date').value = item?.maturityDate || '';
    document.getElementById('inv-notes').value = item?.notes || '';
    const bulkToggleWrapEl = document.getElementById('inv-bulk-history-toggle-wrap');
    const canBulkEdit = Boolean(item?.id);
    if (bulkToggleWrapEl) bulkToggleWrapEl.style.display = canBulkEdit ? 'block' : 'none';
    pendingUploadDocs = Array.isArray(item?.documents) ? [...item.documents] : [];
    updateDocumentHint();
    renderDocumentManager();
    document.getElementById('inv-save-btn').dataset.editId = item?.id || '';
    document.getElementById('inv-modal').style.display = 'flex';
    updatePremiumBreakupPreview();
  }

  function getFrequencyCyclesPerYear(frequency) {
    const f = String(frequency || 'yearly').toLowerCase();
    if (f === 'monthly') return 12;
    if (f === 'quarterly') return 4;
    if (f === 'half-yearly') return 2;
    return 1;
  }

  function getFrequencyLabel(frequency) {
    const f = String(frequency || 'yearly').toLowerCase();
    if (f === 'monthly') return 'Monthly';
    if (f === 'quarterly') return 'Quarterly';
    if (f === 'half-yearly') return 'Half-Yearly';
    return 'Yearly';
  }

  function getPremiumPerDue(annualPremium, frequency) {
    const annual = Math.max(0, Number(annualPremium) || 0);
    const cycles = getFrequencyCyclesPerYear(frequency);
    if (!cycles) return 0;
    return Math.round((annual / cycles) * 100) / 100;
  }

  function normalizeDateInput(value) {
    const raw = String(value || '').trim();
    if (!raw) return '';
    if (Helpers.isValidISODate(raw)) return raw;

    const slashParts = raw.split('/');
    if (slashParts.length === 3) {
      const [d, m, y] = slashParts;
      const candidate = `${String(y || '').padStart(4, '0')}-${String(m || '').padStart(2, '0')}-${String(d || '').padStart(2, '0')}`;
      return Helpers.isValidISODate(candidate) ? candidate : '';
    }

    const dashParts = raw.split('-');
    if (dashParts.length === 3 && String(dashParts[0] || '').length === 2 && String(dashParts[2] || '').length === 4) {
      const [d, m, y] = dashParts;
      const candidate = `${String(y || '').padStart(4, '0')}-${String(m || '').padStart(2, '0')}-${String(d || '').padStart(2, '0')}`;
      return Helpers.isValidISODate(candidate) ? candidate : '';
    }

    return '';
  }

  function getAnnualPremiumFromPerDue(perDuePremium, frequency) {
    const perDue = Math.max(0, Number(perDuePremium) || 0);
    const cycles = getFrequencyCyclesPerYear(frequency);
    return Math.round(perDue * cycles * 100) / 100;
  }

  function isAmountDueNow(nextDue) {
    return Helpers.isValidISODate(nextDue || '') && String(nextDue) <= Helpers.todayISO();
  }

  function updatePremiumBreakupPreview() {
    const previewEl = document.getElementById('inv-premium-breakup');
    if (!previewEl) return;

    const perDuePremium = Math.max(0, parseFloat(document.getElementById('inv-premium-per-due')?.value || '0') || 0);
    const frequency = document.getElementById('inv-frequency')?.value || 'yearly';
    const annualPremium = getAnnualPremiumFromPerDue(perDuePremium, frequency);
    const annualEl = document.getElementById('inv-annual-premium');
    if (annualEl) {
      annualEl.value = String(Math.round(annualPremium));
    }
    previewEl.textContent = `Per due premium: ${Helpers.formatINR(Math.round(perDuePremium))} (${getFrequencyLabel(frequency)})`;
  }

  function closeModal() {
    const modal = document.getElementById('inv-modal');
    if (modal) modal.style.display = 'none';
    pendingUploadDocs = [];
  }

  function openManageFromEditModal() {
    const editId = document.getElementById('inv-save-btn')?.dataset?.editId || '';
    if (!editId) {
      Helpers.toast('Save investment first, then open Manage page.', 'warning');
      return;
    }
    closeModal();
    openHistoryModal(editId);
  }

  function openBulkUpdateModal(preselectedId = '') {
    const modal = document.getElementById('inv-bulk-update-modal');
    if (!modal) return;

    const items = getInvestments();
    const selectedItem = preselectedId ? items.find(item => item.id === preselectedId) : null;
    const fallbackSelectedId = preselectedId || selectedItem?.id || items[0]?.id || '';
    const listEl = document.getElementById('inv-bulk-update-list');
    if (listEl) {
      listEl.innerHTML = items.map(item => `
        <div style="display:flex;align-items:center;gap:10px;padding:8px;border-bottom:1px solid var(--clr-border);">
          <input type="radio" name="inv-bulk-selected-item" class="inv-bulk-check" data-item-id="${item.id}" ${fallbackSelectedId && fallbackSelectedId === item.id ? 'checked' : ''} />
          <div style="flex:1;">
            <div style="font-weight:600;font-size:14px;">${escapeHtml(item.name)}</div>
            <div style="font-size:12px;color:var(--clr-text-muted);">${escapeHtml(item.provider || 'Unknown')} • ${escapeHtml(item.frequency || 'yearly')}</div>
          </div>
        </div>
      `).join('') || '<div style="font-size:12px;color:var(--clr-text-muted);">No investments found. Use create new option.</div>';
    }

    document.getElementById('inv-bulk-create-new').checked = false;
    document.getElementById('inv-bulk-create-name').value = '';
    document.getElementById('inv-bulk-create-provider').value = '';
    document.getElementById('inv-bulk-create-fields').style.display = 'none';
    document.getElementById('inv-bulk-category').value = selectedItem?.category || 'lic';
    document.getElementById('inv-bulk-frequency').value = selectedItem?.frequency || 'yearly';
    document.getElementById('inv-bulk-amount').value = selectedItem?.annualPremium || '';
    document.getElementById('inv-bulk-start-date').value = selectedItem?.startDate || Helpers.todayISO();
    document.getElementById('inv-bulk-end-date').value = selectedItem?.maturityDate || '';
    document.getElementById('inv-bulk-paid-until').value = selectedItem?.lastPremiumPaidAt || '';

    if (!items.length) {
      document.getElementById('inv-bulk-create-new').checked = true;
      document.getElementById('inv-bulk-create-fields').style.display = 'flex';
      document.getElementById('inv-bulk-start-date').value = Helpers.todayISO();
    } else if (fallbackSelectedId) {
      syncBulkFormFromSelection(fallbackSelectedId);
    }

    if (!modal.dataset.previewBound) {
      ['inv-bulk-frequency', 'inv-bulk-amount', 'inv-bulk-start-date', 'inv-bulk-end-date', 'inv-bulk-paid-until'].forEach(id => {
        document.getElementById(id)?.addEventListener('input', updateBulkPreview);
        document.getElementById(id)?.addEventListener('change', updateBulkPreview);
      });
      modal.dataset.previewBound = '1';
    }

    if (!modal.dataset.selectionBound) {
      listEl?.addEventListener('change', event => {
        const target = event.target;
        if (!target?.classList?.contains('inv-bulk-check')) return;
        document.getElementById('inv-bulk-create-new').checked = false;
        document.getElementById('inv-bulk-create-fields').style.display = 'none';
        syncBulkFormFromSelection(target.dataset.itemId || '');
      });
      modal.dataset.selectionBound = '1';
    }

    updateBulkPreview();
    modal.style.display = 'flex';
  }

  function syncBulkFormFromSelection(preferredId = '') {
    const items = getInvestments();
    const selectedId = preferredId || document.querySelector('.inv-bulk-check:checked')?.dataset?.itemId || '';
    if (!selectedId) {
      updateBulkPreview();
      return;
    }

    const item = items.find(entry => entry.id === selectedId);
    if (!item) {
      updateBulkPreview();
      return;
    }

    document.getElementById('inv-bulk-category').value = item.category || 'lic';
    document.getElementById('inv-bulk-frequency').value = item.frequency || 'yearly';
    document.getElementById('inv-bulk-amount').value = item.annualPremium || '';
    document.getElementById('inv-bulk-start-date').value = item.startDate || Helpers.todayISO();
    document.getElementById('inv-bulk-end-date').value = item.maturityDate || '';
    document.getElementById('inv-bulk-paid-until').value = item.lastPremiumPaidAt || '';
    updateBulkPreview();
  }

  function closeBulkUpdateModal() {
    const modal = document.getElementById('inv-bulk-update-modal');
    if (!modal) return;
    modal.style.display = 'none';
  }

  function updateBulkPreview() {
    const annualPremium = parseInvestmentMoney(document.getElementById('inv-bulk-amount')?.value || '0');
    const startDate = document.getElementById('inv-bulk-start-date')?.value || '';
    const endDate = document.getElementById('inv-bulk-end-date')?.value || '';
    const paidUntil = document.getElementById('inv-bulk-paid-until')?.value || '';
    const frequency = document.getElementById('inv-bulk-frequency')?.value || 'yearly';
    const perDue = getPremiumPerDue(annualPremium, frequency);
    const perDueHint = document.getElementById('inv-bulk-per-due-hint');
    if (perDueHint) {
      perDueHint.textContent = `Per due premium: ${Helpers.formatINR(Math.round(perDue))}`;
    }

    if (!annualPremium || !Helpers.isValidISODate(startDate) || !Helpers.isValidISODate(endDate) || startDate > endDate) {
      document.getElementById('inv-bulk-total-count').textContent = '0';
      document.getElementById('inv-bulk-total-amount').textContent = '₹0';
      document.getElementById('inv-bulk-paid-count').textContent = '0';
      document.getElementById('inv-bulk-unpaid-count').textContent = '0';
      return;
    }

    const dueDates = buildDueDatesForRange(startDate, endDate, frequency);
    const paidCount = paidUntil && Helpers.isValidISODate(paidUntil)
      ? dueDates.filter(d => d <= paidUntil).length
      : 0;
    const unpaidCount = Math.max(0, dueDates.length - paidCount);
    const totalAmount = dueDates.length * perDue;

    document.getElementById('inv-bulk-total-count').textContent = String(dueDates.length);
    document.getElementById('inv-bulk-total-amount').textContent = Helpers.formatINR(Math.round(totalAmount));
    document.getElementById('inv-bulk-paid-count').textContent = String(paidCount);
    document.getElementById('inv-bulk-unpaid-count').textContent = String(unpaidCount);
  }

  function applyBulkUpdatePlans() {
    const isCreateNew = document.getElementById('inv-bulk-create-new')?.checked || false;
    const selectedId = document.querySelector('.inv-bulk-check:checked')?.dataset?.itemId || '';
    const items = getInvestments();
    const effectiveSelectedId = selectedId || (!isCreateNew && items.length === 1 ? items[0].id : '');

    if (!isCreateNew && !effectiveSelectedId) {
      Helpers.toast('Select one existing investment or choose create new.', 'warning');
      return;
    }

    const category = document.getElementById('inv-bulk-category')?.value || 'other';
    const frequency = document.getElementById('inv-bulk-frequency')?.value || 'yearly';
    const annualPremium = parseInvestmentMoney(document.getElementById('inv-bulk-amount')?.value || '0');
    const startDate = document.getElementById('inv-bulk-start-date')?.value || '';
    const endDate = document.getElementById('inv-bulk-end-date')?.value || '';
    const paidUntil = document.getElementById('inv-bulk-paid-until')?.value || '';

    if (annualPremium <= 0) {
      Helpers.toast('Enter valid annual premium.', 'warning');
      return;
    }
    if (!Helpers.isValidISODate(startDate) || !Helpers.isValidISODate(endDate) || startDate > endDate) {
      Helpers.toast('Enter valid start/end dates.', 'error');
      return;
    }
    if (paidUntil && !Helpers.isValidISODate(paidUntil)) {
      Helpers.toast('Paid until date is invalid.', 'error');
      return;
    }

    const dueDates = buildDueDatesForRange(startDate, endDate, frequency);
    if (!dueDates.length) {
      Helpers.toast('No schedule generated for selected range.', 'warning');
      return;
    }

    const perDuePremium = getPremiumPerDue(annualPremium, frequency);

    const paidSet = new Set((paidUntil && Helpers.isValidISODate(paidUntil)) ? dueDates.filter(d => d <= paidUntil) : []);
    const paidCount = paidSet.size;
    const unpaidCount = Math.max(0, dueDates.length - paidCount);
    const nextDue = dueDates.find(d => !paidSet.has(d)) || bumpByFrequency(dueDates[dueDates.length - 1], frequency);

    let nextItems = items;
    if (isCreateNew) {
      const name = (document.getElementById('inv-bulk-create-name')?.value || '').trim();
      const provider = (document.getElementById('inv-bulk-create-provider')?.value || '').trim();
      if (!name || !provider) {
        Helpers.toast('Enter investment name and provider for new account.', 'error');
        return;
      }

      const paymentHistory = dueDates
        .filter(d => paidSet.has(d))
        .map(dueDate => ({ id: Helpers.uid(), dueDate, amount: perDuePremium, paidAt: paidUntil || dueDate, status: 'paid' }));

      nextItems.unshift({
        id: Helpers.uid(),
        category,
        name,
        provider,
        value: 0,
        annualPremium,
        nextDue,
        frequency,
        startDate,
        maturityDate: endDate,
        documents: [],
        lastPremiumPaidAt: paidUntil || '',
        paymentHistory,
        notes: '',
        createdAt: Helpers.todayISO(),
      });
    }

    if (effectiveSelectedId) {
      nextItems = nextItems.map(item => {
        if (item.id !== effectiveSelectedId) return item;
        const paymentHistory = dueDates
          .filter(d => paidSet.has(d))
          .map(dueDate => ({ id: Helpers.uid(), dueDate, amount: perDuePremium, paidAt: paidUntil || dueDate, status: 'paid' }));
        return {
          ...item,
          category,
          frequency,
          annualPremium,
          startDate,
          maturityDate: endDate,
          nextDue,
          lastPremiumPaidAt: paidUntil || item.lastPremiumPaidAt || '',
          paymentHistory,
        };
      });
    }

    saveInvestments(nextItems);
    renderSummary();
    renderCards(getActiveFilter());
    closeBulkUpdateModal();
    Helpers.toast(`Generated ${dueDates.length} schedule entries. Paid: ${paidCount}, Unpaid: ${unpaidCount}.`, 'success');
  }

  function openDocPreviewModal(doc) {
    if (!doc?.dataUrl) {
      Helpers.toast('Document preview is not available.', 'warning');
      return;
    }
    const modal = document.getElementById('inv-doc-preview-modal');
    const title = document.getElementById('inv-doc-preview-title');
    const body = document.getElementById('inv-doc-preview-body');
    if (!modal || !title || !body) return;

    title.textContent = doc.name || 'Document Preview';

    const mime = String(doc.type || '').toLowerCase();
    if (mime.startsWith('image/')) {
      body.innerHTML = `<img src="${doc.dataUrl}" alt="${escapeHtml(doc.name || 'Document')}" style="max-width:100%;height:auto;border-radius:8px;" />`;
    } else if (mime.includes('pdf')) {
      body.innerHTML = `<iframe src="${doc.dataUrl}" title="${escapeHtml(doc.name || 'PDF Preview')}" style="width:100%;height:65vh;border:1px solid var(--clr-border);border-radius:8px;"></iframe>`;
    } else {
      body.innerHTML = `
        <div style="padding:12px;background:var(--clr-surface-alt);border-radius:var(--radius-sm);">
          Preview not supported for this file type.<br/>
          <a href="${doc.dataUrl}" download="${escapeHtml(doc.name || 'document')}" class="btn btn-outline btn-sm" style="margin-top:8px;">Download file</a>
        </div>
      `;
    }

    modal.style.display = 'flex';
  }

  function closeDocPreviewModal() {
    const modal = document.getElementById('inv-doc-preview-modal');
    const body = document.getElementById('inv-doc-preview-body');
    if (body) body.innerHTML = '';
    if (modal) modal.style.display = 'none';
  }

  async function saveInvestment() {
    const category = document.getElementById('inv-category')?.value || 'other';
    const name = (document.getElementById('inv-name')?.value || '').trim();
    const provider = (document.getElementById('inv-provider')?.value || '').trim();
    const frequency = document.getElementById('inv-frequency')?.value || 'yearly';
    const premiumPerDue = Math.max(0, parseFloat(document.getElementById('inv-premium-per-due')?.value || '0') || 0);
    const annualPremium = getAnnualPremiumFromPerDue(premiumPerDue, frequency);
    let nextDue = '';
    const startDate = document.getElementById('inv-start-date')?.value || '';
    const maturityDate = document.getElementById('inv-maturity-date')?.value || '';
    const notes = (document.getElementById('inv-notes')?.value || '').trim();
    const editId = document.getElementById('inv-save-btn')?.dataset.editId || '';
    const docFiles = Array.from(document.getElementById('inv-docs')?.files || []);

    if (!name || !provider) {
      Helpers.toast('Please enter name and provider.', 'error');
      return;
    }

    if (startDate && !Helpers.isValidISODate(startDate)) {
      Helpers.toast('Start date is invalid. Year must be 4 digits.', 'error');
      return;
    }
    if (maturityDate && !Helpers.isValidISODate(maturityDate)) {
      Helpers.toast('Maturity date is invalid. Year must be 4 digits.', 'error');
      return;
    }

    if (!frequency) {
      Helpers.toast('Please choose a premium frequency.', 'error');
      return;
    }

    if (!startDate || !maturityDate) {
      Helpers.toast('Start and maturity dates are required to generate the full premium plan.', 'error');
      return;
    }

    if (startDate > maturityDate) {
      Helpers.toast('Start date must be before or equal to maturity date.', 'error');
      return;
    }

    if (premiumPerDue <= 0) {
      Helpers.toast('Enter premium amount per due to generate the plan.', 'error');
      return;
    }

    const availableSlots = Math.max(0, MAX_DOC_COUNT - pendingUploadDocs.length);
    if (docFiles.length > availableSlots && availableSlots === 0) {
      Helpers.toast(`You already have ${MAX_DOC_COUNT} documents. Remove one to upload a new file.`, 'warning');
    }
    const uploadedDocs = await readFilesAsDataUrls(docFiles, availableSlots);
    const documents = pendingUploadDocs.concat(uploadedDocs).slice(0, MAX_DOC_COUNT);

    const dueDates = buildDueDatesForRange(startDate, maturityDate, frequency);
    if (!dueDates.length) {
      Helpers.toast('No due schedule generated. Check frequency and dates.', 'warning');
      return;
    }

    let items = getInvestments();
    if (editId) {
      items = items.map(item => {
        if (item.id !== editId) return item;
        const previousHistory = Array.isArray(item.paymentHistory) ? item.paymentHistory : [];
        const paidByDueDate = new Map();
        previousHistory.forEach(entry => {
          const dueDate = String(entry?.dueDate || '');
          const paidAt = String(entry?.paidAt || '');
          if (!Helpers.isValidISODate(dueDate) || !Helpers.isValidISODate(paidAt)) return;
          paidByDueDate.set(dueDate, {
            id: entry?.id || Helpers.uid(),
            dueDate,
            amount: premiumPerDue,
            paidAt,
            status: 'paid',
          });
        });

        const paymentHistory = dueDates
          .filter(dueDate => paidByDueDate.has(dueDate))
          .map(dueDate => paidByDueDate.get(dueDate))
          .sort((a, b) => String(b.dueDate || '').localeCompare(String(a.dueDate || '')));

        const paidSet = new Set(paymentHistory.map(entry => String(entry?.dueDate || '')));
        nextDue = dueDates.find(d => !paidSet.has(d)) || bumpByFrequency(dueDates[dueDates.length - 1], frequency);
        const latestPaidAt = paymentHistory
          .map(entry => String(entry?.paidAt || ''))
          .filter(date => Helpers.isValidISODate(date))
          .sort((a, b) => a.localeCompare(b))
          .pop() || '';

        return {
          ...item,
          category,
          name,
          provider,
          value: item.value || 0,
          annualPremium,
          nextDue,
          frequency,
          startDate,
          maturityDate,
          documents,
          lastPremiumPaidAt: latestPaidAt,
          notes,
          paymentHistory,
        };
      });
      Helpers.toast('Investment updated.', 'success');
    } else {
      nextDue = dueDates[0] || startDate;
      items.unshift({
        id: Helpers.uid(),
        category,
        name,
        provider,
        value: 0,
        annualPremium,
        nextDue,
        frequency,
        startDate,
        maturityDate,
        documents,
        lastPremiumPaidAt: '',
        paymentHistory: [],
        notes,
        createdAt: Helpers.todayISO(),
      });
      Helpers.toast('Investment added.', 'success');
    }

    saveInvestments(items);
    closeModal();
    renderSummary();
    renderCards(getActiveFilter());
    if (!editId && premiumPerDue > 0 && typeof ExpensesModule !== 'undefined' && typeof ExpensesModule.logAutoExpense === 'function') {
      const expenseDate = nextDue && Helpers.isValidISODate(nextDue) ? nextDue : Helpers.todayISO();
      ExpensesModule.logAutoExpense(`${name} – Premium`, premiumPerDue, 'investment', expenseDate);
    }
  }

  function buildDueDatesForRange(startDate, endDate, frequency) {
    const rows = [];
    let cursor = startDate;
    let guard = 0;

    const [startY, startM] = String(startDate || '').split('-').map(Number);
    const [endY, endM] = String(endDate || '').split('-').map(Number);
    const monthSpan = Number.isFinite(startY) && Number.isFinite(startM) && Number.isFinite(endY) && Number.isFinite(endM)
      ? Math.max(0, ((endY - startY) * 12) + (endM - startM))
      : 0;
    const f = String(frequency || '').toLowerCase();
    const stepMonths = f === 'monthly'
      ? 1
      : f === 'quarterly'
        ? 3
        : f === 'half-yearly'
          ? 6
          : 12;
    // Dynamic safety cap: enough for long LIC plans, bounded to avoid runaway loops.
    const estimatedRows = Math.floor(monthSpan / stepMonths) + 6;
    const maxRows = Math.min(1500, Math.max(24, estimatedRows));

    while (Helpers.isValidISODate(cursor) && cursor <= endDate && guard < maxRows) {
      rows.push(cursor);
      cursor = bumpByFrequency(cursor, frequency || 'yearly');
      guard += 1;
    }
    return rows;
  }

  async function readFilesAsDataUrls(files, slotLimit = MAX_DOC_COUNT) {
    const validFiles = files.filter(file => {
      if (!file) return false;
      if (file.size > MAX_DOC_SIZE_BYTES) {
        Helpers.toast(`Skipped ${file.name}: file too large.`, 'warning');
        return false;
      }
      return true;
    }).slice(0, Math.max(0, slotLimit));

    if (files.length > validFiles.length) {
      Helpers.toast('Some files were skipped due to size or document limit.', 'warning');
    }

    const docs = [];
    for (const file of validFiles) {
      const dataUrl = await new Promise(resolve => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result || '');
        reader.onerror = () => resolve('');
        reader.readAsDataURL(file);
      });
      if (!dataUrl) continue;
      docs.push({
        id: Helpers.uid(),
        name: file.name,
        type: file.type || 'application/octet-stream',
        size: file.size || 0,
        dataUrl,
        uploadedAt: Helpers.todayISO(),
      });
    }
    return docs;
  }

  function updateDocumentHint() {
    const hint = document.getElementById('inv-docs-hint');
    if (!hint) return;
    const selectedCount = Array.from(document.getElementById('inv-docs')?.files || []).length;
    const remaining = Math.max(0, MAX_DOC_COUNT - pendingUploadDocs.length);
    hint.textContent = pendingUploadDocs.length
      ? `${pendingUploadDocs.length} attached, ${remaining} slot(s) left${selectedCount ? `, ${selectedCount} selected` : ''}.`
      : `${selectedCount ? `${selectedCount} selected. ` : ''}Max ${MAX_DOC_COUNT} files, up to 1MB each.`;
  }

  function renderDocumentManager() {
    const el = document.getElementById('inv-docs-list');
    if (!el) return;
    if (!pendingUploadDocs.length) {
      el.innerHTML = '<div style="font-size:12px;color:var(--clr-text-muted);">No documents attached yet.</div>';
      return;
    }

    el.innerHTML = `
      <div style="font-size:12px;color:var(--clr-text-muted);margin-bottom:6px;">Attached documents</div>
      <div style="display:flex;flex-direction:column;gap:6px;">
        ${pendingUploadDocs.map(doc => `
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;background:var(--clr-surface-alt);padding:6px 8px;border-radius:var(--radius-sm);">
            <span style="font-size:12px;flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">📄 ${escapeHtml(doc.name)}</span>
            <button type="button" class="btn btn-outline btn-sm" onclick="InvestmentsModule._previewPendingDoc('${doc.id}')">Preview</button>
            <button type="button" class="btn btn-danger btn-sm" onclick="InvestmentsModule._removeDoc('${doc.id}')">Remove</button>
          </div>
        `).join('')}
      </div>
    `;
  }

  function removePendingDoc(docId) {
    pendingUploadDocs = pendingUploadDocs.filter(doc => doc.id !== docId);
    renderDocumentManager();
    updateDocumentHint();
    Helpers.toast('Document removed. Save to apply changes.', 'warning');
  }

  function previewPendingDoc(docId) {
    const doc = pendingUploadDocs.find(x => x.id === docId);
    if (!doc) {
      Helpers.toast('Document not found.', 'error');
      return;
    }
    openDocPreviewModal(doc);
  }

  function openContributionModal(id) {
    document.getElementById('inv-contrib-id').value = id;
    document.getElementById('inv-contrib-amount').value = '';
    document.getElementById('inv-contrib-modal').style.display = 'flex';
  }

  function closeContributionModal() {
    const modal = document.getElementById('inv-contrib-modal');
    if (modal) modal.style.display = 'none';
  }

  function saveContribution() {
    const id = document.getElementById('inv-contrib-id')?.value || '';
    const amount = parseFloat(document.getElementById('inv-contrib-amount')?.value || '0');
    if (!amount || amount <= 0) {
      Helpers.toast('Enter a valid contribution amount.', 'error');
      return;
    }

    let contributionDesc = 'Investment Contribution';
    let contributionDate = Helpers.todayISO();
    const items = getInvestments().map(item => {
      if (item.id !== id) return item;
      contributionDesc = `${item.name || 'Investment'} – Contribution`;
      contributionDate = item.nextDue && Helpers.isValidISODate(item.nextDue) ? item.nextDue : Helpers.todayISO();
      return { ...item, value: Math.max(0, (item.value || 0) + amount) };
    });
    saveInvestments(items);
    if (amount > 0 && typeof ExpensesModule !== 'undefined' && typeof ExpensesModule.logAutoExpense === 'function') {
      ExpensesModule.logAutoExpense(contributionDesc, amount, 'investment', contributionDate);
    }
    closeContributionModal();
    Helpers.toast('Contribution added.', 'success');
    renderSummary();
    renderCards(getActiveFilter());
  }

  function renderSummary() {
    const el = document.getElementById('inv-summary');
    if (!el) return;

    const items = getInvestments();
    const total = items.reduce((sum, item) => sum + (item.value || 0), 0);
    const totalAnnualPremium = items.reduce((sum, item) => sum + Math.max(0, Number(item.annualPremium) || 0), 0);
    const currentMonthPrefix = Helpers.todayISO().slice(0, 7);
    const totalDueThisMonth = items.reduce((sum, item) => {
      if (!Helpers.isValidISODate(item.nextDue || '')) return sum;
      if (!String(item.nextDue).startsWith(currentMonthPrefix)) return sum;
      return sum + getPremiumPerDue(item.annualPremium, item.frequency);
    }, 0);
    const lic = items.filter(item => item.category === 'lic');
    const term = items.filter(item => item.category === 'term-life');
    const other = items.filter(item => item.category === 'other');

    el.innerHTML = `
      <div class="stat-card primary">
        <span class="stat-icon">💰</span>
        <div class="stat-label">Total Investments</div>
        <div class="stat-value">${Helpers.formatINR(Math.round(total))}</div>
      </div>
      <div class="stat-card warning">
        <span class="stat-icon">🛡</span>
        <div class="stat-label">LIC Plans</div>
        <div class="stat-value">${lic.length}</div>
      </div>
      <div class="stat-card success">
        <span class="stat-icon">📅</span>
        <div class="stat-label">Total Annual Premium</div>
        <div class="stat-value">${Helpers.formatINR(Math.round(totalAnnualPremium))}</div>
      </div>
      <div class="stat-card danger">
        <span class="stat-icon">⏰</span>
        <div class="stat-label">Amount Due This Month</div>
        <div class="stat-value">${Helpers.formatINR(Math.round(totalDueThisMonth))}</div>
      </div>
      <div class="stat-card success">
        <span class="stat-icon">❤</span>
        <div class="stat-label">Term Life Plans</div>
        <div class="stat-value">${term.length}</div>
      </div>
      <div class="stat-card danger">
        <span class="stat-icon">💼</span>
        <div class="stat-label">Other Investments</div>
        <div class="stat-value">${other.length}</div>
      </div>
    `;
  }

  function renderCards(filter) {
    const el = document.getElementById('inv-grid');
    if (!el) return;

    const items = getInvestments();
    const list = filter === 'all' ? items : items.filter(item => item.category === filter);

    if (!list.length) {
      el.innerHTML = '<div class="empty-state" style="grid-column:1/-1;"><span class="empty-state-icon">💼</span><p class="empty-state-text">No investment records yet for this category.</p></div>';
      return;
    }

    el.innerHTML = list.map(item => {
      const isCollapsed = collapsedInvestmentIds.has(item.id);
      const nextDueText = item.nextDue ? Helpers.formatDate(item.nextDue) : '-';
      const startDateText = item.startDate ? Helpers.formatDate(item.startDate) : '-';
      const maturityText = item.maturityDate ? Helpers.formatDate(item.maturityDate) : '-';
      const annualPremium = Math.max(0, Number(item.annualPremium) || 0);
      const premiumPerDue = getPremiumPerDue(annualPremium, item.frequency);
      const dueAmount = Helpers.isValidISODate(item.nextDue || '') ? premiumPerDue : 0;
      const dueStatus = getDueStatus(item.nextDue);

      const dueBadge = dueStatus === 'overdue'
        ? '<span class="inv-status-badge inv-status-overdue">⚠ Premium Overdue</span>'
        : dueStatus === 'due-soon'
          ? '<span class="inv-status-badge inv-status-due-soon">🔔 Premium Due Soon</span>'
          : dueStatus === 'upcoming'
            ? '<span class="inv-status-badge inv-status-upcoming">✔ Premium Scheduled</span>'
            : '<span class="inv-status-badge">No Due Date</span>';

      const catMeta = item.category === 'lic'
        ? { label: '🛡 LIC', cls: 'inv-cat-lic', icon: '🛡', accent: '#3b82f6' }
        : item.category === 'term-life'
          ? { label: 'Term Life', cls: 'inv-cat-term', icon: '❤', accent: '#10b981' }
          : { label: 'Other', cls: 'inv-cat-other', icon: '💼', accent: '#f59e0b' };

      return `
        <div class="inv-tile ${selectedInvestmentId === item.id ? 'is-selected' : ''}" data-inv-id="${item.id}" style="--inv-accent:${catMeta.accent};" title="${selectedInvestmentId === item.id ? 'Click to hide investment actions' : 'Click to select this investment and show actions'}">
          <div class="inv-tile-top">
            <div class="inv-tile-icon">${catMeta.icon}</div>
            <div class="inv-tile-head">
              <div class="inv-tile-name">${escapeHtml(item.name)}</div>
              <div class="inv-tile-provider">Provider: ${escapeHtml(item.provider || '—')}</div>
            </div>
            <div class="inv-tile-head-right">
              <span class="inv-cat-badge ${catMeta.cls}">${catMeta.label}</span>
              <button class="btn btn-outline btn-sm inv-toggle-btn" title="${isCollapsed ? 'Show full investment details' : 'Hide details to keep the list compact'}" onclick="InvestmentsModule._toggleCollapse('${item.id}')">${isCollapsed ? 'Show more' : 'Show less'}</button>
            </div>
          </div>

          <div class="inv-tile-values">
            <div class="inv-tile-val-block">
              <div class="inv-tile-val-label">Current Value</div>
              <div class="inv-tile-val-amount">${Helpers.formatINR(Math.round(item.value || 0))}</div>
            </div>
            <div class="inv-tile-val-divider"></div>
            <div class="inv-tile-val-block">
              <div class="inv-tile-val-label">Annual Premium</div>
              <div class="inv-tile-val-amount inv-tile-val-premium">${Helpers.formatINR(Math.round(annualPremium))}</div>
            </div>
            <div class="inv-tile-val-divider"></div>
            <div class="inv-tile-val-block">
              <div class="inv-tile-val-label">Per Due Premium</div>
              <div class="inv-tile-val-amount inv-tile-val-premium">${Helpers.formatINR(Math.round(premiumPerDue))}</div>
            </div>
          </div>

          <div class="inv-card-collapsible ${isCollapsed ? 'is-collapsed' : ''}" data-collapse-id="${item.id}">
            <div class="inv-tile-meta">
              <div class="inv-tile-meta-row"><span class="inv-tile-meta-key">Next Due</span><span class="inv-tile-meta-val">${nextDueText}</span></div>
              <div class="inv-tile-meta-row"><span class="inv-tile-meta-key">Frequency</span><span class="inv-tile-meta-val">${escapeHtml(getFrequencyLabel(item.frequency))}</span></div>
              <div class="inv-tile-meta-row"><span class="inv-tile-meta-key">Next Due Amount</span><span class="inv-tile-meta-val">${Helpers.formatINR(Math.round(dueAmount))}</span></div>
              <div class="inv-tile-meta-row"><span class="inv-tile-meta-key">Start</span><span class="inv-tile-meta-val">${startDateText}</span></div>
              <div class="inv-tile-meta-row"><span class="inv-tile-meta-key">Maturity</span><span class="inv-tile-meta-val">${maturityText}</span></div>
            </div>

            <div class="inv-tile-status-row">${dueBadge}</div>

            ${renderInvestmentDocs(item.documents)}

            ${item.notes ? `<div class="inv-tile-notes">${escapeHtml(item.notes)}</div>` : ''}
          </div>

          <div class="inv-tile-actions">
            <button class="btn btn-success btn-sm" title="Add value or contribution to this investment" onclick="InvestmentsModule._add('${item.id}')">+ Add</button>
            ${item.nextDue ? `<button class="btn btn-outline btn-sm" title="Mark the next premium as paid" onclick="InvestmentsModule._markPremiumPaid('${item.id}')">Mark Paid</button>` : ''}
            <button class="btn btn-outline btn-sm" title="View and manage payment history" onclick="InvestmentsModule._history('${item.id}')">Manage</button>
            <button class="btn btn-outline btn-sm" title="Edit investment details" onclick="InvestmentsModule._edit('${item.id}')">Edit</button>
            <button class="btn btn-danger btn-sm" title="Delete this investment" onclick="InvestmentsModule._delete('${item.id}')">Delete</button>
          </div>
          ${selectedInvestmentId === item.id ? '' : '<div class="card-select-hint">Click the card to manage this investment</div>'}
        </div>
      `;
    }).join('');
  }

  function getActiveFilter() {
    const active = document.querySelector('.inv-filter.active');
    return active?.dataset?.filter || 'all';
  }

  function getDueStatus(nextDue) {
    if (!nextDue || !Helpers.isValidISODate(nextDue)) return 'none';
    const today = Helpers.todayISO();
    if (nextDue < today) return 'overdue';
    const diff = Math.ceil((new Date(nextDue + 'T00:00:00') - new Date(today + 'T00:00:00')) / 86400000);
    if (diff <= 7) return 'due-soon';
    return 'upcoming';
  }

  function renderInvestmentDocs(docs) {
    if (!Array.isArray(docs) || !docs.length) return '';
    return `
      <div style="margin-bottom:10px;">
        <div style="font-size:12px;color:var(--clr-text-muted);margin-bottom:6px;">Documents</div>
        <div style="display:flex;flex-direction:column;gap:6px;">
          ${docs.map(doc => `
            <div style="display:flex;gap:6px;align-items:center;">
              <button type="button" class="btn btn-outline btn-sm" style="justify-content:flex-start;flex:1;" onclick="InvestmentsModule._previewDoc('${doc.id}')">
                👁 ${escapeHtml(doc.name)}
              </button>
              <a href="${doc.dataUrl}" download="${escapeHtml(doc.name)}" class="btn btn-outline btn-sm">⬇</a>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }

  function previewDoc(docId) {
    const allDocs = getInvestments().flatMap(item => Array.isArray(item.documents) ? item.documents : []);
    const doc = allDocs.find(x => x.id === docId);
    if (!doc) {
      Helpers.toast('Document not found.', 'error');
      return;
    }
    openDocPreviewModal(doc);
  }

  function markPremiumPaid(id) {
    let paidPremium = 0;
    let paidLabel = '';
    let paidDate = Helpers.todayISO();
    const paidAt = Helpers.todayISO();
    const items = getInvestments().map(item => {
      if (item.id !== id) return item;
      if (!item.nextDue || !Helpers.isValidISODate(item.nextDue)) return item;
      paidPremium = getPremiumPerDue(item.annualPremium, item.frequency);
      paidLabel = `${item.name || 'Investment'} – Premium`;
      paidDate = paidAt;
      const nextDue = bumpByFrequency(item.nextDue, item.frequency || 'yearly');
      const prevHistory = Array.isArray(item.paymentHistory) ? item.paymentHistory : [];
      const entry = {
        id: Helpers.uid(),
        dueDate: item.nextDue,
        amount: paidPremium,
        paidAt,
        status: 'paid',
      };
      return {
        ...item,
        nextDue,
        lastPremiumPaidAt: paidAt,
        paymentHistory: [entry, ...prevHistory],
      };
    });
    saveInvestments(items);
    if (paidPremium > 0 && typeof ExpensesModule !== 'undefined' && typeof ExpensesModule.logAutoExpense === 'function') {
      ExpensesModule.logAutoExpense(paidLabel, paidPremium, 'investment', paidDate);
    }
    Helpers.toast('Next premium date scheduled.', 'success');
    renderCards(getActiveFilter());
  }

  function openHistoryModal(id) {
    const item = ensureHistoryEntryIds(id);
    if (!item) {
      Helpers.toast('Investment record not found.', 'error');
      return;
    }

    const paidHistory = normalizePaidHistory(item);
    const unpaidHistory = buildUnpaidSchedule(item);
    const titleEl = document.getElementById('inv-history-title');
    const bodyEl = document.getElementById('inv-history-body');
    const modalEl = document.getElementById('inv-history-modal');
    if (!titleEl || !bodyEl || !modalEl) return;

    titleEl.textContent = `${item.name || 'Investment'} - Premium History`;
    activeHistoryModalId = item.id;

    const paidSectionCollapsed = !!historySectionCollapsedState.get(`${item.id}:paid`);
    const unpaidSectionCollapsed = !!historySectionCollapsedState.get(`${item.id}:unpaid`);

    bodyEl.innerHTML = `
      ${renderHistoryUndoBanner(item.id)}

      ${renderHistoryPlanEditor(item)}

      ${renderHistoryBulkEditor(item)}

      <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:14px;">
        <span class="badge badge-success">Paid: ${paidHistory.length}</span>
        <span class="badge badge-warning">Unpaid (Upcoming): ${unpaidHistory.length}</span>
      </div>

      <div style="margin-bottom:14px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;">
          <div class="card-title" style="margin:0;">Paid History</div>
          <button class="btn btn-outline btn-sm" onclick="InvestmentsModule._toggleHistorySection('${item.id}','paid')">${paidSectionCollapsed ? 'Show' : 'Hide'}</button>
        </div>
        ${paidSectionCollapsed
          ? '<div style="font-size:12px;color:var(--clr-text-muted);padding:10px;border:1px dashed var(--clr-border);border-radius:10px;">Paid history is collapsed.</div>'
          : renderHistoryTable('paid', paidHistory, item.id)}
      </div>

      <div>
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;">
          <div class="card-title" style="margin:0;">Unpaid History</div>
          <button class="btn btn-outline btn-sm" onclick="InvestmentsModule._toggleHistorySection('${item.id}','unpaid')">${unpaidSectionCollapsed ? 'Show' : 'Hide'}</button>
        </div>
        ${unpaidSectionCollapsed
          ? '<div style="font-size:12px;color:var(--clr-text-muted);padding:10px;border:1px dashed var(--clr-border);border-radius:10px;">Unpaid history is collapsed.</div>'
          : renderHistoryTable('unpaid', unpaidHistory, item.id)}
      </div>
    `;

    const normalizedNextDue = normalizeDateInput(item.nextDue || '');
    const normalizedStart = normalizeDateInput(item.startDate || '');
    const normalizedMaturity = normalizeDateInput(item.maturityDate || '');
    const defaultDue = normalizedNextDue || Helpers.todayISO();
    const perDue = getPremiumPerDue(item.annualPremium, item.frequency);
    const planFreqEl = document.getElementById('inv-manage-plan-frequency');
    const planStartEl = document.getElementById('inv-manage-plan-start');
    const planEndEl = document.getElementById('inv-manage-plan-end');
    const planPerDueEl = document.getElementById('inv-manage-plan-per-due');
    if (planFreqEl) planFreqEl.value = item.frequency || 'yearly';
    if (planStartEl) planStartEl.value = normalizedStart || defaultDue;
    if (planEndEl) planEndEl.value = normalizedMaturity || defaultDue;
    if (planPerDueEl) planPerDueEl.value = perDue > 0 ? String(Math.round(perDue)) : '';
    const startEl = document.getElementById('inv-manage-bulk-start');
    const endEl = document.getElementById('inv-manage-bulk-end');
    const paidAtEl = document.getElementById('inv-manage-bulk-paid-at');
    const amountEl = document.getElementById('inv-manage-bulk-amount');
    const modeEl = document.getElementById('inv-manage-bulk-mode');
    if (startEl) startEl.value = defaultDue;
    if (endEl) endEl.value = defaultDue;
    if (paidAtEl) paidAtEl.value = Helpers.todayISO();
    if (amountEl) amountEl.value = perDue > 0 ? String(Math.round(perDue)) : '';
    if (modeEl) modeEl.value = 'upsert';
    Helpers.enforceDateInput('inv-manage-plan-start');
    Helpers.enforceDateInput('inv-manage-plan-end');
    Helpers.enforceDateInput('inv-manage-bulk-start');
    Helpers.enforceDateInput('inv-manage-bulk-end');
    Helpers.enforceDateInput('inv-manage-bulk-paid-at');

    modalEl.style.display = 'flex';
  }

  function renderHistoryPlanEditor(item) {
    return `
      <div style="margin-bottom:12px;padding:12px;border:1px solid var(--clr-border);border-radius:10px;background:var(--clr-surface-alt);">
        <div class="card-title" style="font-size:14px;margin-bottom:8px;">Generate / Update Plan</div>
        <div style="font-size:12px;color:var(--clr-text-muted);margin-bottom:10px;">Generate full premium schedule using Frequency + Start Date + Maturity Date.</div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label" for="inv-manage-plan-frequency">Frequency</label>
            <select id="inv-manage-plan-frequency" class="form-control">
              <option value="monthly">Monthly</option>
              <option value="quarterly">Quarterly</option>
              <option value="half-yearly">Half-Yearly</option>
              <option value="yearly">Yearly</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label" for="inv-manage-plan-per-due">Premium Amount Per Due</label>
            <input id="inv-manage-plan-per-due" type="number" class="form-control" min="1" step="1" />
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label" for="inv-manage-plan-start">Start Date</label>
            <input id="inv-manage-plan-start" type="date" class="form-control" min="1000-01-01" max="9999-12-31" />
          </div>
          <div class="form-group">
            <label class="form-label" for="inv-manage-plan-end">Maturity Date</label>
            <input id="inv-manage-plan-end" type="date" class="form-control" min="1000-01-01" max="9999-12-31" />
          </div>
        </div>
        <div style="display:flex;justify-content:flex-end;">
          <button class="btn btn-primary btn-sm" onclick="InvestmentsModule._applyHistoryPlan('${item.id}')">Generate / Update Plan</button>
        </div>
      </div>
    `;
  }

  function renderHistoryBulkEditor(item) {
    return `
      <div style="margin-bottom:12px;padding:12px;border:1px solid var(--clr-border);border-radius:10px;background:var(--clr-surface-alt);">
        <div class="card-title" style="font-size:14px;margin-bottom:8px;">Bulk Update / Edit (Manage)</div>
        <div style="font-size:12px;color:var(--clr-text-muted);margin-bottom:10px;">Update paid history in a due-date range using current plan frequency (${escapeHtml(getFrequencyLabel(item.frequency))}).</div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label" for="inv-manage-bulk-start">From Due Date</label>
            <input id="inv-manage-bulk-start" type="date" class="form-control" min="1000-01-01" max="9999-12-31" />
          </div>
          <div class="form-group">
            <label class="form-label" for="inv-manage-bulk-end">To Due Date</label>
            <input id="inv-manage-bulk-end" type="date" class="form-control" min="1000-01-01" max="9999-12-31" />
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label" for="inv-manage-bulk-paid-at">Paid On Date</label>
            <input id="inv-manage-bulk-paid-at" type="date" class="form-control" min="1000-01-01" max="9999-12-31" />
          </div>
          <div class="form-group">
            <label class="form-label" for="inv-manage-bulk-amount">Paid Amount</label>
            <input id="inv-manage-bulk-amount" type="number" class="form-control" min="1" step="1" />
          </div>
        </div>
        <div class="form-group">
          <label class="form-label" for="inv-manage-bulk-mode">Operation</label>
          <select id="inv-manage-bulk-mode" class="form-control">
            <option value="upsert" selected>Add/Update paid entries in range</option>
            <option value="replace">Replace paid entries in range</option>
          </select>
        </div>
        <div style="display:flex;justify-content:flex-end;">
          <button class="btn btn-outline btn-sm" onclick="InvestmentsModule._applyHistoryBulk('${item.id}')">Apply Bulk Update</button>
        </div>
      </div>
    `;
  }

  function renderHistoryUndoBanner(investmentId) {
    const undo = getValidHistoryUndo(investmentId);
    if (!undo) return '';

    return `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:12px;padding:10px;border:1px solid var(--clr-border);border-radius:10px;background:var(--clr-surface-alt);">
        <div style="font-size:12px;color:var(--clr-text-muted);">${escapeHtml(undo.label)} (auto-revert in ${undo.remainingSeconds}s)</div>
        <div style="display:flex;gap:6px;">
          <button class="btn btn-outline btn-sm" onclick="InvestmentsModule._undoHistoryAction('${investmentId}')">Undo</button>
          <button class="btn btn-primary btn-sm" onclick="InvestmentsModule._keepHistoryAction('${investmentId}')">Keep</button>
        </div>
      </div>
    `;
  }

  function getValidHistoryUndo(investmentId) {
    if (!historyUndoState) return null;
    if (historyUndoState.investmentId !== investmentId) return null;
    if (Date.now() > historyUndoState.expiresAt) {
      historyUndoState = null;
      return null;
    }

    const remainingSeconds = Math.max(1, Math.ceil((historyUndoState.expiresAt - Date.now()) / 1000));
    return { ...historyUndoState, remainingSeconds };
  }

  function setHistoryUndoState(investmentId, previousRecord, label) {
    if (!investmentId || !previousRecord) return;

    if (historyUndoTimer) {
      clearTimeout(historyUndoTimer);
      historyUndoTimer = null;
    }

    historyUndoState = {
      investmentId,
      previousRecord: JSON.parse(JSON.stringify(previousRecord)),
      label,
      expiresAt: Date.now() + 15000,
      token: Helpers.uid(),
    };

    const token = historyUndoState.token;
    historyUndoTimer = setTimeout(() => {
      applyHistoryUndoSnapshot(investmentId, token, true);
    }, 15000);
  }

  function clearHistoryUndoState(investmentId) {
    if (!historyUndoState) return;
    if (!investmentId || historyUndoState.investmentId === investmentId) {
      historyUndoState = null;
      if (historyUndoTimer) {
        clearTimeout(historyUndoTimer);
        historyUndoTimer = null;
      }
    }
  }

  function undoHistoryAction(investmentId) {
    const undo = getValidHistoryUndo(investmentId);
    if (!undo) {
      Helpers.toast('Undo window expired.', 'warning');
      openHistoryModal(investmentId);
      return;
    }

    if (!applyHistoryUndoSnapshot(investmentId, undo.token, false)) return;
    Helpers.toast('Previous history change undone.', 'success');
  }

  function keepHistoryAction(investmentId) {
    const undo = getValidHistoryUndo(investmentId);
    if (!undo) {
      Helpers.toast('Nothing to keep. Undo window expired.', 'warning');
      openHistoryModal(investmentId);
      return;
    }

    clearHistoryUndoState(investmentId);
    Helpers.toast('History change kept.', 'success');
    openHistoryModal(investmentId);
  }

  function applyHistoryUndoSnapshot(investmentId, token, isAuto) {
    const undo = getValidHistoryUndo(investmentId);
    if (!undo || undo.token !== token) return false;

    let found = false;
    const updated = getInvestments().map(record => {
      if (record.id !== investmentId) return record;
      found = true;
      return JSON.parse(JSON.stringify(undo.previousRecord));
    });

    if (!found) {
      clearHistoryUndoState(investmentId);
      Helpers.toast('Investment record not found.', 'error');
      return false;
    }

    saveInvestments(updated);
    clearHistoryUndoState(investmentId);
    if (activeHistoryModalId === investmentId) {
      openHistoryModal(investmentId);
    }
    if (isAuto) {
      Helpers.toast('History change auto-reverted after 15s.', 'warning');
    }
    return true;
  }

  function closeHistoryModal() {
    const modalEl = document.getElementById('inv-history-modal');
    const bodyEl = document.getElementById('inv-history-body');
    if (bodyEl) bodyEl.innerHTML = '';
    if (modalEl) modalEl.style.display = 'none';
    activeHistoryModalId = '';
  }

  function ensureHistoryEntryIds(id) {
    let selectedItem = null;
    let changed = false;

    const items = getInvestments().map(item => {
      if (item.id !== id) return item;

      const sourceHistory = Array.isArray(item.paymentHistory) ? item.paymentHistory : [];
      const nextHistory = sourceHistory.map(entry => {
        const nextEntry = {
          ...entry,
          id: entry?.id || Helpers.uid(),
          status: 'paid',
        };
        if (!entry?.id || entry?.status !== 'paid') changed = true;
        return nextEntry;
      });

      const nextItem = { ...item, paymentHistory: nextHistory };
      selectedItem = nextItem;
      return nextItem;
    });

    if (changed) {
      saveInvestments(items);
    }

    return selectedItem;
  }

  function normalizePaidHistory(item) {
    const history = Array.isArray(item.paymentHistory) ? item.paymentHistory : [];
    return history
      .filter(entry => entry && entry.id && Helpers.isValidISODate(entry.dueDate || '') && Number(entry.amount) > 0)
      .map(entry => ({
        id: entry.id,
        dueDate: entry.dueDate,
        amount: Number(entry.amount) || 0,
        paidAt: Helpers.isValidISODate(entry.paidAt || '') ? entry.paidAt : '-',
      }))
      .sort((a, b) => b.dueDate.localeCompare(a.dueDate));
  }

  function buildUnpaidSchedule(item) {
    const result = [];
    if (!item?.nextDue || !Helpers.isValidISODate(item.nextDue)) return result;

    const amount = getPremiumPerDue(item.annualPremium, item.frequency);
    if (amount <= 0) return result;

    let cursor = item.nextDue;
    const maturity = Helpers.isValidISODate(item.maturityDate || '') ? item.maturityDate : '';
    let maxRows = 36;
    if (maturity) {
      const [startY, startM] = String(cursor).split('-').map(Number);
      const [endY, endM] = String(maturity).split('-').map(Number);
      const monthSpan = Number.isFinite(startY) && Number.isFinite(startM) && Number.isFinite(endY) && Number.isFinite(endM)
        ? Math.max(0, ((endY - startY) * 12) + (endM - startM))
        : 0;
      const f = String(item.frequency || 'yearly').toLowerCase();
      const stepMonths = f === 'monthly'
        ? 1
        : f === 'quarterly'
          ? 3
          : f === 'half-yearly'
            ? 6
            : 12;
      maxRows = Math.min(1500, Math.max(24, Math.floor(monthSpan / stepMonths) + 6));
    }

    for (let i = 0; i < maxRows; i += 1) {
      if (!Helpers.isValidISODate(cursor)) break;
      if (maturity && cursor > maturity) break;
      result.push({ dueDate: cursor, amount });
      cursor = bumpByFrequency(cursor, item.frequency || 'yearly');
    }

    return result;
  }

  function toggleHistorySection(investmentId, kind) {
    const stateKey = `${investmentId || 'unknown'}:${kind}`;
    const isCollapsed = !!historySectionCollapsedState.get(stateKey);
    historySectionCollapsedState.set(stateKey, !isCollapsed);
    if (investmentId) openHistoryModal(investmentId);
  }

  function renderHistoryTable(kind, rows, investmentId = '') {
    if (!rows.length) {
      return `<div style="font-size:12px;color:var(--clr-text-muted);padding:10px;border:1px dashed var(--clr-border);border-radius:10px;">No ${kind} records.</div>`;
    }

    const stateKey = `${investmentId || 'unknown'}:${kind}`;
    const expanded = !!historyExpandedState.get(stateKey);
    const shouldCollapse = rows.length > HISTORY_COLLAPSE_LIMIT;
    const visibleRows = shouldCollapse && !expanded ? rows.slice(0, HISTORY_COLLAPSE_LIMIT) : rows;
    const hiddenCount = shouldCollapse ? rows.length - visibleRows.length : 0;

    return `
      <div class="table-wrapper" style="max-height:260px;overflow-y:auto;">
        <table class="data-table">
          <thead>
            <tr>
              <th>Due Date</th>
              <th>Amount</th>
              ${kind === 'paid' ? '<th>Paid On</th>' : '<th>Status</th>'}
              ${kind === 'paid' ? '<th></th>' : ''}
              ${kind === 'unpaid' ? '<th></th>' : ''}
            </tr>
          </thead>
          <tbody>
            ${visibleRows.map(row => `
              <tr>
                <td>${Helpers.formatDate(row.dueDate)}</td>
                <td><strong>${Helpers.formatINR(Math.round(row.amount || 0))}</strong></td>
                ${kind === 'paid'
                  ? `<td>${row.paidAt === '-' ? '-' : Helpers.formatDate(row.paidAt)}</td>`
                  : '<td><span class="badge badge-warning">Unpaid</span></td>'}
                ${kind === 'paid'
                  ? `<td style="text-align:right;white-space:nowrap;">
                      <button class="btn btn-outline btn-sm" onclick="InvestmentsModule._editHistoryEntry('${investmentId}','${row.id}')">Edit</button>
                      <button class="btn btn-outline btn-sm" style="margin-left:6px;" onclick="InvestmentsModule._markHistoryUnpaid('${investmentId}','${row.dueDate}')">Mark Unpaid</button>
                      <button class="btn btn-danger btn-sm" style="margin-left:6px;" onclick="InvestmentsModule._deleteHistoryEntry('${investmentId}','${row.id}')">Delete</button>
                    </td>`
                  : ''}
                ${kind === 'unpaid'
                  ? `<td style="text-align:right;"><button class="btn btn-outline btn-sm" onclick="InvestmentsModule._markFromHistory('${investmentId}','${row.dueDate}')">Mark Paid</button></td>`
                  : ''}
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
      ${shouldCollapse ? `
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:8px;">
          <span style="font-size:12px;color:var(--clr-text-muted);">${expanded ? 'Showing all rows' : `Showing first ${HISTORY_COLLAPSE_LIMIT} rows`}${hiddenCount > 0 ? `, ${hiddenCount} more` : ''}</span>
          <button class="btn btn-outline btn-sm" onclick="InvestmentsModule._toggleHistoryRows('${investmentId}','${kind}')">${expanded ? 'Show Less' : 'Show More'}</button>
        </div>
      ` : ''}
    `;
  }

  function toggleHistoryRows(investmentId, kind) {
    const stateKey = `${investmentId || 'unknown'}:${kind}`;
    const expanded = !!historyExpandedState.get(stateKey);
    historyExpandedState.set(stateKey, !expanded);
    if (investmentId) {
      openHistoryModal(investmentId);
    }
  }

  function markFromHistory(id, dueDate) {
    setHistoryPaidState(id, dueDate, true);
  }

  function markHistoryUnpaid(id, dueDate) {
    setHistoryPaidState(id, dueDate, false);
  }

  function setHistoryPaidState(id, dueDate, shouldMarkPaid) {
    const previousItem = getInvestments().find(x => x.id === id);
    const item = previousItem;
    if (!item) {
      Helpers.toast('Investment record not found.', 'error');
      return;
    }

    if (!Helpers.isValidISODate(String(dueDate || ''))) {
      Helpers.toast('Invalid due date for history update.', 'error');
      return;
    }

    const paidAt = Helpers.todayISO();
    let paidAmount = 0;
    let paidLabel = '';
    let changed = false;

    const updated = getInvestments().map(record => {
      if (record.id !== id) return record;

      const history = (Array.isArray(record.paymentHistory) ? record.paymentHistory : []).map(entry => ({
        ...entry,
        id: entry?.id || Helpers.uid(),
        status: 'paid',
      }));

      const existingIndex = history.findIndex(entry => String(entry?.dueDate || '') === dueDate);
      const defaultAmount = getPremiumPerDue(record.annualPremium, record.frequency);

      if (shouldMarkPaid) {
        if (existingIndex < 0) {
          history.unshift({
            id: Helpers.uid(),
            dueDate,
            amount: defaultAmount,
            paidAt,
            status: 'paid',
          });
          paidAmount = defaultAmount;
        } else {
          const updatedEntry = {
            ...history[existingIndex],
            amount: Math.max(0, Number(history[existingIndex].amount) || defaultAmount),
            paidAt: Helpers.isValidISODate(history[existingIndex].paidAt || '') ? history[existingIndex].paidAt : paidAt,
            status: 'paid',
          };
          history[existingIndex] = updatedEntry;
          paidAmount = updatedEntry.amount;
        }
        paidLabel = `${record.name || 'Investment'} – Premium`;
      } else {
        if (existingIndex < 0) return record;
        history.splice(existingIndex, 1);
      }

      const paidSet = new Set(history.map(entry => String(entry?.dueDate || '')));
      let nextDue = record.nextDue;
      if (shouldMarkPaid) {
        if (nextDue === dueDate && Helpers.isValidISODate(nextDue)) {
          let cursor = bumpByFrequency(nextDue, record.frequency || 'yearly');
          let guard = 0;
          while (paidSet.has(cursor) && guard < 120) {
            cursor = bumpByFrequency(cursor, record.frequency || 'yearly');
            guard += 1;
          }
          nextDue = cursor;
        }
      } else {
        if (!nextDue || !Helpers.isValidISODate(nextDue) || dueDate < nextDue) {
          nextDue = dueDate;
        }
      }

      const latestPaidAt = history
        .map(entry => String(entry?.paidAt || ''))
        .filter(date => Helpers.isValidISODate(date))
        .sort((a, b) => a.localeCompare(b))
        .pop() || '';

      changed = true;
      return {
        ...record,
        paymentHistory: history,
        nextDue,
        lastPremiumPaidAt: latestPaidAt,
      };
    });

    if (!changed) {
      Helpers.toast(shouldMarkPaid ? 'Unable to mark paid.' : 'Already unpaid.', 'warning');
      return;
    }

    saveInvestments(updated);
    setHistoryUndoState(id, previousItem, shouldMarkPaid ? 'Marked as paid' : 'Marked as unpaid');

    if (shouldMarkPaid && paidAmount > 0 && typeof ExpensesModule !== 'undefined' && typeof ExpensesModule.logAutoExpense === 'function') {
      ExpensesModule.logAutoExpense(paidLabel, paidAmount, 'investment', paidAt);
    }

    Helpers.toast(shouldMarkPaid ? 'Marked as paid. Auto-revert in 15s unless kept.' : 'Marked as unpaid. Auto-revert in 15s unless kept.', 'success');
    openHistoryModal(id);
  }

  function applyHistoryBulkFromManage(id) {
    const previousItem = getInvestments().find(x => x.id === id);
    if (!previousItem) {
      Helpers.toast('Investment record not found.', 'error');
      return;
    }

    const start = String(document.getElementById('inv-manage-bulk-start')?.value || '').trim();
    const end = String(document.getElementById('inv-manage-bulk-end')?.value || '').trim();
    const paidAt = String(document.getElementById('inv-manage-bulk-paid-at')?.value || '').trim();
    const amount = Math.round((Number(document.getElementById('inv-manage-bulk-amount')?.value || 0) || 0) * 100) / 100;
    const mode = String(document.getElementById('inv-manage-bulk-mode')?.value || 'upsert').trim();
    const frequency = String(previousItem.frequency || 'yearly').trim();

    if (!Helpers.isValidISODate(start) || !Helpers.isValidISODate(end) || !Helpers.isValidISODate(paidAt)) {
      Helpers.toast('Enter valid start, end, and paid dates.', 'error');
      return;
    }
    if (start > end) {
      Helpers.toast('From due date must be before or equal to To due date.', 'error');
      return;
    }
    if (amount <= 0) {
      Helpers.toast('Paid amount must be greater than 0.', 'error');
      return;
    }

    const dueDates = buildDueDatesForRange(start, end, frequency);
    if (!dueDates.length) {
      Helpers.toast('No due dates found for the selected range and frequency.', 'warning');
      return;
    }

    let updatedCount = 0;
    const dueSet = new Set(dueDates);

    const updatedItems = getInvestments().map(item => {
      if (item.id !== id) return item;

      const currentHistory = Array.isArray(item.paymentHistory) ? item.paymentHistory : [];
      const baseHistory = mode === 'replace'
        ? currentHistory.filter(entry => !dueSet.has(String(entry?.dueDate || '')))
        : [...currentHistory];

      const byDue = new Map();
      baseHistory.forEach(entry => {
        byDue.set(String(entry?.dueDate || ''), {
          ...entry,
          id: entry?.id || Helpers.uid(),
          status: 'paid',
        });
      });

      dueDates.forEach(dueDate => {
        const existing = byDue.get(dueDate);
        byDue.set(dueDate, {
          ...(existing || {}),
          id: existing?.id || Helpers.uid(),
          dueDate,
          paidAt,
          amount,
          status: 'paid',
        });
        updatedCount += 1;
      });

      let nextDue = item.nextDue;
      if (Helpers.isValidISODate(nextDue || '')) {
        let guard = 0;
        while (dueSet.has(nextDue) && guard < 120) {
          nextDue = bumpByFrequency(nextDue, frequency);
          guard += 1;
        }
      } else {
        const lastDue = dueDates[dueDates.length - 1];
        nextDue = bumpByFrequency(lastDue, frequency);
      }

      return {
        ...item,
        nextDue,
        lastPremiumPaidAt: paidAt,
        paymentHistory: Array.from(byDue.values()).sort((a, b) => String(b.dueDate || '').localeCompare(String(a.dueDate || ''))),
      };
    });

    saveInvestments(updatedItems);
    setHistoryUndoState(id, previousItem, `Bulk updated ${updatedCount} entries`);
    Helpers.toast(`Bulk history update applied for ${updatedCount} due entries.`, 'success');
    openHistoryModal(id);
  }

  function applyHistoryPlanFromManage(id) {
    const previousItem = getInvestments().find(x => x.id === id);
    if (!previousItem) {
      Helpers.toast('Investment record not found.', 'error');
      return;
    }

    const frequency = String(document.getElementById('inv-manage-plan-frequency')?.value || '').trim();
    const startDate = normalizeDateInput(document.getElementById('inv-manage-plan-start')?.value || '');
    const maturityDate = normalizeDateInput(document.getElementById('inv-manage-plan-end')?.value || '');
    const perDue = Math.round((Number(document.getElementById('inv-manage-plan-per-due')?.value || 0) || 0) * 100) / 100;

    if (!frequency) {
      Helpers.toast('Please choose frequency.', 'error');
      return;
    }
    if (!Helpers.isValidISODate(startDate) || !Helpers.isValidISODate(maturityDate)) {
      Helpers.toast('Enter valid start and maturity dates.', 'error');
      return;
    }
    if (startDate > maturityDate) {
      Helpers.toast('Start date must be before or equal to maturity date.', 'error');
      return;
    }
    if (perDue <= 0) {
      Helpers.toast('Premium amount per due must be greater than 0.', 'error');
      return;
    }

    const dueDates = buildDueDatesForRange(startDate, maturityDate, frequency);
    if (!dueDates.length) {
      Helpers.toast('No due schedule generated. Check dates/frequency.', 'warning');
      return;
    }

    const annualPremium = getAnnualPremiumFromPerDue(perDue, frequency);
    const dueSet = new Set(dueDates);

    const updatedItems = getInvestments().map(item => {
      if (item.id !== id) return item;

      const prevHistory = Array.isArray(item.paymentHistory) ? item.paymentHistory : [];
      const byDue = new Map();
      prevHistory.forEach(entry => {
        const dueDate = String(entry?.dueDate || '');
        const paidAt = String(entry?.paidAt || '');
        if (!dueSet.has(dueDate)) return;
        if (!Helpers.isValidISODate(dueDate) || !Helpers.isValidISODate(paidAt)) return;
        byDue.set(dueDate, {
          ...entry,
          id: entry?.id || Helpers.uid(),
          dueDate,
          paidAt,
          amount: perDue,
          status: 'paid',
        });
      });

      const paymentHistory = dueDates
        .filter(dueDate => byDue.has(dueDate))
        .map(dueDate => byDue.get(dueDate))
        .sort((a, b) => String(b.dueDate || '').localeCompare(String(a.dueDate || '')));

      const paidRows = new Set(paymentHistory.map(entry => String(entry?.dueDate || '')));
      const nextDue = dueDates.find(d => !paidRows.has(d)) || bumpByFrequency(dueDates[dueDates.length - 1], frequency);
      const lastPremiumPaidAt = paymentHistory
        .map(entry => String(entry?.paidAt || ''))
        .filter(date => Helpers.isValidISODate(date))
        .sort((a, b) => a.localeCompare(b))
        .pop() || '';

      return {
        ...item,
        frequency,
        startDate,
        maturityDate,
        annualPremium,
        nextDue,
        lastPremiumPaidAt,
        paymentHistory,
      };
    });

    saveInvestments(updatedItems);
    setHistoryUndoState(id, previousItem, 'Plan regenerated');
    Helpers.toast(`Plan updated with ${dueDates.length} schedule entries.`, 'success');
    openHistoryModal(id);
  }

  function editHistoryEntry(id, entryId) {
    const previousItem = getInvestments().find(x => x.id === id);
    const item = previousItem;
    if (!item) {
      Helpers.toast('Investment record not found.', 'error');
      return;
    }

    const history = Array.isArray(item.paymentHistory) ? item.paymentHistory : [];
    const entry = history.find(x => x.id === entryId);
    if (!entry) {
      Helpers.toast('History entry not found.', 'error');
      return;
    }

    const dueDateInput = prompt('Update due date (YYYY-MM-DD):', String(entry.dueDate || ''));
    if (dueDateInput === null) return;
    const paidAtInput = prompt('Update paid date (YYYY-MM-DD):', String(entry.paidAt || Helpers.todayISO()));
    if (paidAtInput === null) return;
    const amountInput = prompt('Update paid amount:', String(entry.amount || 0));
    if (amountInput === null) return;

    const dueDate = String(dueDateInput || '').trim();
    const paidAt = String(paidAtInput || '').trim();
    const amount = Math.round((Number(amountInput) || 0) * 100) / 100;

    if (!Helpers.isValidISODate(dueDate) || !Helpers.isValidISODate(paidAt) || amount <= 0) {
      Helpers.toast('Invalid values. Use valid dates (YYYY-MM-DD) and amount > 0.', 'error');
      return;
    }

    let changed = false;
    const updated = getInvestments().map(record => {
      if (record.id !== id) return record;
      const nextHistory = (Array.isArray(record.paymentHistory) ? record.paymentHistory : []).map(hist => {
        if (hist.id !== entryId) return hist;
        changed = true;
        return {
          ...hist,
          dueDate,
          paidAt,
          amount,
          status: 'paid',
        };
      });
      return { ...record, paymentHistory: nextHistory };
    });

    if (!changed) {
      Helpers.toast('History entry not found.', 'error');
      return;
    }

    saveInvestments(updated);
    setHistoryUndoState(id, previousItem, 'Edited history entry');
    Helpers.toast('History updated. Auto-revert in 15s unless kept.', 'success');
    openHistoryModal(id);
  }

  function deleteHistoryEntry(id, entryId) {
    if (!confirm('Delete this paid history entry?')) return;

    const previousItem = getInvestments().find(x => x.id === id);
    if (!previousItem) {
      Helpers.toast('Investment record not found.', 'error');
      return;
    }

    let changed = false;
    const updated = getInvestments().map(record => {
      if (record.id !== id) return record;
      const currentHistory = Array.isArray(record.paymentHistory) ? record.paymentHistory : [];
      const removed = currentHistory.find(hist => hist.id === entryId);
      const nextHistory = currentHistory.filter(hist => hist.id !== entryId);
      if (!removed) return record;

      let nextDue = record.nextDue;
      const removedDueDate = String(removed?.dueDate || '');
      if (Helpers.isValidISODate(removedDueDate) && (!nextDue || !Helpers.isValidISODate(nextDue) || removedDueDate < nextDue)) {
        nextDue = removedDueDate;
      }

      const latestPaidAt = nextHistory
        .map(entry => String(entry?.paidAt || ''))
        .filter(date => Helpers.isValidISODate(date))
        .sort((a, b) => a.localeCompare(b))
        .pop() || '';

      changed = true;
      return { ...record, paymentHistory: nextHistory, nextDue, lastPremiumPaidAt: latestPaidAt };
    });

    if (!changed) {
      Helpers.toast('History entry not found.', 'error');
      return;
    }

    saveInvestments(updated);
    setHistoryUndoState(id, previousItem, 'Deleted history entry');
    Helpers.toast('History entry deleted. Auto-revert in 15s unless kept.', 'warning');
    openHistoryModal(id);
  }

  function toggleCollapse(id) {
    if (!id) return;
    if (collapsedInvestmentIds.has(id)) {
      collapsedInvestmentIds.delete(id);
    } else {
      collapsedInvestmentIds.add(id);
    }
    renderCards(getActiveFilter());
  }

  function bumpByFrequency(dateStr, frequency) {
    if (!Helpers.isValidISODate(dateStr || '')) return dateStr;

    const [yearStr, monthStr, dayStr] = String(dateStr).split('-');
    const year = Number(yearStr);
    const month = Number(monthStr); // 1..12
    const day = Number(dayStr);

    const f = String(frequency || '').toLowerCase();
    const monthStep = f === 'monthly'
      ? 1
      : f === 'quarterly'
        ? 3
        : f === 'half-yearly'
          ? 6
          : 12;

    const zeroBasedMonth = (month - 1) + monthStep;
    const targetYear = year + Math.floor(zeroBasedMonth / 12);
    const targetMonthZeroBased = zeroBasedMonth % 12;
    const targetMonth = targetMonthZeroBased + 1;

    // Keep same day-of-month where possible; clamp only when month is shorter.
    const daysInTargetMonth = new Date(Date.UTC(targetYear, targetMonth, 0)).getUTCDate();
    const targetDay = Math.min(day, daysInTargetMonth);

    const y = String(targetYear).padStart(4, '0');
    const m = String(targetMonth).padStart(2, '0');
    const d = String(targetDay).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function parseInvestmentMoney(value) {
    const normalized = String(value || '')
      .replace(/[^\d.-]/g, '')
      .trim();
    const parsed = parseFloat(normalized);
    return Math.round((Number.isFinite(parsed) ? parsed : 0) * 100) / 100;
  }

  function getSummary() {
    const items = getInvestments();
    return {
      total: items.reduce((sum, item) => sum + (item.value || 0), 0),
      licCount: items.filter(item => item.category === 'lic').length,
      termCount: items.filter(item => item.category === 'term-life').length,
      otherCount: items.filter(item => item.category === 'other').length,
    };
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
    _edit: id => {
      const item = getInvestments().find(x => x.id === id);
      if (item) openModal(item);
    },
    _delete: id => {
      if (!confirm('Delete this investment plan?')) return;
      const item = getInvestments().find(x => x.id === id);
      if (!item) return;
      RecycleBinService?.trashRecord?.('investments', item, {
        title: item.name,
        subtitle: `${item.provider || ''} • ${Helpers.formatINR(item.annualPremium || 0)}`,
      });
      collapsedInvestmentIds.delete(id);
      saveInvestments(getInvestments().filter(x => x.id !== id));
      Helpers.toast('Investment moved to recycle bin.', 'warning');
      renderSummary();
      renderCards(getActiveFilter());
    },
    _add: openContributionModal,
    _markPremiumPaid: markPremiumPaid,
    _markFromHistory: markFromHistory,
    _applyHistoryPlan: applyHistoryPlanFromManage,
    _applyHistoryBulk: applyHistoryBulkFromManage,
    _markHistoryUnpaid: markHistoryUnpaid,
    _undoHistoryAction: undoHistoryAction,
    _keepHistoryAction: keepHistoryAction,
    _editHistoryEntry: editHistoryEntry,
    _deleteHistoryEntry: deleteHistoryEntry,
    _toggleHistoryRows: toggleHistoryRows,
    _toggleHistorySection: toggleHistorySection,
    _history: openHistoryModal,
    _toggleCollapse: toggleCollapse,
    _removeDoc: removePendingDoc,
    _previewDoc: previewDoc,
    _previewPendingDoc: previewPendingDoc,
    getSummary,
  };
})();
