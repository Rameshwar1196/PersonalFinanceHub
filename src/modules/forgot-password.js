/**
 * Forgot Password Module
 * Handles password reset flow
 */
const ForgotPasswordModule = (() => {
  function renderForgotPasswordModal() {
    return `
      <div class="modal-overlay" id="forgot-password-modal">
        <div class="modal-card">
          <div class="modal-header">
            <span class="modal-title">Forgot Password</span>
            <button type="button" class="modal-close" aria-label="Close">✕</button>
          </div>
          
          <div class="modal-body">
            <p class="modal-subtitle">Enter your email to receive a password reset link.</p>
            
            <form id="forgot-password-form">
              <div class="form-group">
                <label class="form-label" for="forgot-email">Email Address</label>
                <input 
                  id="forgot-email" 
                  type="email" 
                  class="form-control" 
                  placeholder="you@example.com" 
                  required 
                />
              </div>
              
              <button 
                type="submit" 
                class="btn btn-primary" 
                style="width: 100%;"
                id="forgot-submit-btn"
              >
                Send Reset Link
              </button>
            </form>

            <div id="reset-link-wrap" class="hidden" style="margin-top: 12px; padding: 12px; border-radius: 8px; background: #f8fafc; border: 1px solid #e2e8f0;">
              <div style="font-size: 12px; color: #334155; margin-bottom: 8px;">Use this link for local testing:</div>
              <a id="reset-link-anchor" href="#" target="_blank" rel="noopener noreferrer" style="word-break: break-all; font-size: 12px;"></a>
            </div>
            
            <div class="modal-footer">
              <button type="button" class="btn-link-inline" id="back-to-login">Back to Login</button>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function renderResetPasswordModal() {
    return `
      <div class="modal-overlay" id="reset-password-modal">
        <div class="modal-card">
          <div class="modal-header">
            <span class="modal-title">Reset Your Password</span>
          </div>
          
          <div class="modal-body">
            <p class="modal-subtitle">Enter your new password below.</p>
            
            <form id="reset-password-form">
              <div class="form-group">
                <label class="form-label" for="reset-new-password">New Password</label>
                <div class="auth-password-row">
                  <input 
                    id="reset-new-password" 
                    type="password" 
                    class="form-control" 
                    placeholder="Min 8 chars, upper/lower, number, special" 
                    required 
                  />
                  <button 
                    type="button" 
                    class="auth-password-toggle" 
                    data-target="reset-new-password"
                    aria-label="Show password"
                  >Show</button>
                </div>
                <div id="caps-reset-password" class="caps-warning hidden">Caps Lock is ON</div>
              </div>
              
              <div class="form-group">
                <label class="form-label" for="reset-confirm-password">Confirm Password</label>
                <div class="auth-password-row">
                  <input 
                    id="reset-confirm-password" 
                    type="password" 
                    class="form-control" 
                    placeholder="Re-enter password" 
                    required 
                  />
                  <button 
                    type="button" 
                    class="auth-password-toggle" 
                    data-target="reset-confirm-password"
                    aria-label="Show password"
                  >Show</button>
                </div>
                <div id="caps-reset-confirm" class="caps-warning hidden">Caps Lock is ON</div>
              </div>
              
              <button 
                type="submit" 
                class="btn btn-primary" 
                style="width: 100%;"
                id="reset-submit-btn"
              >
                Reset Password
              </button>
            </form>
          </div>
        </div>
      </div>
    `;
  }

  function openForgotPasswordModal() {
    const authContainer = document.getElementById('auth-container');
    authContainer.innerHTML = renderForgotPasswordModal();
    
    const form = document.getElementById('forgot-password-form');
    const closeBtn = document.querySelector('.modal-close');
    const backBtn = document.getElementById('back-to-login');
    
    form.addEventListener('submit', handleForgotPasswordSubmit);
    closeBtn.addEventListener('click', closeForgotPasswordModal);
    backBtn.addEventListener('click', closeForgotPasswordModal);
  }

  async function handleForgotPasswordSubmit(event) {
    event.preventDefault();
    
    const emailInput = document.getElementById('forgot-email');
    const submitBtn = document.getElementById('forgot-submit-btn');
    const email = emailInput.value.trim().toLowerCase();
    
    if (!email) {
      Helpers.toast('Please enter your email.', 'error');
      return;
    }
    
    submitBtn.disabled = true;
    submitBtn.textContent = 'Sending...';
    
    try {
      const response = await ApiService.forgotPassword(email);
      const resetLinkWrap = document.getElementById('reset-link-wrap');
      const resetLinkAnchor = document.getElementById('reset-link-anchor');

      if (response?.resetUrl && resetLinkWrap && resetLinkAnchor) {
        resetLinkAnchor.href = response.resetUrl;
        resetLinkAnchor.textContent = response.resetUrl;
        resetLinkWrap.classList.remove('hidden');
        Helpers.toast('Reset link generated for local testing.', 'success');
      } else {
        Helpers.toast('Password reset link sent to your email!', 'success');
        setTimeout(closeForgotPasswordModal, 1500);
      }
    } catch (error) {
      const resetLinkWrap = document.getElementById('reset-link-wrap');
      const resetLinkAnchor = document.getElementById('reset-link-anchor');

      if (error?.resetUrl && resetLinkWrap && resetLinkAnchor) {
        resetLinkAnchor.href = error.resetUrl;
        resetLinkAnchor.textContent = error.resetUrl;
        resetLinkWrap.classList.remove('hidden');
      }

      if (error?.message) {
        try {
          const maybeUrl = error.message.match(/https?:\/\/\S+/);
          if (maybeUrl?.[0] && resetLinkWrap && resetLinkAnchor) {
            resetLinkAnchor.href = maybeUrl[0];
            resetLinkAnchor.textContent = maybeUrl[0];
            resetLinkWrap.classList.remove('hidden');
          }
        } catch {
        }
      }

      Helpers.toast(error.message || 'Failed to send reset email', 'error');
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Send Reset Link';
    }
  }

  function closeForgotPasswordModal() {
    const modal = document.getElementById('forgot-password-modal');
    if (modal) {
      modal.innerHTML = '';
      modal.remove();
    }
    document.body.classList.add('auth-mode');
    App.renderAuthScreen('login');
  }

  function openResetPasswordModal(token) {
    document.body.classList.add('auth-mode');
    const authContainer = document.getElementById('auth-container');
    authContainer.innerHTML = renderResetPasswordModal();
    
    const form = document.getElementById('reset-password-form');
    App.setupPasswordToggles();
    App.setupCapsLockWarnings(['reset-new-password', 'reset-confirm-password']);
    
    form.addEventListener('submit', (e) => handleResetPasswordSubmit(e, token));
  }

  async function handleResetPasswordSubmit(event, token) {
    event.preventDefault();
    
    const newPassword = document.getElementById('reset-new-password').value;
    const confirmPassword = document.getElementById('reset-confirm-password').value;
    const submitBtn = document.getElementById('reset-submit-btn');
    
    if (!newPassword || !confirmPassword) {
      Helpers.toast('Please fill in all fields.', 'error');
      return;
    }
    
    if (newPassword !== confirmPassword) {
      Helpers.toast('Passwords do not match.', 'error');
      return;
    }
    
    if (!App.isValidPassword(newPassword)) {
      Helpers.toast('Password must be at least 8 characters with upper/lower, number, and special character.', 'error');
      return;
    }
    
    submitBtn.disabled = true;
    submitBtn.textContent = 'Resetting...';
    
    try {
      await ApiService.resetPassword(token, newPassword);
      Helpers.toast('Password reset successfully! Please log in.', 'success');
      setTimeout(() => {
        const modal = document.getElementById('reset-password-modal');
        if (modal) modal.remove();
        App.renderAuthScreen('login');
      }, 1500);
    } catch (error) {
      Helpers.toast(error.message || 'Failed to reset password', 'error');
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Reset Password';
    }
  }

  return {
    openForgotPasswordModal,
    openResetPasswordModal,
  };
})();
