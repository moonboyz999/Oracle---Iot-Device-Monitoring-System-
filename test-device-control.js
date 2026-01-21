// Test device control using Cloud Authorization
const https = require('https');
const crypto = require('crypto');

const config = {
  client_id: 'qyn73xvjsj8jsg584v37',
  client_secret: '30bc9fc8ea754661b98754052b4b8a61',
  baseUrl: 'https://openapi.tuyaus.com',
  deviceId: 'eb5818581c3005c3c25gov'  // New device ID after factory reset
};

// Generate signature for Tuya Cloud Authorization
function generateSign(method, path, client_id, secret, t, body = '') {
  const bodyHash = crypto.createHash('sha256').update(body).digest('hex');
  const stringToSign = method + '\n' + bodyHash + '\n' + '\n' + path;
  const signStr = client_id + t + stringToSign;
  const sign = crypto.createHmac('sha256', secret).update(signStr, 'utf8').digest('hex');
  return sign.toUpperCase();
}

// Make HTTPS request
function httpsRequest(options, body = null) {
  return new Promise((resolve, reject) => {
    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        try {
          resolve(JSON.parse(data));
        } catch (e) {
          reject(e);
        }
      });
    });
    
    req.on('error', reject);
    if (body) req.write(body);
    req.end();
  });
}

// Get access token
async function getAccessToken() {
  const t = Date.now().toString();
  const path = '/v1.0/token?grant_type=1';
  const sign = generateSign('GET', path, config.client_id, config.client_secret, t);
  
  const options = {
    hostname: new URL(config.baseUrl).hostname,
    path: path,
    method: 'GET',
    headers: {
      'client_id': config.client_id,
      't': t,
      'sign': sign,
      'sign_method': 'HMAC-SHA256'
    }
  };
  
  console.log('🔑 Requesting access token...');
  const response = await httpsRequest(options);
  
  if (response.success && response.result) {
    console.log('✅ Token obtained!');
    console.log('   Access Token:', response.result.access_token);
    console.log('   Expires in:', response.result.expire_time, 'seconds');
    return response.result.access_token;
  } else {
    throw new Error(response.msg || 'Failed to get token');
  }
}

// Get device status
async function getDeviceStatus(accessToken) {
  const t = Date.now().toString();
  const path = `/v1.0/devices/${config.deviceId}/status`;
  // For authenticated calls, sign includes access_token in the string
  const bodyHash = crypto.createHash('sha256').update('').digest('hex');
  const stringToSign = 'GET\n' + bodyHash + '\n\n' + path;
  const signStr = config.client_id + accessToken + t + stringToSign;
  const sign = crypto.createHmac('sha256', config.client_secret).update(signStr, 'utf8').digest('hex').toUpperCase();
  
  const options = {
    hostname: new URL(config.baseUrl).hostname,
    path: path,
    method: 'GET',
    headers: {
      'client_id': config.client_id,
      'access_token': accessToken,
      't': t,
      'sign': sign,
      'sign_method': 'HMAC-SHA256'
    }
  };
  
  console.log('\n📊 Getting device status...');
  const response = await httpsRequest(options);
  
  if (response.success) {
    console.log('✅ Device status retrieved!');
    console.log('   Status:', JSON.stringify(response.result, null, 2));
    return response.result;
  } else {
    throw new Error(response.msg || 'Failed to get device status');
  }
}

// Control device power
async function controlDevicePower(accessToken, powerOn) {
  const t = Date.now().toString();
  const path = `/v1.0/devices/${config.deviceId}/commands`;
  const body = JSON.stringify({
    commands: [{ code: "switch_1", value: powerOn }]
  });
  
  // For authenticated calls, sign includes access_token in the string
  const bodyHash = crypto.createHash('sha256').update(body).digest('hex');
  const stringToSign = 'POST\n' + bodyHash + '\n\n' + path;
  const signStr = config.client_id + accessToken + t + stringToSign;
  const sign = crypto.createHmac('sha256', config.client_secret).update(signStr, 'utf8').digest('hex').toUpperCase();
  
  const options = {
    hostname: new URL(config.baseUrl).hostname,
    path: path,
    method: 'POST',
    headers: {
      'client_id': config.client_id,
      'access_token': accessToken,
      't': t,
      'sign': sign,
      'sign_method': 'HMAC-SHA256',
      'Content-Type': 'application/json',
      'Content-Length': body.length
    }
  };
  
  const action = powerOn ? 'ON' : 'OFF';
  console.log(`\n🔌 Sending power ${action} command...`);
  const response = await httpsRequest(options, body);
  
  if (response.success) {
    console.log(`✅ Device power ${action} successful!`);
    return response.result;
  } else {
    throw new Error(response.msg || `Failed to control device power`);
  }
}

// Main test flow
async function test() {
  try {
    console.log('\n🚀 Testing Device Control with Cloud Authorization...\n');
    console.log('Device ID:', config.deviceId);
    console.log('Base URL:', config.baseUrl);
    
    // Get token
    const token = await getAccessToken();
    
    // Get status
    await getDeviceStatus(token);
    
    // Turn ON
    await controlDevicePower(token, true);
    
    // Wait 2 seconds
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // Get status again
    await getDeviceStatus(token);
    
    // Turn OFF
    await controlDevicePower(token, false);
    
    // Wait 2 seconds
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // Get status again
    await getDeviceStatus(token);
    
    console.log('\n🎉 All tests completed successfully!');
    console.log('✅ Your project can communicate with Tuya Cloud and control devices!');
    
  } catch (error) {
    console.error('\n❌ Test failed:', error.message);
    process.exit(1);
  }
}

test();
