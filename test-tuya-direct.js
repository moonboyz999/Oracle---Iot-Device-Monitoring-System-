// Direct Tuya API test script - SG Oracle Project
const https = require('https');
const crypto = require('crypto');

const config = {
  client_id: 'qyn73xvjsj8jsg584v37',
  client_secret: '30bc9fc8ea754661b98754052b4b8a61',
  // Candidate endpoints to probe (common Tuya regions)
  baseUrls: [
    'openapi.tuyacn.com',      // CN/AP (often used for SG projects)
    'openapi.tuyaus.com',      // US
    'openapi.tuyaeu.com',      // EU
    'openapi.tuyain.com',      // India
    'openapi-we.tuyaeu.com',   // Western EU
    'openapi-ueaz.tuyaus.com'  // US East AZ
  ],
  deviceId: 'a39f41794792b9fc11hews'
};

// Generate signature for Tuya Cloud Authorization
function generateSign(method, path, client_id, secret, t) {
  // For token request: no body, no content-type
  const bodyHash = crypto.createHash('sha256').update('').digest('hex');
  const stringToSign = method + '\n' + bodyHash + '\n' + '\n' + path;
  const signStr = client_id + t + stringToSign;
  const sign = crypto.createHmac('sha256', secret).update(signStr, 'utf8').digest('hex');
  return sign.toUpperCase();
}

// Get access token for a specific host
function getToken(host) {
  return new Promise((resolve, reject) => {
    const t = Date.now().toString();
    const path = '/v1.0/token?grant_type=1';
    const sign = generateSign('GET', path, config.client_id, config.client_secret, t);
    
    const options = {
      hostname: host,
      path: path,
      method: 'GET',
      headers: {
        'client_id': config.client_id,
        't': t,
        'sign': sign,
        'sign_method': 'HMAC-SHA256'
      }
    };
    
    console.log('🔑 Requesting token from:', `https://${host}${options.path}`);
    console.log('📋 Headers:', JSON.stringify(options.headers, null, 2));
    
    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        console.log('📨 Response:', data);
        try {
          const result = JSON.parse(data);
          if (result.success) {
            console.log('✅ Token obtained successfully!');
            resolve(result.result.access_token);
          } else {
            console.error('❌ Token request failed:', result.msg);
            reject(new Error(result.msg));
          }
        } catch (e) {
          reject(e);
        }
      });
    });
    
    req.on('error', (e) => {
      console.error('❌ Request error:', e.message);
      reject(e);
    });
    
    req.end();
  });
}

// Test connection across candidate hosts
async function test() {
  console.log('\n🚀 Testing Tuya Cloud API across endpoints...\n');

  for (const host of config.baseUrls) {
    try {
      console.log(`\n🌐 Trying host: ${host}`);
      const token = await getToken(host);
      console.log('\n✅ SUCCESS! API is working on host:', host);
      console.log('🎉 You can now control your device!');
      return;
    } catch (error) {
      console.error(`❌ Host ${host} failed:`, error.message);
      // Try next host
    }
  }

  console.error('\n⚠️ All hosts tried, none succeeded.');
  console.log('💡 If errors mention cross-region, verify the project data center and try that region-specific endpoint.');
}

test();
