// firebase-portal.js — arranque de Firebase para el prototipo del Portal.
// Se carga como <script src> externo (no como script inline) para que el
// framework no intente mapear su contenido.
(function () {
  if (window.NAC) return; // evita doble inicialización
  if (!firebase.apps.length) {
    firebase.initializeApp({
      apiKey: "AIzaSyDbi7s1e_GE1kjPROaqngndsjmDKDhOyhQ",
      authDomain: "not-acroissant.firebaseapp.com",
      projectId: "not-acroissant",
      storageBucket: "not-acroissant.firebasestorage.app",
      messagingSenderId: "368096917829",
      appId: "1:368096917829:web:cc6d17fbd3d52f0d84662c",
      measurementId: "G-T7WGQJMNQH",
    });
  }
  var auth = firebase.auth();
  var db = firebase.firestore();
  var TS = firebase.firestore.FieldValue.serverTimestamp;

  window.NAC = {
    onAuth: function (cb) {
      return auth.onAuthStateChanged(function (user) {
        // Upsert del perfil para el panel de administración (colección `users`).
        if (user) {
          db.collection("users").doc(user.uid).set({
            email: user.email || "",
            displayName: user.displayName || "",
            lastLogin: TS(),
          }, { merge: true }).catch(function () {});
        }
        cb(user);
      });
    },
    login: function (email, pass) {
      if (email && pass) return auth.signInWithEmailAndPassword(email, pass);
      return auth.signInAnonymously();
    },
    logout: function () { return auth.signOut(); },

    // Crea el pedido con número único NAC-AAAAMMDD-0043 (transacción atómica).
    crearPedido: function (items, opts) {
      var uid = auth.currentUser && auth.currentUser.uid;
      if (!uid) return Promise.reject(new Error("Sin sesion"));
      var pago = (opts && opts.pago) || "card";
      return db.runTransaction(function (tx) {
        var counterRef = db.collection("counters").doc("orders");
        return tx.get(counterRef).then(function (snap) {
          var next = (snap.exists ? snap.data().value : 0) + 1;
          var hoy = new Date().toISOString().slice(0, 10).split("-").join("");
          var orderNumber = "NAC-" + hoy + "-" + String(next).padStart(4, "0");
          var total = items.reduce(function (s, i) { return s + i.precioUnitario * i.cantidad; }, 0);
          var orderRef = db.collection("orders").doc();
          tx.set(counterRef, { value: next }, { merge: true });
          tx.set(orderRef, {
            orderNumber: orderNumber, uid: uid, items: items, total: total, pago: pago,
            entrega: (opts && opts.entrega) || "pickup",
            estado: pago === "zelle" ? "pendiente_pago" : "pendiente",
            createdAt: TS(), updatedAt: TS(),
          });
          return { orderNumber: orderNumber, total: total, id: orderRef.id };
        });
      });
    },

    // Guarda el número de confirmación de Zelle que ingresa el cliente.
    confirmarZelle: function (orderId, confirmacion) {
      return db.collection("orders").doc(orderId).update({
        zelleConfirmacion: confirmacion || "(cliente marcó enviado)",
        updatedAt: TS(),
      });
    },

    escucharPedidos: function (uid, cb) {
      return db.collection("orders").where("uid", "==", uid).orderBy("createdAt", "desc")
        .onSnapshot(function (snap) {
          cb(snap.docs.map(function (d) { return Object.assign({ id: d.id }, d.data()); }));
        });
    },
  };
  window.dispatchEvent(new Event("nac-ready"));
})();
