import { TUYA_CONFIG } from './tuya-config';
import { TuyaSignatureHelper } from './tuya-signature';

export interface TuyaDeviceStatus {
  code: string;
  value: any;
  time: number;
}

export interface TuyaDevice {
  id: string;
  name: string;
  uid: string;
  local_key: string;
  category: string;
  product_id: string;
  product_name: string;
  sub: boolean;
  uuid: string;
  online: boolean;
  active_time: number;
  icon: string;
  ip: string;
  create_time: number;
  update_time: number;
  time_zone: string;
  status: TuyaDeviceStatus[];
}

export interface TuyaCommandResult {
  success: boolean;
  code?: number;
  msg?: string;
  result?: any;
  t?: number;
}

export class TuyaSmartPlug {
  private deviceId: string;
  private accessToken: string | null = null;
  private tokenExpiry: number = 0;

  constructor(deviceId: string) {
    this.deviceId = deviceId;
  }

  /**
   * Initialize and get access token
   */
  async initialize(): Promise<boolean> {
    try {
      await this.getAccessToken();
      return true;
    } catch (error) {
      console.error('Failed to initialize Tuya Smart Plug:', error);
      return false;
    }
  }

  /**
   * Get or refresh access token
   */
  private async getAccessToken(): Promise<string> {
    // Check if token is still valid
    if (this.accessToken && Date.now() < this.tokenExpiry) {
      return this.accessToken;
    }

    const timestamp = TuyaSignatureHelper.getTimestamp();
    const nonce = TuyaSignatureHelper.generateNonce();
    const url = '/v1.0/token?grant_type=1';
    
    const headers = {
      'client_id': TUYA_CONFIG.appKey,
      't': timestamp,
      'sign_method': 'HMAC-SHA256',
      'nonce': nonce
    };

    const signature = TuyaSignatureHelper.generateSignature(
      'GET',
      url,
      headers,
      '',
      TUYA_CONFIG.appKey,
      TUYA_CONFIG.appSecret,
      timestamp,
      nonce
    );

    const response = await fetch(`${TUYA_CONFIG.baseUrl}${url}`, {
      method: 'GET',
      headers: {
        ...headers,
        'sign': signature,
        'Content-Type': 'application/json'
      }
    });

    const data = await response.json();
    
    if (data.success && data.result) {
      this.accessToken = data.result.access_token;
      // Set expiry to 2 hours from now (Tuya tokens typically expire in 2 hours)
      this.tokenExpiry = Date.now() + (data.result.expire_time - 300) * 1000; // 5 min buffer
      return this.accessToken;
    } else {
      throw new Error(`Failed to get access token: ${data.msg}`);
    }
  }

  /**
   * Get device current status
   */
  async getStatus(): Promise<TuyaDeviceStatus[]> {
    await this.getAccessToken();
    
    const timestamp = TuyaSignatureHelper.getTimestamp();
    const nonce = TuyaSignatureHelper.generateNonce();
    const url = `/v1.0/devices/${this.deviceId}/status`;
    
    const headers = {
      'client_id': TUYA_CONFIG.appKey,
      'access_token': this.accessToken!,
      't': timestamp,
      'sign_method': 'HMAC-SHA256',
      'nonce': nonce
    };

    const signature = TuyaSignatureHelper.generateSignature(
      'GET',
      url,
      headers,
      '',
      TUYA_CONFIG.appKey,
      TUYA_CONFIG.appSecret,
      timestamp,
      nonce
    );

    const response = await fetch(`${TUYA_CONFIG.baseUrl}${url}`, {
      method: 'GET',
      headers: {
        ...headers,
        'sign': signature,
        'Content-Type': 'application/json'
      }
    });

    const data = await response.json();
    
    if (data.success) {
      return data.result;
    } else {
      throw new Error(`Failed to get device status: ${data.msg}`);
    }
  }

  /**
   * Control device (turn on/off)
   */
  async controlPower(powerOn: boolean): Promise<TuyaCommandResult> {
    await this.getAccessToken();
    
    const timestamp = TuyaSignatureHelper.getTimestamp();
    const nonce = TuyaSignatureHelper.generateNonce();
    const url = `/v1.0/devices/${this.deviceId}/commands`;
    
    const body = JSON.stringify({
      commands: [
        {
          code: 'switch_1', // Standard smart plug switch code
          value: powerOn
        }
      ]
    });

    const headers = {
      'client_id': TUYA_CONFIG.appKey,
      'access_token': this.accessToken!,
      't': timestamp,
      'sign_method': 'HMAC-SHA256',
      'nonce': nonce
    };

    const signature = TuyaSignatureHelper.generateSignature(
      'POST',
      url,
      headers,
      body,
      TUYA_CONFIG.appKey,
      TUYA_CONFIG.appSecret,
      timestamp,
      nonce
    );

    const response = await fetch(`${TUYA_CONFIG.baseUrl}${url}`, {
      method: 'POST',
      headers: {
        ...headers,
        'sign': signature,
        'Content-Type': 'application/json'
      },
      body: body
    });

    const data = await response.json();
    return data;
  }

  /**
   * Get device information
   */
  async getDeviceInfo(): Promise<TuyaDevice> {
    await this.getAccessToken();
    
    const timestamp = TuyaSignatureHelper.getTimestamp();
    const nonce = TuyaSignatureHelper.generateNonce();
    const url = `/v1.0/devices/${this.deviceId}`;
    
    const headers = {
      'client_id': TUYA_CONFIG.appKey,
      'access_token': this.accessToken!,
      't': timestamp,
      'sign_method': 'HMAC-SHA256',
      'nonce': nonce
    };

    const signature = TuyaSignatureHelper.generateSignature(
      'GET',
      url,
      headers,
      '',
      TUYA_CONFIG.appKey,
      TUYA_CONFIG.appSecret,
      timestamp,
      nonce
    );

    const response = await fetch(`${TUYA_CONFIG.baseUrl}${url}`, {
      method: 'GET',
      headers: {
        ...headers,
        'sign': signature,
        'Content-Type': 'application/json'
      }
    });

    const data = await response.json();
    
    if (data.success) {
      return data.result;
    } else {
      throw new Error(`Failed to get device info: ${data.msg}`);
    }
  }

  /**
   * Check if device is online
   */
  async isOnline(): Promise<boolean> {
    try {
      const deviceInfo = await this.getDeviceInfo();
      return deviceInfo.online;
    } catch (error) {
      console.error('Error checking device online status:', error);
      return false;
    }
  }

  /**
   * Get current power state
   */
  async isPowerOn(): Promise<boolean> {
    try {
      const status = await this.getStatus();
      const powerStatus = status.find(s => s.code === 'switch_1' || s.code === 'switch');
      return powerStatus ? powerStatus.value : false;
    } catch (error) {
      console.error('Error getting power state:', error);
      return false;
    }
  }
}