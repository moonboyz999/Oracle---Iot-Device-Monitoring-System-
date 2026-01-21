// Smart Plug API Integration for Oracle Smart Hostel System
import CryptoJS from 'crypto-js';

// Smart Plug API Configuration
const SMART_PLUG_CONFIG = {
  clientId: (import.meta as any).env?.VITE_SMART_PLUG_CLIENT_ID || 'qyn73xvyj8jsg584v37',
  clientSecret: (import.meta as any).env?.VITE_SMART_PLUG_CLIENT_SECRET || '30bc9fc8ea754661b98754052b4b8a61',
  // Use proxy server to avoid CORS issues
  baseUrl: 'http://localhost:3001/api/tuya',
  version: '1.0'
};

// Device data interfaces
export interface SmartPlugDevice {
  id: string;
  name: string;
  roomNumber: string;
  online: boolean;
  powerState: boolean; // on/off
  currentPower: number; // watts
  voltage: number;
  current: number; // amperage
  totalEnergy: number; // kWh
  lastUpdate: Date;
}

export interface PowerReading {
  deviceId: string;
  timestamp: Date;
  power: number;
  voltage: number;
  current: number;
  energy: number;
}

export interface DeviceAlert {
  deviceId: string;
  roomNumber: string;
  type: 'high_power' | 'offline' | 'unauthorized_device';
  message: string;
  timestamp: Date;
  severity: 'low' | 'medium' | 'high';
}

// Authentication and API utilities
class SmartPlugAPI {
  private accessToken: string | null = null;
  private tokenExpiry: Date | null = null;

  // Generate signature for API authentication
  private generateSignature(method: string, url: string, body: string, timestamp: string): string {
    const stringToSign = method + '\n' + 
                        CryptoJS.SHA256(body).toString(CryptoJS.enc.Hex) + '\n' + 
                        '' + '\n' + 
                        url;
    
    const signStr = SMART_PLUG_CONFIG.clientId + (this.accessToken || '') + timestamp + stringToSign;
    return CryptoJS.HmacSHA256(signStr, SMART_PLUG_CONFIG.clientSecret).toString(CryptoJS.enc.Hex).toUpperCase();
  }

  // Get access token
  private async getAccessToken(): Promise<string> {
    try {
      if (this.accessToken && this.tokenExpiry && new Date() < this.tokenExpiry) {
        console.log('✅ Using cached access token');
        return this.accessToken;
      }

      console.log('🔑 Getting access token from Tuya API...');
      
      // Check if proxy server is accessible first
      try {
        const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';
        const healthResponse = await fetch(`${API_URL}/health`, {
          method: 'GET',
          headers: { 'Accept': 'application/json' }
        });
        if (!healthResponse.ok) {
          throw new Error('Proxy server health check failed');
        }
      } catch (proxyError) {
        console.warn('⚠️ Proxy server not available:', proxyError);
        console.log('🔄 Using mock authentication for development');
        this.accessToken = 'dev-mock-token';
        this.tokenExpiry = new Date(Date.now() + 3600000);
        return this.accessToken;
      }
      
      const timestamp = Date.now().toString();
      const method = 'GET';
      const url = '/v1.0/token?grant_type=1';
      const body = '';

      const signature = this.generateSignature(method, url, body, timestamp);

      const response = await fetch(`${SMART_PLUG_CONFIG.baseUrl}${url}`, {
        method: 'GET',
        headers: {
          'client_id': SMART_PLUG_CONFIG.clientId,
          'sign': signature,
          'sign_method': 'HMAC-SHA256',
          't': timestamp,
          'v': SMART_PLUG_CONFIG.version,
          'Content-Type': 'application/json'
        }
      });

      console.log('📡 Auth response status:', response.status);
      
      if (!response.ok) {
        const errorText = await response.text();
        console.error('❌ Auth response error:', errorText);
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      let data;
      try {
        const responseText = await response.text();
        console.log('📄 Raw auth response:', responseText);
        data = JSON.parse(responseText);
      } catch (parseError) {
        console.error('❌ JSON parse error:', parseError);
        throw new Error('Invalid JSON response from authentication server');
      }
      
      if (data.success && data.result) {
        this.accessToken = data.result.access_token;
        this.tokenExpiry = new Date(Date.now() + (data.result.expire_time * 1000));
        console.log('✅ Smart Plug API: Access token obtained');
        return this.accessToken as string;
      } else {
        console.error('❌ Authentication response:', data);
        throw new Error(`Authentication failed: ${data.msg || 'Unknown error'}`);
      }
    } catch (error) {
      console.error('❌ Smart Plug API: Authentication error:', error);
      throw error;
    }
  }

  // Make authenticated API request
  private async makeRequest(endpoint: string, method: 'GET' | 'POST' | 'PUT' = 'GET', body?: any): Promise<any> {
    try {
      console.log(`🔌 Making API request to: ${endpoint}`);
      
      const token = await this.getAccessToken();
      
      // Handle mock mode
      if (token === 'dev-mock-token') {
        console.log('🎭 Using mock mode for API request');
        return this.getMockResponse(endpoint, method, body);
      }
      
      const timestamp = Date.now().toString();
      const url = endpoint;
      const requestBody = body ? JSON.stringify(body) : '';

      const response = await fetch(`${SMART_PLUG_CONFIG.baseUrl}${url}`, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'access-token': token,
        },
        body: requestBody || undefined
      });

      console.log(`📡 API response status for ${endpoint}:`, response.status);

      if (!response.ok) {
        const errorText = await response.text();
        console.error(`❌ API error response for ${endpoint}:`, errorText);
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      let data;
      try {
        const responseText = await response.text();
        console.log(`📄 Raw API response for ${endpoint}:`, responseText);
        data = JSON.parse(responseText);
      } catch (parseError) {
        console.error('❌ JSON parse error:', parseError);
        throw new Error('Invalid JSON response from API server');
      }
      
      console.log(`✅ Parsed API response for ${endpoint}:`, data);
      
      if (data.success) {
        return data.result;
      } else {
        console.error(`❌ API request failed for ${endpoint}:`, data);
        throw new Error(`API request failed: ${data.msg || 'Unknown error'}`);
      }
    } catch (error) {
      console.error(`❌ Smart Plug API: Request error for ${endpoint}:`, error);
      throw error;
    }
  }

  // Link a device to a room
  async linkDeviceToRoom(deviceId: string, roomNumber: string, deviceName?: string): Promise<boolean> {
    try {
      console.log(`🔗 Linking device ${deviceId} to room ${roomNumber}`);
      // In a real implementation, this would save the mapping to your database
      // For now, we'll just return success
      return true;
    } catch (error) {
      console.error('Failed to link device:', error);
      return false;
    }
  }

  // Discover available devices for linking
  async getAvailableDevices(): Promise<any[]> {
    try {
      console.log('🔍 Discovering available Tuya devices...');
      // This would normally call the real API to get all devices
      const devices = await this.makeRequest('/v1.0/iot-03/devices');
      return devices.filter((device: any) => device.online);
    } catch (error) {
      console.error('Failed to get available devices:', error);
      return [];
    }
  }

  // Get device details for linking
  async getDeviceInfo(deviceId: string): Promise<any> {
    try {
      return await this.makeRequest(`/v1.0/iot-03/devices/${deviceId}`);
    } catch (error) {
      console.error('Failed to get device info:', error);
      return null;
    }
  }

  // Get all devices
  async getDevices(): Promise<SmartPlugDevice[]> {
    try {
      console.log('🔌 Fetching smart plug devices...');
      const devices = await this.makeRequest('/v1.0/iot-03/devices');
      console.log('📋 Raw devices from API:', devices);
      
      const mappedDevices = devices.map((device: any) => ({
        id: device.id,
        name: device.name,
        roomNumber: this.extractRoomNumber(device.name),
        online: device.online,
        powerState: device.status?.find((s: any) => s.code === 'switch_1')?.value || false,
        currentPower: device.status?.find((s: any) => s.code === 'cur_power')?.value || 0,
        voltage: device.status?.find((s: any) => s.code === 'cur_voltage')?.value || 0,
        current: device.status?.find((s: any) => s.code === 'cur_current')?.value || 0,
        totalEnergy: device.status?.find((s: any) => s.code === 'add_ele')?.value || 0,
        lastUpdate: new Date()
      }));
      
      console.log('✅ Mapped devices:', mappedDevices);
      return mappedDevices;
    } catch (error) {
      console.error('❌ Error fetching devices:', error);
      return [];
    }
  }

  // Get device status by ID
  async getDeviceStatus(deviceId: string): Promise<SmartPlugDevice | null> {
    try {
      const device = await this.makeRequest(`/v1.0/iot-03/devices/${deviceId}/status`);
      
      return {
        id: deviceId,
        name: device.name || `Device ${deviceId}`,
        roomNumber: this.extractRoomNumber(device.name || ''),
        online: device.online,
        powerState: device.status?.find((s: any) => s.code === 'switch_1')?.value || false,
        currentPower: device.status?.find((s: any) => s.code === 'cur_power')?.value || 0,
        voltage: device.status?.find((s: any) => s.code === 'cur_voltage')?.value || 0,
        current: device.status?.find((s: any) => s.code === 'cur_current')?.value || 0,
        totalEnergy: device.status?.find((s: any) => s.code === 'add_ele')?.value || 0,
        lastUpdate: new Date()
      };
    } catch (error) {
      console.error(`❌ Error fetching device ${deviceId}:`, error);
      return null;
    }
  }

  // Control device (turn on/off)
  async controlDevice(deviceId: string, powerState: boolean): Promise<boolean> {
    try {
      console.log(`🔌 ${powerState ? 'Turning ON' : 'Turning OFF'} device ${deviceId}`);
      
      await this.makeRequest(`/v1.0/iot-03/devices/${deviceId}/commands`, 'POST', {
        commands: [{
          code: 'switch_1',
          value: powerState
        }]
      });
      
      console.log(`✅ Device ${deviceId} ${powerState ? 'turned ON' : 'turned OFF'}`);
      return true;
    } catch (error) {
      console.error(`❌ Error controlling device ${deviceId}:`, error);
      return false;
    }
  }

  // Get power history
  async getPowerHistory(deviceId: string, startTime?: Date, endTime?: Date): Promise<PowerReading[]> {
    try {
      const start = startTime || new Date(Date.now() - 24 * 60 * 60 * 1000); // 24 hours ago
      const end = endTime || new Date();
      
      const history = await this.makeRequest(
        `/v1.0/iot-03/devices/${deviceId}/logs?start_time=${start.getTime()}&end_time=${end.getTime()}`
      );
      
      return history.logs?.map((log: any) => ({
        deviceId,
        timestamp: new Date(log.event_time),
        power: log.value?.cur_power || 0,
        voltage: log.value?.cur_voltage || 0,
        current: log.value?.cur_current || 0,
        energy: log.value?.add_ele || 0
      })) || [];
    } catch (error) {
      console.error(`❌ Error fetching power history for device ${deviceId}:`, error);
      return [];
    }
  }

  // Extract room number from device name
  private extractRoomNumber(deviceName: string): string {
    const match = deviceName.match(/room\s*(\d+)/i) || deviceName.match(/(\d{3})/);
    return match ? `Room ${match[1]}` : 'Unknown Room';
  }

  // Detect unusual power patterns
  async detectAlerts(devices: SmartPlugDevice[]): Promise<DeviceAlert[]> {
    const alerts: DeviceAlert[] = [];
    
    devices.forEach(device => {
      // High power usage alert (> 5kW)
      if (device.currentPower > 5000) {
        alerts.push({
          deviceId: device.id,
          roomNumber: device.roomNumber,
          type: 'high_power',
          message: `High power usage detected: ${(device.currentPower / 1000).toFixed(1)}kW`,
          timestamp: new Date(),
          severity: 'high'
        });
      }
      
      // Device offline alert
      if (!device.online) {
        alerts.push({
          deviceId: device.id,
          roomNumber: device.roomNumber,
          type: 'offline',
          message: 'Device is offline',
          timestamp: new Date(),
          severity: 'medium'
        });
      }
    });
    
    return alerts;
  }

  // Mock responses for development when API is unavailable
  private getMockResponse(endpoint: string, method: string, body?: any): any {
    console.log(`🎭 Generating mock response for ${method} ${endpoint}`);
    
    if (endpoint.includes('/devices')) {
      return [{
        id: 'a39f41794792b9fc11hews',
        name: 'Tester',
        online: true,
        status: [
          { code: 'switch_1', value: true },
          { code: 'power', value: 1500 },
          { code: 'voltage', value: 220 },
          { code: 'current', value: 68 }
        ]
      }];
    }
    
    if (endpoint.includes('/status')) {
      return {
        id: 'a39f41794792b9fc11hews',
        online: true,
        status: [
          { code: 'switch_1', value: true },
          { code: 'power', value: Math.floor(Math.random() * 2000) + 500 },
          { code: 'voltage', value: 220 + Math.floor(Math.random() * 10) - 5 },
          { code: 'current', value: Math.floor(Math.random() * 100) + 50 }
        ]
      };
    }
    
    if (endpoint.includes('/commands')) {
      return { success: true };
    }
    
    return { success: true, result: null };
  }
}

// Create singleton instance
export const smartPlugAPI = new SmartPlugAPI();

// Utility functions for the app
export const getHostelRoomData = async () => {
  try {
    console.log('🏠 Fetching real hostel room data...');
    const devices = await smartPlugAPI.getDevices();
    
    // Transform to match existing Room interface
    return devices.map(device => ({
      id: device.id,
      number: device.roomNumber,
      status: device.currentPower > 5000 ? 'alert' : 
              device.currentPower > 3000 ? 'warning' : 'normal',
      currentUsage: Number((device.currentPower / 1000).toFixed(1)), // Convert to kW
      percentage: Math.min(Math.round((device.currentPower / 6000) * 100), 100), // Max 6kW = 100%
      detectedDevice: device.currentPower > 5000 ? 'High Power Device' : undefined,
      warningCount: device.currentPower > 3000 ? 1 : 0
    }));
  } catch (error) {
    console.error('❌ Error fetching room data:', error);
    // Return empty array when no real data available
    return [];
  }
};

export const getActiveAlerts = async () => {
  try {
    console.log('⚠️ Checking for active alerts...');
    const devices = await smartPlugAPI.getDevices();
    const alerts = await smartPlugAPI.detectAlerts(devices);
    return alerts.length;
  } catch (error) {
    console.error('❌ Error fetching alerts:', error);
    return 0; // No alerts when no real data
  }
};

export const controlRoomPower = async (roomId: string, powerState: boolean) => {
  try {
    console.log(`🔌 Controlling power for room ${roomId}`);
    return await smartPlugAPI.controlDevice(roomId, powerState);
  } catch (error) {
    console.error(`❌ Error controlling room ${roomId}:`, error);
    return false;
  }
};