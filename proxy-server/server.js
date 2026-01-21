const express = require('express');
const cors = require('cors');
const crypto = require('crypto');
require('dotenv').config({ path: '../.env' });

const app = express();
// Align with frontend proxy target (src/lib/smartPlugAPI.ts)
const PORT = process.env.PROXY_PORT || 3001;

// Enable CORS for all routes
app.use(cors());
app.use(express.json());

// Tuya configuration - Singapore Oracle Project (working credentials)
const TUYA_CONFIG = {
  appKey: 'qyn73xvjsj8jsg584v37',
  appSecret: '30bc9fc8ea754661b98754052b4b8a61',
  baseUrl: 'https://openapi.tuyaus.com'
};

console.log('🔧 Starting Tuya Proxy Server...');
console.log('📱 Tuya App Key:', TUYA_CONFIG.appKey);
console.log('🌐 Base URL:', TUYA_CONFIG.baseUrl);

// Token cache
let tokenCache = { token: null, expires: 0, expireTimeSec: 0 };

// Generate signature for Tuya API
function generateSignature(method, url, body, appKey, appSecret, timestamp, accessToken = '') {
  const bodyHash = crypto.createHash('sha256').update(body || '').digest('hex');
  
  // String to sign format (NO content-type or nonce for Cloud Auth)
  const stringToSign = method + '\n' + bodyHash + '\n' + '\n' + url;
  
  // Sign string format: client_id + access_token + t + stringToSign
  // For unauthenticated calls, access_token is empty
  const signStr = appKey + (accessToken || '') + timestamp + stringToSign;
  
  console.log('🔐 Signature generation debug:');
  console.log('   Method:', method);
  console.log('   URL:', url);
  console.log('   Body hash:', bodyHash);
  console.log('   String to sign:', stringToSign);
  console.log('   Sign string:', signStr);
  
  const signature = crypto
    .createHmac('sha256', appSecret)
    .update(signStr, 'utf8')
    .digest('hex')
    .toUpperCase();
    
  console.log('   Generated signature:', signature);
  
  return signature;
}

// Get access token
async function getAccessToken() {
  // Return cached token if still valid
  if (tokenCache.token && Date.now() < tokenCache.expires) {
    console.log('🔑 Using cached access token');
    return tokenCache.token;
  }

  try {
    console.log('🔑 Requesting new access token...');
    
    const timestamp = Date.now().toString();
    const url = '/v1.0/token?grant_type=1';
    const body = '';

    const signature = generateSignature(
      'GET',
      url,
      body,
      TUYA_CONFIG.appKey,
      TUYA_CONFIG.appSecret,
      timestamp
    );

    const headers = {
      'client_id': TUYA_CONFIG.appKey,
      't': timestamp,
      'sign_method': 'HMAC-SHA256',
      'sign': signature,
      'Content-Type': 'application/json'
    };

    console.log('📡 Request headers:', JSON.stringify(headers, null, 2));

    const response = await fetch(`${TUYA_CONFIG.baseUrl}${url}`, {
      method: 'GET',
      headers
    });

    const data = await response.json();
    
    console.log('📨 Token response:', JSON.stringify(data, null, 2));
    
    if (data.success && data.result) {
      // Cache token for 2 hours minus 5 minutes buffer
      tokenCache.token = data.result.access_token;
      tokenCache.expireTimeSec = data.result.expire_time;
      tokenCache.expires = Date.now() + (data.result.expire_time - 300) * 1000;
      
      console.log('✅ Access token obtained successfully');
      console.log('⏰ Token expires in:', Math.round((data.result.expire_time - 300) / 60), 'minutes');
      
      return tokenCache.token;
    } else {
      console.error('❌ Failed to get access token:', data.msg || 'Unknown error');
      console.error('❌ Full response:', data);
      return null;
    }
  } catch (error) {
    console.error('❌ Access token request failed:', error.message);
    return null;
  }
}

// Generic proxy for Tuya OpenAPI (supports smartPlugAPI.ts expectations)
app.all('/api/tuya/*', async (req, res) => {
  try {
    const endpoint = req.originalUrl.replace('/api/tuya', '');
    const method = req.method.toUpperCase();
    const body = ['GET', 'HEAD'].includes(method) ? '' : JSON.stringify(req.body || {});

    // Short-circuit token call using cached helper
    if (endpoint.startsWith('/v1.0/token')) {
      const token = await getAccessToken();
      if (!token) {
        return res.status(401).json({ success: false, code: 401, msg: 'Failed to get access token' });
      }
      const ttlSeconds = Math.max(0, Math.round((tokenCache.expires - Date.now()) / 1000));
      return res.json({
        success: true,
        result: {
          access_token: token,
          expire_time: tokenCache.expireTimeSec || ttlSeconds,
        },
      });
    }

    // All other calls require a token
    const accessToken = await getAccessToken();
    if (!accessToken) {
      return res.status(401).json({ success: false, code: 401, msg: 'Failed to get access token' });
    }

    const timestamp = Date.now().toString();

    const signature = generateSignature(
      method,
      endpoint,
      body,
      TUYA_CONFIG.appKey,
      TUYA_CONFIG.appSecret,
      timestamp,
      accessToken
    );

    const headers = {
      'client_id': TUYA_CONFIG.appKey,
      'access_token': accessToken,
      't': timestamp,
      'sign_method': 'HMAC-SHA256',
      'sign': signature,
      'Content-Type': 'application/json'
    };

    console.log(`📡 Proxying ${method} ${endpoint}`);

    const response = await fetch(`${TUYA_CONFIG.baseUrl}${endpoint}`, {
      method,
      headers,
      body: body || undefined
    });

    const result = await response.json();
    return res.status(response.status).json(result);
  } catch (error) {
    console.error('❌ Tuya proxy error:', error);
    return res.status(500).json({ success: false, msg: error.message });
  }
});

// Test endpoint
app.get('/api/test', (req, res) => {
  res.json({ 
    message: 'Tuya Proxy Server is running!', 
    timestamp: new Date().toISOString(),
    config: {
      appKey: TUYA_CONFIG.appKey,
      baseUrl: TUYA_CONFIG.baseUrl
    }
  });
});

// Root endpoint: list available routes
app.get('/', (req, res) => {
  res.json({
    status: 'ok',
    message: 'Tuya Proxy Server',
    endpoints: {
      test: '/api/test',
      deviceControl: '/api/device/control',
      deviceStatus: '/api/device/status/:deviceId',
      deviceInfo: '/api/device/info/:deviceId',
      tuyaProxy: '/api/tuya/*'
    }
  });
});

// Control device endpoint
app.post('/api/device/control', async (req, res) => {
  try {
    console.log('🔄 Device control request received:', req.body);
    
    const { deviceId, command } = req.body;
    
    if (!deviceId || !command) {
      return res.status(400).json({ error: 'Missing deviceId or command' });
    }

    const accessToken = await getAccessToken();
    if (!accessToken) {
      return res.status(401).json({ error: 'Failed to get access token' });
    }

    const timestamp = Date.now().toString();
    const url = `/v1.0/devices/${deviceId}/commands`;
    const body = JSON.stringify({ commands: [command] });

    const signature = generateSignature(
      'POST',
      url,
      body,
      TUYA_CONFIG.appKey,
      TUYA_CONFIG.appSecret,
      timestamp,
      accessToken
    );

    const headers = {
      'client_id': TUYA_CONFIG.appKey,
      'access_token': accessToken,
      't': timestamp,
      'sign_method': 'HMAC-SHA256',
      'sign': signature,
      'Content-Type': 'application/json'
    };

    console.log('📡 Sending control command to Tuya API...');
    
    const response = await fetch(`${TUYA_CONFIG.baseUrl}${url}`, {
      method: 'POST',
      headers,
      body
    });

    const result = await response.json();
    
    console.log('📨 Tuya API response:', result);
    
    if (result.success) {
      console.log('✅ Device control successful');
    } else {
      console.log('❌ Device control failed:', result.msg);
    }

    res.json(result);
  } catch (error) {
    console.error('❌ Control device error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get device status endpoint
app.get('/api/device/status/:deviceId', async (req, res) => {
  try {
    console.log('📊 Device status request for:', req.params.deviceId);
    
    const { deviceId } = req.params;
    const accessToken = await getAccessToken();

    if (!accessToken) {
      return res.status(401).json({ error: 'Failed to get access token' });
    }

    const timestamp = Date.now().toString();
    const url = `/v1.0/devices/${deviceId}/status`;

    const signature = generateSignature(
      'GET',
      url,
      '',
      TUYA_CONFIG.appKey,
      TUYA_CONFIG.appSecret,
      timestamp,
      accessToken
    );

    const headers = {
      'client_id': TUYA_CONFIG.appKey,
      'access_token': accessToken,
      't': timestamp,
      'sign_method': 'HMAC-SHA256',
      'sign': signature,
      'Content-Type': 'application/json'
    };

    console.log('📡 Getting device status from Tuya API...');

    const response = await fetch(`${TUYA_CONFIG.baseUrl}${url}`, {
      method: 'GET',
      headers
    });

    const result = await response.json();
    
    console.log('📨 Device status response:', result);
    
    res.json(result);
  } catch (error) {
    console.error('❌ Get device status error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get device info endpoint
app.get('/api/device/info/:deviceId', async (req, res) => {
  try {
    console.log('📋 Device info request for:', req.params.deviceId);
    
    const { deviceId } = req.params;
    const accessToken = await getAccessToken();

    if (!accessToken) {
      return res.status(401).json({ error: 'Failed to get access token' });
    }

    const timestamp = Date.now().toString();
    const nonce = crypto.randomBytes(16).toString('hex');
    const url = `/v1.0/devices/${deviceId}`;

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

    console.log('📡 Getting device info from Tuya API...');

    const response = await fetch(`${TUYA_CONFIG.baseUrl}${url}`, {
      method: 'GET',
      headers
    });

    const result = await response.json();
    
    console.log('📨 Device info response:', result);
    
    res.json(result);
  } catch (error) {
    console.error('❌ Get device info error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Start server
app.listen(PORT, () => {
  console.log('\n🚀 Tuya Proxy Server started successfully!');
  console.log(`📍 Server running on: http://localhost:${PORT}`);
  console.log(`✅ CORS enabled for all origins`);
  console.log('\n📡 Available endpoints:');
  console.log(`   GET  http://localhost:${PORT}/api/test`);
  console.log(`   POST http://localhost:${PORT}/api/device/control`);
  console.log(`   GET  http://localhost:${PORT}/api/device/status/:deviceId`);
  console.log(`   GET  http://localhost:${PORT}/api/device/info/:deviceId`);
  console.log(`   ALL  http://localhost:${PORT}/api/tuya/* (generic Tuya proxy)`);
  console.log('\n💡 Test your device with:');
  console.log(`   curl http://localhost:${PORT}/api/device/info/a39f41794792bf9fc11hews`);
  console.log('\n🔌 Ready to control your smart plugs!\n');
});

// Error handling
app.use((err, req, res, next) => {
  console.error('❌ Server error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

// Log any uncaught exceptions
process.on('uncaughtException', (err) => {
  console.error('💥 Uncaught Exception:', err);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('💥 Unhandled Rejection at:', promise, 'reason:', reason);
  process.exit(1);
});