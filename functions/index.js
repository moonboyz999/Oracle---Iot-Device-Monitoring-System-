const { onRequest } = require("firebase-functions/v2/https");
const admin = require("firebase-admin");
const crypto = require("crypto");

admin.initializeApp();
const db = admin.firestore();

// Tuya OAuth 2.0 App Configuration
const TUYA_OAUTH_CONFIG = {
  clientId: "9ny8f4ndh7nvf7gmg48a",
  clientSecret: "056057a4f22648a6bf55fcd2d743037a",
  redirectUri: "https://localhost:5173/auth/callback",
  loginUrl: "https://app-h5.iot787.com/d/login",
  baseUrl: "https://openapi.tuyaus.com" // Western America endpoint
};

console.log("🔧 Initializing Tuya OAuth Functions...");
console.log("📱 Client ID:", TUYA_OAUTH_CONFIG.clientId);

// Generate signature for Tuya API requests
function generateSign(method, path, body, clientId, clientSecret, accessToken = '', t = null) {
  const timestamp = t || Date.now().toString();
  
  // Create string to sign
  const bodyHash = crypto.createHash('sha256').update(body || '').digest('hex');
  const stringToSign = method + '\n' + bodyHash + '\n' + '\n' + path;
  
  // Sign string = client_id + access_token + t + stringToSign
  const signStr = clientId + (accessToken || '') + timestamp + stringToSign;
  
  // Generate HMAC-SHA256 signature
  const sign = crypto.createHmac('sha256', clientSecret)
    .update(signStr)
    .digest('hex')
    .toUpperCase();
  
  return { sign, t: timestamp };
}

// Make Tuya API request with user's access token
async function tuyaOAuthRequest(method, path, body = null, userAccessToken) {
  const bodyStr = body ? JSON.stringify(body) : '';
  const { sign, t } = generateSign(method, path, bodyStr, TUYA_OAUTH_CONFIG.clientId, TUYA_OAUTH_CONFIG.clientSecret, userAccessToken);
  
  const headers = {
    'client_id': TUYA_OAUTH_CONFIG.clientId,
    'access_token': userAccessToken,
    'sign': sign,
    't': t,
    'sign_method': 'HMAC-SHA256',
    'Content-Type': 'application/json'
  };
  
  const url = `${TUYA_OAUTH_CONFIG.baseUrl}${path}`;
  console.log(`📡 OAuth Request: ${method} ${url}`);
  
  const options = {
    method,
    headers
  };
  
  if (body && method !== 'GET') {
    options.body = bodyStr;
  }
  
  const response = await fetch(url, options);
  const data = await response.json();
  console.log(`📨 Response:`, JSON.stringify(data));
  return data;
}

// Get user's Tuya tokens from Firestore
async function getUserTuyaTokens(uid) {
  const doc = await db.collection('users').doc(uid).collection('tuyaTokens').doc('main').get();
  if (doc.exists) {
    return doc.data();
  }
  return null;
}

// Save user's Tuya tokens to Firestore
async function saveUserTuyaTokens(uid, tokens) {
  await db.collection('users').doc(uid).collection('tuyaTokens').doc('main').set({
    access_token: tokens.access_token,
    refresh_token: tokens.refresh_token,
    expire_time: tokens.expire_time,
    uid: tokens.uid,
    updated_at: admin.firestore.FieldValue.serverTimestamp()
  });
}

// Verify Firebase ID token
async function verifyFirebaseToken(req) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new Error('No authorization header');
  }
  
  const idToken = authHeader.split('Bearer ')[1];
  const decodedToken = await admin.auth().verifyIdToken(idToken);
  return decodedToken.uid;
}

// OAuth Login - Redirect to Tuya authorization page
exports.tuyaOAuthLogin = onRequest(
  { region: "asia-southeast1", cors: true },
  async (req, res) => {
    const state = crypto.randomBytes(16).toString('hex');
    const loginUrl = `${TUYA_OAUTH_CONFIG.loginUrl}?client_id=${TUYA_OAUTH_CONFIG.clientId}&redirect_uri=${encodeURIComponent(TUYA_OAUTH_CONFIG.redirectUri)}&response_type=code&state=${state}`;
    
    console.log('🔐 Redirecting to Tuya OAuth:', loginUrl);
    res.redirect(loginUrl);
  }
);

// OAuth Callback - Exchange code for tokens
exports.tuyaOAuthCallback = onRequest(
  { region: "asia-southeast1", cors: true },
  async (req, res) => {
    try {
      const { code, state } = req.query;
      
      if (!code) {
        return res.status(400).json({ success: false, msg: "Missing authorization code" });
      }

      console.log('🔄 Exchanging code for tokens...');
      
      // Exchange code for access token
      const tokenPath = `/v1.0/token?grant_type=authorization_code&code=${code}`;
      const { sign, t } = generateSign('GET', tokenPath, '', TUYA_OAUTH_CONFIG.clientId, TUYA_OAUTH_CONFIG.clientSecret);
      
      const headers = {
        'client_id': TUYA_OAUTH_CONFIG.clientId,
        'sign': sign,
        't': t,
        'sign_method': 'HMAC-SHA256'
      };

      const response = await fetch(`${TUYA_OAUTH_CONFIG.baseUrl}${tokenPath}`, {
        method: 'GET',
        headers
      });

      const data = await response.json();
      console.log('📨 Token exchange response:', JSON.stringify(data));
      
      if (data.success && data.result) {
        // Verify Firebase user (optional - skip if no Firebase Auth yet)
        let uid = 'demo-user'; // Default for testing
        try {
          uid = await verifyFirebaseToken(req);
        } catch (e) {
          console.log('⚠️ No Firebase auth, using demo-user');
        }

        // Save tokens to Firestore
        await saveUserTuyaTokens(uid, data.result);
        
        console.log('✅ Tokens saved for user:', uid);
        
        return res.status(200).json({
          success: true,
          msg: 'Authorization successful',
          uid: data.result.uid
        });
      } else {
        console.error('❌ Token exchange failed:', data.msg);
        return res.status(400).json({ success: false, msg: data.msg || 'Token exchange failed' });
      }
    } catch (error) {
      console.error('❌ OAuth callback error:', error.message);
      return res.status(500).json({ success: false, msg: error.message });
    }
  }
);

// Control Tuya Device using user's OAuth token
exports.controlTuyaDevice = onRequest(
  { region: "asia-southeast1", cors: true },
  async (req, res) => {
    if (req.method === 'OPTIONS') {
      res.status(200).send();
      return;
    }

    try {
      console.log("🔧 Request:", req.body);
      const { deviceId, action, value } = req.body;
      
      if (!deviceId || !action) {
        return res.status(400).json({ success: false, msg: "Missing deviceId or action" });
      }

      // Get user ID from Firebase token (or use demo-user for testing)
      let uid = 'demo-user';
      try {
        uid = await verifyFirebaseToken(req);
      } catch (e) {
        console.log('⚠️ No Firebase auth, using demo-user');
      }

      // Get user's Tuya tokens
      const tokens = await getUserTuyaTokens(uid);
      if (!tokens || !tokens.access_token) {
        return res.status(401).json({ success: false, msg: "User not authorized with Tuya. Please login first." });
      }

      console.log('🔑 Using stored access token for user:', uid);

      let result;
      
      switch (action) {
        case "control_power":
          console.log(`🔌 Power ${value ? 'ON' : 'OFF'} for ${deviceId}`);
          result = await tuyaOAuthRequest(
            'POST',
            `/v1.0/devices/${deviceId}/commands`,
            { commands: [{ code: "switch_1", value: Boolean(value) }] },
            tokens.access_token
          );
          break;
          
        case "get_status":
          result = await tuyaOAuthRequest('GET', `/v1.0/devices/${deviceId}/status`, null, tokens.access_token);
          break;
          
        case "get_device_info":
          result = await tuyaOAuthRequest('GET', `/v1.0/devices/${deviceId}`, null, tokens.access_token);
          break;
          
        default:
          return res.status(400).json({ success: false, msg: "Unknown action" });
      }
      
      res.status(200).json({
        success: result.success || false,
        result: result.result,
        msg: result.msg || "Done"
      });

    } catch (error) {
      console.error("❌ Error:", error.message);
      res.status(500).json({ success: false, msg: error.message });
    }
  }
);

console.log("🚀 Functions loaded!");
