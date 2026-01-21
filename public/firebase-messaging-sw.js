// Firebase Cloud Messaging Service Worker
importScripts('https://www.gstatic.com/firebasejs/10.7.1/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.7.1/firebase-messaging-compat.js');

// Firebase configuration (aligned with main app)
firebase.initializeApp({
  apiKey: "AIzaSyC9mipoo8TnXhUQsMFm8UDGfj1e3PTWLvc",
  authDomain: "oracle-8eebf.firebaseapp.com",
  projectId: "oracle-8eebf",
  storageBucket: "oracle-8eebf.firebasestorage.app",
  messagingSenderId: "309480069747",
  appId: "1:309480069747:web:e33cc5e72115a9cc5c2806",
  measurementId: "G-4XD6DGZBZM"
});

const messaging = firebase.messaging();

// Background message handler
messaging.onBackgroundMessage((payload) => {
  console.log('🔔 Received background message:', payload);

  const notificationTitle = payload.notification?.title || 'Smart Hostel Power Alert';
  const notificationOptions = {
    body: payload.notification?.body || 'You have a new notification',
    icon: payload.notification?.icon || '/icon-192.png',
    badge: '/icon-192.png',
    vibrate: [200, 100, 200],
    data: payload.data,
    tag: payload.data?.tag || 'hostel-notification',
    requireInteraction: payload.data?.requireInteraction === 'true'
  };

  return self.registration.showNotification(notificationTitle, notificationOptions);
});
