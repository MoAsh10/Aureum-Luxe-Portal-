import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.11.0/firebase-app.js';
import { getAuth, createUserWithEmailAndPassword as realCreateUser, signInWithEmailAndPassword as realSignIn, signOut as realSignOut, onAuthStateChanged as realOnAuthStateChanged, updateProfile as realUpdateProfile, reauthenticateWithCredential as realReauthenticate, EmailAuthProvider as realEmailAuth, updatePassword as realUpdatePassword } from 'https://www.gstatic.com/firebasejs/10.11.0/firebase-auth.js';
import { getFirestore, doc as realDoc, setDoc as realSetDoc, getDoc as realGetDoc, updateDoc as realUpdateDoc, query as realQuery, where as realWhere, collection as realCollection, limit as realLimit, getDocs as realGetDocs, serverTimestamp as realTimestamp } from 'https://www.gstatic.com/firebasejs/10.11.0/firebase-firestore.js';

const firebaseConfig = {
  apiKey: 'YOUR_API_KEY',
  authDomain: 'YOUR_PROJECT.firebaseapp.com',
  projectId: 'YOUR_PROJECT_ID',
  storageBucket: 'YOUR_PROJECT.appspot.com',
  messagingSenderId: 'YOUR_SENDER_ID',
  appId: 'YOUR_APP_ID'
};

const isSandbox = !firebaseConfig.apiKey || firebaseConfig.apiKey === 'YOUR_API_KEY';

let auth, db;
let createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, onAuthStateChanged, updateProfile, reauthenticateWithCredential, EmailAuthProvider, updatePassword;
let doc, setDoc, getDoc, updateDoc, query, where, collection, limit, getDocs, serverTimestamp;

if (isSandbox) {
  // ─── LOCAL MOCK SANDBOX SYSTEM ───────────────────────────────────
  const mockUsersKey = 'aureum_mock_auth_users';
  
  const getMockUsers = () => {
    const data = localStorage.getItem(mockUsersKey);
    return data ? JSON.parse(data) : {};
  };

  const saveMockUsers = (users) => {
    localStorage.setItem(mockUsersKey, JSON.stringify(users));
  };

  // Determine current active mock session
  let currentMockUser = null;
  const sessionRaw = localStorage.getItem('aureum_session');
  if (sessionRaw) {
    try {
      const s = JSON.parse(sessionRaw);
      currentMockUser = { uid: s.userId, email: s.email, displayName: s.name || '' };
    } catch (e) {}
  }

  auth = { currentUser: currentMockUser };
  db = { type: 'mock_db' };

  const delay = (ms = 500) => new Promise(res => setTimeout(res, ms));

  createUserWithEmailAndPassword = async (authObj, email, password) => {
    await delay(700);
    const users = getMockUsers();
    
    // Check if email already taken
    for (const uid in users) {
      if (users[uid].email.toLowerCase() === email.toLowerCase()) {
        throw new Error('Firebase: Error (auth/email-already-in-use).');
      }
    }

    const uid = 'mock_uid_' + Math.random().toString(36).substring(2, 11);
    const newUser = { uid, email, password, displayName: '' };
    users[uid] = newUser;
    saveMockUsers(users);

    currentMockUser = { uid, email, displayName: '' };
    auth.currentUser = currentMockUser;
    return { user: currentMockUser };
  };

  signInWithEmailAndPassword = async (authObj, email, password) => {
    await delay(700);
    const users = getMockUsers();
    let matched = null;
    
    for (const uid in users) {
      if (users[uid].email.toLowerCase() === email.toLowerCase()) {
        matched = users[uid];
        break;
      }
    }

    if (!matched || matched.password !== password) {
      throw new Error('Firebase: Error (auth/invalid-credential).');
    }

    currentMockUser = { uid: matched.uid, email: matched.email, displayName: matched.displayName || '' };
    auth.currentUser = currentMockUser;
    return { user: currentMockUser };
  };

  signOut = async (authObj) => {
    await delay(300);
    currentMockUser = null;
    auth.currentUser = null;
  };

  onAuthStateChanged = (authObj, callback) => {
    setTimeout(() => {
      callback(currentMockUser);
    }, 100);
    return () => {};
  };

  updateProfile = async (userObj, profile) => {
    await delay(200);
    if (!userObj) throw new Error('No active user to update.');
    const users = getMockUsers();
    if (users[userObj.uid]) {
      users[userObj.uid].displayName = profile.displayName;
      saveMockUsers(users);
    }
    userObj.displayName = profile.displayName;
    if (currentMockUser && currentMockUser.uid === userObj.uid) {
      currentMockUser.displayName = profile.displayName;
    }
  };

  reauthenticateWithCredential = async (userObj, credential) => {
    await delay(400);
    const users = getMockUsers();
    const u = users[userObj.uid];
    if (!u || u.password !== credential.password) {
      throw new Error('Firebase: Error (auth/wrong-password).');
    }
    return true;
  };

  EmailAuthProvider = {
    credential: (email, password) => ({ email, password })
  };

  updatePassword = async (userObj, newPassword) => {
    await delay(600);
    const users = getMockUsers();
    if (users[userObj.uid]) {
      users[userObj.uid].password = newPassword;
      saveMockUsers(users);
    }
  };

  // Firestore Emulation
  doc = (dbObj, collectionName, id) => ({ collectionName, id });

  setDoc = async (docRef, data) => {
    await delay(600);
    const key = `aureum_mock_db_${docRef.collectionName}_${docRef.id}`;
    localStorage.setItem(key, JSON.stringify(data));
  };

  getDoc = async (docRef) => {
    await delay(500);
    const key = `aureum_mock_db_${docRef.collectionName}_${docRef.id}`;
    const raw = localStorage.getItem(key);
    if (!raw) {
      return {
        exists: () => false,
        data: () => null
      };
    }
    return {
      exists: () => true,
      data: () => JSON.parse(raw)
    };
  };

  updateDoc = async (docRef, updates) => {
    await delay(500);
    const key = `aureum_mock_db_${docRef.collectionName}_${docRef.id}`;
    const raw = localStorage.getItem(key);
    const current = raw ? JSON.parse(raw) : {};
    const merged = { ...current, ...updates };
    localStorage.setItem(key, JSON.stringify(merged));
  };

  query = (collectionRef, ...constraints) => {
    return { collectionRef, constraints };
  };

  where = (field, operator, value) => ({ type: 'where', field, operator, value });

  collection = (dbObj, path) => ({ path });

  limit = (n) => ({ type: 'limit', value: n });

  getDocs = async (queryObj) => {
    await delay(500);
    const path = queryObj.collectionRef ? queryObj.collectionRef.path : queryObj.path;
    const prefix = `aureum_mock_db_${path}_`;
    const list = [];

    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key.startsWith(prefix)) {
        const raw = localStorage.getItem(key);
        if (raw) list.push(JSON.parse(raw));
      }
    }

    let filtered = list;
    const constraints = queryObj.constraints || [];
    for (const c of constraints) {
      if (c.type === 'where') {
        filtered = filtered.filter(docData => {
          const val = docData[c.field];
          if (c.operator === '==') {
            return String(val).toLowerCase() === String(c.value).toLowerCase();
          }
          return true;
        });
      }
    }

    const limitConstraint = constraints.find(c => c.type === 'limit');
    if (limitConstraint) {
      filtered = filtered.slice(0, limitConstraint.value);
    }

    const docSnaps = filtered.map(d => ({
      data: () => d
    }));

    return {
      empty: docSnaps.length === 0,
      docs: docSnaps
    };
  };

  serverTimestamp = () => new Date().toISOString();



} else {
  // ─── REAL FIREBASE INITIALIZATION ───────────────────────────────
  const app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = getFirestore(app);

  createUserWithEmailAndPassword = realCreateUser;
  signInWithEmailAndPassword = realSignIn;
  signOut = realSignOut;
  onAuthStateChanged = realOnAuthStateChanged;
  updateProfile = realUpdateProfile;
  reauthenticateWithCredential = realReauthenticate;
  EmailAuthProvider = realEmailAuth;
  updatePassword = realUpdatePassword;

  doc = realDoc;
  setDoc = realSetDoc;
  getDoc = realGetDoc;
  updateDoc = realUpdateDoc;
  query = realQuery;
  where = realWhere;
  collection = realCollection;
  limit = realLimit;
  getDocs = realGetDocs;
  serverTimestamp = realTimestamp;
}

export {
  auth,
  db,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  updateProfile,
  reauthenticateWithCredential,
  EmailAuthProvider,
  updatePassword,
  doc,
  setDoc,
  getDoc,
  updateDoc,
  query,
  where,
  collection,
  limit,
  getDocs,
  serverTimestamp
};
