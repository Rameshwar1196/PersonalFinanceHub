/**
 * SIP Calculator Module
 */
const SipModule = (() => {
  const SIP_TRACKER_KEY = 'sip_tracker_funds';
  let growthChart = null;

  function render() {
    const container = document.getElementById('module-container');
    
    // Load real user data or use defaults
    const defaultValues = getDefaultCalculatorValues();
    const monthlyValue = defaultValues ? defaultValues.monthly.toString() : '5000';
    const rateValue = defaultValues ? defaultValues.rate.toString() : '12';
    const tenureValue = defaultValues ? defaultValues.tenure.toString() : '10';
    
    container.innerHTML = `
      <div class="section-header">
        <h2 class="section-title">📈 SIP Calculator</h2>
      </div>

      <div class="two-col">
        <!-- Input Panel -->
        <div>
          <div class="card" style="margin-bottom:16px;">
            <div class="card-title" style="margin-bottom:20px;">SIP Details</div>

            <div class="form-group">
              <label class="form-label">Monthly Investment (₹)</label>
              <input type="range" id="sip-monthly" min="500" max="200000" step="500" value="${monthlyValue}" />
              <div style="display:flex;justify-content:space-between;margin-top:4px;">
                <span style="font-size:12px;color:var(--clr-text-muted);">₹500</span>
                <span id="sip-monthly-display" style="font-size:15px;font-weight:700;color:var(--clr-primary);">₹5,000</span>
                <span style="font-size:12px;color:var(--clr-text-muted);">₹2L</span>
              </div>
            </div>

            <div class="form-group" style="margin-top:20px;">
              <label class="form-label">Expected Annual Return (%)</label>
              <input type="range" id="sip-rate" min="1" max="30" step="0.5" value="${rateValue}" />
              <div style="display:flex;justify-content:space-between;margin-top:4px;">
                <span style="font-size:12px;color:var(--clr-text-muted);">1%</span>
                <span id="sip-rate-display" style="font-size:15px;font-weight:700;color:var(--clr-primary);">12%</span>
                <span style="font-size:12px;color:var(--clr-text-muted);">30%</span>
              </div>
            </div>

            <div class="form-group" style="margin-top:20px;">
              <label class="form-label">Investment Duration (Years)</label>
              <input type="range" id="sip-tenure" min="1" max="40" step="1" value="${tenureValue}" />
              <div style="display:flex;justify-content:space-between;margin-top:4px;">
                <span style="font-size:12px;color:var(--clr-text-muted);">1 yr</span>
                <span id="sip-tenure-display" style="font-size:15px;font-weight:700;color:var(--clr-primary);">10 yrs</span>
                <span style="font-size:12px;color:var(--clr-text-muted);">40 yrs</span>
              </div>
            </div>

            <div class="form-group" style="margin-top:20px;">
              <label class="form-label">Goal Corpus (Optional ₹)</label>
              <input type="number" id="sip-goal-target" class="form-control" min="0" step="1000" placeholder="e.g. 5000000" />
            </div>
          </div>

          <!-- Results -->
          <div class="result-box" id="sip-result">
            <div class="result-grid">
              <div class="result-item">
                <div class="result-label">Invested Amount</div>
                <div class="result-value" id="sip-invested">—</div>
              </div>
              <div class="result-item">
                <div class="result-label">Estimated Returns</div>
                <div class="result-value" id="sip-returns">—</div>
              </div>
              <div class="result-item">
                <div class="result-label">Total Value</div>
                <div class="result-value" id="sip-total">—</div>
              </div>
              <div class="result-item">
                <div class="result-label">Wealth Gained</div>
                <div class="result-value" id="sip-multiplier">—</div>
              </div>
            </div>
            <div id="sip-goal-suggestion" style="margin-top:12px;font-size:13px;color:var(--clr-text-muted);"></div>
          </div>
        </div>

        <!-- Chart -->
        <div class="card">
          <div class="card-title">Wealth Growth Over Time</div>
          <div class="chart-container" style="height:320px;">
            <canvas id="sip-growth-chart"></canvas>
          </div>
          <div class="divider"></div>
          <div class="card-title">Power of Compounding</div>
          <div id="sip-insight" style="font-size:14px; color:var(--clr-text-muted); margin-top:8px; line-height:1.6;"></div>
        </div>
      </div>

      <div class="section-header" id="sip-tracker-header" style="margin-top:24px;">
        <h3 class="section-title">Mutual Funds & SIP Tracker</h3>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button class="btn btn-primary btn-sm" id="sip-tracker-add">+ Add Fund</button>
          <button class="btn btn-outline btn-sm" id="sip-download-template">Template</button>
          <button class="btn btn-outline btn-sm" id="sip-export-tracker">Export</button>
          <label class="btn btn-outline btn-sm" for="sip-import-file" style="cursor:pointer;">Import</label>
          <input type="file" id="sip-import-file" accept=".xlsx,.xls,.csv" style="display:none;" />
        </div>
      </div>

      <div id="sip-tracker-summary" class="stats-grid" style="margin-bottom:16px;"></div>

      <div class="card" style="margin-bottom:16px;">
        <div class="card-title" style="margin-bottom:10px;">Suggested Next Step</div>
        <div id="sip-extra-suggestions" style="font-size:14px;color:var(--clr-text-muted);line-height:1.6;"></div>
      </div>

      <div class="card">
        <div class="section-header" style="margin-bottom:12px;">
          <span class="card-title" style="font-size:15px;">Tracked Mutual Funds</span>
          <select id="sip-tracker-filter" class="form-control" style="max-width:180px;padding:6px 12px;">
            <option value="all">All</option>
            <option value="due">SIP Due / Overdue</option>
            <option value="upcoming">Due in 7 Days</option>
          </select>
        </div>
        <div id="sip-tracker-list"></div>
      </div>

      <div id="sip-fund-modal" class="modal-overlay" style="display:none;">
        <div class="modal">
          <div class="modal-header">
            <h3 class="modal-title" id="sip-fund-modal-title">Add Mutual Fund</h3>
            <button class="modal-close" id="sip-fund-modal-close">✕</button>
          </div>

          <div class="form-group">
            <label class="form-label">Fund Name</label>
            <input type="text" id="sip-fund-name" class="form-control" placeholder="e.g. UTI Nifty 50 Index Fund" />
          </div>

          <div class="form-row">
            <div class="form-group">
              <label class="form-label">AMC</label>
              <input type="text" id="sip-fund-amc" class="form-control" placeholder="e.g. UTI" />
            </div>
            <div class="form-group">
              <label class="form-label">Category</label>
              <select id="sip-fund-category" class="form-control">
                <option value="equity">Equity</option>
                <option value="index">Index</option>
                <option value="hybrid">Hybrid</option>
                <option value="debt">Debt</option>
                <option value="elss">ELSS</option>
                <option value="other">Other</option>
              </select>
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label class="form-label">Monthly SIP (₹)</label>
              <input type="number" id="sip-fund-monthly" class="form-control" min="0" step="100" placeholder="0" />
            </div>
            <div class="form-group">
              <label class="form-label">Current Value (₹)</label>
              <input type="number" id="sip-fund-current" class="form-control" min="0" step="1" placeholder="0" />
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label class="form-label">Invested Amount (₹)</label>
              <input type="number" id="sip-fund-invested" class="form-control" min="0" step="1" placeholder="0" />
            </div>
            <div class="form-group">
              <label class="form-label">Next SIP Date</label>
              <input type="date" id="sip-fund-next-date" class="form-control" min="1000-01-01" max="9999-12-31" />
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label class="form-label">Goal Name (Optional)</label>
              <input type="text" id="sip-fund-goal" class="form-control" placeholder="e.g. Child Education" />
            </div>
            <div class="form-group">
              <label class="form-label">Goal Target (₹ Optional)</label>
              <input type="number" id="sip-fund-goal-target" class="form-control" min="0" step="1000" placeholder="0" />
            </div>
          </div>

          <div style="display:flex;gap:12px;justify-content:flex-end;margin-top:8px;">
            <button class="btn btn-outline" id="sip-fund-cancel">Cancel</button>
            <button class="btn btn-primary" id="sip-fund-save" data-edit-id="">Save Fund</button>
          </div>
        </div>
      </div>

      <div id="sip-contrib-modal" class="modal-overlay" style="display:none;">
        <div class="modal">
          <div class="modal-header">
            <h3 class="modal-title">Add Manual Contribution</h3>
            <button class="modal-close" id="sip-contrib-close">✕</button>
          </div>
          <div class="form-group">
            <label class="form-label">Amount (₹)</label>
            <input type="number" id="sip-contrib-amount" class="form-control" min="1" step="1" placeholder="0" />
            <input type="hidden" id="sip-contrib-id" />
          </div>
          <div style="display:flex;gap:12px;justify-content:flex-end;margin-top:8px;">
            <button class="btn btn-outline" id="sip-contrib-cancel">Cancel</button>
            <button class="btn btn-success" id="sip-contrib-save">Add</button>
          </div>
        </div>
      </div>
    `;

    bindSliders();
    bindTrackerEvents();
    const sipTrackerHeader = document.getElementById('sip-tracker-header');
    if (sipTrackerHeader) {
      Helpers.makeCollapsible(sipTrackerHeader, {
        key: 'sip_tracker',
        title: sipTrackerHeader.querySelector('.section-title'),
      });
    }
    Helpers.enforceDateInput('sip-fund-next-date');
    calculate();
    renderTracker();
  }

  function bindSliders() {
    ['sip-monthly','sip-rate','sip-tenure','sip-goal-target'].forEach(id => {
      document.getElementById(id).addEventListener('input', () => {
        updateDisplays();
        calculate();
      });
    });
    updateDisplays();
  }

  function bindTrackerEvents() {
    document.getElementById('sip-tracker-add')?.addEventListener('click', () => openFundModal());
    document.getElementById('sip-download-template')?.addEventListener('click', downloadTrackerTemplate);
    document.getElementById('sip-export-tracker')?.addEventListener('click', exportTracker);
    document.getElementById('sip-import-file')?.addEventListener('change', event => importTrackerFile(event.target.files?.[0], event.target));
    document.getElementById('sip-tracker-filter')?.addEventListener('change', renderTracker);
    document.getElementById('sip-fund-modal-close')?.addEventListener('click', closeFundModal);
    document.getElementById('sip-fund-cancel')?.addEventListener('click', closeFundModal);
    document.getElementById('sip-fund-save')?.addEventListener('click', saveFund);
    document.getElementById('sip-contrib-close')?.addEventListener('click', closeContributionModal);
    document.getElementById('sip-contrib-cancel')?.addEventListener('click', closeContributionModal);
    document.getElementById('sip-contrib-save')?.addEventListener('click', saveContribution);
  }

  function updateDisplays() {
    const m = parseFloat(document.getElementById('sip-monthly').value);
    const r = parseFloat(document.getElementById('sip-rate').value);
    const t = parseFloat(document.getElementById('sip-tenure').value);
    document.getElementById('sip-monthly-display').textContent = Helpers.formatINR(m);
    document.getElementById('sip-rate-display').textContent    = r.toFixed(1) + '%';
    document.getElementById('sip-tenure-display').textContent  = t + (t === 1 ? ' yr' : ' yrs');
  }

  function calculate() {
    const monthly   = parseFloat(document.getElementById('sip-monthly').value);
    const annRate   = parseFloat(document.getElementById('sip-rate').value);
    const years     = parseFloat(document.getElementById('sip-tenure').value);
    const goalTarget = Math.max(0, parseFloat(document.getElementById('sip-goal-target')?.value || '0') || 0);
    const monthRate = annRate / 12 / 100;
    const n         = years * 12;

    const futureValue = monthly * (((Math.pow(1 + monthRate, n) - 1) / monthRate) * (1 + monthRate));
    const invested    = monthly * n;
    const returns     = futureValue - invested;
    const multiplier  = (futureValue / invested).toFixed(2);

    document.getElementById('sip-invested').textContent   = Helpers.formatINR(Math.round(invested));
    document.getElementById('sip-returns').textContent    = Helpers.formatINR(Math.round(returns));
    document.getElementById('sip-total').textContent      = Helpers.formatINR(Math.round(futureValue));
    document.getElementById('sip-multiplier').textContent = multiplier + 'x';

    const goalEl = document.getElementById('sip-goal-suggestion');
    if (goalEl) {
      if (goalTarget > 0) {
        const requiredSip = monthRate > 0
          ? goalTarget / ((((Math.pow(1 + monthRate, n) - 1) / monthRate) * (1 + monthRate)))
          : goalTarget / n;
        const diff = requiredSip - monthly;
        goalEl.innerHTML = diff <= 0
          ? `Goal check: Current SIP can target <strong>${Helpers.formatINR(Math.round(goalTarget))}</strong> in ${years} years.`
          : `To target <strong>${Helpers.formatINR(Math.round(goalTarget))}</strong> in ${years} years, SIP should be about <strong>${Helpers.formatINR(Math.ceil(requiredSip))}/month</strong> (increase by ${Helpers.formatINR(Math.ceil(diff))}).`;
      } else {
        goalEl.textContent = 'Tip: add a Goal Corpus to get required SIP suggestion.';
      }
    }

    renderGrowthChart(monthly, monthRate, years);
    renderInsight(monthly, invested, futureValue, years, monthRate, n);
  }

  function renderGrowthChart(monthly, monthRate, years) {
    const ctx = document.getElementById('sip-growth-chart');
    if (!ctx) return;
    if (growthChart) { growthChart.destroy(); growthChart = null; }

    const labels = [];
    const investedData = [];
    const valueData    = [];

    for (let yr = 1; yr <= years; yr++) {
      const n  = yr * 12;
      const fv = monthly * (((Math.pow(1 + monthRate, n) - 1) / monthRate) * (1 + monthRate));
      labels.push(yr + 'yr');
      investedData.push(Math.round(monthly * n));
      valueData.push(Math.round(fv));
    }

    growthChart = new Chart(ctx, {
      type: 'line',
      data: {
        labels,
        datasets: [
          {
            label: 'Invested',
            data: investedData,
            borderColor: '#94a3b8',
            backgroundColor: 'rgba(148,163,184,.15)',
            fill: true,
            tension: .4,
            borderWidth: 2,
            pointRadius: 3,
          },
          {
            label: 'Total Value',
            data: valueData,
            borderColor: '#4f46e5',
            backgroundColor: 'rgba(79,70,229,.15)',
            fill: true,
            tension: .4,
            borderWidth: 2,
            pointRadius: 3,
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'top' },
          tooltip: { callbacks: { label: ctx => ' ' + Helpers.formatINR(ctx.raw) } }
        },
        scales: {
          y: { ticks: { callback: v => v >= 10000000 ? '₹' + (v/10000000).toFixed(1) + 'Cr' : v >= 100000 ? '₹' + (v/100000).toFixed(1) + 'L' : '₹' + (v/1000).toFixed(0) + 'k' } }
        }
      }
    });
  }

  function renderInsight(monthly, invested, futureValue, years, monthRate, n) {
    const el = document.getElementById('sip-insight');
    if (!el) return;
    const gain = futureValue - invested;
    const stepUpValue = calculateStepUpSipValue(monthly, monthRate, n, 0.1);
    const stepUpGain = stepUpValue - futureValue;
    el.innerHTML = `
      By investing just <strong>${Helpers.formatINR(monthly)}/month</strong> for <strong>${years} years</strong>,
      you earn <strong>${Helpers.formatINR(Math.round(gain))}</strong> purely through compounding —
      which is <strong>${Math.round((gain/invested)*100)}%</strong> more than what you put in.
      <br/><br/>
      A <strong>10% annual step-up SIP</strong> can grow this to <strong>${Helpers.formatINR(Math.round(stepUpValue))}</strong>
      (about ${Helpers.formatINR(Math.round(stepUpGain))} extra).
      <br/><br/>
      <em>Start early and step-up yearly for significantly better long-term wealth.</em>
    `;
  }

  function calculateStepUpSipValue(baseMonthly, monthRate, months, annualStepUp) {
    let corpus = 0;
    for (let m = 1; m <= months; m++) {
      const yearIndex = Math.floor((m - 1) / 12);
      const monthly = baseMonthly * Math.pow(1 + annualStepUp, yearIndex);
      corpus = corpus * (1 + monthRate) + monthly;
    }
    return corpus;
  }

  function getFunds() {
    return Storage.get(SIP_TRACKER_KEY, []);
  }

  function saveFunds(items) {
    Storage.set(SIP_TRACKER_KEY, items);
  }

  function downloadTrackerTemplate() {
    if (typeof XLSX === 'undefined') {
      Helpers.toast('Excel library is not loaded.', 'error');
      return;
    }

    const rows = [{
      'Fund Name': 'UTI Nifty 50 Index Fund',
      AMC: 'UTI',
      Category: 'index',
      'Monthly SIP': 5000,
      'Invested Amount': 120000,
      'Current Value': 142500,
      'Next SIP Date': Helpers.todayISO(),
      'Goal Name': 'Retirement',
      'Goal Target': 5000000,
    }];

    const workbook = XLSX.utils.book_new();
    const sheet = XLSX.utils.json_to_sheet(rows);
    XLSX.utils.book_append_sheet(workbook, sheet, 'SIP Tracker');
    XLSX.writeFile(workbook, 'sip-tracker-template.xlsx');
  }

  function exportTracker() {
    if (typeof XLSX === 'undefined') {
      Helpers.toast('Excel library is not loaded.', 'error');
      return;
    }

    const rows = getFunds().map(fund => ({
      'Fund Name': fund.name,
      AMC: fund.amc,
      Category: fund.category,
      'Monthly SIP': fund.monthlySip,
      'Invested Amount': fund.investedAmount,
      'Current Value': fund.currentValue,
      'Next SIP Date': fund.nextSipDate || '',
      Status: getDueStatus(fund.nextSipDate),
      'Goal Name': fund.goalName || '',
      'Goal Target': fund.goalTarget || 0,
      'Last SIP Paid At': fund.lastSipPaidAt || '',
    }));

    const workbook = XLSX.utils.book_new();
    const sheet = XLSX.utils.json_to_sheet(rows);
    XLSX.utils.book_append_sheet(workbook, sheet, 'SIP Tracker');
    XLSX.writeFile(workbook, 'sip-tracker.xlsx');
  }

  async function importTrackerFile(file, inputEl) {
    if (!file) return;
    if (typeof XLSX === 'undefined') {
      Helpers.toast('Excel library is not loaded.', 'error');
      if (inputEl) inputEl.value = '';
      return;
    }

    try {
      const buffer = await file.arrayBuffer();
      const workbook = XLSX.read(buffer, { type: 'array', cellDates: true });
      const sheet = workbook.Sheets[workbook.SheetNames[0]];
      const rows = XLSX.utils.sheet_to_json(sheet, { defval: '', raw: false });
      const imported = rows.map(normalizeImportedFund).filter(Boolean);
      if (!imported.length) {
        Helpers.toast('No valid SIP tracker rows found in file.', 'warning');
        if (inputEl) inputEl.value = '';
        return;
      }

      const merged = mergeImportedFunds(getFunds(), imported);
      saveFunds(merged.items);
      renderTracker();
      const updatedMsg = merged.updatedCount ? `, ${merged.updatedCount} updated` : '';
      Helpers.toast(`${merged.addedCount} funds imported${updatedMsg}.`, 'success');
    } catch {
      Helpers.toast('Could not read the SIP import file.', 'error');
    }

    if (inputEl) inputEl.value = '';
  }

  function normalizeImportedFund(row) {
    const fields = Object.entries(row).reduce((acc, [key, value]) => {
      acc[String(key).toLowerCase().replace(/[^a-z0-9]+/g, '')] = value;
      return acc;
    }, {});

    const name = String(getField(fields, ['fundname', 'name', 'scheme']) || '').trim();
    const amc = String(getField(fields, ['amc', 'fundhouse', 'provider']) || '').trim();
    const category = String(getField(fields, ['category', 'type']) || 'other').toLowerCase();
    const monthlySip = parseAmount(getField(fields, ['monthlysip', 'sip', 'sipamount']));
    const investedAmount = parseAmount(getField(fields, ['investedamount', 'invested', 'cost']));
    const currentValue = parseAmount(getField(fields, ['currentvalue', 'value', 'marketvalue']));
    const nextSipDateRaw = getField(fields, ['nextsipdate', 'nextdate', 'sipdate', 'date']);
    const nextSipDate = coerceDate(nextSipDateRaw);
    const goalName = String(getField(fields, ['goalname', 'goal']) || '').trim();
    const goalTarget = parseAmount(getField(fields, ['goaltarget', 'target', 'goalamount']));

    if (!name || !amc || monthlySip <= 0) return null;

    return {
      id: Helpers.uid(),
      name,
      amc,
      category,
      monthlySip,
      currentValue,
      investedAmount,
      nextSipDate,
      goalName,
      goalTarget,
      lastSipPaidAt: '',
      createdAt: Helpers.todayISO(),
    };
  }

  function mergeImportedFunds(existingFunds, importedFunds) {
    const merged = Array.isArray(existingFunds) ? [...existingFunds] : [];
    let addedCount = 0;
    let updatedCount = 0;

    importedFunds.forEach(incoming => {
      const key = getFundKey(incoming);
      const idx = merged.findIndex(item => getFundKey(item) === key);
      if (idx < 0) {
        merged.unshift(incoming);
        addedCount += 1;
        return;
      }

      const current = merged[idx];
      merged[idx] = {
        ...current,
        ...incoming,
        id: current.id,
        lastSipPaidAt: current.lastSipPaidAt || incoming.lastSipPaidAt || '',
      };
      updatedCount += 1;
    });

    return { items: merged, addedCount, updatedCount };
  }

  function getFundKey(fund) {
    return [String(fund?.name || '').trim().toLowerCase(), String(fund?.amc || '').trim().toLowerCase()].join('|');
  }

  function getField(map, aliases) {
    for (const alias of aliases) {
      if (map[alias] !== undefined && map[alias] !== null && map[alias] !== '') {
        return map[alias];
      }
    }
    return '';
  }

  function parseAmount(value) {
    if (value === null || value === undefined || value === '') return 0;
    if (typeof value === 'number') return value;
    const parsed = parseFloat(String(value).replace(/[^0-9.-]/g, ''));
    return Number.isFinite(parsed) ? Math.max(0, parsed) : 0;
  }

  function coerceDate(value) {
    if (!value) return '';
    const raw = String(value).trim();
    if (Helpers.isValidISODate(raw)) return raw;
    const date = new Date(raw);
    if (Number.isNaN(date.getTime())) return '';
    return date.toISOString().split('T')[0];
  }

  function renderTracker() {
    renderTrackerSummary();
    renderTrackerSuggestions();
    renderTrackerList();
  }

  function renderTrackerSummary() {
    const el = document.getElementById('sip-tracker-summary');
    if (!el) return;
    const funds = getFunds();
    const totalCurrent = funds.reduce((sum, f) => sum + (f.currentValue || 0), 0);
    const totalInvested = funds.reduce((sum, f) => sum + (f.investedAmount || 0), 0);
    const totalSip = funds.reduce((sum, f) => sum + (f.monthlySip || 0), 0);
    const dueCount = funds.filter(isDueOrOverdue).length;

    el.innerHTML = `
      <div class="stat-card primary">
        <span class="stat-icon">💼</span>
        <div class="stat-label">Funds Tracked</div>
        <div class="stat-value">${funds.length}</div>
      </div>
      <div class="stat-card success">
        <span class="stat-icon">📈</span>
        <div class="stat-label">Current Value</div>
        <div class="stat-value">${Helpers.formatINR(Math.round(totalCurrent))}</div>
      </div>
      <div class="stat-card warning">
        <span class="stat-icon">💰</span>
        <div class="stat-label">Total Monthly SIP</div>
        <div class="stat-value">${Helpers.formatINR(Math.round(totalSip))}</div>
      </div>
      <div class="stat-card ${dueCount > 0 ? 'danger' : 'success'}">
        <span class="stat-icon">⏰</span>
        <div class="stat-label">SIP Due / Overdue</div>
        <div class="stat-value">${dueCount}</div>
      </div>
    `;
  }

  function renderTrackerSuggestions() {
    const el = document.getElementById('sip-extra-suggestions');
    if (!el) return;
    const funds = getFunds();
    if (!funds.length) {
      el.textContent = 'Add your mutual funds to track SIP due dates, progress, and goal readiness.';
      return;
    }

    const datedGoals = funds.filter(f => (f.goalTarget || 0) > 0 && Helpers.isValidISODate(f.nextSipDate || ''));
    const overdue = funds.filter(f => getDueStatus(f.nextSipDate) === 'overdue');
    const highGap = funds
      .filter(f => (f.goalTarget || 0) > 0)
      .map(f => ({ name: f.name, gap: Math.max(0, (f.goalTarget || 0) - (f.currentValue || 0)) }))
      .sort((a, b) => b.gap - a.gap)[0];

    const lines = [];
    if (overdue.length) lines.push(`You have ${overdue.length} SIP(s) overdue. Mark them paid to keep compounding on schedule.`);
    if (datedGoals.length) lines.push(`${datedGoals.length} fund goal(s) have target amounts. Consider yearly step-up of 10% for faster achievement.`);
    if (highGap && highGap.gap > 0) lines.push(`${highGap.name}: remaining goal gap is ${Helpers.formatINR(Math.round(highGap.gap))}.`);
    if (!lines.length) lines.push('Your SIP tracker looks healthy. Keep monthly discipline and review every quarter.');
    el.innerHTML = lines.map(line => `<div style="margin-bottom:6px;">• ${escapeHtml(line)}</div>`).join('');
  }

  function renderTrackerList() {
    const el = document.getElementById('sip-tracker-list');
    if (!el) return;
    const filter = document.getElementById('sip-tracker-filter')?.value || 'all';
    let funds = getFunds();
    if (filter === 'due') funds = funds.filter(isDueOrOverdue);
    if (filter === 'upcoming') funds = funds.filter(isDueSoon);
    funds.sort((a, b) => (a.nextSipDate || '').localeCompare(b.nextSipDate || ''));

    if (!funds.length) {
      el.innerHTML = '<div class="empty-state"><span class="empty-state-icon">📈</span><p class="empty-state-text">No mutual funds tracked yet.</p></div>';
      return;
    }

    el.innerHTML = `
      <div class="table-wrapper">
        <table class="data-table">
          <thead>
            <tr>
              <th>Fund</th>
              <th>SIP</th>
              <th>Invested</th>
              <th>Current</th>
              <th>Goal</th>
              <th>Next SIP</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            ${funds.map(f => renderFundRow(f)).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  function renderFundRow(fund) {
    const status = getDueStatus(fund.nextSipDate);
    const badge = status === 'overdue'
      ? '<span class="badge badge-danger">Overdue</span>'
      : status === 'due-soon'
        ? '<span class="badge badge-warning">Due Soon</span>'
        : status === 'upcoming'
          ? '<span class="badge badge-info">Upcoming</span>'
          : '<span class="badge">No Date</span>';
    const goalText = fund.goalTarget
      ? `${Helpers.formatINR(Math.round(fund.goalTarget))}`
      : '-';
    return `
      <tr>
        <td>
          <strong>${escapeHtml(fund.name)}</strong>
          <div style="font-size:12px;color:var(--clr-text-muted);">${escapeHtml(fund.amc || '')} • ${escapeHtml((fund.category || '').toUpperCase())}</div>
        </td>
        <td>${Helpers.formatINR(Math.round(fund.monthlySip || 0))}</td>
        <td>${Helpers.formatINR(Math.round(fund.investedAmount || 0))}</td>
        <td>${Helpers.formatINR(Math.round(fund.currentValue || 0))}</td>
        <td>${goalText}</td>
        <td>${fund.nextSipDate ? Helpers.formatDate(fund.nextSipDate) : '-'}</td>
        <td>${badge}</td>
        <td style="white-space:nowrap;">
          <button class="btn btn-sm btn-success" onclick="SipModule._markPaid('${fund.id}')">✓ SIP Paid</button>
          <button class="btn btn-sm btn-outline" style="margin-left:4px;" onclick="SipModule._addContribution('${fund.id}')">+ Add</button>
          <button class="btn btn-sm btn-outline" style="margin-left:4px;" onclick="SipModule._editFund('${fund.id}')">✏️</button>
          <button class="btn btn-sm btn-danger" style="margin-left:4px;" onclick="SipModule._deleteFund('${fund.id}')">🗑</button>
        </td>
      </tr>
    `;
  }

  function openFundModal(fund = null) {
    document.getElementById('sip-fund-modal-title').textContent = fund ? 'Edit Mutual Fund' : 'Add Mutual Fund';
    document.getElementById('sip-fund-name').value = fund?.name || '';
    document.getElementById('sip-fund-amc').value = fund?.amc || '';
    document.getElementById('sip-fund-category').value = fund?.category || 'equity';
    document.getElementById('sip-fund-monthly').value = fund?.monthlySip || 0;
    document.getElementById('sip-fund-current').value = fund?.currentValue || 0;
    document.getElementById('sip-fund-invested').value = fund?.investedAmount || 0;
    document.getElementById('sip-fund-next-date').value = fund?.nextSipDate || Helpers.todayISO();
    document.getElementById('sip-fund-goal').value = fund?.goalName || '';
    document.getElementById('sip-fund-goal-target').value = fund?.goalTarget || 0;
    document.getElementById('sip-fund-save').dataset.editId = fund?.id || '';
    document.getElementById('sip-fund-modal').style.display = 'flex';
  }

  function closeFundModal() {
    const modal = document.getElementById('sip-fund-modal');
    if (modal) modal.style.display = 'none';
  }

  function saveFund() {
    const name = (document.getElementById('sip-fund-name')?.value || '').trim();
    const amc = (document.getElementById('sip-fund-amc')?.value || '').trim();
    const category = document.getElementById('sip-fund-category')?.value || 'equity';
    const monthlySip = Math.max(0, parseFloat(document.getElementById('sip-fund-monthly')?.value || '0') || 0);
    const currentValue = Math.max(0, parseFloat(document.getElementById('sip-fund-current')?.value || '0') || 0);
    const investedAmount = Math.max(0, parseFloat(document.getElementById('sip-fund-invested')?.value || '0') || 0);
    const nextSipDate = document.getElementById('sip-fund-next-date')?.value || '';
    const goalName = (document.getElementById('sip-fund-goal')?.value || '').trim();
    const goalTarget = Math.max(0, parseFloat(document.getElementById('sip-fund-goal-target')?.value || '0') || 0);
    const editId = document.getElementById('sip-fund-save')?.dataset.editId || '';

    if (!name || !amc || monthlySip <= 0) {
      Helpers.toast('Please fill fund name, AMC, and monthly SIP.', 'error');
      return;
    }

    if (nextSipDate && !Helpers.isValidISODate(nextSipDate)) {
      Helpers.toast('Enter a valid SIP date. Year must be exactly 4 digits.', 'error');
      return;
    }

    let funds = getFunds();
    if (editId) {
      funds = funds.map(f => f.id === editId ? {
        ...f,
        name,
        amc,
        category,
        monthlySip,
        currentValue,
        investedAmount,
        nextSipDate,
        goalName,
        goalTarget,
      } : f);
      Helpers.toast('Fund updated.', 'success');
    } else {
      funds.unshift({
        id: Helpers.uid(),
        name,
        amc,
        category,
        monthlySip,
        currentValue,
        investedAmount,
        nextSipDate,
        goalName,
        goalTarget,
        lastSipPaidAt: '',
        createdAt: Helpers.todayISO(),
      });
      Helpers.toast('Fund added to tracker.', 'success');
    }

    saveFunds(funds);
    closeFundModal();
    renderTracker();
    if (!editId && monthlySip > 0 && typeof ExpensesModule !== 'undefined' && typeof ExpensesModule.logAutoExpense === 'function') {
      const expenseDate = nextSipDate && Helpers.isValidISODate(nextSipDate) ? nextSipDate : Helpers.todayISO();
      ExpensesModule.logAutoExpense(`${name} – SIP`, monthlySip, 'investment', expenseDate);
    }
  }

  function openContributionModal(id) {
    document.getElementById('sip-contrib-id').value = id;
    document.getElementById('sip-contrib-amount').value = '';
    document.getElementById('sip-contrib-modal').style.display = 'flex';
  }

  function closeContributionModal() {
    const modal = document.getElementById('sip-contrib-modal');
    if (modal) modal.style.display = 'none';
  }

  function saveContribution() {
    const id = document.getElementById('sip-contrib-id')?.value || '';
    const amount = Math.max(0, parseFloat(document.getElementById('sip-contrib-amount')?.value || '0') || 0);
    if (!amount) {
      Helpers.toast('Enter a valid contribution amount.', 'error');
      return;
    }

    let contributionDesc = 'SIP Contribution';
    let contributionDate = Helpers.todayISO();
    const funds = getFunds().map(f => {
      if (f.id !== id) return f;
      contributionDesc = `${f.name || 'SIP Fund'} – SIP Contribution`;
      contributionDate = f.nextSipDate && Helpers.isValidISODate(f.nextSipDate) ? f.nextSipDate : Helpers.todayISO();
      return {
        ...f,
        investedAmount: (f.investedAmount || 0) + amount,
        currentValue: (f.currentValue || 0) + amount,
      };
    });
    saveFunds(funds);
    if (amount > 0 && typeof ExpensesModule !== 'undefined' && typeof ExpensesModule.logAutoExpense === 'function') {
      ExpensesModule.logAutoExpense(contributionDesc, amount, 'investment', contributionDate);
    }
    closeContributionModal();
    Helpers.toast('Contribution added.', 'success');
    renderTracker();
  }

  function markSipPaid(id) {
    let paidAmount = 0;
    let paidDesc = '';
    let paidDate = Helpers.todayISO();
    const funds = getFunds().map(f => {
      if (f.id !== id) return f;
      const currentDate = f.nextSipDate && Helpers.isValidISODate(f.nextSipDate) ? f.nextSipDate : Helpers.todayISO();
      paidAmount = f.monthlySip || 0;
      paidDesc = `${f.name || 'SIP Fund'} – SIP Payment`;
      paidDate = currentDate;
      return {
        ...f,
        investedAmount: (f.investedAmount || 0) + (f.monthlySip || 0),
        currentValue: (f.currentValue || 0) + (f.monthlySip || 0),
        nextSipDate: bumpMonths(currentDate, 1),
        lastSipPaidAt: Helpers.todayISO(),
      };
    });
    saveFunds(funds);
    if (paidAmount > 0 && typeof ExpensesModule !== 'undefined' && typeof ExpensesModule.logAutoExpense === 'function') {
      ExpensesModule.logAutoExpense(paidDesc, paidAmount, 'investment', paidDate);
    }
    Helpers.toast('SIP marked paid and next date scheduled.', 'success');
    renderTracker();
  }

  function deleteFund(id) {
    const fund = getFunds().find(x => x.id === id);
    if (!fund) return;
    if (!confirm('Delete this SIP fund?')) return;
    RecycleBinService?.trashRecord?.('sip', fund, {
      title: fund.name,
      subtitle: `${fund.amc || ''} • ${Helpers.formatINR(fund.monthlySip || 0)}`,
    });
    saveFunds(getFunds().filter(f => f.id !== id));
    Helpers.toast('Fund moved to recycle bin.', 'warning');
    renderTracker();
  }

  function bumpMonths(dateStr, months) {
    const d = new Date(dateStr + 'T00:00:00');
    d.setMonth(d.getMonth() + months);
    return d.toISOString().split('T')[0];
  }

  function getDueStatus(dateStr) {
    if (!dateStr || !Helpers.isValidISODate(dateStr)) return 'none';
    const today = Helpers.todayISO();
    if (dateStr < today) return 'overdue';
    const diff = Math.ceil((new Date(dateStr + 'T00:00:00') - new Date(today + 'T00:00:00')) / 86400000);
    if (diff <= 7) return 'due-soon';
    return 'upcoming';
  }

  function isDueOrOverdue(fund) {
    const status = getDueStatus(fund.nextSipDate);
    return status === 'overdue' || status === 'due-soon';
  }

  function isDueSoon(fund) {
    return getDueStatus(fund.nextSipDate) === 'due-soon';
  }

  function escapeHtml(value) {
    return String(value || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // Load real user data for calculator defaults
  function getDefaultCalculatorValues() {
    try {
      const funds = getFunds();
      if (funds.length === 0) return null;
      
      // Extract numerical values from SIP tracker
      const monthlySips = funds
        .map(f => parseFloat(f.monthlySip || 0))
        .filter(v => v > 0);
      
      const expectedReturns = funds
        .map(f => {
          if (!f.investedAmount || !f.currentValue || f.investedAmount === 0) return 0;
          // Estimate return rate from current value vs invested
          const totalReturn = (f.currentValue - f.investedAmount) / f.investedAmount;
          return totalReturn * 100;
        })
        .filter(v => v > 0);
      
      // Use median for more representative defaults
      const median = arr => {
        if (arr.length === 0) return 0;
        const sorted = [...arr].sort((a, b) => a - b);
        if (sorted.length % 2 === 0) {
          return (sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2;
        }
        return sorted[Math.floor(sorted.length / 2)];
      };
      
      const medianMonthly = median(monthlySips) || 5000;
      const medianReturn = median(expectedReturns) || 12;
      const medianTenure = 10; // Default tenure since we can't easily calculate from tracker
      
      return {
        monthly: Math.round(medianMonthly / 500) * 500, // Round to nearest 500
        rate: parseFloat(medianReturn.toFixed(1)),
        tenure: medianTenure
      };
    } catch (e) {
      console.error('Error loading default SIP calculator values:', e);
      return null;
    }
  }

  return {
    render,
    _editFund: id => {
      const fund = getFunds().find(x => x.id === id);
      if (fund) openFundModal(fund);
    },
    _deleteFund: deleteFund,
    _markPaid: markSipPaid,
    _addContribution: openContributionModal,
  };
})();
