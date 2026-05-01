/**
 * API Endpoints Module
 */
const ApiEndpointsModule = (() => {
  function render() {
    const container = document.getElementById('module-container');
    container.innerHTML = `
      <div class="section-header">
        <h2 class="section-title">🧪 API Endpoints</h2>
        <span class="badge badge-primary">Implemented Backend v1</span>
      </div>

      <div class="card" style="margin-bottom:20px;">
        <div class="card-title">Usage Notes</div>
        <div style="display:grid;gap:8px;">
          <span class="chip">Base URL: http://localhost:4000/api</span>
          <span class="chip">Auth: Bearer access token (JWT)</span>
          <span class="chip">Protected routes: /auth/me, /data</span>
          <span class="chip">Persistence model: per-user JSON snapshot in SQLite</span>
          <span class="chip">Refresh behavior: automatic retry on 403 from frontend API service</span>
        </div>
      </div>

      <div class="card" style="margin-bottom:20px;">
        <div class="section-header" style="margin-bottom:10px;">
          <span class="section-title" style="font-size:16px;">Implemented Endpoints</span>
        </div>
        <div style="display:grid;gap:12px;">
          ${endpoint('1. Register', 'POST /auth/register', '{"email":"user@example.com","name":"A User","password":"Strong#Pass1"}', '{"userId":"a2d3...","email":"user@example.com","name":"A User","accessToken":"eyJ...","refreshToken":"eyJ...","expiresIn":900}')}
          ${endpoint('2. Login', 'POST /auth/login', '{"email":"user@example.com","password":"Strong#Pass1"}', '{"userId":"a2d3...","email":"user@example.com","name":"A User","accessToken":"eyJ...","refreshToken":"eyJ...","expiresIn":900}')}
          ${endpoint('3. Forgot Password', 'POST /auth/forgot-password', '{"email":"user@example.com"}', '{"message":"Password reset email sent. Check your inbox.","email":"user@example.com"}')}
          ${endpoint('4. Reset Password', 'POST /auth/reset-password', '{"token":"reset-token","newPassword":"NewStrong#Pass1"}', '{"message":"Password reset successfully. Please log in."}')}
          ${endpoint('5. Refresh Token', 'POST /auth/refresh', '{"refreshToken":"eyJ..."}', '{"accessToken":"eyJ...","refreshToken":"eyJ...","expiresIn":900}')}
          ${endpoint('6. Get Current User', 'GET /auth/me', '{}', '{"id":"a2d3...","email":"user@example.com","name":"A User","created_at":"2026-04-16 10:15:00"}')}
          ${endpoint('7. Read User Data Snapshot', 'GET /data', '{}', '{"data":{"expenses":[...],"budgets":{},"user_profile":{}}}')}
          ${endpoint('8. Save User Data Snapshot', 'PUT /data', '{"data":{"expenses":[...],"budgets":{},"user_profile":{}}}', '{"success":true}')}
          ${endpoint('9. Health Check', 'GET /health', '{}', '{"status":"OK","timestamp":"2026-04-16T10:15:00.000Z"}')}
          ${endpoint('10. Legacy User Migration', 'POST /auth/migrate', '{"users":[{"email":"old@example.com","passwordHash":"...","name":"Migrated User"}]}', '{"message":"Migration completed","stats":{"total":1,"success":1,"failed":0,"skipped":0}}')}
        </div>
      </div>

      <div class="two-col">
        <div class="card">
          <div class="card-title">Common Headers</div>
          <div style="background:#0f172a;color:#e2e8f0;border-radius:12px;padding:14px;font-family:Consolas, 'Courier New', monospace;font-size:12px;line-height:1.7;overflow:auto;">
Authorization: Bearer <access_token>
Content-Type: application/json
          </div>
        </div>
        <div class="card">
          <div class="card-title">Runtime Notes</div>
          <div style="background:#0f172a;color:#e2e8f0;border-radius:12px;padding:14px;font-family:Consolas, 'Courier New', monospace;font-size:12px;line-height:1.7;overflow:auto;">
Frontend retries protected requests once after token refresh.
If refresh fails, tokens are cleared and the app redirects to login.

Business data is still saved through one /data snapshot endpoint.
That is simple and reliable, but not yet normalized per entity.
          </div>
        </div>
      </div>
    `;
  }

  function endpoint(title, methodPath, requestBody, responseBody) {
    return `
      <div style="border:1px solid var(--clr-border);border-radius:12px;padding:12px;background:var(--clr-surface-alt);">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:8px;">
          <strong style="font-size:14px;">${title}</strong>
          <span class="chip">${methodPath}</span>
        </div>
        <div class="two-col" style="gap:12px;">
          <div>
            <div class="card-title" style="font-size:12px;margin-bottom:6px;">Request</div>
            <div style="background:#0f172a;color:#e2e8f0;border-radius:10px;padding:10px;font-family:Consolas, 'Courier New', monospace;font-size:12px;line-height:1.6;overflow:auto;">${escapeHtml(requestBody)}</div>
          </div>
          <div>
            <div class="card-title" style="font-size:12px;margin-bottom:6px;">Response</div>
            <div style="background:#0f172a;color:#e2e8f0;border-radius:10px;padding:10px;font-family:Consolas, 'Courier New', monospace;font-size:12px;line-height:1.6;overflow:auto;">${escapeHtml(responseBody)}</div>
          </div>
        </div>
      </div>
    `;
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  return { render };
})();
