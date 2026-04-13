importScripts(
  'https://www.gstatic.com/firebasejs/10.8.1/firebase-app-compat.js',
);
importScripts(
  'https://www.gstatic.com/firebasejs/10.8.1/firebase-messaging-compat.js',
);

// TODO: Replace with your config when pushing to production
firebase.initializeApp({
  apiKey: 'AIzaSyCAFJcZ_4IVmOO-85WWSHQeE1FcdH3uKuM',
  authDomain: 'loondry-submitter.firebaseapp.com',
  projectId: 'loondry-submitter',
  storageBucket: 'loondry-submitter.firebasestorage.app',
  messagingSenderId: '730085540905',
  appId: '1:730085540905:web:7272261acab577390c4838',
  measurementId: 'G-FCWSW1JC4H',
});

const messaging = firebase.messaging();

// Handle background messages
messaging.onBackgroundMessage((payload) => {
  console.log(
    '[firebase-messaging-sw.js] Received background message ',
    payload,
  );

  const notificationTitle = payload.notification?.title || 'Loondry';
  const notificationOptions = {
    body: payload.notification?.body || 'You have a new notification.',
    icon: payload.notification?.icon || '/icon-192x192.png',
    data: payload.data,
  };

  self.registration.showNotification(notificationTitle, notificationOptions);
});
