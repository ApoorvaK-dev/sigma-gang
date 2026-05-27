importScripts('https://www.gstatic.com/firebasejs/10.0.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.0.0/firebase-messaging-compat.js');

firebase.initializeApp({
  apiKey: "AIzaSyCUW7hUkNiBJ3Kza7xwKaU5bUngch5Qv8M",
  authDomain: "the-sigma-gang.firebaseapp.com",
  projectId: "the-sigma-gang",
  storageBucket: "the-sigma-gang.firebasestorage.app",
  messagingSenderId: "584567816066",
  appId: "1:584567816066:web:3081905e1011ef0f60199b"
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  console.log('[firebase-messaging-sw.js] Received background message ', payload);
  const notificationTitle = payload.notification?.title || "New Message";
  const notificationOptions = {
    body: payload.notification?.body || "You have a new transmission.",
    icon: '/icons/icon-192x192.png',
    data: payload.data
  };

  self.registration.showNotification(notificationTitle, notificationOptions);
});
