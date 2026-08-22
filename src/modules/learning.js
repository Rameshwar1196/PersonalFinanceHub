/**
 * Learning Tracker Module — manage study paths (e.g. Kubernetes), topics, and progress
 */
const LearningModule = (() => {
  const STORE_KEY = 'learning_paths';

  const CATEGORIES = [
    { id: 'devops',      label: 'DevOps / Cloud', icon: '☸️' },
    { id: 'programming', label: 'Programming',    icon: '💻' },
    { id: 'data',        label: 'Data / AI',      icon: '🤖' },
    { id: 'finance',     label: 'Finance',        icon: '💰' },
    { id: 'language',    label: 'Language',       icon: '🗣️' },
    { id: 'career',      label: 'Career / Certs', icon: '🎓' },
    { id: 'other',       label: 'Other',          icon: '📘' },
  ];

  const KUBERNETES_TEMPLATE = {
    title: 'Kubernetes Fundamentals',
    category: 'devops',
    link: 'https://kubernetes.io/docs/tutorials/',
    notes: 'Goal: be able to deploy, expose and debug an app on a cluster.',
    topics: [
      'Containers & Docker basics',
      'Kubernetes architecture (control plane, nodes)',
      'Pods, ReplicaSets & Deployments',
      'Services & networking basics',
      'ConfigMaps & Secrets',
      'Volumes & persistent storage',
      'Namespaces, labels & selectors',
      'kubectl essentials & debugging',
      'Helm basics',
      'Practice: deploy a full app on minikube',
    ],
  };

  function getPaths() {
    return Storage.get(STORE_KEY, []);
  }

  function savePaths(paths) {
    Storage.set(STORE_KEY, paths);
  }

  function categoryOf(id) {
    return CATEGORIES.find(c => c.id === id) || CATEGORIES[CATEGORIES.length - 1];
  }

  function pathProgress(path) {
    const total = path.topics.length;
    const done = path.topics.filter(t => t.done).length;
    return { total, done, pct: total ? Math.round((done / total) * 100) : 0 };
  }

  function render() {
    const container = document.getElementById('module-container');
    container.innerHTML = `
      <div class="section-header">
        <h2 class="section-title">🎓 Learning Tracker</h2>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" class="btn btn-outline btn-sm" id="learning-k8s-template">☸️ Kubernetes Starter</button>
          <button type="button" class="btn btn-primary btn-sm" id="learning-add">+ Add Learning Path</button>
        </div>
      </div>

      <div id="learning-stats" class="stats-grid" style="margin-bottom:16px;"></div>

      <div id="learning-list"></div>

      <div id="learning-modal" class="modal-overlay" style="display:none;">
        <div class="modal">
          <div class="modal-header">
            <h3 class="modal-title" id="learning-modal-title">Add Learning Path</h3>
            <button class="modal-close" id="learning-modal-close">✕</button>
          </div>
          <input type="hidden" id="learning-edit-id" />
          <div class="form-group">
            <label class="form-label" for="learning-title">What do you want to learn?</label>
            <input type="text" id="learning-title" class="form-control" placeholder="e.g. Kubernetes, React, IELTS" />
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="learning-category">Category</label>
              <select id="learning-category" class="form-control">
                ${CATEGORIES.map(c => `<option value="${c.id}">${c.icon} ${c.label}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="learning-target-date">Target Date (optional)</label>
              <input type="date" id="learning-target-date" class="form-control" min="1000-01-01" max="9999-12-31" />
            </div>
          </div>
          <div class="form-group">
            <label class="form-label" for="learning-link">Resource Link (optional)</label>
            <input type="url" id="learning-link" class="form-control" placeholder="https://..." />
          </div>
          <div class="form-group">
            <label class="form-label" for="learning-notes">Notes (optional)</label>
            <textarea id="learning-notes" class="form-control" rows="2" placeholder="Why are you learning this? Milestones?"></textarea>
          </div>
          <div style="display:flex;gap:12px;justify-content:flex-end;margin-top:8px;">
            <button class="btn btn-outline" id="learning-modal-cancel">Cancel</button>
            <button class="btn btn-primary" id="learning-modal-save">Save</button>
          </div>
        </div>
      </div>
    `;

    document.getElementById('learning-add').addEventListener('click', () => openModal());
    document.getElementById('learning-k8s-template').addEventListener('click', addKubernetesTemplate);
    document.getElementById('learning-modal-close').addEventListener('click', closeModal);
    document.getElementById('learning-modal-cancel').addEventListener('click', closeModal);
    document.getElementById('learning-modal-save').addEventListener('click', saveFromModal);
    Helpers.enforceDateInput('learning-target-date');

    document.getElementById('learning-list').addEventListener('click', onListClick);
    document.getElementById('learning-list').addEventListener('change', onListChange);
    document.getElementById('learning-list').addEventListener('keydown', e => {
      if (e.key === 'Enter' && e.target.matches('[data-topic-input]')) {
        e.preventDefault();
        addTopic(e.target.dataset.topicInput, e.target);
      }
    });

    refreshView();
  }

  function refreshView() {
    renderStats();
    renderList();
  }

  function renderStats() {
    const paths = getPaths();
    const totalTopics = paths.reduce((s, p) => s + p.topics.length, 0);
    const doneTopics = paths.reduce((s, p) => s + p.topics.filter(t => t.done).length, 0);
    const completedPaths = paths.filter(p => p.topics.length && p.topics.every(t => t.done)).length;
    const overallPct = totalTopics ? Math.round((doneTopics / totalTopics) * 100) : 0;

    document.getElementById('learning-stats').innerHTML = `
      <div class="stat-card primary">
        <div class="stat-label">Learning Paths</div>
        <div class="stat-value">${paths.length}</div>
      </div>
      <div class="stat-card success">
        <div class="stat-label">Topics Completed</div>
        <div class="stat-value">${doneTopics} / ${totalTopics}</div>
      </div>
      <div class="stat-card warning">
        <div class="stat-label">Overall Progress</div>
        <div class="stat-value">${overallPct}%</div>
      </div>
      <div class="stat-card ${completedPaths ? 'success' : 'primary'}">
        <div class="stat-label">Paths Finished</div>
        <div class="stat-value">${completedPaths}</div>
      </div>
    `;
  }

  function renderList() {
    const listEl = document.getElementById('learning-list');
    const paths = getPaths();

    if (!paths.length) {
      listEl.innerHTML = `
        <div class="empty-state">
          <span class="empty-state-icon">🎓</span>
          <p class="empty-state-text">No learning paths yet. Add one, or start with the ☸️ Kubernetes Starter template.</p>
        </div>
      `;
      return;
    }

    listEl.innerHTML = paths.map(path => {
      const cat = categoryOf(path.category);
      const { total, done, pct } = pathProgress(path);
      const barClass = pct >= 100 ? 'success' : pct >= 40 ? 'warning' : 'danger';
      const targetInfo = path.targetDate ? `🎯 Target: ${Helpers.formatDate(path.targetDate)}` : '';
      return `
        <div class="card" style="margin-bottom:16px;" data-path-id="${path.id}">
          <div class="section-header" style="margin-bottom:10px;">
            <div>
              <div class="card-title" style="margin-bottom:4px;">${cat.icon} ${escapeHtml(path.title)}</div>
              <div style="font-size:12px;color:var(--clr-text-muted);display:flex;gap:12px;flex-wrap:wrap;">
                <span class="chip">${cat.label}</span>
                ${targetInfo ? `<span>${targetInfo}</span>` : ''}
                ${path.link ? `<a href="${escapeHtml(path.link)}" target="_blank" rel="noopener">📎 Resource</a>` : ''}
              </div>
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              ${pct >= 100 && total ? '<span class="badge badge-success">Completed 🎉</span>' : ''}
              <button type="button" class="btn btn-outline btn-sm" data-action="edit">Edit</button>
              <button type="button" class="btn btn-outline btn-sm" data-action="delete">Delete</button>
            </div>
          </div>

          ${path.notes ? `<div style="font-size:13px;color:var(--clr-text-muted);margin-bottom:10px;">${escapeHtml(path.notes)}</div>` : ''}

          <div style="display:flex;align-items:center;gap:10px;margin-bottom:12px;">
            <div class="progress-bar-wrap" style="flex:1;">
              <div class="progress-bar ${barClass}" style="width:${pct}%;"></div>
            </div>
            <span style="font-size:13px;font-weight:700;white-space:nowrap;">${done}/${total} · ${pct}%</span>
          </div>

          <div class="learning-topic-header" data-topics-toggle style="cursor:pointer;user-select:none;font-size:13px;font-weight:700;margin-bottom:8px;">
            Topics <span class="pfh-collapse-chevron${path.topicsCollapsed ? ' is-collapsed' : ''}">▾</span>
          </div>
          <div data-topics-body class="${path.topicsCollapsed ? 'pfh-collapse-hidden' : ''}">
            ${path.topics.map(topic => `
              <div style="display:flex;align-items:center;gap:10px;padding:6px 0;border-bottom:1px solid var(--clr-border);" data-topic-id="${topic.id}">
                <input type="checkbox" data-topic-check="${topic.id}" ${topic.done ? 'checked' : ''} style="width:16px;height:16px;cursor:pointer;flex-shrink:0;" />
                <span style="flex:1;font-size:14px;${topic.done ? 'text-decoration:line-through;color:var(--clr-text-muted);' : ''}">${escapeHtml(topic.name)}</span>
                <button type="button" class="btn btn-outline btn-sm" data-topic-delete="${topic.id}" style="font-size:11px;padding:2px 8px;">✕</button>
              </div>
            `).join('') || '<div style="font-size:13px;color:var(--clr-text-muted);padding:6px 0;">No topics yet — add your first one below.</div>'}
            <div style="display:flex;gap:8px;margin-top:10px;">
              <input type="text" class="form-control" data-topic-input="${path.id}" placeholder="Add a topic, e.g. Pods & Deployments" style="flex:1;" />
              <button type="button" class="btn btn-primary btn-sm" data-topic-add="${path.id}">+ Add</button>
            </div>
          </div>
        </div>
      `;
    }).join('');
  }

  function onListClick(e) {
    const card = e.target.closest('[data-path-id]');
    if (!card) return;
    const pathId = card.dataset.pathId;

    const toggleHeader = e.target.closest('[data-topics-toggle]');
    if (toggleHeader) {
      toggleTopics(pathId, toggleHeader, card);
      return;
    }

    const addBtn = e.target.closest('[data-topic-add]');
    if (addBtn) {
      const input = card.querySelector(`[data-topic-input="${pathId}"]`);
      addTopic(pathId, input);
      return;
    }

    const topicDeleteBtn = e.target.closest('[data-topic-delete]');
    if (topicDeleteBtn) {
      deleteTopic(pathId, topicDeleteBtn.dataset.topicDelete);
      return;
    }

    const actionBtn = e.target.closest('[data-action]');
    if (!actionBtn) return;
    if (actionBtn.dataset.action === 'edit') openModal(pathId);
    if (actionBtn.dataset.action === 'delete') deletePath(pathId);
  }

  function onListChange(e) {
    if (!e.target.matches('[data-topic-check]')) return;
    const card = e.target.closest('[data-path-id]');
    if (!card) return;
    toggleTopicDone(card.dataset.pathId, e.target.dataset.topicCheck, e.target.checked);
  }

  function toggleTopics(pathId, header, card) {
    const paths = getPaths();
    const path = paths.find(p => p.id === pathId);
    if (!path) return;
    path.topicsCollapsed = !path.topicsCollapsed;
    savePaths(paths);
    card.querySelector('[data-topics-body]')?.classList.toggle('pfh-collapse-hidden', path.topicsCollapsed);
    header.querySelector('.pfh-collapse-chevron')?.classList.toggle('is-collapsed', path.topicsCollapsed);
  }

  function addTopic(pathId, input) {
    const name = (input?.value || '').trim();
    if (!name) {
      Helpers.toast('Enter a topic name first.', 'warning');
      return;
    }
    const paths = getPaths();
    const path = paths.find(p => p.id === pathId);
    if (!path) return;
    path.topics.push({ id: Helpers.uid(), name, done: false });
    savePaths(paths);
    refreshView();
    // Restore focus to the same path's input for fast entry
    document.querySelector(`[data-topic-input="${pathId}"]`)?.focus();
  }

  function deleteTopic(pathId, topicId) {
    const paths = getPaths();
    const path = paths.find(p => p.id === pathId);
    if (!path) return;
    path.topics = path.topics.filter(t => t.id !== topicId);
    savePaths(paths);
    refreshView();
  }

  function toggleTopicDone(pathId, topicId, done) {
    const paths = getPaths();
    const topic = paths.find(p => p.id === pathId)?.topics.find(t => t.id === topicId);
    if (!topic) return;
    topic.done = done;
    savePaths(paths);
    refreshView();
    if (done) {
      const path = paths.find(p => p.id === pathId);
      if (path.topics.length && path.topics.every(t => t.done)) {
        Helpers.toast(`🎉 You completed "${path.title}"!`, 'success');
      }
    }
  }

  function deletePath(pathId) {
    const paths = getPaths();
    const path = paths.find(p => p.id === pathId);
    if (!path) return;
    if (!confirm(`Delete learning path "${path.title}" and all its topics?`)) return;
    savePaths(paths.filter(p => p.id !== pathId));
    refreshView();
    Helpers.toast('Learning path deleted.', 'success');
  }

  function addKubernetesTemplate() {
    const paths = getPaths();
    if (paths.some(p => p.title === KUBERNETES_TEMPLATE.title)) {
      Helpers.toast('Kubernetes starter path already added.', 'warning');
      return;
    }
    paths.unshift({
      id: Helpers.uid(),
      title: KUBERNETES_TEMPLATE.title,
      category: KUBERNETES_TEMPLATE.category,
      targetDate: '',
      link: KUBERNETES_TEMPLATE.link,
      notes: KUBERNETES_TEMPLATE.notes,
      topics: KUBERNETES_TEMPLATE.topics.map(name => ({ id: Helpers.uid(), name, done: false })),
      createdAt: Helpers.todayISO(),
    });
    savePaths(paths);
    refreshView();
    Helpers.toast('☸️ Kubernetes starter path added. Happy learning!', 'success');
  }

  function openModal(pathId = '') {
    const modal = document.getElementById('learning-modal');
    const path = pathId ? getPaths().find(p => p.id === pathId) : null;
    document.getElementById('learning-modal-title').textContent = path ? 'Edit Learning Path' : 'Add Learning Path';
    document.getElementById('learning-edit-id').value = path?.id || '';
    document.getElementById('learning-title').value = path?.title || '';
    document.getElementById('learning-category').value = path?.category || 'devops';
    document.getElementById('learning-target-date').value = path?.targetDate || '';
    document.getElementById('learning-link').value = path?.link || '';
    document.getElementById('learning-notes').value = path?.notes || '';
    modal.style.display = 'flex';
    document.getElementById('learning-title').focus();
  }

  function closeModal() {
    document.getElementById('learning-modal').style.display = 'none';
  }

  function saveFromModal() {
    const title = document.getElementById('learning-title').value.trim();
    if (!title) {
      Helpers.toast('Please enter what you want to learn.', 'warning');
      return;
    }
    const link = document.getElementById('learning-link').value.trim();
    if (link && !/^https?:\/\//i.test(link)) {
      Helpers.toast('Resource link must start with http:// or https://', 'warning');
      return;
    }

    const editId = document.getElementById('learning-edit-id').value;
    const fields = {
      title,
      category: document.getElementById('learning-category').value,
      targetDate: document.getElementById('learning-target-date').value,
      link,
      notes: document.getElementById('learning-notes').value.trim(),
    };

    const paths = getPaths();
    if (editId) {
      const path = paths.find(p => p.id === editId);
      if (path) Object.assign(path, fields);
    } else {
      paths.unshift({ id: Helpers.uid(), ...fields, topics: [], createdAt: Helpers.todayISO() });
    }
    savePaths(paths);
    closeModal();
    refreshView();
    Helpers.toast(editId ? 'Learning path updated.' : 'Learning path added.', 'success');
  }

  function escapeHtml(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  return { render };
})();
