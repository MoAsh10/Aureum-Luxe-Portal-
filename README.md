# 🚀 Aureum Luxe Portal

A full-stack **Register → Login → Profile** web application built for the Aureum Luxe membership experience.

---

## 📁 Folder Structure

```
aureum-luxe/
├── assets/
│   └── schema.sql          ← MySQL table definitions
├── css/
│   └── style.css           ← All global styles (glassmorphism dark theme)
├── js/
│   ├── login.js            ← jQuery AJAX login + localStorage session
│   ├── profile.js          ← jQuery AJAX profile load/update
│   └── register.js         ← jQuery AJAX multi-step registration
├── php/
│   ├── db_config.php       ← legacy PHP backend helpers (Firebase client-side now used)
│   ├── login.php           ← legacy login/logout endpoint
│   ├── profile.php         ← legacy profile fetch/update endpoint
│   └── register.php        ← legacy registration endpoint
├── index.html              ← Landing page (redirects if logged in)
├── login.html              ← Sign-in page
├── profile.html            ← Authenticated profile dashboard
└── register.html           ← Multi-step registration page
```

---

## ✅ Requirements Checklist

| Requirement | Status | Detail |
|---|---|---|
| HTML / CSS / JS / PHP in separate files | ✅ | Zero co-existing code across file types |
| jQuery AJAX only (no form submit) | ✅ | All calls via `$.ajax()` with `application/json` |
| Bootstrap for form responsiveness | ✅ | Bootstrap 5.3 grid + components |
| Firebase Authentication | ✅ | Email/password auth via Firebase Auth |
| Firebase Firestore for profiles | ✅ | `users/{uid}` documents store profile data |
| Client-side session validation | ✅ | Browser localStorage + Firebase Auth state |
| Session via browser localStorage | ✅ | Token stored as `aureum_session` in localStorage |

---

## 🛠️ Tech Stack

- **Frontend**: HTML5, CSS3 (custom glassmorphism), JavaScript (ES6+)
- **UI Framework**: Bootstrap 5.3
- **AJAX**: jQuery 3.7
- **Icons**: Font Awesome 6.5
- **Backend**: PHP 8.1+
- **Auth DB**: Firebase Authentication
- **Profile DB**: Firebase Firestore
- **Session Store**: Browser localStorage + Firebase Auth

---

## ⚙️ Setup Instructions

### 1. Prerequisites
- A Firebase project with Authentication and Firestore enabled
- A Firebase Web app configuration

### 2. Firebase Setup
1. Go to `https://console.firebase.google.com/`
2. Create a new project
3. Enable **Email/Password** sign-in under Authentication
4. Create a Firestore database in production or test mode
5. Copy your Firebase Web SDK config values
6. Paste them into `js/firebase-init.js`

### 3. Serve
Use XAMPP, a static server, or any local web server.
For example, with XAMPP:
- Copy the project into `C:\xampp\htdocs\guvi-internship`
- Start Apache
- Open `http://localhost/guvi-internship`

---

## 🔐 Auth Flow

```
Register (register.html)
  → Firebase Auth: createUserWithEmailAndPassword
  → Firestore: save profile under users/{uid}
  → Redirect to login.html

Login (login.html)
  → Firebase Auth: signInWithEmailAndPassword
  → Firestore: load profile by email or username
  → Store session data in localStorage as 'aureum_session'
  → Redirect to profile.html

Profile (profile.html)
  → Firebase Auth: validate current user
  → Firestore: read users/{uid} document
  → Renders profile and enables inline editing

Logout
  → Firebase Auth: signOut
  → localStorage.removeItem('aureum_session')
  → Redirect to login.html
```

---

## 🎨 UI Features

- **Dark glassmorphism** design with emerald green accent
- **Multi-step registration** (3 steps: Account → Personal → Security)
- **Password strength indicator** with live scoring
- **Inline profile editing** (no page reload)
- **Toast notifications** for all actions
- **Animated background** with radial gradients + noise texture
- **Floating icon** animation on brand logo
- **Fully responsive** via Bootstrap grid

---

## 📝 Notes

- No `<form>` submission anywhere — all actions are handled client-side via JavaScript
- Legacy PHP files remain in `php/`, but authentication now uses Firebase Auth
- Profile storage uses Firebase Firestore instead of a traditional SQL/NoSQL backend
- localStorage key: `aureum_session` (JSON: token, uid, username, email, name)

---

*Built for Aureum Luxe Portal 2025*
