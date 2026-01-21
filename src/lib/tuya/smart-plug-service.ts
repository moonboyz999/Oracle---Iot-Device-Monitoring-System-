import { TuyaSmartPlug, TuyaDevice, TuyaDeviceStatus } from './tuya-device';
import { simpleTuyaService } from '../simple-tuya-service';
import { collection, doc, getDoc, setDoc, updateDoc, onSnapshot, Timestamp } from 'firebase/firestore';
import { db } from '../firebase';

export interface DeviceConfig {
  id: string;
  name: string;
  roomId: string;
  tuyaDeviceId: string;
  isActive: boolean;
  lastUpdated: Timestamp;
  powerState: boolean;
  isOnline: boolean;
}

export interface PowerUsageData {
  deviceId: string;
  timestamp: Timestamp;
  powerOn: boolean;
  duration: number; // in minutes
  energyUsed?: number; // if available from device
}

export class SmartPlugService {
  private devices: Map<string, TuyaSmartPlug> = new Map();
  private deviceConfigs: Map<string, DeviceConfig> = new Map();
  private listeners: Map<string, () => void> = new Map();

  constructor() {
    this.loadDeviceConfigs();
  }

  /**
   * Load device configurations from Firebase
   */
  private async loadDeviceConfigs(): Promise<void> {
    try {
      const unsubscribe = onSnapshot(collection(db, 'devices'), (snapshot) => {
        snapshot.docChanges().forEach((change) => {
          const config = { id: change.doc.id, ...change.doc.data() } as DeviceConfig;
          
          if (change.type === 'added' || change.type === 'modified') {
            this.deviceConfigs.set(config.id, config);
            
            // Initialize or update Tuya device
            if (config.isActive) {
              this.initializeDevice(config);
            } else {
              this.devices.delete(config.id);
            }
          } else if (change.type === 'removed') {
            this.deviceConfigs.delete(config.id);
            this.devices.delete(config.id);
          }
        });
      });

      // Store the unsubscribe function
      this.listeners.set('deviceConfigs', unsubscribe);
    } catch (error) {
      console.error('Error loading device configurations:', error);
    }
  }

  /**
   * Initialize a Tuya device
   */
  private async initializeDevice(config: DeviceConfig): Promise<void> {
    try {
      const tuyaDevice = new TuyaSmartPlug(config.tuyaDeviceId);
      const initialized = await tuyaDevice.initialize();
      
      if (initialized) {
        this.devices.set(config.id, tuyaDevice);
        
        // Update device status
        await this.updateDeviceStatus(config.id);
        console.log(`Device ${config.name} initialized successfully`);
      } else {
        console.error(`Failed to initialize device ${config.name}`);
      }
    } catch (error) {
      console.error(`Error initializing device ${config.name}:`, error);
    }
  }

  /**
   * Add a new device to the system
   */
  async addDevice(
    roomId: string, 
    deviceName: string, 
    tuyaDeviceId: string
  ): Promise<string> {
    try {
      const deviceId = `device_${Date.now()}`;
      const deviceConfig: DeviceConfig = {
        id: deviceId,
        name: deviceName,
        roomId: roomId,
        tuyaDeviceId: tuyaDeviceId,
        isActive: true,
        lastUpdated: Timestamp.now(),
        powerState: false,
        isOnline: false
      };

      // Save to Firebase
      await setDoc(doc(db, 'devices', deviceId), deviceConfig);
      
      console.log(`Device ${deviceName} added successfully`);
      return deviceId;
    } catch (error) {
      console.error('Error adding device:', error);
      throw error;
    }
  }

  /**
   * Remove a device from the system
   */
  async removeDevice(deviceId: string): Promise<void> {
    try {
      // Remove from local maps
      this.devices.delete(deviceId);
      this.deviceConfigs.delete(deviceId);

      // Update Firebase to mark as inactive instead of deleting
      await updateDoc(doc(db, 'devices', deviceId), {
        isActive: false,
        lastUpdated: Timestamp.now()
      });

      console.log(`Device ${deviceId} removed successfully`);
    } catch (error) {
      console.error('Error removing device:', error);
      throw error;
    }
  }

  /**
   * Control a specific device using Simple Tuya Service
   */
  async controlDevice(deviceId: string, powerOn: boolean): Promise<boolean> {
    try {
      const config = this.deviceConfigs.get(deviceId);
      if (!config) {
        throw new Error(`Device ${deviceId} not found`);
      }

      // Use Simple Tuya Service for device control
      const result = await simpleTuyaService.controlDevicePower(config.tuyaDeviceId, powerOn);
      
      if (result) {
        // Update local config
        config.powerState = powerOn;
        config.lastUpdated = Timestamp.now();
        
        // Update Firebase
        await updateDoc(doc(db, 'devices', deviceId), {
          powerState: powerOn,
          lastUpdated: Timestamp.now()
        });

        // Log power usage
        await this.logPowerUsage(deviceId, powerOn);

        console.log(`✅ Device ${deviceId} turned ${powerOn ? 'ON' : 'OFF'}`);
        return true;
      } else {
        console.error(`❌ Failed to control device ${deviceId}`);
        return false;
      }
    } catch (error) {
      console.error(`❌ Error controlling device ${deviceId}:`, error);
      return false;
    }
  }

  /**
   * Get device status
   */
  async getDeviceStatus(deviceId: string): Promise<DeviceConfig | null> {
    try {
      // First try to get from local cache
      let config = this.deviceConfigs.get(deviceId);
      
      if (!config) {
        // Try to get from Firebase
        const docRef = doc(db, 'devices', deviceId);
        const docSnap = await getDoc(docRef);
        
        if (docSnap.exists()) {
          config = { id: docSnap.id, ...docSnap.data() } as DeviceConfig;
          this.deviceConfigs.set(deviceId, config);
        } else {
          return null;
        }
      }

      // Update real-time status if device is available
      const device = this.devices.get(deviceId);
      if (device) {
        try {
          const isOnline = await device.isOnline();
          const powerState = await device.isPowerOn();
          
          // Update config with real-time data
          config.isOnline = isOnline;
          config.powerState = powerState;
          config.lastUpdated = Timestamp.now();

          // Update Firebase
          await updateDoc(doc(db, 'devices', deviceId), {
            isOnline: isOnline,
            powerState: powerState,
            lastUpdated: Timestamp.now()
          });
        } catch (error) {
          console.error(`Error getting real-time status for ${deviceId}:`, error);
          // Keep cached status if real-time check fails
        }
      }

      return config;
    } catch (error) {
      console.error(`Error getting device status for ${deviceId}:`, error);
      return null;
    }
  }

  /**
   * Get all devices for a specific room
   */
  getRoomDevices(roomId: string): DeviceConfig[] {
    return Array.from(this.deviceConfigs.values()).filter(
      config => config.roomId === roomId && config.isActive
    );
  }

  /**
   * Update device status from Tuya API
   */
  private async updateDeviceStatus(deviceId: string): Promise<void> {
    try {
      const device = this.devices.get(deviceId);
      const config = this.deviceConfigs.get(deviceId);
      
      if (!device || !config) return;

      const isOnline = await device.isOnline();
      const powerState = await device.isPowerOn();

      config.isOnline = isOnline;
      config.powerState = powerState;
      config.lastUpdated = Timestamp.now();

      // Update Firebase
      await updateDoc(doc(db, 'devices', deviceId), {
        isOnline: isOnline,
        powerState: powerState,
        lastUpdated: Timestamp.now()
      });
    } catch (error) {
      console.error(`Error updating device status for ${deviceId}:`, error);
    }
  }

  /**
   * Log power usage for analytics
   */
  private async logPowerUsage(deviceId: string, powerOn: boolean): Promise<void> {
    try {
      const usageData: PowerUsageData = {
        deviceId: deviceId,
        timestamp: Timestamp.now(),
        powerOn: powerOn,
        duration: 0 // This would need to be calculated based on previous state
      };

      // Save to power usage collection
      await setDoc(
        doc(collection(db, 'powerUsage'), `${deviceId}_${Date.now()}`),
        usageData
      );
    } catch (error) {
      console.error('Error logging power usage:', error);
    }
  }

  /**
   * Refresh all device statuses
   */
  async refreshAllDevices(): Promise<void> {
    const refreshPromises = Array.from(this.devices.keys()).map(deviceId =>
      this.updateDeviceStatus(deviceId)
    );
    
    try {
      await Promise.all(refreshPromises);
      console.log('All device statuses refreshed');
    } catch (error) {
      console.error('Error refreshing device statuses:', error);
    }
  }

  /**
   * Cleanup listeners
   */
  cleanup(): void {
    this.listeners.forEach((unsubscribe) => {
      unsubscribe();
    });
    this.listeners.clear();
    this.devices.clear();
    this.deviceConfigs.clear();
  }
}

// Singleton instance
export const smartPlugService = new SmartPlugService();