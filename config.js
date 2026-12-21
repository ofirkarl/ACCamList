/* AC CamList: the Firebase connection (project ac-cam-list, database in Tel Aviv).
   These values only name the project; who may read or change what is decided by the
   security rules (tools/firestore.rules), published in the Firebase console. */
window.AC_CONFIG = {
  firebase: {
    apiKey: "AIzaSyBpjNfRzDdHSD8UhHKr7QkMPSI9aNq8iZY",
    authDomain: "ac-cam-list.firebaseapp.com",
    projectId: "ac-cam-list",
    storageBucket: "ac-cam-list.firebasestorage.app",
    messagingSenderId: "401684340681",
    appId: "1:401684340681:web:ed8b1961cf2cda66ec5218"
  },
  // Firebase App Check (21.12): the reCAPTCHA Enterprise site key, used only on the addresses the key lists
  // (elsewhere, such as localhost in the checks, the app runs without App Check)
  appCheck: "6Ldlo00uAAAAAL9sXn82hi-mxXb0HS7WSD1Te7qC",
  appCheckHosts: ["accamlist.ofiwan.com", "ofirkarl.github.io", "ac-cam-list.firebaseapp.com", "ac-cam-list.web.app"]
};
