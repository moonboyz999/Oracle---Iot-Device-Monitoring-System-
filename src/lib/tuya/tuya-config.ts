// Tuya SDK Configuration
export const TUYA_CONFIG = {
  // Replace with your actual Tuya app credentials from Tuya IoT Platform
  appKey: import.meta.env.VITE_TUYA_APP_KEY || 'your_app_key_here',
  appSecret: import.meta.env.VITE_TUYA_APP_SECRET || 'your_app_secret_here',
  region: 'us', // Change to 'eu', 'cn', 'in' based on your region
  baseUrl: import.meta.env.VITE_TUYA_BASE_URL || 'https://openapi.tuyaus.com', // Change based on region
  
  // Regional endpoints for testing different regions
  regions: {
    us: 'https://openapi.tuyaus.com',
    eu: 'https://openapi.tuyaeu.com', 
    cn: 'https://openapi.tuyacn.com',
    in: 'https://openapi.tuyain.com'
  },
  
  // Device control endpoints
  endpoints: {
    deviceList: '/v1.0/users/{uid}/devices',
    deviceStatus: '/v1.0/devices/{device_id}/status',
    deviceControl: '/v1.0/devices/{device_id}/commands',
    deviceInfo: '/v1.0/devices/{device_id}',
    token: '/v1.0/token?grant_type=1'
  },
  
  // Common device commands for smart plugs
  commands: {
    POWER_ON: { code: 'switch_1', value: true },
    POWER_OFF: { code: 'switch_1', value: false },
    GET_STATUS: 'status'
  }
};

// Environment check
export const validateConfig = () => {
  const result = {
    valid: true,
    message: 'Configuration is valid'
  };

  if (!TUYA_CONFIG.appKey || TUYA_CONFIG.appKey === 'your_app_key_here') {
    console.warn('⚠️ Tuya App Key not configured. Please set VITE_TUYA_APP_KEY in your .env file');
    result.valid = false;
    result.message = 'Tuya App Key not configured. Please set VITE_TUYA_APP_KEY in your .env file';
    return result;
  }
  
  if (!TUYA_CONFIG.appSecret || TUYA_CONFIG.appSecret === 'your_app_secret_here') {
    console.warn('⚠️ Tuya App Secret not configured. Please set VITE_TUYA_APP_SECRET in your .env file');
    result.valid = false;
    result.message = 'Tuya App Secret not configured. Please set VITE_TUYA_APP_SECRET in your .env file';
    return result;
  }
  
  return result;
};