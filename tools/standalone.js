/* AC CamList outside Claude: the same small surface the app asks Claude for (db, user, downloads),
   answered by Firebase (Firestore + sign-in) when config.js has a project, and by nothing otherwise,
   so the app keeps everything in this browser on its own. */
(function () {
  var SDK = 'https://www.gstatic.com/firebasejs/13.5.1/';
  var cfg = window.AC_CONFIG && window.AC_CONFIG.firebase;
  var standalone = false; try { standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; } catch (e) {}
  var CODES = {'permission-denied': 'not_granted', 'unauthenticated': 'not_granted', 'invalid-argument': 'invalid_argument', 'not-found': 'invalid_argument', 'unavailable': 'unavailable', 'resource-exhausted': 'resource_exhausted', 'deadline-exceeded': 'unavailable'};
  var wrapErr = function (e) { console.warn(e); return {code: CODES[e && e.code] || (e && e.code) || 'unknown'}; };
  // Firestore keeps no arrays directly inside arrays: carry inner ones as {_a: [...]}
  var enc = function (v) { return Array.isArray(v) ? v.map(function (x) { return Array.isArray(x) ? {_a: enc(x)} : enc(x); }) : (v && typeof v === 'object') ? Object.fromEntries(Object.entries(v).filter(function (kv) { return kv[0] !== ''; }).map(function (kv) { return [kv[0], enc(kv[1])]; })) : v; };
  var dec = function (v) { return Array.isArray(v) ? v.map(dec) : (v && typeof v === 'object') ? (Object.keys(v).length === 1 && Array.isArray(v._a) ? dec(v._a) : Object.fromEntries(Object.entries(v).map(function (kv) { return [kv[0], dec(kv[1])]; }))) : v; };

  var conn = null;
  function connect() {
    if (conn) return conn;
    conn = (async function () {
      if (!cfg || !cfg.apiKey) return null;
      var mods = await Promise.all([import(SDK + 'firebase-app.js'), import(SDK + 'firebase-auth.js'), import(SDK + 'firebase-firestore.js')]);
      var A = mods[0], AU = mods[1], F = mods[2];
      // on Firebase's own address, sign-in runs on the same address (needed inside an iPhone home-screen app)
      var onFbHost = /\.(firebaseapp\.com|web\.app)$/.test(location.hostname);
      var c = onFbHost ? Object.assign({}, cfg, {authDomain: location.hostname}) : cfg;
      var app = A.initializeApp(c);
      // App Check (21.12): Firebase answers only this site, not a copy of it elsewhere. On once config.js has the reCAPTCHA Enterprise
      // site key (AC_CONFIG.appCheck); Firebase refuses unchecked requests only after Enforce is tapped in its console
      // and only on the addresses the key lists (AC_CONFIG.appCheckHosts): off them (localhost, the checks) reCAPTCHA would refuse it
      var ack = window.AC_CONFIG && window.AC_CONFIG.appCheck, ackHosts = (window.AC_CONFIG && window.AC_CONFIG.appCheckHosts) || [];
      if (ackHosts.indexOf(location.hostname) < 0) ack = null;
      if (ack) { try { var AC = await import(SDK + 'firebase-app-check.js'); AC.initializeAppCheck(app, {provider: new AC.ReCaptchaEnterpriseProvider(ack), isTokenAutoRefreshEnabled: true}); } catch (e) { console.warn(e); } }
      var auth = AU.getAuth(app), fs;
      // Firestore's own cache in memory, not shared between tabs (ACC Boss 22.12): the multi-tab cache (the Android app and a Chrome tab
      // share it) hit the SDK's INTERNAL ASSERTION b815 in removeAndCleanupTarget, which kills Firestore until a reload (firebase-js-sdk
      // #10822, #10614; 13.5.1 is the newest). Nothing is lost: the lists are kept in this browser's own storage, and the first snapshot
      // of every open sends up whatever the account lacks
      try { fs = F.initializeFirestore(app, {ignoreUndefinedProperties: true, localCache: F.memoryLocalCache()}); }
      catch (e) { fs = F.initializeFirestore(app, {ignoreUndefinedProperties: true}); }
      var redirectErr = null;
      try { await AU.getRedirectResult(auth); } catch (e) { redirectErr = e; }
      try { await auth.authStateReady(); } catch (e) {}
      if (!auth.currentUser) await AU.signInAnonymously(auth);
      // a guest who signs in with Google for the first time: the Google account's full name replaces the name typed as a guest (meFromAccount)
      var GUEST = 'accam-guest-to-google';
      var docsOf = function (uid) { return F.collection(fs, 'users/' + uid + '/docs'); };
      // a Google account that already has lists elsewhere: bring this device's productions into it (its own settings stay)
      async function adopt(cred) {
        var anon = auth.currentUser, carry = [];
        if (anon && anon.isAnonymous) { var s = await F.getDocs(docsOf(anon.uid)).catch(function () { return null; }); if (s) s.docs.forEach(function (d) { if (d.id !== 'settings') carry.push([d.id, d.data()]); }); }
        // the Google account already has its own name, phone and settings: they win over the guest's (who disappears from the Control room)
        if (anon && anon.isAnonymous) await F.deleteDoc(F.doc(fs, 'stats/' + anon.uid)).catch(function () {});
        try { localStorage.removeItem('accam-settings-v1'); localStorage.removeItem(GUEST); } catch (e) {}
        var r = await AU.signInWithCredential(auth, cred);
        await Promise.all(carry.map(function (x) { return F.setDoc(F.doc(docsOf(r.user.uid), x[0]), x[1], {merge: true}).catch(function () {}); }));
      }
      if (redirectErr && redirectErr.code === 'auth/credential-already-in-use') {
        var rc = AU.GoogleAuthProvider.credentialFromError(redirectErr);
        if (rc) { await adopt(rc); location.reload(); await new Promise(function () {}); }
      }
      var provider = new AU.GoogleAuthProvider();
      try { provider.setCustomParameters({prompt: 'select_account'}); } catch (e) {}
      window.AC_AUTH = {
        // verified: false for an email account whose address isn't confirmed yet (Google's addresses come confirmed)
        user: function () { var u = auth.currentUser; return u && !u.isAnonymous ? {name: u.displayName || '', email: u.email || '', verified: !!u.emailVerified || !u.providerData.some(function (p) { return p.providerId === 'password'; })} : null; },
        // the confirming mail (Ofir, 20.12): its link leads back to the app; checkVerified asks Firebase whether it was tapped
        sendVerify: function () { var u = auth.currentUser; if (!u || u.isAnonymous) return Promise.resolve(); return AU.sendEmailVerification(u, {url: location.origin + location.pathname}); },
        checkVerified: async function () { var u = auth.currentUser; if (!u || u.isAnonymous) return false; await AU.reload(u); if (auth.currentUser.emailVerified) { await auth.currentUser.getIdToken(true).catch(function () {}); return true; } return false; },
        // once, right after a guest became a Google account here: true (and forgotten)
        fromGuest: function () { var u = auth.currentUser; try { if (u && !u.isAnonymous && localStorage.getItem(GUEST)) { localStorage.removeItem(GUEST); return true; } } catch (e) {} return false; },
        signIn: async function () {
          var u = auth.currentUser;
          try { if (u && u.isAnonymous) localStorage.setItem(GUEST, '1'); } catch (e) {}
          try {
            if (standalone && onFbHost) { if (u && u.isAnonymous) await AU.linkWithRedirect(u, provider); else await AU.signInWithRedirect(auth, provider); return; }
            if (u && u.isAnonymous) await AU.linkWithPopup(u, provider); else await AU.signInWithPopup(auth, provider);
          } catch (e) {
            if (e && e.code === 'auth/credential-already-in-use') { var cred = AU.GoogleAuthProvider.credentialFromError(e); if (!cred) throw e; await adopt(cred); }
            else if (e && /popup-closed-by-user|cancelled-popup-request/.test(e.code || '')) return;
            else throw e;
          }
          location.reload();
        },
        // email and password (Ofir, 18.12): an account without Google. A guest who makes one keeps everything (the same account,
        // linked); a guest who signs in to one brings this phone's lists into it, and that account's own name and settings win
        emailUp: async function (email, pw) {
          var u = auth.currentUser, cred = AU.EmailAuthProvider.credential(email, pw);
          if (u && u.isAnonymous) await AU.linkWithCredential(u, cred); else await AU.createUserWithEmailAndPassword(auth, email, pw);
          // a new email account confirms its address first: the mail goes out now, and the app opens on "Check your email"
          try { await AU.sendEmailVerification(auth.currentUser, {url: location.origin + location.pathname}); localStorage.setItem('accam-mail-sent', String(Date.now())); } catch (e) { console.warn(e); }
          location.reload();
        },
        emailIn: async function (email, pw) {
          var u = auth.currentUser;
          if (u && u.isAnonymous) await adopt(AU.EmailAuthProvider.credential(email, pw)); else await AU.signInWithEmailAndPassword(auth, email, pw);
          location.reload();
        },
        reset: function (email) { return AU.sendPasswordResetEmail(auth, email); },
        // "Delete my account and data" (Ofir, 20.12): everything under users/<uid> (lists, settings, forms, forms from mail) and
        // stats/<uid>, then the sign-in itself. Firebase asks for a recent sign-in to delete an account: if it's older, the data is
        // gone anyway, the phone signs out, and 'relogin' says so
        deleteAll: async function () {
          var u = auth.currentUser; if (!u || u.isAnonymous) return;
          for (var c of ['docs', 'files', 'inbox']) {
            var s = await F.getDocs(F.collection(fs, 'users/' + u.uid + '/' + c));
            await Promise.all(s.docs.map(function (d) { return F.deleteDoc(d.ref); }));
          }
          await F.deleteDoc(F.doc(fs, 'stats/' + u.uid)).catch(function () {});
          try { await AU.deleteUser(u); return 'done'; }
          catch (e) { if (e && e.code === 'auth/requires-recent-login') { await AU.signOut(auth); return 'relogin'; } throw e; }
        },
        signOut: async function () {
          await AU.signOut(auth);
          try { ['accam-productions-v1', 'accam-settings-v1'].forEach(function (k) { localStorage.removeItem(k); }); } catch (e) {}
          location.reload();
        }
      };
      var me = auth.currentUser.uid;
      // how much the app is used: each account writes its own numbers (stats/<uid>); only the maker's account (listed under admins/) reads them all
      window.AC_STATS = {
        uid: me,
        // refused (the rules): noted, for the Control room to say so; offline, the write just waits
        write: function (d) { return F.setDoc(F.doc(fs, 'stats/' + me), enc(d), {merge: true}).then(function () { window.AC_STATS.refused = null; },
          function (e) { window.AC_STATS.refused = { at: Date.now(), code: String((e && e.code) || 'error').slice(0, 40) }; }); },
        // straight from the server (never a cached answer): 'ok', 'missing', 'denied' (rules), 'offline', or the error's code
        check: function () { return F.getDocFromServer(F.doc(fs, 'admins/' + me)).then(function (x) { return x.exists() ? 'ok' : 'missing'; }).catch(function (e) { var c = e && e.code || 'error'; return c === 'permission-denied' ? 'denied' : c === 'unavailable' ? 'offline' : c; }); },
        isAdmin: function () { return window.AC_STATS.check().then(function (r) { return r === 'ok'; }); },
        // the most recently active users first, at most 300 (anonymous visits add documents that are never cleaned up)
        list: function () { return F.getDocs(F.query(F.collection(fs, 'stats'), F.orderBy('updated', 'desc'), F.limit(300))).then(function (x) { return x.docs.map(function (d) { return Object.assign({uid: d.id}, dec(d.data())); }); }); }
      };
      // data/users/<me>: the lists and settings (users/<uid>/docs); data/users/<me>/f/files: the rental forms' files, in pieces
      // (users/<uid>/files); data/users/<me>/f/inbox: forms that came by mail, waiting to be filed (users/<uid>/inbox, see mail-forms.gs)
      var mapCol = function (path) {
        var m = /^data\/users\/([^/]+)(?:\/f\/(files|inbox))?$/.exec(path);
        if (!m || m[1] !== me) throw {code: 'invalid_argument'};
        return m[2] ? F.collection(fs, 'users/' + me + '/' + m[2]) : docsOf(me);
      };
      var db = {
        collection: function (path) {
          var col = mapCol(path);
          return {
            doc: function (id) {
              var ref = F.doc(col, id);
              return {
                set: function (d) { return F.setDoc(ref, enc(d)).catch(function (e) { throw wrapErr(e); }); },
                get: function () { return F.getDoc(ref).then(function (x) { return {id: x.id, exists: x.exists(), data: function () { return dec(x.data()); }}; }).catch(function (e) { throw wrapErr(e); }); },
                delete: function () { return F.deleteDoc(ref).catch(function (e) { throw wrapErr(e); }); }
              };
            },
            onSnapshot: function (cb, err) {
              return F.onSnapshot(col, {includeMetadataChanges: true}, function (s) {
                cb({docs: s.docs.map(function (d) { return {id: d.id, exists: true, data: function () { return dec(d.data()); }}; }), metadata: {fromCache: s.metadata.fromCache}});
              }, function (e) { var w = wrapErr(e); if (err) err(w); });
            }
          };
        }
      };
      // the catalog for everyone: shared/<house> holds the maker's published catalog edits, and the 5 before it (hist, newest first;
      // prev is the first of them, as older versions read it) for an undo.
      // Anyone reads it; only the maker (admins/) writes it
      var shared = {
        all: function () { return F.getDocs(F.collection(fs, 'shared')).then(function (x) { var o = {}; x.docs.forEach(function (d) { var v = d.data(); if (v && v.data) o[d.id] = {data: dec(v.data), at: v.at || '', prevAt: (v.prev && v.prev.at) || ''}; }); return o; }); },
        publish: async function (hid, data) {
          var ref = F.doc(fs, 'shared/' + hid), cur = await F.getDoc(ref).catch(function () { return null; }), c = cur && cur.exists() ? cur.data() : null;
          var at = new Date().toISOString(), hist = (c && c.data ? [{data: c.data, at: c.at || ''}] : []).concat(c && Array.isArray(c.hist) ? c.hist : c && c.prev && c.prev.data ? [c.prev] : []).slice(0, 5);
          // too big for one document with its history: keep fewer versions back (at least the one before)
          for (var n = hist.length; ; n = Math.max(0, n - 2)) {
            try { await F.setDoc(ref, {data: enc(data), at: at, by: me, hist: hist.slice(0, n), prev: hist[0] && n ? hist[0] : null}); break; }
            catch (e) { if (n <= 1 || (e && e.code !== 'invalid-argument')) throw wrapErr(e); }
          }
          return {at: at, prevAt: c && c.at || ''};
        },
        undo: async function (hid) {
          var ref = F.doc(fs, 'shared/' + hid), cur = await F.getDoc(ref).catch(function (e) { throw wrapErr(e); }), c = cur.exists() ? cur.data() : null;
          var h = c && Array.isArray(c.hist) && c.hist.length ? c.hist : c && c.prev && c.prev.data ? [c.prev] : [];
          if (h.length && h[0].data) { var rest = h.slice(1); await F.setDoc(ref, {data: h[0].data, at: h[0].at || '', by: me, hist: rest, prev: rest[0] || null}).catch(function (e) { throw wrapErr(e); }); return {data: dec(h[0].data), at: h[0].at || '', prevAt: rest[0] ? rest[0].at || '' : ''}; }
          await F.deleteDoc(ref).catch(function (e) { throw wrapErr(e); }); return null;
        }
      };
      return {db: db, user: {id: async function () { return me; }}, shared: shared};
    })().catch(function (e) { console.warn('cloud', e); return null; });
    return conn;
  }

  // saving a file: on an iPhone or iPad the share sheet (its "Save to Files"), since downloads there go nowhere useful;
  // everywhere else, Android included, a plain download to the Downloads folder
  var downloads = {
    save: async function (o) {
      var blob = o.data instanceof Blob ? o.data : new Blob([o.data], {type: /\.csv$/i.test(o.filename) ? 'text/csv;charset=utf-8' : 'text/plain;charset=utf-8'});
      var ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
      if (ios && navigator.canShare && typeof File === 'function') {
        var file = new File([blob], o.filename, {type: blob.type || 'application/octet-stream'});
        if (navigator.canShare({files: [file]})) {
          try { await navigator.share({files: [file], title: o.filename}); return; }
          catch (e) { if (e && e.name === 'AbortError') throw {code: 'declined'}; }
        }
      }
      var url = URL.createObjectURL(blob), a = document.createElement('a');
      a.href = url; a.download = o.filename; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 30000);
    }
  };

  // the catalog for everyone (see shared above), for the app to load on start and the maker to publish
  if (cfg && cfg.apiKey) window.AC_SHARED = {
    all: async function () { var c = await connect(); return c ? c.shared.all() : {}; },
    publish: async function (hid, data) { var c = await connect(); if (!c) throw {code: 'offline'}; return c.shared.publish(hid, data); },
    undo: async function (hid) { var c = await connect(); if (!c) throw {code: 'offline'}; return c.shared.undo(hid); }
  };

  window.claude = {
    use: async function (name) {
      if (name === 'downloads') return downloads;
      if (name === 'db') { var c = await connect(); return c && c.db; }
      if (name === 'user') { var c2 = await connect(); return c2 && c2.user; }
      return null;
    }
  };
})();
