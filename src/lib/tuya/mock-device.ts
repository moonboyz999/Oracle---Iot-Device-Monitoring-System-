import { smartPlugService, DeviceConfig } from './smart-plug-service';

export class MockTuyaSmartPlug {
  private deviceId: string;
  private mockState = {
    online: true,
    powerState: false,
    name: 'Test Smart Plug',
    lastUpdate: new Date()
  };

  constructor(deviceId: string) {
    this.deviceId = deviceId;
    console.log(`🔌 Mock Smart Plug created for device: ${deviceId}`);
  }

  async initialize(): Promise<boolean> {
    console.log('✅ Mock device initialized successfully');
    return true;
  }

  async getDeviceInfo(): Promise<any> {
    return {
      id: this.deviceId,
      name: this.mockState.name,
      online: this.mockState.online,
      category: 'smart_plug',
      product_name: 'Mock Smart Plug',
      ip: '192.168.1.100',
      time_zone: '+08:00'
    };
  }

  async getStatus(): Promise<any[]> {
    return [
      {
        code: 'switch_1',
        value: this.mockState.powerState,
        time: Date.now()
      }
    ];
  }

  async controlPower(powerOn: boolean): Promise<any> {
    this.mockState.powerState = powerOn;
    this.mockState.lastUpdate = new Date();
    console.log(`🔄 Mock device power ${powerOn ? 'ON' : 'OFF'}`);
    
    return {
      success: true,
      code: 200,
      msg: 'Mock control successful',
      result: true
    };
  }

  async isOnline(): Promise<boolean> {
    return this.mockState.online;
  }

  async isPowerOn(): Promise<boolean> {
    return this.mockState.powerState;
  }
}

// Test function for mock device
export const testMockDevice = async () => {
  console.log('🧪 Testing Mock Tuya Device...\n');

  const deviceId = 'a39f41794792bf9fc11hews';
  const mockPlug = new MockTuyaSmartPlug(deviceId);

  try {
    // Test initialization
    const initialized = await mockPlug.initialize();
    console.log('✅ Initialization:', initialized);

    // Test device info
    const deviceInfo = await mockPlug.getDeviceInfo();
    console.log('✅ Device Info:', deviceInfo.name, '- Online:', deviceInfo.online);

    // Test power control
    console.log('🔄 Testing power control...');
    await mockPlug.controlPower(true);
    let powerState = await mockPlug.isPowerOn();
    console.log('✅ Power ON test:', powerState);

    await mockPlug.controlPower(false);
    powerState = await mockPlug.isPowerOn();
    console.log('✅ Power OFF test:', powerState);

    console.log('\n🎉 Mock device test completed successfully!');
    return true;
  } catch (error) {
    console.error('❌ Mock test failed:', error);
    return false;
  }
};

// Make available globally
(window as any).testMockDevice = testMockDevice;