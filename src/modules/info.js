/**
 * Project Structure and Information Module
 */
const InfoModule = (() => {
  function render() {
    const container = document.getElementById('module-container');
    container.innerHTML = `
      <div class="section-header">
        <h2 class="section-title">🧭 Project Structure & Information</h2>
        <span class="badge badge-primary">Version 1.0</span>
      </div>

      <div class="two-col" style="margin-bottom:20px;">
        <div class="card">
          <div class="card-title">Project Vision</div>
          <p style="font-size:14px;color:var(--clr-text-muted);line-height:1.7;">
            Personal Finance Hub is a local-first finance dashboard to track expenses,
            plan monthly budgets, estimate taxes, and monitor savings goals in one place.
            It is designed as a portfolio-ready foundation that can scale to a full fintech product.
          </p>
        </div>
        <div class="card">
          <div class="card-title">Current Stack</div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <span class="chip">HTML5</span>
            <span class="chip">CSS3</span>
            <span class="chip">Vanilla JavaScript</span>
            <span class="chip">Chart.js</span>
            <span class="chip">LocalStorage</span>
          </div>
          <div class="divider"></div>
          <p style="font-size:13px;color:var(--clr-text-muted);line-height:1.6;">
            No build tools required. Run directly with live-server for fast iteration.
          </p>
        </div>
      </div>

      <div class="card" style="margin-bottom:20px;">
        <div class="section-header" style="margin-bottom:10px;">
          <span class="section-title" style="font-size:16px;">📁 Folder Structure</span>
        </div>
        <div style="background:#0f172a;color:#e2e8f0;border-radius:12px;padding:16px;font-family:Consolas, 'Courier New', monospace;font-size:13px;line-height:1.7;overflow:auto;">
PersonalFinanceHub/
  index.html
  package.json
  src/
    app.js
    modules/
      dashboard.js
      expenses.js
      budget.js
      emi.js
      sip.js
      tax.js
      savings.js
      bills.js
      info.js
      architecture.js
    styles/
      main.css
      components.css
    utils/
      storage.js
      helpers.js
        </div>
      </div>

      <div class="two-col">
        <div class="card">
          <div class="section-header" style="margin-bottom:10px;">
            <span class="section-title" style="font-size:16px;">✅ Version 1 Features</span>
          </div>
          <div style="display:grid;gap:8px;">
            <span class="chip">Expense Tracker</span>
            <span class="chip">Monthly Budget Planner</span>
            <span class="chip">EMI Calculator</span>
            <span class="chip">SIP Calculator</span>
            <span class="chip">Tax Estimator (India)</span>
            <span class="chip">Savings Goal Tracker</span>
            <span class="chip">Bill Reminder Dashboard</span>
            <span class="chip">Charts and Monthly Summaries</span>
          </div>
        </div>

        <div class="card">
          <div class="section-header" style="margin-bottom:10px;">
            <span class="section-title" style="font-size:16px;">🚀 Suggested Version 2</span>
          </div>
          <div style="display:grid;gap:8px;">
            <span class="chip">Recurring Expense Automation</span>
            <span class="chip">Category Analytics & Trends</span>
            <span class="chip">PDF/CSV Export</span>
            <span class="chip">Offline-first Sync</span>
            <span class="chip">Family Shared Budget</span>
            <span class="chip">Smart Spending Insights</span>
          </div>
          <div class="divider"></div>
          <p style="font-size:13px;color:var(--clr-text-muted);line-height:1.6;">
            Recommended future stack: React + TypeScript (frontend), Node.js/TypeScript or Go (backend), PostgreSQL (database).
          </p>
        </div>
      </div>

      <div class="section-header" id="info-architecture-header" style="margin-top:24px;">
        <h3 class="section-title">🏗️ Architecture</h3>
      </div>
      <div id="info-architecture-body"></div>
    `;

    ArchitectureModule.render(document.getElementById('info-architecture-body'));

    const archHeader = document.getElementById('info-architecture-header');
    Helpers.makeCollapsible(archHeader, {
      key: 'info_architecture',
      title: archHeader.querySelector('.section-title'),
    });
  }

  return { render };
})();
