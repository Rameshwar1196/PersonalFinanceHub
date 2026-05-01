const ProfileModule = (() => {
  const PROFILE_KEY = 'user_profile';
  const MAX_IMAGE_SIZE = 2 * 1024 * 1024;

  function getSessionUser() {
    try {
      return JSON.parse(localStorage.getItem('pfh_session_user')) || null;
    } catch {
      return null;
    }
  }

  function getProfile() {
    const session = getSessionUser();
    const existing = Storage.get(PROFILE_KEY, {});
    return {
      fullName: existing.fullName || session?.name || '',
      personalEmail: existing.personalEmail || session?.email || '',
      phone: existing.phone || '',
      gender: existing.gender || '',
      employmentType: existing.employmentType || '',
      annualIncome: existing.annualIncome || '',
      city: existing.city || '',
      state: existing.state || '',
      dob: existing.dob || '',
      bio: existing.bio || '',
      avatarDataUrl: existing.avatarDataUrl || '',
      updatedAt: existing.updatedAt || null,
    };
  }

  function saveProfile(profile) {
    Storage.set(PROFILE_KEY, {
      ...profile,
      updatedAt: new Date().toISOString(),
    });
  }

  function render() {
    const profile = getProfile();
    const container = document.getElementById('module-container');
    if (!container) return;

    container.innerHTML = `
      <div class="section-header">
        <h2 class="section-title">👤 My Profile</h2>
        <span class="badge badge-primary">Self Service</span>
      </div>

      <div class="two-col" style="align-items:start;">

        <!-- LEFT: Identity Card -->
        <div class="profile-id-card">
          <!-- Gradient Banner -->
          <div class="profile-id-banner"></div>

          <!-- Avatar over banner -->
          <div class="profile-id-avatar-wrap">
            <div class="profile-avatar profile-id-avatar" id="profile-avatar-preview">
              ${profile.avatarDataUrl ? `<img src="${escapeAttr(profile.avatarDataUrl)}" alt="Profile" />` : `<span class="profile-id-initials">${escapeText((profile.fullName || 'U').charAt(0).toUpperCase())}</span>`}
            </div>
            <label class="profile-id-avatar-edit" for="profile-avatar-input" title="Change photo">✏️</label>
          </div>

          <!-- Name + Email -->
          <div class="profile-id-body">
            <div class="profile-id-name">${escapeText(profile.fullName || 'Your Name')}</div>
            <div class="profile-id-email">${escapeText(profile.personalEmail || '—')}</div>

            <!-- Chips -->
            <div class="profile-id-chips">
              ${profile.employmentType ? `<span class="profile-summary-tag tag-blue">${escapeText(profile.employmentType.charAt(0).toUpperCase() + profile.employmentType.slice(1))}</span>` : ''}
              ${profile.gender ? `<span class="profile-summary-tag tag-purple">${escapeText(profile.gender.charAt(0).toUpperCase() + profile.gender.slice(1))}</span>` : ''}
              ${profile.city ? `<span class="profile-summary-tag tag-teal">📍 ${escapeText(profile.city)}${profile.state ? ', ' + escapeText(profile.state) : ''}</span>` : ''}
            </div>

            ${profile.bio ? `<div class="profile-summary-bio profile-id-bio">"${escapeText(profile.bio)}"</div>` : ''}

            <!-- Stats row -->
            <div class="profile-id-stats">
              <div class="profile-id-stat">
                <div class="profile-id-stat-value">${profile.annualIncome ? Helpers.formatINR(Number(profile.annualIncome)) : '—'}</div>
                <div class="profile-id-stat-label">Annual Income</div>
              </div>
              <div class="profile-id-stat-divider"></div>
              <div class="profile-id-stat">
                <div class="profile-id-stat-value">${profile.dob ? (new Date().getFullYear() - new Date(profile.dob).getFullYear()) + ' yrs' : '—'}</div>
                <div class="profile-id-stat-label">Age</div>
              </div>
              <div class="profile-id-stat-divider"></div>
              <div class="profile-id-stat">
                <div class="profile-id-stat-value">${profile.updatedAt ? new Date(profile.updatedAt).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' }) : '—'}</div>
                <div class="profile-id-stat-label">Member Since</div>
              </div>
            </div>

            <!-- Profile completion -->
            ${(() => {
              const fields = [profile.fullName, profile.personalEmail, profile.phone, profile.gender, profile.employmentType, profile.annualIncome, profile.city, profile.dob, profile.avatarDataUrl, profile.bio];
              const filled = fields.filter(Boolean).length;
              const pct = Math.round((filled / fields.length) * 100);
              return `
              <div class="profile-id-completion">
                <div class="profile-id-completion-header">
                  <span>Profile Completion</span><span class="profile-id-completion-pct">${pct}%</span>
                </div>
                <div class="profile-id-completion-bar"><div class="profile-id-completion-fill" style="width:${pct}%"></div></div>
              </div>`;
            })()}

            <!-- Photo upload controls (hidden, triggered by pencil) -->
            <input id="profile-avatar-input" type="file" accept="image/*" style="display:none;" />
            <div style="font-size:11px; color:var(--clr-text-muted); margin-top:4px;">Click ✏️ on photo to change · JPG, PNG, WEBP · Max 2 MB</div>
            <div style="font-size:11px; color:var(--clr-text-muted); margin-top:6px;">
              Last updated: <span id="profile-last-updated">${profile.updatedAt ? new Date(profile.updatedAt).toLocaleString('en-IN') : 'Never'}</span>
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card-title" style="font-size:17px; font-weight:800;">Personal Information</div>
          <form id="profile-form">
            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="profile-full-name">Full Name</label>
                <input id="profile-full-name" class="form-control" type="text" value="${escapeAttr(profile.fullName)}" placeholder="Your full name" />
              </div>
              <div class="form-group">
                <label class="form-label" for="profile-personal-email">Email</label>
                <input id="profile-personal-email" class="form-control" type="email" value="${escapeAttr(profile.personalEmail)}" placeholder="name@example.com" />
              </div>
            </div>

            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="profile-phone">Phone</label>
                <input id="profile-phone" class="form-control" type="tel" value="${escapeAttr(profile.phone)}" placeholder="10-digit mobile" />
              </div>
              <div class="form-group">
                <label class="form-label" for="profile-gender">Gender</label>
                <select id="profile-gender" class="form-control">
                  <option value="">Select</option>
                  <option value="male" ${profile.gender === 'male' ? 'selected' : ''}>Male</option>
                  <option value="female" ${profile.gender === 'female' ? 'selected' : ''}>Female</option>
                  <option value="other" ${profile.gender === 'other' ? 'selected' : ''}>Other</option>
                </select>
              </div>
            </div>

            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="profile-employment">Employment Type</label>
                <select id="profile-employment" class="form-control">
                  <option value="">Select</option>
                  <option value="salaried" ${profile.employmentType === 'salaried' ? 'selected' : ''}>Salaried</option>
                  <option value="business" ${profile.employmentType === 'business' ? 'selected' : ''}>Business</option>
                  <option value="self-employed" ${profile.employmentType === 'self-employed' ? 'selected' : ''}>Self-Employed</option>
                  <option value="student" ${profile.employmentType === 'student' ? 'selected' : ''}>Student</option>
                  <option value="retired" ${profile.employmentType === 'retired' ? 'selected' : ''}>Retired</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label" for="profile-income">Annual Income (INR)</label>
                <input id="profile-income" class="form-control" type="number" min="0" step="1000" value="${escapeAttr(String(profile.annualIncome || ''))}" placeholder="e.g. 1200000" />
              </div>
            </div>

            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="profile-city">City</label>
                <input id="profile-city" class="form-control" type="text" value="${escapeAttr(profile.city)}" placeholder="City" />
              </div>
              <div class="form-group">
                <label class="form-label" for="profile-state">State</label>
                <input id="profile-state" class="form-control" type="text" value="${escapeAttr(profile.state)}" placeholder="State" />
              </div>
            </div>

            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="profile-dob">Date of Birth</label>
                <input id="profile-dob" class="form-control" type="date" value="${escapeAttr(profile.dob)}" />
              </div>
              <div class="form-group">
                <label class="form-label" for="profile-bio">About</label>
                <textarea id="profile-bio" class="form-control" rows="1" placeholder="Short bio">${escapeText(profile.bio)}</textarea>
              </div>
            </div>

            <div style="display:flex; gap:10px; flex-wrap:wrap; margin-top:8px;">
              <button id="profile-save-btn" class="btn btn-primary" type="submit">Save Profile</button>
              <button id="profile-reset-btn" class="btn btn-outline" type="button">Reset Form</button>
            </div>
          </form>
        </div>
      </div>
    `;

    bindEvents();
  }

  function bindEvents() {
    const avatarInput = document.getElementById('profile-avatar-input');
    const form = document.getElementById('profile-form');
    const resetBtn = document.getElementById('profile-reset-btn');

    avatarInput?.addEventListener('change', onAvatarChange);
    form?.addEventListener('submit', onSaveProfile);
    resetBtn?.addEventListener('click', () => render());
  }

  function onAvatarChange(event) {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      Helpers.toast('Please choose an image file.', 'error');
      event.target.value = '';
      return;
    }

    if (file.size > MAX_IMAGE_SIZE) {
      Helpers.toast('Image size must be less than 2 MB.', 'error');
      event.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const profile = getProfile();
      profile.avatarDataUrl = String(reader.result || '');
      saveProfile(profile);
      updateAvatarPreview(profile.avatarDataUrl);
      updateLastUpdated(profile.updatedAt);
      Helpers.toast('Profile picture updated.', 'success');
    };
    reader.onerror = () => {
      Helpers.toast('Could not read selected image.', 'error');
    };
    reader.readAsDataURL(file);
  }

  function clearAvatar() {
    const profile = getProfile();
    profile.avatarDataUrl = '';
    saveProfile(profile);
    updateAvatarPreview('');
    updateLastUpdated(profile.updatedAt);
    const avatarInput = document.getElementById('profile-avatar-input');
    if (avatarInput) avatarInput.value = '';
    Helpers.toast('Profile picture removed.', 'warning');
  }

  function onSaveProfile(event) {
    event.preventDefault();

    const fullName = (document.getElementById('profile-full-name')?.value || '').trim();
    const personalEmail = (document.getElementById('profile-personal-email')?.value || '').trim();
    const phone = (document.getElementById('profile-phone')?.value || '').trim();
    const gender = document.getElementById('profile-gender')?.value || '';
    const employmentType = document.getElementById('profile-employment')?.value || '';
    const annualIncome = Number(document.getElementById('profile-income')?.value || 0);
    const city = (document.getElementById('profile-city')?.value || '').trim();
    const state = (document.getElementById('profile-state')?.value || '').trim();
    const dob = document.getElementById('profile-dob')?.value || '';
    const bio = (document.getElementById('profile-bio')?.value || '').trim();

    if (personalEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(personalEmail)) {
      Helpers.toast('Please enter a valid email address.', 'error');
      return;
    }

    if (phone && !/^\d{10}$/.test(phone.replace(/\D/g, ''))) {
      Helpers.toast('Phone must be a valid 10-digit number.', 'error');
      return;
    }

    const existing = getProfile();
    saveProfile({
      ...existing,
      fullName,
      personalEmail,
      phone,
      gender,
      employmentType,
      annualIncome,
      city,
      state,
      dob,
      bio,
    });

    updateLastUpdated(getProfile().updatedAt);
    Helpers.toast('Profile saved successfully.', 'success');
    window.setTimeout(() => {
      window.location.hash = 'dashboard';
    }, 250);
  }

  function updateAvatarPreview(dataUrl) {
    const preview = document.getElementById('profile-avatar-preview');
    if (!preview) return;
    if (dataUrl) {
      preview.innerHTML = `<img src="${escapeAttr(dataUrl)}" alt="Profile" />`;
      return;
    }
    preview.innerHTML = '<span>Upload</span>';
  }

  function updateLastUpdated(updatedAt) {
    const el = document.getElementById('profile-last-updated');
    if (!el) return;
    el.textContent = updatedAt ? new Date(updatedAt).toLocaleString('en-IN') : 'Never';
  }

  function escapeAttr(value) {
    return String(value || '')
      .replaceAll('&', '&amp;')
      .replaceAll('"', '&quot;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;');
  }

  function escapeText(value) {
    return String(value || '')
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;');
  }

  return { render };
})();
