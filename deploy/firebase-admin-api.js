// firebase-admin-api.js — API del panel de administración (window.NACAdmin).
// Requiere que firebase-portal.js ya haya inicializado Firebase (evento nac-ready).
(function () {
  if (window.NACAdmin) return;
  function wire() {
    var db = firebase.firestore();
    var auth = firebase.auth();
    var TS = firebase.firestore.FieldValue.serverTimestamp;

    window.NACAdmin = {
      onAuth: function (cb) { return auth.onAuthStateChanged(cb); },
      login: function (email, pass) { return auth.signInWithEmailAndPassword(email, pass); },
      logout: function () { return auth.signOut(); },

      // Un admin es un uid con documento en la colección `admins`.
      esAdmin: function (uid) {
        return db.collection("admins").doc(uid).get()
          .then(function (d) { return d.exists; })
          .catch(function () { return false; });
      },

      escucharTodosPedidos: function (cb) {
        return db.collection("orders").orderBy("createdAt", "desc").limit(400)
          .onSnapshot(function (snap) {
            cb(snap.docs.map(function (d) { return Object.assign({ id: d.id }, d.data()); }));
          });
      },

      actualizarEstado: function (orderId, estado) {
        return db.collection("orders").doc(orderId).update({ estado: estado, updatedAt: TS() });
      },

      // Marca el Zelle como verificado y pasa el pedido a "pendiente" (en cola).
      verificarPago: function (orderId) {
        return db.collection("orders").doc(orderId).update({
          pagoVerificado: true, estado: "pendiente", updatedAt: TS(),
        });
      },

      // Perfiles de cliente (los upserta firebase-portal.js en cada login).
      escucharClientes: function (cb) {
        return db.collection("users").onSnapshot(function (snap) {
          cb(snap.docs.map(function (d) { return Object.assign({ uid: d.id }, d.data()); }));
        });
      },

      escucharCatalogo: function (cb) {
        return db.collection("catalogo").onSnapshot(function (snap) {
          var out = {};
          snap.docs.forEach(function (d) { out[d.id] = d.data(); });
          cb(out);
        });
      },

      guardarProducto: function (id, data) {
        return db.collection("catalogo").doc(id).set(Object.assign({}, data, { updatedAt: TS() }), { merge: true });
      },
    };
    window.dispatchEvent(new Event("nac-admin-ready"));
  }
  if (window.firebase && firebase.apps && firebase.apps.length) wire();
  else window.addEventListener("nac-ready", wire, { once: true });
})();
