// A Firebase compat stand-in for screenshots and tests: auth (anonymous, Google, e-mail) and a Firestore whose data
// lives in Node (window.__fsOp, see store.js), so several pages (two phones) share it: lobbies, matches, queries.
// a stand-in for the Firebase compat SDK: the database lives in localStorage (shared by every tab of the test),
// the sign-in state in each tab's own memory (as the Telegram web view and the phone's browser are separate)
(function () {
  var LOG = window.__fbLog = [];
  // ---- a shared Firestore stand-in: every page of the test talks to one store in Node (window.__fsOp) ----
  var LOG2 = window.__fsLog = [];
  function fs(op, args) { return Promise.resolve(window.__fsOp(op, JSON.stringify(args))).then(function (r) { return r == null ? null : JSON.parse(r); }); }
  // values coming back: {__ts: ms} -> a Timestamp-like object
  function revive(v) { if (v && typeof v === 'object') { if (typeof v.__ts === 'number' && Object.keys(v).length === 1) { var ms = v.__ts; return { toMillis: function () { return ms; }, toDate: function () { return new Date(ms); }, seconds: Math.floor(ms / 1000) }; }
    if (Array.isArray(v)) return v.map(revive); var o = {}; for (var k in v) o[k] = revive(v[k]); return o; } return v; }
  function snapOf(path, data) { var id = path.split('/').pop(); return { id: id, exists: data != null, data: function () { return data == null ? undefined : revive(data); }, ref: docRef(path) }; }
  function docRef(path) {
    var id = path.split('/').pop();
    return {
      id: id, path: path,
      set: function (d, o) { return fs('set', { path: path, data: d, merge: !!(o && o.merge) }).then(function () {}); },
      update: function (d) { if (typeof d !== 'object' || d === null) return Promise.resolve(); return fs('update', { path: path, data: d }).then(function (r) { if (r && r.error) throw new Error(r.error); }); },
      get: function () { return fs('get', { path: path }).then(function (d) { return snapOf(path, d); }); },
      delete: function () { return fs('delete', { path: path }).then(function () {}); },
      onSnapshot: function (cb, err) { var last = '#', live = true;
        var tick = function () { if (!live) return; fs('get', { path: path }).then(function (d) { var j = JSON.stringify(d); if (j !== last) { last = j; try { cb(snapOf(path, d)); } catch (e) { console.warn(e); } } }); };
        tick(); var t = setInterval(tick, 350); return function () { live = false; clearInterval(t); }; },
      collection: function (n) { return coll(path + '/' + n); }
    };
  }
  function query(path, conds, order, lim) {
    var q = {
      where: function (f, op, v) { return query(path, conds.concat([[f, op, v]]), order, lim); },
      orderBy: function (f, dir) { return query(path, conds, [f, dir || 'asc'], lim); },
      limit: function (n) { return query(path, conds, order, n); },
      get: function () { return fs('query', { path: path, conds: conds, order: order, limit: lim }).then(function (rows) {
        var docs = rows.map(function (r) { return snapOf(path + '/' + r.id, r.data); });
        return { docs: docs, empty: !docs.length, size: docs.length, forEach: function (f) { docs.forEach(f); } }; }); },
      onSnapshot: function (cb) { var last = '#', live = true; var tick = function () { if (!live) return; q.get().then(function (s) { var j = JSON.stringify(s.docs.map(function (d) { return [d.id, d.data()]; })); if (j !== last) { last = j; cb(s); } }); };
        tick(); var t = setInterval(tick, 400); return function () { live = false; clearInterval(t); }; }
    };
    return q;
  }
  function coll(path) { var q = query(path, [], null, null);
    q.doc = function (id) { return docRef(path + '/' + (id || ('auto' + Math.random().toString(36).slice(2, 12)))); };
    q.add = function (d) { var r = q.doc(); return r.set(d).then(function () { return r; }); }; return q; }
  var DB = { collection: coll,
    batch: function () { var ops = []; return { set: function (r, d, o) { ops.push(function () { return r.set(d, o); }); }, update: function (r, d) { ops.push(function () { return r.update(d); }); }, delete: function (r) { ops.push(function () { return r.delete(); }); }, commit: function () { return ops.reduce(function (p, f) { return p.then(f); }, Promise.resolve()); } }; },
    runTransaction: function (fn) { var writes = []; var tx = { get: function (r) { return r.get(); }, set: function (r, d, o) { writes.push(function () { return r.set(d, o); }); return tx; }, update: function (r, d) { writes.push(function () { return r.update(d); }); return tx; }, delete: function (r) { writes.push(function () { return r.delete(); }); return tx; } };
      return Promise.resolve(fn(tx)).then(function (res) { return writes.reduce(function (p, f) { return p.then(f); }, Promise.resolve()).then(function () { return res; }); }); } };
  var user = null, listeners = [];
  function notify() { listeners.forEach(function (cb) { setTimeout(function () { cb(user); }, 0); }); }
  function decorate(u) {
    u.sendEmailVerification = function (st) { LOG.push('sendEmailVerification ' + (st && st.url)); return Promise.resolve(); };
    u.reload = function () { if (window.__mockVerified) u.emailVerified = true; LOG.push('reload'); return Promise.resolve(); };
    u.getIdToken = function () { return Promise.resolve('tok'); };
    return u;
  }
  function passwordUser(base, email) { var u = base || { uid: 'p-' + Math.random().toString(36).slice(2, 8) }; u.isAnonymous = false; u.emailVerified = false; u.email = email; u.displayName = null; u.photoURL = null; u.providerData = [{ providerId: 'password' }]; return decorate(u); }
  function googleUser(base) { var u = base || { uid: 'g-' + Math.random().toString(36).slice(2, 8) }; u.isAnonymous = false; u.displayName = 'Test Google'; u.email = 'tester@example.com'; u.photoURL = null; u.providerData = [{ providerId: 'google.com' }]; u.emailVerified = true; return decorate(u); }
  function anonUser() { var u = { uid: 'anon-' + Math.random().toString(36).slice(2, 8), isAnonymous: true, providerData: [], displayName: null, email: null };
    u.linkWithCredential = function (cred) { LOG.push('linkWithCredential ' + (cred && (cred.idToken || cred.providerId))); if (cred && cred.providerId === 'password') passwordUser(u, cred.email); else googleUser(u); return Promise.resolve({ user: u, credential: cred }); };
    u.linkWithPopup = function () { return Promise.reject({ code: 'auth/popup-blocked' }); }; return u; }
  var AUTH = {
    get currentUser() { return user; },
    onAuthStateChanged: function (cb) { listeners.push(cb); setTimeout(function () { cb(user); }, 0); return function () {}; },
    signInAnonymously: function () { user = anonUser(); LOG.push('signInAnonymously'); notify(); return Promise.resolve({ user: user }); },
    signInWithPopup: function () { user = googleUser(); LOG.push('signInWithPopup'); notify(); return Promise.resolve({ user: user, credential: { providerId: 'google.com', idToken: 'IDTOKEN-' + user.uid, accessToken: 'AT' } }); },
    signInWithRedirect: function () { LOG.push('signInWithRedirect'); sessionStorage.setItem('mockRedirect', '1'); setTimeout(function () { location.reload(); }, 50); return new Promise(function () {}); },
    getRedirectResult: function () { if (!sessionStorage.getItem('mockRedirect')) return Promise.resolve(null); sessionStorage.removeItem('mockRedirect'); user = googleUser(); notify(); return Promise.resolve({ user: user, credential: { providerId: 'google.com', idToken: 'IDTOKEN-' + user.uid, accessToken: 'AT' } }); },
    signInWithCredential: function (cred) { user = googleUser(); LOG.push('signInWithCredential ' + (cred && cred.idToken)); notify(); return Promise.resolve({ user: user }); },
    signInWithEmailAndPassword: function (e) { user = passwordUser(null, e); notify(); return Promise.resolve({ user: user }); },
    createUserWithEmailAndPassword: function (e) { user = passwordUser(null, e); notify(); return Promise.resolve({ user: user }); },
    sendPasswordResetEmail: function (e, st) { LOG.push('sendPasswordResetEmail ' + e + ' ' + (st && st.url)); return Promise.resolve(); },
    signOut: function () { user = null; notify(); return Promise.resolve(); },
    setPersistence: function () { return Promise.resolve(); }
  };
  function P(id) { this.providerId = id; this.addScope = function () {}; this.setCustomParameters = function () {}; }
  var GP = function () { P.call(this, 'google.com'); }; GP.credential = function (id, at) { return { providerId: 'google.com', idToken: id, accessToken: at }; };
  var FP = function () { P.call(this, 'facebook.com'); };
  var OP = function (id) { P.call(this, id); };
  window.firebase = {
    initializeApp: function () { return {}; },
    analytics: function () { return { logEvent: function () {} }; },
    firestore: Object.assign(function () { return DB; }, { FieldValue: { serverTimestamp: function () { return { __ts: 0 }; }, increment: function (n) { return { __inc: n }; }, delete: function () { return { __del: 1 }; } }, FieldPath: Object.assign(function (p) { this.p = p; }, { documentId: function () { return '__id'; } }), Timestamp: { now: function () { var ms = Date.now(); return { toMillis: function () { return ms; } }; } } }),
    auth: Object.assign(function () { return AUTH; }, { GoogleAuthProvider: GP, FacebookAuthProvider: FP, OAuthProvider: OP, EmailAuthProvider: { credential: function (e, p) { return { providerId: 'password', email: e }; } }, Auth: { Persistence: { LOCAL: 'local', SESSION: 'session' } } })
  };
})();
