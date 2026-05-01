/**
 * API Service Module
 * Handles all backend communication with the Node.js backend
 */
(function() {
  'use strict';

  const configApiBase = (window.PFH_CONFIG && window.PFH_CONFIG.apiBase) || '';
  const envApiBase = String(window.PFH_API_BASE || configApiBase).trim();
  const localHostnames = ['localhost', '127.0.0.1'];
  const isLocal = localHostnames.includes(window.location.hostname);
  const API_BASE = envApiBase || (isLocal ? 'http://localhost:4000/api' : '');
  const HEALTH_URL = API_BASE.replace(/\/api\/?$/, '/api/health');
  const hasValidApiBase = !!API_BASE;

  if (!hasValidApiBase) {
    console.error('Missing API base URL. Set window.PFH_API_BASE before loading app scripts.');
  }
  const ACCESS_TOKEN_KEY = 'pfh_access_token';
  const REFRESH_TOKEN_KEY = 'pfh_refresh_token';

  async function request(endpoint, options = {}) {
    if (!hasValidApiBase) {
      throw new Error('API base URL is not configured. Set window.PFH_API_BASE in index.html.');
    }

    const url = `${API_BASE}${endpoint}`;
    const headers = {
      'Content-Type': 'application/json',
    };

    if (options.headers) {
      Object.assign(headers, options.headers);
    }

    const token = localStorage.getItem(ACCESS_TOKEN_KEY);
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    try {
      const response = await fetch(url, {
        method: options.method || 'GET',
        headers: headers,
        body: options.body || undefined,
      });

      if (response.status === 403) {
        const refreshToken = localStorage.getItem(REFRESH_TOKEN_KEY);
        if (refreshToken) {
          try {
            const refreshed = await refreshAccessToken(refreshToken);
            if (refreshed) {
              headers['Authorization'] = `Bearer ${localStorage.getItem(ACCESS_TOKEN_KEY)}`;
              const retryResponse = await fetch(url, {
                method: options.method || 'GET',
                headers: headers,
                body: options.body || undefined,
              });
              return await retryResponse.json();
            }
          } catch (e) {
            console.warn('Token refresh failed:', e);
          }
        }
        clearTokens();
        window.location.href = '/?loggedout=true';
        throw new Error('Session expired');
      }

      if (!response.ok) {
        let errorPayload = null;
        try {
          errorPayload = await response.json();
        } catch {
          errorPayload = null;
        }

        const err = new Error(
          errorPayload?.error || `HTTP ${response.status}: ${response.statusText}`
        );
        if (errorPayload?.resetUrl) {
          err.resetUrl = errorPayload.resetUrl;
        }
        throw err;
      }

      return await response.json();
    } catch (error) {
      console.error(`API Error [${endpoint}]:`, error);
      throw error;
    }
  }

  function register(email, name, password) {
    return request('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, name, password }),
    });
  }

  function login(email, password) {
    return request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  }

  function forgotPassword(email) {
    return request('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  }

  function resetPassword(token, newPassword) {
    return request('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ token, newPassword }),
    });
  }

  async function refreshAccessToken(refreshToken) {
    try {
      const data = await request('/auth/refresh', {
        method: 'POST',
        body: JSON.stringify({ refreshToken }),
      });
      setTokens(data.accessToken, data.refreshToken);
      return true;
    } catch (error) {
      clearTokens();
      console.warn('Token refresh failed:', error);
      return false;
    }
  }

  function getProfile() {
    return request('/auth/me', {
      method: 'GET',
    });
  }

  function getUserData() {
    return request('/data', { method: 'GET' });
  }

  function saveUserData(data) {
    return request('/data', {
      method: 'PUT',
      body: JSON.stringify({ data }),
    });
  }

  function setTokens(accessToken, refreshToken) {
    localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
    if (refreshToken) {
      localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
    }
  }

  function getAccessToken() {
    return localStorage.getItem(ACCESS_TOKEN_KEY);
  }

  function clearTokens() {
    localStorage.removeItem(ACCESS_TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
  }

  function isAuthenticated() {
    return !!getAccessToken();
  }

  // Export as global object
  window.ApiService = {
    register,
    login,
    forgotPassword,
    resetPassword,
    refreshAccessToken,
    getProfile,
    getUserData,
    saveUserData,
    setTokens,
    getAccessToken,
    clearTokens,
    isAuthenticated,
    getApiBase: () => API_BASE,
    getHealthUrl: () => HEALTH_URL,
    hasValidApiBase: () => hasValidApiBase,
  };

  console.log('✓ ApiService loaded successfully');
})();

