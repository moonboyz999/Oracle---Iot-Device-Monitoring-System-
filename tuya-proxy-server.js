// Simple Express proxy server for Tuya API
const express = require('express');
const cors = require('cors');
const fetch = require('node-fetch');
const crypto = require('crypto');

const app = express();
app.use(cors());
app.use(express.json());

const TUYA_CONFIG = {
  appKey: 'a7wv5mme4ahhrt33p3xa',
  appSecret: '84xswk9s7m34eyydc8yed5px4cmxppm3',
  baseUrl: 'https://openapi.tuyaus.com'
};

// Generate Tuya API signature
function generateSignature(method, url, headers, body, appKey, appSecret, timestamp, nonce) {
  const stringToSign = [
    method,
    crypto.createHash('sha256').update(body).digest('hex'),
    headers['content-type'] || '',
    url
  ].join('\n');

  const signStr = appKey + timestamp + nonce + stringToSign;
  return crypto.createHmac('sha256', appSecret).update(signStr, 'utf8').digest('hex').toUpperCase();
}

// Proxy endpoint for Tuya API
app.post('/api/tuya-proxy', async (req, res) => {
  try {
    const { method, endpoint, body: requestBody } = req.body;
    const timestamp = Date.now().toString();
    const nonce = crypto.randomBytes(16).toString('hex');
    const body = JSON.stringify(requestBody || {});

    const headers = {
      'client_id': TUYA_CONFIG.appKey,
      't': timestamp,
      'sign_method': 'HMAC-SHA256',
      'nonce': nonce,
      'Content-Type': 'application/json'
    };

    const signature = generateSignature(
      method,
      endpoint,
      headers,
      body,
      TUYA_CONFIG.appKey,
      TUYA_CONFIG.appSecret,
      timestamp,
      nonce
    );

    headers['sign'] = signature;

    const response = await fetch(`${TUYA_CONFIG.baseUrl}${endpoint}`, {
      method,
      headers,
      body: method !== 'GET' ? body : undefined
    });

    const data = await response.json();
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

const PORT = 3002;
app.listen(PORT, () => {
  console.log(`Tuya proxy server running on http://localhost:${PORT}`);
});