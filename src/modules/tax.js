/**
 * Income Tax Estimator Module — India FY 2024-25
 * Covers both Old and New Regime
 */
const TaxModule = (() => {
  // New Regime FY 2024-25 slabs
  const NEW_SLABS = [
    { limit: 300000,  rate: 0 },
    { limit: 600000,  rate: 5 },
    { limit: 900000,  rate: 10 },
    { limit: 1200000, rate: 15 },
    { limit: 1500000, rate: 20 },
    { limit: Infinity,rate: 30 },
  ];

  // Old Regime slabs (general, age < 60)
  const OLD_SLABS = [
    { limit: 250000,  rate: 0 },
    { limit: 500000,  rate: 5 },
    { limit: 1000000, rate: 20 },
    { limit: Infinity,rate: 30 },
  ];

  function computeTax(income, slabs) {
    let tax = 0;
    let prev = 0;
    for (const slab of slabs) {
      if (income <= prev) break;
      const taxable = Math.min(income, slab.limit) - prev;
      tax += (taxable * slab.rate) / 100;
      prev = slab.limit;
    }
    return tax;
  }

  function render() {
    const container = document.getElementById('module-container');
    container.innerHTML = `
      <div class="section-header">
        <h2 class="section-title">🧾 Tax Estimator</h2>
        <span class="badge badge-info">India FY 2024-25</span>
      </div>

      <div class="two-col">
        <!-- Input Panel -->
        <div class="card">
          <div class="card-title" style="margin-bottom:20px;">Income Details</div>

          <div class="form-group">
            <label class="form-label">Gross Annual Income (₹)</label>
            <input type="number" id="tax-income" class="form-control" placeholder="e.g. 1200000" min="0" />
          </div>

          <div class="form-group">
            <label class="form-label">Tax Regime</label>
            <div style="display:flex;gap:12px;">
              <label style="display:flex;align-items:center;gap:6px;cursor:pointer;font-size:14px;">
                <input type="radio" name="tax-regime" value="new" checked /> New Regime (default)
              </label>
              <label style="display:flex;align-items:center;gap:6px;cursor:pointer;font-size:14px;">
                <input type="radio" name="tax-regime" value="old" /> Old Regime
              </label>
            </div>
          </div>

          <div id="old-regime-deductions" style="display:none;">
            <div class="divider"></div>
            <div class="card-title" style="color:var(--clr-text);font-size:14px;margin-bottom:12px;">Old Regime Deductions</div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label">80C (PF, LIC, ELSS…)</label>
                <input type="number" id="tax-80c" class="form-control" placeholder="Max ₹1,50,000" max="150000" min="0" />
              </div>
              <div class="form-group">
                <label class="form-label">80D (Medical Insurance)</label>
                <input type="number" id="tax-80d" class="form-control" placeholder="Max ₹25,000" max="25000" min="0" />
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label">HRA Exemption</label>
                <input type="number" id="tax-hra" class="form-control" placeholder="₹0" min="0" />
              </div>
              <div class="form-group">
                <label class="form-label">Standard Deduction</label>
                <input type="number" id="tax-std" class="form-control" placeholder="₹50,000" value="50000" min="0" />
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label">Home Loan Interest (Sec 24)</label>
                <input type="number" id="tax-hl" class="form-control" placeholder="Max ₹2,00,000" max="200000" min="0" />
              </div>
              <div class="form-group">
                <label class="form-label">NPS (80CCD(1B))</label>
                <input type="number" id="tax-nps" class="form-control" placeholder="Max ₹50,000" max="50000" min="0" />
              </div>
            </div>
          </div>

          <button class="btn btn-primary" style="margin-top:20px;width:100%;" id="tax-calculate-btn">Calculate Tax</button>
        </div>

        <!-- Results -->
        <div>
          <div id="tax-results" class="card" style="margin-bottom:20px;">
            <div class="empty-state">
              <span class="empty-state-icon">🧾</span>
              <p class="empty-state-text">Enter your income to see tax estimate</p>
            </div>
          </div>

          <div class="card" id="tax-comparison-card" style="display:none;">
            <div class="card-title">Regime Comparison</div>
            <div class="chart-container" style="height:200px;">
              <canvas id="tax-compare-chart"></canvas>
            </div>
          </div>
        </div>
      </div>
    `;

    document.querySelectorAll('input[name="tax-regime"]').forEach(radio => {
      radio.addEventListener('change', () => {
        const isOld = document.querySelector('input[name="tax-regime"]:checked').value === 'old';
        document.getElementById('old-regime-deductions').style.display = isOld ? 'block' : 'none';
      });
    });

    document.getElementById('tax-calculate-btn').addEventListener('click', calculate);
  }

  let compareChart = null;

  function calculate() {
    const gross  = parseFloat(document.getElementById('tax-income').value) || 0;
    const regime = document.querySelector('input[name="tax-regime"]:checked').value;

    if (gross <= 0) {
      Helpers.toast('Please enter a valid income.', 'error');
      return;
    }

    let taxableNew = Math.max(0, gross - 75000); // ₹75k standard deduction in new regime
    let taxNew = computeTax(taxableNew, NEW_SLABS);
    // Rebate 87A for new regime (income ≤ 7L → no tax)
    if (gross <= 700000) taxNew = 0;

    let deductions = 0;
    const d80c  = Math.min(parseFloat(document.getElementById('tax-80c')?.value) || 0, 150000);
    const d80d  = Math.min(parseFloat(document.getElementById('tax-80d')?.value) || 0, 25000);
    const dHRA  = parseFloat(document.getElementById('tax-hra')?.value)  || 0;
    const dStd  = parseFloat(document.getElementById('tax-std')?.value)  || 50000;
    const dHL   = Math.min(parseFloat(document.getElementById('tax-hl')?.value)  || 0, 200000);
    const dNPS  = Math.min(parseFloat(document.getElementById('tax-nps')?.value) || 0, 50000);

    if (regime === 'old') {
      deductions = d80c + d80d + dHRA + dStd + dHL + dNPS;
    }

    let taxableOld = Math.max(0, gross - deductions);
    let taxOld = computeTax(taxableOld, OLD_SLABS);
    // Rebate 87A old regime (income ≤ 5L → no tax)
    if (taxableOld <= 500000) taxOld = 0;

    const activeTax      = regime === 'new' ? taxNew : taxOld;
    const surcharge      = activeTax > 5000000 ? activeTax * 0.10 : activeTax > 1000000 ? activeTax * 0.15 : 0; // simplified
    const cess           = (activeTax + surcharge) * 0.04;
    const totalTax       = activeTax + surcharge + cess;
    const effectiveRate  = gross > 0 ? ((totalTax / gross) * 100).toFixed(1) : 0;
    const afterTaxMonthly = (gross - totalTax) / 12;

    const resultsEl = document.getElementById('tax-results');
    resultsEl.innerHTML = `
      <div class="result-box" style="margin:0;">
        <div class="result-grid">
          <div class="result-item">
            <div class="result-label">Total Tax (${regime === 'new' ? 'New' : 'Old'} Regime)</div>
            <div class="result-value">${Helpers.formatINR(Math.round(totalTax))}</div>
          </div>
          <div class="result-item">
            <div class="result-label">Effective Rate</div>
            <div class="result-value">${effectiveRate}%</div>
          </div>
          <div class="result-item">
            <div class="result-label">Monthly Take-Home</div>
            <div class="result-value">${Helpers.formatINR(Math.round(afterTaxMonthly))}</div>
          </div>
          <div class="result-item">
            <div class="result-label">Deductions Claimed</div>
            <div class="result-value">${Helpers.formatINR(deductions)}</div>
          </div>
        </div>
      </div>
      <div style="margin-top:16px;font-size:13px;color:rgba(255,255,255,.8);line-height:1.6;">
        ℹ️ Includes 4% Health & Education Cess. Simplified estimate — consult a CA for precise computation.
        ${taxNew < taxOld ? '<br/>✅ <strong>New Regime is better</strong> for you by ' + Helpers.formatINR(Math.round(taxOld-taxNew)) + '.' : taxOld < taxNew ? '<br/>✅ <strong>Old Regime is better</strong> for you by ' + Helpers.formatINR(Math.round(taxNew-taxOld)) + '.' : '<br/>Both regimes result in similar tax.'}
      </div>
    `;

    // Show comparison
    document.getElementById('tax-comparison-card').style.display = 'block';
    renderCompareChart(taxNew, taxOld);
  }

  function renderCompareChart(taxNew, taxOld) {
    const ctx = document.getElementById('tax-compare-chart');
    if (!ctx) return;
    if (compareChart) { compareChart.destroy(); compareChart = null; }

    compareChart = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: ['New Regime', 'Old Regime'],
        datasets: [{
          data: [Math.round(taxNew), Math.round(taxOld)],
          backgroundColor: ['rgba(79,70,229,.8)', 'rgba(239,68,68,.8)'],
          borderRadius: 6,
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: { callbacks: { label: ctx => ' Tax: ' + Helpers.formatINR(ctx.raw) } }
        },
        scales: { y: { ticks: { callback: v => '₹' + (v/1000) + 'k' } } }
      }
    });
  }

  return { render };
})();
