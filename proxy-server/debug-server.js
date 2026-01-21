const express = require('express');
const cors = require('cors');
const crypto = require('crypto');

const app = express();
const PORT = 3002;

app.use(cors());
app.use(express.json());

// Tuya configuration
const TUYA_CONFIG = {
  appKey: 'a7wv5mme4ahhrt33p3xa',
  appSecret: '84xswk9s7m34eyydc8yed5px4cmxppm3',
  baseUrl: 'https://openapi.tuyaus.com'
};

console.log('🔧 Starting Debug Tuya Server...');
console.log('📱 Tuya App Key:', TUYA_CONFIG.appKey);

// Test endpoint
app.get('/api/test', (req, res) => {
  console.log('📝 Test endpoint called');
  res.json({ 
    message: 'Debug server is working!', 
    timestamp: new Date().toISOString(),
    config: {
      appKey: TUYA_CONFIG.appKey,
      baseUrl: TUYA_CONFIG.baseUrl
    }
  });
});

// Simple test token endpoint
app.get('/api/test-token', async (req, res) => {
  try {
    console.log('🔑 Testing token request...');
    
    const timestamp = Date.now().toString();
    const nonce = crypto.randomBytes(16).toString('hex');
    const url = '/v1.0/token?grant_type=1';
    
    console.log('📊 Request details:');
    console.log('   Timestamp:', timestamp);
    console.log('   Nonce:', nonce);
    console.log('   URL:', url);
    
    // First test - just try to make the HTTP request
    console.log('🌐 Testing fetch...');
    
    const response = await fetch(`${TUYA_CONFIG.baseUrl}${url}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json'
      }
    });
    
    console.log('📡 Response status:', response.status);
    const data = await response.json();
    console.log('📨 Response data:', JSON.stringify(data, null, 2));
    
    res.json({
      status: 'fetch_success',
      responseStatus: response.status,
      data: data
    });
    
  } catch (error) {
    console.error('❌ Test token error:', error.message);
    console.error('❌ Error stack:', error.stack);
    res.status(500).json({ error: error.message, stack: error.stack });
  }
});

// Error handling
app.use((err, req, res, next) => {
  console.error('❌ Express error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Debug server running on http://localhost:${PORT}`);
  console.log('🧪 Test endpoints:');
  console.log('   http://localhost:3002/api/test');
  console.log('   http://localhost:3002/api/test-token');
});

// Log any uncaught exceptions
process.on('uncaughtException', (err) => {
  console.error('💥 Uncaught Exception:', err);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('💥 Unhandled Rejection at:', promise, 'reason:', reason);
});