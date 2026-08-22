/**
 * Dashboard Module — Home screen with summaries and charts
 */
const DashboardModule = (() => {
  let trendChart = null;
  let catChart   = null;
  let statementMonth = Helpers.currentMonthStr();
  let quoteTimerId = null;
  let quoteIndex = 0;

  const DASHBOARD_QUOTES = [
    { text: 'Build habits that let your money grow patiently over years, not days.', author: 'Warren Buffett mindset', color: 'indigo' },
    { text: 'If you save first and spend second, planning becomes much easier.', author: 'Saving principle', color: 'emerald' },
    { text: 'Compounding rewards consistency more than intensity.', author: 'Long-term investing principle', color: 'cyan' },
    { text: 'A simple plan followed regularly beats a perfect plan ignored.', author: 'Execution principle', color: 'amber' },
    { text: 'Risk is often highest when decisions are made in a hurry.', author: 'Warren Buffett mindset', color: 'rose' },
    { text: 'Small monthly investments can become major future security.', author: 'Investment discipline', color: 'purple' },
    { text: 'Budgeting gives every rupee a job before the month begins.', author: 'Planning principle', color: 'teal' },
    { text: 'Cash buffer first, then growth. Stability enables better investing.', author: 'Financial resilience principle', color: 'blue' },
  ];

  function render() {
    stopQuoteRotation();
    const container = document.getElementById('module-container');
    container.innerHTML = `
      <div class="dashboard-page">
        <div class="dashboard-shell">
          <div class="card dashboard-hero">
            <div class="dashboard-hero-layout">
              <div class="dashboard-hero-copy">
                <div class="dashboard-hero-kicker">Financial Command Center</div>
                <h2 class="dashboard-hero-title" id="dash-month-label"></h2>
                <div id="dash-hero-focus" class="dashboard-hero-focus">Loading your cashflow outlook...</div>
                <div id="dash-hero-chips" class="dashboard-hero-chips"></div>
              </div>
              <div class="dashboard-hero-actions">
                <div class="dashboard-statement-card">
                  <div class="dashboard-statement-field">
                    <label for="dash-statement-month" class="dashboard-statement-label">Statement Month</label>
                    <input id="dash-statement-month" type="month" class="form-control dashboard-statement-input" value="${statementMonth}" />
                  </div>
                  <button id="dash-download-statement" class="btn btn-outline dashboard-statement-btn" type="button">Excel</button>
                  <button id="dash-download-statement-pdf" class="btn btn-outline dashboard-statement-btn" type="button">PDF</button>
                </div>
              </div>
              <div class="dashboard-hero-metrics">
                <div class="dashboard-hero-metric">
                  <div class="dashboard-hero-metric-label">Spent This Month</div>
                  <div id="dash-total-spent" class="dashboard-hero-metric-value"></div>
                </div>
                <div class="dashboard-hero-metric">
                  <div class="dashboard-hero-metric-label">Scheduled Net</div>
                  <div id="dash-hero-net" class="dashboard-hero-metric-value"></div>
                </div>
                <div class="dashboard-hero-metric">
                  <div class="dashboard-hero-metric-label">Due In 7 Days</div>
                  <div id="dash-hero-upcoming" class="dashboard-hero-metric-value is-small"></div>
                </div>
                <div class="dashboard-hero-metric">
                  <div class="dashboard-hero-metric-label">Health Score</div>
                  <div id="dash-hero-health" class="dashboard-hero-metric-value"></div>
                </div>
              </div>
            </div>

            <!-- Rotating quote strip -->
            <div class="dashboard-quote-strip" id="dash-quote-strip" title="Money wisdom">
              <span class="dashboard-quote-mark">&#10077;</span>
              <div class="dashboard-quote-viewport" id="dash-quote-viewport"></div>
            </div>
          </div>

          <div class="dashboard-content">
          <div class="stats-grid dashboard-stats-grid" id="dash-stats"></div>

          <div class="two-col dashboard-row">
            <div class="card dashboard-panel">
              <div class="section-header"><span class="section-title dashboard-panel-title">Today & Next 7 Days</span></div>
              <div id="dash-today-summary" class="dashboard-mini-grid"></div>
              <div id="dash-today-board"></div>
            </div>
            <div class="card dashboard-panel">
              <div class="section-header"><span class="section-title dashboard-panel-title">Financial Health Score</span></div>
              <div id="dash-health"></div>
            </div>
          </div>

          <div class="two-col dashboard-row">
            <div class="card dashboard-panel">
              <div class="section-header"><span class="section-title dashboard-panel-title">Monthly Cashflow Outlook</span></div>
              <div id="dash-cashflow"></div>
            </div>
            <div class="card dashboard-panel">
              <div class="card-title">6-Month Expense Trend</div>
              <div class="chart-container dashboard-chart-container">
                <canvas id="dash-trend-chart"></canvas>
              </div>
            </div>
          </div>

          <div class="two-col dashboard-row">
            <div class="card dashboard-panel">
              <div class="card-title">Spending by Category (This Month)</div>
              <div class="chart-container dashboard-chart-container">
                <canvas id="dash-cat-chart"></canvas>
              </div>
            </div>
            <div class="card dashboard-panel">
              <div class="section-header"><span class="section-title dashboard-panel-title">Smart Insights</span></div>
              <div id="dash-insights" class="dashboard-insights"></div>
            </div>
          </div>

          <div class="card dashboard-panel">
            <div class="section-header"><span class="section-title dashboard-panel-title">Recent Transactions</span></div>
            <div id="dash-recent"></div>
          </div>
          </div>
        </div>
      </div>
    `;

    bindActions();
    initQuoteScroller();
    refreshDashboard();
  }

  function bindActions() {
    document.getElementById('dash-statement-month')?.addEventListener('change', event => {
      statementMonth = event.target.value || Helpers.currentMonthStr();
    });

    document.getElementById('dash-download-statement')?.addEventListener('click', downloadMonthlyStatement);
    document.getElementById('dash-download-statement-pdf')?.addEventListener('click', downloadMonthlyStatementPdf);
  }

  function initQuoteScroller() {
    const viewport = document.getElementById('dash-quote-viewport');
    if (!viewport || !DASHBOARD_QUOTES.length) return;

    // Create static quote display (not scrolling)
    viewport.innerHTML = `
      <div class="dashboard-quote-text" id="dash-quote-text"></div>
      <div class="dashboard-quote-author" id="dash-quote-author"></div>
    `;

    quoteIndex = 0;
    renderQuote();
    startQuoteRotation();
  }

  function startQuoteRotation() {
    stopQuoteRotation();
    quoteTimerId = window.setInterval(() => {
      quoteIndex = (quoteIndex + 1) % DASHBOARD_QUOTES.length;
      renderQuote();
    }, 240000); // 4 minutes per quote
  }

  function stopQuoteRotation() {
    if (quoteTimerId) {
      window.clearInterval(quoteTimerId);
      quoteTimerId = null;
    }
  }

  function renderQuote() {
    const textEl = document.getElementById('dash-quote-text');
    const authorEl = document.getElementById('dash-quote-author');
    const stripEl = document.getElementById('dash-quote-strip');
    if (!textEl || !authorEl || !stripEl) return;

    const quote = DASHBOARD_QUOTES[quoteIndex] || DASHBOARD_QUOTES[0];
    const colorClass = `dashboard-quote-${quote.color}`;

    textEl.textContent = quote.text;
    authorEl.textContent = quote.author;

    stripEl.className = `dashboard-quote-strip ${colorClass}`;
  }


  function refreshDashboard() {
    const month = Helpers.currentMonthStr();
    const monthLabel = new Date(month + '-01').toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
    const { start, end } = Helpers.getMonthRange(month);

    const allExpenses = ExpensesModule.getExpenses();
    const monthExp = allExpenses.filter(e => e.date >= start && e.date <= end);
    const totalSpent = monthExp.reduce((sum, item) => sum + safeNumber(item.amount), 0);
    const prevRange = Helpers.getMonthRange(getPreviousMonthStr(month));
    const prevMonthExp = allExpenses.filter(e => e.date >= prevRange.start && e.date <= prevRange.end);
    const prevTotalSpent = prevMonthExp.reduce((sum, item) => sum + safeNumber(item.amount), 0);
    const savings = SavingsModule.getTotalSaved();
    const goals = SavingsModule.getGoals();

    const rawBills = getBills();
    const rawSipFunds = getSipFunds();
    const rawInvestments = getInvestments();
    const rawLoans = getLoans();
    const rawEmis = getEmiItems();

    const today = Helpers.todayISO();
    const overdueManualBills = rawBills.filter(item => {
      const dueDate = item.dueDate || item.due;
      return !item.paid && !!dueDate && dueDate < today;
    }).length;
    const overdueEmiItems = rawEmis.reduce((sum, item) => {
      if (Array.isArray(item.installments) && item.installments.length) {
        return sum + item.installments.filter(inst => {
          const state = inst.paymentState || 'unpaid';
          return state !== 'paid' && !!inst.dueDate && inst.dueDate < today;
        }).length;
      }
      const state = item.paymentState || 'unpaid';
      return sum + (state !== 'paid' && !!item.dueDate && item.dueDate < today ? 1 : 0);
    }, 0);
    const billOverdue = overdueManualBills + overdueEmiItems;
    const pendingBills = rawBills
      .filter(item => !item.paid)
      .reduce((sum, item) => sum + safeNumber(item.amount), 0);
    const investments = typeof InvestmentsModule !== 'undefined' && InvestmentsModule.getSummary
      ? InvestmentsModule.getSummary()
      : { total: 0, licCount: 0, termCount: 0, otherCount: 0 };
    const loans = typeof LoansModule !== 'undefined' && LoansModule.getSummary
      ? LoansModule.getSummary()
      : { totalReceivable: 0, totalPayable: 0, net: 0, givenCount: 0, takenCount: 0 };

    const todayBoard = buildTodayBoard({ bills: rawBills, sipFunds: rawSipFunds, investments: rawInvestments, loans: rawLoans, emis: rawEmis, goals });
    const cashflow = buildCashflowOutlook({ month, bills: rawBills, sipFunds: rawSipFunds, investments: rawInvestments, loans: rawLoans, emis: rawEmis });
    const health = calculateHealthScore({ savings, goals, investments, loans, todayBoard, cashflow, sipFunds: rawSipFunds, emis: rawEmis });

    document.getElementById('dash-month-label').textContent = monthLabel;
    document.getElementById('dash-total-spent').textContent = Helpers.formatINR(Math.round(totalSpent));

    renderHero(todayBoard, cashflow, health);
    renderStats({ totalSpent, savings, billOverdue, pendingBills, investments, loans, cashflow, health });
    renderTodayBoard(todayBoard);
    renderHealthCard(health);
    renderCashflow(cashflow);
    renderTrendChart(allExpenses);
    renderCategoryChart(monthExp);
    renderInsights({ totalSpent, goals, investments, loans, todayBoard, cashflow, health, prevTotalSpent, monthExp, prevMonthExp });
    renderRecent(allExpenses);
  }

  function downloadMonthlyStatement() {
    if (typeof XLSX === 'undefined') {
      Helpers.toast('Statement export is unavailable because XLSX is not loaded.', 'error');
      return;
    }

    const month = statementMonth || Helpers.currentMonthStr();
    const statement = buildStatementSnapshot(month);
    const previousMonth = getPreviousMonthStr(month);
    const previousStatement = buildStatementSnapshot(previousMonth);
    const workbook = XLSX.utils.book_new();

    workbook.Props = {
      Title: `Personal Finance Hub Statement ${month}`,
      Subject: 'Monthly finance statement export',
      Author: 'Personal Finance Hub',
      Company: 'Aras Corporation',
      CreatedDate: new Date(),
    };

    XLSX.utils.book_append_sheet(workbook, buildExcelOverviewSheet(month, statement, previousStatement), 'Overview');
    XLSX.utils.book_append_sheet(workbook, buildExcelTableSheet('Summary', month, statement.summaryRows), 'Summary');
    XLSX.utils.book_append_sheet(workbook, buildExcelTableSheet('Expenses', month, statement.expenseRows), 'Expenses');
    XLSX.utils.book_append_sheet(workbook, buildExcelTableSheet('Bills', month, statement.billRows), 'Bills');
    XLSX.utils.book_append_sheet(workbook, buildExcelTableSheet('Investments', month, statement.investmentRows), 'Investments');
    XLSX.utils.book_append_sheet(workbook, buildExcelTableSheet('Loans', month, statement.loanRows), 'Loans');
    XLSX.utils.book_append_sheet(workbook, buildExcelTableSheet('Savings Goals', month, statement.savingsRows), 'Savings');
    XLSX.utils.book_append_sheet(workbook, buildExcelTableSheet('EMIs', month, statement.emiRows), 'EMIs');

    applyExcelWorkbookThemes(workbook);
    XLSX.writeFile(workbook, `finance-statement-${month}.xlsx`, { bookType: 'xlsx', compression: true, cellStyles: true });
    Helpers.toast('Professional Excel statement downloaded.', 'success');
  }

  function buildExcelOverviewSheet(month, statement, previousStatement) {
    const monthLabel = new Date(month + '-01').toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
    const summaryLookup = Object.fromEntries((statement.summaryRows || []).map(row => [row.Metric, row.Value]));
    const comparisons = buildPdfMonthComparisons(summaryLookup, previousStatement.summaryRows || [], month, getPreviousMonthStr(month));
    const scorecards = buildPdfExecutiveScorecards(summaryLookup);
    const categoryBreakdown = getPdfExpenseCategoryBreakdown(statement.expenseRows || []);
    const actionPlan = buildPdfActionPlan(summaryLookup);

    const rows = [
      ['Personal Finance Hub Monthly Statement'],
      [`Month: ${monthLabel}`],
      [`Generated On: ${new Date().toLocaleString('en-IN')}`],
      [],
      ['Executive Summary'],
      ['Metric', 'Value', 'Notes'],
      ...(statement.summaryRows || []).map(row => [row.Metric, row.Value, row.Notes]),
      [],
      ['Scorecards'],
      ['Area', 'Score', 'Hint'],
      ...scorecards.map(item => [item.label, item.score, item.hint]),
      [],
      [`Month Comparison (${comparisons.previousMonth} -> ${comparisons.currentMonth})`],
      ['Metric', 'Delta %', 'Direction'],
      ...comparisons.items.map(item => [item.label, round2(item.delta), item.delta >= 0 ? 'Up' : 'Down']),
      [],
      ['Top Expense Categories'],
      ['Category', 'Amount', 'Share %'],
      ...(categoryBreakdown.length ? categoryBreakdown.map(item => [item.category, round2(item.amount), round2(item.share)]) : [['No categories', '', '']]),
      [],
      ['Next-Month Action Plan'],
      ['Priority', 'Action'],
      ...actionPlan.map((item, index) => [index + 1, item]),
    ];

    const worksheet = XLSX.utils.aoa_to_sheet(rows);
    worksheet['!merges'] = [
      XLSX.utils.decode_range('A1:C1'),
      XLSX.utils.decode_range('A2:C2'),
      XLSX.utils.decode_range('A3:C3'),
      XLSX.utils.decode_range('A5:C5'),
      XLSX.utils.decode_range(`A${9 + statement.summaryRows.length}:C${9 + statement.summaryRows.length}`),
      XLSX.utils.decode_range(`A${13 + statement.summaryRows.length + scorecards.length}:C${13 + statement.summaryRows.length + scorecards.length}`),
      XLSX.utils.decode_range(`A${17 + statement.summaryRows.length + scorecards.length + comparisons.items.length}:C${17 + statement.summaryRows.length + scorecards.length + comparisons.items.length}`),
      XLSX.utils.decode_range(`A${21 + statement.summaryRows.length + scorecards.length + comparisons.items.length + Math.max(categoryBreakdown.length, 1)}:C${21 + statement.summaryRows.length + scorecards.length + comparisons.items.length + Math.max(categoryBreakdown.length, 1)}`),
    ];
    worksheet['!cols'] = [
      { wch: 28 },
      { wch: 18 },
      { wch: 56 },
    ];

    applyExcelNumberFormat(worksheet, 'B', 7, 6 + (statement.summaryRows || []).length, '#,##0.00');
    applyExcelNumberFormat(worksheet, 'B', 11 + (statement.summaryRows || []).length, 10 + (statement.summaryRows || []).length + scorecards.length, '0');
    applyExcelNumberFormat(worksheet, 'B', 15 + (statement.summaryRows || []).length + scorecards.length, 14 + (statement.summaryRows || []).length + scorecards.length + comparisons.items.length, '0.00');
    applyExcelNumberFormat(worksheet, 'B', 19 + (statement.summaryRows || []).length + scorecards.length + comparisons.items.length, 18 + (statement.summaryRows || []).length + scorecards.length + comparisons.items.length + Math.max(categoryBreakdown.length, 1), '#,##0.00');
    applyExcelNumberFormat(worksheet, 'C', 19 + (statement.summaryRows || []).length + scorecards.length + comparisons.items.length, 18 + (statement.summaryRows || []).length + scorecards.length + comparisons.items.length + Math.max(categoryBreakdown.length, 1), '0.00');

    styleExcelOverviewSheet(worksheet, statement, scorecards, comparisons, categoryBreakdown, actionPlan);

    return worksheet;
  }

  function buildExcelTableSheet(title, month, rows) {
    const monthLabel = new Date(month + '-01').toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
    const safeRows = Array.isArray(rows) && rows.length ? rows : [{ Info: 'No records available' }];
    const headers = Object.keys(safeRows[0]);
    const body = safeRows.map(row => headers.map(header => row[header]));
    const numericColumns = getExcelNumericColumns(headers, safeRows);
    const hasTotals = numericColumns.length > 0 && !isPdfNoDataRows(safeRows);
    const worksheetRows = [
      [`${title} Statement`],
      [`Month: ${monthLabel}`],
      [`Generated On: ${new Date().toLocaleString('en-IN')}`],
      [],
      headers,
      ...body,
    ];

    if (hasTotals) {
      worksheetRows.push([]);
      worksheetRows.push(headers.map((header, index) => (index === 0 ? 'Total' : '')));
    }

    const worksheet = XLSX.utils.aoa_to_sheet(worksheetRows);
    const lastColumnLetter = XLSX.utils.encode_col(Math.max(0, headers.length - 1));
    worksheet['!merges'] = [
      XLSX.utils.decode_range(`A1:${lastColumnLetter}1`),
      XLSX.utils.decode_range(`A2:${lastColumnLetter}2`),
      XLSX.utils.decode_range(`A3:${lastColumnLetter}3`),
    ];
    worksheet['!cols'] = buildExcelColumnWidths(headers, safeRows);
    worksheet['!autofilter'] = { ref: `A5:${lastColumnLetter}${5 + safeRows.length}` };

    numericColumns.forEach(index => {
      const columnLetter = XLSX.utils.encode_col(index);
      applyExcelNumberFormat(worksheet, columnLetter, 6, 5 + safeRows.length, '#,##0.00');
      if (!hasTotals) return;

      const totalRow = 8 + safeRows.length;
      const dataStart = 6;
      const dataEnd = 5 + safeRows.length;
      const totalCell = `${columnLetter}${totalRow}`;
      worksheet[totalCell] = {
        t: 'n',
        f: `SUM(${columnLetter}${dataStart}:${columnLetter}${dataEnd})`,
        z: '#,##0.00',
      };
    });

    styleExcelTableSheet(worksheet, title, headers, safeRows, hasTotals);

    return worksheet;
  }

  function applyExcelWorkbookThemes(workbook) {
    const sheetNames = workbook.SheetNames || [];
    workbook.Workbook = workbook.Workbook || {};
    workbook.Workbook.Sheets = sheetNames.map(name => {
      const theme = getExcelSheetTheme(name === 'Savings' ? 'Savings Goals' : name);
      return {
        name,
        Hidden: 0,
        TabColor: { rgb: theme.accent },
      };
    });
  }

  function styleExcelOverviewSheet(worksheet, statement, scorecards, comparisons, categoryBreakdown, actionPlan) {
    const theme = getExcelSheetTheme('Overview');
    const summaryEndRow = 6 + (statement.summaryRows || []).length;
    const scoreHeadingRow = 9 + (statement.summaryRows || []).length;
    const scoreHeaderRow = scoreHeadingRow + 1;
    const scoreEndRow = scoreHeaderRow + scorecards.length;
    const comparisonHeadingRow = scoreEndRow + 2;
    const comparisonHeaderRow = comparisonHeadingRow + 1;
    const comparisonEndRow = comparisonHeaderRow + comparisons.items.length;
    const categoryHeadingRow = comparisonEndRow + 2;
    const categoryHeaderRow = categoryHeadingRow + 1;
    const categoryEndRow = categoryHeaderRow + Math.max(categoryBreakdown.length, 1);
    const actionHeadingRow = categoryEndRow + 2;
    const actionHeaderRow = actionHeadingRow + 1;
    const actionEndRow = actionHeaderRow + actionPlan.length;

    worksheet['!rows'] = buildExcelRowHeights(actionEndRow, [
      [1, 28], [2, 20], [3, 18],
      [5, 22], [scoreHeadingRow, 22], [comparisonHeadingRow, 22], [categoryHeadingRow, 22], [actionHeadingRow, 22],
      [6, 20], [scoreHeaderRow, 20], [comparisonHeaderRow, 20], [categoryHeaderRow, 20], [actionHeaderRow, 20],
    ]);

    styleExcelMergedBanner(worksheet, 'A1', theme.accent, 15, 'FFFFFF');
    styleExcelMergedBanner(worksheet, 'A2', 'DBEAFE', 10.5, theme.text);
    styleExcelMergedBanner(worksheet, 'A3', 'EFF6FF', 10, '475569');

    [5, scoreHeadingRow, comparisonHeadingRow, categoryHeadingRow, actionHeadingRow].forEach(row => {
      styleExcelSectionBand(worksheet, `A${row}`, theme.accentSoft, theme.text, 11);
    });

    [6, scoreHeaderRow, comparisonHeaderRow, categoryHeaderRow, actionHeaderRow].forEach(row => {
      styleExcelHeaderRow(worksheet, row, 3, theme.accent);
    });

    styleExcelDataRegion(worksheet, 6, summaryEndRow, 3, { stripe: true, rightAlignColumns: [2] });
    styleExcelDataRegion(worksheet, scoreHeaderRow, scoreEndRow, 3, { stripe: true, rightAlignColumns: [2] });
    styleExcelDataRegion(worksheet, comparisonHeaderRow, comparisonEndRow, 3, { stripe: true, rightAlignColumns: [2] });
    styleExcelDataRegion(worksheet, categoryHeaderRow, categoryEndRow, 3, { stripe: true, rightAlignColumns: [2, 3] });
    styleExcelDataRegion(worksheet, actionHeaderRow, actionEndRow, 3, { stripe: true, rightAlignColumns: [] });
  }

  function styleExcelTableSheet(worksheet, title, headers, rows, hasTotals) {
    const theme = getExcelSheetTheme(title);
    const columnCount = headers.length;
    const dataStartRow = 6;
    const dataEndRow = 5 + rows.length;
    const totalRow = hasTotals ? 8 + rows.length : null;

    worksheet['!rows'] = buildExcelRowHeights(totalRow || dataEndRow, [
      [1, 28], [2, 20], [3, 18], [5, 20],
      ...(totalRow ? [[totalRow, 20]] : []),
    ]);

    styleExcelMergedBanner(worksheet, 'A1', theme.accent, 15, 'FFFFFF');
    styleExcelMergedBanner(worksheet, 'A2', theme.accentSoft, 10.5, theme.text);
    styleExcelMergedBanner(worksheet, 'A3', 'F8FAFC', 10, '64748B');
    styleExcelHeaderRow(worksheet, 5, columnCount, theme.accent);
    styleExcelDataRegion(worksheet, 5, dataEndRow, columnCount, {
      stripe: true,
      rightAlignColumns: getExcelNumericColumns(headers, rows).map(index => index + 1),
    });

    if (totalRow) {
      styleExcelTotalRow(worksheet, totalRow, columnCount, theme.accentSoft, theme.text);
    }
  }

  function buildExcelColumnWidths(headers, rows) {
    return headers.map(header => {
      const contentWidth = rows.reduce((max, row) => Math.max(max, String(row[header] ?? '').length), String(header).length);
      return { wch: clamp(contentWidth + 3, 12, 34) };
    });
  }

  function getExcelNumericColumns(headers, rows) {
    return headers
      .map((header, index) => ({
        header,
        index,
        numericSamples: rows.filter(row => isFiniteNumberLike(row[header])).length,
      }))
      .filter(item => item.numericSamples > 0)
      .map(item => item.index);
  }

  function applyExcelNumberFormat(worksheet, columnLetter, startRow, endRow, format) {
    for (let row = startRow; row <= endRow; row += 1) {
      const address = `${columnLetter}${row}`;
      const cell = worksheet[address];
      if (!cell || cell.t !== 'n') continue;
      cell.z = format;
    }
  }

  function getExcelSheetTheme(title) {
    const themes = {
      Overview: { accent: '1D4ED8', accentSoft: 'DBEAFE', text: '0F172A' },
      Summary: { accent: '3454D1', accentSoft: 'E0E7FF', text: '1E1B4B' },
      Expenses: { accent: '0F9D74', accentSoft: 'D1FAE5', text: '064E3B' },
      Bills: { accent: 'EA580C', accentSoft: 'FFEDD5', text: '7C2D12' },
      Investments: { accent: '7C3AED', accentSoft: 'EDE9FE', text: '4C1D95' },
      Loans: { accent: 'DC2626', accentSoft: 'FEE2E2', text: '7F1D1D' },
      'Savings Goals': { accent: '16A34A', accentSoft: 'DCFCE7', text: '14532D' },
      EMIs: { accent: '4338CA', accentSoft: 'E0E7FF', text: '312E81' },
    };

    return themes[title] || { accent: '334155', accentSoft: 'E2E8F0', text: '0F172A' };
  }

  function buildExcelRowHeights(maxRow, customHeights) {
    const rows = Array.from({ length: Math.max(0, maxRow) }, () => ({ hpt: 18 }));
    customHeights.forEach(([row, height]) => {
      if (!rows[row - 1]) return;
      rows[row - 1] = { hpt: height };
    });
    return rows;
  }

  function styleExcelMergedBanner(worksheet, address, fillColor, fontSize, fontColor) {
    const cell = worksheet[address];
    if (!cell) return;
    cell.s = buildExcelCellStyle({
      fillColor,
      fontColor,
      fontSize,
      bold: true,
      horizontal: 'left',
      vertical: 'center',
      wrapText: true,
      borderColor: fillColor,
    });
  }

  function styleExcelSectionBand(worksheet, address, fillColor, fontColor, fontSize) {
    const cell = worksheet[address];
    if (!cell) return;
    cell.s = buildExcelCellStyle({
      fillColor,
      fontColor,
      fontSize,
      bold: true,
      horizontal: 'left',
      vertical: 'center',
      borderColor: 'CBD5E1',
    });
  }

  function styleExcelHeaderRow(worksheet, rowNumber, columnCount, fillColor) {
    for (let col = 1; col <= columnCount; col += 1) {
      const address = `${XLSX.utils.encode_col(col - 1)}${rowNumber}`;
      const cell = worksheet[address];
      if (!cell) continue;
      cell.s = buildExcelCellStyle({
        fillColor,
        fontColor: 'FFFFFF',
        fontSize: 10,
        bold: true,
        horizontal: col === 1 ? 'left' : 'center',
        vertical: 'center',
        borderColor: fillColor,
      });
    }
  }

  function styleExcelDataRegion(worksheet, headerRow, lastRow, columnCount, options = {}) {
    const stripe = options.stripe !== false;
    const rightAlignColumns = options.rightAlignColumns || [];

    for (let row = headerRow + 1; row <= lastRow; row += 1) {
      const fillColor = stripe && (row - headerRow) % 2 === 0 ? 'F8FAFC' : 'FFFFFF';
      for (let col = 1; col <= columnCount; col += 1) {
        const address = `${XLSX.utils.encode_col(col - 1)}${row}`;
        const cell = worksheet[address];
        if (!cell) continue;
        cell.s = buildExcelCellStyle({
          fillColor,
          fontColor: '1F2937',
          fontSize: 10,
          horizontal: rightAlignColumns.includes(col) ? 'right' : 'left',
          vertical: 'center',
          wrapText: true,
          borderColor: 'CBD5E1',
        });
      }
    }
  }

  function styleExcelTotalRow(worksheet, rowNumber, columnCount, fillColor, fontColor) {
    for (let col = 1; col <= columnCount; col += 1) {
      const address = `${XLSX.utils.encode_col(col - 1)}${rowNumber}`;
      const cell = worksheet[address];
      if (!cell) continue;
      cell.s = buildExcelCellStyle({
        fillColor,
        fontColor,
        fontSize: 10,
        bold: true,
        horizontal: col === 1 ? 'left' : 'right',
        vertical: 'center',
        borderColor: '94A3B8',
      });
    }
  }

  function buildExcelCellStyle({ fillColor, fontColor, fontSize, bold, horizontal, vertical, wrapText, borderColor }) {
    return {
      font: {
        name: 'Calibri',
        sz: fontSize || 10,
        bold: !!bold,
        color: { rgb: fontColor || '0F172A' },
      },
      fill: fillColor
        ? { patternType: 'solid', fgColor: { rgb: fillColor }, bgColor: { rgb: fillColor } }
        : undefined,
      alignment: {
        horizontal: horizontal || 'left',
        vertical: vertical || 'center',
        wrapText: !!wrapText,
      },
      border: {
        top: { style: 'thin', color: { rgb: borderColor || 'CBD5E1' } },
        bottom: { style: 'thin', color: { rgb: borderColor || 'CBD5E1' } },
        left: { style: 'thin', color: { rgb: borderColor || 'CBD5E1' } },
        right: { style: 'thin', color: { rgb: borderColor || 'CBD5E1' } },
      },
    };
  }

  async function downloadMonthlyStatementPdf() {
    const jsPdfNs = window.jspdf;
    if (!jsPdfNs || typeof jsPdfNs.jsPDF !== 'function') {
      Helpers.toast('PDF export library is not loaded.', 'error');
      return;
    }

    const month = statementMonth || Helpers.currentMonthStr();
    const statement = buildStatementSnapshot(month);
    const prevMonth = getPreviousMonthStr(month);
    const prevStatement = buildStatementSnapshot(prevMonth);
    const doc = new jsPdfNs.jsPDF({ orientation: 'p', unit: 'pt', format: 'a4' });
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 32;

    drawPdfReportHeader(doc, month, margin);

    const summaryLookup = Object.fromEntries((statement.summaryRows || []).map(row => [row.Metric, row.Value]));
    const scheduledNet = safeNumber(summaryLookup['Scheduled Net This Month']);
    const loansNet = safeNumber(summaryLookup['Loans Net Position']);
    const kpis = [
      { label: 'Total Expenses', value: formatPdfCurrency(Math.round(safeNumber(summaryLookup['Month Expenses']))) },
      { label: 'Pending Bills', value: formatPdfCurrency(Math.round(safeNumber(summaryLookup['Pending Bills Overall']))) },
      { label: 'Total Savings', value: formatPdfCurrency(Math.round(safeNumber(summaryLookup['Total Savings']))) },
      { label: 'Net Worth', value: formatPdfCurrency(Math.round(safeNumber(summaryLookup['Estimated Net Worth']))) },
      { label: 'Liquidity After Bills', value: formatPdfCurrency(Math.round(safeNumber(summaryLookup['Liquid After Pending Bills']))) },
      { label: 'Health Score', value: `${safeNumber(summaryLookup['Health Score'])}/100` },
      {
        label: scheduledNet >= 0 ? 'Scheduled Net (Surplus)' : 'Scheduled Net (Deficit)',
        value: `${scheduledNet >= 0 ? '+' : '-'}${formatPdfCurrency(Math.round(Math.abs(scheduledNet)))}`,
      },
      {
        label: loansNet >= 0 ? 'Loans Net (Receivable)' : 'Loans Net (Payable)',
        value: `${loansNet >= 0 ? '+' : '-'}${formatPdfCurrency(Math.round(Math.abs(loansNet)))}`,
      },
    ];

    drawPdfKpiCards(doc, kpis, margin, 112, pageWidth - margin * 2);

    const scorecards = buildPdfExecutiveScorecards(summaryLookup);
    drawPdfScorecards(doc, scorecards, margin, 272, pageWidth - margin * 2);

    const conclusion = sanitizePdfText(summaryLookup['Final Conclusion'] || 'No conclusion available for this month.');
    drawPdfInsightPanel(doc, conclusion, margin, 348, pageWidth - margin * 2);

    const comparisons = buildPdfMonthComparisons(summaryLookup, prevStatement.summaryRows || [], month, prevMonth);
    drawPdfComparisonStrip(doc, comparisons, margin, 446, pageWidth - margin * 2);

    const categoryBreakdown = getPdfExpenseCategoryBreakdown(statement.expenseRows || []);
    const totalCategoryAmount = categoryBreakdown.reduce((sum, item) => sum + safeNumber(item.amount), 0);
    const chartImage = await buildPdfExpensePieChart(categoryBreakdown, totalCategoryAmount);

    if (chartImage) {
      doc.setFontSize(11);
      doc.setTextColor(30, 41, 59);
      doc.text('Expense Category Mix (Top 5 + Others)', margin, 506);
      doc.addImage(chartImage, 'PNG', margin, 514, 250, 150);
    }

    const categoryRows = categoryBreakdown.length
      ? categoryBreakdown.map(item => ({
          Category: item.category,
          Amount: formatPdfCurrency(Math.round(item.amount)),
          Share: `${round2(item.share)}%`,
        }))
      : [{ Category: 'No expenses', Amount: '-', Share: '-' }];

    doc.autoTable({
      startY: 632,
      head: [['Top Categories', 'Amount', 'Share']],
      body: categoryRows.map(row => [sanitizePdfText(row.Category), row.Amount, row.Share]),
      margin: { left: 300, right: margin },
      theme: 'striped',
      styles: { fontSize: 9, cellPadding: 5, textColor: [31, 41, 55] },
      headStyles: { fillColor: [15, 23, 42], textColor: [255, 255, 255], fontStyle: 'bold' },
      alternateRowStyles: { fillColor: [248, 250, 252] },
    });

    const actionPlan = buildPdfActionPlan(summaryLookup);
    drawPdfActionPlan(doc, actionPlan, 300, 514, pageWidth - margin - 300, 112);

    doc.addPage();
    let cursorY = 48;
    doc.setFontSize(15);
    doc.setTextColor(15, 23, 42);
    doc.text('Detailed Financial Schedules', margin, cursorY);
    cursorY += 16;

    const sections = [
      ['Summary', statement.summaryRows],
      ['Expenses', statement.expenseRows],
      ['Bills', statement.billRows],
      ['Investments', statement.investmentRows],
      ['Loans', statement.loanRows],
      ['Savings Goals', statement.savingsRows],
      ['EMIs', statement.emiRows],
    ];

    const omittedSections = [];
    const sectionGap = 14;
    const noteGap = 10;
    const sectionHeaderOffset = 16;

    sections.forEach(([title, rows]) => {
      const compact = getPdfSectionRowsForCompactLayout(title, rows);
      if (!compact.rows.length) return;

      const requiredHeight = estimatePdfTableHeight(title, compact.rows.length) + sectionGap;
      if (cursorY + requiredHeight > pageHeight - margin - 26) {
        omittedSections.push(title);
        return;
      }

      const sectionBottom = addPdfSectionTable(doc, title, compact.rows, cursorY, margin);
      cursorY = sectionBottom + sectionGap + sectionHeaderOffset;

      if (compact.omittedCount > 0) {
        const note = `Showing ${compact.rows.length} of ${compact.totalCount} records in ${title}.`;
        if (cursorY + 10 <= pageHeight - margin - 22) {
          doc.setFontSize(7);
          doc.setTextColor(100, 116, 139);
          doc.text(note, margin + 2, cursorY);
          cursorY += noteGap;
        }
      }
    });

    if (omittedSections.length) {
      const warning = `Additional sections omitted to keep this statement within 2 pages: ${omittedSections.join(', ')}`;
      const boxY = Math.min(cursorY + 4, pageHeight - 64);
      doc.setFillColor(255, 251, 235);
      doc.setDrawColor(253, 230, 138);
      doc.roundedRect(margin, boxY, pageWidth - margin * 2, 24, 4, 4, 'FD');
      doc.setFontSize(8);
      doc.setTextColor(146, 64, 14);
      doc.text(doc.splitTextToSize(warning, pageWidth - margin * 2 - 12), margin + 6, boxY + 15);
    }

    const signature = getPdfSignatureInfo(month);
    addPdfFooters(doc, month, margin, signature);
    doc.save(`finance-statement-${month}.pdf`);
    Helpers.toast('Professional monthly PDF statement downloaded.', 'success');
  }

  function drawPdfReportHeader(doc, month, margin) {
    const pageWidth = doc.internal.pageSize.getWidth();
    doc.setFillColor(37, 99, 235);
    doc.rect(0, 0, pageWidth, 86, 'F');

    doc.setFontSize(18);
    doc.setTextColor(255, 255, 255);
    doc.text('Personal Finance Hub', margin, 34);

    doc.setFontSize(12);
    doc.setTextColor(219, 234, 254);
    doc.text('Monthly Financial Statement', margin, 54);

    doc.setFontSize(10);
    doc.text(`Month: ${month}`, margin, 70);
    doc.text(`Generated: ${new Date().toLocaleString('en-IN')}`, pageWidth - margin, 70, { align: 'right' });
  }

  function drawPdfKpiCards(doc, kpis, startX, startY, totalWidth) {
    const cols = 4;
    const gap = 10;
    const cardW = (totalWidth - gap * (cols - 1)) / cols;
    const cardH = 68;
    const palettes = [
      { bg: [239, 246, 255], border: [147, 197, 253], label: [30, 64, 175], value: [15, 23, 42] },
      { bg: [240, 253, 250], border: [94, 234, 212], label: [13, 148, 136], value: [15, 23, 42] },
      { bg: [254, 249, 195], border: [250, 204, 21], label: [133, 77, 14], value: [15, 23, 42] },
      { bg: [245, 243, 255], border: [196, 181, 253], label: [91, 33, 182], value: [15, 23, 42] },
      { bg: [255, 241, 242], border: [253, 164, 175], label: [190, 24, 93], value: [15, 23, 42] },
      { bg: [236, 253, 245], border: [110, 231, 183], label: [5, 150, 105], value: [15, 23, 42] },
    ];

    kpis.forEach((kpi, idx) => {
      const row = Math.floor(idx / cols);
      const col = idx % cols;
      const x = startX + col * (cardW + gap);
      const y = startY + row * (cardH + gap);
      const palette = palettes[idx % palettes.length];

      doc.setFillColor(...palette.bg);
      doc.setDrawColor(...palette.border);
      doc.roundedRect(x, y, cardW, cardH, 8, 8, 'FD');

      doc.setFontSize(9);
      doc.setTextColor(...palette.label);
      doc.text(sanitizePdfText(kpi.label), x + 10, y + 18);

      doc.setFontSize(12);
      doc.setTextColor(...palette.value);
      doc.text(sanitizePdfText(kpi.value), x + 10, y + 44);
    });
  }

  function drawPdfInsightPanel(doc, insight, x, y, width) {
    doc.setFillColor(238, 242, 255);
    doc.setDrawColor(165, 180, 252);
    doc.roundedRect(x, y, width, 90, 8, 8, 'FD');

    doc.setFontSize(11);
    doc.setTextColor(49, 46, 129);
    doc.text('Executive Insight', x + 10, y + 18);

    doc.setFontSize(9);
    doc.setTextColor(30, 41, 59);
    const lines = doc.splitTextToSize(sanitizePdfText(insight), width - 20);
    doc.text(lines, x + 10, y + 36);
  }

  function drawPdfScorecards(doc, cards, x, y, width) {
    const cols = 4;
    const gap = 8;
    const cardW = (width - gap * (cols - 1)) / cols;
    const cardH = 62;

    cards.forEach((card, idx) => {
      const cx = x + idx * (cardW + gap);
      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(203, 213, 225);
      doc.roundedRect(cx, y, cardW, cardH, 6, 6, 'FD');

      doc.setFontSize(8);
      doc.setTextColor(71, 85, 105);
      doc.text(sanitizePdfText(card.label), cx + 8, y + 14);

      doc.setFontSize(11);
      doc.setTextColor(15, 23, 42);
      doc.text(`${Math.round(card.score)}/100`, cx + 8, y + 30);

      const barX = cx + 8;
      const barY = y + 38;
      const barW = cardW - 16;
      doc.setFillColor(226, 232, 240);
      doc.roundedRect(barX, barY, barW, 8, 4, 4, 'F');
      doc.setFillColor(...card.color);
      doc.roundedRect(barX, barY, Math.max(6, (barW * clamp(card.score, 0, 100)) / 100), 8, 4, 4, 'F');

      doc.setFontSize(7.2);
      doc.setTextColor(100, 116, 139);
      doc.text(sanitizePdfText(card.hint), cx + 8, y + 56);
    });
  }

  function drawPdfComparisonStrip(doc, comparisons, x, y, width) {
    doc.setFillColor(241, 245, 249);
    doc.setDrawColor(203, 213, 225);
    doc.roundedRect(x, y, width, 46, 6, 6, 'FD');

    doc.setFontSize(9);
    doc.setTextColor(51, 65, 85);
    doc.text(`Month-over-Month (${comparisons.currentMonth} vs ${comparisons.previousMonth})`, x + 10, y + 14);

    const blocks = comparisons.items;
    const gap = 8;
    const blockW = (width - 20 - gap * (blocks.length - 1)) / blocks.length;
    blocks.forEach((item, idx) => {
      const bx = x + 10 + idx * (blockW + gap);
      const by = y + 23;
      const arrow = item.delta > 0 ? '▲' : item.delta < 0 ? '▼' : '■';
      const color = item.delta > 0 ? [22, 163, 74] : item.delta < 0 ? [220, 38, 38] : [71, 85, 105];
      doc.setFontSize(7.8);
      doc.setTextColor(71, 85, 105);
      doc.text(sanitizePdfText(item.label), bx, by);
      doc.setFontSize(8.5);
      doc.setTextColor(...color);
      doc.text(`${arrow} ${item.deltaText}`, bx, by + 13);
    });
  }

  function drawPdfActionPlan(doc, actions, x, y, width, height) {
    doc.setFillColor(255, 251, 235);
    doc.setDrawColor(253, 186, 116);
    doc.roundedRect(x, y, width, height, 7, 7, 'FD');

    doc.setFontSize(10);
    doc.setTextColor(146, 64, 14);
    doc.text('Next Month Action Plan', x + 10, y + 16);

    doc.setFontSize(8.3);
    doc.setTextColor(30, 41, 59);
    let lineY = y + 31;
    actions.slice(0, 3).forEach((action, idx) => {
      const line = `${idx + 1}. ${sanitizePdfText(action)}`;
      const wrapped = doc.splitTextToSize(line, width - 18);
      doc.text(wrapped, x + 10, lineY);
      lineY += (wrapped.length * 9) + 4;
    });
  }

  function buildPdfExecutiveScorecards(summaryLookup) {
    const expenses = safeNumber(summaryLookup['Month Expenses']);
    const liquidity = safeNumber(summaryLookup['Liquid After Pending Bills']);
    const loansNet = safeNumber(summaryLookup['Loans Net Position']);
    const savings = safeNumber(summaryLookup['Total Savings']);
    const pending = safeNumber(summaryLookup['Pending Bills Overall']);
    const overdue = safeNumber(summaryLookup['Overdue Bills Count']);

    const liquidityScore = clamp(expenses > 0 ? Math.round((liquidity / expenses) * 100) : (liquidity > 0 ? 90 : 50), 0, 100);
    const debtPressure = clamp(loansNet >= 0 ? 82 : 45, 0, 100);
    const savingsMomentum = clamp(Math.round(Math.min(100, (savings / Math.max(1, expenses || 1)) * 120)), 0, 100);
    const billDiscipline = clamp(100 - Math.min(70, overdue * 20 + (pending > 0 ? 20 : 0)), 0, 100);

    return [
      { label: 'Liquidity', score: liquidityScore, hint: liquidity >= 0 ? 'Healthy cash buffer' : 'Tight cash buffer', color: liquidityScore >= 70 ? [16, 185, 129] : liquidityScore >= 45 ? [245, 158, 11] : [239, 68, 68] },
      { label: 'Debt Pressure', score: debtPressure, hint: loansNet >= 0 ? 'Receivable-led' : 'Payable-heavy', color: debtPressure >= 70 ? [16, 185, 129] : debtPressure >= 45 ? [245, 158, 11] : [239, 68, 68] },
      { label: 'Savings Momentum', score: savingsMomentum, hint: savings > 0 ? 'Savings active' : 'Start saving cycle', color: savingsMomentum >= 70 ? [16, 185, 129] : savingsMomentum >= 45 ? [245, 158, 11] : [239, 68, 68] },
      { label: 'Bill Discipline', score: billDiscipline, hint: overdue > 0 ? `${overdue} overdue item(s)` : 'No overdue bills', color: billDiscipline >= 70 ? [16, 185, 129] : billDiscipline >= 45 ? [245, 158, 11] : [239, 68, 68] },
    ];
  }

  function buildPdfMonthComparisons(currentSummaryLookup, previousSummaryRows, currentMonth, previousMonth) {
    const prevLookup = Object.fromEntries((previousSummaryRows || []).map(row => [row.Metric, row.Value]));

    const pairs = [
      { label: 'Expenses', current: safeNumber(currentSummaryLookup['Month Expenses']), previous: safeNumber(prevLookup['Month Expenses']) },
      { label: 'Pending Bills', current: safeNumber(currentSummaryLookup['Pending Bills Overall']), previous: safeNumber(prevLookup['Pending Bills Overall']) },
      { label: 'Scheduled Net', current: safeNumber(currentSummaryLookup['Scheduled Net This Month']), previous: safeNumber(prevLookup['Scheduled Net This Month']) },
    ];

    const items = pairs.map(pair => {
      const prev = pair.previous;
      const curr = pair.current;
      const deltaPct = prev === 0 ? (curr === 0 ? 0 : 100) : ((curr - prev) / Math.abs(prev)) * 100;
      return {
        label: pair.label,
        delta: deltaPct,
        deltaText: `${deltaPct >= 0 ? '+' : ''}${round2(deltaPct)}%`,
      };
    });

    return {
      currentMonth,
      previousMonth,
      items,
    };
  }

  function getPreviousMonthStr(monthStr) {
    const [year, month] = String(monthStr || Helpers.currentMonthStr()).split('-').map(Number);
    const date = new Date(year, Math.max(0, month - 2), 1);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
  }

  function buildPdfActionPlan(summaryLookup) {
    const actions = [];
    const pendingOverall = safeNumber(summaryLookup['Pending Bills Overall']);
    const scheduledNet = safeNumber(summaryLookup['Scheduled Net This Month']);
    const loansNet = safeNumber(summaryLookup['Loans Net Position']);
    const savings = safeNumber(summaryLookup['Total Savings']);

    if (pendingOverall > 0) {
      actions.push(`Clear pending bills worth ${formatPdfCurrency(Math.round(pendingOverall))} early in the month.`);
    }
    if (scheduledNet < 0) {
      actions.push(`Reduce discretionary outflow by at least ${formatPdfCurrency(Math.round(Math.abs(scheduledNet)))} to restore monthly balance.`);
    }
    if (loansNet < 0) {
      actions.push('Prioritize loan payables and avoid new liabilities this month.');
    } else {
      actions.push('Follow up receivables and route inflows into savings or investments.');
    }
    if (savings <= 0) {
      actions.push('Start an auto-transfer rule for monthly savings contribution.');
    }

    if (!actions.length) {
      actions.push('Maintain current momentum and increase investments by 5-10% this month.');
    }

    return actions.slice(0, 3);
  }

  function getPdfExpenseCategoryBreakdown(expenseRows) {
    const buckets = {};
    (expenseRows || []).forEach(row => {
      const category = String(row.Category || 'other').trim() || 'other';
      const amount = safeNumber(row.Amount);
      if (amount <= 0) return;
      buckets[category] = (buckets[category] || 0) + amount;
    });

    const entries = Object.entries(buckets)
      .map(([category, amount]) => ({ category, amount }))
      .sort((a, b) => b.amount - a.amount);

    if (!entries.length) return [];

    const topFive = entries.slice(0, 5);
    const othersAmount = entries.slice(5).reduce((sum, item) => sum + item.amount, 0);
    if (othersAmount > 0) {
      topFive.push({ category: 'others', amount: othersAmount });
    }

    const total = topFive.reduce((sum, item) => sum + item.amount, 0);
    return topFive.map(item => ({
      ...item,
      share: total ? (item.amount / total) * 100 : 0,
    }));
  }

  async function buildPdfExpensePieChart(categoryBreakdown, totalAmount) {
    if (typeof Chart === 'undefined' || !categoryBreakdown.length) return null;

    const canvas = document.createElement('canvas');
    canvas.width = 500;
    canvas.height = 340;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    const colors = ['#4f46e5', '#06b6d4', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#0ea5e9'];
    const centerTextPlugin = {
      id: 'centerTextPlugin',
      afterDraw: chart => {
        const { ctx: context } = chart;
        const centerX = chart.getDatasetMeta(0).data[0]?.x;
        const centerY = chart.getDatasetMeta(0).data[0]?.y;
        if (!Number.isFinite(centerX) || !Number.isFinite(centerY)) return;

        context.save();
        context.textAlign = 'center';
        context.fillStyle = '#64748b';
        context.font = '11px Segoe UI';
        context.fillText('Total', centerX, centerY - 5);
        context.fillStyle = '#0f172a';
        context.font = 'bold 12px Segoe UI';
        context.fillText(formatPdfCurrency(Math.round(safeNumber(totalAmount))), centerX, centerY + 14);
        context.restore();
      },
    };

    const chart = new Chart(ctx, {
      type: 'pie',
      data: {
        labels: categoryBreakdown.map(item => item.category),
        datasets: [{
          data: categoryBreakdown.map(item => round2(item.amount)),
          backgroundColor: colors.slice(0, categoryBreakdown.length),
          borderColor: '#ffffff',
          borderWidth: 2,
        }],
      },
      options: {
        responsive: false,
        animation: false,
        cutout: '58%',
        plugins: {
          legend: {
            position: 'right',
            labels: {
              boxWidth: 12,
              color: '#334155',
              font: { size: 11 },
            },
          },
          tooltip: {
            callbacks: {
              label: context => {
                const value = safeNumber(context.raw);
                return `${context.label}: ${formatPdfCurrency(Math.round(value))}`;
              },
            },
          },
        },
      },
      plugins: [centerTextPlugin],
    });

    chart.update('none');
    const imageData = canvas.toDataURL('image/png', 1.0);
    chart.destroy();
    return imageData;
  }

  function addPdfSectionTable(doc, title, rows, startY, margin) {
    const theme = getPdfSectionTheme(title);
    const safeRows = Array.isArray(rows) && rows.length ? rows : [{ Info: 'No records available' }];
    const risk = getPdfSectionRisk(title, safeRows);
    const sectionTop = startY - 16;
    const sectionWidth = doc.internal.pageSize.getWidth() - margin * 2;

    doc.setFillColor(...theme.panelBg);
    doc.roundedRect(margin, sectionTop, sectionWidth, 18, 4, 4, 'F');

    doc.setFontSize(11);
    doc.setTextColor(...theme.titleText);
    doc.text(title, margin + 8, startY - 4);

    const badgeText = `Risk: ${risk.label}`;
    const badgeW = doc.getTextWidth(badgeText) + 14;
    const badgeX = doc.internal.pageSize.getWidth() - margin - badgeW - 78;
    doc.setFillColor(...risk.bg);
    doc.setDrawColor(...risk.border);
    doc.roundedRect(badgeX, startY - 13, badgeW, 12, 3, 3, 'FD');
    doc.setFontSize(7.5);
    doc.setTextColor(...risk.text);
    doc.text(badgeText, badgeX + 7, startY - 4);

    doc.setFontSize(8);
    doc.setTextColor(71, 85, 105);
    doc.text(`Records: ${safeRows.length}`, doc.internal.pageSize.getWidth() - margin - 8, startY - 4, { align: 'right' });

    const columns = Object.keys(safeRows[0]);
    const body = safeRows.map(item => columns.map(key => formatPdfCell(item[key])));

    const columnStyles = buildPdfColumnStyles(title, columns, safeRows);

    const tableTop = startY + 6;
    doc.autoTable({
      startY: startY + 6,
      head: [columns],
      body,
      margin: { left: margin, right: margin },
      theme: 'striped',
      styles: {
        fontSize: 7.4,
        cellPadding: 3.6,
        textColor: [31, 41, 55],
        overflow: 'linebreak',
      },
      headStyles: {
        fillColor: theme.headFill,
        textColor: [255, 255, 255],
        fontStyle: 'bold',
      },
      alternateRowStyles: {
        fillColor: theme.altRow,
      },
      columnStyles,
      didParseCell: data => {
        if (data.section !== 'body') return;
        const rowData = safeRows[data.row.index] || {};
        const colKey = columns[data.column.index] || '';
        const style = getPdfRowHighlight(title, rowData, colKey);
        if (!style) return;

        if (style.fillColor) data.cell.styles.fillColor = style.fillColor;
        if (style.textColor) data.cell.styles.textColor = style.textColor;
        if (style.fontStyle) data.cell.styles.fontStyle = style.fontStyle;
      },
    });

    const tableBottom = getAutoTableEndY(doc, tableTop);
    doc.setDrawColor(...theme.panelBorder);
    doc.setLineWidth(title === 'Summary' ? 1.1 : 1);
    doc.roundedRect(
      margin,
      sectionTop,
      sectionWidth,
      Math.max(38, tableBottom - sectionTop + 4),
      6,
      6,
      'S'
    );

    return Math.max(sectionTop + 38, tableBottom + 4);
  }

  function buildPdfColumnStyles(title, columns, rows) {
    if (title === 'Summary') {
      return {
        0: { cellWidth: 90 },
        1: { cellWidth: 110, halign: 'right' },
        2: { cellWidth: 'auto' },
      };
    }

    const styles = {};
    columns.forEach((col, idx) => {
      const lower = String(col || '').toLowerCase();
      const looksNumericCol = /(amount|value|principal|interest|balance|saved|target|remaining|monthly|income|share|score|net|currentvalue|annualpremium|amountpaid)/.test(lower);
      const mostlyNumericValues = rows.length > 0 && rows.filter(row => isFiniteNumberLike(row[col])).length >= Math.ceil(rows.length * 0.6);
      if (looksNumericCol || mostlyNumericValues) {
        styles[idx] = { halign: 'right' };
      }
    });
    return Object.keys(styles).length ? styles : undefined;
  }

  function isFiniteNumberLike(value) {
    if (typeof value === 'number') return Number.isFinite(value);
    if (value === null || value === undefined || value === '') return false;
    const cleaned = String(value).replace(/[,%]/g, '').trim();
    const parsed = Number(cleaned);
    return Number.isFinite(parsed);
  }

  function getPdfSectionRisk(title, rows) {
    const statusValues = rows.map(row => String(row.Status || '').toLowerCase());

    if (title === 'Bills') {
      if (statusValues.some(s => s.includes('overdue'))) {
        return { label: 'High', bg: [254, 242, 242], border: [252, 165, 165], text: [185, 28, 28] };
      }
      if (statusValues.some(s => s.includes('pending'))) {
        return { label: 'Medium', bg: [255, 251, 235], border: [253, 230, 138], text: [146, 64, 14] };
      }
      return { label: 'Low', bg: [240, 253, 244], border: [134, 239, 172], text: [22, 101, 52] };
    }

    if (title === 'Loans' || title === 'EMIs') {
      if (statusValues.some(s => s.includes('overdue'))) {
        return { label: 'High', bg: [254, 242, 242], border: [252, 165, 165], text: [185, 28, 28] };
      }
      if (statusValues.some(s => s.includes('active') || s.includes('unpaid') || s.includes('pending'))) {
        return { label: 'Medium', bg: [255, 251, 235], border: [253, 230, 138], text: [146, 64, 14] };
      }
      return { label: 'Low', bg: [240, 253, 244], border: [134, 239, 172], text: [22, 101, 52] };
    }

    if (title === 'Summary') {
      const health = rows.find(row => String(row.Metric || '').toLowerCase() === 'health score');
      const score = safeNumber(health?.Value);
      if (score < 50) return { label: 'High', bg: [254, 242, 242], border: [252, 165, 165], text: [185, 28, 28] };
      if (score < 75) return { label: 'Medium', bg: [255, 251, 235], border: [253, 230, 138], text: [146, 64, 14] };
      return { label: 'Low', bg: [240, 253, 244], border: [134, 239, 172], text: [22, 101, 52] };
    }

    if (rows.length <= 1) {
      return { label: 'Low', bg: [240, 253, 244], border: [134, 239, 172], text: [22, 101, 52] };
    }

    return { label: 'Medium', bg: [255, 251, 235], border: [253, 230, 138], text: [146, 64, 14] };
  }

  function getPdfSectionRowsForCompactLayout(title, rows) {
    const source = Array.isArray(rows) ? rows : [];
    if (!source.length) return { rows: [], totalCount: 0, omittedCount: 0 };

    if (isPdfNoDataRows(source)) {
      return { rows: source, totalCount: source.length, omittedCount: 0 };
    }

    const limitBySection = {
      Summary: 4,
      Expenses: 4,
      Bills: 4,
      Investments: 4,
      Loans: 4,
      'Savings Goals': 4,
      EMIs: 4,
    };

    const limit = limitBySection[title] || 5;
    const compactRows = source.slice(0, limit);
    return {
      rows: compactRows,
      totalCount: source.length,
      omittedCount: Math.max(0, source.length - compactRows.length),
    };
  }

  function estimatePdfTableHeight(title, rowCount) {
    const safeCount = Math.max(1, rowCount);
    const rowHeight = title === 'Summary' ? 18 : 16;
    return 56 + (safeCount + 1) * rowHeight;
  }

  function isPdfNoDataRows(rows) {
    if (!Array.isArray(rows) || rows.length !== 1) return false;
    const row = rows[0] || {};
    const text = Object.values(row).map(v => String(v || '').toLowerCase()).join(' ');
    return text.includes('no ') && text.includes('record');
  }

  function getPdfRowHighlight(title, rowData, columnKey) {
    const status = String(rowData.Status || '').toLowerCase();

    if (title === 'Bills') {
      if (status.includes('overdue')) {
        return { fillColor: [254, 242, 242], textColor: [127, 29, 29], fontStyle: columnKey === 'Status' ? 'bold' : 'normal' };
      }
      if (status.includes('pending')) {
        return { fillColor: [255, 251, 235], textColor: [120, 53, 15], fontStyle: columnKey === 'Status' ? 'bold' : 'normal' };
      }
      return null;
    }

    if (title === 'Loans' || title === 'EMIs') {
      if (status.includes('overdue')) {
        return { fillColor: [254, 242, 242], textColor: [127, 29, 29], fontStyle: columnKey === 'Status' ? 'bold' : 'normal' };
      }
      if (status.includes('paid') || status.includes('closed')) {
        return { fillColor: [240, 253, 244], textColor: [20, 83, 45], fontStyle: columnKey === 'Status' ? 'bold' : 'normal' };
      }
      if (status.includes('active') || status.includes('unpaid') || status.includes('pending')) {
        return { fillColor: [255, 251, 235], textColor: [120, 53, 15], fontStyle: columnKey === 'Status' ? 'bold' : 'normal' };
      }
      return null;
    }

    if (title === 'Savings Goals') {
      const remaining = safeNumber(rowData.Remaining);
      const monthlyPlan = safeNumber(rowData.MonthlyPlan);
      const requiredMonthly = safeNumber(rowData.RequiredMonthly);
      if (remaining > 0 && requiredMonthly > 0 && monthlyPlan < requiredMonthly) {
        return { fillColor: [255, 251, 235], textColor: [120, 53, 15], fontStyle: columnKey === 'RequiredMonthly' ? 'bold' : 'normal' };
      }
      return null;
    }

    return null;
  }

  function getPdfSectionTheme(title) {
    switch (title) {
      case 'Summary':
        return { panelBg: [239, 246, 255], panelBorder: [147, 197, 253], titleText: [30, 64, 175], headFill: [30, 64, 175], altRow: [248, 250, 252] };
      case 'Expenses':
        return { panelBg: [236, 253, 245], panelBorder: [110, 231, 183], titleText: [5, 150, 105], headFill: [5, 150, 105], altRow: [240, 253, 244] };
      case 'Bills':
        return { panelBg: [255, 247, 237], panelBorder: [253, 186, 116], titleText: [194, 65, 12], headFill: [194, 65, 12], altRow: [255, 251, 235] };
      case 'Investments':
        return { panelBg: [245, 243, 255], panelBorder: [196, 181, 253], titleText: [109, 40, 217], headFill: [109, 40, 217], altRow: [250, 245, 255] };
      case 'Loans':
        return { panelBg: [254, 242, 242], panelBorder: [252, 165, 165], titleText: [185, 28, 28], headFill: [185, 28, 28], altRow: [254, 242, 242] };
      case 'Savings Goals':
        return { panelBg: [236, 253, 245], panelBorder: [134, 239, 172], titleText: [22, 101, 52], headFill: [22, 101, 52], altRow: [240, 253, 244] };
      case 'EMIs':
        return { panelBg: [238, 242, 255], panelBorder: [165, 180, 252], titleText: [55, 48, 163], headFill: [55, 48, 163], altRow: [238, 242, 255] };
      default:
        return { panelBg: [241, 245, 249], panelBorder: [203, 213, 225], titleText: [30, 41, 59], headFill: [30, 41, 59], altRow: [248, 250, 252] };
    }
  }

  function addPdfFooters(doc, month, margin, signature) {
    const pages = doc.internal.getNumberOfPages();
    for (let page = 1; page <= pages; page += 1) {
      doc.setPage(page);
      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();

      doc.setDrawColor(191, 219, 254);
      doc.setLineWidth(0.8);
      doc.roundedRect(14, 14, pageWidth - 28, pageHeight - 28, 8, 8, 'S');

      doc.setDrawColor(226, 232, 240);
      doc.line(margin, pageHeight - 30, pageWidth - margin, pageHeight - 30);

      doc.setFontSize(7.5);
      doc.setTextColor(100, 116, 139);

      const signerLine = signature?.signer
        ? `Digitally signed by ${signature.signer}`
        : 'Digitally signed';
      doc.text(truncatePdfText(doc, signerLine, pageWidth * 0.44), margin, pageHeight - 18);
      doc.text(month, pageWidth / 2, pageHeight - 18, { align: 'center' });
      doc.text(`Page ${page} / ${pages}`, pageWidth - margin, pageHeight - 18, { align: 'right' });

      doc.setFontSize(6.8);
      doc.setTextColor(120, 120, 120);
      const idLine = signature?.id ? `Signature ID: ${signature.id}` : 'Signature ID: N/A';
      const timeLine = signature?.signedAt ? `Signed at: ${signature.signedAt}` : '';
      doc.text(truncatePdfText(doc, `${idLine}${timeLine ? ' | ' + timeLine : ''}`, pageWidth - margin * 2), margin, pageHeight - 8);
    }
  }

  function getPdfSignatureInfo(month) {
    let session = null;
    try {
      session = JSON.parse(localStorage.getItem('pfh_session_user') || 'null');
    } catch {}

    const profile = Storage.get('user_profile', {});
    const signer = sanitizePdfText(profile.fullName || session?.name || 'Account Holder');
    const signerEmail = sanitizePdfText(profile.personalEmail || session?.email || '');
    const signedAt = sanitizePdfText(new Date().toLocaleString('en-IN'));
    const idSeed = `${signer}|${signerEmail}|${month}|${signedAt}`;

    return {
      signer,
      signerEmail,
      signedAt,
      id: createPdfSignatureId(idSeed),
    };
  }

  function createPdfSignatureId(seed) {
    let hash = 2166136261;
    for (let i = 0; i < seed.length; i += 1) {
      hash ^= seed.charCodeAt(i);
      hash += (hash << 1) + (hash << 4) + (hash << 7) + (hash << 8) + (hash << 24);
    }
    const normalized = Math.abs(hash >>> 0).toString(16).toUpperCase().padStart(8, '0');
    return `PFH-${normalized}`;
  }

  function truncatePdfText(doc, text, maxWidth) {
    const safe = sanitizePdfText(text);
    if (doc.getTextWidth(safe) <= maxWidth) return safe;

    let result = safe;
    while (result.length > 3 && doc.getTextWidth(result + '...') > maxWidth) {
      result = result.slice(0, -1);
    }
    return result + '...';
  }

  function getAutoTableEndY(doc, fallback) {
    if (doc.lastAutoTable && typeof doc.lastAutoTable.finalY === 'number') {
      return doc.lastAutoTable.finalY;
    }
    return fallback;
  }

  function formatPdfCell(value) {
    if (value === null || value === undefined) return '';
    if (typeof value === 'number') return String(round2(value));
    return sanitizePdfText(value);
  }

  function formatPdfCurrency(value) {
    const amount = safeNumber(value);
    const sign = amount < 0 ? '-' : '';
    const abs = Math.abs(Math.round(amount));
    return `${sign}INR ${abs.toLocaleString('en-IN')}`;
  }

  function sanitizePdfText(value) {
    return String(value ?? '')
      .replace(/₹/g, 'INR ')
      .replace(/[“”]/g, '"')
      .replace(/[‘’]/g, "'")
      .replace(/[–—]/g, '-')
      .replace(/•/g, '-')
      .replace(/\s+/g, ' ')
      .trim()
      .replace(/[^\x20-\x7E]/g, '');
  }

  function buildStatementSnapshot(month) {
    const { start, end } = Helpers.getMonthRange(month);
    const monthLabel = new Date(month + '-01').toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
    const allExpenses = ExpensesModule.getExpenses();
    const monthExpenses = allExpenses
      .filter(item => item.date >= start && item.date <= end)
      .sort((a, b) => a.date.localeCompare(b.date));
    const totalSpent = monthExpenses.reduce((sum, item) => sum + safeNumber(item.amount), 0);

    const bills = getBills();
    const monthBills = bills
      .filter(item => item.due >= start && item.due <= end)
      .sort((a, b) => a.due.localeCompare(b.due));
    const pendingMonthBills = monthBills.filter(item => !item.paid);
    const pendingBillsOverall = bills.filter(item => !item.paid).reduce((sum, item) => sum + safeNumber(item.amount), 0);
    const overdueBills = bills.filter(item => !item.paid && item.due < Helpers.todayISO());

    const investments = getInvestments();
    const investmentSummary = typeof InvestmentsModule !== 'undefined' && InvestmentsModule.getSummary
      ? InvestmentsModule.getSummary()
      : { total: investments.reduce((sum, item) => sum + safeNumber(item.value), 0), licCount: 0, termCount: 0, otherCount: 0 };
    const premiumsDueThisMonth = investments
      .filter(item => item.nextDue >= start && item.nextDue <= end)
      .reduce((sum, item) => sum + safeNumber(item.annualPremium), 0);

    const savingsTotal = SavingsModule.getTotalSaved();
    const goals = SavingsModule.getGoals();

    const loans = getLoans();
    const loanSummary = typeof LoansModule !== 'undefined' && LoansModule.getSummary
      ? LoansModule.getSummary()
      : {
          totalReceivable: loans.filter(item => item.type === 'given').reduce((sum, item) => sum + getLoanBalance(item), 0),
          totalPayable: loans.filter(item => item.type === 'taken').reduce((sum, item) => sum + getLoanBalance(item), 0),
          net: 0,
          givenCount: loans.filter(item => item.type === 'given').length,
          takenCount: loans.filter(item => item.type === 'taken').length,
        };
    loanSummary.net = safeNumber(loanSummary.totalReceivable) - safeNumber(loanSummary.totalPayable);

    const emiItems = getEmiItems();
    const monthEmis = getMonthEmiRows(emiItems, start, end);
    const emiDueThisMonth = monthEmis.reduce((sum, item) => sum + safeNumber(item.Amount), 0);

    const sipFunds = getSipFunds();
    const cashflow = buildCashflowOutlook({ month, bills, sipFunds, investments, loans, emis: emiItems });
    const todayBoard = buildTodayBoard({ bills, sipFunds, investments, loans, emis: emiItems, goals });
    const health = calculateHealthScore({ savings: savingsTotal, goals, investments: investmentSummary, loans: loanSummary, todayBoard, cashflow, sipFunds, emis: emiItems });

    const estimatedNetWorth = savingsTotal + safeNumber(investmentSummary.total) + safeNumber(loanSummary.totalReceivable) - safeNumber(loanSummary.totalPayable);
    const liquidAfterBills = savingsTotal - pendingBillsOverall;
    const conclusion = buildStatementConclusion({ cashflow, totalSpent, pendingMonthBills, investmentSummary, savingsTotal, loanSummary, estimatedNetWorth, liquidAfterBills, health });

    return {
      summaryRows: [
        { Metric: 'Statement Month', Value: monthLabel, Notes: 'Selected month for the statement export' },
        { Metric: 'Generated On', Value: new Date().toLocaleString('en-IN'), Notes: 'Export timestamp' },
        { Metric: 'Month Expenses', Value: round2(totalSpent), Notes: `${monthExpenses.length} expense entries in ${monthLabel}` },
        { Metric: 'Pending Bills This Month', Value: round2(pendingMonthBills.reduce((sum, item) => sum + safeNumber(item.amount), 0)), Notes: `${pendingMonthBills.length} unpaid bills due in selected month` },
        { Metric: 'Pending Bills Overall', Value: round2(pendingBillsOverall), Notes: `${bills.filter(item => !item.paid).length} unpaid bills across all months` },
        { Metric: 'Overdue Bills Count', Value: overdueBills.length, Notes: 'Bills already past due date' },
        { Metric: 'Total Investments', Value: round2(investmentSummary.total), Notes: `LIC ${investmentSummary.licCount || 0}, Term ${investmentSummary.termCount || 0}, Other ${investmentSummary.otherCount || 0}` },
        { Metric: 'Premiums Due This Month', Value: round2(premiumsDueThisMonth), Notes: 'Insurance/investment premiums due in selected month' },
        { Metric: 'Total Savings', Value: round2(savingsTotal), Notes: `${goals.length} savings goal(s)` },
        { Metric: 'Loan Receivable', Value: round2(loanSummary.totalReceivable), Notes: `${loanSummary.givenCount || 0} personal loan(s) given` },
        { Metric: 'Loan Payable', Value: round2(loanSummary.totalPayable), Notes: `${loanSummary.takenCount || 0} personal loan(s) taken` },
        { Metric: 'Loans Net Position', Value: round2(loanSummary.net), Notes: 'Receivable minus payable' },
        { Metric: 'EMI Due This Month', Value: round2(emiDueThisMonth), Notes: `${monthEmis.length} unpaid EMI installment(s) in selected month` },
        { Metric: 'Scheduled Net This Month', Value: round2(cashflow.netScheduled), Notes: 'Expected inflows minus known outflows for selected month' },
        { Metric: 'Estimated Net Worth', Value: round2(estimatedNetWorth), Notes: 'Savings + investments + receivable loans - payable loans' },
        { Metric: 'Liquid After Pending Bills', Value: round2(liquidAfterBills), Notes: 'Savings after subtracting all currently unpaid bills' },
        { Metric: 'Health Score', Value: health.score, Notes: health.level },
        { Metric: 'Final Conclusion', Value: 'See Executive Insight section (Page 1)', Notes: 'Detailed narrative moved to highlighted insight panel' },
      ],
      expenseRows: monthExpenses.length ? monthExpenses.map(item => ({
        Date: item.date,
        Description: item.desc || '',
        Category: item.category || 'other',
        Amount: round2(item.amount),
      })) : [{ Date: '', Description: 'No expenses recorded for selected month', Category: '', Amount: '' }],
      billRows: monthBills.length ? monthBills.map(item => ({
        DueDate: item.due,
        BillName: item.name || '',
        Category: item.category || '',
        Recurrence: item.recurrence || '',
        Amount: round2(item.amount),
        Status: item.paid ? 'Paid' : (item.due < Helpers.todayISO() ? 'Overdue' : 'Pending'),
        PaidDate: item.paidDate || '',
      })) : [{ DueDate: '', BillName: 'No bills in selected month', Category: '', Recurrence: '', Amount: '', Status: '', PaidDate: '' }],
      investmentRows: investments.length ? investments.map(item => ({
        Type: item.category || 'other',
        Name: item.name || '',
        Provider: item.provider || '',
        CurrentValue: round2(item.value),
        AnnualPremium: round2(item.annualPremium),
        NextDue: item.nextDue || '',
        DueThisMonth: item.nextDue >= start && item.nextDue <= end ? 'Yes' : 'No',
        Frequency: item.frequency || '',
      })) : [{ Type: '', Name: 'No investments recorded', Provider: '', CurrentValue: '', AnnualPremium: '', NextDue: '', DueThisMonth: '', Frequency: '' }],
      loanRows: loans.length ? loans.map(item => ({
        Type: item.type || '',
        Person: item.personName || '',
        Principal: round2(item.principal),
        Interest: round2(getLoanInterest(item)),
        Balance: round2(getLoanBalance(item)),
        DueDate: item.dueDate || '',
        ReminderDate: item.reminderDate || '',
        AmountPaid: round2(item.amountPaid),
        Status: getLoanBalance(item) <= 0 ? 'Closed' : (item.dueDate && item.dueDate < Helpers.todayISO() ? 'Overdue' : 'Active'),
      })) : [{ Type: '', Person: 'No loans recorded', Principal: '', Interest: '', Balance: '', DueDate: '', ReminderDate: '', AmountPaid: '', Status: '' }],
      savingsRows: goals.length ? goals.map(item => ({
        Goal: item.name || '',
        CurrentSaved: round2(item.current),
        TargetAmount: round2(item.target),
        Remaining: round2(Math.max(0, safeNumber(item.target) - safeNumber(item.current))),
        MonthlyPlan: round2(item.monthlyPlan),
        RequiredMonthly: round2(getRequiredMonthly(item)),
        Deadline: item.deadline || '',
      })) : [{ Goal: 'No savings goals recorded', CurrentSaved: '', TargetAmount: '', Remaining: '', MonthlyPlan: '', RequiredMonthly: '', Deadline: '' }],
      emiRows: monthEmis.length ? monthEmis : [{ Name: 'No EMI dues in selected month', Bank: '', DueDate: '', Amount: '', Status: '', Tracker: '' }],
    };
  }

  function buildStatementConclusion({ cashflow, totalSpent, pendingMonthBills, investmentSummary, savingsTotal, loanSummary, estimatedNetWorth, liquidAfterBills, health }) {
    const parts = [];

    parts.push(`Monthly expenses stand at ${Helpers.formatINR(Math.round(totalSpent))}.`);

    if (pendingMonthBills.length) {
      parts.push(`${pendingMonthBills.length} bill${pendingMonthBills.length === 1 ? '' : 's'} remain unpaid this month.`);
    } else {
      parts.push('No pending bills are due in the selected month.');
    }

    parts.push(`Current savings are ${Helpers.formatINR(Math.round(savingsTotal))} and investments are ${Helpers.formatINR(Math.round(investmentSummary.total))}.`);

    if (loanSummary.net >= 0) {
      parts.push(`Loans position is positive by ${Helpers.formatINR(Math.round(loanSummary.net))}.`);
    } else {
      parts.push(`Loans position is negative by ${Helpers.formatINR(Math.round(Math.abs(loanSummary.net)))}.`);
    }

    parts.push(`Estimated net worth is ${Helpers.formatINR(Math.round(estimatedNetWorth))}.`);

    if (cashflow.netScheduled >= 0) {
      parts.push(`Scheduled monthly commitments stay ahead by ${Helpers.formatINR(Math.round(cashflow.netScheduled))}.`);
    } else {
      parts.push(`Scheduled monthly commitments exceed inflows by ${Helpers.formatINR(Math.round(Math.abs(cashflow.netScheduled)))}.`);
    }

    parts.push(`Liquidity after pending bills is ${Helpers.formatINR(Math.round(liquidAfterBills))}, and overall financial health is rated ${health.level} (${health.score}/100).`);

    return parts.join(' ');
  }

  function getMonthEmiRows(items, start, end) {
    return items.flatMap(item => {
      if (Array.isArray(item.installments) && item.installments.length) {
        return item.installments
          .filter(inst => inst.dueDate >= start && inst.dueDate <= end)
          .map(inst => ({
            Name: item.name || item.bank || 'EMI installment',
            Bank: item.bank || '',
            DueDate: inst.dueDate || '',
            Amount: round2(inst.emiAmount),
            Status: (inst.paymentState || 'unpaid') === 'paid' ? 'Paid' : 'Pending',
            Tracker: item.loanNo || item.cardName || item.type || '',
          }));
      }

      if (item.dueDate >= start && item.dueDate <= end) {
        return [{
          Name: item.name || item.bank || 'EMI payment',
          Bank: item.bank || '',
          DueDate: item.dueDate || '',
          Amount: round2(item.emiAmount),
          Status: item.paymentState === 'paid' ? 'Paid' : 'Pending',
          Tracker: item.loanNo || item.cardName || item.type || '',
        }];
      }

      return [];
    });
  }

  function round2(value) {
    return Math.round(safeNumber(value) * 100) / 100;
  }

  function renderHero(todayBoard, cashflow, health) {
    const overdueText = todayBoard.overdueCount > 0
      ? `${todayBoard.overdueCount} overdue item${todayBoard.overdueCount > 1 ? 's' : ''} need attention.`
      : 'No overdue items right now.';
    const sevenDayAmount = todayBoard.next7Amount;
    const dueCountText = todayBoard.next7Count > 0
      ? `${todayBoard.next7Count} commitment${todayBoard.next7Count > 1 ? 's' : ''} due over the next 7 days.`
      : 'Nothing due in the next 7 days.';
    const outlookText = cashflow.netScheduled >= 0
      ? `Scheduled inflows are ahead by ${Helpers.formatINR(Math.round(cashflow.netScheduled))} this month.`
      : `Scheduled outflows exceed inflows by ${Helpers.formatINR(Math.round(Math.abs(cashflow.netScheduled)))} this month.`;

    document.getElementById('dash-hero-focus').innerHTML = `${overdueText} ${dueCountText} ${outlookText}`;
    document.getElementById('dash-hero-net').textContent = `${cashflow.netScheduled >= 0 ? '+' : '-'}${Helpers.formatINR(Math.round(Math.abs(cashflow.netScheduled)))}`;
    document.getElementById('dash-hero-upcoming').textContent = `${todayBoard.next7Count} • ${Helpers.formatINR(Math.round(sevenDayAmount))}`;
    document.getElementById('dash-hero-health').textContent = `${health.score}/100`;

    document.getElementById('dash-hero-chips').innerHTML = [
      renderHeroChip('Today', `${todayBoard.todayCount} due`),
      renderHeroChip('Overdue', String(todayBoard.overdueCount)),
      renderHeroChip('Health', health.level),
      renderHeroChip('Fixed Outflow', Helpers.formatINR(Math.round(cashflow.totalOutflows))),
    ].join('');
  }

  function renderHeroChip(label, value) {
    return `
      <div class="dashboard-hero-chip">
        <span class="dashboard-hero-chip-label">${escHtml(label)}</span>
        <strong>${escHtml(value)}</strong>
      </div>`;
  }

  function renderStats({ totalSpent, savings, billOverdue, pendingBills, investments, loans, cashflow, health }) {
    const statsEl = document.getElementById('dash-stats');
    statsEl.innerHTML = `
      <div class="stat-card primary">
        <span class="stat-icon">💸</span>
        <div class="stat-label">Month Expenses</div>
        <div class="stat-value">${Helpers.formatINR(Math.round(totalSpent))}</div>
      </div>
      <div class="stat-card success">
        <span class="stat-icon">🎯</span>
        <div class="stat-label">Total Savings</div>
        <div class="stat-value">${Helpers.formatINR(Math.round(savings))}</div>
      </div>
      <div class="stat-card ${billOverdue > 0 ? 'danger' : 'warning'}">
        <span class="stat-icon">🔔</span>
        <div class="stat-label">Overdue Bills</div>
        <div class="stat-value">${billOverdue}</div>
      </div>
      <div class="stat-card warning">
        <span class="stat-icon">🧾</span>
        <div class="stat-label">Pending Bills</div>
        <div class="stat-value">${Helpers.formatINR(Math.round(pendingBills))}</div>
      </div>
      <div class="stat-card primary">
        <span class="stat-icon">💼</span>
        <div class="stat-label">Total Investments</div>
        <div class="stat-value">${Helpers.formatINR(Math.round(investments.total || 0))}</div>
        <div class="dashboard-stat-sub">
          LIC ${investments.licCount || 0} • Term ${investments.termCount || 0} • Other ${investments.otherCount || 0}
        </div>
      </div>
      <div class="stat-card ${loans.net >= 0 ? 'success' : 'warning'}">
        <span class="stat-icon">🤝</span>
        <div class="stat-label">Loans Net Position</div>
        <div class="stat-value ${loans.net >= 0 ? 'dashboard-value-success' : 'dashboard-value-danger'}">${loans.net >= 0 ? '+' : ''}${Helpers.formatINR(Math.round(loans.net))}</div>
        <div class="dashboard-stat-sub">
          ↑ ${Helpers.formatINR(Math.round(loans.totalReceivable))} • ↓ ${Helpers.formatINR(Math.round(loans.totalPayable))}
        </div>
      </div>
      <div class="stat-card ${cashflow.netScheduled >= 0 ? 'success' : 'danger'}">
        <span class="stat-icon">📊</span>
        <div class="stat-label">Scheduled Net This Month</div>
        <div class="stat-value">${cashflow.netScheduled >= 0 ? '+' : '-'}${Helpers.formatINR(Math.round(Math.abs(cashflow.netScheduled)))}</div>
        <div class="dashboard-stat-sub">
          In ${Helpers.formatINR(Math.round(cashflow.totalInflows))} • Out ${Helpers.formatINR(Math.round(cashflow.totalOutflows))}
        </div>
      </div>
      <div class="stat-card ${health.score >= 70 ? 'success' : health.score >= 55 ? 'warning' : 'danger'}">
        <span class="stat-icon">🩺</span>
        <div class="stat-label">Health Score</div>
        <div class="stat-value">${health.score}/100</div>
        <div class="dashboard-stat-sub">${escHtml(health.level)}</div>
      </div>
    `;
  }

  function renderTodayBoard(todayBoard) {
    document.getElementById('dash-today-summary').innerHTML = `
      ${renderMiniSummaryCard('Due Today', String(todayBoard.todayCount), todayBoard.todayAmount, '#f59e0b')}
      ${renderMiniSummaryCard('Overdue', String(todayBoard.overdueCount), todayBoard.overdueAmount, '#ef4444')}
      ${renderMiniSummaryCard('Next 7 Days', String(todayBoard.next7Count), todayBoard.next7Amount, '#0f766e')}
    `;

    const el = document.getElementById('dash-today-board');
    if (!todayBoard.items.length) {
      el.innerHTML = `<div class="empty-state" style="padding:28px 0 12px;"><span class="empty-state-icon">✅</span><p class="empty-state-text">Nothing urgent is scheduled. Your next actions will appear here automatically.</p></div>`;
      return;
    }

    el.innerHTML = todayBoard.items.slice(0, 8).map(item => {
      const status = getDueMeta(item.date);
      const amount = item.amount > 0 ? Helpers.formatINR(Math.round(item.amount)) : 'Watch';
      return `
        <div style="display:flex;gap:12px;align-items:flex-start;padding:12px 0;border-bottom:1px solid var(--clr-border);">
          <div style="width:38px;height:38px;border-radius:12px;background:${item.accent};display:flex;align-items:center;justify-content:center;font-size:18px;flex-shrink:0;">${item.icon}</div>
          <div style="flex:1;min-width:0;">
            <div style="display:flex;justify-content:space-between;gap:12px;align-items:flex-start;flex-wrap:wrap;">
              <div>
                <div style="font-size:14px;font-weight:700;color:var(--clr-text);">${escHtml(item.title)}</div>
                <div style="font-size:12px;color:var(--clr-text-muted);margin-top:3px;line-height:1.45;">${escHtml(item.detail)}</div>
              </div>
              <div style="text-align:right;white-space:nowrap;">
                <div style="font-size:14px;font-weight:800;color:var(--clr-text);">${amount}</div>
                <div style="font-size:12px;color:${status.color};margin-top:2px;">${escHtml(status.label)}</div>
              </div>
            </div>
          </div>
        </div>`;
    }).join('');
  }

  function renderMiniSummaryCard(label, count, amount, color) {
    return `
      <div class="dashboard-mini-card">
        <div class="dashboard-mini-label">${escHtml(label)}</div>
        <div class="dashboard-mini-value" style="color:${color};">${escHtml(count)}</div>
        <div class="dashboard-mini-sub">${Helpers.formatINR(Math.round(amount))}</div>
      </div>`;
  }

  function renderHealthCard(health) {
    const el = document.getElementById('dash-health');
    el.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:16px;flex-wrap:wrap;margin-bottom:16px;">
        <div>
          <div style="font-size:42px;font-weight:900;line-height:1;color:${health.score >= 70 ? 'var(--clr-success)' : health.score >= 55 ? 'var(--clr-warning)' : 'var(--clr-danger)'};">${health.score}</div>
          <div style="font-size:13px;color:var(--clr-text-muted);margin-top:6px;">${escHtml(health.level)}</div>
        </div>
        <div style="flex:1;min-width:220px;">
          <div class="progress-bar-wrap" style="height:12px;margin-bottom:10px;">
            <div class="progress-bar ${health.score >= 70 ? 'success' : health.score >= 55 ? 'warning' : 'danger'}" style="width:${health.score}%;"></div>
          </div>
          <div style="font-size:13px;color:var(--clr-text-muted);line-height:1.6;">${escHtml(health.summary)}</div>
        </div>
      </div>
      <div style="display:grid;gap:12px;margin-bottom:14px;">
        ${health.metrics.map(metric => `
          <div>
            <div style="display:flex;justify-content:space-between;gap:10px;font-size:13px;margin-bottom:6px;">
              <span style="font-weight:700;color:var(--clr-text);">${escHtml(metric.label)}</span>
              <span style="color:var(--clr-text-muted);">${metric.score}/100</span>
            </div>
            <div class="progress-bar-wrap">
              <div class="progress-bar ${metric.score >= 70 ? 'success' : metric.score >= 55 ? 'warning' : 'danger'}" style="width:${metric.score}%;"></div>
            </div>
            <div style="font-size:12px;color:var(--clr-text-muted);margin-top:5px;line-height:1.45;">${escHtml(metric.note)}</div>
          </div>`).join('')}
      </div>
      <div style="border-top:1px solid var(--clr-border);padding-top:12px;display:grid;gap:10px;">
        ${health.reasons.map(reason => `
          <div style="display:flex;gap:8px;align-items:flex-start;font-size:13px;color:var(--clr-text-muted);line-height:1.5;">
            <span style="font-size:16px;line-height:1;">${reason.icon}</span>
            <span>${reason.text}</span>
          </div>`).join('')}
      </div>
    `;
  }

  function renderCashflow(cashflow) {
    const el = document.getElementById('dash-cashflow');
    el.innerHTML = `
      <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin-bottom:16px;">
        <div style="padding:14px;border-radius:16px;background:#ecfeff;border:1px solid #a5f3fc;">
          <div style="font-size:12px;color:#155e75;margin-bottom:4px;">Expected Inflows</div>
          <div style="font-size:24px;font-weight:800;color:#0f766e;">${Helpers.formatINR(Math.round(cashflow.totalInflows))}</div>
        </div>
        <div style="padding:14px;border-radius:16px;background:#fff7ed;border:1px solid #fdba74;">
          <div style="font-size:12px;color:#9a3412;margin-bottom:4px;">Known Outflows</div>
          <div style="font-size:24px;font-weight:800;color:#c2410c;">${Helpers.formatINR(Math.round(cashflow.totalOutflows))}</div>
        </div>
        <div style="padding:14px;border-radius:16px;background:${cashflow.netScheduled >= 0 ? '#ecfdf5' : '#fef2f2'};border:1px solid ${cashflow.netScheduled >= 0 ? '#86efac' : '#fca5a5'};">
          <div style="font-size:12px;color:${cashflow.netScheduled >= 0 ? '#166534' : '#991b1b'};margin-bottom:4px;">Net Scheduled Position</div>
          <div style="font-size:24px;font-weight:800;color:${cashflow.netScheduled >= 0 ? '#15803d' : '#dc2626'};">${cashflow.netScheduled >= 0 ? '+' : '-'}${Helpers.formatINR(Math.round(Math.abs(cashflow.netScheduled)))}</div>
        </div>
      </div>
      <div style="display:grid;gap:10px;margin-bottom:12px;">
        ${cashflow.lines.map(line => `
          <div style="display:flex;justify-content:space-between;gap:10px;align-items:center;padding:10px 12px;border:1px solid var(--clr-border);border-radius:12px;">
            <div>
              <div style="font-size:13px;font-weight:700;color:var(--clr-text);">${escHtml(line.label)}</div>
              <div style="font-size:12px;color:var(--clr-text-muted);margin-top:2px;">${escHtml(line.note)}</div>
            </div>
            <div style="font-size:14px;font-weight:800;color:${line.amount >= 0 ? 'var(--clr-success)' : 'var(--clr-danger)'};">${line.amount >= 0 ? '+' : '-'}${Helpers.formatINR(Math.round(Math.abs(line.amount)))}</div>
          </div>`).join('')}
      </div>
      <div style="font-size:12px;color:var(--clr-text-muted);line-height:1.6;">Tracks scheduled money movement from bills, EMIs, SIPs, premiums, and personal loans already entered in the app. Income is not tracked yet, so this is a commitments outlook rather than a full salary-based cashflow statement.</div>
    `;
  }

  function last6Months() {
    const months = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      months.push(`${y}-${m}`);
    }
    return months;
  }

  function renderTrendChart(allExpenses) {
    const ctx = document.getElementById('dash-trend-chart');
    if (!ctx) return;
    if (trendChart) { trendChart.destroy(); trendChart = null; }

    const months = last6Months();
    const data = months.map(m => {
      const { start, end } = Helpers.getMonthRange(m);
      return allExpenses.filter(e => e.date >= start && e.date <= end).reduce((sum, item) => sum + safeNumber(item.amount), 0);
    });
    const labels = months.map(m => new Date(m + '-01').toLocaleDateString('en-IN', { month: 'short', year: '2-digit' }));

    trendChart = new Chart(ctx, {
      type: 'bar',
      data: {
        labels,
        datasets: [{
          label: 'Total Expenses',
          data: data.map(Math.round),
          backgroundColor: ['rgba(15,118,110,.85)','rgba(29,78,216,.82)','rgba(14,165,233,.82)','rgba(245,158,11,.78)','rgba(239,68,68,.78)','rgba(79,70,229,.8)'],
          borderRadius: 10,
          borderSkipped: false,
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: { callbacks: { label: ctx => ' ' + Helpers.formatINR(ctx.raw) } }
        },
        scales: {
          x: { grid: { display: false } },
          y: { ticks: { callback: v => v >= 100000 ? '₹' + (v / 100000).toFixed(1) + 'L' : '₹' + (v / 1000).toFixed(0) + 'k' } }
        }
      }
    });
  }

  function renderCategoryChart(monthExp) {
    const ctx = document.getElementById('dash-cat-chart');
    if (!ctx) return;
    if (catChart) { catChart.destroy(); catChart = null; }

    const byCategory = {};
    monthExp.forEach(item => { byCategory[item.category] = (byCategory[item.category] || 0) + safeNumber(item.amount); });

    const entries = Object.entries(byCategory).sort((a, b) => b[1] - a[1]).slice(0, 8);
    if (!entries.length) return;

    const colors = ['#0f766e','#1d4ed8','#06b6d4','#f59e0b','#ef4444','#8b5cf6','#ec4899','#f97316'];
    const labelsMap = {
      food: 'Food', transport: 'Transport', shopping: 'Shopping', health: 'Health',
      utilities: 'Utilities', rent: 'Rent', education: 'Education', entertainment: 'Entertainment',
      investment: 'Investment', other: 'Other'
    };

    catChart = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: entries.map(([id]) => labelsMap[id] || id),
        datasets: [{ data: entries.map(([, value]) => Math.round(value)), backgroundColor: colors, borderWidth: 0, hoverOffset: 8 }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '62%',
        plugins: {
          legend: { position: 'right', labels: { font: { size: 11 }, padding: 10, usePointStyle: true } },
          tooltip: { callbacks: { label: ctx => ' ' + Helpers.formatINR(ctx.raw) } }
        }
      }
    });
  }

  function renderInsights({ totalSpent, goals, investments, loans, todayBoard, cashflow, health, prevTotalSpent = 0, monthExp = [], prevMonthExp = [] }) {
    const el = document.getElementById('dash-insights');
    const insights = [];

    if (todayBoard.overdueCount > 0) {
      insights.push({ icon: '🚨', text: `You have <strong>${todayBoard.overdueCount} overdue item${todayBoard.overdueCount > 1 ? 's' : ''}</strong> worth <strong>${Helpers.formatINR(Math.round(todayBoard.overdueAmount))}</strong>. Clear these first.` });
    }

    if (todayBoard.todayCount > 0) {
      insights.push({ icon: '📅', text: `<strong>${todayBoard.todayCount}</strong> item${todayBoard.todayCount > 1 ? 's are' : ' is'} due today totaling <strong>${Helpers.formatINR(Math.round(todayBoard.todayAmount))}</strong>.` });
    }

    // Month-over-month spending comparison
    if (prevTotalSpent > 0 && totalSpent > 0) {
      const changePct = Math.round(((totalSpent - prevTotalSpent) / prevTotalSpent) * 100);
      if (changePct >= 5) {
        insights.push({ icon: '📈', text: `You are spending <strong>${changePct}% more</strong> than last month (${Helpers.formatINR(Math.round(totalSpent))} vs ${Helpers.formatINR(Math.round(prevTotalSpent))}).` });
      } else if (changePct <= -5) {
        insights.push({ icon: '📉', text: `Nice — you are spending <strong>${Math.abs(changePct)}% less</strong> than last month (${Helpers.formatINR(Math.round(totalSpent))} vs ${Helpers.formatINR(Math.round(prevTotalSpent))}).` });
      } else {
        insights.push({ icon: '⚖️', text: `Spending is <strong>steady</strong> compared to last month (${Helpers.formatINR(Math.round(totalSpent))} vs ${Helpers.formatINR(Math.round(prevTotalSpent))}).` });
      }

      const sumByCategory = list => list.reduce((map, e) => {
        const cat = e.category || 'Other';
        map[cat] = (map[cat] || 0) + safeNumber(e.amount);
        return map;
      }, {});
      const curCats = sumByCategory(monthExp);
      const prevCats = sumByCategory(prevMonthExp);
      let topCat = null;
      let topRise = 0;
      Object.keys(curCats).forEach(cat => {
        const rise = curCats[cat] - (prevCats[cat] || 0);
        if (rise > topRise) { topRise = rise; topCat = cat; }
      });
      if (topCat && topRise >= 500) {
        insights.push({ icon: '🔎', text: `Biggest increase: <strong>${escHtml(topCat)}</strong> is up <strong>${Helpers.formatINR(Math.round(topRise))}</strong> vs last month.` });
      }
    }

    if (cashflow.netScheduled < 0) {
      insights.push({ icon: '📉', text: `Known monthly commitments are ahead of expected inflows by <strong>${Helpers.formatINR(Math.round(Math.abs(cashflow.netScheduled)))}</strong>. Consider delaying a discretionary outflow or adding buffer savings.` });
    }

    if (health.goalGapTotal > 0) {
      insights.push({ icon: '🎯', text: `Your dated goals are underfunded by about <strong>${Helpers.formatINR(Math.round(health.goalGapTotal))} / month</strong>. Increase monthly goal allocation to stay on schedule.` });
    }

    const nearGoals = goals.filter(goal => !goal.deadline && safeNumber(goal.current) > 0 && safeNumber(goal.current) < safeNumber(goal.target) && (safeNumber(goal.current) / Math.max(1, safeNumber(goal.target))) >= 0.8);
    nearGoals.slice(0, 2).forEach(goal => {
      insights.push({ icon: '🏁', text: `<strong>${escHtml(goal.name)}</strong> is almost complete. Only <strong>${Helpers.formatINR(Math.round(safeNumber(goal.target) - safeNumber(goal.current)))}</strong> more is needed.` });
    });

    if ((investments?.total || 0) > 0) {
      insights.push({ icon: '💼', text: `Investments are at <strong>${Helpers.formatINR(Math.round(investments.total))}</strong> across LIC, Term Life, and Other plans.` });
    }

    if ((loans?.totalReceivable || 0) > 0) {
      insights.push({ icon: '💸', text: `You are owed <strong>${Helpers.formatINR(Math.round(loans.totalReceivable))}</strong> from ${loans.givenCount} personal loan${loans.givenCount !== 1 ? 's' : ''}.` });
    }

    if ((loans?.totalPayable || 0) > 0) {
      insights.push({ icon: '💳', text: `You owe <strong>${Helpers.formatINR(Math.round(loans.totalPayable))}</strong> across ${loans.takenCount} borrowed loan${loans.takenCount !== 1 ? 's' : ''}.` });
    }

    if (totalSpent === 0 && !insights.length) {
      insights.push({ icon: '🌱', text: 'No expenses recorded this month yet. Once you start logging them, the dashboard will produce better signals.' });
    }

    if (!insights.length) {
      insights.push({ icon: '✅', text: 'Everything looks stable right now. Keep contributions and repayments moving to preserve momentum.' });
    }

    el.innerHTML = insights.slice(0, 8).map(item => `
      <div style="display:flex;gap:10px;align-items:flex-start;padding:10px 0;border-bottom:1px solid var(--clr-border);">
        <span style="font-size:20px;flex-shrink:0;">${item.icon}</span>
        <span style="font-size:14px;color:var(--clr-text-muted);line-height:1.55;">${item.text}</span>
      </div>`).join('');
  }

  function renderRecent(allExpenses) {
    const el = document.getElementById('dash-recent');
    const recent = [...allExpenses].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 7);
    const icons = { food: '🍽️', transport: '🚗', shopping: '🛍️', health: '💊', utilities: '💡', rent: '🏠', education: '📚', entertainment: '🎬', investment: '📈', other: '📦' };

    if (!recent.length) {
      el.innerHTML = `<div class="empty-state"><span class="empty-state-icon">💸</span><p class="empty-state-text">No transactions yet.</p></div>`;
      return;
    }

    el.innerHTML = recent.map(item => `
      <div style="display:flex;align-items:center;gap:10px;padding:9px 0;border-bottom:1px solid var(--clr-border);">
        <span style="font-size:20px;">${icons[item.category] || '📦'}</span>
        <div style="flex:1;min-width:0;">
          <div style="font-size:14px;font-weight:600;">${escHtml(item.desc)}</div>
          <div style="font-size:12px;color:var(--clr-text-muted);">${Helpers.formatDate(item.date)}</div>
        </div>
        <strong style="color:var(--clr-danger);">-${Helpers.formatINR(safeNumber(item.amount))}</strong>
      </div>`).join('');
  }

  function buildTodayBoard({ bills, sipFunds, investments, loans, emis, goals }) {
    const items = [];

    bills.filter(item => !item.paid && item.due).forEach(item => {
      items.push({
        title: item.name || 'Bill payment',
        detail: `Bill reminder • ${item.category || item.recurrence || 'General'}`,
        amount: safeNumber(item.amount),
        date: item.due,
        icon: '🔔',
        accent: '#fee2e2',
      });
    });

    sipFunds.filter(item => item.nextSipDate).forEach(item => {
      items.push({
        title: item.name || 'SIP contribution',
        detail: `SIP due • ${item.amc || item.category || 'Mutual Fund'}`,
        amount: safeNumber(item.monthlySip),
        date: item.nextSipDate,
        icon: '📈',
        accent: '#dbeafe',
      });
    });

    investments.filter(item => item.nextDue && safeNumber(item.annualPremium) > 0).forEach(item => {
      items.push({
        title: item.name || 'Premium payment',
        detail: `${item.category || 'Investment'} premium due • ${item.provider || 'Policy'}`,
        amount: safeNumber(item.annualPremium),
        date: item.nextDue,
        icon: '🛡️',
        accent: '#dcfce7',
      });
    });

    emis.forEach(item => {
      const next = getNextDueEmiEntry(item);
      if (!next) return;
      items.push(next);
    });

    loans.forEach(item => {
      const balance = getLoanBalance(item);
      if (balance <= 0) return;

      if (item.reminderDate) {
        items.push({
          title: `${item.personName || 'Loan'} reminder`,
          detail: item.type === 'given' ? 'Follow up on receivable' : 'Repayment reminder',
          amount: balance,
          date: item.reminderDate,
          icon: '🤝',
          accent: '#ede9fe',
        });
      }

      if (item.dueDate) {
        items.push({
          title: item.personName || 'Loan due',
          detail: item.type === 'given' ? 'Expected collection due' : 'Borrowed repayment due',
          amount: balance,
          date: item.dueDate,
          icon: item.type === 'given' ? '📤' : '📥',
          accent: item.type === 'given' ? '#cffafe' : '#fee2e2',
        });
      }
    });

    goals.filter(goal => goal.deadline && safeNumber(goal.current) < safeNumber(goal.target)).forEach(goal => {
      const remaining = Math.max(0, safeNumber(goal.target) - safeNumber(goal.current));
      const requiredMonthly = getRequiredMonthly(goal);
      const plannedMonthly = safeNumber(goal.monthlyPlan);
      if (remaining <= 0) return;
      if (daysUntil(goal.deadline) > 45 && plannedMonthly >= requiredMonthly) return;

      items.push({
        title: goal.name || 'Goal review',
        detail: plannedMonthly > 0
          ? `Goal target due • Need ${Helpers.formatINR(Math.round(requiredMonthly))}/mo, planned ${Helpers.formatINR(Math.round(plannedMonthly))}/mo`
          : `Goal target due • Add a monthly plan of about ${Helpers.formatINR(Math.round(requiredMonthly))}`,
        amount: Math.max(requiredMonthly - plannedMonthly, 0),
        date: goal.deadline,
        icon: '🎯',
        accent: '#fef3c7',
      });
    });

    const sorted = items
      .filter(item => item.date)
      .sort((a, b) => {
        const aMeta = getDueMeta(a.date);
        const bMeta = getDueMeta(b.date);
        if (aMeta.rank !== bMeta.rank) return aMeta.rank - bMeta.rank;
        return a.date.localeCompare(b.date);
      });

    const today = Helpers.todayISO();
    return {
      items: sorted,
      todayCount: sorted.filter(item => item.date === today).length,
      todayAmount: sorted.filter(item => item.date === today).reduce((sum, item) => sum + safeNumber(item.amount), 0),
      overdueCount: sorted.filter(item => item.date < today).length,
      overdueAmount: sorted.filter(item => item.date < today).reduce((sum, item) => sum + safeNumber(item.amount), 0),
      next7Count: sorted.filter(item => {
        const d = daysUntil(item.date);
        return d >= 0 && d <= 7;
      }).length,
      next7Amount: sorted.filter(item => {
        const d = daysUntil(item.date);
        return d >= 0 && d <= 7;
      }).reduce((sum, item) => sum + safeNumber(item.amount), 0),
    };
  }

  function buildCashflowOutlook({ month, bills, sipFunds, investments, loans, emis }) {
    const { start, end } = Helpers.getMonthRange(month);
    const billOut = bills.filter(item => !item.paid && item.due >= start && item.due <= end).reduce((sum, item) => sum + safeNumber(item.amount), 0);
    const sipOut = sipFunds.filter(item => item.nextSipDate && item.nextSipDate >= start && item.nextSipDate <= end).reduce((sum, item) => sum + safeNumber(item.monthlySip), 0);
    const premiumOut = investments.filter(item => item.nextDue && item.nextDue >= start && item.nextDue <= end).reduce((sum, item) => sum + safeNumber(item.annualPremium), 0);
    const emiOut = getMonthlyEmiOutflow(emis, start, end);
    const loanIn = loans.filter(item => item.type === 'given' && item.dueDate && item.dueDate >= start && item.dueDate <= end).reduce((sum, item) => sum + getLoanBalance(item), 0);
    const loanOut = loans.filter(item => item.type === 'taken' && item.dueDate && item.dueDate >= start && item.dueDate <= end).reduce((sum, item) => sum + getLoanBalance(item), 0);

    const totalInflows = loanIn;
    const totalOutflows = billOut + sipOut + premiumOut + emiOut + loanOut;

    return {
      totalInflows,
      totalOutflows,
      netScheduled: totalInflows - totalOutflows,
      lines: [
        { label: 'Loan Receivables', note: 'Expected collections due this month', amount: loanIn },
        { label: 'Bills', note: 'Unpaid bill reminders in the current month', amount: -billOut },
        { label: 'EMIs', note: 'Upcoming EMI obligations already scheduled', amount: -emiOut },
        { label: 'SIPs', note: 'Planned SIP deductions due this month', amount: -sipOut },
        { label: 'Premiums', note: 'Insurance or investment premium due dates', amount: -premiumOut },
        { label: 'Loan Payables', note: 'Borrowed personal loans due this month', amount: -loanOut },
      ].filter(line => Math.abs(line.amount) > 0),
      billOut,
      emiOut,
      sipOut,
      premiumOut,
      loanIn,
      loanOut,
    };
  }

  function calculateHealthScore({ savings, goals, investments, loans, todayBoard, cashflow, sipFunds, emis }) {
    const overdueEvents = todayBoard.overdueCount;
    const paymentDiscipline = clamp(100 - Math.min(60, overdueEvents * 14), 25, 100);

    const datedGoals = goals.filter(goal => goal.deadline && safeNumber(goal.current) < safeNumber(goal.target));
    const goalRatios = datedGoals.map(goal => {
      const required = getRequiredMonthly(goal);
      const planned = safeNumber(goal.monthlyPlan);
      return required <= 0 ? 1 : planned / required;
    });
    const goalGapTotal = datedGoals.reduce((sum, goal) => {
      const gap = Math.max(0, getRequiredMonthly(goal) - safeNumber(goal.monthlyPlan));
      return sum + gap;
    }, 0);
    const goalMomentum = datedGoals.length
      ? clamp(Math.round((goalRatios.reduce((sum, ratio) => sum + ratio, 0) / datedGoals.length) * 85), 20, 100)
      : clamp((goals.length ? 78 : 65) + (safeNumber(savings) > 0 ? 7 : 0), 40, 100);

    const wealthBuilder = clamp(
      (safeNumber(investments.total) > 0 ? 35 : 10) +
      (sipFunds.length > 0 ? 25 : 0) +
      (safeNumber(savings) > 0 ? 20 : 0) +
      (goals.length > 0 ? 20 : 0),
      20,
      100
    );

    const emiBurden = emis.reduce((sum, item) => sum + safeNumber(getNextDueEmiAmount(item)), 0);
    const debtPressureBase = loans.net >= 0 ? 80 : 62;
    const debtPressure = clamp(
      debtPressureBase -
      Math.min(24, overdueEvents * 6) +
      (safeNumber(savings) >= cashflow.totalOutflows ? 10 : 0) -
      (emiBurden > 0 && cashflow.totalOutflows > 0 ? 8 : 0),
      20,
      100
    );

    const score = Math.round(
      paymentDiscipline * 0.35 +
      goalMomentum * 0.25 +
      wealthBuilder * 0.2 +
      debtPressure * 0.2
    );

    const level = score >= 85 ? 'Strong' : score >= 70 ? 'Stable' : score >= 55 ? 'Watch' : 'Action Needed';
    const summary = score >= 85
      ? 'Commitments are under control and your saving/investment systems look healthy.'
      : score >= 70
        ? 'Finances look stable, but a few improvements would make the plan more resilient.'
        : score >= 55
          ? 'There is visible progress, but missed payments or underfunded goals are dragging momentum.'
          : 'Urgent follow-up is needed on overdue items or funding gaps to avoid slippage.';

    const reasons = [];
    if (overdueEvents > 0) reasons.push({ icon: '🚨', text: 'Overdue items are the biggest drag on the score right now.' });
    if (goalGapTotal > 0) reasons.push({ icon: '🎯', text: `Dated goals are short by roughly ${Helpers.formatINR(Math.round(goalGapTotal))} per month.` });
    if (cashflow.netScheduled < 0) reasons.push({ icon: '📉', text: `Scheduled outflows are ahead of inflows by ${Helpers.formatINR(Math.round(Math.abs(cashflow.netScheduled)))} this month.` });
    if (!reasons.length) reasons.push({ icon: '✅', text: 'No major structural stress was detected from the trackers currently filled in.' });

    return {
      score,
      level,
      summary,
      goalGapTotal,
      metrics: [
        { label: 'Payment Discipline', score: paymentDiscipline, note: overdueEvents ? `${overdueEvents} overdue item${overdueEvents > 1 ? 's' : ''} detected.` : 'No overdue commitments right now.' },
        { label: 'Goal Momentum', score: goalMomentum, note: datedGoals.length ? `${datedGoals.length} dated goal${datedGoals.length > 1 ? 's are' : ' is'} being tracked.` : 'No dated goals, so this stays neutral.' },
        { label: 'Wealth Building', score: wealthBuilder, note: safeNumber(investments.total) > 0 ? 'Savings and investments are active.' : 'Add investments or contributions to improve long-term strength.' },
        { label: 'Debt Pressure', score: debtPressure, note: loans.net >= 0 ? 'Receivables are stronger than payables.' : 'Payables and EMIs are weighing on flexibility.' },
      ],
      reasons,
    };
  }

  function getBills() {
    return Storage.get('bills', []);
  }

  function getSipFunds() {
    return Storage.get('sip_tracker_funds', []);
  }

  function getInvestments() {
    return Storage.get('investments_records', []);
  }

  function getLoans() {
    return Storage.get('loans_records', []);
  }

  function getEmiItems() {
    return [
      ...Storage.get('credit_card_emi_tracker', []),
      ...Storage.get('personal_loan_emi_tracker', []),
    ];
  }

  function getMonthlyEmiOutflow(items, start, end) {
    return items.reduce((sum, item) => {
      if (Array.isArray(item.installments) && item.installments.length) {
        return sum + item.installments
          .filter(inst => (inst.paymentState || 'unpaid') !== 'paid' && inst.dueDate >= start && inst.dueDate <= end)
          .reduce((innerSum, inst) => innerSum + safeNumber(inst.emiAmount), 0);
      }

      if (item.dueDate >= start && item.dueDate <= end && item.paymentState !== 'paid') {
        return sum + safeNumber(item.emiAmount);
      }
      return sum;
    }, 0);
  }

  function getNextDueEmiEntry(item) {
    if (Array.isArray(item.installments) && item.installments.length) {
      const next = item.installments
        .filter(inst => (inst.paymentState || 'unpaid') !== 'paid' && inst.dueDate)
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate))[0];
      if (!next) return null;
      return {
        title: item.name || item.bank || 'EMI installment',
        detail: `${item.bank || 'EMI'} • Next installment`,
        amount: safeNumber(next.emiAmount),
        date: next.dueDate,
        icon: '🏦',
        accent: '#e0f2fe',
      };
    }

    if (!item.dueDate || item.paymentState === 'paid') return null;
    return {
      title: item.name || item.bank || 'EMI payment',
      detail: `${item.bank || 'EMI'} • Upcoming payment`,
      amount: safeNumber(item.emiAmount),
      date: item.dueDate,
      icon: '🏦',
      accent: '#e0f2fe',
    };
  }

  function getNextDueEmiAmount(item) {
    const entry = getNextDueEmiEntry(item);
    return entry ? safeNumber(entry.amount) : 0;
  }

  function getLoanInterest(loan) {
    const principal = safeNumber(loan.principal);
    const rate = safeNumber(loan.interestRate);
    const dateGiven = loan.dateGiven || Helpers.todayISO();
    const dueDate = loan.dueDate || Helpers.todayISO();
    const years = Math.max(0, toDate(dueDate) - toDate(dateGiven)) / (365.25 * 24 * 3600 * 1000);

    if (loan.interestType === 'compound') {
      const n = { monthly: 12, quarterly: 4, 'half-yearly': 2, yearly: 1 }[loan.compoundFrequency] || 12;
      const r = rate / 100;
      return principal * Math.pow(1 + r / n, n * years) - principal;
    }

    return (principal * rate * years) / 100;
  }

  function getLoanBalance(loan) {
    const total = safeNumber(loan.principal) + getLoanInterest(loan);
    return Math.max(0, total - safeNumber(loan.amountPaid));
  }

  function getRequiredMonthly(goal) {
    if (!goal.deadline) return 0;
    const remaining = Math.max(0, safeNumber(goal.target) - safeNumber(goal.current));
    if (!remaining) return 0;
    const monthsLeft = Math.max(1, Math.ceil(daysUntil(goal.deadline) / 30));
    return remaining / monthsLeft;
  }

  function getDueMeta(dateStr) {
    const diff = daysUntil(dateStr);
    if (diff < 0) return { label: `${Math.abs(diff)} day${Math.abs(diff) === 1 ? '' : 's'} overdue`, color: 'var(--clr-danger)', rank: 0 };
    if (diff === 0) return { label: 'Due today', color: 'var(--clr-warning)', rank: 1 };
    if (diff <= 7) return { label: `Due in ${diff} day${diff === 1 ? '' : 's'}`, color: '#0f766e', rank: 2 };
    return { label: Helpers.formatDate(dateStr), color: 'var(--clr-text-muted)', rank: 3 };
  }

  function daysUntil(dateStr) {
    return Math.round((toDate(dateStr) - toDate(Helpers.todayISO())) / (24 * 3600 * 1000));
  }

  function toDate(dateStr) {
    return new Date(`${dateStr}T00:00:00`);
  }

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function safeNumber(value) {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }

  function escHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  return { render };
})();
