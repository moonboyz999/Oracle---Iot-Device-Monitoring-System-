import { TUYA_CONFIG, validateConfig } from './tuya-config';
import { TuyaSmartPlug } from './tuya-device';
import { smartPlugService } from './smart-plug-service';

export class TuyaDeviceTest {
  /**
   * Test if a device ID has the correct format
   */
  static validateDeviceId(deviceId: string): { valid: boolean; message: string } {
    // Tuya device IDs are typically 20-25 characters long
    // Can contain letters and numbers
    if (!deviceId || typeof deviceId !== 'string') {
      return { valid: false, message: 'Device ID must be a non-empty string' };
    }

    if (deviceId.length < 15 || deviceId.length > 35) {
      return { valid: false, message: 'Device ID should be 15-35 characters long' };
    }

    // Check if it contains only alphanumeric characters
    const alphanumericRegex = /^[a-zA-Z0-9]+$/;
    if (!alphanumericRegex.test(deviceId)) {
      return { valid: false, message: 'Device ID should contain only letters and numbers' };
    }

    return { valid: true, message: 'Device ID format is valid' };
  }

  /**
   * Test configuration setup
   */
  static testConfiguration(): { valid: boolean; message: string; config?: any } {
    try {
      const configTest = validateConfig();
      if (configTest.valid) {
        return {
          valid: true,
          message: 'Configuration is valid',
          config: {
            hasAppKey: !!TUYA_CONFIG.appKey && TUYA_CONFIG.appKey !== 'your_tuya_app_key_here',
            hasAppSecret: !!TUYA_CONFIG.appSecret && TUYA_CONFIG.appSecret !== 'your_tuya_app_secret_here',
            baseUrl: TUYA_CONFIG.baseUrl
          }
        };
      } else {
        return { valid: false, message: configTest.message };
      }
    } catch (error) {
      return { valid: false, message: `Configuration error: ${error}` };
    }
  }

  /**
   * Test device connection across different regions
   */
  static async testDeviceConnectionAllRegions(deviceId: string): Promise<{
    success: boolean;
    results: Array<{region: string, success: boolean, message: string, error?: any}>;
  }> {
    const regions = {
      us: 'https://openapi.tuyaus.com',
      eu: 'https://openapi.tuyaeu.com', 
      cn: 'https://openapi.tuyacn.com',
      in: 'https://openapi.tuyain.com'
    };

    const results = [];
    let overallSuccess = false;

    console.log('🌍 Testing device across all regions...\n');

    for (const [regionName, baseUrl] of Object.entries(regions)) {
      console.log(`🔍 Testing ${regionName.toUpperCase()} region (${baseUrl})...`);
      
      try {
        // Temporarily override the base URL
        const originalBaseUrl = TUYA_CONFIG.baseUrl;
        (TUYA_CONFIG as any).baseUrl = baseUrl;

        const smartPlug = new TuyaSmartPlug(deviceId);
        const initialized = await smartPlug.initialize();
        
        if (initialized) {
          const deviceInfo = await smartPlug.getDeviceInfo();
          results.push({
            region: regionName,
            success: true,
            message: `✅ Connected successfully! Device: ${deviceInfo.name}`
          });
          overallSuccess = true;
          console.log(`✅ ${regionName.toUpperCase()}: Connection successful!`);
        } else {
          results.push({
            region: regionName,
            success: false,
            message: `❌ Failed to initialize device`
          });
          console.log(`❌ ${regionName.toUpperCase()}: Failed to initialize`);
        }

        // Restore original base URL
        (TUYA_CONFIG as any).baseUrl = originalBaseUrl;

      } catch (error: any) {
        results.push({
          region: regionName,
          success: false,
          message: `❌ Connection failed: ${error.message}`,
          error: error
        });
        console.log(`❌ ${regionName.toUpperCase()}: ${error.message}`);
      }
    }

    return { success: overallSuccess, results };
  }

  /**
   * Test device connection (requires valid credentials)
   */
  static async testDeviceConnection(deviceId: string): Promise<{ 
    success: boolean; 
    message: string; 
    deviceInfo?: any; 
    error?: any 
  }> {
    try {
      // First validate device ID format
      const idValidation = this.validateDeviceId(deviceId);
      if (!idValidation.valid) {
        return { success: false, message: idValidation.message };
      }

      // Check configuration
      const configTest = this.testConfiguration();
      if (!configTest.valid) {
        return { success: false, message: `Configuration issue: ${configTest.message}` };
      }

      // Test device connection
      const smartPlug = new TuyaSmartPlug(deviceId);
      const initialized = await smartPlug.initialize();
      
      if (!initialized) {
        return { 
          success: false, 
          message: 'Failed to initialize device. Check device ID and ensure device is online.' 
        };
      }

      // Get device information
      const deviceInfo = await smartPlug.getDeviceInfo();
      const isOnline = await smartPlug.isOnline();
      const powerState = await smartPlug.isPowerOn();

      return {
        success: true,
        message: 'Device connection successful',
        deviceInfo: {
          name: deviceInfo.name,
          online: isOnline,
          powerState: powerState,
          category: deviceInfo.category,
          product_name: deviceInfo.product_name,
          ip: deviceInfo.ip,
          time_zone: deviceInfo.time_zone
        }
      };

    } catch (error: any) {
      return {
        success: false,
        message: 'Connection test failed',
        error: {
          message: error.message,
          code: error.code,
          details: error.toString()
        }
      };
    }
  }

  /**
   * Add device to system for testing
   */
  static async addTestDevice(deviceId: string, roomId: string = 'test-room', deviceName: string = 'Test Smart Plug'): Promise<{
    success: boolean;
    message: string;
    deviceConfigId?: string;
  }> {
    try {
      const deviceConfigId = await smartPlugService.addDevice(roomId, deviceName, deviceId);
      return {
        success: true,
        message: `Device added successfully with ID: ${deviceConfigId}`,
        deviceConfigId: deviceConfigId
      };
    } catch (error: any) {
      return {
        success: false,
        message: `Failed to add device: ${error.message}`
      };
    }
  }

  /**
   * Run comprehensive test suite
   */
  static async runFullTest(deviceId: string): Promise<void> {
    console.log('🔍 Starting Tuya Smart Plug Test Suite...\n');

    // Test 1: Device ID Format
    console.log('📋 Test 1: Device ID Format Validation');
    const idTest = this.validateDeviceId(deviceId);
    console.log(idTest.valid ? '✅' : '❌', idTest.message);
    console.log(`   Device ID: ${deviceId}\n`);

    // Test 2: Configuration
    console.log('⚙️ Test 2: Configuration Check');
    const configTest = this.testConfiguration();
    console.log(configTest.valid ? '✅' : '❌', configTest.message);
    if (configTest.config) {
      console.log(`   App Key configured: ${configTest.config.hasAppKey}`);
      console.log(`   App Secret configured: ${configTest.config.hasAppSecret}`);
      console.log(`   Base URL: ${configTest.config.baseUrl}`);
    }
    console.log('');

    // Test 3: Device Connection (only if config is valid)
    if (configTest.valid && configTest.config?.hasAppKey && configTest.config?.hasAppSecret) {
      console.log('🔌 Test 3: Device Connection');
      try {
        const connectionTest = await this.testDeviceConnection(deviceId);
        console.log(connectionTest.success ? '✅' : '❌', connectionTest.message);
        
        if (connectionTest.success && connectionTest.deviceInfo) {
          console.log('   Device Details:');
          console.log(`     Name: ${connectionTest.deviceInfo.name}`);
          console.log(`     Online: ${connectionTest.deviceInfo.online}`);
          console.log(`     Power State: ${connectionTest.deviceInfo.powerState ? 'ON' : 'OFF'}`);
          console.log(`     Category: ${connectionTest.deviceInfo.category}`);
          console.log(`     Product: ${connectionTest.deviceInfo.product_name}`);
        } else if (connectionTest.error) {
          console.log(`   Error Details: ${connectionTest.error.message}`);
        }
      } catch (error) {
        console.log('❌ Connection test failed:', error);
      }
    } else {
      console.log('⏭️ Test 3: Device Connection - Skipped (configuration incomplete)');
      console.log('   Please configure VITE_TUYA_APP_KEY and VITE_TUYA_APP_SECRET in .env file');
    }

    console.log('\n🏁 Test Suite Complete');
  }
}

// Export for global testing
(window as any).TuyaDeviceTest = TuyaDeviceTest;

// Test the provided device ID
export const testProvidedDevice = () => {
  const deviceId = 'a39f41794792bf9fc11hews'; // Updated to correct device ID
  console.log('Testing provided device ID:', deviceId);
  return TuyaDeviceTest.runFullTest(deviceId);
};

// Test all regions for the provided device
export const testAllRegions = () => {
  const deviceId = 'a39f41794792bf9fc11hews';
  console.log('Testing device across all regions:', deviceId);
  return TuyaDeviceTest.testDeviceConnectionAllRegions(deviceId);
};

// Make it available globally for browser console testing
(window as any).testProvidedDevice = testProvidedDevice;
(window as any).testAllRegions = testAllRegions;