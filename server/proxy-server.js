// Simple proxy server to handle Tuya API calls
const express = require('express');
const cors = require('cors');
const https = require('https');
const crypto = require('crypto');

const app = express();
const PORT = 3001;

// Enable CORS for all localhost origins
app.use(cors({
  origin: ['http://localhost:3000', 'http://localhost:3001', 'http://localhost:3002']
}));

app.use(express.json());

// Tuya API Configuration
const TUYA_CONFIG = {
  clientId: 'qyn73xvyj8jsg584v37',
  clientSecret: '30bc9fc8ea754661b98754052b4b8a61',
  baseUrl: 'https://openapi.tuyaeu.com' // Singapore uses EU endpoint
};

// Generate signature for Tuya API
function generateSignature(method, url, body, timestamp, accessToken = '') {
  const stringToSign = method + '\n' + 
                      crypto.createHash('sha256').update(body, 'utf8').digest('hex') + '\n' + 
                      '' + '\n' + 
                      url.replace(TUYA_CONFIG.baseUrl, '');
  
  const signStr = TUYA_CONFIG.clientId + accessToken + timestamp + stringToSign;
  return crypto.createHmac('sha256', TUYA_CONFIG.clientSecret).update(signStr, 'utf8').digest('hex').toUpperCase();
}

// Proxy endpoint for Tuya API
app.all('/api/tuya/*', async (req, res) => {
  try {
    console.log(`🔌 Proxy request: ${req.method} ${req.path}`);
    console.log(`📝 Headers:`, req.headers);
    
    const tuyaPath = req.path.replace('/api/tuya', '');
    const tuyaUrl = TUYA_CONFIG.baseUrl + tuyaPath + (req.url.includes('?') ? req.url.substring(req.url.indexOf('?')) : '');
    
    console.log(`🌐 Tuya URL: ${tuyaUrl}`);
    
    const timestamp = Date.now().toString();
    const body = JSON.stringify(req.body || {});
    const signature = generateSignature(req.method, tuyaUrl, body, timestamp, req.headers['access-token'] || '');
    
    const options = {
      method: req.method,
      headers: {
        'Content-Type': 'application/json',
        'client_id': TUYA_CONFIG.clientId,
        't': timestamp,
        'sign': signature,
        'sign_method': 'HMAC-SHA256',
        ...(req.headers['access-token'] && { 'access_token': req.headers['access-token'] })
      }
    };

    // Make request to Tuya API
    const fetch = (await import('node-fetch')).default;
    const response = await fetch(tuyaUrl, {
      ...options,
      body: req.method !== 'GET' ? body : undefined
    });
    
    const data = await response.json();
    console.log(`✅ Tuya API response:`, data);
    res.json(data);
    
  } catch (error) {
    console.error('❌ Proxy error:', error);
    res.status(500).json({ error: 'Proxy server error', details: error.message });
  }
});

app.listen(PORT, () => {
  console.log(`Proxy server running on http://localhost:${PORT}`);
});