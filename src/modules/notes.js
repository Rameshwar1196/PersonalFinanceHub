/**
 * Notes Module
 */
const NotesModule = (() => {
  const NOTES_KEY = 'notes_items';
  const MAX_ATTACHMENT_SIZE = 1.5 * 1024 * 1024;
  const NOTE_CATEGORIES = ['General', 'Idea', 'Task', 'Reminder', 'Meeting', 'Reference'];
  const NOTE_COLORS = [
    { value: '', label: 'None' },
    { value: 'red', label: '🔴 Red' },
    { value: 'yellow', label: '🟡 Yellow' },
    { value: 'green', label: '🟢 Green' },
    { value: 'blue', label: '🔵 Blue' },
    { value: 'purple', label: '🟣 Purple' },
  ];

  let editingNoteId = '';
  let editingAttachments = [];
  let pendingAttachmentFiles = [];
  let currentQuery = '';
  let currentFilter = 'all';
  let draggedNoteId = '';
  let showCompletedNotes = true;
  let pinnedFirst = true;
  let editingTable = null;
  let inlineEditingTableNoteId = '';
  let inlineEditingTable = null;

  function render() {
    const container = document.getElementById('module-container');
    container.innerHTML = `
      <div class="section-header">
        <h2 class="section-title">📝 Notes</h2>
        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
          <span class="badge badge-info">Temporary + Working Notes</span>
          <button type="button" id="notes-add-btn" class="btn btn-primary btn-sm">Add Note</button>
        </div>
      </div>

      <div class="three-col" style="margin-bottom:20px;">
        <div class="card notes-stat-card">
          <div class="card-title">Total Notes</div>
          <div class="card-value" id="notes-total-count">0</div>
        </div>
        <div class="card notes-stat-card">
          <div class="card-title">Open</div>
          <div class="card-value" id="notes-open-count">0</div>
        </div>
        <div class="card notes-stat-card">
          <div class="card-title">Completed</div>
          <div class="card-value" id="notes-completed-count">0</div>
        </div>
      </div>

      <div class="card" style="margin-bottom:20px;">
        <div class="section-header" style="margin-bottom:10px;align-items:flex-start;gap:12px;">
          <div>
            <div class="card-title" style="margin-bottom:6px;">Working Space</div>
            <div style="font-size:13px;color:var(--clr-text-muted);line-height:1.65;">
              Capture quick thoughts, temporary plans, screenshots, files, and simple tables. Notes are saved per logged-in user.
            </div>
          </div>
          <span class="badge badge-primary">Local-first</span>
        </div>
        <div class="notes-quick-actions">
          <button type="button" id="notes-quick-add" class="btn btn-primary btn-sm">Add Note</button>
          <button type="button" id="notes-toggle-completed" class="btn btn-outline btn-sm" aria-pressed="true">Hide Completed: Off</button>
          <button type="button" id="notes-toggle-pinned" class="btn btn-outline btn-sm" aria-pressed="true">Pinned First: On</button>
          <button type="button" id="notes-help-open" class="btn btn-link btn-sm notes-help-link">How Notes Works</button>
        </div>
      </div>

      <div class="card" style="margin-bottom:20px;">
        <div class="notes-toolbar">
          <div class="notes-toolbar-search">
            <label class="form-label" for="notes-search" style="margin-bottom:6px;">Search Notes</label>
            <input type="text" id="notes-search" class="form-control" placeholder="Search title, body, table, checklist, or attachment name" />
          </div>
          <div class="notes-toolbar-filter">
            <label class="form-label" for="notes-filter" style="margin-bottom:6px;">Filter</label>
            <select id="notes-filter" class="form-control">
              <option value="all">All Notes</option>
              <option value="open">Open</option>
              <option value="completed">Completed</option>
              <option value="pinned">Pinned</option>
            </select>
          </div>
          <div class="notes-toolbar-actions">
            <button type="button" id="notes-export-pdf" class="btn btn-outline btn-sm">Export PDF</button>
            <button type="button" id="notes-export-excel" class="btn btn-outline btn-sm">Export Excel</button>
          </div>
        </div>
      </div>

      <div id="notes-list" class="notes-grid"></div>

      <div id="notes-modal" class="modal-overlay" style="display:none;">
        <div class="modal notes-modal" style="max-width:900px;">
          <div class="modal-header">
            <h3 class="modal-title" id="notes-modal-title">Add Note</h3>
            <button type="button" class="modal-close" id="notes-modal-close">✕</button>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="notes-title">Title</label>
              <input type="text" id="notes-title" class="form-control" placeholder="Quick reminder, meeting note, follow-up idea..." />
            </div>
            <div class="form-group">
              <label class="form-label" for="notes-category">Category</label>
              <select id="notes-category" class="form-control">
                ${NOTE_CATEGORIES.map(category => `<option value="${category}">${category}</option>`).join('')}
              </select>
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="notes-completed">Status</label>
              <select id="notes-completed" class="form-control">
                <option value="false">Open</option>
                <option value="true">Completed</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="notes-checklist-text">Checklist Builder</label>
              <textarea id="notes-checklist-text" class="form-control" rows="3" placeholder="[ ] Prepare draft&#10;[x] Share screenshot&#10;[ ] Follow up with owner"></textarea>
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="notes-due-date">Due Date <span style="font-weight:400;color:var(--clr-text-muted);">(optional)</span></label>
              <input type="date" id="notes-due-date" class="form-control" />
            </div>
            <div class="form-group">
              <label class="form-label" for="notes-color">Color Label</label>
              <select id="notes-color" class="form-control">
                ${NOTE_COLORS.map(c => `<option value="${c.value}">${c.label}</option>`).join('')}
              </select>
            </div>
          </div>

          <div class="form-group">
            <label class="form-label" for="notes-body">Note Body</label>
            <textarea id="notes-body" class="form-control" rows="6" placeholder="Write anything temporary or important here..."></textarea>
          </div>

          <div class="form-group">
            <div style="display:flex;gap:8px;align-items:center;justify-content:space-between;flex-wrap:wrap;">
              <label class="form-label" style="margin:0;">Table Builder</label>
              <div style="display:flex;gap:8px;flex-wrap:wrap;">
                <button type="button" id="notes-table-build-btn" class="btn btn-outline btn-sm">Create Table</button>
                <button type="button" id="notes-table-clear-btn" class="btn btn-outline btn-sm">Clear Table</button>
              </div>
            </div>
            <div id="notes-table-editor" class="notes-table-editor"></div>
            <div style="font-size:12px;color:var(--clr-text-muted);margin-top:6px;">Create a table, then edit cells directly. You can add or remove rows and columns.</div>
          </div>

          <div class="form-group">
            <label class="form-label" for="notes-attachments">Files / Screenshot</label>
            <input type="file" id="notes-attachments" class="form-control" multiple accept="image/*,.pdf,.txt,.csv,.doc,.docx,.xls,.xlsx" />
            <div style="font-size:12px;color:var(--clr-text-muted);margin-top:6px;">Each attachment is limited to 1.5 MB for reliable browser storage.</div>
          </div>

          <div id="notes-attachment-draft-list" class="notes-draft-attachments"></div>

          <div style="display:flex;justify-content:flex-end;gap:10px;margin-top:16px;">
            <button type="button" class="btn btn-outline" id="notes-cancel-btn">Cancel</button>
            <button type="button" class="btn btn-primary" id="notes-save-btn">Save Note</button>
          </div>
        </div>
      </div>

      <div id="notes-help-modal" class="modal-overlay" style="display:none;">
        <div class="modal" style="max-width:560px;">
          <div class="modal-header">
            <h3 class="modal-title">Notes Quick Guide</h3>
            <button type="button" class="modal-close" id="notes-help-close">✕</button>
          </div>
          <div style="display:grid;gap:10px;font-size:13px;color:var(--clr-text-muted);line-height:1.6;">
            <p style="margin:0;"><strong style="color:var(--clr-text);">Add / edit / delete:</strong> use card actions on each note.</p>
            <p style="margin:0;"><strong style="color:var(--clr-text);">Complete:</strong> click Mark Completed, then filter from the toolbar.</p>
            <p style="margin:0;"><strong style="color:var(--clr-text);">Pin:</strong> use Pin to Top to keep key notes first.</p>
            <p style="margin:0;"><strong style="color:var(--clr-text);">Attach:</strong> Attach File opens the note form and file picker.</p>
            <p style="margin:0;"><strong style="color:var(--clr-text);">Table:</strong> Insert Table asks for columns/rows and creates an editable grid.</p>
          </div>
          <div style="display:flex;justify-content:flex-end;margin-top:14px;">
            <button type="button" class="btn btn-primary" id="notes-help-done">Got it</button>
          </div>
        </div>
      </div>
    `;

    bindEvents();
    renderNotes();
  }

  function bindEvents() {
    document.getElementById('notes-add-btn')?.addEventListener('click', () => openModal());
    document.getElementById('notes-quick-add')?.addEventListener('click', () => openModal());
    document.getElementById('notes-toggle-completed')?.addEventListener('click', toggleShowCompleted);
    document.getElementById('notes-toggle-pinned')?.addEventListener('click', togglePinnedFirst);
    document.getElementById('notes-help-open')?.addEventListener('click', openHelpModal);
    document.getElementById('notes-help-close')?.addEventListener('click', closeHelpModal);
    document.getElementById('notes-help-done')?.addEventListener('click', closeHelpModal);
    document.getElementById('notes-help-modal')?.addEventListener('click', event => {
      if (event.target?.id === 'notes-help-modal') {
        closeHelpModal();
      }
    });
    document.getElementById('notes-modal-close')?.addEventListener('click', closeModal);
    document.getElementById('notes-cancel-btn')?.addEventListener('click', closeModal);
    document.getElementById('notes-save-btn')?.addEventListener('click', async () => {
      await saveNote();
    });
    document.getElementById('notes-table-build-btn')?.addEventListener('click', buildTableByPrompt);
    document.getElementById('notes-table-clear-btn')?.addEventListener('click', () => {
      if (!editingTable) return;
      if (!confirm('Clear the table? All table data will be lost.')) return;
      editingTable = null;
      renderTableEditor();
    });
    document.getElementById('notes-table-editor')?.addEventListener('input', handleTableEditorInput);
    document.getElementById('notes-table-editor')?.addEventListener('click', handleTableEditorAction);
    document.getElementById('notes-attachments')?.addEventListener('change', handleAttachmentSelection);
    document.getElementById('notes-attachment-draft-list')?.addEventListener('click', handleDraftAttachmentAction);
    document.getElementById('notes-list')?.addEventListener('click', handleNoteAction);
    document.getElementById('notes-list')?.addEventListener('change', handleChecklistToggle);
    document.getElementById('notes-list')?.addEventListener('input', handleInlineTableInput);
    document.getElementById('notes-list')?.addEventListener('dragstart', handleDragStart);
    document.getElementById('notes-list')?.addEventListener('dragover', handleDragOver);
    document.getElementById('notes-list')?.addEventListener('drop', handleDrop);
    document.getElementById('notes-list')?.addEventListener('dragend', handleDragEnd);
    document.getElementById('notes-search')?.addEventListener('input', event => {
      currentQuery = String(event.target.value || '').trim().toLowerCase();
      renderNotes();
    });
    document.getElementById('notes-filter')?.addEventListener('change', event => {
      currentFilter = String(event.target.value || 'all');
      renderNotes();
    });
    document.getElementById('notes-export-pdf')?.addEventListener('click', exportNotesPdf);
    document.getElementById('notes-export-excel')?.addEventListener('click', exportNotesExcel);
    updateQuickActionUi();
  }

  function getNotes() {
    const notes = Storage.get(NOTES_KEY, []);
    if (!Array.isArray(notes)) return [];

    let didNormalize = false;
    const normalizedNotes = notes.map((note, index) => {
      const result = normalizeNote(note, index);
      if (result.changed) {
        didNormalize = true;
      }
      return result.note;
    });

    if (didNormalize) {
      saveNotes(normalizedNotes);
    }

    return normalizedNotes;
  }

  function saveNotes(notes) {
    Storage.set(NOTES_KEY, notes);
  }

  function normalizeNote(note, index) {
    const rawNote = note && typeof note === 'object' ? note : {};
    let changed = rawNote !== note;
    const checklist = Array.isArray(rawNote.checklist)
      ? rawNote.checklist.map(item => ({
        id: item?.id || Helpers.uid(),
        text: String(item?.text || '').trim(),
        completed: !!item?.completed,
      })).filter(item => item.text)
      : [];
    const attachments = Array.isArray(rawNote.attachments)
      ? rawNote.attachments.map(item => normalizeAttachment(item)).filter(Boolean)
      : [];
    const table = normalizeTable(rawNote.table);

    changed = changed
      || !rawNote.id
      || typeof rawNote.title !== 'string'
      || typeof rawNote.body !== 'string'
      || !rawNote.category
      || typeof rawNote.color !== 'string'
      || typeof rawNote.dueDate !== 'string'
      || typeof rawNote.completed !== 'boolean'
      || typeof rawNote.pinned !== 'boolean'
      || !Number.isFinite(rawNote.sortOrder)
      || !Array.isArray(rawNote.checklist)
      || checklist.length !== rawNote.checklist.length
      || !Array.isArray(rawNote.attachments)
      || attachments.length !== rawNote.attachments.length
      || (!!table) !== (!!rawNote.table);

    return {
      changed,
      note: {
        ...rawNote,
        id: rawNote.id || Helpers.uid(),
        title: String(rawNote.title || '').trim(),
        body: String(rawNote.body || ''),
        category: rawNote.category || 'General',
        color: rawNote.color || '',
        dueDate: rawNote.dueDate || '',
        completed: !!rawNote.completed,
        pinned: !!rawNote.pinned,
        sortOrder: Number.isFinite(rawNote.sortOrder) ? rawNote.sortOrder : index + 1,
        checklist,
        table,
        attachments,
        createdAt: rawNote.createdAt || new Date().toISOString(),
        updatedAt: rawNote.updatedAt || rawNote.createdAt || new Date().toISOString(),
      },
    };
  }

  function normalizeAttachment(attachment) {
    if (!attachment || typeof attachment !== 'object' || !attachment.dataUrl) return null;
    return {
      ...attachment,
      id: attachment.id || Helpers.uid(),
      name: String(attachment.name || 'Attachment'),
      type: String(attachment.type || 'application/octet-stream'),
      size: Number(attachment.size) || 0,
      isImage: typeof attachment.isImage === 'boolean'
        ? attachment.isImage
        : String(attachment.type || '').startsWith('image/'),
      dataUrl: String(attachment.dataUrl || ''),
    };
  }

  function normalizeTable(table) {
    if (!table || typeof table !== 'object' || !Array.isArray(table.headers)) return null;

    const headers = table.headers.map(cell => String(cell || '').trim()).filter(Boolean);
    if (!headers.length) return null;

    const rows = Array.isArray(table.rows)
      ? table.rows.map(row => headers.map((_, index) => String(row?.[index] || '').trim()))
      : [];

    return { headers, rows };
  }

  function renderNotes() {
    const notes = getNotes();
    const visibleNotes = getVisibleNotes(notes);
    const listEl = document.getElementById('notes-list');
    if (!listEl) return;
    updateQuickActionUi();

    const searchEl = document.getElementById('notes-search');
    const filterEl = document.getElementById('notes-filter');
    if (searchEl && searchEl.value !== currentQuery) searchEl.value = currentQuery;
    if (filterEl && filterEl.value !== currentFilter) filterEl.value = currentFilter;

    document.getElementById('notes-total-count').textContent = String(notes.length);
    document.getElementById('notes-open-count').textContent = String(notes.filter(note => !note.completed).length);
    document.getElementById('notes-completed-count').textContent = String(notes.filter(note => note.completed).length);

    if (!notes.length) {
      listEl.innerHTML = '<div class="empty-state card"><span class="empty-state-icon">🗒️</span><p class="empty-state-text">No notes yet. Add your first temporary note, checklist, table, or screenshot.</p></div>';
      return;
    }

    if (!visibleNotes.length) {
      listEl.innerHTML = '<div class="empty-state card"><span class="empty-state-icon">🔎</span><p class="empty-state-text">No notes match the current search or filter.</p></div>';
      return;
    }

    listEl.innerHTML = visibleNotes.map(renderNoteCard).join('');
  }

  function getVisibleNotes(notes) {
    return notes
      .filter(note => matchesFilter(note) && matchesQuery(note))
      .slice()
      .sort((a, b) => {
        if (pinnedFirst && !!b.pinned !== !!a.pinned) return Number(b.pinned) - Number(a.pinned);
        if ((a.sortOrder || 0) !== (b.sortOrder || 0)) return (a.sortOrder || 0) - (b.sortOrder || 0);
        return String(b.updatedAt || '').localeCompare(String(a.updatedAt || ''));
      });
  }

  function matchesFilter(note) {
    if (!showCompletedNotes && !!note.completed) return false;
    if (currentFilter === 'open') return !note.completed;
    if (currentFilter === 'completed') return !!note.completed;
    if (currentFilter === 'pinned') return !!note.pinned;
    return true;
  }

  function updateQuickActionUi() {
    const completedToggle = document.getElementById('notes-toggle-completed');
    if (completedToggle) {
      completedToggle.textContent = showCompletedNotes ? 'Hide Completed: Off' : 'Hide Completed: On';
      completedToggle.setAttribute('aria-pressed', showCompletedNotes ? 'false' : 'true');
      completedToggle.classList.toggle('btn-primary', !showCompletedNotes);
      completedToggle.classList.toggle('btn-outline', showCompletedNotes);
    }

    const pinnedToggle = document.getElementById('notes-toggle-pinned');
    if (pinnedToggle) {
      pinnedToggle.textContent = `Pinned First: ${pinnedFirst ? 'On' : 'Off'}`;
      pinnedToggle.setAttribute('aria-pressed', pinnedFirst ? 'true' : 'false');
      pinnedToggle.classList.toggle('btn-primary', pinnedFirst);
      pinnedToggle.classList.toggle('btn-outline', !pinnedFirst);
    }
  }

  function toggleShowCompleted() {
    showCompletedNotes = !showCompletedNotes;
    if (!showCompletedNotes && (currentFilter === 'all' || currentFilter === 'completed')) {
      currentFilter = 'open';
    }
    if (showCompletedNotes && currentFilter === 'open') {
      currentFilter = 'all';
    }
    renderNotes();
  }

  function togglePinnedFirst() {
    pinnedFirst = !pinnedFirst;
    renderNotes();
  }

  function matchesQuery(note) {
    if (!currentQuery) return true;
    const tableText = note.table
      ? [note.table.headers || [], ...(note.table.rows || [])].flat().join(' ')
      : '';
    const attachmentText = Array.isArray(note.attachments) ? note.attachments.map(item => item.name || '').join(' ') : '';
    const checklistText = Array.isArray(note.checklist) ? note.checklist.map(item => item.text || '').join(' ') : '';
    const haystack = [note.title, note.body, note.category, tableText, checklistText, attachmentText].join(' ').toLowerCase();
    return haystack.includes(currentQuery);
  }

  function renderNoteCard(note) {
    const isInlineTableEditing = inlineEditingTableNoteId === note.id;
    const hasExpandable = !!(note.body || (Array.isArray(note.checklist) && note.checklist.length) || note.table || (Array.isArray(note.attachments) && note.attachments.length));
    const bodyHtml = note.body
      ? `<div class="notes-card-body">${escapeHtml(note.body).replace(/\n/g, '<br/>')}</div>`
      : '';
    const tableHtml = note.table
      ? renderTable(note.table, note.id, isInlineTableEditing)
      : (isInlineTableEditing ? renderTable({ headers: [], rows: [] }, note.id, true) : '');
    const checklistHtml = Array.isArray(note.checklist) && note.checklist.length
      ? `
        <div class="notes-checklist-wrap">
          <div class="notes-checklist-title">Checklist</div>
          <div class="notes-checklist-list">
            ${note.checklist.map(item => `
              <label class="notes-checklist-item ${item.completed ? 'is-completed' : ''}">
                <input type="checkbox" data-note-id="${note.id}" data-checklist-id="${item.id}" ${item.completed ? 'checked' : ''} />
                <span>${escapeHtml(item.text)}</span>
              </label>
            `).join('')}
          </div>
        </div>
      `
      : '';
    const attachmentsHtml = Array.isArray(note.attachments) && note.attachments.length
      ? `<div class="notes-attachment-grid">${note.attachments.map(renderAttachment).join('')}</div>`
      : '';

    const colorClass = note.color ? `notes-color-${note.color}` : '';
    const dueBadgeHtml = getDueBadgeHtml(note.dueDate);

    return `
      <div class="card notes-card ${note.completed ? 'is-completed' : ''} ${colorClass}" data-note-id="${note.id}" draggable="true">
        <div class="notes-card-header">
          <div>
            <div class="notes-card-title-row">
              <span class="notes-drag-handle" title="Drag to reorder">⋮⋮</span>
              <div class="notes-card-title">${escapeHtml(note.title || 'Untitled Note')}</div>
            </div>
            <div class="notes-card-meta">Updated ${formatNoteDate(note.updatedAt || note.createdAt)}${note.completed ? ' • Completed' : ' • Open'}</div>
          </div>
          <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;justify-content:flex-end;">
            ${dueBadgeHtml}
            <span class="badge badge-info">${escapeHtml(note.category || 'General')}</span>
            ${note.pinned ? '<span class="badge badge-primary">Pinned</span>' : ''}
            <span class="badge ${note.completed ? 'badge-success' : 'badge-warning'}">${note.completed ? 'Completed' : 'Open'}</span>
            ${hasExpandable ? `<button type="button" class="btn btn-outline btn-sm notes-toggle-btn" data-action="toggle-expand" data-id="${note.id}">Show less</button>` : ''}
          </div>
        </div>

        <div class="notes-card-collapsible" data-collapsible-id="${note.id}">
          ${bodyHtml}
          ${checklistHtml}
          ${tableHtml}
          ${attachmentsHtml}
        </div>

        <div class="notes-card-actions">
          ${(note.table || isInlineTableEditing)
            ? `<button type="button" class="btn btn-outline btn-sm" data-action="${isInlineTableEditing ? 'save-table-edit' : 'start-table-edit'}" data-id="${note.id}">${isInlineTableEditing ? 'Save Table' : 'Edit Table Inline'}</button>`
            : ''}
          ${isInlineTableEditing
            ? `<button type="button" class="btn btn-outline btn-sm" data-action="cancel-table-edit" data-id="${note.id}">Cancel Table</button>`
            : ''}
          <button type="button" class="btn btn-outline btn-sm" data-action="toggle-pin" data-id="${note.id}">${note.pinned ? 'Unpin' : 'Pin to Top'}</button>
          <button type="button" class="btn btn-outline btn-sm" data-action="toggle-complete" data-id="${note.id}">${note.completed ? 'Mark Open' : 'Mark Completed'}</button>
          <button type="button" class="btn btn-outline btn-sm" data-action="edit" data-id="${note.id}">Edit</button>
          <button type="button" class="btn btn-outline btn-sm" data-action="delete" data-id="${note.id}">Delete</button>
        </div>
      </div>
    `;
  }

  function getDueBadgeHtml(dueDate) {
    if (!dueDate) return '';
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const due = new Date(dueDate);
    const diffDays = Math.round((due - today) / 86400000);
    if (diffDays < 0) return `<span class="badge badge-danger" title="Due ${dueDate}">Overdue</span>`;
    if (diffDays === 0) return `<span class="badge badge-danger" title="Due today">Due Today</span>`;
    if (diffDays <= 3) return `<span class="badge badge-warning" title="Due ${dueDate}">Due in ${diffDays}d</span>`;
    return `<span class="badge badge-success" title="Due ${dueDate}">Due ${dueDate}</span>`;
  }

  function renderTable(table, noteId, isInlineEditing = false) {
    const sourceTable = isInlineEditing ? inlineEditingTable : table;
    const headers = Array.isArray(sourceTable?.headers) ? sourceTable.headers : [];
    const rows = Array.isArray(sourceTable?.rows) ? sourceTable.rows : [];
    if (!headers.length && !isInlineEditing) return '';

    if (isInlineEditing) {
      const safeHeaders = headers.length ? headers : ['Column 1'];
      const safeRows = rows.length ? rows : [Array.from({ length: safeHeaders.length }, () => '')];
      return `
        <div class="notes-inline-table-actions">
          <button type="button" class="btn btn-outline btn-sm" data-action="inline-table-add-row" data-id="${noteId}">+ Row</button>
          <button type="button" class="btn btn-outline btn-sm" data-action="inline-table-remove-row" data-id="${noteId}">- Row</button>
          <button type="button" class="btn btn-outline btn-sm" data-action="inline-table-add-column" data-id="${noteId}">+ Column</button>
          <button type="button" class="btn btn-outline btn-sm" data-action="inline-table-remove-column" data-id="${noteId}">- Column</button>
        </div>
        <div class="notes-table-wrap">
          <table class="data-table notes-edit-table">
            <thead>
              <tr>
                ${safeHeaders.map((cell, colIndex) => `<th><input type="text" class="form-control" data-inline-table-cell="header" data-note-id="${noteId}" data-col-index="${colIndex}" value="${escapeHtml(cell)}" /></th>`).join('')}
              </tr>
            </thead>
            <tbody>
              ${safeRows.map((row, rowIndex) => `
                <tr>
                  ${safeHeaders.map((_, colIndex) => `<td><input type="text" class="form-control" data-inline-table-cell="body" data-note-id="${noteId}" data-row-index="${rowIndex}" data-col-index="${colIndex}" value="${escapeHtml(row?.[colIndex] || '')}" /></td>`).join('')}
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;
    }

    return `
      <div class="notes-table-wrap">
        <table class="data-table">
          <thead>
            <tr>${headers.map(cell => `<th>${escapeHtml(cell)}</th>`).join('')}</tr>
          </thead>
          <tbody>
            ${rows.map(row => `<tr>${row.map(cell => `<td>${escapeHtml(cell)}</td>`).join('')}</tr>`).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  function renderAttachment(attachment) {
    if (attachment.isImage) {
      return `
        <a class="notes-attachment notes-attachment-image" href="${attachment.dataUrl}" download="${escapeHtml(attachment.name)}" target="_blank" rel="noopener">
          <img src="${attachment.dataUrl}" alt="${escapeHtml(attachment.name)}" />
          <span>${escapeHtml(attachment.name)}</span>
        </a>
      `;
    }

    return `
      <a class="notes-attachment" href="${attachment.dataUrl}" download="${escapeHtml(attachment.name)}" target="_blank" rel="noopener">
        <span class="notes-attachment-icon">📎</span>
        <span>${escapeHtml(attachment.name)}</span>
      </a>
    `;
  }

  function openModal(noteId = '', options = {}) {
    const modal = document.getElementById('notes-modal');
    if (!modal) return;

    editingNoteId = noteId;
    pendingAttachmentFiles = [];
    const note = noteId ? getNotes().find(entry => entry.id === noteId) : null;
    editingAttachments = Array.isArray(note?.attachments) ? note.attachments.map(item => ({ ...item })) : [];
    editingTable = cloneTable(note?.table);

    document.getElementById('notes-modal-title').textContent = note ? 'Edit Note' : 'Add Note';
    document.getElementById('notes-title').value = note?.title || '';
    document.getElementById('notes-category').value = note?.category || 'General';
    document.getElementById('notes-color').value = note?.color || '';
    document.getElementById('notes-due-date').value = note?.dueDate || '';
    document.getElementById('notes-body').value = note?.body || '';
    document.getElementById('notes-completed').value = note?.completed ? 'true' : 'false';
    document.getElementById('notes-checklist-text').value = stringifyChecklist(note?.checklist);
    document.getElementById('notes-attachments').value = '';

    renderTableEditor();
    renderDraftAttachments();
    modal.style.display = 'flex';

    if (options.focus === 'table') {
      if (options.promptTable || !editingTable) {
        buildTableByPrompt();
      }
      focusFirstTableInput();
      return;
    }

    if (options.focus === 'attachments') {
      document.getElementById('notes-attachments')?.click();
    }
  }

  function closeModal() {
    const modal = document.getElementById('notes-modal');
    if (!modal) return;
    modal.style.display = 'none';
    editingNoteId = '';
    editingAttachments = [];
    pendingAttachmentFiles = [];
    editingTable = null;
  }

  function openHelpModal() {
    const modal = document.getElementById('notes-help-modal');
    if (!modal) return;
    modal.style.display = 'flex';
  }

  function closeHelpModal() {
    const modal = document.getElementById('notes-help-modal');
    if (!modal) return;
    modal.style.display = 'none';
  }

  function buildTableByPrompt() {
    const columns = askTableSize('How many columns do you want?', editingTable?.headers?.length || 3);
    if (columns === null) return;
    const rows = askTableSize('How many rows do you want?', editingTable?.rows?.length || 3);
    if (rows === null) return;

    editingTable = {
      headers: Array.from({ length: columns }, (_, index) => `Column ${index + 1}`),
      rows: Array.from({ length: rows }, () => Array.from({ length: columns }, () => '')),
    };
    renderTableEditor();
    focusFirstTableInput();
  }

  function askTableSize(message, fallbackValue) {
    const raw = prompt(message, String(fallbackValue || 3));
    if (raw === null) return null;
    const value = parseInt(String(raw).trim(), 10);
    if (!Number.isFinite(value) || value < 1 || value > 20) {
      Helpers.toast('Use a number between 1 and 20.', 'warning');
      return null;
    }
    return value;
  }

  function cloneTable(table) {
    if (!table || !Array.isArray(table.headers) || !table.headers.length) return null;
    const headers = table.headers.map(cell => String(cell || '').trim() || 'Column');
    const rows = Array.isArray(table.rows)
      ? table.rows.map(row => headers.map((_, index) => String(row?.[index] || '')))
      : [];
    return { headers, rows };
  }

  function renderTableEditor() {
    const editor = document.getElementById('notes-table-editor');
    if (!editor) return;

    if (!editingTable || !Array.isArray(editingTable.headers) || !editingTable.headers.length) {
      editor.innerHTML = '<div class="notes-table-empty">No table yet. Click Create Table to start.</div>';
      return;
    }

    const headers = editingTable.headers;
    const rows = editingTable.rows || [];

    editor.innerHTML = `
      <div class="notes-table-controls">
        <button type="button" class="btn btn-outline btn-sm" data-table-action="add-row">+ Row</button>
        <button type="button" class="btn btn-outline btn-sm" data-table-action="remove-row">- Row</button>
        <button type="button" class="btn btn-outline btn-sm" data-table-action="add-column">+ Column</button>
        <button type="button" class="btn btn-outline btn-sm" data-table-action="remove-column">- Column</button>
      </div>
      <div class="notes-table-wrap">
        <table class="data-table notes-edit-table">
          <thead>
            <tr>
              ${headers.map((cell, colIndex) => `
                <th>
                  <input type="text" class="form-control" data-table-cell="header" data-col-index="${colIndex}" value="${escapeHtml(cell)}" />
                </th>
              `).join('')}
            </tr>
          </thead>
          <tbody>
            ${rows.map((row, rowIndex) => `
              <tr>
                ${headers.map((_, colIndex) => `
                  <td>
                    <input type="text" class="form-control" data-table-cell="body" data-row-index="${rowIndex}" data-col-index="${colIndex}" value="${escapeHtml(row?.[colIndex] || '')}" />
                  </td>
                `).join('')}
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  function handleTableEditorInput(event) {
    const input = event.target instanceof Element
      ? event.target.closest('input[data-table-cell]')
      : null;
    if (!input || !editingTable) return;

    const cellType = input.dataset.tableCell;
    const colIndex = parseInt(input.dataset.colIndex || '-1', 10);
    if (colIndex < 0) return;

    if (cellType === 'header') {
      editingTable.headers[colIndex] = input.value;
      return;
    }

    const rowIndex = parseInt(input.dataset.rowIndex || '-1', 10);
    if (rowIndex < 0 || !Array.isArray(editingTable.rows[rowIndex])) return;
    editingTable.rows[rowIndex][colIndex] = input.value;
  }

  function handleTableEditorAction(event) {
    const button = event.target instanceof Element
      ? event.target.closest('button[data-table-action]')
      : null;
    if (!button || !editingTable) return;

    const action = button.dataset.tableAction;
    if (action === 'add-row') {
      editingTable.rows.push(Array.from({ length: editingTable.headers.length }, () => ''));
      renderTableEditor();
      return;
    }

    if (action === 'remove-row') {
      if (!editingTable.rows.length) return;
      editingTable.rows.pop();
      renderTableEditor();
      return;
    }

    if (action === 'add-column') {
      const nextIndex = editingTable.headers.length + 1;
      editingTable.headers.push(`Column ${nextIndex}`);
      editingTable.rows = editingTable.rows.map(row => row.concat(''));
      renderTableEditor();
      return;
    }

    if (action === 'remove-column') {
      if (editingTable.headers.length <= 1) {
        Helpers.toast('At least one column is required.', 'warning');
        return;
      }
      editingTable.headers.pop();
      editingTable.rows = editingTable.rows.map(row => row.slice(0, editingTable.headers.length));
      renderTableEditor();
    }
  }

  function focusFirstTableInput() {
    const firstInput = document.querySelector('#notes-table-editor input[data-table-cell="header"]');
    firstInput?.focus();
    firstInput?.select();
  }

  function getCleanEditingTable() {
    return getCleanTable(editingTable);
  }

  function getCleanTable(tableDraft) {
    if (!tableDraft || !Array.isArray(tableDraft.headers) || !tableDraft.headers.length) return null;

    const headers = tableDraft.headers.map(cell => String(cell || '').trim());
    if (!headers.some(Boolean)) return null;

    const normalizedHeaders = headers.map((cell, index) => cell || `Column ${index + 1}`);
    const rows = Array.isArray(tableDraft.rows)
      ? tableDraft.rows
        .map(row => normalizedHeaders.map((_, index) => String(row?.[index] || '').trim()))
        .filter(row => row.some(Boolean))
      : [];

    return { headers: normalizedHeaders, rows };
  }

  async function saveNote() {
    const title = document.getElementById('notes-title')?.value.trim() || '';
    const category = document.getElementById('notes-category')?.value || 'General';
    const color = document.getElementById('notes-color')?.value || '';
    const dueDate = document.getElementById('notes-due-date')?.value || '';
    const body = document.getElementById('notes-body')?.value.trim() || '';
    const completed = document.getElementById('notes-completed')?.value === 'true';
    const checklistText = document.getElementById('notes-checklist-text')?.value || '';
    const table = getCleanEditingTable();

    if (!title && !body && !checklistText.trim() && !table && !editingAttachments.length && !pendingAttachmentFiles.length) {
      Helpers.toast('Add at least a title, note text, checklist, table, or attachment.', 'warning');
      return;
    }

    const newAttachments = [];
    for (const file of pendingAttachmentFiles) {
      const attachment = await fileToAttachment(file);
      if (attachment) newAttachments.push(attachment);
    }

    const checklist = parseChecklist(checklistText);
    const notes = getNotes();
    const existing = editingNoteId ? notes.find(note => note.id === editingNoteId) : null;
    const payload = {
      id: existing?.id || Helpers.uid(),
      title: title || 'Untitled Note',
      category,
      color,
      dueDate,
      body,
      completed,
      pinned: existing?.pinned || false,
      sortOrder: Number.isFinite(existing?.sortOrder)
        ? existing.sortOrder
        : getTopSortOrder(notes, existing?.pinned || false),
      checklist,
      table,
      attachments: editingAttachments.concat(newAttachments),
      createdAt: existing?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const nextNotes = existing
      ? notes.map(note => note.id === editingNoteId ? payload : note)
      : [payload, ...notes];

    saveNotes(nextNotes);
    closeModal();
    renderNotes();
    Helpers.toast(existing ? 'Note updated.' : 'Note added.', 'success');
  }

  async function handleAttachmentSelection(event) {
    const files = Array.from(event.target.files || []);
    if (!files.length) return;
    pendingAttachmentFiles = pendingAttachmentFiles.concat(files);
    event.target.value = '';
    renderDraftAttachments();
  }

  function handleDraftAttachmentAction(event) {
    const button = event.target.closest('button[data-kind]');
    if (!button) return;
    const kind = button.dataset.kind;
    const index = parseInt(button.dataset.index || '-1', 10);
    if (index < 0) return;

    if (kind === 'existing') {
      editingAttachments.splice(index, 1);
    } else if (kind === 'pending') {
      pendingAttachmentFiles.splice(index, 1);
    }

    renderDraftAttachments();
  }

  function renderDraftAttachments() {
    const el = document.getElementById('notes-attachment-draft-list');
    if (!el) return;

    const existing = editingAttachments.map((attachment, index) => `
      <div class="notes-draft-item">
        <div>
          <div class="notes-draft-title">${escapeHtml(attachment.name)}</div>
          <div class="notes-draft-meta">Saved attachment</div>
        </div>
        <button type="button" class="btn btn-outline btn-sm" data-kind="existing" data-index="${index}">Remove</button>
      </div>
    `);

    const pending = pendingAttachmentFiles.map((file, index) => `
      <div class="notes-draft-item">
        <div>
          <div class="notes-draft-title">${escapeHtml(file.name)}</div>
          <div class="notes-draft-meta">Pending upload • ${formatBytes(file.size || 0)}</div>
        </div>
        <button type="button" class="btn btn-outline btn-sm" data-kind="pending" data-index="${index}">Remove</button>
      </div>
    `);

    const items = existing.concat(pending);
    el.innerHTML = items.length
      ? `<div class="notes-draft-list">${items.join('')}</div>`
      : '';
  }

  function handleNoteAction(event) {
    const button = event.target instanceof Element
      ? event.target.closest('button[data-action]')
      : null;
    if (!button) return;
    const action = button.dataset.action;
    const id = button.dataset.id;
    const notes = getNotes();
    const note = notes.find(entry => entry.id === id);
    if (!note) return;

    if (action === 'edit') {
      openModal(id);
      return;
    }

    if (action === 'start-table-edit') {
      inlineEditingTableNoteId = id;
      inlineEditingTable = cloneTable(note.table) || { headers: ['Column 1'], rows: [['']] };
      renderNotes();
      return;
    }

    if (action === 'cancel-table-edit') {
      inlineEditingTableNoteId = '';
      inlineEditingTable = null;
      renderNotes();
      return;
    }

    if (action === 'save-table-edit') {
      if (inlineEditingTableNoteId !== id) return;
      const cleaned = getCleanTable(inlineEditingTable);
      if (!cleaned) {
        Helpers.toast('Table is empty. Add at least one header or value.', 'warning');
        return;
      }
      saveNotes(notes.map(entry => entry.id === id ? {
        ...entry,
        table: cleaned,
        updatedAt: new Date().toISOString(),
      } : entry));
      inlineEditingTableNoteId = '';
      inlineEditingTable = null;
      renderNotes();
      Helpers.toast('Table updated.', 'success');
      return;
    }

    if (action === 'inline-table-add-row') {
      if (inlineEditingTableNoteId !== id || !inlineEditingTable) return;
      inlineEditingTable.rows.push(Array.from({ length: inlineEditingTable.headers.length }, () => ''));
      renderNotes();
      return;
    }

    if (action === 'inline-table-remove-row') {
      if (inlineEditingTableNoteId !== id || !inlineEditingTable) return;
      if (!inlineEditingTable.rows.length) return;
      inlineEditingTable.rows.pop();
      renderNotes();
      return;
    }

    if (action === 'inline-table-add-column') {
      if (inlineEditingTableNoteId !== id || !inlineEditingTable) return;
      inlineEditingTable.headers.push(`Column ${inlineEditingTable.headers.length + 1}`);
      inlineEditingTable.rows = inlineEditingTable.rows.map(row => row.concat(''));
      renderNotes();
      return;
    }

    if (action === 'inline-table-remove-column') {
      if (inlineEditingTableNoteId !== id || !inlineEditingTable) return;
      if (inlineEditingTable.headers.length <= 1) {
        Helpers.toast('At least one column is required.', 'warning');
        return;
      }
      inlineEditingTable.headers.pop();
      inlineEditingTable.rows = inlineEditingTable.rows.map(row => row.slice(0, inlineEditingTable.headers.length));
      renderNotes();
      return;
    }

    if (action === 'toggle-expand') {
      const collapsible = document.querySelector(`.notes-card-collapsible[data-collapsible-id="${id}"]`);
      const toggleBtn = button;
      if (!collapsible) return;
      const isCollapsed = collapsible.classList.toggle('is-collapsed');
      toggleBtn.textContent = isCollapsed ? 'Show more' : 'Show less';
      return;
    }

    if (action === 'toggle-pin') {
      const nextPinned = !note.pinned;
      saveNotes(notes.map(entry => entry.id === id ? {
        ...entry,
        pinned: nextPinned,
        sortOrder: nextPinned
          ? getTopSortOrder(notes.filter(item => item.id !== id), true)
          : getNextSortOrder(notes.filter(item => item.id !== id), false),
        updatedAt: new Date().toISOString(),
      } : entry));
      renderNotes();
      Helpers.toast(note.pinned ? 'Note unpinned.' : 'Note pinned to top.', 'success');
      return;
    }

    if (action === 'toggle-complete') {
      saveNotes(notes.map(entry => entry.id === id ? { ...entry, completed: !entry.completed, updatedAt: new Date().toISOString() } : entry));
      renderNotes();
      Helpers.toast(note.completed ? 'Note marked open.' : 'Note marked completed.', 'success');
      return;
    }

    if (action === 'delete') {
      if (!confirm('Delete this note?')) return;
      RecycleBinService?.trashRecord?.('notes', note, {
        title: note.title || 'Untitled note',
        subtitle: note.category || '',
      });
      saveNotes(notes.filter(entry => entry.id !== id));
      renderNotes();
      Helpers.toast('Note moved to recycle bin.', 'warning');
    }
  }

  function handleInlineTableInput(event) {
    const input = event.target instanceof Element
      ? event.target.closest('input[data-inline-table-cell][data-note-id]')
      : null;
    if (!input || !inlineEditingTable || inlineEditingTableNoteId !== input.dataset.noteId) return;

    const type = input.dataset.inlineTableCell;
    const colIndex = parseInt(input.dataset.colIndex || '-1', 10);
    if (colIndex < 0) return;

    if (type === 'header') {
      inlineEditingTable.headers[colIndex] = input.value;
      return;
    }

    const rowIndex = parseInt(input.dataset.rowIndex || '-1', 10);
    if (rowIndex < 0 || !Array.isArray(inlineEditingTable.rows[rowIndex])) return;
    inlineEditingTable.rows[rowIndex][colIndex] = input.value;
  }

  function exportNotesExcel() {
    if (typeof XLSX === 'undefined') {
      Helpers.toast('Excel export library is not loaded.', 'error');
      return;
    }

    const rows = getVisibleNotes(getNotes()).map(note => ({
      Title: note.title || '',
      Category: note.category || 'General',
      Color: note.color || 'None',
      DueDate: note.dueDate || '',
      Status: note.completed ? 'Completed' : 'Open',
      Pinned: note.pinned ? 'Yes' : 'No',
      Body: note.body || '',
      Checklist: Array.isArray(note.checklist) ? stringifyChecklist(note.checklist) : '',
      Table: note.table ? stringifyTable(note.table) : '',
      Attachments: Array.isArray(note.attachments) ? note.attachments.map(item => item.name || '').join(', ') : '',
      UpdatedAt: note.updatedAt || '',
    }));

    if (!rows.length) {
      Helpers.toast('No visible notes to export.', 'warning');
      return;
    }

    const workbook = XLSX.utils.book_new();
    const sheet = XLSX.utils.json_to_sheet(rows);
    XLSX.utils.book_append_sheet(workbook, sheet, 'Notes');
    XLSX.writeFile(workbook, `notes-export-${Helpers.currentMonthStr()}.xlsx`);
    Helpers.toast('Notes exported to Excel.', 'success');
  }

  function exportNotesPdf() {
    const jsPdfNs = window.jspdf;
    if (!jsPdfNs || typeof jsPdfNs.jsPDF !== 'function') {
      Helpers.toast('PDF export library is not loaded.', 'error');
      return;
    }

    const notes = getVisibleNotes(getNotes());
    if (!notes.length) {
      Helpers.toast('No visible notes to export.', 'warning');
      return;
    }

    const doc = new jsPdfNs.jsPDF({ orientation: 'p', unit: 'pt', format: 'a4' });
    doc.setFontSize(16);
    doc.text('FinanceHub Notes Export', 40, 40);
    doc.setFontSize(10);
    doc.text(`Generated: ${new Date().toLocaleString('en-IN')}`, 40, 58);

    const rows = notes.map(note => [
      note.title || '',
      note.category || 'General',
      note.color || 'None',
      note.dueDate || '',
      note.completed ? 'Completed' : 'Open',
      note.pinned ? 'Yes' : 'No',
      truncateForPdf(note.body || '', 80),
      Array.isArray(note.checklist) ? note.checklist.filter(item => item.completed).length + '/' + note.checklist.length : '0/0',
      Array.isArray(note.attachments) ? note.attachments.length : 0,
    ]);

    if (typeof doc.autoTable === 'function') {
      doc.autoTable({
        startY: 74,
        head: [['Title', 'Category', 'Color', 'Due Date', 'Status', 'Pinned', 'Body', 'Checklist', 'Files']],
        body: rows,
        styles: { fontSize: 9, cellPadding: 6, overflow: 'linebreak' },
        headStyles: { fillColor: [79, 70, 229] },
      });
    } else {
      let cursorY = 84;
      rows.forEach(row => {
        doc.text(row.join(' | '), 40, cursorY, { maxWidth: 520 });
        cursorY += 18;
      });
    }

    doc.save(`notes-export-${Helpers.currentMonthStr()}.pdf`);
    Helpers.toast('Notes exported to PDF.', 'success');
  }

  function truncateForPdf(value, maxLength) {
    const text = String(value || '').replace(/\s+/g, ' ').trim();
    if (text.length <= maxLength) return text;
    return text.slice(0, maxLength - 1) + '…';
  }

  function handleChecklistToggle(event) {
    const checkbox = event.target instanceof Element
      ? event.target.closest('input[data-note-id][data-checklist-id]')
      : null;
    if (!checkbox) return;
    const noteId = checkbox.dataset.noteId;
    const checklistId = checkbox.dataset.checklistId;
    const notes = getNotes();
    saveNotes(notes.map(note => note.id === noteId ? {
      ...note,
      updatedAt: new Date().toISOString(),
      checklist: (note.checklist || []).map(item => item.id === checklistId ? { ...item, completed: checkbox.checked } : item),
    } : note));
    renderNotes();
  }

  function handleDragStart(event) {
    const card = event.target.closest('.notes-card[data-note-id]');
    if (!card) return;
    draggedNoteId = card.dataset.noteId || '';
    card.classList.add('is-dragging');
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('text/plain', draggedNoteId);
    }
  }

  function handleDragOver(event) {
    const card = event.target.closest('.notes-card[data-note-id]');
    if (!card || !draggedNoteId || card.dataset.noteId === draggedNoteId) return;
    event.preventDefault();
    card.classList.add('is-drop-target');
  }

  function handleDrop(event) {
    const targetCard = event.target.closest('.notes-card[data-note-id]');
    if (!targetCard || !draggedNoteId) return;
    event.preventDefault();
    clearDragMarkers();
    const targetId = targetCard.dataset.noteId || '';
    if (!targetId || targetId === draggedNoteId) return;
    reorderNotes(draggedNoteId, targetId);
  }

  function handleDragEnd() {
    clearDragMarkers();
    draggedNoteId = '';
  }

  function clearDragMarkers() {
    document.querySelectorAll('.notes-card.is-dragging, .notes-card.is-drop-target').forEach(card => {
      card.classList.remove('is-dragging', 'is-drop-target');
    });
  }

  function reorderNotes(draggedId, targetId) {
    const notes = getNotes();
    const dragged = notes.find(note => note.id === draggedId);
    const target = notes.find(note => note.id === targetId);
    if (!dragged || !target) return;
    if (!!dragged.pinned !== !!target.pinned) {
      Helpers.toast('Reorder works inside the same pinned section.', 'warning');
      return;
    }

    const sameGroup = notes
      .filter(note => !!note.pinned === !!dragged.pinned)
      .slice()
      .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));
    const fromIndex = sameGroup.findIndex(note => note.id === draggedId);
    const toIndex = sameGroup.findIndex(note => note.id === targetId);
    if (fromIndex < 0 || toIndex < 0) return;

    const reordered = sameGroup.slice();
    const [moved] = reordered.splice(fromIndex, 1);
    reordered.splice(toIndex, 0, moved);

    const orderMap = new Map(reordered.map((note, index) => [note.id, index + 1]));
    saveNotes(notes.map(note => orderMap.has(note.id) ? { ...note, sortOrder: orderMap.get(note.id), updatedAt: new Date().toISOString() } : note));
    renderNotes();
    Helpers.toast('Note order updated.', 'success');
  }

  function parseChecklist(text) {
    return String(text || '')
      .split(/\r?\n/)
      .map(line => line.trim())
      .filter(Boolean)
      .map(line => {
        const completed = /^\[(x|X)\]\s*/.test(line);
        const cleaned = line.replace(/^\[(x|X| )\]\s*/, '').trim();
        return cleaned ? { id: Helpers.uid(), text: cleaned, completed } : null;
      })
      .filter(Boolean);
  }

  function stringifyChecklist(checklist) {
    if (!Array.isArray(checklist) || !checklist.length) return '';
    return checklist.map(item => `${item.completed ? '[x]' : '[ ]'} ${item.text || ''}`).join('\n');
  }

  function getNextSortOrder(notes, pinned) {
    const group = (notes || []).filter(note => !!note.pinned === !!pinned);
    const maxOrder = group.reduce((max, note) => Math.max(max, Number(note.sortOrder) || 0), 0);
    return maxOrder + 1;
  }

  function getTopSortOrder(notes, pinned) {
    const group = (notes || []).filter(note => !!note.pinned === !!pinned);
    const minOrder = group.reduce((min, note) => Math.min(min, Number(note.sortOrder) || 0), 0);
    return minOrder - 1;
  }

  async function fileToAttachment(file) {
    if (!file) return null;
    if (file.size > MAX_ATTACHMENT_SIZE) {
      Helpers.toast(`${file.name} is larger than 1.5 MB and was skipped.`, 'warning');
      return null;
    }

    const dataUrl = await readFileAsDataUrl(file);
    return {
      id: Helpers.uid(),
      name: file.name,
      type: file.type || 'application/octet-stream',
      size: file.size || 0,
      isImage: String(file.type || '').startsWith('image/'),
      dataUrl,
    };
  }

  function readFileAsDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  function stringifyTable(table) {
    if (!table || !Array.isArray(table.headers) || !table.headers.length) return '';
    const lines = [table.headers.join(' | ')].concat((table.rows || []).map(row => row.join(' | ')));
    return lines.join('\n');
  }

  function formatNoteDate(value) {
    if (!value) return 'just now';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return 'just now';
    return date.toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  }

  function formatBytes(bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  }

  function escapeHtml(value) {
    return String(value || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  return { render };
})();