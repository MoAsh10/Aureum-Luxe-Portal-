import { auth, db, signOut, doc, getDoc, updateDoc, reauthenticateWithCredential, EmailAuthProvider, updatePassword, updateProfile, onAuthStateChanged, serverTimestamp } from './firebase-init.js';

let sessionData = null;

$(document).ready(function () {
  const raw = localStorage.getItem('aureum_session');
  if (!raw) {
    window.location.href = 'login.html';
    return;
  }

  try { sessionData = JSON.parse(raw); }
  catch (e) { localStorage.removeItem('aureum_session'); window.location.href = 'login.html'; return; }

  if (!sessionData?.userId) {
    localStorage.removeItem('aureum_session');
    window.location.href = 'login.html';
    return;
  }

  $('#nav-username').text(sessionData.username || sessionData.email);

  onAuthStateChanged(auth, user => {
    if (!user) {
      localStorage.removeItem('aureum_session');
      window.location.href = 'login.html';
      return;
    }
    loadProfile();
  });
});

async function loadProfile() {
  try {
    const userSnap = await getDoc(doc(db, 'users', sessionData.userId));
    if (!userSnap.exists()) {
      throw new Error('Profile not found');
    }

    const profile = userSnap.data();
    updateLocalSession(profile);
    renderProfile(profile);
    $('#loading-state').hide();
    $('#profile-content').fadeIn(400);
  } catch (error) {
    showToast('Session expired. Please login again.', 'warning');
    setTimeout(() => { localStorage.removeItem('aureum_session'); window.location.href = 'login.html'; }, 2000);
  }
}

function updateLocalSession(profile) {
  sessionData = {
    ...sessionData,
    username: profile.username || sessionData.username,
    name: profile.fullname || sessionData.name,
    email: profile.email || sessionData.email
  };
  localStorage.setItem('aureum_session', JSON.stringify(sessionData));
}

function renderProfile(user) {
  const initials = (user.fullname || 'U').split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);

  $('#profile-avatar').text(initials);
  $('#profile-name').text(user.fullname || '—');
  $('#profile-email').text(user.email || '—');
  $('#nav-username').text(user.username || user.email);
  $('#badge-gender').text(capitalize(user.gender || 'Member'));

  $('#view-fullname').text(user.fullname || '—');
  $('#view-username').text('@' + (user.username || '—'));
  $('#view-age').text(user.age || '—');
  $('#view-dob').text(formatDate(user.dob) || '—');
  $('#view-gender').text(capitalize(user.gender) || '—');
  $('#view-email-c').text(user.email || '—');
  $('#view-contact').text(user.contact || '—');
  $('#view-city').text(user.city || '—');
  $('#view-college').text(user.college || '—');

  $('#edit-fullname').val(user.fullname || '');
  $('#edit-age').val(user.age || '');
  $('#edit-dob').val(user.dob || '');
  $('#edit-gender').val(user.gender || '');
  $('#edit-contact').val(user.contact || '');
  $('#edit-city').val(user.city || '');
  $('#edit-college').val(user.college || '');

  $('#stat-age').text(user.age || '—');
  $('#stat-days').text(daysSince(user.created_at) || '1');
}

function renderProfileFromSession() {
  const user = {
    fullname: sessionData.name || 'Intern User',
    username: sessionData.username || 'intern',
    email: sessionData.email || 'intern@aureum.luxe',
    age: '—', dob: '—', gender: '—', contact: '—', city: '—', college: '—'
  };
  renderProfile(user);
}

function toggleEdit(section) {
  const view = $(`#view-${section}`);
  const edit = $(`#edit-${section}`);

  if (edit.is(':hidden')) {
    view.hide();
    edit.fadeIn(250);
    $(`#toggle-personal-edit`).html('<i class="fa fa-xmark me-1"></i>Cancel');
  } else {
    edit.hide();
    view.fadeIn(250);
    $(`#toggle-personal-edit`).html('<i class="fa fa-pen me-1"></i>Edit');
  }
}

async function saveProfile(section) {
  const updates = {};

  if (section === 'personal') {
    const fullname = $('#edit-fullname').val().trim();
    const age = Number($('#edit-age').val());
    const dob = $('#edit-dob').val();
    const gender = $('#edit-gender').val();

    if (!fullname) { showToast('Full name is required', 'error'); return; }
    if (!age || age < 16) { showToast('Valid age required', 'error'); return; }

    updates.fullname = fullname;
    updates.age = age;
    updates.dob = dob || null;
    updates.gender = gender;
    updates.updated_at = serverTimestamp();
  }

  if (section === 'contact') {
    updates.contact = $('#edit-contact').val().trim();
    updates.city = $('#edit-city').val().trim();
    updates.college = $('#edit-college').val().trim();
    updates.updated_at = serverTimestamp();
  }

  try {
    await updateDoc(doc(db, 'users', sessionData.userId), updates);
    if (section === 'personal' && auth.currentUser) {
      await updateProfile(auth.currentUser, { displayName: updates.fullname });
    }
    showToast('Profile updated successfully!', 'success');
    loadProfile();
    $(`#edit-${section}`).hide();
    $(`#view-${section}`).fadeIn(250);
    $('#toggle-personal-edit').html('<i class="fa fa-pen me-1"></i>Edit');
  } catch (error) {
    showToast(error.message || 'Update failed', 'error');
  }
}

async function changePassword() {
  const curr = $('#curr-password').val();
  const newPass = $('#new-password').val();
  const confirm = $('#confirm-new-password').val();

  if (!curr || !newPass || !confirm) { showToast('All password fields are required', 'error'); return; }
  if (newPass.length < 8) { showToast('New password must be at least 8 characters', 'error'); return; }
  if (newPass !== confirm) { showToast('Passwords do not match', 'error'); return; }

  try {
    const user = auth.currentUser;
    if (!user) throw new Error('Not authenticated');

    const credential = EmailAuthProvider.credential(user.email, curr);
    await reauthenticateWithCredential(user, credential);
    await updatePassword(user, newPass);

    showToast('Password changed successfully!', 'success');
    toggleEdit('password');
    $('#curr-password, #new-password, #confirm-new-password').val('');
  } catch (error) {
    showToast(error.message || 'Failed to change password', 'error');
  }
}

async function logout() {
  try {
    await signOut(auth);
  } catch (error) {
    console.warn('Firebase signout failed', error);
  }
  localStorage.removeItem('aureum_session');
  window.location.href = 'login.html';
}

function togglePass(id, icon) {
  const inp = document.getElementById(id);
  inp.type = inp.type === 'text' ? 'password' : 'text';
  $(icon).toggleClass('fa-eye fa-eye-slash');
}

function capitalize(str) {
  if (!str) return '';
  return str.charAt(0).toUpperCase() + str.slice(1).replace(/_/g, ' ');
}

function formatDate(dateVal) {
  if (!dateVal) return '—';
  try {
    let date = dateVal;
    if (typeof dateVal === 'object' && typeof dateVal.toDate === 'function') {
      date = dateVal.toDate();
    }
    return new Date(date).toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' });
  } catch {
    return '—';
  }
}

function daysSince(dateVal) {
  if (!dateVal) return 1;
  let date = dateVal;
  if (typeof dateVal === 'object' && typeof dateVal.toDate === 'function') {
    date = dateVal.toDate();
  }
  const diff = Date.now() - new Date(date).getTime();
  return Math.max(1, Math.floor(diff / 86400000));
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

window.toggleEdit = toggleEdit;
window.saveProfile = saveProfile;
window.changePassword = changePassword;
window.logout = logout;
window.togglePass = togglePass;
