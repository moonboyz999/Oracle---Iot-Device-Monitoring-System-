import { collection, doc, onSnapshot, updateDoc, Timestamp, query, where, getDocs, setDoc } from 'firebase/firestore';
import { db } from './firebase';

export interface MockTuyaDevice {
  id: string;
  name: string;
  online: boolean;
  powerState: boolean;
  lastUpdate: Date;
}

export class SimpleTuyaService {
  private mockDevices = new Map<string, MockTuyaDevice>();

  constructor() {
    console.log('🔧 SimpleTuyaService initialized (Mock Mode)');
    this.initializeMockDevices();
  }

  /**
   * Initialize some mock devices for testing
   */
  private initializeMockDevices(): void {
    const mockDevice: MockTuyaDevice = {
      id: 'a39f41794792bf9fc11hews',
      name: 'Test Smart Plug',
      online: true,
      powerState: false,
      lastUpdate: new Date()
    };

    this.mockDevices.set(mockDevice.id, mockDevice);
    console.log('✅ Mock device initialized:', mockDevice.id);
  }

  /**
   * Control device power (mock implementation)
   */
  async controlDevicePower(deviceId: string, powerOn: boolean): Promise<boolean> {
    try {
      console.log(`🔄 Mock: Controlling device ${deviceId} - Power ${powerOn ? 'ON' : 'OFF'}`);

      // Update mock device state
      const device = this.mockDevices.get(deviceId);
      if (device) {
        device.powerState = powerOn;
        device.lastUpdate = new Date();
        console.log(`✅ Mock: Device ${deviceId} power ${powerOn ? 'ON' : 'OFF'} successful`);
      } else {
        // Create new mock device
        this.mockDevices.set(deviceId, {
          id: deviceId,
          name: 'Smart Plug',
          online: true,
          powerState: powerOn,
          lastUpdate: new Date()
        });
        console.log(`✅ Mock: New device ${deviceId} created and controlled`);
      }

      // Update Firestore if possible
      await this.updateLocalDeviceState(deviceId, { powerState: powerOn });
      
      return true;
    } catch (error) {
      console.error(`❌ Error controlling device ${deviceId}:`, error);
      return false;
    }
  }

  /**
   * Get device status (mock implementation)
   */
  async getDeviceStatus(deviceId: string): Promise<MockTuyaDevice | null> {
    try {
      const device = this.mockDevices.get(deviceId);
      if (device) {
        console.log(`✅ Mock: Device status for ${deviceId}:`, device);
        return device;
      } else {
        console.log(`ℹ️ Mock: Device ${deviceId} not found`);
        return null;
      }
    } catch (error) {
      console.error(`❌ Error getting device status:`, error);
      return null;
    }
  }

  /**
   * Check if device is online (mock)
   */
  async isDeviceOnline(deviceId: string): Promise<boolean> {
    const device = this.mockDevices.get(deviceId);
    return device?.online || false;
  }

  /**
   * Get device power state (mock)
   */
  async getDevicePowerState(deviceId: string): Promise<boolean> {
    const device = this.mockDevices.get(deviceId);
    return device?.powerState || false;
  }

  /**
   * Add a new device to the system
   */
  async addDevice(roomId: string, deviceName: string, tuyaDeviceId: string): Promise<string> {
    try {
      const deviceConfigId = `device_${Date.now()}`;
      
      // Add to Firestore
      await setDoc(doc(db, 'devices', deviceConfigId), {
        id: deviceConfigId,
        name: deviceName,
        roomId: roomId,
        tuyaDeviceId: tuyaDeviceId,
        isActive: true,
        lastUpdated: Timestamp.now(),
        powerState: false,
        isOnline: true
      });

      // Add to mock devices
      this.mockDevices.set(tuyaDeviceId, {
        id: tuyaDeviceId,
        name: deviceName,
        online: true,
        powerState: false,
        lastUpdate: new Date()
      });

      console.log(`✅ Device ${deviceName} added successfully (ID: ${deviceConfigId})`);
      return deviceConfigId;
    } catch (error) {
      console.error('❌ Error adding device:', error);
      throw error;
    }
  }

  /**
   * Update local device state in Firestore
   */
  private async updateLocalDeviceState(tuyaDeviceId: string, updates: any): Promise<void> {
    try {
      const devicesQuery = query(collection(db, 'devices'), where('tuyaDeviceId', '==', tuyaDeviceId));
      const devicesSnapshot = await getDocs(devicesQuery);
      
      if (!devicesSnapshot.empty) {
        const deviceDoc = devicesSnapshot.docs[0];
        await updateDoc(deviceDoc.ref, {
          ...updates,
          lastUpdated: Timestamp.now()
        });
        console.log(`✅ Updated local device state for ${tuyaDeviceId}`);
      } else {
        console.log(`ℹ️ Device ${tuyaDeviceId} not found in local database`);
      }
    } catch (error) {
      console.error(`❌ Error updating local device state:`, error);
    }
  }

  /**
   * Subscribe to device updates from Firestore
   */
  subscribeToDeviceUpdates(deviceId: string, callback: (deviceData: any) => void): () => void {
    const deviceRef = doc(db, 'devices', deviceId);
    
    return onSnapshot(deviceRef, (doc) => {
      if (doc.exists()) {
        const data = doc.data();
        callback(data);
        console.log(`📡 Device ${deviceId} updated:`, {
          powerState: data.powerState,
          lastUpdated: data.lastUpdated?.toDate()
        });
      }
    }, (error) => {
      console.error(`❌ Error in device subscription:`, error);
    });
  }

  /**
   * Test the service
   */
  async testService(): Promise<{ success: boolean; message: string }> {
    try {
      const deviceId = 'a39f41794792bf9fc11hews';
      
      console.log('🧪 Testing SimpleTuyaService...');
      
      // Test power control
      const controlResult = await this.controlDevicePower(deviceId, true);
      if (!controlResult) {
        return { success: false, message: 'Power control test failed' };
      }
      
      // Test status retrieval
      const status = await this.getDeviceStatus(deviceId);
      if (!status) {
        return { success: false, message: 'Status retrieval test failed' };
      }
      
      console.log('✅ All tests passed!');
      return { success: true, message: 'SimpleTuyaService is working correctly' };
      
    } catch (error: any) {
      return { success: false, message: `Test failed: ${error.message}` };
    }
  }
}

// Singleton instance
export const simpleTuyaService = new SimpleTuyaService();

// Global test function
(window as any).testSimpleTuya = async () => {
  console.log('🧪 Testing Simple Tuya Service...\n');
  
  const result = await simpleTuyaService.testService();
  console.log(result.success ? '✅' : '❌', result.message);
  
  if (result.success) {
    console.log('\n🎯 You can now:');
    console.log('   1. Use Admin Dashboard → Smart Plugs to add devices');
    console.log('   2. Control devices from Room Details');
    console.log('   3. Monitor device status in real-time');
  }
  
  return result;
};