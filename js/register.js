/**
 * register.js — Aureum Luxe Portal
 * Handles multi-step registration with Firebase Auth + Firestore
 */

import { auth, db, createUserWithEmailAndPassword, updateProfile, doc, setDoc, query, where, collection, limit, getDocs, serverTimestamp } from './firebase-init.js';

$(document).ready(function () {
  // Redirect if already logged in
  if (localStorage.getItem('aureum_session')) {
    window.location.href = 'profile.html';
  }

  // Enter key support
  $(document).on('keypress', 'input', function (e) {
    if (e.which === 13) {
      const step = getCurrentStep();
      if (step < 3) goStep(step + 1);
      else submitRegister();
    }
  });
});

let currentStep = 1;

const stepTitles = {
  1: { title: 'Create your account', desc: 'Start your journey with Aureum Luxe membership' },
  2: { title: 'Personal details',    desc: 'Tell us a bit about yourself' },
  3: { title: 'Secure your account', desc: 'Set a strong password to protect your profile' }
};

function getCurrentStep() { return currentStep; }

// ─── STEP NAVIGATION ─────────────────────────────────────
function goStep(target) {
  if (target > currentStep) {
    if (!validateStep(currentStep)) return;
  }

  // Hide all panels
  for (let i = 1; i <= 3; i++) {
    $(`#step-panel-${i}`).hide();
    const dot = $(`#step-${i}`);
    dot.removeClass('active done');
    if (i < target) dot.addClass('done');
    if (i === target) dot.addClass('active');
    if (i < target) $(`#line-${i}`).addClass('done');
    else $(`#line-${i}`).removeClass('done');
  }

  $(`#step-panel-${target}`).fadeIn(300);
  currentStep = target;
  $('#step-title').text(stepTitles[target].title);
  $('#step-desc').text(stepTitles[target].desc);
}

// ─── VALIDATION ───────────────────────────────────────────
function validateStep(step) {
  let valid = true;

  if (step === 1) {
    const name = $('#fullname').val().trim();
    const email = $('#email').val().trim();
    const user = $('#username').val().trim();

    clearError('fullname'); clearError('email'); clearError('username');

    if (!name || name.length < 2) {
      showError('fullname', 'Full name must be at least 2 characters'); valid = false;
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      showError('email', 'Please enter a valid email address'); valid = false;
    }
    if (!user || user.length < 3 || /\s/.test(user)) {
      showError('username', 'Username must be 3+ chars, no spaces'); valid = false;
    }
  }

  if (step === 2) {
    const age = $('#age').val();
    const dob = $('#dob').val();
    const contact = $('#contact').val().trim();
    const gender = $('#gender').val();

    clearError('age'); clearError('dob'); clearError('contact'); clearError('gender');

    if (!age || age < 16 || age > 60) {
      showError('age', 'Age must be between 16 and 60'); valid = false;
    }
    if (!dob) { showError('dob', 'Date of birth is required'); valid = false; }
    if (!contact || contact.replace(/\D/g, '').length < 10) {
      showError('contact', 'Enter a valid contact number (min 10 digits)'); valid = false;
    }
    if (!gender) { showError('gender', 'Please select your gender'); valid = false; }
  }

  if (step === 3) {
    const pass = $('#password').val();
    const conf = $('#confirm-password').val();

    clearError('password'); clearError('confirm');

    if (!pass || pass.length < 8) {
      showError('password', 'Password must be at least 8 characters'); valid = false;
    }
    if (pass !== conf) {
      showError('confirm', 'Passwords do not match'); valid = false;
    }
  }

  return valid;
}

function showError(field, msg) {
  $(`#err-${field}`).html(`<i class="fa fa-circle-exclamation"></i> ${msg}`).show();
  $(`#${field}`).addClass('is-invalid');
}

function clearError(field) {
  $(`#err-${field}`).hide().text('');
  $(`#${field}`).removeClass('is-invalid');
}

// ─── PASSWORD STRENGTH ────────────────────────────────────
function checkStrength(val) {
  let score = 0;
  if (val.length >= 8) score++;
  if (/[A-Z]/.test(val)) score++;
  if (/[0-9]/.test(val)) score++;
  if (/[^A-Za-z0-9]/.test(val)) score++;

  const colors = ['#f87171','#fbbf24','#60a5fa','#34d399'];
  const labels = ['Weak','Fair','Good','Strong'];

  for (let i = 1; i <= 4; i++) {
    $(`#seg${i}`).css('background', i <= score ? colors[score - 1] : 'var(--border)');
  }

  $('#strength-label').text(val.length === 0 ? 'Enter a password' : labels[score - 1] || 'Weak')
    .css('color', val.length === 0 ? 'var(--text-muted)' : colors[score - 1]);
}

// ─── TOGGLE PASSWORD VISIBILITY ───────────────────────────
function togglePass(id, icon) {
  const inp = document.getElementById(id);
  const isText = inp.type === 'text';
  inp.type = isText ? 'password' : 'text';
  $(icon).toggleClass('fa-eye fa-eye-slash');
}

window.goStep = goStep;
window.submitRegister = submitRegister;
window.togglePass = togglePass;
window.checkStrength = checkStrength;

// ─── SUBMIT REGISTRATION ──────────────────────────────────
function submitRegister() {
  if (!validateStep(3)) return;

  const payload = {
    fullname: $('#fullname').val().trim(),
    email:    $('#email').val().trim(),
    username: $('#username').val().trim(),
    age:      $('#age').val(),
    dob:      $('#dob').val(),
    contact:  $('#contact').val().trim(),
    gender:   $('#gender').val(),
    city:     $('#city').val().trim(),
    college:  $('#college').val().trim(),
    password: $('#password').val()
  };

  setLoading('#submit-btn', true);

  (async () => {
    try {
      const usernameQuery = query(collection(db, 'users'), where('username', '==', payload.username), limit(1));
      const existingUsername = await getDocs(usernameQuery);
      if (!existingUsername.empty) {
        throw new Error('Username already taken');
      }

      const userCredential = await createUserWithEmailAndPassword(auth, payload.email, payload.password);
      await updateProfile(userCredential.user, { displayName: payload.fullname });

      await setDoc(doc(db, 'users', userCredential.user.uid), {
        fullname: payload.fullname,
        email: payload.email,
        username: payload.username,
        age: Number(payload.age) || null,
        dob: payload.dob || null,
        contact: payload.contact,
        gender: payload.gender,
        city: payload.city,
        college: payload.college,
        created_at: serverTimestamp(),
        updated_at: serverTimestamp()
      });

      setLoading('#submit-btn', false);
      showToast('Account created! Redirecting to login...', 'success');
      setTimeout(() => window.location.href = 'login.html', 1800);
    } catch (error) {
      setLoading('#submit-btn', false);
      const msg = error.message || 'Registration failed';
      showToast(msg, 'error');
    }
  })();
}

// ─── UTILITIES ────────────────────────────────────────────
function setLoading(selector, state) {
  const btn = $(selector);
  btn.prop('disabled', state);
  btn.toggleClass('loading', state);
}

function showToast(msg, type = 'success') {
  const icons = { success: 'fa-circle-check', error: 'fa-circle-xmark', warning: 'fa-triangle-exclamation' };
  const colors = { success: '#34d399', error: '#f87171', warning: '#fbbf24' };
  const toast = $(`
    <div class="toast-msg ${type}">
      <i class="fa ${icons[type]}" style="color:${colors[type]};font-size:1.1rem;"></i>
      <span>${msg}</span>
    </div>
  `);
  $('#toast-container').append(toast);
  setTimeout(() => toast.fadeOut(400, () => toast.remove()), 3500);
}

window.goStep = goStep;
window.submitRegister = submitRegister;
window.togglePass = togglePass;
window.checkStrength = checkStrength;
