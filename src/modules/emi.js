/**
 * EMI Calculator Module
 */
const EmiModule = (() => {
  const TRACKER_KEYS = {
    creditCard: 'credit_card_emi_tracker',
    personalLoan: 'personal_loan_emi_tracker',
    notificationPrefs: 'emi_notification_prefs',
  };

  let pieChart = null;
  let trackerBankChart = null;
  let trackerTypeChart = null;
  let reminderShownForMonth = '';
  let dailyReminderTimerId = null;
  let scheduleModalState = null;
  let keepScheduleModalOpen = false;
  let pendingTrackerRefresh = false;
  let lastSuggestionState = null;

  function render() {
    const container = document.getElementById('module-container');
    
    // Load real user data or use defaults
    const defaultValues = getDefaultCalculatorValues();
    const principalValue = defaultValues ? defaultValues.principal.toString() : '500000';
    const rateValue = defaultValues ? defaultValues.rate.toString() : '8.5';
    const tenureValue = defaultValues ? defaultValues.tenure.toString() : '5';
    const principalDisplay = Helpers.formatINR(parseFloat(principalValue));
    const rateDisplay = `${parseFloat(rateValue).toFixed(1)}%`;
    const tenureDisplay = `${parseInt(tenureValue, 10)} yrs`;
    const userSnapshot = getUserEmiSnapshot();
    
    container.innerHTML = `
      <div class="emi-page-layout">
      <div class="section-header">
        <h2 class="section-title">🏦 EMI Calculator</h2>
      </div>

      <div class="emi-top-shell">
      <div class="emi-top-shell-inner">
      <div class="emi-top-grid">
        <div class="card emi-card emi-card-input">
          <div class="card-title" style="margin-bottom:20px;">Loan Details</div>

          <div class="form-group">
            <label class="form-label">Loan Amount (₹)</label>
            <input type="range" id="emi-principal" min="10000" max="10000000" step="10000" value="${principalValue}" />
            <div style="display:flex;justify-content:space-between;margin-top:4px;">
              <span style="font-size:12px;color:var(--clr-text-muted);">₹10K</span>
              <span id="emi-principal-display" style="font-size:15px;font-weight:700;color:var(--clr-primary);">${principalDisplay}</span>
              <span style="font-size:12px;color:var(--clr-text-muted);">₹1Cr</span>
            </div>
          </div>

          <div class="form-group" style="margin-top:20px;">
            <label class="form-label">Annual Interest Rate (%)</label>
            <input type="range" id="emi-rate" min="1" max="30" step="0.1" value="${rateValue}" />
            <div style="display:flex;justify-content:space-between;margin-top:4px;">
              <span style="font-size:12px;color:var(--clr-text-muted);">1%</span>
              <span id="emi-rate-display" style="font-size:15px;font-weight:700;color:var(--clr-primary);">${rateDisplay}</span>
              <span style="font-size:12px;color:var(--clr-text-muted);">30%</span>
            </div>
          </div>

          <div class="form-group" style="margin-top:20px;">
            <label class="form-label">Loan Tenure (Years)</label>
            <input type="range" id="emi-tenure" min="1" max="30" step="1" value="${tenureValue}" />
            <div style="display:flex;justify-content:space-between;margin-top:4px;">
              <span style="font-size:12px;color:var(--clr-text-muted);">1 yr</span>
              <span id="emi-tenure-display" style="font-size:15px;font-weight:700;color:var(--clr-primary);">${tenureDisplay}</span>
              <span style="font-size:12px;color:var(--clr-text-muted);">30 yrs</span>
            </div>
          </div>

          <div class="result-box emi-result-box-compact" id="emi-result-box" style="margin-top:14px;padding:14px;">
            <div class="result-grid">
              <div class="result-item">
                <div class="result-label">Monthly EMI</div>
                <div class="result-value" id="emi-monthly">—</div>
              </div>
              <div class="result-item">
                <div class="result-label">Total Interest</div>
                <div class="result-value" id="emi-interest">—</div>
              </div>
              <div class="result-item">
                <div class="result-label">Total Payment</div>
                <div class="result-value" id="emi-total">—</div>
              </div>
            </div>
          </div>
        </div>

        <div class="card emi-card emi-card-mix">
          <div class="section-header" style="margin-bottom:10px;">
            <div class="card-title" style="margin-bottom:0;">Repayment Mix</div>
            <span class="badge badge-info">Live Preview</span>
          </div>
          <div class="chart-container" style="height:165px;">
            <canvas id="emi-pie-chart"></canvas>
          </div>
          <div class="divider"></div>
          <div class="card-title" style="margin-bottom:10px;">First 12 Months</div>
          <div id="emi-amortization"></div>
        </div>

        <div class="card emi-card emi-card-snapshot">
          <div class="section-header" style="margin-bottom:10px;align-items:flex-start;gap:12px;">
            <div>
              <div class="card-title" style="margin-bottom:6px;">Your EMI Snapshot</div>
              <div style="font-size:13px;color:var(--clr-text-muted);line-height:1.6;">
                A quick view using your saved profile, current EMI accounts, and due items.
              </div>
            </div>
            <span class="badge ${userSnapshot.hasIncome ? 'badge-success' : 'badge-warning'}">${userSnapshot.hasIncome ? 'Personalized' : 'Needs income data'}</span>
          </div>

          <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-bottom:12px;">
            <div style="padding:14px;border:1px solid var(--clr-border);border-radius:14px;background:var(--clr-surface-alt);">
              <div style="font-size:12px;color:var(--clr-text-muted);margin-bottom:6px;">Monthly Income</div>
              <div style="font-size:22px;font-weight:800;color:var(--clr-text);">${userSnapshot.monthlyIncome ? Helpers.formatINR(Math.round(userSnapshot.monthlyIncome)) : '—'}</div>
            </div>
            <div style="padding:14px;border:1px solid var(--clr-border);border-radius:14px;background:var(--clr-surface-alt);">
              <div style="font-size:12px;color:var(--clr-text-muted);margin-bottom:6px;">Current EMI Load</div>
              <div style="font-size:22px;font-weight:800;color:${userSnapshot.emiLoadRatio >= 40 ? 'var(--clr-danger)' : userSnapshot.emiLoadRatio >= 25 ? 'var(--clr-warning)' : 'var(--clr-success)'};">${userSnapshot.monthlyEmiDue ? Helpers.formatINR(Math.round(userSnapshot.monthlyEmiDue)) : '—'}</div>
            </div>
            <div style="padding:14px;border:1px solid var(--clr-border);border-radius:14px;background:var(--clr-surface-alt);">
              <div style="font-size:12px;color:var(--clr-text-muted);margin-bottom:6px;">Active EMI Accounts</div>
              <div style="font-size:22px;font-weight:800;color:var(--clr-text);">${userSnapshot.activeEmiCount}</div>
            </div>
            <div style="padding:14px;border:1px solid var(--clr-border);border-radius:14px;background:var(--clr-surface-alt);">
              <div style="font-size:12px;color:var(--clr-text-muted);margin-bottom:6px;">Total Outstanding</div>
              <div style="font-size:22px;font-weight:800;color:var(--clr-primary);">${Helpers.formatINR(Math.round(userSnapshot.totalOutstanding))}</div>
            </div>
          </div>

          <div style="padding:14px;border-radius:16px;background:linear-gradient(135deg,#f8fafc 0%,#eef2ff 100%);border:1px solid #dbeafe;">
            <div style="display:flex;justify-content:space-between;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:10px;">
              <div style="font-size:13px;font-weight:700;color:var(--clr-text);">Affordability view</div>
              <span class="badge ${userSnapshot.emiLoadRatio >= 40 ? 'badge-danger' : userSnapshot.emiLoadRatio >= 25 ? 'badge-warning' : 'badge-success'}">${userSnapshot.loadBand}</span>
            </div>
            <div style="font-size:13px;color:var(--clr-text-muted);line-height:1.7;">
              ${userSnapshot.summaryText}
            </div>
            <div style="margin-top:12px;height:10px;border-radius:999px;background:#dbeafe;overflow:hidden;">
              <div style="height:100%;width:${Math.min(userSnapshot.emiLoadRatio, 100)}%;background:${userSnapshot.emiLoadRatio >= 40 ? 'var(--clr-danger)' : userSnapshot.emiLoadRatio >= 25 ? 'var(--clr-warning)' : 'var(--clr-success)'};"></div>
            </div>
            <div style="display:flex;justify-content:space-between;margin-top:6px;font-size:12px;color:var(--clr-text-muted);">
              <span>0%</span>
              <span>${userSnapshot.monthlyIncome ? `${Math.round(userSnapshot.emiLoadRatio)}% of monthly income` : 'Add income in profile for FOIR view'}</span>
              <span>50%+</span>
            </div>
          </div>

          <div class="divider"></div>
          <div style="display:grid;gap:10px;">
            ${userSnapshot.improvements.map(item => `
              <div style="display:flex;gap:10px;align-items:flex-start;padding:10px 12px;border-radius:12px;background:var(--clr-surface-alt);border:1px solid var(--clr-border);">
                <span style="font-size:16px;line-height:1;">${item.icon}</span>
                <div>
                  <div style="font-size:13px;font-weight:700;color:var(--clr-text);margin-bottom:2px;">${item.title}</div>
                  <div style="font-size:12px;color:var(--clr-text-muted);line-height:1.55;">${item.text}</div>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      </div>

      <div class="emi-suggestions-layer emi-suggestions-layer-sticky">
        <div class="emi-smart-suggestions" id="emi-smart-suggestions">
          <div class="emi-suggestions-header">
            <div class="card-title" style="margin-bottom:0;">Smart EMI Suggestions</div>
            <span class="badge badge-info">Live</span>
          </div>
          <div id="emi-suggestion-list" class="emi-suggestion-list"></div>
          <div id="emi-suggestion-undo-wrap" class="emi-suggestion-undo-wrap" style="display:none;">
            <button type="button" id="emi-suggestion-undo-btn" class="btn btn-outline btn-sm">Undo Last Suggestion</button>
          </div>
        </div>
      </div>
      </div>
      </div>

      <div style="display:none;" id="emi-top-layout-mobile-hook"></div>

      <div class="emi-section-divider"></div>

      <div class="emi-tracker-shell">
      <div class="section-header" style="margin-top:0;">
        <h3 class="section-title">Loan Summary Tracker</h3>
      </div>

      <div class="card emi-tracker-toolbar">
        <div class="emi-tracker-toolbar-row">
          <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
            <button type="button" id="emi-enable-notifications" class="btn btn-outline btn-sm">Enable Notifications</button>
            <input type="time" id="emi-reminder-time" class="form-control" style="width:130px;padding:6px 8px;" value="09:00" />
            <button type="button" id="emi-save-reminder-time" class="btn btn-outline btn-sm">Save Time</button>
            <button type="button" id="emi-send-reminder" class="btn btn-outline btn-sm">Send Reminder</button>
            <button type="button" id="emi-view-bill-reminder" class="btn btn-outline btn-sm">View All Bills Due</button>
          </div>
          <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
            <label for="emi-tracker-month" class="form-label" style="margin:0;">View Month</label>
            <input type="month" id="emi-tracker-month" class="form-control" style="width:160px;padding:6px 8px;" />
          </div>
        </div>
        <div class="emi-tracker-toolbar-row" style="margin-top:8px;">
          <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
            <button type="button" id="emi-copy-reminder" class="btn btn-outline btn-sm">Copy Reminder Text</button>
            <button type="button" id="emi-whatsapp-reminder" class="btn btn-outline btn-sm">WhatsApp</button>
            <button type="button" id="emi-email-reminder" class="btn btn-outline btn-sm">Email</button>
          </div>
          <span class="badge badge-primary">Import Excel, PDF, screenshot or text and auto-track status</span>
        </div>
      </div>

      <div id="emi-tracker-summary" class="stats-grid"></div>

      <div class="two-col emi-tracker-cards-row">
        <div class="card emi-tracker-card emi-tracker-card-cc">
          <div class="section-header emi-tracker-card-header" style="margin-bottom:8px;align-items:flex-start;gap:10px;">
            <div class="emi-tracker-card-head-copy">
              <div class="card-title" style="margin-bottom:6px;">Credit Card EMI Tracker</div>
              <div class="emi-tracker-card-description" style="font-size:13px;color:var(--clr-text-muted);line-height:1.6;">
                Import card EMI data from Excel/CSV, PDF, screenshot image, or text. Auto-detects paid/unpaid/overdue/due soon from date and status text.
              </div>
            </div>
            <span class="badge badge-info" id="cc-tracker-count">0 cards</span>
          </div>
          <div class="emi-tracker-card-actions" style="margin-bottom:8px;">
            <select id="cc-tracker-filter" class="form-control emi-tracker-filter-select">
              <option value="all">All</option>
              <option value="due">Due</option>
              <option value="paid">Paid</option>
              <option value="overdue">Overdue</option>
              <option value="due-soon">Due in 7 days</option>
            </select>
            <div class="emi-tracker-button-group" style="display:flex;gap:8px;">
              <button type="button" id="cc-add-tracker" class="btn btn-primary btn-sm">Add EMI</button>
              <button type="button" id="cc-bulk-update" class="btn btn-outline btn-sm">Bulk Update</button>
              <button type="button" id="cc-export-tracker" class="btn btn-outline btn-sm">Export</button>
              <button type="button" id="cc-download-template" class="btn btn-outline btn-sm">Download template</button>
            </div>
          </div>
          <div class="form-group" style="margin-bottom:8px;">
            <label class="form-label" for="cc-tracker-file">Import Excel / CSV / PDF / Image / Text</label>
            <input type="file" id="cc-tracker-file" class="form-control" accept=".xlsx,.xls,.csv,.pdf,.txt,.png,.jpg,.jpeg,.webp" />
          </div>
          <div id="cc-tracker-list"></div>
        </div>

        <div class="card emi-tracker-card emi-tracker-card-pl">
          <div class="section-header emi-tracker-card-header" style="margin-bottom:8px;align-items:flex-start;gap:10px;">
            <div class="emi-tracker-card-head-copy">
              <div class="card-title" style="margin-bottom:6px;">Personal Loan EMI Tracker</div>
              <div class="emi-tracker-card-description" style="font-size:13px;color:var(--clr-text-muted);line-height:1.6;">
                Import personal loan EMI data from Excel/CSV, PDF, screenshot image, or text. Auto-detects paid/unpaid/overdue/due soon from date and status text.
              </div>
            </div>
            <span class="badge badge-info" id="pl-tracker-count">0 loans</span>
          </div>
          <div class="emi-tracker-card-actions" style="margin-bottom:8px;">
            <select id="pl-tracker-filter" class="form-control emi-tracker-filter-select">
              <option value="all">All</option>
              <option value="due">Due</option>
              <option value="paid">Paid</option>
              <option value="overdue">Overdue</option>
              <option value="due-soon">Due in 7 days</option>
            </select>
            <div class="emi-tracker-button-group" style="display:flex;gap:8px;">
              <button type="button" id="pl-add-tracker" class="btn btn-primary btn-sm">Add EMI</button>
              <button type="button" id="pl-bulk-update" class="btn btn-outline btn-sm">Bulk Update</button>
              <button type="button" id="pl-export-tracker" class="btn btn-outline btn-sm">Export</button>
              <button type="button" id="pl-download-template" class="btn btn-outline btn-sm">Download template</button>
            </div>
          </div>
          <div class="form-group" style="margin-bottom:8px;">
            <label class="form-label" for="pl-tracker-file">Import Excel / CSV / PDF / Image / Text</label>
            <input type="file" id="pl-tracker-file" class="form-control" accept=".xlsx,.xls,.csv,.pdf,.txt,.png,.jpg,.jpeg,.webp" />
          </div>
          <div style="font-size:12px;color:var(--clr-text-muted);margin-bottom:10px;">
            Mark Paid works for the current month. It automatically becomes due again next month.
          </div>
          <div id="pl-tracker-list"></div>
        </div>
      </div>

      <div class="two-col" style="margin-top:12px;">
        <div class="card">
          <div class="card-title" style="margin-bottom:12px;">Outstanding by Bank</div>
          <div class="chart-container" style="height:260px;">
            <canvas id="emi-tracker-bank-chart"></canvas>
          </div>
        </div>
        <div class="card">
          <div class="card-title" style="margin-bottom:12px;">Outstanding by Loan Type</div>
          <div class="chart-container" style="height:260px;">
            <canvas id="emi-tracker-type-chart"></canvas>
          </div>
        </div>
      </div>
      </div>

      </div>

      <div id="emi-tracker-modal" class="modal-overlay" style="display:none;">
        <div class="modal">
          <div class="modal-header">
            <h3 class="modal-title" id="emi-tracker-modal-title">Edit EMI</h3>
            <button class="modal-close" id="emi-tracker-modal-close">✕</button>
          </div>
          <input type="hidden" id="emi-tracker-kind" />
          <input type="hidden" id="emi-tracker-id" />
          <div class="form-group">
            <label class="form-label" for="emi-tracker-name">Name</label>
            <input type="text" id="emi-tracker-name" class="form-control" />
          </div>
          <div class="form-group">
            <label class="form-label" for="emi-tracker-bank">Bank</label>
            <input type="text" id="emi-tracker-bank" class="form-control" />
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="emi-tracker-outstanding">Outstanding (₹)</label>
              <input type="number" id="emi-tracker-outstanding" class="form-control" min="0" step="1" />
            </div>
            <div class="form-group">
              <label class="form-label" for="emi-tracker-emi">EMI (₹)</label>
              <input type="number" id="emi-tracker-emi" class="form-control" min="0" step="1" />
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="emi-tracker-roi">ROI (%)</label>
              <input type="number" id="emi-tracker-roi" class="form-control" min="0" step="0.1" />
            </div>
            <div class="form-group">
              <label class="form-label" for="emi-tracker-tenure">Tenure (Months)</label>
              <input type="number" id="emi-tracker-tenure" class="form-control" min="1" step="1" />
            </div>
          </div>
          <div class="form-group">
            <label class="form-label" for="emi-tracker-due-date">Due Date</label>
            <input type="date" id="emi-tracker-due-date" class="form-control" min="1000-01-01" max="9999-12-31" />
          </div>
          <div style="display:flex;gap:12px;justify-content:flex-end;margin-top:8px;">
            <button class="btn btn-outline" id="emi-tracker-cancel">Cancel</button>
            <button class="btn btn-primary" id="emi-tracker-save">Save Changes</button>
          </div>
        </div>
      </div>

      <div id="emi-history-modal" class="modal-overlay" style="display:none;">
        <div class="modal" style="max-width:820px;">
          <div class="modal-header">
            <h3 class="modal-title" id="emi-history-title">Payment History</h3>
            <button class="modal-close" id="emi-history-close">✕</button>
          </div>
          <div id="emi-history-body"></div>
          <div style="display:flex;justify-content:flex-end;margin-top:12px;">
            <button class="btn btn-outline" id="emi-history-close-btn">Close</button>
          </div>
        </div>
      </div>

      <div id="emi-bulk-update-modal" class="modal-overlay" style="display:none;">
        <div class="modal" style="max-width:900px;">
          <div class="modal-header">
            <h3 class="modal-title">Bulk Generate EMI Plans</h3>
            <button class="modal-close" id="emi-bulk-update-close">✕</button>
          </div>
          <input type="hidden" id="emi-bulk-update-kind" />
          <div style="margin-bottom:16px;border:1px solid var(--clr-border);border-radius:var(--radius-md);padding:12px;background:var(--clr-surface-alt);">
            <div style="display:flex;align-items:center;gap:10px;margin-bottom:12px;">
              <input type="checkbox" id="emi-bulk-create-new" style="width:18px;height:18px;cursor:pointer;" />
              <label for="emi-bulk-create-new" style="cursor:pointer;font-weight:600;">Create New EMI Account</label>
            </div>
            
            <div id="emi-bulk-create-fields" style="display:none;gap:12px;flex-wrap:wrap;">
              <div class="form-group" style="flex:1;min-width:200px;">
                <label class="form-label" for="emi-bulk-create-name">Account Name</label>
                <input type="text" id="emi-bulk-create-name" class="form-control" placeholder="e.g., HDFC Credit Card" />
              </div>
              <div class="form-group" style="flex:1;min-width:200px;">
                <label class="form-label" for="emi-bulk-create-bank">Bank Name</label>
                <input type="text" id="emi-bulk-create-bank" class="form-control" placeholder="e.g., HDFC Bank" />
              </div>
            </div>
          </div>

          <div style="margin-bottom:16px;">
            <div style="font-size:13px;color:var(--clr-text-muted);margin-bottom:12px;">Or select existing accounts to update:</div>
            <div style="max-height:180px;overflow-y:auto;border:1px solid var(--clr-border);border-radius:var(--radius-md);padding:10px;" id="emi-bulk-update-list"></div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="emi-bulk-update-new-emi">EMI Amount (₹)</label>
              <input type="number" id="emi-bulk-update-new-emi" class="form-control" min="1" step="1" placeholder="e.g., 21863" />
            </div>
            <div class="form-group">
              <label class="form-label" for="emi-bulk-update-day-of-month">Due Day of Month (1-31)</label>
              <input type="number" id="emi-bulk-update-day-of-month" class="form-control" min="1" max="31" step="1" placeholder="e.g., 7th of every month" />
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="emi-bulk-update-start-date">EMI Start Date</label>
              <input type="date" id="emi-bulk-update-start-date" class="form-control" min="1000-01-01" max="9999-12-31" />
            </div>
            <div class="form-group">
              <label class="form-label" for="emi-bulk-update-end-date">EMI End Date</label>
              <input type="date" id="emi-bulk-update-end-date" class="form-control" min="1000-01-01" max="9999-12-31" />
            </div>
          </div>
          <div style="background:var(--clr-surface-alt);padding:12px;border-radius:var(--radius-md);margin-bottom:12px;">
            <div style="display:flex;gap:16px;flex-wrap:wrap;">
              <div style="flex:1;min-width:150px;">
                <div style="font-size:12px;color:var(--clr-text-muted);margin-bottom:4px;">Total Installments</div>
                <div style="font-size:20px;font-weight:700;color:var(--clr-primary);" id="emi-bulk-total-count">0</div>
              </div>
              <div style="flex:1;min-width:150px;">
                <div style="font-size:12px;color:var(--clr-text-muted);margin-bottom:4px;">Total Amount</div>
                <div style="font-size:20px;font-weight:700;color:var(--clr-primary);" id="emi-bulk-total-amount">₹0</div>
              </div>
              <div style="flex:1;min-width:150px;">
                <div style="font-size:12px;color:var(--clr-text-muted);margin-bottom:4px;">Paid / Unpaid</div>
                <div style="font-size:16px;font-weight:700;">
                  <span style="color:var(--clr-success);" id="emi-bulk-paid-count">0</span> / <span style="color:var(--clr-danger);" id="emi-bulk-unpaid-count">0</span>
                </div>
              </div>
            </div>
          </div>
          <div style="font-size:12px;color:var(--clr-text-muted);margin-bottom:12px;background:var(--clr-surface-alt);padding:10px;border-radius:var(--radius-md);">
            <strong>📋 Instructions:</strong>
            <ul style="margin:4px 0;padding-left:20px;">
              <li>Enter EMI amount and due day (e.g., 21863 for 7th)</li>
              <li>Set start and end dates for the EMI plan</li>
              <li>System generates one installment per month on the specified day</li>
              <li>Already paid installments are preserved</li>
            </ul>
          </div>
          <div style="display:flex;gap:12px;justify-content:flex-end;margin-top:12px;">
            <button class="btn btn-outline" id="emi-bulk-update-cancel">Cancel</button>
            <button class="btn btn-primary" id="emi-bulk-update-apply">Generate Plans</button>
          </div>
        </div>
      </div>

      <div id="emi-consolidated-reminder-modal" class="modal-overlay" style="display:none;">
        <div class="modal" style="max-width:1000px;max-height:80vh;overflow-y:auto;">
          <div class="modal-header">
            <h3 class="modal-title">📋 All Bills Due This Month</h3>
            <button class="modal-close" id="emi-consolidated-reminder-close">✕</button>
          </div>
          <div id="emi-consolidated-reminder-body"></div>
          <div style="display:flex;gap:12px;justify-content:flex-end;margin-top:16px;padding:16px;border-top:1px solid var(--clr-border);">
            <button type="button" class="btn btn-outline" id="emi-consolidated-reminder-copy">Copy All</button>
            <button type="button" class="btn btn-outline" id="emi-consolidated-reminder-whatsapp">WhatsApp</button>
            <button type="button" class="btn btn-outline" id="emi-consolidated-reminder-email">Email</button>
            <button type="button" class="btn btn-outline" id="emi-consolidated-reminder-close-btn">Close</button>
          </div>
        </div>
      </div>
      </div>
    `;

    bindSliders();
    calculate();
    applyTopLayoutResponsiveness();
    bindTrackerEvents();
    const suggestionsHeader = container.querySelector('#emi-smart-suggestions .emi-suggestions-header');
    if (suggestionsHeader) {
      Helpers.makeCollapsible(suggestionsHeader, {
        key: 'emi_suggestions',
        title: suggestionsHeader.querySelector('.card-title'),
      });
    }
    const trackerHeader = container.querySelector('.emi-tracker-shell > .section-header');
    if (trackerHeader) {
      Helpers.makeCollapsible(trackerHeader, {
        key: 'emi_tracker',
        title: trackerHeader.querySelector('.section-title'),
      });
    }
    const trackerMonthEl = document.getElementById('emi-tracker-month');
    if (trackerMonthEl) trackerMonthEl.value = Helpers.currentMonthStr();
    initNotificationControls();
    startDailyReminderScheduler();
    Helpers.enforceDateInput('emi-tracker-due-date');
    maybeConsolidateLegacyInstallmentRows('creditCard');
    maybeConsolidateLegacyInstallmentRows('personalLoan');
    renderTrackerViews();
  }

  function applyTopLayoutResponsiveness() {
    const container = document.getElementById('module-container');
    if (!container) return;
    const topGrid = container.querySelector('.emi-top-grid');
    if (!topGrid) return;
    const syncLayout = () => {
      topGrid.style.gridTemplateColumns = window.innerWidth < 1100
        ? '1fr'
        : 'repeat(3, minmax(0, 1fr))';
    };
    syncLayout();
    window.addEventListener('resize', syncLayout, { passive: true });
  }

  function bindSliders() {
    ['emi-principal', 'emi-rate', 'emi-tenure'].forEach(id => {
      document.getElementById(id)?.addEventListener('input', () => {
        updateDisplays();
        calculate();
      });
    });
    bindSuggestionActions();
    updateDisplays();
  }

  function bindSuggestionActions() {
    const listEl = document.getElementById('emi-suggestion-list');
    if (!listEl) return;
    listEl.addEventListener('click', event => {
      const button = event.target.closest('button[data-suggestion-action]');
      if (!button) return;
      event.preventDefault();
      applySuggestionAction(button.dataset.suggestionAction || '', button.dataset.suggestionValue || '');
    });

    document.getElementById('emi-suggestion-undo-btn')?.addEventListener('click', event => {
      event.preventDefault();
      undoLastSuggestionAction();
    });
  }

  function updateDisplays() {
    const principal = parseFloat(document.getElementById('emi-principal').value);
    const rate = parseFloat(document.getElementById('emi-rate').value);
    const tenure = parseFloat(document.getElementById('emi-tenure').value);
    document.getElementById('emi-principal-display').textContent = Helpers.formatINR(principal);
    document.getElementById('emi-rate-display').textContent = rate.toFixed(1) + '%';
    document.getElementById('emi-tenure-display').textContent = tenure + (tenure === 1 ? ' yr' : ' yrs');
  }

  function calculate() {
    const principal = parseFloat(document.getElementById('emi-principal').value);
    const annualRate = parseFloat(document.getElementById('emi-rate').value);
    const tenureYears = parseFloat(document.getElementById('emi-tenure').value);
    const breakdown = getEmiBreakdown(principal, annualRate, tenureYears * 12);

    document.getElementById('emi-monthly').textContent = Helpers.formatINR(Math.round(breakdown.emi));
    document.getElementById('emi-interest').textContent = Helpers.formatINR(Math.round(breakdown.totalInterest));
    document.getElementById('emi-total').textContent = Helpers.formatINR(Math.round(breakdown.totalPayment));

    renderPieChart(principal, breakdown.totalInterest);
    renderAmortization(principal, breakdown.monthlyRate, breakdown.emi, Math.min(breakdown.months, 12));
    renderCalculatorSuggestions(principal, annualRate, tenureYears, breakdown);
  }

  function renderCalculatorSuggestions(principal, annualRate, tenureYears, breakdown) {
    const listEl = document.getElementById('emi-suggestion-list');
    if (!listEl) return;

    const suggestions = getCalculatorSuggestions(principal, annualRate, tenureYears, breakdown);
    listEl.innerHTML = suggestions.map(item => `
      <div class="emi-suggestion-item ${item.tone ? `is-${item.tone}` : ''}">
        <div class="emi-suggestion-icon">${item.icon}</div>
        <div>
          <div class="emi-suggestion-title">${item.title}</div>
          <div class="emi-suggestion-text">${item.text}</div>
          ${item.action ? `<button type="button" class="btn btn-outline btn-sm emi-suggestion-cta" data-suggestion-action="${item.action.type}" data-suggestion-value="${item.action.value || ''}">${item.action.label}</button>` : ''}
        </div>
      </div>
    `).join('');
  }

  function applySuggestionAction(action, value) {
    const principalEl = document.getElementById('emi-principal');
    const rateEl = document.getElementById('emi-rate');
    const tenureEl = document.getElementById('emi-tenure');
    if (!principalEl || !rateEl || !tenureEl) return;

    if (action === 'open-profile') {
      window.location.hash = '#profile';
      return;
    }

    if (action === 'shorten-tenure') {
      rememberSuggestionState();
      const yearsToReduce = Math.max(1, parseInt(value || '1', 10));
      tenureEl.value = String(clampToSlider('emi-tenure', parseFloat(tenureEl.value) - yearsToReduce));
      updateDisplays();
      calculate();
      updateSuggestionUndoUi();
      Helpers.toast('Applied shorter tenure suggestion.', 'success');
      return;
    }

    if (action === 'reduce-principal') {
      rememberSuggestionState();
      const reductionPct = Math.max(1, Math.min(50, parseFloat(value || '10')));
      principalEl.value = String(clampToSlider('emi-principal', parseFloat(principalEl.value) * (1 - reductionPct / 100)));
      updateDisplays();
      calculate();
      updateSuggestionUndoUi();
      Helpers.toast('Applied lower principal suggestion.', 'success');
      return;
    }

    if (action === 'reduce-rate') {
      rememberSuggestionState();
      const rateDrop = Math.max(0.1, parseFloat(value || '0.5'));
      rateEl.value = String(clampToSlider('emi-rate', parseFloat(rateEl.value) - rateDrop));
      updateDisplays();
      calculate();
      updateSuggestionUndoUi();
      Helpers.toast('Applied lower rate suggestion.', 'success');
    }
  }

  function rememberSuggestionState() {
    const principalEl = document.getElementById('emi-principal');
    const rateEl = document.getElementById('emi-rate');
    const tenureEl = document.getElementById('emi-tenure');
    if (!principalEl || !rateEl || !tenureEl) return;

    lastSuggestionState = {
      principal: principalEl.value,
      rate: rateEl.value,
      tenure: tenureEl.value,
    };
  }

  function updateSuggestionUndoUi() {
    const wrap = document.getElementById('emi-suggestion-undo-wrap');
    if (!wrap) return;
    wrap.style.display = lastSuggestionState ? 'flex' : 'none';
  }

  function undoLastSuggestionAction() {
    if (!lastSuggestionState) return;

    const principalEl = document.getElementById('emi-principal');
    const rateEl = document.getElementById('emi-rate');
    const tenureEl = document.getElementById('emi-tenure');
    if (!principalEl || !rateEl || !tenureEl) return;

    principalEl.value = String(clampToSlider('emi-principal', parseFloat(lastSuggestionState.principal)));
    rateEl.value = String(clampToSlider('emi-rate', parseFloat(lastSuggestionState.rate)));
    tenureEl.value = String(clampToSlider('emi-tenure', parseFloat(lastSuggestionState.tenure)));

    lastSuggestionState = null;
    updateDisplays();
    calculate();
    updateSuggestionUndoUi();
    Helpers.toast('Last suggestion reverted.', 'success');
  }

  function getCalculatorSuggestions(principal, annualRate, tenureYears, breakdown) {
    const suggestions = [];
    const userSnapshot = getUserEmiSnapshot();
    const interestRatio = principal > 0 ? (breakdown.totalInterest / principal) * 100 : 0;

    if (userSnapshot.monthlyIncome > 0) {
      const projectedMonthlyLoad = userSnapshot.monthlyEmiDue + breakdown.emi;
      const projectedRatio = (projectedMonthlyLoad / userSnapshot.monthlyIncome) * 100;
      if (projectedRatio >= 45) {
        suggestions.push({
          icon: '🚨',
          tone: 'danger',
          title: 'EMI may feel heavy on income',
          text: `With this loan, total EMI outflow can reach about ${Math.round(projectedRatio)}% of your income (${Helpers.formatINR(Math.round(projectedMonthlyLoad))}/month). Try lower principal or longer down payment before starting.`,
          action: { type: 'reduce-principal', value: '10', label: 'Reduce principal by 10%' }
        });
      } else if (projectedRatio >= 30) {
        suggestions.push({
          icon: '⚖️',
          tone: 'warning',
          title: 'Keep a cushion for monthly cash flow',
          text: `This plan uses around ${Math.round(projectedRatio)}% of your monthly income. Keep at least 15-20% income free for savings and emergencies.`
        });
      } else {
        suggestions.push({
          icon: '✅',
          tone: 'success',
          title: 'Affordability looks comfortable',
          text: `Projected EMI burden is around ${Math.round(projectedRatio)}% of monthly income, which is generally manageable if income stays stable.`
        });
      }
    } else {
      suggestions.push({
        icon: '🧾',
        tone: 'info',
        title: 'Add income for better suggestions',
        text: 'Update annual income in Profile to get a personalized affordability view and safer EMI target.',
        action: { type: 'open-profile', label: 'Update Profile Income' }
      });
    }

    if (interestRatio >= 80) {
      suggestions.push({
        icon: '📉',
        tone: 'warning',
        title: 'Interest cost is very high',
        text: `You may pay interest close to ${Math.round(interestRatio)}% of principal. A shorter tenure or part-prepayment can reduce this significantly.`
      });
    }

    if (breakdown.months > 24) {
      const shorter = getEmiBreakdown(principal, annualRate, Math.max(12, breakdown.months - 12));
      const emiJump = shorter.emi - breakdown.emi;
      const savedInterest = breakdown.totalInterest - shorter.totalInterest;
      if (savedInterest > 0) {
        suggestions.push({
          icon: '⏱️',
          tone: 'info',
          title: '1 year shorter tenure idea',
          text: `If you reduce tenure by 1 year, EMI may increase by about ${Helpers.formatINR(Math.round(emiJump))}/month but you can save nearly ${Helpers.formatINR(Math.round(savedInterest))} in interest.`,
          action: { type: 'shorten-tenure', value: '1', label: 'Apply -1 year tenure' }
        });
      }
    }

    if (annualRate > 8) {
      const lowerRate = Math.max(1, annualRate - 0.5);
      const alt = getEmiBreakdown(principal, lowerRate, breakdown.months);
      const savings = breakdown.totalInterest - alt.totalInterest;
      if (savings > 0) {
        suggestions.push({
          icon: '💬',
          tone: 'info',
          title: 'Rate negotiation opportunity',
          text: `Even a 0.5% lower rate can save about ${Helpers.formatINR(Math.round(savings))} over this loan period. Check refinance or balance transfer offers.`,
          action: { type: 'reduce-rate', value: '0.5', label: 'Try rate -0.5%' }
        });
      }
    }

    if (!suggestions.length) {
      suggestions.push({
        icon: '📌',
        tone: 'info',
        title: 'Keep reviewing this plan',
        text: 'Revisit EMI options after salary changes or bonus months to close principal faster and cut interest.'
      });
    }

    return suggestions.slice(0, 4);
  }

  function bindSpecialEmiInputs() {
    ['cc-outstanding', 'cc-rate', 'cc-tenure', 'cc-fee-rate', 'cc-gst-rate', 'pl-principal', 'pl-rate', 'pl-tenure', 'pl-income'].forEach(id => {
      document.getElementById(id)?.addEventListener('input', calculateSpecialEmis);
      document.getElementById(id)?.addEventListener('change', calculateSpecialEmis);
    });

    document.getElementById('cc-load-main')?.addEventListener('click', () => loadSpecialIntoMain('cc'));
    document.getElementById('pl-load-main')?.addEventListener('click', () => loadSpecialIntoMain('pl'));
  }

  function calculateSpecialEmis() {
    const ccOutstanding = parseFloat(document.getElementById('cc-outstanding')?.value) || 0;
    const ccRate = parseFloat(document.getElementById('cc-rate')?.value) || 0;
    const ccTenureMonths = parseFloat(document.getElementById('cc-tenure')?.value) || 0;
    const ccFeeRate = parseFloat(document.getElementById('cc-fee-rate')?.value) || 0;
    const ccGstRate = parseFloat(document.getElementById('cc-gst-rate')?.value) || 0;
    const ccBreakdown = getEmiBreakdown(ccOutstanding, ccRate, ccTenureMonths);
    const ccFeeAmount = ccOutstanding * (ccFeeRate / 100);
    const ccGstAmount = ccFeeAmount * (ccGstRate / 100);
    updateCreditCardSpecialResult(ccBreakdown, ccFeeAmount + ccGstAmount);

    const plPrincipal = parseFloat(document.getElementById('pl-principal')?.value) || 0;
    const plRate = parseFloat(document.getElementById('pl-rate')?.value) || 0;
    const plTenureYears = parseFloat(document.getElementById('pl-tenure')?.value) || 0;
    const plIncome = parseFloat(document.getElementById('pl-income')?.value) || 0;
    const plBreakdown = getEmiBreakdown(plPrincipal, plRate, plTenureYears * 12);
    updatePersonalLoanSpecialResult(plBreakdown, plPrincipal, plIncome);
  }

  function updateCreditCardSpecialResult(breakdown, fees) {
    document.getElementById('cc-emi-monthly').textContent = Helpers.formatINR(Math.round(breakdown.emi));
    document.getElementById('cc-emi-interest').textContent = Helpers.formatINR(Math.round(breakdown.totalInterest));
    document.getElementById('cc-emi-fees').textContent = Helpers.formatINR(Math.round(fees));
    document.getElementById('cc-emi-total').textContent = Helpers.formatINR(Math.round(breakdown.totalPayment + fees));
  }

  function updatePersonalLoanSpecialResult(breakdown, principal, income) {
    document.getElementById('pl-emi-monthly').textContent = Helpers.formatINR(Math.round(breakdown.emi));
    document.getElementById('pl-emi-interest').textContent = Helpers.formatINR(Math.round(breakdown.totalInterest));
    document.getElementById('pl-emi-total').textContent = Helpers.formatINR(Math.round(breakdown.totalPayment));

    const note = document.getElementById('pl-eligibility-note');
    if (!note) return;
    if (!income) {
      note.textContent = 'Add your monthly income to see a simple eligibility suggestion.';
      return;
    }

    const maxRecommendedEmi = income * 0.4;
    const estimatedEligibleAmount = Math.max(0, maxRecommendedEmi * breakdown.months * 0.72);
    const status = breakdown.emi <= maxRecommendedEmi
      ? '<span class="badge badge-success">Looks comfortable</span>'
      : '<span class="badge badge-warning">EMI looks heavy</span>';

    note.innerHTML = `
      ${status}<br/>
      Suggested max EMI at 40% FOIR: <strong>${Helpers.formatINR(Math.round(maxRecommendedEmi))}</strong>.<br/>
      Your selected EMI: <strong>${Helpers.formatINR(Math.round(breakdown.emi))}</strong> for loan amount <strong>${Helpers.formatINR(Math.round(principal))}</strong>.<br/>
      Rough eligible loan estimate on this income: <strong>${Helpers.formatINR(Math.round(estimatedEligibleAmount))}</strong>.
    `;
  }

  function loadSpecialIntoMain(type) {
    if (type === 'cc') {
      const outstanding = parseFloat(document.getElementById('cc-outstanding')?.value) || 0;
      const rate = parseFloat(document.getElementById('cc-rate')?.value) || 0;
      const months = parseFloat(document.getElementById('cc-tenure')?.value) || 0;
      document.getElementById('emi-principal').value = clampToSlider('emi-principal', outstanding);
      document.getElementById('emi-rate').value = clampToSlider('emi-rate', rate);
      document.getElementById('emi-tenure').value = clampToSlider('emi-tenure', Math.max(1, Math.ceil(months / 12)));
      updateDisplays();
      calculate();
      Helpers.toast('Credit card EMI loaded into main calculator.', 'success');
      return;
    }

    const principal = parseFloat(document.getElementById('pl-principal')?.value) || 0;
    const rate = parseFloat(document.getElementById('pl-rate')?.value) || 0;
    const years = parseFloat(document.getElementById('pl-tenure')?.value) || 0;
    document.getElementById('emi-principal').value = clampToSlider('emi-principal', principal);
    document.getElementById('emi-rate').value = clampToSlider('emi-rate', rate);
    document.getElementById('emi-tenure').value = clampToSlider('emi-tenure', years);
    updateDisplays();
    calculate();
    Helpers.toast('Personal loan EMI loaded into main calculator.', 'success');
  }

  function bindTrackerEvents() {
    document.getElementById('cc-add-tracker')?.addEventListener('click', () => openTrackerModal('creditCard', ''));
    document.getElementById('pl-add-tracker')?.addEventListener('click', () => openTrackerModal('personalLoan', ''));
    document.getElementById('cc-bulk-update')?.addEventListener('click', () => openBulkUpdateModal('creditCard'));
    document.getElementById('pl-bulk-update')?.addEventListener('click', () => openBulkUpdateModal('personalLoan'));
    document.getElementById('cc-download-template')?.addEventListener('click', () => downloadTrackerTemplate('creditCard'));
    document.getElementById('pl-download-template')?.addEventListener('click', () => downloadTrackerTemplate('personalLoan'));
    document.getElementById('cc-export-tracker')?.addEventListener('click', () => exportTracker('creditCard'));
    document.getElementById('pl-export-tracker')?.addEventListener('click', () => exportTracker('personalLoan'));
    document.getElementById('cc-tracker-filter')?.addEventListener('change', renderTrackerViews);
    document.getElementById('pl-tracker-filter')?.addEventListener('change', renderTrackerViews);
    document.getElementById('emi-tracker-month')?.addEventListener('change', renderTrackerViews);
    document.getElementById('cc-tracker-file')?.addEventListener('change', event => {
      importTrackerFile('creditCard', event.target.files?.[0], event.target);
    });
    document.getElementById('pl-tracker-file')?.addEventListener('change', event => {
      importTrackerFile('personalLoan', event.target.files?.[0], event.target);
    });

    document.getElementById('emi-tracker-modal-close')?.addEventListener('click', closeTrackerModal);
    document.getElementById('emi-tracker-cancel')?.addEventListener('click', closeTrackerModal);
    document.getElementById('emi-tracker-save')?.addEventListener('click', saveTrackerModal);
    document.getElementById('emi-history-close')?.addEventListener('click', () => closeHistoryModal(true));
    document.getElementById('emi-history-close-btn')?.addEventListener('click', () => closeHistoryModal(true));
    document.getElementById('emi-history-body')?.addEventListener('click', handleHistoryModalAction);
    document.getElementById('emi-bulk-update-close')?.addEventListener('click', closeBulkUpdateModal);
    document.getElementById('emi-bulk-update-cancel')?.addEventListener('click', closeBulkUpdateModal);
    document.getElementById('emi-bulk-update-apply')?.addEventListener('click', applyBulkUpdate);
    document.getElementById('emi-send-reminder')?.addEventListener('click', () => sendReminderNow(true));
    document.getElementById('emi-copy-reminder')?.addEventListener('click', copyReminderText);
    document.getElementById('emi-whatsapp-reminder')?.addEventListener('click', openWhatsAppReminder);
    document.getElementById('emi-email-reminder')?.addEventListener('click', openEmailReminder);
    document.getElementById('emi-enable-notifications')?.addEventListener('click', toggleNotificationsEnabled);
    document.getElementById('emi-save-reminder-time')?.addEventListener('click', saveReminderTime);
    document.getElementById('emi-view-bill-reminder')?.addEventListener('click', showConsolidatedBillReminder);
    document.getElementById('emi-consolidated-reminder-close')?.addEventListener('click', closeConsolidatedBillReminder);
    document.getElementById('emi-consolidated-reminder-close-btn')?.addEventListener('click', closeConsolidatedBillReminder);
    document.getElementById('emi-consolidated-reminder-copy')?.addEventListener('click', copyConsolidatedReminder);
    document.getElementById('emi-consolidated-reminder-whatsapp')?.addEventListener('click', openConsolidatedWhatsApp);
    document.getElementById('emi-consolidated-reminder-email')?.addEventListener('click', openConsolidatedEmail);

    document.getElementById('cc-tracker-list')?.addEventListener('click', event => handleTrackerAction('creditCard', event));
    document.getElementById('pl-tracker-list')?.addEventListener('click', event => handleTrackerAction('personalLoan', event));
  }

  async function importTrackerFile(kind, file, inputEl) {
    if (!file) return;

    try {
      const importType = detectImportType(file);
      let imported = [];

      if (importType === 'spreadsheet') {
        imported = await parseSpreadsheetImport(kind, file);
      } else if (importType === 'pdf') {
        Helpers.toast('Reading PDF and extracting EMI rows...', 'warning');
        imported = await parsePdfImport(kind, file);
      } else if (importType === 'image') {
        Helpers.toast('Reading screenshot and extracting EMI rows...', 'warning');
        imported = await parseImageImport(kind, file);
      } else if (importType === 'text') {
        imported = await parseTextImport(kind, file);
      } else {
        Helpers.toast('Unsupported file type. Use Excel, CSV, PDF, image, or text.', 'error');
        if (inputEl) inputEl.value = '';
        return;
      }

      if (!imported.length) {
        Helpers.toast('No valid EMI rows found in the uploaded file.', 'warning');
        if (inputEl) inputEl.value = '';
        return;
      }

      const existingItems = getTrackerItems(kind);
      const merged = mergeImportedTrackerItems(existingItems, imported);
      saveTrackerItems(kind, merged.items);
      renderTrackerViews();
      const mergedMsg = merged.updatedCount > 0 ? `, ${merged.updatedCount} updated` : '';
      Helpers.toast(merged.addedCount + ' EMI rows imported successfully' + mergedMsg + '.', 'success');
    } catch {
      Helpers.toast('Could not read the uploaded file.', 'error');
    }

    if (inputEl) inputEl.value = '';
  }

  function detectImportType(file) {
    const name = String(file?.name || '').toLowerCase();
    const mime = String(file?.type || '').toLowerCase();
    if (/\.(xlsx|xls|csv)$/.test(name) || mime.includes('spreadsheet') || mime.includes('excel') || mime.includes('csv')) return 'spreadsheet';
    if (/\.pdf$/.test(name) || mime.includes('pdf')) return 'pdf';
    if (/\.(txt|text)$/.test(name) || mime.startsWith('text/')) return 'text';
    if (/\.(png|jpg|jpeg|webp)$/.test(name) || mime.startsWith('image/')) return 'image';
    return 'unknown';
  }

  async function parseSpreadsheetImport(kind, file) {
    if (typeof XLSX === 'undefined') {
      Helpers.toast('Excel import library is not loaded.', 'error');
      return [];
    }

    const buffer = await file.arrayBuffer();
    const workbook = XLSX.read(buffer, { type: 'array', cellDates: true });
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    let imported = parseStatementFormatRows(kind, sheet);
    if (!imported.length) {
      const rows = XLSX.utils.sheet_to_json(sheet, { defval: '', raw: false });
      imported = rows.map(row => normalizeImportedRecord(kind, row)).filter(Boolean);
    }
    return imported;
  }

  async function parseTextImport(kind, file) {
    const text = await file.text();
    return parseTextToImportedRecords(kind, text);
  }

  async function parsePdfImport(kind, file) {
    if (typeof pdfjsLib === 'undefined') {
      Helpers.toast('PDF parser is not loaded.', 'error');
      return [];
    }

    if (pdfjsLib.GlobalWorkerOptions) {
      pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
    }

    const buffer = await file.arrayBuffer();
    const loadingTask = pdfjsLib.getDocument({ data: buffer });
    const pdf = await loadingTask.promise;
    let fullText = '';
    for (let pageIndex = 1; pageIndex <= pdf.numPages; pageIndex++) {
      const page = await pdf.getPage(pageIndex);
      const content = await page.getTextContent();
      const pageText = content.items.map(item => item.str || '').join(' ');
      fullText += '\n' + pageText;
    }
    return parseTextToImportedRecords(kind, fullText);
  }

  async function parseImageImport(kind, file) {
    if (typeof Tesseract === 'undefined') {
      Helpers.toast('OCR library is not loaded.', 'error');
      return [];
    }

    const result = await Tesseract.recognize(file, 'eng');
    const extracted = result?.data?.text || '';
    return parseTextToImportedRecords(kind, extracted);
  }

  function parseTextToImportedRecords(kind, text) {
    const rawText = String(text || '');
    if (!rawText.trim()) return [];

    const lines = rawText
      .split(/\r?\n/)
      .map(line => line.trim())
      .filter(Boolean);

    const parsed = lines
      .map(line => parseTextLineToRecord(kind, line))
      .filter(Boolean);

    if (parsed.length) {
      return aggregateTextRecordsIntoAccounts(kind, parsed, rawText);
    }

    const bulkRows = parseBulkTextRows(rawText);
    const normalized = bulkRows.map(row => normalizeImportedRecord(kind, row)).filter(Boolean);
    return aggregateTextRecordsIntoAccounts(kind, normalized, rawText);
  }

  function parseTextLineToRecord(kind, line) {
    const dueDate = extractDateFromText(line);
    if (!dueDate) return null;

    const amounts = extractAmountsFromText(line);
    if (!amounts.length) return null;

    const principal = amounts[0] || 0;
    const interest = amounts[1] || 0;
    const emiAmount = principal + interest;
    if (!emiAmount) return null;

    const paymentState = parsePaymentState(line) || 'unpaid';
    const bank = extractBankHint(line) || 'Unknown';
    const nameHint = extractAccountNameHint(line, kind);

    return {
      id: Helpers.uid(),
      name: nameHint || (kind === 'creditCard' ? 'Credit Card EMI' : 'Personal Loan EMI'),
      bank,
      outstanding: emiAmount,
      emiAmount,
      roi: kind === 'creditCard' ? 30 : 12.5,
      tenureMonths: kind === 'creditCard' ? 6 : 36,
      dueDate,
      paymentState,
      lastPaidMonth: paymentState === 'paid' ? dueDate.slice(0, 7) : '',
      lastPaidAt: paymentState === 'paid' ? dueDate : '',
      lastPaymentReduction: 0,
      paymentHistory: [],
      createdAt: Helpers.todayISO(),
    };
  }

  function aggregateTextRecordsIntoAccounts(kind, records, rawText) {
    if (!Array.isArray(records) || !records.length) return [];

    const grouped = new Map();
    records.forEach(record => {
      const key = `${String(record.bank || 'Unknown').toLowerCase()}|${normalizeDuplicateName(record.name || '') || 'default'}`;
      if (!grouped.has(key)) grouped.set(key, []);
      grouped.get(key).push(record);
    });

    const accountNameFromText = extractAccountNameHint(rawText, kind);
    const aggregated = [];

    grouped.forEach(group => {
      const uniqueInstallments = dedupeInstallmentRows(group);
      if (uniqueInstallments.length <= 1) {
        aggregated.push(group[0]);
        return;
      }

      const installments = uniqueInstallments
        .map(item => ({
          id: Helpers.uid(),
          dueDate: item.dueDate,
          emiAmount: parseMoneyValue(item.emiAmount),
          paymentState: parsePaymentState(item.paymentState) || 'unpaid',
          paidAt: item.lastPaidAt || '',
        }))
        .sort((a, b) => (a.dueDate || '').localeCompare(b.dueDate || ''));

      const first = group[0];
      const nextPending = getNextPendingInstallmentFromList(installments);
      const latestPaid = installments
        .filter(inst => inst.paymentState === 'paid' && inst.paidAt)
        .sort((a, b) => a.paidAt.localeCompare(b.paidAt))
        .pop();
      const remaining = installments.filter(inst => inst.paymentState !== 'paid');

      aggregated.push({
        id: Helpers.uid(),
        name: accountNameFromText || first.name || (kind === 'creditCard' ? 'Credit Card EMI' : 'Personal Loan EMI'),
        bank: first.bank || 'Unknown',
        outstanding: remaining.reduce((sum, inst) => sum + (inst.emiAmount || 0), 0),
        emiAmount: nextPending?.emiAmount || installments[0]?.emiAmount || first.emiAmount || 0,
        roi: first.roi || (kind === 'creditCard' ? 30 : 12.5),
        tenureMonths: Math.max(first.tenureMonths || installments.length, installments.length),
        dueDate: nextPending?.dueDate || installments[installments.length - 1]?.dueDate || '',
        paymentState: remaining.length ? 'unpaid' : 'paid',
        installments,
        lastPaidMonth: latestPaid?.paidAt ? latestPaid.paidAt.slice(0, 7) : '',
        lastPaidAt: latestPaid?.paidAt || '',
        lastPaymentReduction: 0,
        paymentHistory: [],
        createdAt: Helpers.todayISO(),
      });
    });

    return aggregated;
  }

  function dedupeInstallmentRows(records) {
    const map = new Map();
    records.forEach(item => {
      const key = `${item.dueDate || ''}|${Math.round(parseMoneyValue(item.emiAmount))}`;
      if (!item.dueDate || !parseMoneyValue(item.emiAmount)) return;
      if (!map.has(key)) map.set(key, item);
    });
    return Array.from(map.values());
  }

  function parseBulkTextRows(text) {
    const rows = [];
    const normalized = String(text || '').replace(/\t/g, ',');
    const csvLines = normalized.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
    if (csvLines.length < 2) return rows;

    const header = csvLines[0].split(',').map(cell => cell.trim());
    for (let i = 1; i < csvLines.length; i++) {
      const cells = csvLines[i].split(',').map(cell => cell.trim());
      if (!cells.some(Boolean)) continue;
      const row = {};
      header.forEach((key, idx) => {
        row[key || `field_${idx}`] = cells[idx] || '';
      });
      rows.push(row);
    }
    return rows;
  }

  function extractDateFromText(text) {
    const source = String(text || '');
    const patterns = [
      /\b(\d{4}-\d{1,2}-\d{1,2})\b/,
      /\b(\d{1,2}[\/\-.]\d{1,2}[\/\-.]\d{2,4})\b/,
      /\b(\d{1,2}\s+[a-zA-Z]{3,9}\s+\d{2,4})\b/,
      /\b([a-zA-Z]{3,9}\s+\d{1,2},\s*\d{2,4})\b/,
    ];
    for (const pattern of patterns) {
      const match = source.match(pattern);
      if (!match) continue;
      const date = coerceImportedDate(match[1]);
      if (date) return date;
    }
    return '';
  }

  function extractAmountsFromText(text) {
    const tokens = String(text || '').match(/(?:₹|rs\.?\s*)?[-+]?\d[\d,]*(?:\.\d{1,2})?/gi) || [];
    const amounts = tokens
      .map(token => parseMoneyValue(token))
      .filter(value => value > 0)
      .slice(0, 3);
    return amounts;
  }

  function extractBankHint(text) {
    const source = String(text || '');
    const bankMatch = source.match(/\b(hdfc|icici|sbi|axis|kotak|idfc|indusind|yes bank|pnb|bob|canara|union bank)\b/i);
    return bankMatch ? bankMatch[0].toUpperCase() : '';
  }

  function extractAccountNameHint(text, kind) {
    const source = String(text || '');
    const loanNo = source.match(/\b(?:loan\s*no|loan\s*number|card\s*no|card\s*number|a\/c\s*no|account\s*no)\s*[:#-]?\s*([a-z0-9-]{4,})\b/i);
    if (loanNo?.[1]) return loanNo[1].toUpperCase() + ' EMI';
    return kind === 'creditCard' ? 'Credit Card EMI' : 'Personal Loan EMI';
  }

  function parseStatementFormatRows(kind, sheet) {
    const grid = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '', raw: false });
    if (!Array.isArray(grid) || !grid.length) return [];

    const headerIndex = grid.findIndex(row => {
      const headers = Array.isArray(row) ? row.map(normalizeHeaderCell) : [];
      return headers.includes('statementdate') && headers.includes('principalamount');
    });
    if (headerIndex < 0) return [];

    const headers = (grid[headerIndex] || []).map(normalizeHeaderCell);
    const principalIdx = headers.indexOf('principalamount');
    const interestIdx = headers.indexOf('interestamount');
    const dateIdx = headers.indexOf('statementdate');
    const commentIdx = ['comments', 'comment', 'paymentstatus', 'status']
      .map(key => headers.indexOf(key))
      .find(idx => idx >= 0) ?? -1;
    if (principalIdx < 0 || dateIdx < 0) return [];

    const meta = extractStatementMetadata(grid, kind);
    const installments = [];

    for (let i = headerIndex + 1; i < grid.length; i++) {
      const row = grid[i] || [];
      const principal = parseMoneyValue(row[principalIdx]);
      const interest = interestIdx >= 0 ? parseMoneyValue(row[interestIdx]) : 0;
      const dueDate = coerceImportedDate(row[dateIdx]);
      if (!dueDate && principal === 0 && interest === 0) continue;
      if (!dueDate) continue;

      const emiAmount = Math.max(0, principal + interest);
      if (!emiAmount) continue;
      const paymentState = parsePaymentState(commentIdx >= 0 ? row[commentIdx] : '');
      const paid = paymentState === 'paid';
      installments.push({
        id: Helpers.uid(),
        dueDate,
        emiAmount,
        paymentState: paid ? 'paid' : 'unpaid',
        paidAt: paid ? dueDate : '',
      });
    }

    if (!installments.length) return [];

    const sortedInstallments = installments.slice().sort((a, b) => (a.dueDate || '').localeCompare(b.dueDate || ''));
    const nextPending = getNextPendingInstallmentFromList(sortedInstallments);
    const monthlyEmi = nextPending?.emiAmount || sortedInstallments[0]?.emiAmount || 0;
    const allPaid = sortedInstallments.every(inst => inst.paymentState === 'paid');
    const latestPaid = sortedInstallments
      .filter(inst => inst.paymentState === 'paid' && inst.paidAt)
      .sort((a, b) => a.paidAt.localeCompare(b.paidAt))
      .pop();
    const outstandingFromPlan = sortedInstallments
      .filter(inst => inst.paymentState !== 'paid')
      .reduce((sum, inst) => sum + (inst.emiAmount || 0), 0);

    return [{
      id: Helpers.uid(),
      name: meta.loanNo ? `${meta.loanNo} EMI` : (kind === 'creditCard' ? 'Credit Card EMI' : 'Personal Loan EMI'),
      bank: meta.bank || 'Unknown',
      outstanding: meta.osBalance > 0 ? meta.osBalance : outstandingFromPlan,
      emiAmount: monthlyEmi,
      roi: meta.roi,
      tenureMonths: Math.max(meta.tenureMonths || sortedInstallments.length, sortedInstallments.length),
      dueDate: nextPending?.dueDate || sortedInstallments[sortedInstallments.length - 1]?.dueDate || '',
      paymentState: allPaid ? 'paid' : 'unpaid',
      installments: sortedInstallments,
      lastPaidMonth: latestPaid?.paidAt ? latestPaid.paidAt.slice(0, 7) : '',
      lastPaidAt: latestPaid?.paidAt || '',
      lastPaymentReduction: 0,
      paymentHistory: [],
      createdAt: Helpers.todayISO(),
    }];
  }

  function mergeImportedTrackerItems(existingItems, importedItems) {
    const mergedItems = Array.isArray(existingItems) ? [...existingItems] : [];
    let addedCount = 0;
    let updatedCount = 0;

    importedItems.forEach(imported => {
      const importedPrimaryKey = getTrackerDuplicateKey(imported);
      const importedFallbackKey = getTrackerFallbackDuplicateKey(imported);
      const existingIndex = mergedItems.findIndex(item => {
        const existingPrimaryKey = getTrackerDuplicateKey(item);
        if (existingPrimaryKey === importedPrimaryKey) return true;
        if (!importedFallbackKey) return false;
        return getTrackerFallbackDuplicateKey(item) === importedFallbackKey;
      });
      if (existingIndex < 0) {
        mergedItems.unshift(imported);
        addedCount += 1;
        return;
      }

      const current = mergedItems[existingIndex];
      mergedItems[existingIndex] = {
        ...current,
        ...imported,
        id: current.id,
        paymentHistory: Array.isArray(current.paymentHistory) ? current.paymentHistory : [],
        lastPaidMonth: current.lastPaidMonth || imported.lastPaidMonth || '',
        lastPaidAt: current.lastPaidAt || imported.lastPaidAt || '',
        lastPaymentReduction: current.lastPaymentReduction || imported.lastPaymentReduction || 0,
      };
      updatedCount += 1;
    });

    return { items: mergedItems, addedCount, updatedCount };
  }

  function getTrackerDuplicateKey(item) {
    const bank = String(item?.bank || '').trim().toLowerCase();
    const name = normalizeDuplicateName(item?.name);
    const hasSchedule = hasInstallmentSchedule(item);
    const dueDate = hasSchedule ? 'schedule' : String(item?.dueDate || '').trim();
    const emiAmount = hasSchedule ? 0 : Math.round(parseMoneyValue(item?.emiAmount));
    return [bank, name, dueDate, emiAmount].join('|');
  }

  function getTrackerFallbackDuplicateKey(item) {
    const bank = String(item?.bank || '').trim().toLowerCase();
    const dueDate = hasInstallmentSchedule(item) ? 'schedule' : String(item?.dueDate || '').trim();
    const emiAmount = hasInstallmentSchedule(item)
      ? Math.round(parseMoneyValue(getSortedInstallments(item)[0]?.emiAmount))
      : Math.round(parseMoneyValue(item?.emiAmount));
    if (!bank || !dueDate || !emiAmount) return '';
    return [bank, dueDate, emiAmount].join('|');
  }

  function normalizeDuplicateName(value) {
    return String(value || '')
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .replace(/\b(loan|emi|card|credit|personal)\b/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function extractStatementMetadata(grid, kind) {
    const defaultRoi = kind === 'creditCard' ? 30 : 12.5;
    const defaultTenure = kind === 'creditCard' ? 6 : 36;
    const findBelow = key => {
      for (let r = 0; r < grid.length - 1; r++) {
        const row = grid[r] || [];
        for (let c = 0; c < row.length; c++) {
          if (normalizeHeaderCell(row[c]) === key) {
            return grid[r + 1]?.[c] ?? '';
          }
        }
      }
      return '';
    };

    const bank = (grid.flat().find(v => /bank/i.test(String(v || ''))) || '').toString().trim();
    const loanNo = String(findBelow('loanno') || '').trim();
    const roi = parseFloat(findBelow('interestrate')) || defaultRoi;
    const tenureMonths = Math.max(1, Math.round(parseFloat(findBelow('tenure')) || defaultTenure));
    const osBalance = parseMoneyValue(findBelow('osbalance'));

    return { bank, loanNo, roi, tenureMonths, osBalance };
  }

  function normalizeHeaderCell(value) {
    return String(value || '').toLowerCase().replace(/[^a-z0-9]+/g, '');
  }

  function handleTrackerAction(kind, event) {
    const button = event.target.closest('button[data-action]');
    if (!button) return;

    const id = button.dataset.id;
    const action = button.dataset.action;
    const items = getTrackerItems(kind);

    if (action === 'delete') {
      if (!confirm('Delete this EMI tracker row?')) return;
      const target = items.find(item => item.id === id);
      if (!target) return;
      RecycleBinService?.trashRecord?.(kind === 'creditCard' ? 'emi_credit_card' : 'emi_personal_loan', target, {
        title: target.name,
        subtitle: `${target.bank || ''} • ${Helpers.formatINR(target.emiAmount || 0)}`,
      });
      saveTrackerItems(kind, items.filter(item => item.id !== id));
      renderTrackerViews();
      Helpers.toast('Tracker row moved to recycle bin.', 'warning');
      return;
    }

    if (action === 'edit') {
      openTrackerModal(kind, id);
      return;
    }

    if (action === 'history') {
      openHistoryModal(kind, id);
      return;
    }

    if (action === 'schedule') {
      openInstallmentModal(kind, id);
      return;
    }

    if (action === 'toggle-paid') {
      const monthKey = getSelectedTrackerMonthKey();
      saveTrackerItems(kind, items.map(item => {
        if (item.id !== id) return item;
        if (hasInstallmentSchedule(item)) {
          const installments = getSortedInstallments(item);
          const nextPending = getNextPendingInstallmentFromList(installments);
          const allPaid = installments.length > 0 && installments.every(inst => inst.paymentState === 'paid');
          const lastPaidIndex = allPaid
            ? [...installments].reverse().findIndex(inst => inst.paymentState === 'paid')
            : -1;
          const undoIndex = lastPaidIndex >= 0 ? installments.length - 1 - lastPaidIndex : -1;

          let updatedInstallments = installments.slice();
          let paymentReduction = 0;

          if (allPaid && undoIndex >= 0) {
            const target = updatedInstallments[undoIndex];
            paymentReduction = target.emiAmount || 0;
            updatedInstallments[undoIndex] = {
              ...target,
              paymentState: 'unpaid',
              paidAt: '',
            };
          } else if (nextPending) {
            paymentReduction = nextPending.emiAmount || 0;
            updatedInstallments = updatedInstallments.map(inst => inst.id === nextPending.id ? {
              ...inst,
              paymentState: 'paid',
              paidAt: Helpers.todayISO(),
            } : inst);
          }

          const remaining = updatedInstallments.filter(inst => inst.paymentState !== 'paid');
          const latestPaid = updatedInstallments
            .filter(inst => inst.paymentState === 'paid' && inst.paidAt)
            .sort((a, b) => a.paidAt.localeCompare(b.paidAt))
            .pop();
          const nextDue = getNextPendingInstallmentFromList(updatedInstallments);

          const history = Array.isArray(item.paymentHistory) ? [...item.paymentHistory] : [];
          if (paymentReduction > 0) {
            if (allPaid) {
              history.pop();
            } else {
              history.push({
                id: Helpers.uid(),
                date: Helpers.todayISO(),
                monthKey,
                amount: paymentReduction,
                balanceAfter: Math.max(0, remaining.reduce((sum, inst) => sum + (inst.emiAmount || 0), 0)),
              });
            }
          }

          if (!allPaid && paymentReduction > 0 && typeof ExpensesModule !== 'undefined' && typeof ExpensesModule.logAutoExpense === 'function') {
            const expenseDate = resolveAutoExpenseDate(monthKey, nextPending?.dueDate || item.dueDate || '');
            ExpensesModule.logAutoExpense(
              `${item.name || 'EMI'} – EMI Payment`,
              paymentReduction,
              'emi_other',
              expenseDate
            );
          }

          return {
            ...item,
            installments: updatedInstallments,
            paymentState: remaining.length ? 'unpaid' : 'paid',
            dueDate: nextDue?.dueDate || item.dueDate,
            emiAmount: nextDue?.emiAmount || item.emiAmount,
            outstanding: Math.max(0, remaining.reduce((sum, inst) => sum + (inst.emiAmount || 0), 0)),
            lastPaidMonth: latestPaid?.paidAt ? latestPaid.paidAt.slice(0, 7) : '',
            lastPaidAt: latestPaid?.paidAt || '',
            lastPaymentReduction: paymentReduction,
            paymentHistory: history,
          };
        }

        const paid = isPaidItem(item);
        const paymentReduction = paid ? (item.lastPaymentReduction || 0) : Math.min(item.outstanding || 0, item.emiAmount || 0);
        const history = Array.isArray(item.paymentHistory) ? [...item.paymentHistory] : [];
        if (paid) {
          const lastIdx = history.findLastIndex(entry => entry.monthKey === monthKey);
          if (lastIdx >= 0) history.splice(lastIdx, 1);
        } else {
          history.push({
            id: Helpers.uid(),
            date: Helpers.todayISO(),
            monthKey,
            amount: paymentReduction,
            balanceAfter: Math.max(0, (item.outstanding || 0) - paymentReduction),
          });
        }
          if (!paid && paymentReduction > 0 && typeof ExpensesModule !== 'undefined' && typeof ExpensesModule.logAutoExpense === 'function') {
            const expenseDate = resolveAutoExpenseDate(monthKey, item.dueDate || '');
            ExpensesModule.logAutoExpense(
              `${item.name || 'EMI'} – EMI Payment`,
              paymentReduction,
              'emi_other',
              expenseDate
            );
          }
        return {
          ...item,
          paymentState: paid ? 'unpaid' : 'paid',
          lastPaidMonth: paid ? '' : monthKey,
          lastPaidAt: paid ? '' : Helpers.todayISO(),
          outstanding: paid
            ? (item.outstanding || 0) + paymentReduction
            : Math.max(0, (item.outstanding || 0) - paymentReduction),
          lastPaymentReduction: paid ? 0 : paymentReduction,
          paymentHistory: history,
        };
      }));
      renderTrackerViews();
      Helpers.toast('Payment status updated.', 'success');
    }
  }

  function resolveAutoExpenseDate(monthKey, preferredDate) {
    if (preferredDate && Helpers.isValidISODate(preferredDate) && preferredDate.startsWith(monthKey)) {
      return preferredDate;
    }

    const fallback = `${monthKey}-01`;
    if (Helpers.isValidISODate(fallback)) {
      return fallback;
    }

    return Helpers.todayISO();
  }

  function downloadTrackerTemplate(kind) {
    if (typeof XLSX === 'undefined') {
      Helpers.toast('Excel export library is not loaded.', 'error');
      return;
    }

    const rows = kind === 'creditCard'
      ? [{ 'Card Name': 'HDFC Millennia', Bank: 'HDFC Bank', Outstanding: 85000, EMI: 15500, ROI: 30, 'Tenure Months': 6, 'Due Date': Helpers.todayISO(), Paid: 'No' }]
      : [{ 'Loan Name': 'Axis Personal Loan', Bank: 'Axis Bank', Outstanding: 300000, EMI: 10200, ROI: 12.5, 'Tenure Months': 36, 'Due Date': Helpers.todayISO(), Paid: 'No' }];

    const workbook = XLSX.utils.book_new();
    const sheet = XLSX.utils.json_to_sheet(rows);
    XLSX.utils.book_append_sheet(workbook, sheet, 'EMI Tracker');
    XLSX.writeFile(workbook, kind === 'creditCard' ? 'credit-card-emi-template.xlsx' : 'personal-loan-emi-template.xlsx');
  }

  function exportTracker(kind) {
    if (typeof XLSX === 'undefined') {
      Helpers.toast('Excel export library is not loaded.', 'error');
      return;
    }

    const rows = getTrackerItems(kind).map(item => ({
      Name: item.name,
      Bank: item.bank,
      Outstanding: item.outstanding,
      EMI: item.emiAmount,
      ROI: item.roi,
      'Tenure Months': item.tenureMonths,
      'Due Date': item.dueDate || '',
      Status: getDisplayStatus(item),
      'Paid This Month': isPaidThisMonth(item) ? 'Yes' : 'No',
      'Last Paid At': item.lastPaidAt || '',
    }));

    const workbook = XLSX.utils.book_new();
    const sheet = XLSX.utils.json_to_sheet(rows);
    XLSX.utils.book_append_sheet(workbook, sheet, 'EMI Tracker');
    XLSX.writeFile(workbook, kind === 'creditCard' ? 'credit-card-emi-tracker.xlsx' : 'personal-loan-emi-tracker.xlsx');
  }

  function openTrackerModal(kind, id) {
    const item = id ? getTrackerItems(kind).find(entry => entry.id === id) : null;

    document.getElementById('emi-tracker-modal-title').textContent = id
      ? (kind === 'creditCard' ? 'Edit Credit Card EMI' : 'Edit Personal Loan EMI')
      : (kind === 'creditCard' ? 'Add Credit Card EMI' : 'Add Personal Loan EMI');
    document.getElementById('emi-tracker-kind').value = kind;
    document.getElementById('emi-tracker-id').value = id;
    document.getElementById('emi-tracker-name').value = item?.name || '';
    document.getElementById('emi-tracker-bank').value = item?.bank || '';
    document.getElementById('emi-tracker-outstanding').value = item?.outstanding || 0;
    document.getElementById('emi-tracker-emi').value = item?.emiAmount || 0;
    document.getElementById('emi-tracker-roi').value = item?.roi || 0;
    document.getElementById('emi-tracker-tenure').value = item?.tenureMonths || 1;
    document.getElementById('emi-tracker-due-date').value = item?.dueDate || '';
    document.getElementById('emi-tracker-modal').style.display = 'flex';
  }

  function closeTrackerModal() {
    const modal = document.getElementById('emi-tracker-modal');
    if (modal) modal.style.display = 'none';
  }

  function saveTrackerModal() {
    const kind = document.getElementById('emi-tracker-kind').value;
    const id = document.getElementById('emi-tracker-id').value;
    const name = document.getElementById('emi-tracker-name').value.trim();
    const bank = document.getElementById('emi-tracker-bank').value.trim();
    const outstanding = parseMoneyValue(document.getElementById('emi-tracker-outstanding').value);
    const emiAmount = parseMoneyValue(document.getElementById('emi-tracker-emi').value);
    const roi = parseFloat(document.getElementById('emi-tracker-roi').value) || 0;
    const tenureMonths = Math.max(1, Math.round(parseFloat(document.getElementById('emi-tracker-tenure').value) || 1));
    const dueDate = document.getElementById('emi-tracker-due-date').value;

    if (!name || !bank || !emiAmount || !outstanding) {
      Helpers.toast('Fill all EMI tracker fields before saving.', 'error');
      return;
    }

    if (dueDate && !Helpers.isValidISODate(dueDate)) {
      Helpers.toast('Enter a valid due date. Year must be exactly 4 digits.', 'error');
      return;
    }

    const items = getTrackerItems(kind);
    if (id) {
      saveTrackerItems(kind, items.map(item => item.id === id ? {
        ...item,
        name,
        bank,
        outstanding,
        emiAmount,
        roi,
        tenureMonths,
        dueDate,
      } : item));
    } else {
      saveTrackerItems(kind, [{
        id: Helpers.uid(),
        name,
        bank,
        outstanding,
        emiAmount,
        roi,
        tenureMonths,
        dueDate,
        paymentState: 'unpaid',
        lastPaidMonth: '',
        lastPaidAt: '',
        lastPaymentReduction: 0,
        paymentHistory: [],
        createdAt: Helpers.todayISO(),
      }, ...items]);
    }
    closeTrackerModal();
    renderTrackerViews();
    Helpers.toast(id ? 'EMI tracker row updated.' : 'EMI tracker row added.', 'success');
  }

  function openHistoryModal(kind, id) {
    const item = getTrackerItems(kind).find(entry => entry.id === id);
    if (!item) return;
    scheduleModalState = null;
    const history = (item.paymentHistory || []).slice().reverse();
    const modal = document.getElementById('emi-history-modal');
    document.getElementById('emi-history-title').textContent = 'Payment History - ' + item.name;
    const body = document.getElementById('emi-history-body');
    if (!body || !modal) return;
    modal.dataset.mode = 'history';
    modal.dataset.kind = kind;
    modal.dataset.itemId = id;
    modal.dataset.editInstallmentId = '';
    if (!history.length) {
      body.innerHTML = '<div class="empty-state"><span class="empty-state-icon">🧾</span><p class="empty-state-text">No payments logged yet.</p></div>';
    } else {
      body.innerHTML = `
        <div class="table-wrapper" style="max-height:280px;overflow-y:auto;">
          <table class="data-table">
            <thead><tr><th>Date</th><th>Month</th><th>Amount</th><th>Balance After</th></tr></thead>
            <tbody>
              ${history.map(entry => `
                <tr>
                  <td>${Helpers.formatDate(entry.date)}</td>
                  <td>${entry.monthKey}</td>
                  <td>${Helpers.formatINR(Math.round(entry.amount || 0))}</td>
                  <td>${Helpers.formatINR(Math.round(entry.balanceAfter || 0))}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;
    }
    modal.style.display = 'flex';
  }

  function closeHistoryModal(forceClose = false) {
    if (keepScheduleModalOpen && !forceClose) return;
    if (!forceClose) return;
    const modal = document.getElementById('emi-history-modal');
    if (!modal) return;
    scheduleModalState = null;
    keepScheduleModalOpen = false;
    modal.style.display = 'none';
    delete modal.dataset.mode;
    delete modal.dataset.kind;
    delete modal.dataset.itemId;
    delete modal.dataset.editInstallmentId;
    if (pendingTrackerRefresh) {
      pendingTrackerRefresh = false;
      renderTrackerViews();
    }
  }

  function openBulkUpdateModal(kind) {
    const modal = document.getElementById('emi-bulk-update-modal');
    if (!modal) return;
    
    const items = getTrackerItems(kind);
    if (!items.length) {
      Helpers.toast('No EMI records to update.', 'warning');
      return;
    }

    modal.dataset.kind = kind;
    document.getElementById('emi-bulk-update-kind').value = kind;
    document.getElementById('emi-bulk-update-new-emi').value = '';
    document.getElementById('emi-bulk-update-day-of-month').value = '';
    document.getElementById('emi-bulk-update-start-date').value = Helpers.todayISO();
    document.getElementById('emi-bulk-update-end-date').value = '';
    
  document.getElementById('emi-bulk-create-new').checked = false;
  document.getElementById('emi-bulk-create-name').value = '';
  document.getElementById('emi-bulk-create-bank').value = '';
  document.getElementById('emi-bulk-create-fields').style.display = 'none';

    const listEl = document.getElementById('emi-bulk-update-list');
    listEl.innerHTML = items.map(item => `
      <div style="display:flex;align-items:center;gap:10px;padding:8px;border-bottom:1px solid var(--clr-border);">
        <input type="radio" name="emi-bulk-selected-item" class="bulk-update-check" data-item-id="${item.id}" />
        <div style="flex:1;">
          <div style="font-weight:600;font-size:14px;">${escapeHtml(item.name)}</div>
          <div style="font-size:12px;color:var(--clr-text-muted);">
            ${escapeHtml(item.bank)} • Tenure: ${item.tenureMonths || 0} months
          </div>
        </div>
      </div>
    `).join('');

    if (!modal.dataset.bulkPreviewBound) {
      ['emi-bulk-update-new-emi', 'emi-bulk-update-day-of-month', 'emi-bulk-update-start-date', 'emi-bulk-update-end-date'].forEach(id => {
        document.getElementById(id)?.addEventListener('change', () => updateBulkPreview());
        document.getElementById(id)?.addEventListener('input', () => updateBulkPreview());
      });
      modal.dataset.bulkPreviewBound = '1';
    }

    if (!modal.dataset.bulkCreateBound) {
      document.getElementById('emi-bulk-create-new')?.addEventListener('change', (e) => {
        document.getElementById('emi-bulk-create-fields').style.display = e.target.checked ? 'flex' : 'none';
        if (e.target.checked) {
          document.querySelectorAll('.bulk-update-check').forEach(el => {
            el.checked = false;
          });
        } else {
          const activeKind = document.getElementById('emi-bulk-update-kind')?.value || modal.dataset.kind || 'creditCard';
          syncEmiBulkFormFromSelection(activeKind);
        }
      });
      modal.dataset.bulkCreateBound = '1';
    }

    if (!modal.dataset.bulkSelectionBound) {
      listEl?.addEventListener('change', event => {
        const target = event.target;
        if (!target?.classList?.contains('bulk-update-check')) return;
        document.getElementById('emi-bulk-create-new').checked = false;
        document.getElementById('emi-bulk-create-fields').style.display = 'none';
        const activeKind = document.getElementById('emi-bulk-update-kind')?.value || modal.dataset.kind || 'creditCard';
        syncEmiBulkFormFromSelection(activeKind, target.dataset.itemId || '');
      });
      modal.dataset.bulkSelectionBound = '1';
    }

    updateBulkPreview();
    modal.style.display = 'flex';
  }

  function syncEmiBulkFormFromSelection(kind, preferredId = '') {
    const items = getTrackerItems(kind);
    const selectedId = preferredId || document.querySelector('.bulk-update-check:checked')?.dataset?.itemId || '';
    if (!selectedId) return;

    const selected = items.find(item => item.id === selectedId);
    if (!selected) return;

    const sortedInstallments = Array.isArray(selected.installments)
      ? selected.installments
          .filter(inst => Helpers.isValidISODate(inst?.dueDate || ''))
          .sort((a, b) => String(a.dueDate || '').localeCompare(String(b.dueDate || '')))
      : [];

    const firstDue = sortedInstallments[0]?.dueDate || selected.dueDate || Helpers.todayISO();
    const lastDue = sortedInstallments[sortedInstallments.length - 1]?.dueDate
      || estimateEndDateFromTenure(firstDue, selected.tenureMonths || 1);
    const dayOfMonth = Number(String(firstDue).split('-')[2] || 1);
    const emiAmount = parseMoneyValue(selected.emiAmount || sortedInstallments[0]?.emiAmount || 0);

    document.getElementById('emi-bulk-update-new-emi').value = emiAmount > 0 ? String(Math.round(emiAmount)) : '';
    document.getElementById('emi-bulk-update-day-of-month').value = String(Math.min(31, Math.max(1, dayOfMonth || 1)));
    document.getElementById('emi-bulk-update-start-date').value = firstDue;
    document.getElementById('emi-bulk-update-end-date').value = lastDue;
    updateBulkPreview();
  }

  function estimateEndDateFromTenure(startDate, tenureMonths) {
    if (!Helpers.isValidISODate(startDate)) return Helpers.todayISO();
    const months = Math.max(1, Number(tenureMonths) || 1);
    const d = new Date(startDate + 'T00:00:00');
    d.setMonth(d.getMonth() + (months - 1));
    return d.toISOString().split('T')[0];
  }

  function updateBulkPreview() {
    const emiAmount = parseMoneyValue(document.getElementById('emi-bulk-update-new-emi')?.value || '0');
    const dayOfMonth = parseInt(document.getElementById('emi-bulk-update-day-of-month')?.value || '0');
    const startDate = document.getElementById('emi-bulk-update-start-date')?.value || '';
    const endDate = document.getElementById('emi-bulk-update-end-date')?.value || '';

    if (!emiAmount || !dayOfMonth || !startDate || !endDate) {
      document.getElementById('emi-bulk-total-count').textContent = '0';
      document.getElementById('emi-bulk-total-amount').textContent = '₹0';
      document.getElementById('emi-bulk-paid-count').textContent = '0';
      document.getElementById('emi-bulk-unpaid-count').textContent = '0';
      return;
    }

    if (!Helpers.isValidISODate(startDate) || !Helpers.isValidISODate(endDate)) {
      return;
    }

    const installments = generateInstallmentPlan(startDate, endDate, dayOfMonth, emiAmount);
    const today = Helpers.todayISO();
    const paidCount = installments.filter(inst => inst.paidAt && inst.paidAt <= today).length;
    const unpaidCount = installments.length - paidCount;
    const totalAmount = installments.length * emiAmount;

    document.getElementById('emi-bulk-total-count').textContent = installments.length;
    document.getElementById('emi-bulk-total-amount').textContent = Helpers.formatINR(Math.round(totalAmount));
    document.getElementById('emi-bulk-paid-count').textContent = paidCount;
    document.getElementById('emi-bulk-unpaid-count').textContent = unpaidCount;
  }

  function generateInstallmentPlan(startDate, endDate, dayOfMonth, emiAmount) {
    const installments = [];
    const startParts = startDate.split('-');
    let year = parseInt(startParts[0]);
    let month = parseInt(startParts[1]);
    
    const endParts = endDate.split('-');
    const endY = parseInt(endParts[0]);
    const endM = parseInt(endParts[1]);

    while (year < endY || (year === endY && month <= endM)) {
      const lastDayOfMonth = new Date(year, month, 0).getDate();
      const adjustedDay = Math.min(dayOfMonth, lastDayOfMonth);
      const dueDate = [year, String(month).padStart(2, '0'), String(adjustedDay).padStart(2, '0')].join('-');
      
      if (dueDate <= endDate) {
        installments.push({
          id: Helpers.uid(),
          dueDate,
          emiAmount,
          paymentState: 'unpaid',
          paidAt: ''
        });
      }

      month++;
      if (month > 12) {
        month = 1;
        year++;
      }
    }

    return installments;
  }

  function closeBulkUpdateModal() {
    const modal = document.getElementById('emi-bulk-update-modal');
    if (!modal) return;
    modal.style.display = 'none';
    delete modal.dataset.kind;
  }

  function applyBulkUpdate() {
    const kind = document.getElementById('emi-bulk-update-kind')?.value;
    if (!kind) return;

    const isCreateNew = document.getElementById('emi-bulk-create-new')?.checked || false;
    const selectedId = document.querySelector('.bulk-update-check:checked')?.dataset?.itemId || '';
    
    if (!isCreateNew && !selectedId) {
      Helpers.toast('Either create a new account or select one existing item to update.', 'warning');
      return;
    }

    const emiAmount = parseMoneyValue(document.getElementById('emi-bulk-update-new-emi')?.value || '');
    const dayOfMonth = parseInt(document.getElementById('emi-bulk-update-day-of-month')?.value || '');
    const startDate = document.getElementById('emi-bulk-update-start-date')?.value || '';
    const endDate = document.getElementById('emi-bulk-update-end-date')?.value || '';

    if (!emiAmount || emiAmount <= 0) {
      Helpers.toast('Enter a valid EMI amount.', 'warning');
      return;
    }

    if (!dayOfMonth || dayOfMonth < 1 || dayOfMonth > 31) {
      Helpers.toast('Enter a valid due day (1-31).', 'warning');
      return;
    }

    if (!startDate || !Helpers.isValidISODate(startDate)) {
      Helpers.toast('Enter a valid EMI start date.', 'error');
      return;
    }

    if (!endDate || !Helpers.isValidISODate(endDate)) {
      Helpers.toast('Enter a valid EMI end date.', 'error');
      return;
    }

    if (startDate > endDate) {
      Helpers.toast('Start date must be before end date.', 'error');
      return;
    }

    if (isCreateNew) {
      const name = document.getElementById('emi-bulk-create-name')?.value.trim();
      const bank = document.getElementById('emi-bulk-create-bank')?.value.trim();
      
      if (!name) {
        Helpers.toast('Enter account name.', 'error');
        return;
      }
      if (!bank) {
        Helpers.toast('Enter bank name.', 'error');
        return;
      }
      
      const installmentPlan = generateInstallmentPlan(startDate, endDate, dayOfMonth, emiAmount);
      if (!installmentPlan.length) {
        Helpers.toast('No installments generated. Check your date range.', 'warning');
        return;
      }
      
      const today = Helpers.todayISO();
      const totalInstallments = installmentPlan.length;
      const paidCount = installmentPlan.filter(inst => inst.dueDate < today).length;
      const unpaidCount = totalInstallments - paidCount;
      
      const newEmi = {
        id: Helpers.uid(),
        name,
        bank,
        emiAmount,
        dueDate: installmentPlan[0]?.dueDate || startDate,
        roi: kind === 'creditCard' ? 30 : 12.5,
        tenureMonths: totalInstallments,
        installments: installmentPlan,
        outstanding: unpaidCount * emiAmount,
        paymentState: unpaidCount > 0 ? 'unpaid' : 'paid',
        paymentHistory: [],
        createdAt: today,
      };
      
      const items = getTrackerItems(kind);
      items.push(newEmi);
      saveTrackerItems(kind, items);
      renderTrackerViews();
      closeBulkUpdateModal();
      Helpers.toast(`Created "${name}" with ${totalInstallments} installments. Paid: ${paidCount}, Unpaid: ${unpaidCount}`, 'success');
      return;
    }

    const installmentPlan = generateInstallmentPlan(startDate, endDate, dayOfMonth, emiAmount);
    if (!installmentPlan.length) {
      Helpers.toast('No installments generated. Check your date range.', 'warning');
      return;
    }

    const items = getTrackerItems(kind);
    const today = Helpers.todayISO();
    const totalInstallments = installmentPlan.length;
    const paidCount = installmentPlan.filter(inst => inst.dueDate < today).length;
    const unpaidCount = totalInstallments - paidCount;

    const updatedItems = items.map(item => {
      if (item.id !== selectedId) return item;

      return {
        ...item,
        emiAmount,
        dueDate: installmentPlan[0]?.dueDate || item.dueDate,
        installments: installmentPlan,
        outstanding: unpaidCount * emiAmount,
        tenureMonths: totalInstallments,
      };
    });

    saveTrackerItems(kind, updatedItems);
    renderTrackerViews();
    closeBulkUpdateModal();
    Helpers.toast(`Generated ${totalInstallments} installments for 1 EMI account. Paid: ${paidCount}, Unpaid: ${unpaidCount}`, 'success');
  }


  function renderTrackerViews() {
    renderTrackerSummary();
    renderTrackerTable('creditCard');
    renderTrackerTable('personalLoan');
    renderTrackerCharts();
    sendDueReminderToast(false);
    restoreScheduleModalIfNeeded();
  }

  function sendReminderNow(force) {
    const summary = buildReminderSummary();
    if (!summary) {
      if (force) Helpers.toast('No EMI records found to remind.', 'warning');
      return;
    }
    sendDueReminderToast(force);
    sendDesktopNotification(summary);
  }

  function copyReminderText() {
    const summary = buildReminderSummary();
    if (!summary) {
      Helpers.toast('No EMI records found to copy.', 'warning');
      return;
    }
    const text = createReminderText(summary);
    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(text)
        .then(() => Helpers.toast('Reminder text copied. Paste into WhatsApp/email.', 'success'))
        .catch(() => Helpers.toast('Unable to copy reminder text.', 'error'));
      return;
    }
    Helpers.toast('Clipboard is not available in this browser.', 'warning');
  }

  function openWhatsAppReminder() {
    const summary = buildReminderSummary();
    if (!summary) {
      Helpers.toast('No EMI records found for WhatsApp message.', 'warning');
      return;
    }
    const text = encodeURIComponent(createReminderText(summary));
    window.open('https://wa.me/?text=' + text, '_blank', 'noopener');
  }

  function openEmailReminder() {
    const summary = buildReminderSummary();
    if (!summary) {
      Helpers.toast('No EMI records found for email message.', 'warning');
      return;
    }
    const subject = encodeURIComponent('EMI Reminder Update - ' + Helpers.todayISO());
    const body = encodeURIComponent(createReminderText(summary));
    window.location.href = 'mailto:?subject=' + subject + '&body=' + body;
  }

  function createReminderText(summary) {
    return `EMI Reminder Update (${Helpers.todayISO()}): ${summary}`;
  }

  function initNotificationControls() {
    const prefs = getNotificationPrefs();
    const timeInput = document.getElementById('emi-reminder-time');
    const button = document.getElementById('emi-enable-notifications');
    if (timeInput) timeInput.value = prefs.time;
    if (button) {
      const permission = getNotificationPermission();
      const enabled = prefs.enabled && permission === 'granted';
      button.textContent = enabled ? 'Disable Notifications' : 'Enable Notifications';
      button.title = permission === 'denied' ? 'Browser notifications are blocked for this site.' : '';
    }
  }

  function toggleNotificationsEnabled() {
    const prefs = getNotificationPrefs();
    if (prefs.enabled) {
      prefs.enabled = false;
      saveNotificationPrefs(prefs);
      initNotificationControls();
      Helpers.toast('Desktop notifications disabled.', 'warning');
      return;
    }

    if (!isNotificationSupported()) {
      Helpers.toast('Browser notifications are not supported here.', 'error');
      return;
    }

    const permission = getNotificationPermission();
    if (permission === 'granted') {
      prefs.enabled = true;
      saveNotificationPrefs(prefs);
      initNotificationControls();
      Helpers.toast('Desktop notifications enabled.', 'success');
      return;
    }

    if (permission === 'denied') {
      Helpers.toast('Notifications are blocked. Allow them in browser site settings.', 'error');
      return;
    }

    Notification.requestPermission().then(result => {
      const latest = getNotificationPrefs();
      latest.enabled = result === 'granted';
      saveNotificationPrefs(latest);
      initNotificationControls();
      Helpers.toast(result === 'granted' ? 'Desktop notifications enabled.' : 'Notification permission not granted.', result === 'granted' ? 'success' : 'warning');
    });
  }

  function saveReminderTime() {
    const timeInput = document.getElementById('emi-reminder-time');
    const time = (timeInput?.value || '').trim();
    if (!/^\d{2}:\d{2}$/.test(time)) {
      Helpers.toast('Select a valid reminder time.', 'error');
      return;
    }
    const prefs = getNotificationPrefs();
    prefs.time = time;
    saveNotificationPrefs(prefs);
    Helpers.toast('Daily reminder time saved: ' + time, 'success');
  }

  function startDailyReminderScheduler() {
    if (dailyReminderTimerId) {
      clearInterval(dailyReminderTimerId);
      dailyReminderTimerId = null;
    }

    dailyReminderTimerId = setInterval(() => {
      if (!document.getElementById('emi-reminder-time')) return;
      maybeSendDailyScheduledReminder();
    }, 30000);

    maybeSendDailyScheduledReminder();
  }

  function maybeSendDailyScheduledReminder() {
    const prefs = getNotificationPrefs();
    if (!prefs.enabled || getNotificationPermission() !== 'granted') return;

    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    const nowTime = `${hh}:${mm}`;
    const today = Helpers.todayISO();

    if (nowTime < prefs.time) return;
    if (prefs.lastNotifiedDate === today) return;

    const summary = buildReminderSummary();
    if (!summary) return;

    sendDesktopNotification(summary);
    prefs.lastNotifiedDate = today;
    saveNotificationPrefs(prefs);
  }

  function buildReminderSummary() {
    const creditCards = getTrackerItems('creditCard');
    const personalLoans = getTrackerItems('personalLoan');
    const allItems = creditCards.concat(personalLoans);
    if (!allItems.length) return '';
    const pending = allItems.filter(item => !isPaidItem(item)).length;
    const paid = allItems.length - pending;
    const overdue = allItems.filter(isOverdueItem).length;
    const dueSoon = allItems.filter(isDueSoonItem).length;
    return `Pending ${pending}, Paid ${paid}, Overdue ${overdue}, Due soon ${dueSoon}.`;
  }

  function sendDesktopNotification(summary) {
    if (!isNotificationSupported()) return;
    if (getNotificationPermission() !== 'granted') return;
    new Notification('EMI Reminder', {
      body: summary,
      tag: 'emi-daily-reminder',
      renotify: true,
    });
  }

  function isNotificationSupported() {
    return typeof window !== 'undefined' && 'Notification' in window;
  }

  function getNotificationPermission() {
    return isNotificationSupported() ? Notification.permission : 'denied';
  }

  function getNotificationPrefs() {
    const defaults = { enabled: false, time: '09:00', lastNotifiedDate: '' };
    const saved = Storage.get(TRACKER_KEYS.notificationPrefs, null);
    if (!saved || typeof saved !== 'object') return defaults;
    return {
      enabled: !!saved.enabled,
      time: /^\d{2}:\d{2}$/.test(saved.time || '') ? saved.time : '09:00',
      lastNotifiedDate: saved.lastNotifiedDate || '',
    };
  }

  function saveNotificationPrefs(prefs) {
    Storage.set(TRACKER_KEYS.notificationPrefs, prefs);
  }

  function sendDueReminderToast(force) {
    const creditCards = getTrackerItems('creditCard');
    const personalLoans = getTrackerItems('personalLoan');
    const allItems = creditCards.concat(personalLoans);
    if (!allItems.length) {
      if (force) Helpers.toast('No EMI records found to remind.', 'warning');
      return;
    }

    const pending = allItems.filter(item => !isPaidItem(item)).length;
    const paid = allItems.length - pending;
    const overdue = allItems.filter(isOverdueItem).length;
    const dueSoon = allItems.filter(isDueSoonItem).length;
    const monthKey = getCurrentMonthKey();

    if (!force && reminderShownForMonth === monthKey) return;
    reminderShownForMonth = monthKey;

    const message = `EMI Reminder: Pending ${pending}, Paid ${paid}, Overdue ${overdue}, Due soon ${dueSoon}.`;
    Helpers.toast(message, overdue > 0 ? 'error' : dueSoon > 0 ? 'warning' : 'success');
  }

  function getConsolidatedBillsThisMonth() {
    const monthKey = getCurrentMonthKey();
    const [yearStr, monthStr] = monthKey.split('-');
    const monthRange = Helpers.getMonthRange(monthKey);
    const consolidated = [];

    const creditCards = getTrackerItems('creditCard');
    const personalLoans = getTrackerItems('personalLoan');
    const allEmi = creditCards.concat(personalLoans);

    allEmi.forEach(item => {
      const installment = getInstallmentForMonth(item, monthKey);
      if (installment) {
        const status = installment.paymentState === 'paid' ? 'paid' : 
                      installment.dueDate < Helpers.todayISO() ? 'overdue' : 'due';
        consolidated.push({
          id: installment.id,
          name: item.name,
          bank: item.bank,
          amount: installment.emiAmount || 0,
          dueDate: installment.dueDate,
          category: 'EMI',
          type: item.type || 'emi',
          status,
          paid: installment.paymentState === 'paid',
          source: 'EMI Tracker',
        });
      }
    });

    if (typeof BillsModule !== 'undefined' && BillsModule._getBills) {
      const bills = BillsModule._getBills() || [];
      bills.forEach(bill => {
        if (!bill.paid && bill.due >= monthRange.start && bill.due <= monthRange.end) {
          const status = bill.due < Helpers.todayISO() ? 'overdue' : 'due';
          consolidated.push({
            id: bill.id,
            name: bill.name,
            bank: bill.category || 'Other',
            amount: bill.amount || 0,
            dueDate: bill.due,
            category: bill.category || 'Other',
            type: 'bill',
            status,
            paid: bill.paid,
            source: 'Bills',
          });
        }
      });
    }

    consolidated.sort((a, b) => (a.dueDate || '').localeCompare(b.dueDate || ''));
    return consolidated;
  }

  function showConsolidatedBillReminder() {
    const consolidated = getConsolidatedBillsThisMonth();
    const modal = document.getElementById('emi-consolidated-reminder-modal');
    const body = document.getElementById('emi-consolidated-reminder-body');

    if (!consolidated.length) {
      body.innerHTML = '<div class="empty-state"><span class="empty-state-icon">✅</span><p class="empty-state-text">No bills due this month! All payments are up to date.</p></div>';
      modal.style.display = 'flex';
      return;
    }

    const totalAmount = consolidated.reduce((sum, b) => sum + (b.amount || 0), 0);
    const paidCount = consolidated.filter(b => b.paid).length;
    const unpaidCount = consolidated.length - paidCount;

    body.innerHTML = `
      <div style="padding:16px;background:var(--clr-surface-alt);border-radius:var(--radius-md);margin-bottom:16px;">
        <div style="display:flex;gap:16px;flex-wrap:wrap;">
          <div>
            <div style="font-size:12px;color:var(--clr-text-muted);margin-bottom:4px;">Total Due</div>
            <div style="font-size:20px;font-weight:700;color:var(--clr-primary);">${Helpers.formatINR(Math.round(totalAmount))}</div>
          </div>
          <div>
            <div style="font-size:12px;color:var(--clr-text-muted);margin-bottom:4px;">Paid / Unpaid</div>
            <div style="font-size:20px;font-weight:700;">
              <span style="color:var(--clr-success);">${paidCount}</span> / <span style="color:var(--clr-danger);">${unpaidCount}</span>
            </div>
          </div>
        </div>
      </div>

      <div class="table-wrapper">
        <table class="data-table">
          <thead>
            <tr>
              <th>Bill Name</th>
              <th>Category</th>
              <th>Due Date</th>
              <th>Amount</th>
              <th>Status</th>
              <th>Source</th>
            </tr>
          </thead>
          <tbody>
            ${consolidated.map(bill => {
              const badge = bill.paid ? '<span class="badge badge-success">Paid</span>' :
                           bill.status === 'overdue' ? '<span class="badge badge-danger">Overdue</span>' :
                           '<span class="badge badge-warning">Due</span>';
              const rowStyle = bill.status === 'overdue' ? 'style="background:#fef2f2;"' : '';
              return `
                <tr ${rowStyle}>
                  <td><strong>${escapeHtml(bill.name)}</strong></td>
                  <td><span class="chip">${escapeHtml(bill.bank)}</span></td>
                  <td>${Helpers.formatDate(bill.dueDate)}</td>
                  <td><strong>${Helpers.formatINR(Math.round(bill.amount))}</strong></td>
                  <td>${badge}</td>
                  <td><span class="chip" style="font-size:11px;">${escapeHtml(bill.source)}</span></td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    `;
    modal.style.display = 'flex';
  }

  function closeConsolidatedBillReminder() {
    const modal = document.getElementById('emi-consolidated-reminder-modal');
    if (modal) modal.style.display = 'none';
  }

  function copyConsolidatedReminder() {
    const consolidated = getConsolidatedBillsThisMonth();
    if (!consolidated.length) {
      Helpers.toast('No bills to copy.', 'warning');
      return;
    }

    const text = createConsolidatedReminderText(consolidated);
    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(text)
        .then(() => Helpers.toast('Consolidated reminder copied!', 'success'))
        .catch(() => Helpers.toast('Unable to copy reminder.', 'error'));
      return;
    }
    Helpers.toast('Clipboard is not available.', 'warning');
  }

  function openConsolidatedWhatsApp() {
    const consolidated = getConsolidatedBillsThisMonth();
    if (!consolidated.length) {
      Helpers.toast('No bills to send.', 'warning');
      return;
    }
    const text = encodeURIComponent(createConsolidatedReminderText(consolidated));
    window.open('https://wa.me/?text=' + text, '_blank', 'noopener');
  }

  function openConsolidatedEmail() {
    const consolidated = getConsolidatedBillsThisMonth();
    if (!consolidated.length) {
      Helpers.toast('No bills to send.', 'warning');
      return;
    }
    const subject = encodeURIComponent('Bill Reminder - ' + getCurrentMonthKey());
    const body = encodeURIComponent(createConsolidatedReminderText(consolidated));
    window.location.href = 'mailto:?subject=' + subject + '&body=' + body;
  }

  function createConsolidatedReminderText(consolidated) {
    const monthKey = getCurrentMonthKey();
    const monthLabel = formatMonthKeyLabel(monthKey);
    const totalAmount = consolidated.reduce((sum, b) => sum + (b.amount || 0), 0);
    const paidCount = consolidated.filter(b => b.paid).length;
    const unpaidCount = consolidated.length - paidCount;

    let text = `📋 BILL REMINDER - ${monthLabel}\n`;
    text += `━━━━━━━━━━━━━━━━━━━\n`;
    text += `Total Due: ₹${Helpers.formatINR(Math.round(totalAmount))}\n`;
    text += `Paid: ${paidCount} | Unpaid: ${unpaidCount}\n`;
    text += `━━━━━━━━━━━━━━━━━━━\n\n`;

    consolidated.forEach(bill => {
      const status = bill.paid ? '✅ PAID' : bill.status === 'overdue' ? '🔴 OVERDUE' : '⏰ DUE';
      text += `${bill.name}\n`;
      text += `  💳 ${bill.bank} | 📅 ${Helpers.formatDate(bill.dueDate)}\n`;
      text += `  ₹${Helpers.formatINR(Math.round(bill.amount))} | ${status} | ${bill.source}\n\n`;
    });

    text += `━━━━━━━━━━━━━━━━━━━\n`;
    text += `Updated: ${Helpers.formatDate(Helpers.todayISO())}\n`;
    return text;
  }

  function renderTrackerSummary() {
    const el = document.getElementById('emi-tracker-summary');
    if (!el) return;

    const creditCards = getTrackerItems('creditCard');
    const personalLoans = getTrackerItems('personalLoan');
    const allItems = creditCards.concat(personalLoans);
    const selectedMonthKey = getSelectedTrackerMonthKey();
    const dueItems = allItems.filter(item => isDueInMonthItem(item, selectedMonthKey));
    const totalDueCount = dueItems.length;
    const paidCount = dueItems.filter(item => isPaidInMonthItem(item, selectedMonthKey)).length;
    const unpaidCount = totalDueCount - paidCount;
    const overdueCount = allItems.filter(isOverdueItem).length;
    const dueSoonCount = allItems.filter(isDueSoonItem).length;
    const totalOutstanding = allItems.reduce((sum, item) => sum + (item.outstanding || 0), 0);
    const totalMonthlyEmi = allItems.reduce((sum, item) => sum + (item.emiAmount || 0), 0);
    const monthLabel = formatMonthKeyLabel(selectedMonthKey);

    el.innerHTML = `
      <div class="stat-card primary">
        <span class="stat-icon">📦</span>
        <div class="stat-label">Tracked Accounts</div>
        <div class="stat-value">${allItems.length}</div>
      </div>
      <div class="stat-card warning">
        <span class="stat-icon">💰</span>
        <div class="stat-label">Total Monthly EMI</div>
        <div class="stat-value">${Helpers.formatINR(Math.round(totalMonthlyEmi))}</div>
      </div>
      <div class="stat-card danger">
        <span class="stat-icon">🏷️</span>
        <div class="stat-label">Total Outstanding</div>
        <div class="stat-value">${Helpers.formatINR(Math.round(totalOutstanding))}</div>
      </div>
      <div class="stat-card success">
        <span class="stat-icon">✅</span>
        <div class="stat-label">Due / Paid / Unpaid (${monthLabel})</div>
        <div class="stat-value">${totalDueCount} / ${paidCount} / ${unpaidCount}</div>
      </div>
      <div class="stat-card danger">
        <span class="stat-icon">⏰</span>
        <div class="stat-label">Overdue / Due In 7 Days</div>
        <div class="stat-value">${overdueCount} / ${dueSoonCount}</div>
      </div>
    `;
  }

  function renderTrackerTable(kind) {
    const listEl = document.getElementById(kind === 'creditCard' ? 'cc-tracker-list' : 'pl-tracker-list');
    const countEl = document.getElementById(kind === 'creditCard' ? 'cc-tracker-count' : 'pl-tracker-count');
    if (!listEl || !countEl) return;

    const items = getTrackerItems(kind);
    const filteredItems = getFilteredTrackerItems(kind, items);
    countEl.textContent = filteredItems.length + (kind === 'creditCard' ? ' cards' : ' loans');

    if (!items.length) {
      listEl.innerHTML = `<div class="empty-state"><span class="empty-state-icon">📄</span><p class="empty-state-text">No imported ${kind === 'creditCard' ? 'credit card' : 'personal loan'} EMI rows yet.</p></div>`;
      return;
    }

    if (!filteredItems.length) {
      listEl.innerHTML = `<div class="empty-state"><span class="empty-state-icon">🔎</span><p class="empty-state-text">No tracker rows match the selected filter.</p></div>`;
      return;
    }

    listEl.innerHTML = `
      <div class="table-wrapper">
        <table class="data-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Bank</th>
              <th>Outstanding</th>
              <th>EMI</th>
              <th>ROI</th>
              <th>Due</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            ${filteredItems.map(item => renderTrackerRow(item)).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  function renderTrackerCharts() {
    const bankCanvas = document.getElementById('emi-tracker-bank-chart');
    const typeCanvas = document.getElementById('emi-tracker-type-chart');
    if (!bankCanvas || !typeCanvas) return;

    const creditCards = getTrackerItems('creditCard');
    const personalLoans = getTrackerItems('personalLoan');
    const allItems = creditCards.concat(personalLoans);

    const byBank = {};
    allItems.forEach(item => {
      const key = item.bank || 'Unknown';
      byBank[key] = (byBank[key] || 0) + (item.outstanding || 0);
    });

    const bankLabels = Object.keys(byBank);
    const bankValues = bankLabels.map(label => Math.round(byBank[label]));
    const typeValues = [
      Math.round(creditCards.reduce((sum, item) => sum + (item.outstanding || 0), 0)),
      Math.round(personalLoans.reduce((sum, item) => sum + (item.outstanding || 0), 0)),
    ];

    if (trackerBankChart) {
      trackerBankChart.destroy();
      trackerBankChart = null;
    }
    if (trackerTypeChart) {
      trackerTypeChart.destroy();
      trackerTypeChart = null;
    }

    trackerBankChart = new Chart(bankCanvas, {
      type: 'bar',
      data: {
        labels: bankLabels.length ? bankLabels : ['No data'],
        datasets: [{
          label: 'Outstanding',
          data: bankLabels.length ? bankValues : [0],
          backgroundColor: '#4f46e5',
          borderRadius: 8,
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: { callbacks: { label: context => ' ' + Helpers.formatINR(context.raw) } },
        },
        scales: {
          y: { beginAtZero: true },
        },
      },
    });

    trackerTypeChart = new Chart(typeCanvas, {
      type: 'doughnut',
      data: {
        labels: ['Credit Card EMI', 'Personal Loan EMI'],
        datasets: [{
          data: typeValues,
          backgroundColor: ['#ef4444', '#10b981'],
          borderWidth: 2,
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'bottom' },
          tooltip: { callbacks: { label: context => ' ' + Helpers.formatINR(context.raw) } },
        },
      },
    });
  }

  function getFilteredTrackerItems(kind, items) {
    const filterEl = document.getElementById(kind === 'creditCard' ? 'cc-tracker-filter' : 'pl-tracker-filter');
    const filter = filterEl?.value || 'all';
    const selectedMonthKey = getSelectedTrackerMonthKey();
    const monthItems = items.filter(item => isDueInMonthItem(item, selectedMonthKey));
    if (filter === 'paid') return monthItems.filter(item => isPaidInMonthItem(item, selectedMonthKey));
    if (filter === 'due') return monthItems.filter(item => !isPaidInMonthItem(item, selectedMonthKey));
    if (filter === 'overdue') return monthItems.filter(isOverdueItem);
    if (filter === 'due-soon') return monthItems.filter(isDueSoonItem);
    return monthItems;
  }

  function renderTrackerRow(item) {
    const selectedMonthKey = getSelectedTrackerMonthKey();
    const selectedInstallment = getInstallmentForMonth(item, selectedMonthKey);
    const paid = isPaidInMonthItem(item, selectedMonthKey);
    const overdue = isOverdueItem(item);
    const dueSoon = isDueSoonItem(item);
    const nextInstallment = getNextPendingInstallment(item);
    const displayDueDate = selectedInstallment?.dueDate || nextInstallment?.dueDate || item.dueDate;
    const displayEmi = selectedInstallment?.emiAmount || nextInstallment?.emiAmount || item.emiAmount || 0;
    const installmentCount = getSortedInstallments(item).length;
    const badge = paid
      ? '<span class="badge badge-success">Paid</span>'
      : overdue
        ? '<span class="badge badge-danger">Overdue</span>'
        : dueSoon
          ? '<span class="badge badge-info">Due Soon</span>'
          : '<span class="badge badge-warning">Due</span>';
    const paidNote = paid && item.lastPaidAt
      ? `<div style="font-size:12px;color:var(--clr-text-muted);margin-top:4px;">${Helpers.formatDate(item.lastPaidAt)}</div>`
      : '';
    const rowStyle = overdue
      ? ' style="background:#fef2f2;"'
      : dueSoon
        ? ' style="background:#eff6ff;"'
        : '';
    const dueHint = !paid && displayDueDate
      ? `<div style="font-size:12px;color:var(--clr-text-muted);margin-top:4px;">${overdue ? 'Past due' : dueSoon ? 'Due within 7 days' : 'Upcoming'}</div>`
      : '';

    return `
      <tr${rowStyle}>
        <td>
          <strong>${escapeHtml(item.name)}</strong>
          <div style="font-size:12px;color:var(--clr-text-muted);margin-top:4px;">${item.tenureMonths} months${installmentCount ? ` • ${installmentCount} installments` : ''}</div>
        </td>
        <td>${escapeHtml(item.bank)}</td>
        <td>${Helpers.formatINR(Math.round(item.outstanding || 0))}</td>
        <td>${Helpers.formatINR(Math.round(displayEmi))}</td>
        <td>${Number(item.roi || 0).toFixed(1)}%</td>
        <td>${displayDueDate ? Helpers.formatDate(displayDueDate) : '-'}${dueHint}</td>
        <td>${badge}${paidNote}</td>
        <td>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" class="btn btn-outline btn-sm" data-action="edit" data-id="${item.id}">Edit</button>
            ${installmentCount ? `<button type="button" class="btn btn-outline btn-sm" data-action="schedule" data-id="${item.id}">View EMI Plan</button>` : ''}
            <button type="button" class="btn btn-outline btn-sm" data-action="history" data-id="${item.id}">History</button>
            <button type="button" class="btn btn-outline btn-sm" data-action="toggle-paid" data-id="${item.id}">${installmentCount ? (paid ? 'Undo Last Paid' : 'Mark Next Paid') : (paid ? 'Mark Unpaid' : 'Mark Paid')}</button>
            <button type="button" class="btn btn-outline btn-sm" data-action="delete" data-id="${item.id}">Delete</button>
          </div>
        </td>
      </tr>
    `;
  }

  function openInstallmentModal(kind, id, editInstallmentId = '') {
    const item = getTrackerItems(kind).find(entry => entry.id === id);
    if (!item) return;
    scheduleModalState = { kind, id, editInstallmentId: editInstallmentId || '' };
    const installments = getSortedInstallments(item);
    const body = document.getElementById('emi-history-body');
    const modal = document.getElementById('emi-history-modal');
    if (!body || !modal) return;

    modal.dataset.mode = 'schedule';
    modal.dataset.kind = kind;
    modal.dataset.itemId = id;
    modal.dataset.editInstallmentId = editInstallmentId || '';
    document.getElementById('emi-history-title').textContent = 'EMI Plan - ' + item.name;

    if (!installments.length) {
      body.innerHTML = '<div class="empty-state"><span class="empty-state-icon">📄</span><p class="empty-state-text">No installment plan found for this account.</p></div>';
      modal.style.display = 'flex';
      return;
    }

    const editingInstallment = editInstallmentId === 'new'
      ? { id: 'new', dueDate: item.dueDate || Helpers.todayISO(), emiAmount: item.emiAmount || 0, paymentState: 'unpaid', paidAt: '' }
      : installments.find(inst => inst.id === editInstallmentId);

    const totalEmi = installments.reduce((sum, inst) => sum + (inst.emiAmount || 0), 0);
    const paidAmount = installments.filter(inst => inst.paymentState === 'paid').reduce((sum, inst) => sum + (inst.emiAmount || 0), 0);
    const outstanding = totalEmi - paidAmount;
    
    body.innerHTML = `
      <div style="display:flex;justify-content:space-between;gap:12px;align-items:flex-start;flex-wrap:wrap;margin-bottom:14px;">
        <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;">
          <span class="chip">${installments.length} installments</span>
          <span class="chip" style="background:var(--clr-success-bg);color:var(--clr-success);">Paid: ${Helpers.formatINR(Math.round(paidAmount))}</span>
          <span class="chip" style="background:var(--clr-danger-bg);color:var(--clr-danger);font-weight:600;">Outstanding: ${Helpers.formatINR(Math.round(outstanding))}</span>
          <span class="chip">Total: ${Helpers.formatINR(Math.round(totalEmi))}</span>
        </div>
        <button type="button" class="btn btn-primary btn-sm" data-action="add-installment">+ Add Installment</button>
      </div>

      ${editingInstallment ? `
        <div style="border:1px solid var(--clr-border);border-radius:var(--radius-md);padding:14px;margin-bottom:14px;background:var(--clr-surface-alt);">
          <div style="font-size:14px;font-weight:700;margin-bottom:12px;">${editInstallmentId === 'new' ? 'Add Installment' : 'Edit Installment'}</div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="emi-installment-due-date">Due Date</label>
              <input type="date" id="emi-installment-due-date" class="form-control" min="1000-01-01" max="9999-12-31" value="${editingInstallment.dueDate || ''}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="emi-installment-amount">EMI Amount</label>
              <input type="number" id="emi-installment-amount" class="form-control" min="1" step="0.01" value="${editingInstallment.emiAmount || 0}" />
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="emi-installment-status">Status</label>
              <select id="emi-installment-status" class="form-control">
                <option value="unpaid" ${editingInstallment.paymentState !== 'paid' ? 'selected' : ''}>Unpaid</option>
                <option value="paid" ${editingInstallment.paymentState === 'paid' ? 'selected' : ''}>Paid</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="emi-installment-paid-at">Paid At</label>
              <input type="date" id="emi-installment-paid-at" class="form-control" min="1000-01-01" max="9999-12-31" value="${editingInstallment.paidAt || ''}" />
            </div>
          </div>
          <div style="display:flex;justify-content:flex-end;gap:10px;">
            <button type="button" class="btn btn-outline btn-sm" data-action="cancel-installment-edit">Cancel</button>
            <button type="button" class="btn btn-primary btn-sm" data-action="save-installment">${editInstallmentId === 'new' ? 'Add Installment' : 'Update Installment'}</button>
          </div>
        </div>
      ` : ''}

      <div class="table-wrapper" style="max-height:360px;overflow-y:auto;">
        <table class="data-table">
          <thead><tr><th>#</th><th>Due Date</th><th>EMI</th><th>Status</th><th>Paid At</th><th>Balance</th><th>Actions</th></tr></thead>
          <tbody>
            ${installments.map((inst, index) => {
              const runningBalance = installments.slice(index).reduce((sum, i) => sum + (i.paymentState === 'paid' ? 0 : (i.emiAmount || 0)), 0);
              return `
              <tr>
                <td>${index + 1}</td>
                <td>${inst.dueDate ? Helpers.formatDate(inst.dueDate) : '-'}</td>
                <td>${Helpers.formatINR(Math.round(inst.emiAmount || 0))}</td>
                <td>${inst.paymentState === 'paid' ? '<span class="badge badge-success">Paid</span>' : '<span class="badge badge-warning">Unpaid</span>'}</td>
                <td>${inst.paidAt ? Helpers.formatDate(inst.paidAt) : '-'}</td>
                <td style="font-weight:600;color:${runningBalance > 0 ? 'var(--clr-danger)' : 'var(--clr-success)'};">${Helpers.formatINR(Math.round(runningBalance))}</td>
                <td>
                  <div style="display:flex;gap:6px;flex-wrap:wrap;">
                    <button type="button" class="btn btn-outline btn-sm" data-action="edit-installment" data-installment-id="${inst.id}">Edit</button>
                    <button type="button" class="btn btn-outline btn-sm" data-action="toggle-installment-paid" data-installment-id="${inst.id}">${inst.paymentState === 'paid' ? 'Mark Unpaid' : 'Mark Paid'}</button>
                    <button type="button" class="btn btn-outline btn-sm" data-action="delete-installment" data-installment-id="${inst.id}">Delete</button>
                  </div>
                </td>
              </tr>
            `;
            }).join('')}
          </tbody>
        </table>
      </div>
    `;
    modal.style.display = 'flex';
  }

  function handleHistoryModalAction(event) {
    const button = event.target.closest('button[data-action]');
    if (!button) return;
    event.preventDefault();
    event.stopPropagation();

    const modal = document.getElementById('emi-history-modal');
    if (!modal || modal.dataset.mode !== 'schedule') return;

    const kind = modal.dataset.kind;
    const itemId = modal.dataset.itemId;
    const installmentId = button.dataset.installmentId || '';
    const action = button.dataset.action;

    if (!kind || !itemId) return;

    if (action === 'add-installment') {
      keepScheduleModalOpen = true;
      scheduleModalState = { kind, id: itemId, editInstallmentId: 'new' };
      openInstallmentModal(kind, itemId, 'new');
      return;
    }

    if (action === 'edit-installment') {
      keepScheduleModalOpen = true;
      scheduleModalState = { kind, id: itemId, editInstallmentId: installmentId };
      openInstallmentModal(kind, itemId, installmentId);
      return;
    }

    if (action === 'cancel-installment-edit') {
      keepScheduleModalOpen = true;
      scheduleModalState = { kind, id: itemId, editInstallmentId: '' };
      openInstallmentModal(kind, itemId);
      return;
    }

    if (action === 'save-installment') {
      keepScheduleModalOpen = true;
      saveInstallmentEdit(kind, itemId, modal.dataset.editInstallmentId || 'new');
      return;
    }

    if (action === 'toggle-installment-paid') {
      const selectedMonthKey = getSelectedTrackerMonthKey();
      const sourceItem = getTrackerItems(kind).find(item => item.id === itemId);
      const sourceInstallment = getSortedInstallments(sourceItem).find(inst => inst.id === installmentId);
      const isMarkingPaid = sourceInstallment && sourceInstallment.paymentState !== 'paid';

      keepScheduleModalOpen = true;
      updateInstallmentPlan(kind, itemId, installments => installments.map(inst => inst.id === installmentId ? {
        ...inst,
        paymentState: inst.paymentState === 'paid' ? 'unpaid' : 'paid',
        paidAt: inst.paymentState === 'paid' ? '' : Helpers.todayISO(),
      } : inst));

      if (isMarkingPaid && (sourceInstallment?.emiAmount || 0) > 0 && typeof ExpensesModule !== 'undefined' && typeof ExpensesModule.logAutoExpense === 'function') {
        const expenseDate = resolveAutoExpenseDate(selectedMonthKey, sourceInstallment?.dueDate || sourceItem?.dueDate || '');
        ExpensesModule.logAutoExpense(
          `${sourceItem?.name || 'EMI'} – EMI Payment`,
          sourceInstallment.emiAmount || 0,
          'emi_other',
          expenseDate
        );
      }

      Helpers.toast('Installment status updated.', 'success');
      return;
    }

    if (action === 'delete-installment') {
      keepScheduleModalOpen = true;
      const item = getTrackerItems(kind).find(entry => entry.id === itemId);
      const installments = item ? getSortedInstallments(item) : [];
      if (installments.length <= 1) {
        Helpers.toast('At least one installment must remain in the EMI plan.', 'warning');
        return;
      }
      if (!confirm('Delete this installment from the EMI plan?')) return;
      updateInstallmentPlan(kind, itemId, installmentsList => installmentsList.filter(inst => inst.id !== installmentId));
      Helpers.toast('Installment deleted.', 'success');
    }
  }

  function saveInstallmentEdit(kind, itemId, editInstallmentId) {
    const dueDate = document.getElementById('emi-installment-due-date')?.value || '';
    const emiAmount = parseMoneyValue(document.getElementById('emi-installment-amount')?.value);
    const paymentState = document.getElementById('emi-installment-status')?.value === 'paid' ? 'paid' : 'unpaid';
    const paidAtRaw = document.getElementById('emi-installment-paid-at')?.value || '';
    const paidAt = paymentState === 'paid' ? (paidAtRaw || Helpers.todayISO()) : '';

    if (!dueDate || !Helpers.isValidISODate(dueDate)) {
      Helpers.toast('Enter a valid installment due date.', 'error');
      return;
    }
    if (!emiAmount || emiAmount <= 0) {
      Helpers.toast('Enter a valid EMI amount for the installment.', 'error');
      return;
    }
    if (paidAt && !Helpers.isValidISODate(paidAt)) {
      Helpers.toast('Enter a valid paid date.', 'error');
      return;
    }

    updateInstallmentPlan(kind, itemId, installments => {
      if (editInstallmentId === 'new') {
        return installments.concat([{ id: Helpers.uid(), dueDate, emiAmount, paymentState, paidAt }]);
      }
      return installments.map(inst => inst.id === editInstallmentId ? { ...inst, dueDate, emiAmount, paymentState, paidAt } : inst);
    });

    Helpers.toast(editInstallmentId === 'new' ? 'Installment added.' : 'Installment updated.', 'success');
  }

  function updateInstallmentPlan(kind, itemId, updater) {
    const items = getTrackerItems(kind);
    let found = null;
    const modal = document.getElementById('emi-history-modal');
    const scheduleModalOpen = !!(
      modal &&
      modal.style.display !== 'none' &&
      modal.dataset.mode === 'schedule' &&
      modal.dataset.kind === kind &&
      modal.dataset.itemId === itemId
    );
    saveTrackerItems(kind, items.map(item => {
      if (item.id !== itemId) return item;
      const updatedInstallments = updater(getSortedInstallments(item));
      found = rebuildTrackerItemFromInstallments(item, updatedInstallments);
      return found;
    }));
    if (keepScheduleModalOpen || scheduleModalOpen) {
      pendingTrackerRefresh = true;
      if (found) {
        const editInstallmentId = scheduleModalState?.editInstallmentId || '';
        openInstallmentModal(kind, itemId, editInstallmentId);
      }
      return;
    }

    renderTrackerViews();
    if (found) {
      const editInstallmentId = scheduleModalState?.editInstallmentId || '';
      requestAnimationFrame(() => openInstallmentModal(kind, itemId, editInstallmentId));
    }
  }

  function restoreScheduleModalIfNeeded() {
    if (!scheduleModalState || !scheduleModalState.kind || !scheduleModalState.id) return;
    const exists = getTrackerItems(scheduleModalState.kind).some(entry => entry.id === scheduleModalState.id);
    if (!exists) {
      scheduleModalState = null;
      return;
    }
    openInstallmentModal(scheduleModalState.kind, scheduleModalState.id, scheduleModalState.editInstallmentId || '');
  }

  function rebuildTrackerItemFromInstallments(item, installments) {
    const sortedInstallments = installments
      .map(inst => ({
        id: inst.id || Helpers.uid(),
        dueDate: coerceImportedDate(inst.dueDate) || '',
        emiAmount: parseMoneyValue(inst.emiAmount),
        paymentState: parsePaymentState(inst.paymentState) || (inst.paymentState === 'paid' ? 'paid' : 'unpaid'),
        paidAt: inst.paymentState === 'paid' ? (coerceImportedDate(inst.paidAt) || Helpers.todayISO()) : '',
      }))
      .sort((a, b) => (a.dueDate || '').localeCompare(b.dueDate || ''));

    const remaining = sortedInstallments.filter(inst => inst.paymentState !== 'paid');
    const nextDue = getNextPendingInstallmentFromList(sortedInstallments);
    const latestPaid = sortedInstallments
      .filter(inst => inst.paymentState === 'paid' && inst.paidAt)
      .sort((a, b) => a.paidAt.localeCompare(b.paidAt))
      .pop();

    return {
      ...item,
      installments: sortedInstallments,
      paymentState: remaining.length ? 'unpaid' : 'paid',
      dueDate: nextDue?.dueDate || sortedInstallments[sortedInstallments.length - 1]?.dueDate || '',
      emiAmount: nextDue?.emiAmount || sortedInstallments[0]?.emiAmount || item.emiAmount,
      outstanding: Math.max(0, remaining.reduce((sum, inst) => sum + (inst.emiAmount || 0), 0)),
      tenureMonths: Math.max(item.tenureMonths || sortedInstallments.length, sortedInstallments.length),
      lastPaidMonth: latestPaid?.paidAt ? latestPaid.paidAt.slice(0, 7) : '',
      lastPaidAt: latestPaid?.paidAt || '',
      lastPaymentReduction: latestPaid?.emiAmount || 0,
      paymentHistory: buildPaymentHistoryFromInstallments(sortedInstallments),
    };
  }

  function setInstallmentPaid(kind, itemId, installmentId, paid) {
    const items = getTrackerItems(kind);
    let updated = false;

    saveTrackerItems(kind, items.map(item => {
      if (item.id !== itemId) return item;
      const nextInstallments = getSortedInstallments(item).map(inst => inst.id === installmentId ? {
        ...inst,
        paymentState: paid ? 'paid' : 'unpaid',
        paidAt: paid ? (inst.paidAt || Helpers.todayISO()) : '',
      } : inst);
      updated = true;
      return rebuildTrackerItemFromInstallments(item, nextInstallments);
    }));

    if (updated) renderTrackerViews();
    return updated;
  }

  function buildPaymentHistoryFromInstallments(installments) {
    const paidInstallments = installments
      .filter(inst => inst.paymentState === 'paid' && inst.paidAt)
      .sort((a, b) => (a.paidAt || a.dueDate || '').localeCompare(b.paidAt || b.dueDate || ''));
    const total = installments.reduce((sum, inst) => sum + (inst.emiAmount || 0), 0);
    let paidSoFar = 0;

    return paidInstallments.map(inst => {
      paidSoFar += inst.emiAmount || 0;
      const date = inst.paidAt || inst.dueDate || Helpers.todayISO();
      return {
        id: inst.id || Helpers.uid(),
        date,
        monthKey: date.slice(0, 7),
        amount: inst.emiAmount || 0,
        balanceAfter: Math.max(0, total - paidSoFar),
      };
    });
  }

  function normalizeImportedRecord(kind, row) {
    const fields = buildNormalizedFieldMap(row);
    const defaultRate = kind === 'creditCard' ? 30 : 12.5;
    const defaultMonths = kind === 'creditCard' ? 6 : 36;
    const name = getField(fields, kind === 'creditCard'
      ? ['cardname', 'card', 'creditcard', 'name']
      : ['loanname', 'personalloan', 'loan', 'name']);
    const bank = getField(fields, ['bank', 'issuer', 'lender', 'provider']);
    const outstanding = parseMoneyValue(getField(fields, ['outstanding', 'dueoutstanding', 'outstandingdue', 'balance', 'due']));
    let emiAmount = parseMoneyValue(getField(fields, ['emi', 'monthlyemi', 'installment', 'payment']));
    const roi = parseFloat(getField(fields, ['roi', 'rate', 'annualrate', 'interestrate'])) || defaultRate;
    const tenureMonths = resolveTenureMonths(kind, fields) || defaultMonths;
    const dueDate = coerceImportedDate(getField(fields, ['duedate', 'nextduedate', 'paymentdate', 'nextpaymentdate']));
    const paid = parsePaidValue(getField(fields, ['paid', 'status', 'paidthismonth', 'paymentstatus']));

    if (!emiAmount && outstanding > 0) {
      emiAmount = getEmiBreakdown(outstanding, roi, tenureMonths).emi;
    }

    if (!name && !bank && !outstanding && !emiAmount) return null;

    return {
      id: Helpers.uid(),
      name: name || (kind === 'creditCard' ? 'Credit Card EMI' : 'Personal Loan EMI'),
      bank: bank || 'Unknown',
      outstanding: outstanding || 0,
      emiAmount: emiAmount || 0,
      roi,
      tenureMonths,
      dueDate,
      paymentState: paid ? 'paid' : 'unpaid',
      lastPaidMonth: paid ? getCurrentMonthKey() : '',
      lastPaidAt: paid ? Helpers.todayISO() : '',
      lastPaymentReduction: 0,
      paymentHistory: [],
      createdAt: Helpers.todayISO(),
    };
  }

  function buildNormalizedFieldMap(row) {
    return Object.entries(row).reduce((acc, [key, value]) => {
      acc[String(key).toLowerCase().replace(/[^a-z0-9]+/g, '')] = value;
      return acc;
    }, {});
  }

  function getField(map, aliases) {
    for (const alias of aliases) {
      if (map[alias] !== undefined && map[alias] !== null && map[alias] !== '') {
        return map[alias];
      }
    }
    return '';
  }

  function resolveTenureMonths(kind, fields) {
    const explicitMonths = parseFloat(getField(fields, ['tenuremonths', 'months', 'remainingmonths']));
    if (explicitMonths) return Math.max(1, Math.round(explicitMonths));

    const explicitYears = parseFloat(getField(fields, ['tenureyears', 'years', 'remainingyears']));
    if (explicitYears) return Math.max(1, Math.round(explicitYears * 12));

    const generic = String(getField(fields, ['tenure', 'duration']) || '').trim().toLowerCase();
    if (!generic) return 0;

    const numeric = parseFloat(generic.replace(/[^0-9.]/g, ''));
    if (!numeric) return 0;
    if (generic.includes('year')) return Math.max(1, Math.round(numeric * 12));
    if (generic.includes('month')) return Math.max(1, Math.round(numeric));
    if (kind === 'personalLoan' && numeric <= 10) return Math.max(1, Math.round(numeric * 12));
    return Math.max(1, Math.round(numeric));
  }

  function parseMoneyValue(value) {
    if (value === null || value === undefined || value === '') return 0;
    if (typeof value === 'number') return value;
    const parsed = parseFloat(String(value).replace(/[^0-9.-]/g, ''));
    return Number.isFinite(parsed) ? parsed : 0;
  }

  function parsePaidValue(value) {
    const normalized = String(value || '').trim().toLowerCase();
    return ['paid', 'yes', 'y', 'done', 'true', '1'].includes(normalized);
  }

  function parsePaymentState(value) {
    const normalized = String(value || '').trim().toLowerCase();
    if (!normalized) return '';
    if (normalized.includes('unpaid') || normalized.includes('pending') || normalized.includes('due')) return 'unpaid';
    if (normalized.includes('paid') || normalized.includes('settled') || normalized.includes('received')) return 'paid';
    return '';
  }

  function coerceImportedDate(value) {
    if (!value) return '';
    const raw = String(value).trim();
    if (Helpers.isValidISODate(raw)) return raw;

    const dmY = raw.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})$/);
    if (dmY) {
      const day = dmY[1].padStart(2, '0');
      const month = dmY[2].padStart(2, '0');
      let year = dmY[3];
      if (year.length === 2) year = (Number(year) >= 70 ? '19' : '20') + year;
      const iso = `${year}-${month}-${day}`;
      if (Helpers.isValidISODate(iso)) return iso;
    }

    const monthNames = {
      jan: '01', january: '01',
      feb: '02', february: '02',
      mar: '03', march: '03',
      apr: '04', april: '04',
      may: '05',
      jun: '06', june: '06',
      jul: '07', july: '07',
      aug: '08', august: '08',
      sep: '09', sept: '09', september: '09',
      oct: '10', october: '10',
      nov: '11', november: '11',
      dec: '12', december: '12',
    };
    const dayMonthYear = raw.toLowerCase().match(/^(\d{1,2})\s+([a-z]{3,9})\s+(\d{2,4})$/);
    if (dayMonthYear) {
      const day = dayMonthYear[1].padStart(2, '0');
      const month = monthNames[dayMonthYear[2]] || '';
      let year = dayMonthYear[3];
      if (year.length === 2) year = (Number(year) >= 70 ? '19' : '20') + year;
      const iso = `${year}-${month}-${day}`;
      if (month && Helpers.isValidISODate(iso)) return iso;
    }

    const monthDayYear = raw.toLowerCase().match(/^([a-z]{3,9})\s+(\d{1,2}),\s*(\d{2,4})$/);
    if (monthDayYear) {
      const month = monthNames[monthDayYear[1]] || '';
      const day = monthDayYear[2].padStart(2, '0');
      let year = monthDayYear[3];
      if (year.length === 2) year = (Number(year) >= 70 ? '19' : '20') + year;
      const iso = `${year}-${month}-${day}`;
      if (month && Helpers.isValidISODate(iso)) return iso;
    }

    const date = new Date(raw);
    if (Number.isNaN(date.getTime())) return '';
    return date.toISOString().split('T')[0];
  }

  function getTrackerItems(kind) {
    return Storage.get(TRACKER_KEYS[kind], []);
  }

  function saveTrackerItems(kind, items) {
    Storage.set(TRACKER_KEYS[kind], items);
  }

  function maybeConsolidateLegacyInstallmentRows(kind) {
    const items = getTrackerItems(kind);
    if (!Array.isArray(items) || !items.length) return;

    const grouped = new Map();
    items.forEach(item => {
      if (hasInstallmentSchedule(item)) return;
      if (!item?.dueDate) return;
      const key = `${String(item.bank || '').toLowerCase()}|${normalizeDuplicateName(item.name)}`;
      if (!grouped.has(key)) grouped.set(key, []);
      grouped.get(key).push(item);
    });

    let changed = false;
    const idsToReplace = new Set();
    const consolidated = [];

    grouped.forEach(group => {
      if (group.length < 3) return;
      const uniqueDueDates = new Set(group.map(item => item.dueDate));
      if (uniqueDueDates.size !== group.length) return;

      const sorted = group.slice().sort((a, b) => a.dueDate.localeCompare(b.dueDate));
      const installments = sorted.map(item => ({
        id: Helpers.uid(),
        dueDate: item.dueDate,
        emiAmount: parseMoneyValue(item.emiAmount),
        paymentState: parsePaymentState(item.paymentState) || (isPaidItem(item) ? 'paid' : 'unpaid'),
        paidAt: item.lastPaidAt || '',
      }));
      const pending = installments.filter(inst => inst.paymentState !== 'paid');
      const nextDue = getNextPendingInstallmentFromList(installments);
      const latestPaid = installments
        .filter(inst => inst.paymentState === 'paid' && inst.paidAt)
        .sort((a, b) => a.paidAt.localeCompare(b.paidAt))
        .pop();

      const base = sorted[0];
      consolidated.push({
        ...base,
        id: Helpers.uid(),
        installments,
        dueDate: nextDue?.dueDate || sorted[sorted.length - 1]?.dueDate || '',
        emiAmount: nextDue?.emiAmount || sorted[0]?.emiAmount || 0,
        outstanding: pending.reduce((sum, inst) => sum + (inst.emiAmount || 0), 0),
        paymentState: pending.length ? 'unpaid' : 'paid',
        tenureMonths: Math.max(base.tenureMonths || installments.length, installments.length),
        lastPaidAt: latestPaid?.paidAt || '',
        lastPaidMonth: latestPaid?.paidAt ? latestPaid.paidAt.slice(0, 7) : '',
      });

      group.forEach(item => idsToReplace.add(item.id));
      changed = true;
    });

    if (!changed) return;

    const untouched = items.filter(item => !idsToReplace.has(item.id));
    saveTrackerItems(kind, consolidated.concat(untouched));
  }

  function hasInstallmentSchedule(item) {
    return Array.isArray(item?.installments) && item.installments.length > 0;
  }

  function getSortedInstallments(item) {
    if (!hasInstallmentSchedule(item)) return [];
    return item.installments
      .map(inst => ({
        id: inst.id || Helpers.uid(),
        dueDate: coerceImportedDate(inst.dueDate) || '',
        emiAmount: parseMoneyValue(inst.emiAmount),
        paymentState: parsePaymentState(inst.paymentState) || 'unpaid',
        paidAt: coerceImportedDate(inst.paidAt) || '',
      }))
      .sort((a, b) => (a.dueDate || '').localeCompare(b.dueDate || ''));
  }

  function getNextPendingInstallmentFromList(installments) {
    const pending = installments.filter(inst => inst.paymentState !== 'paid');
    if (!pending.length) return null;
    const today = Helpers.todayISO();
    const upcoming = pending.find(inst => inst.dueDate >= today);
    return upcoming || pending[0];
  }

  function getNextPendingInstallment(item) {
    return getNextPendingInstallmentFromList(getSortedInstallments(item));
  }

  function getSelectedTrackerMonthKey() {
    const selected = String(document.getElementById('emi-tracker-month')?.value || '').trim();
    if (/^\d{4}-\d{2}$/.test(selected)) return selected;
    return getCurrentMonthKey();
  }

  function formatMonthKeyLabel(monthKey) {
    const [yearStr, monthStr] = String(monthKey || '').split('-');
    const year = Number(yearStr);
    const month = Number(monthStr);
    if (!year || !month || month < 1 || month > 12) return monthKey || 'Selected Month';
    const date = new Date(year, month - 1, 1);
    return date.toLocaleString('en-IN', { month: 'short', year: 'numeric' });
  }

  function getInstallmentForMonth(item, monthKey) {
    if (!hasInstallmentSchedule(item)) return null;
    return getSortedInstallments(item).find(inst => (inst.dueDate || '').slice(0, 7) === monthKey) || null;
  }

  function isDueInMonthItem(item, monthKey) {
    if (hasInstallmentSchedule(item)) {
      return !!getInstallmentForMonth(item, monthKey);
    }
    const dueDate = String(item?.dueDate || '');
    return dueDate.slice(0, 7) === monthKey;
  }

  function isPaidInMonthItem(item, monthKey) {
    if (hasInstallmentSchedule(item)) {
      const installment = getInstallmentForMonth(item, monthKey);
      return !!installment && installment.paymentState === 'paid';
    }
    return item.lastPaidMonth === monthKey;
  }

  function isPaidItem(item) {
    if (hasInstallmentSchedule(item)) {
      const installments = getSortedInstallments(item);
      return installments.length > 0 && installments.every(inst => inst.paymentState === 'paid');
    }
    return item?.paymentState === 'paid' || isPaidThisMonth(item);
  }

  function isPaidThisMonth(item) {
    return item.lastPaidMonth === getCurrentMonthKey();
  }

  function isOverdueItem(item) {
    if (isPaidItem(item)) return false;
    const dueDate = hasInstallmentSchedule(item) ? getNextPendingInstallment(item)?.dueDate : item?.dueDate;
    if (!dueDate) return false;
    return dueDate < Helpers.todayISO();
  }

  function isDueSoonItem(item) {
    if (isPaidItem(item)) return false;
    const dueDate = hasInstallmentSchedule(item) ? getNextPendingInstallment(item)?.dueDate : item?.dueDate;
    if (!dueDate) return false;
    const today = new Date(Helpers.todayISO() + 'T00:00:00');
    const due = new Date(dueDate + 'T00:00:00');
    const diffDays = Math.ceil((due - today) / (1000 * 60 * 60 * 24));
    return diffDays >= 0 && diffDays <= 7;
  }

  function getDisplayStatus(item) {
    if (isPaidItem(item)) return 'Paid';
    if (isOverdueItem(item)) return 'Overdue';
    if (isDueSoonItem(item)) return 'Due Soon';
    return 'Unpaid';
  }

  function getCurrentMonthKey() {
    return Helpers.currentMonthStr();
  }

  function escapeHtml(value) {
    return String(value || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/\"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function clampToSlider(id, value) {
    const input = document.getElementById(id);
    if (!input) return value;
    const min = parseFloat(input.min);
    const max = parseFloat(input.max);
    const step = parseFloat(input.step) || 1;
    const clamped = Math.min(max, Math.max(min, value));
    return Math.round(clamped / step) * step;
  }

  function getEmiBreakdown(principal, annualRate, months) {
    const safePrincipal = Math.max(0, principal || 0);
    const safeMonths = Math.max(1, Math.round(months || 0));
    const monthlyRate = (annualRate || 0) / 12 / 100;
    const emi = monthlyRate === 0
      ? safePrincipal / safeMonths
      : (safePrincipal * monthlyRate * Math.pow(1 + monthlyRate, safeMonths)) / (Math.pow(1 + monthlyRate, safeMonths) - 1);
    const totalPayment = emi * safeMonths;
    const totalInterest = totalPayment - safePrincipal;
    return { emi, totalPayment, totalInterest, monthlyRate, months: safeMonths };
  }

  function renderPieChart(principal, interest) {
    const ctx = document.getElementById('emi-pie-chart');
    if (!ctx) return;
    if (pieChart) {
      pieChart.destroy();
      pieChart = null;
    }

    pieChart = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: ['Principal', 'Interest'],
        datasets: [{ data: [Math.round(principal), Math.round(interest)], backgroundColor: ['#4f46e5', '#ef4444'], borderWidth: 2 }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'bottom' },
          tooltip: { callbacks: { label: context => ' ' + Helpers.formatINR(context.raw) } },
        },
      },
    });
  }

  function renderAmortization(principal, monthlyRate, emi, months) {
    const el = document.getElementById('emi-amortization');
    let balance = principal;
    let rows = '';

    for (let index = 1; index <= months; index++) {
      const interestPart = balance * monthlyRate;
      const principalPart = emi - interestPart;
      balance -= principalPart;
      rows += `
        <tr>
          <td>${index}</td>
          <td>${Helpers.formatINR(Math.round(principalPart))}</td>
          <td>${Helpers.formatINR(Math.round(interestPart))}</td>
          <td>${Helpers.formatINR(Math.max(0, Math.round(balance)))}</td>
        </tr>`;
    }

    el.innerHTML = `
      <div class="table-wrapper" style="max-height:220px;overflow-y:auto;">
        <table class="data-table">
          <thead><tr><th>Month</th><th>Principal</th><th>Interest</th><th>Balance</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </div>`;
  }

  // Load real user data for calculator defaults
  function getDefaultCalculatorValues() {
    try {
      const median = arr => {
        if (!arr.length) return 0;
        const sorted = [...arr].sort((a, b) => a - b);
        const mid = Math.floor(sorted.length / 2);
        return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
      };

      const trackerItems = [...getTrackerItems('creditCard'), ...getTrackerItems('personalLoan')]
        .filter(item => !isPaidItem(item));

      const trackerPrincipals = [];
      const trackerRates = [];
      const trackerTenureYears = [];

      trackerItems.forEach(item => {
        const outstanding = parseMoneyValue(item.outstanding || 0);
        const roi = parseFloat(item.roi || 0);
        const tenureMonthsRaw = Number(item.tenureMonths || item.tenure || 0);
        const tenureMonths = tenureMonthsRaw > 0 ? (tenureMonthsRaw <= 10 ? tenureMonthsRaw * 12 : tenureMonthsRaw) : 0;
        const tenureYears = tenureMonths > 0 ? Math.ceil(tenureMonths / 12) : 0;

        if (outstanding > 0) trackerPrincipals.push(outstanding);
        if (roi > 0) trackerRates.push(roi);
        if (tenureYears > 0) trackerTenureYears.push(tenureYears);
      });

      // Fallback source: personal loans module (taken loans only)
      const loans = Storage.get('loans_records', []) || [];
      const takenLoans = loans.filter(loan => loan?.type === 'taken');
      const loanPrincipals = [];
      const loanRates = [];
      const loanTenureYears = [];

      takenLoans.forEach(loan => {
        const principal = Number(loan.principal) || 0;
        const rate = Number(loan.interestRate) || 0;
        const dateGiven = loan.dateGiven || Helpers.todayISO();
        const dueDate = loan.dueDate || Helpers.todayISO();
        const msPerYear = 365.25 * 24 * 3600 * 1000;
        const years = Math.max(0.25, (new Date(dueDate) - new Date(dateGiven)) / msPerYear);

        let interest = 0;
        if (loan.interestType === 'compound') {
          const freqN = { monthly: 12, quarterly: 4, 'half-yearly': 2, yearly: 1 };
          const n = freqN[loan.compoundFrequency] || 12;
          const r = rate / 100;
          interest = principal * Math.pow(1 + r / n, n * years) - principal;
        } else {
          interest = (principal * rate * years) / 100;
        }

        const total = principal + Math.max(0, interest);
        const paid = Number(loan.amountPaid) || 0;
        const outstanding = Math.max(0, total - paid);

        if (outstanding > 0) loanPrincipals.push(outstanding);
        if (rate > 0) loanRates.push(rate);
        if (years > 0) loanTenureYears.push(Math.ceil(years));
      });

      const principals = trackerPrincipals.length ? trackerPrincipals : loanPrincipals;
      const rates = trackerRates.length ? trackerRates : loanRates;
      const tenures = trackerTenureYears.length ? trackerTenureYears : loanTenureYears;

      if (!principals.length && !rates.length && !tenures.length) return null;

      const principal = Math.max(10000, Math.min(10000000, Math.round((median(principals) || 500000) / 10000) * 10000));
      const rate = Math.max(1, Math.min(30, parseFloat((median(rates) || 8.5).toFixed(1))));
      const tenure = Math.max(1, Math.min(30, Math.ceil(median(tenures) || 5)));

      return {
        principal,
        rate,
        tenure,
      };
    } catch (e) {
      console.error('Error loading default calculator values:', e);
      return null;
    }
  }

  function getUserEmiSnapshot() {
    const profile = Storage.get('user_profile', {}) || {};
    const bills = Storage.get('bills', []) || [];
    const monthKey = Helpers.currentMonthStr();
    const today = Helpers.todayISO();
    const ccItems = getTrackerItems('creditCard');
    const plItems = getTrackerItems('personalLoan');
    const allItems = [...ccItems, ...plItems];
    const activeItems = allItems.filter(item => !isPaidItem(item));
    const totalOutstanding = activeItems.reduce((sum, item) => sum + parseMoneyValue(item.outstanding || 0), 0);
    const monthlyEmiDue = activeItems.reduce((sum, item) => {
      if (hasInstallmentSchedule(item)) {
        const inst = getInstallmentForMonth(item, monthKey);
        return sum + (inst && inst.paymentState !== 'paid' ? parseMoneyValue(inst.emiAmount) : 0);
      }
      return sum + (String(item.dueDate || '').slice(0, 7) === monthKey ? parseMoneyValue(item.emiAmount || 0) : 0);
    }, 0);

    const overdueCount = activeItems.filter(item => isOverdueItem(item)).length;
    const dueSoonCount = activeItems.filter(item => isDueSoonItem(item)).length;
    const monthBillsTotal = bills
      .filter(bill => !bill.paid && String(bill.due || '').slice(0, 7) === monthKey)
      .reduce((sum, bill) => sum + parseMoneyValue(bill.amount || 0), 0);
    const overdueBills = bills.filter(bill => !bill.paid && String(bill.due || '') < today).length;

    const annualIncome = parseMoneyValue(profile.annualIncome || 0);
    const monthlyIncome = annualIncome > 0 ? annualIncome / 12 : 0;
    const totalMonthlyObligation = monthlyEmiDue + monthBillsTotal;
    const emiLoadRatio = monthlyIncome > 0 ? (monthlyEmiDue / monthlyIncome) * 100 : 0;
    const totalLoadRatio = monthlyIncome > 0 ? (totalMonthlyObligation / monthlyIncome) * 100 : 0;

    let loadBand = 'Healthy load';
    if (emiLoadRatio >= 40) loadBand = 'High EMI pressure';
    else if (emiLoadRatio >= 25) loadBand = 'Watch your EMI load';

    let summaryText = `You currently have <strong>${activeItems.length}</strong> active EMI account${activeItems.length === 1 ? '' : 's'} with <strong>${Helpers.formatINR(Math.round(totalOutstanding))}</strong> outstanding.`;
    if (monthlyIncome > 0) {
      summaryText += ` This month your EMI load is <strong>${Helpers.formatINR(Math.round(monthlyEmiDue))}</strong>, about <strong>${Math.round(emiLoadRatio)}%</strong> of monthly income.`;
      if (monthBillsTotal > 0) {
        summaryText += ` Including unpaid bills, your total committed outflow is <strong>${Helpers.formatINR(Math.round(totalMonthlyObligation))}</strong> (${Math.round(totalLoadRatio)}% of income).`;
      }
    } else {
      summaryText += ' Add annual income in your profile to see a more realistic affordability view and improvement guidance.';
    }

    const improvements = [];
    if (!monthlyIncome) {
      improvements.push({
        icon: '🧾',
        title: 'Complete your income profile',
        text: 'Add annual income in My Profile so EMI guidance can show whether your current monthly burden is comfortable or risky.'
      });
    }
    if (overdueCount + overdueBills > 0) {
      improvements.push({
        icon: '🚨',
        title: 'Clear overdue items first',
        text: `You have ${overdueCount + overdueBills} overdue commitment${overdueCount + overdueBills === 1 ? '' : 's'}. Closing overdue EMI or bill items first will improve cash-flow stability fastest.`
      });
    }
    if (monthlyIncome > 0 && totalLoadRatio >= 50) {
      improvements.push({
        icon: '📉',
        title: 'Reduce fixed monthly pressure',
        text: `Your EMI + bill commitments are around ${Math.round(totalLoadRatio)}% of monthly income. Avoid taking new EMIs and consider prepaying the highest-interest account.`
      });
    } else if (monthlyIncome > 0 && emiLoadRatio >= 25) {
      improvements.push({
        icon: '⚖️',
        title: 'Keep EMI load controlled',
        text: `Your EMI share is ${Math.round(emiLoadRatio)}% of monthly income. Try to keep it under 25-30% for more room for savings and emergencies.`
      });
    }
    if (dueSoonCount > 0) {
      improvements.push({
        icon: '⏰',
        title: 'Plan for upcoming dues',
        text: `${dueSoonCount} EMI installment${dueSoonCount === 1 ? '' : 's'} is due within 7 days. Keeping money parked in advance will prevent rollover and penalty charges.`
      });
    }
    if (!improvements.length) {
      improvements.push({
        icon: '✅',
        title: 'Your EMI view looks stable',
        text: 'Current saved data does not show heavy pressure. Keep tracking bills and update income whenever it changes so this view stays realistic.'
      });
    }

    return {
      hasIncome: monthlyIncome > 0,
      monthlyIncome,
      monthlyEmiDue,
      activeEmiCount: activeItems.length,
      totalOutstanding,
      emiLoadRatio,
      totalLoadRatio,
      overdueCount,
      dueSoonCount,
      loadBand,
      summaryText,
      improvements,
    };
  }

  return { render, _setInstallmentPaid: setInstallmentPaid };
})();
