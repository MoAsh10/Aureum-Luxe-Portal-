/**
 * login.js — Aureum Luxe Portal
 * Handles login with Firebase Auth
 * Session stored in localStorage
 */

import { auth, db, signInWithEmailAndPassword, query, where, collection, limit, getDocs } from './firebase-init.js';

$(document).ready(function () {
  // Redirect if already logged in
  if (localStorage.getItem('aureum_session')) {
    window.location.href = 'profile.html';
  }

  // Enter key support
  $(document).on('keypress', 'input', function (e) {
    if (e.which === 13) submitLogin();
  });

  // Auto-fill from "remember me"
  const remembered = localStorage.getItem('aureum_remember');
  if (remembered) {
    $('#identifier').val(remembered);
    $('#remember-me').prop('checked', true);
  }
});

// ─── TOGGLE PASSWORD ──────────────────────────────────────
function togglePass(id, icon) {
  const inp = document.getElementById(id);
  inp.type = inp.type === 'text' ? 'password' : 'text';
  $(icon).toggleClass('fa-eye fa-eye-slash');
}

// ─── FIELD VALIDATION ─────────────────────────────────────
function clearErrors() {
  ['identifier', 'password'].forEach(f => {
    $(`#err-${f}`).hide().text('');
    $(`#${f}`).removeClass('is-invalid');
  });
}

function showError(field, msg) {
  $(`#err-${field}`).html(`<i class="fa fa-circle-exclamation"></i> ${msg}`).show();
  $(`#${field}`).addClass('is-invalid');
}

// ─── SUBMIT LOGIN ─────────────────────────────────────────
function submitLogin() {
  clearErrors();

  const identifier = $('#identifier').val().trim();
  const password   = $('#password').val();
  const remember   = $('#remember-me').is(':checked');

  let valid = true;
  if (!identifier) { showError('identifier', 'Email or username is required'); valid = false; }
  if (!password)   { showError('password',   'Password is required'); valid = false; }
  if (!valid) return;

  setLoading(true);

  (async () => {
    try {
      let email = identifier;
      if (!identifier.includes('@')) {
        const usernameQuery = query(collection(db, 'users'), where('username', '==', identifier), limit(1));
        const usernameResult = await getDocs(usernameQuery);
        if (usernameResult.empty) {
          throw new Error('Invalid email/username or password');
        }
        email = usernameResult.docs[0].data().email;
      }

      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;
      const profileDoc = await getDocs(query(collection(db, 'users'), where('email', '==', email), limit(1)));
      const profileData = profileDoc.empty ? null : profileDoc.docs[0].data();

      const sessionData = {
        userId:   user.uid,
        username: profileData?.username || identifier,
        email:    user.email,
        name:     profileData?.fullname || user.displayName || '',
        loginAt:  new Date().toISOString()
      };
      localStorage.setItem('aureum_session', JSON.stringify(sessionData));

      if (remember) {
        localStorage.setItem('aureum_remember', identifier);
      } else {
        localStorage.removeItem('aureum_remember');
      }

      setLoading(false);
      showToast(`Welcome back, ${sessionData.name || sessionData.username}! 🎉`, 'success');
      setTimeout(() => window.location.href = 'profile.html', 1200);
    } catch (error) {
      setLoading(false);
      const message = error.message || 'Invalid credentials';
      showToast(message, 'error');
      $('#password').val('').focus();
      $('#password').addClass('is-invalid');
    }
  })();
}

// ─── UTILITIES ────────────────────────────────────────────
function setLoading(state) {
  $('#login-btn').prop('disabled', state).toggleClass('loading', state);
}

function showToast(msg, type = 'success') {
  const icons  = { success: 'fa-circle-check', error: 'fa-circle-xmark', warning: 'fa-triangle-exclamation' };
  const colors = { success: '#34d399', error: '#f87171', warning: '#fbbf24' };
  const toast  = $(`
    <div class="toast-msg ${type}">
      <i class="fa ${icons[type]}" style="color:${colors[type]};font-size:1.1rem;"></i>
      <span>${msg}</span>
    </div>
  `);
  $('#toast-container').append(toast);
  setTimeout(() => toast.fadeOut(400, () => toast.remove()), 3500);
}

window.submitLogin = submitLogin;
window.togglePass = togglePass;
