import { getMessaging, getToken, onMessage } from 'firebase/messaging';
import { auth, db } from './firebase';
import { initializeApp } from 'firebase/app';

// Firebase config for messaging
const firebaseConfig = {
  apiKey: "AIzaSyC9mipoo8TnXhUQsMFm8UDGfj1e3PTWLvc",
  authDomain: "oracle-8eebf.firebaseapp.com",
  projectId: "oracle-8eebf",
  storageBucket: "oracle-8eebf.firebasestorage.app",
  messagingSenderId: "309480069747",
  appId: "1:309480069747:web:e33cc5e72115a9cc5c2806",
  measurementId: "G-4XD6DGZBZM"
};

const app = initializeApp(firebaseConfig, 'messaging');
const messaging = getMessaging(app);

// Your Firebase Cloud Messaging VAPID key (from Firebase Console > Project Settings > Cloud Messaging)
const VAPID_KEY = 'BIp3jb-C-1b5lv6xzVlYNBN18yIHzeZcujNXWFQkcCVuPyBWeOHgNJmgPps9CaKS3e-Tyj2uc5XzAVZcXNYYgGk';

export class PushNotificationService {
  /**
   * Request notification permission and get FCM token
   */
  static async requestPermission(): Promise<string | null> {
    try {
      console.log('🔔 Requesting notification permission...');
      
      const permission = await Notification.requestPermission();
      
      if (permission === 'granted') {
        console.log('✅ Notification permission granted');
        
        // Get FCM token
        const token = await getToken(messaging, {
          vapidKey: VAPID_KEY
        });
        
        if (token) {
          console.log('🔑 FCM Token:', token);
          // Save token to Firestore for this user
          await this.saveFCMToken(token);
          return token;
        } else {
          console.log('❌ No registration token available');
          return null;
        }
      } else if (permission === 'denied') {
        console.log('❌ Notification permission denied');
        return null;
      } else {
        console.log('⚠️ Notification permission dismissed');
        return null;
      }
    } catch (error) {
      console.error('❌ Error getting notification permission:', error);
      return null;
    }
  }

  /**
   * Save FCM token to Firestore user document
   */
  private static async saveFCMToken(token: string): Promise<void> {
    try {
      const { doc, setDoc } = await import('firebase/firestore');
      
      const user = auth.currentUser;
      if (!user) {
        console.log('⚠️ No authenticated user to save token');
        return;
      }

      await setDoc(
        doc(db, 'users', user.uid),
        {
          fcmToken: token,
          fcmTokenUpdated: new Date()
        },
        { merge: true }
      );

      console.log('✅ FCM token saved to Firestore');
    } catch (error) {
      console.error('❌ Error saving FCM token:', error);
    }
  }

  /**
   * Listen for foreground messages
   */
  static listenForMessages(callback: (payload: any) => void): void {
    onMessage(messaging, (payload) => {
      console.log('🔔 Foreground message received:', payload);
      callback(payload);
      
      // Show browser notification even in foreground
      if (Notification.permission === 'granted') {
        new Notification(
          payload.notification?.title || 'Smart Hostel Power',
          {
            body: payload.notification?.body || '',
            icon: payload.notification?.icon || '/icon-192.png',
            badge: '/icon-192.png'
          }
        );
      }
    });
  }

  /**
   * Check if notifications are supported and enabled
   */
  static isSupported(): boolean {
    return 'Notification' in window && 'serviceWorker' in navigator;
  }

  /**
   * Get current notification permission status
   */
  static getPermissionStatus(): NotificationPermission {
    if (!this.isSupported()) {
      return 'denied';
    }
    return Notification.permission;
  }
}
