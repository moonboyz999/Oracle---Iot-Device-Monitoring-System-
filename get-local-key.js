// Script to get device local key from Tuya Cloud
const crypto = require('crypto');

const TUYA_CONFIG = {
  accessId: "ejr3dutpfnh7ayvv7vgn",
  accessSecret: "b0cbcedfaf1546a994919da4acdde47d",
  baseUrl: "https://openapi.tuyaus.com"
};

// Generate signature
function generateSign(method, path, body, accessToken = '') {
  const t = Date.now().toString();
  const bodyHash = crypto.createHash('sha256').update(body || '').digest('hex');
  const stringToSign = method + '\n' + bodyHash + '\n' + '\n' + path;
  const signStr = TUYA_CONFIG.accessId + (accessToken || '') + t + stringToSign;
  const sign = crypto.createHmac('sha256', TUYA_CONFIG.accessSecret)
    .update(signStr)
    .digest('hex')
    .toUpperCase();
  return { sign, t };
}

// Get access token
async function getToken() {
  const path = '/v1.0/token?grant_type=1';
  const { sign, t } = generateSign('GET', path, '');
  
  const response = await fetch(`${TUYA_CONFIG.baseUrl}${path}`, {
    headers: {
      'client_id': TUYA_CONFIG.accessId,
      'sign': sign,
      't': t,
      'sign_method': 'HMAC-SHA256'
    }
  });
  
  const data = await response.json();
  if (data.success) {
    return data.result.access_token;
  }
  throw new Error(data.msg || 'Token failed');
}

// Get device details including local key
async function getDeviceInfo(deviceId, token) {
  const path = `/v1.0/devices/${deviceId}`;
  const { sign, t } = generateSign('GET', path, '', token);
  
  const response = await fetch(`${TUYA_CONFIG.baseUrl}${path}`, {
    headers: {
      'client_id': TUYA_CONFIG.accessId,
      'access_token': token,
      'sign': sign,
      't': t,
      'sign_method': 'HMAC-SHA256'
    }
  });
  
  const data = await response.json();
  return data;
}

async function main() {
  try {
    console.log('Getting access token...');
    const token = await getToken();
    console.log('✅ Token obtained\n');
    
    const deviceId = 'a39f41794792bf9fc11hews';
    console.log(`Getting device info for ${deviceId}...`);
    const deviceInfo = await getDeviceInfo(deviceId, token);
    
    if (deviceInfo.success) {
      console.log('\n✅ Device Info:');
      console.log('Name:', deviceInfo.result.name);
      console.log('IP:', deviceInfo.result.ip);
      console.log('Local Key:', deviceInfo.result.local_key);
      console.log('\n🎉 Use this local key for local control!');
    } else {
      console.log('❌ Failed:', deviceInfo.msg);
    }
  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

main();
