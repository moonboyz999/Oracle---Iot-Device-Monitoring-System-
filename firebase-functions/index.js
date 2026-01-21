const functions = require('firebase-functions');
const admin = require('firebase-admin');
const crypto = require('crypto');

admin.initializeApp();

// Tuya configuration - store these in Firebase environment config
const TUYA_CONFIG = {
  appKey: functions.config().tuya.app_key || 'a7wv5mme4ahhrt33p3xa',
  appSecret: functions.config().tuya.app_secret || '84xswk9s7m34eyydc8yed5px4cmxppm3',
  baseUrl: 'https://openapi.tuyaus.com'
};

// Generate Tuya API signature
function generateSignature(method, url, headers, body, appKey, appSecret, timestamp, nonce) {
  const bodyHash = crypto.createHash('sha256').update(body).digest('hex');
  const contentType = headers['content-type'] || 'application/json';
  
  const stringToSign = [method, bodyHash, contentType, url].join('\n');
  const signStr = appKey + timestamp + nonce + stringToSign;
  
  return crypto
    .createHmac('sha256', appSecret)
    .update(signStr, 'utf8')
    .digest('hex')
    .toUpperCase();
}

// Get Tuya access token
let tokenCache = { token: null, expires: 0 };

async function getAccessToken() {
  // Return cached token if still valid
  if (tokenCache.token && Date.now() < tokenCache.expires) {
    return tokenCache.token;
  }

  const timestamp = Date.now().toString();
  const nonce = crypto.randomBytes(16).toString('hex');
  const url = '/v1.0/token?grant_type=1';
  const body = '';

  const headers = {
    'client_id': TUYA_CONFIG.appKey,
    't': timestamp,
    'sign_method': 'HMAC-SHA256',
    'nonce': nonce,
    'Content-Type': 'application/json'
  };

  const signature = generateSignature(
    'GET',
    url,
    headers,
    body,
    TUYA_CONFIG.appKey,
    TUYA_CONFIG.appSecret,
    timestamp,
    nonce
  );

  headers['sign'] = signature;

  const response = await fetch(`${TUYA_CONFIG.baseUrl}${url}`, {
    method: 'GET',
    headers
  });

  const data = await response.json();
  
  if (data.success && data.result) {
    // Cache token for 2 hours minus 5 minutes buffer
    tokenCache.token = data.result.access_token;
    tokenCache.expires = Date.now() + (data.result.expire_time - 300) * 1000;
    return tokenCache.token;
  } else {
    throw new Error(`Failed to get access token: ${data.msg}`);
  }
}

// Firebase Cloud Function for Tuya device control
exports.controlTuyaDevice = functions.https.onCall(async (data, context) => {
  try {
    // Verify user is authenticated
    if (!context.auth) {
      throw new functions.https.HttpsError('unauthenticated', 'User must be authenticated');
    }

    const { deviceId, action, value } = data;
    
    if (!deviceId || !action) {
      throw new functions.https.HttpsError('invalid-argument', 'Missing required parameters');
    }

    // Get access token
    const accessToken = await getAccessToken();
    
    // Prepare request
    const timestamp = Date.now().toString();
    const nonce = crypto.randomBytes(16).toString('hex');
    const url = `/v1.0/devices/${deviceId}/commands`;
    
    let requestBody = {};
    
    // Handle different actions
    switch (action) {
      case 'control_power':
        requestBody = {
          commands: [{ code: 'switch_1', value: Boolean(value) }]
        };
        break;
      case 'get_status':
        // For status, we use GET method
        const statusUrl = `/v1.0/devices/${deviceId}/status`;
        return await makeStatusRequest(statusUrl, accessToken);
      case 'get_device_info':
        const infoUrl = `/v1.0/devices/${deviceId}`;
        return await makeStatusRequest(infoUrl, accessToken);
      default:
        throw new functions.https.HttpsError('invalid-argument', 'Unknown action');
    }

    const body = JSON.stringify(requestBody);
    
    const headers = {
      'client_id': TUYA_CONFIG.appKey,
      'access_token': accessToken,
      't': timestamp,
      'sign_method': 'HMAC-SHA256',
      'nonce': nonce,
      'Content-Type': 'application/json'
    };

    const signature = generateSignature(
      'POST',
      url,
      headers,
      body,
      TUYA_CONFIG.appKey,
      TUYA_CONFIG.appSecret,
      timestamp,
      nonce
    );

    headers['sign'] = signature;

    const response = await fetch(`${TUYA_CONFIG.baseUrl}${url}`, {
      method: 'POST',
      headers,
      body
    });

    const result = await response.json();
    
    // Log the action for admin tracking
    await admin.firestore().collection('device_logs').add({
      deviceId,
      action,
      value,
      result: result.success,
      timestamp: admin.firestore.FieldValue.serverTimestamp(),
      userId: context.auth.uid
    });

    return result;

  } catch (error) {
    console.error('Tuya control error:', error);
    throw new functions.https.HttpsError('internal', error.message);
  }
});

// Helper function for GET requests
async function makeStatusRequest(url, accessToken) {
  const timestamp = Date.now().toString();
  const nonce = crypto.randomBytes(16).toString('hex');
  
  const headers = {
    'client_id': TUYA_CONFIG.appKey,
    'access_token': accessToken,
    't': timestamp,
    'sign_method': 'HMAC-SHA256',
    'nonce': nonce,
    'Content-Type': 'application/json'
  };

  const signature = generateSignature(
    'GET',
    url,
    headers,
    '',
    TUYA_CONFIG.appKey,
    TUYA_CONFIG.appSecret,
    timestamp,
    nonce
  );

  headers['sign'] = signature;

  const response = await fetch(`${TUYA_CONFIG.baseUrl}${url}`, {
    method: 'GET',
    headers
  });

  return await response.json();
}

// Function to sync device data to Firestore
exports.syncTuyaDeviceData = functions.pubsub
  .schedule('every 5 minutes')
  .onRun(async (context) => {
    try {
      // Get all devices from Firestore
      const devicesSnapshot = await admin.firestore()
        .collection('devices')
        .where('isActive', '==', true)
        .get();

      const promises = [];

      devicesSnapshot.forEach(doc => {
        const device = doc.data();
        if (device.tuyaDeviceId) {
          promises.push(syncSingleDevice(doc.id, device.tuyaDeviceId));
        }
      });

      await Promise.all(promises);
      console.log('Device sync completed');
      
    } catch (error) {
      console.error('Device sync error:', error);
    }
  });

async function syncSingleDevice(deviceConfigId, tuyaDeviceId) {
  try {
    const accessToken = await getAccessToken();
    
    // Get device status
    const statusResult = await makeStatusRequest(
      `/v1.0/devices/${tuyaDeviceId}/status`,
      accessToken
    );
    
    const deviceInfoResult = await makeStatusRequest(
      `/v1.0/devices/${tuyaDeviceId}`,
      accessToken
    );

    if (statusResult.success && deviceInfoResult.success) {
      // Update Firestore with latest data
      await admin.firestore().collection('devices').doc(deviceConfigId).update({
        isOnline: deviceInfoResult.result.online,
        powerState: statusResult.result.find(s => s.code === 'switch_1')?.value || false,
        lastUpdated: admin.firestore.FieldValue.serverTimestamp(),
        lastSyncSuccess: true
      });
    }
  } catch (error) {
    console.error(`Sync error for device ${tuyaDeviceId}:`, error);
    
    // Mark sync failure
    await admin.firestore().collection('devices').doc(deviceConfigId).update({
      lastSyncSuccess: false,
      lastSyncError: error.message,
      lastUpdated: admin.firestore.FieldValue.serverTimestamp()
    });
  }
}