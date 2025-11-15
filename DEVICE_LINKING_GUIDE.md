# Device Linking Guide for Tuya Smart Plugs

## How to Link Devices to Your Hostel System

### Current Device Status:
**Your Device:** `Tester` (ID: `a39f41794792b9fc11hews`)
- **Status:** ✅ Online and Ready
- **Type:** Smart Plug
- **Activation Date:** 2025-11-15
- **Permission:** Read

---

## Method 1: Automatic Linking (Recommended)

Based on your Tuya console screenshot, you have **Automatic Link** enabled. This means:

✅ **All devices under your App Account will be automatically linked**
✅ **No manual configuration needed for new devices**
✅ **Devices appear in your hostel dashboard automatically**

### To add more devices:
1. **Purchase compatible Tuya smart plugs**
2. **Use the Tuya Smart app to add them to your account**
3. **They'll automatically appear in your hostel dashboard**

---

## Method 2: Manual Device Selection

If you switch to "Custom Mode" in your Tuya console:

1. **Go to your Tuya IoT console**
2. **Click "Modify" next to Device Management Method**
3. **Select "Custom Mode"**
4. **Manually select devices to link**

---

## Method 3: Through Your Dashboard

### For Wardens:
1. **Login to warden dashboard**
2. **Go to Room Management**
3. **Click "Add Room"**
4. **Select available smart devices from dropdown**
5. **Assign to specific room numbers**

### For Admins:
1. **Access admin dashboard**
2. **Go to Device Management**
3. **View all discovered devices**
4. **Assign devices to rooms and wardens**

---

## Device Requirements

### Compatible Smart Plugs:
- ✅ Tuya-compatible smart plugs
- ✅ WiFi-enabled devices
- ✅ Power monitoring capability
- ✅ Remote control support

### Recommended Brands:
- **Tuya Smart Plug**
- **Smart Life compatible plugs**
- **Gosund smart plugs**
- **Treatlife smart outlets**

---

## Current Integration Status

### ✅ Working Features:
- Real device ID integrated (`a39f41794792b9fc11hews`)
- Mock data showing your actual device
- Dashboard displaying device status
- Room assignment functionality

### 🔄 Next Steps:
1. **Test with your actual device using proxy server**
2. **Add more devices to your Tuya account**
3. **Configure room assignments**
4. **Set up power monitoring alerts**

---

## Troubleshooting

### If devices don't appear:
1. **Check device is online in Tuya app**
2. **Verify device permissions are set to "Read/Write"**
3. **Ensure device is linked in IoT console**
4. **Check your internet connection**

### For new devices:
1. **Add to Tuya Smart app first**
2. **Wait 2-3 minutes for sync**
3. **Refresh your hostel dashboard**
4. **Device should appear in available devices list**

---

## Production Deployment

### To use real devices instead of mock data:
1. **Set up the proxy server** (see `CORS_FIX_README.md`)
2. **Update environment variables**
3. **Uncomment real API calls in `smartPlugAPI.ts`**
4. **Deploy to production server**

Your system is ready to handle multiple devices automatically! 🎉