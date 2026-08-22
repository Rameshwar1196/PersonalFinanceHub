/**
 * Shared utility helpers
 */
const Helpers = (() => {
  const INR = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });
  const INR2 = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 2, maximumFractionDigits: 2 });

  function formatINR(amount) {
    return INR.format(amount);
  }

  function formatINR2(amount) {
    return INR2.format(amount);
  }

  function formatDate(dateStr) {
    if (!dateStr) return '-';
    const d = new Date(dateStr + 'T00:00:00');
    return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  }

  function todayISO() {
    return new Date().toISOString().split('T')[0];
  }

  function isValidISODate(dateStr) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
    const [year, month, day] = dateStr.split('-').map(Number);
    if (year < 1000 || year > 9999 || month < 1 || month > 12 || day < 1 || day > 31) return false;
    const date = new Date(dateStr + 'T00:00:00');
    return !Number.isNaN(date.getTime()) &&
      date.getFullYear() === year &&
      date.getMonth() + 1 === month &&
      date.getDate() === day;
  }

  function enforceDateInput(inputId) {
    const input = document.getElementById(inputId);
    if (!input) return;
    input.setAttribute('min', '1000-01-01');
    input.setAttribute('max', '9999-12-31');
    const syncState = () => {
      const value = input.value || '';
      if (!value) {
        input.classList.remove('input-error');
        input.setCustomValidity('');
        return;
      }
      if (isValidISODate(value)) {
        input.classList.remove('input-error');
        input.setCustomValidity('');
        return;
      }
      input.classList.add('input-error');
      input.setCustomValidity('Enter a valid date. Year must be exactly 4 digits.');
    };
    input.addEventListener('input', syncState);
    input.addEventListener('change', syncState);
    syncState();
  }

  function monthLabel(dateStr) {
    const d = new Date(dateStr + 'T00:00:00');
    return d.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' });
  }

  function uid() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  }

  function toast(message, type = 'default') {
    const el = document.getElementById('toast');
    el.textContent = message;
    el.className = 'toast ' + type;
    clearTimeout(el._timer);
    el._timer = setTimeout(() => el.classList.add('hidden'), 3000);
  }

  function percent(value, total) {
    if (!total) return 0;
    return Math.min(100, Math.round((value / total) * 100));
  }

  function clampColor(pct) {
    if (pct >= 90) return 'danger';
    if (pct >= 70) return 'warning';
    return 'success';
  }

  function getMonthRange(monthStr) {
    // monthStr: "YYYY-MM"
    const [year, month] = monthStr.split('-').map(Number);
    const start = new Date(year, month - 1, 1).toISOString().split('T')[0];
    const end   = new Date(year, month, 0).toISOString().split('T')[0];
    return { start, end };
  }

  function currentMonthStr() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    return `${y}-${m}`;
  }

  /**
   * Makes a header toggle the visibility of its following sibling elements.
   * options: { key: persistence id, title: element to receive the chevron, items: explicit elements }
   */
  function makeCollapsible(header, options = {}) {
    if (!header || header.dataset.pfhCollapsible) return;
    header.dataset.pfhCollapsible = '1';
    const titleEl = options.title || header;

    let items = options.items;
    if (!items) {
      items = [];
      let node = header.nextElementSibling;
      while (node) {
        if (node.classList.contains('modal-overlay')) break;
        items.push(node);
        node = node.nextElementSibling;
      }
    }
    if (!items.length) return;

    const chevron = document.createElement('span');
    chevron.className = 'pfh-collapse-chevron';
    chevron.textContent = '\u25BE';
    titleEl.appendChild(chevron);
    header.classList.add('pfh-collapse-header');
    titleEl.setAttribute('role', 'button');
    titleEl.setAttribute('tabindex', '0');

    const storageKey = options.key ? 'pfh_collapse_' + options.key : null;
    const stored = storageKey ? localStorage.getItem(storageKey) : null;
    // Sections start collapsed unless the user expanded them before.
    let collapsed = stored !== null ? stored === '1' : options.defaultCollapsed !== false;

    const apply = () => {
      items.forEach(el => el.classList.toggle('pfh-collapse-hidden', collapsed));
      chevron.classList.toggle('is-collapsed', collapsed);
      titleEl.setAttribute('aria-expanded', String(!collapsed));
      titleEl.title = collapsed ? 'Click to expand this section' : 'Click to collapse this section';
    };
    const toggle = () => {
      collapsed = !collapsed;
      apply();
      if (storageKey) localStorage.setItem(storageKey, collapsed ? '1' : '0');
    };

    header.addEventListener('click', e => {
      if (e.target.closest('button, a, input, select, textarea, label')) return;
      toggle();
    });
    titleEl.addEventListener('keydown', e => {
      if (e.target !== titleEl || (e.key !== 'Enter' && e.key !== ' ')) return;
      e.preventDefault();
      toggle();
    });
    apply();
  }

  return { formatINR, formatINR2, formatDate, todayISO, isValidISODate, enforceDateInput, monthLabel, uid, toast, percent, clampColor, getMonthRange, currentMonthStr, makeCollapsible };
})();
