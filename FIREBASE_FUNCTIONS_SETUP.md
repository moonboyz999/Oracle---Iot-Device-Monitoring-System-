# Firebase Functions Setup for Tuya Smart Plug

This guide shows how to set up Firebase Cloud Functions as a backend proxy for your Tuya smart plugs, solving CORS issues completely.

## 🚀 **Setup Firebase Functions**

### **Step 1: Install Firebase CLI**
```bash
npm install -g firebase-tools
```

### **Step 2: Login to Firebase**
```bash
firebase login
```

### **Step 3: Initialize Functions (if not done already)**
```bash
firebase init functions
```
- Select your existing Firebase project
- Choose JavaScript
- Install dependencies

### **Step 4: Set Tuya Environment Variables**
```bash
firebase functions:config:set tuya.app_key="a7wv5mme4ahhrt33p3xa"
firebase functions:config:set tuya.app_secret="84xswk9s7m34eyydc8yed5px4cmxppm3"
```

### **Step 5: Replace Functions Code**
Copy the contents of `firebase-functions/index.js` to your `functions/index.js` file.

### **Step 6: Install Dependencies**
```bash
cd functions
npm install node-fetch@2.6.7
```

### **Step 7: Deploy Functions**
```bash
firebase deploy --only functions
```

## 🧪 **Testing**

### **In Your Web App Console:**
```javascript
// Test Firebase Functions connection
testFirebaseTuya()

// Test device control via Firebase
firebaseTuyaService.controlDevicePower("a39f41794792bf9fc11hews", true)
```

### **Manual Test:**
```javascript
// Get device status
firebaseTuyaService.getDeviceStatus("a39f41794792bf9fc11hews")

// Check if device is online
firebaseTuyaService.isDeviceOnline("a39f41794792bf9fc11hews")
```

## ✅ **Benefits of Firebase Functions Approach**

1. **✅ No CORS Issues** - Server-side API calls
2. **✅ Secure Credentials** - API keys stored securely
3. **✅ Authentication** - Firebase Auth integration
4. **✅ Logging** - All actions logged to Firestore
5. **✅ Auto-sync** - Scheduled function updates device states
6. **✅ Scalable** - Firebase handles scaling automatically

## 📋 **Functions Created**

### **controlTuyaDevice**
- Control device power on/off
- Get device status and info
- Requires authentication
- Logs all actions

### **syncTuyaDeviceData**
- Runs every 5 minutes
- Syncs all device states from Tuya to Firebase
- Updates Firestore with latest status

## 🔧 **Integration with Your App**

The `FirebaseTuyaService` in your app automatically:
- Calls Firebase Functions instead of Tuya API directly
- Updates Firestore immediately for responsive UI
- Handles authentication and error logging
- Provides real-time subscriptions to device changes

## 🎯 **Next Steps**

1. **Deploy functions**: `firebase deploy --only functions`
2. **Test in browser**: Run `testFirebaseTuya()` in console
3. **Add devices**: Use Admin Dashboard → Smart Plugs
4. **Monitor logs**: Check Firebase Console for function logs

No more CORS issues! 🎉