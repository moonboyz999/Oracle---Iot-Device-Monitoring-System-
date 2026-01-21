# Room A12 Setup Instructions

To apply the Tuya Smart Plug Dashboard to Room A12, you need to configure Firebase with the device link.

## Option 1: Using Firebase Console (Recommended)

1. Go to [Firebase Console](https://console.firebase.google.com)
2. Select your project: **oracle-8eebf**
3. Go to **Firestore Database**

### Step 1: Create Device Configuration
- Collection: `devices`
- Document ID: `device_A12_smartplug`
- Add the following fields:

```json
{
  "id": "device_A12_smartplug",
  "name": "Room A12 Smart Plug",
  "roomId": "room_A12",
  "tuyaDeviceId": "eb5818581c3005c3c25gov",
  "isActive": true,
  "powerState": false,
  "isOnline": true,
  "lastUpdated": "2026-01-03" (use current timestamp)
}
```

### Step 2: Create/Update Room Configuration
- Collection: `rooms`
- Document ID: `room_A12`
- Add/Update the following fields:

```json
{
  "number": "A12",
  "block": "A",
  "floor": 1,
  "capacity": 2,
  "occupied": true,
  "deviceId": "device_A12_smartplug",
  "lastUpdated": "2026-01-03" (use current timestamp)
}
```

## Option 2: Using Admin SDK via Backend

If you have Node.js + Firebase Admin SDK set up, run:
```bash
node setup-room-a12.js
```

(Requires firebase-admin credentials configured)

## Verification

After setup, the dashboard will appear when you:
1. Click on Room A12 in the app
2. The **TuyaSmartPlugDashboard** component will render with:
   - Real-time power consumption
   - On/Off toggle
   - Daily usage chart
   - Device information (voltage, current, total energy)

## What Gets Connected

- **Room**: A12
- **Tuya Device ID**: `eb5818581c3005c3c25gov` (the smart plug)
- **Device Config ID**: `device_A12_smartplug`
- **Dashboard**: Automatically displayed in RoomDetailsScreen when device is configured
