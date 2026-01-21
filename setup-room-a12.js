#!/usr/bin/env node

/**
 * Setup script to link the Tuya device to Room A12
 * Configures Firebase documents for the device and room
 */

import { initializeApp } from 'firebase/app';
import { getFirestore, collection, doc, setDoc, Timestamp } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyC9mipoo8TnXhUQsMFm8UDGfj1e3PTWLvc",
  authDomain: "oracle-8eebf.firebaseapp.com",
  projectId: "oracle-8eebf",
  storageBucket: "oracle-8eebf.firebasestorage.app",
  messagingSenderId: "309480069747",
  appId: "1:309480069747:web:e33cc5e72115a9cc5c2806",
  measurementId: "G-4XD6DGZBZM"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

async function setupRoomA12() {
  try {
    console.log("🔧 Setting up Room A12 with Tuya Smart Plug...\n");

    // Device configuration
    const DEVICE_ID = "eb5818581c3005c3c25gov";
    const ROOM_ID = "room_A12";
    const ROOM_NUMBER = "A12";

    // Step 1: Create/Update Device Configuration
    console.log("📱 Creating device configuration...");
    const deviceConfig = {
      id: "device_A12_smartplug",
      name: "Room A12 Smart Plug",
      roomId: ROOM_ID,
      tuyaDeviceId: DEVICE_ID,
      isActive: true,
      powerState: false,
      isOnline: true,
      lastUpdated: Timestamp.now(),
    };

    await setDoc(doc(db, "devices", "device_A12_smartplug"), deviceConfig);
    console.log(
      "✅ Device config created: device_A12_smartplug\n"
    );

    // Step 2: Create/Update Room Configuration
    console.log("🏠 Creating room configuration...");
    const roomConfig = {
      number: ROOM_NUMBER,
      block: "A",
      floor: 1,
      capacity: 2,
      occupied: true,
      deviceId: "device_A12_smartplug",
      lastUpdated: Timestamp.now(),
    };

    await setDoc(doc(db, "rooms", ROOM_ID), roomConfig, { merge: true });
    console.log(
      "✅ Room config created/updated: " + ROOM_ID + "\n"
    );

    console.log("🎉 Room A12 setup completed successfully!");
    console.log("\n📊 Configuration Summary:");
    console.log("   Room: A12");
    console.log("   Device ID (Tuya): eb5818581c3005c3c25gov");
    console.log("   Device Config ID: device_A12_smartplug");
    console.log("   Dashboard will now show when viewing Room A12 details\n");

    process.exit(0);
  } catch (error) {
    console.error("❌ Error setting up Room A12:", error);
    process.exit(1);
  }
}

// Run setup
setupRoomA12();
