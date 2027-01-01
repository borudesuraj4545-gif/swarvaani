/* स्वरवाणी (SwarVaani) — Real Backend Email Authentication Client
 * Talks strictly to your backend server.py SQLite endpoints:
 *   POST /api/auth/register
 *   POST /api/auth/login
 *   GET  /api/auth/me
 *   POST /api/auth/logout
 *   GET  /api/auth/info
 *
 * Security & Honesty:
 * - Zero fake accounts, zero plain-text password storage in localStorage/JS.
 * - Only the random session token is persisted locally for seamless sign-in across reloads.
 * - If server.py is offline, displays an honest message explaining where accounts live (`users.db`).
 */

(function () {
  'use strict';

  const TOKEN_KEY = 'swarvaani_session_token_v1';
  const state = {
    mode: 'login', // 'login' | 'signup'
    user: null,
    token: ''
  };
  const els = {};

  function safeGet(k) {
    try { return localStorage.getItem(k) || ''; } catch { return ''; }
  }
  function safeSet(k, v) {
    try { localStorage.setItem(k, v); } catch {}
  }
  function safeDel(k) {
    try { localStorage.removeItem(k); } catch {}
  }

  function getBaseUrl() {
    const h = window.SWARVAANI_HOOKS || {};
    const def = (window.SWARVAANI_CONFIG && window.SWARVAANI_CONFIG.defaultBackendUrl) || 'http://localhost:8000';
    let raw = (h.getServerUrl ? h.getServerUrl() : def).trim();
    if (!/^https?:\/\//i.test(raw)) raw = `http://${raw}`;
    return raw.replace(/\/+$/, '');
  }

  function notify(msg) {
    const h = window.SWARVAANI_HOOKS || {};
    if (h.toast) h.toast(msg);
  }

  function showErr(msg) {
    if (!els.errorBox) return;
    if (!msg) {
      els.errorBox.style.display = 'none';
      els.errorBox.textContent = '';
    } else {
      els.errorBox.style.display = 'block';
      els.errorBox.textContent = msg;
    }
  }

  function updateUI() {
    if (els.btnLabel) {
      els.btnLabel.textContent = state.user ? (state.user.name || state.user.email.split('@')[0]) : 'लॉगिन';
    }
    if (els.loggedOutView) els.loggedOutView.style.display = state.user ? 'none' : 'block';
    if (els.loggedInView) els.loggedInView.style.display = state.user ? 'flex' : 'none';
    if (state.user) {
      if (els.profileName) els.profileName.textContent = state.user.name || 'Customer';
      if (els.profileEmail) els.profileEmail.textContent = state.user.email || '';
      if (els.profileMeta) els.profileMeta.textContent = `Account ID: ${state.user.id} · Stored in server users.db`;
    }
    // Sync login/signup tab state
    if (els.tabLogin) els.tabLogin.classList.toggle('active', state.mode === 'login');
    if (els.tabSignup) els.tabSignup.classList.toggle('active', state.mode === 'signup');
    if (els.nameWrap) els.nameWrap.style.display = state.mode === 'signup' ? 'flex' : 'none';
    if (els.submitBtn) els.submitBtn.textContent = state.mode === 'signup' ? 'नया अकाउंट बनाएँ (Sign Up)' : 'लॉगिन करें (Sign In)';
    if (els.passwordInput) els.passwordInput.setAttribute('autocomplete', state.mode === 'signup' ? 'new-password' : 'current-password');
  }

  async function refreshSession() {
    if (!state.token) return;
    try {
      const res = await fetch(`${getBaseUrl()}/api/auth/me`, {
        headers: { 'X-Session-Token': state.token }
      });
      if (!res.ok) {
        state.token = '';
        state.user = null;
        safeDel(TOKEN_KEY);
        updateUI();
        return;
      }
      const data = await res.json();
      state.user = data.user || null;
      updateUI();
      if (window.SWARVAANI_AI_STUDIO && typeof window.SWARVAANI_AI_STUDIO.refreshProfiles === 'function') {
        window.SWARVAANI_AI_STUDIO.refreshProfiles();
      }
    } catch {
      // Backend offline — keep UI honest without deleting valid saved token yet
    }
  }

  async function fetchAuthInfo() {
    if (!els.storageInfo) return;
    try {
      const res = await fetch(`${getBaseUrl()}/api/auth/info`);
      if (!res.ok) return;
      const d = await res.json();
      els.storageInfo.innerHTML =
        `लाइव सर्वर स्टोरेज: SQLite फ़ाइल <strong><code>${d.db_filename || 'users.db'}</code></strong> ` +
        `(${d.users_count} registered user(s), password hashing: <code>${d.password_hashing}</code>, ` +
        `session TTL: ${d.session_ttl_days} days)। ऑनलाइन होस्टिंग पर Render Persistent Disk / Supabase / Firebase Auth जोड़कर क्लाउड में सुरक्षित रखें।`;
    } catch {
      // Keep default honest text
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    showErr('');
    const email = (els.emailInput && els.emailInput.value.trim()) || '';
    const password = (els.passwordInput && els.passwordInput.value) || '';
    const name = (els.nameInput && els.nameInput.value.trim()) || '';
    const endpoint = state.mode === 'signup' ? '/api/auth/register' : '/api/auth/login';
    if (els.submitBtn) els.submitBtn.disabled = true;

    try {
      const res = await fetch(`${getBaseUrl()}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(state.mode === 'signup' ? { name, email, password } : { email, password })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
      state.user = data.user || null;
      state.token = data.token || '';
      if (state.token) safeSet(TOKEN_KEY, state.token);
      if (els.passwordInput) els.passwordInput.value = '';
      updateUI();
      if (window.SWARVAANI_AI_STUDIO && typeof window.SWARVAANI_AI_STUDIO.refreshProfiles === 'function') {
        window.SWARVAANI_AI_STUDIO.refreshProfiles();
      }
      notify(state.mode === 'signup' ? 'अकाउंट बन गया व लॉगिन सफल ✓' : 'लॉगिन सफल ✓');
      if (els.modal) els.modal.classList.remove('open');
    } catch (err) {
      const msg = err.message === 'Failed to fetch'
        ? `बैकएंड सर्वर (${getBaseUrl()}) से संपर्क नहीं हुआ। असली ईमेल लॉगिन/साइनअप के लिए python3 server.py चालू करें (डेटा users.db में सुरक्षित सेव होता है)।`
        : err.message;
      showErr(msg);
    } finally {
      if (els.submitBtn) els.submitBtn.disabled = false;
    }
  }

  async function handleLogout() {
    if (state.token) {
      try {
        await fetch(`${getBaseUrl()}/api/auth/logout`, {
          method: 'POST',
          headers: { 'X-Session-Token': state.token }
        });
      } catch {}
    }
    state.token = '';
    state.user = null;
    safeDel(TOKEN_KEY);
    updateUI();
    notify('लॉगआउट हो गया ✓');
  }

  function init() {
    els.openBtn = document.getElementById('openAuthBtn');
    els.btnLabel = document.getElementById('authBtnLabel');
    els.modal = document.getElementById('authModal');
    els.closeBtn = document.getElementById('closeAuthBtn');
    els.loggedOutView = document.getElementById('authLoggedOutView');
    els.loggedInView = document.getElementById('authLoggedInView');
    els.tabLogin = document.getElementById('authTabLogin');
    els.tabSignup = document.getElementById('authTabSignup');
    els.form = document.getElementById('authForm');
    els.nameWrap = document.getElementById('authNameWrap');
    els.nameInput = document.getElementById('authNameInput');
    els.emailInput = document.getElementById('authEmailInput');
    els.passwordInput = document.getElementById('authPasswordInput');
    els.errorBox = document.getElementById('authErrorBox');
    els.submitBtn = document.getElementById('authSubmitBtn');
    els.profileName = document.getElementById('authProfileName');
    els.profileEmail = document.getElementById('authProfileEmail');
    els.profileMeta = document.getElementById('authProfileMeta');
    els.logoutBtn = document.getElementById('authLogoutBtn');
    els.storageInfo = document.getElementById('authStorageInfo');

    if (!els.openBtn || !els.modal) return;
    state.token = safeGet(TOKEN_KEY);

    els.openBtn.addEventListener('click', () => {
      showErr('');
      els.modal.classList.add('open');
      fetchAuthInfo();
    });
    if (els.closeBtn) els.closeBtn.addEventListener('click', () => els.modal.classList.remove('open'));
    els.modal.addEventListener('click', (e) => { if (e.target === els.modal) els.modal.classList.remove('open'); });
    if (els.tabLogin) els.tabLogin.addEventListener('click', () => { state.mode = 'login'; showErr(''); updateUI(); });
    if (els.tabSignup) els.tabSignup.addEventListener('click', () => { state.mode = 'signup'; showErr(''); updateUI(); });
    if (els.form) els.form.addEventListener('submit', handleSubmit);
    if (els.logoutBtn) els.logoutBtn.addEventListener('click', handleLogout);

    updateUI();
    if (state.token) refreshSession();
  }

  window.SWARVAANI_AUTH = {
    getToken: () => state.token,
    getUser: () => state.user,
    refreshSession,
    openModal: () => { if (els.modal) { showErr(''); els.modal.classList.add('open'); fetchAuthInfo(); } }
  };

  document.addEventListener('DOMContentLoaded', init);
})();
