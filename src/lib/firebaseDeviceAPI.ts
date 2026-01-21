// Firebase-based Device API Integration for Oracle Smart Hostel System
import { 
  collection, 
  doc, 
  setDoc, 
  getDoc, 
  getDocs, 
  updateDoc,
  deleteDoc,
  onSnapshot, 
  query, 
  where,
  orderBy,
  limit,
  Timestamp
} from 'firebase/firestore';
import { db } from './firebase';
import { smartPlugAPI } from './smartPlugAPI';

// Device data interfaces (reusing from smartPlugAPI)
export interface SmartPlugDevice {
  id: string;
  name: string;
  roomNumber: string;
  online: boolean;
  powerState: boolean;
  currentPower: number;
  voltage: number;
  current: number;
  totalEnergy: number;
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

export interface Room {
  id: string;
  number: string;
  status: "normal" | "warning" | "alert" | "new";
  currentUsage: number;
  percentage: number;
  detectedDevice?: string | null;
  warningCount?: number;
  deviceId?: string | null;
  blockId?: string | null;
}

export interface MaintenanceReport {
  id: string;
  roomId: string;
  roomNumber: string;
  issueType: string;
  priority: "low" | "medium" | "high";
  description: string;
  reportedBy: string;
  reportedByEmail: string;
  reportedAt: Timestamp;
  status: "pending" | "in-progress" | "completed";
  resolvedAt?: Timestamp;
  resolvedBy?: string;
  notes?: string;
}

export interface PowerAlert {
  id: string;
  deviceId: string;
  roomId: string;
  roomNumber: string;
  alertType: "high_power" | "overload" | "anomaly" | "sustained_high_usage";
  powerLevel: number; // Current power in watts
  threshold: number; // Threshold that was exceeded
  detectedDevice?: string; // e.g., "Hair Dryer", "Electric Kettle"
  timestamp: Timestamp;
  status: "active" | "acknowledged" | "resolved";
  acknowledgedBy?: string;
  acknowledgedAt?: Timestamp;
  resolvedAt?: Timestamp;
  autoResolved?: boolean; // true if resolved automatically when power dropped
  duration?: number; // Duration in seconds if sustained
}

// Firebase Collections
const DEVICES_COLLECTION = 'smart_devices';
const POWER_READINGS_COLLECTION = 'power_readings';
const DEVICE_MAPPINGS_COLLECTION = 'device_room_mappings';
const ROOMS_COLLECTION = 'rooms';
const MAINTENANCE_REPORTS_COLLECTION = 'maintenance_reports';
const POWER_ALERTS_COLLECTION = 'power_alerts';

export class FirebaseDeviceAPI {
  private static instance: FirebaseDeviceAPI;
  
  static getInstance(): FirebaseDeviceAPI {
    if (!FirebaseDeviceAPI.instance) {
      FirebaseDeviceAPI.instance = new FirebaseDeviceAPI();
    }
    return FirebaseDeviceAPI.instance;
  }

  // Initialize with mock data for your Tester device
  async initializeTesterDevice(): Promise<void> {
    try {
      const testerDevice: SmartPlugDevice = {
        id: 'a39f41794792b9fc11hews',
        name: 'Tester',
        roomNumber: 'Unassigned',
        online: true,
        powerState: true,
        currentPower: 150,
        voltage: 220,
        current: 0.68,
        totalEnergy: 24.5,
        lastUpdate: new Date()
      };

      await this.saveDevice(testerDevice);
      console.log('✅ Firebase: Tester device initialized');
    } catch (error) {
      console.error('❌ Firebase: Error initializing tester device:', error);
    }
  }

  // Save device to Firebase
  async saveDevice(device: SmartPlugDevice): Promise<void> {
    try {
      await setDoc(doc(db, DEVICES_COLLECTION, device.id), {
        ...device,
        lastUpdate: Timestamp.fromDate(device.lastUpdate)
      });
    } catch (error) {
      console.error('❌ Firebase: Error saving device:', error);
      throw error;
    }
  }

  // Get all devices from Firebase
  async getDevices(): Promise<SmartPlugDevice[]> {
    try {
      console.log('🔌 Firebase: Fetching smart plug devices...');
      const querySnapshot = await getDocs(collection(db, DEVICES_COLLECTION));
      
      const devices: SmartPlugDevice[] = [];
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        devices.push({
          ...data,
          lastUpdate: data.lastUpdate?.toDate() || new Date()
        } as SmartPlugDevice);
      });
      
      console.log('✅ Firebase: Retrieved devices:', devices);
      return devices;
    } catch (error) {
      console.error('❌ Firebase: Error fetching devices:', error);
      return [];
    }
  }

  // Get available devices for linking (not assigned to rooms)
  async getAvailableDevices(): Promise<SmartPlugDevice[]> {
    try {
      console.log('🔍 Firebase: Discovering available devices...');
      const devices = await this.getDevices();
      const availableDevices = devices.filter(device => device.roomNumber === 'Unassigned' && device.online);
      
      // Fetch fresh device info from Tuya to get updated names
      const API_URL = (import.meta.env as any).VITE_API_URL || 'http://localhost:3001';
      const updatedDevices = await Promise.all(
        availableDevices.map(async (device) => {
          try {
            const response = await fetch(`${API_URL}/api/tuya/v1.0/devices/${device.id}`, {
              method: 'GET',
              headers: { 'Content-Type': 'application/json' }
            });
            
            if (response.ok) {
              const data = await response.json();
              if (data.success && data.result) {
                // Update device name from Tuya
                const freshName = data.result.name || device.name;
                console.log(`✅ Updated device ${device.id} name: ${freshName}`);
                
                // Update in Firebase for future use
                await updateDoc(doc(db, DEVICES_COLLECTION, device.id), {
                  name: freshName,
                  lastUpdate: new Date()
                });
                
                return {
                  ...device,
                  name: freshName
                };
              }
            }
          } catch (error) {
            console.log(`⚠️ Could not fetch fresh name for device ${device.id}, using cached name`);
          }
          
          return device;
        })
      );
      
      return updatedDevices;
    } catch (error) {
      console.error('❌ Firebase: Error getting available devices:', error);
      return [];
    }
  }

  // Get device by ID
  async getDeviceInfo(deviceId: string): Promise<SmartPlugDevice | null> {
    try {
      const docRef = doc(db, DEVICES_COLLECTION, deviceId);
      const docSnap = await getDoc(docRef);
      
      if (docSnap.exists()) {
        const data = docSnap.data();
        return {
          ...data,
          lastUpdate: data.lastUpdate?.toDate() || new Date()
        } as SmartPlugDevice;
      }
      return null;
    } catch (error) {
      console.error('❌ Firebase: Error getting device info:', error);
      return null;
    }
  }

  // Link device to room
  async linkDeviceToRoom(deviceId: string, roomNumber: string, deviceName?: string): Promise<boolean> {
    try {
      console.log(`🔗 Firebase: Linking device ${deviceId} to room ${roomNumber}`);
      
      const deviceRef = doc(db, DEVICES_COLLECTION, deviceId);
      await updateDoc(deviceRef, {
        roomNumber: roomNumber,
        name: deviceName || `Smart Plug ${roomNumber}`,
        lastUpdate: Timestamp.now()
      });

      // Also save room mapping for quick lookups
      await setDoc(doc(db, DEVICE_MAPPINGS_COLLECTION, roomNumber), {
        deviceId,
        roomNumber,
        deviceName: deviceName || `Smart Plug ${roomNumber}`,
        linkedAt: Timestamp.now()
      });

      console.log('✅ Firebase: Device linked successfully');
      return true;
    } catch (error) {
      console.error('❌ Firebase: Error linking device:', error);
      return false;
    }
  }

  // Get devices by room
  async getDevicesByRoom(roomNumber: string): Promise<SmartPlugDevice[]> {
    try {
      const q = query(
        collection(db, DEVICES_COLLECTION), 
        where('roomNumber', '==', roomNumber)
      );
      const querySnapshot = await getDocs(q);
      
      const devices: SmartPlugDevice[] = [];
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        devices.push({
          ...data,
          lastUpdate: data.lastUpdate?.toDate() || new Date()
        } as SmartPlugDevice);
      });
      
      return devices;
    } catch (error) {
      console.error('❌ Firebase: Error fetching devices by room:', error);
      return [];
    }
  }

  // Control device (update power state and send command to real device)
  async controlDevice(deviceId: string, powerState: boolean): Promise<boolean> {
    try {
      console.log(`🔌 Firebase: ${powerState ? 'Turning ON' : 'Turning OFF'} device ${deviceId}`);
      
      // First, send command to the actual physical device via Tuya API
      console.log('📡 Sending command to physical device...');
      const physicalControlSuccess = await smartPlugAPI.controlDevice(deviceId, powerState);
      
      if (!physicalControlSuccess) {
        console.error('❌ Failed to control physical device, but updating Firebase anyway');
        // Continue to update Firebase even if physical control fails
      }
      
      // Update Firebase database
      const deviceRef = doc(db, DEVICES_COLLECTION, deviceId);
      await updateDoc(deviceRef, {
        powerState,
        lastUpdate: Timestamp.now()
      });
      
      console.log(`✅ Firebase: Device ${deviceId} ${powerState ? 'turned ON' : 'turned OFF'} ${physicalControlSuccess ? '(physical device controlled)' : '(Firebase only)'}`);
      return physicalControlSuccess;
    } catch (error) {
      console.error('❌ Firebase: Error controlling device:', error);
      return false;
    }
  }

  // Save power reading
  async savePowerReading(reading: PowerReading): Promise<void> {
    try {
      const readingId = `${reading.deviceId}_${reading.timestamp.getTime()}`;
      await setDoc(doc(db, POWER_READINGS_COLLECTION, readingId), {
        ...reading,
        timestamp: Timestamp.fromDate(reading.timestamp)
      });
    } catch (error) {
      console.error('❌ Firebase: Error saving power reading:', error);
      throw error;
    }
  }

  // Get power history
  async getPowerHistory(deviceId: string, startTime?: Date, endTime?: Date): Promise<PowerReading[]> {
    try {
      const start = startTime || new Date(Date.now() - 24 * 60 * 60 * 1000);
      const end = endTime || new Date();
      
      // Simplified query to avoid index requirement
      const q = query(
        collection(db, POWER_READINGS_COLLECTION),
        where('deviceId', '==', deviceId),
        orderBy('timestamp', 'desc'),
        limit(50) // Limit to last 50 readings
      );
      
      const querySnapshot = await getDocs(q);
      const readings: PowerReading[] = [];
      
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        const reading = {
          ...data,
          timestamp: data.timestamp?.toDate() || new Date()
        } as PowerReading;
        
        // Filter by date range in code instead of query
        if (reading.timestamp >= start && reading.timestamp <= end) {
          readings.push(reading);
        }
      });
      
      return readings;
    } catch (error) {
      console.error('❌ Firebase: Error fetching power history:', error);
      console.log('ℹ️ Returning empty power history array');
      return [];
    }
  }

  // Fetch real device data and store in Firebase every 5 seconds
  async startRealTimeDataSync(deviceId: string): Promise<() => void> {
    console.log(`🔄 Starting real-time data sync for device ${deviceId}...`);
    
    const fetchAndStoreRealData = async () => {
      try {
        console.log(`📡 Fetching real device data for ${deviceId}...`);
        
        // Get real device status from Tuya API
        const realDeviceStatus = await smartPlugAPI.getDeviceStatus(deviceId);
        
        if (realDeviceStatus) {
          console.log(`✅ Real device data received:`, {
            power: realDeviceStatus.currentPower,
            voltage: realDeviceStatus.voltage,
            current: realDeviceStatus.current,
            online: realDeviceStatus.online,
            powerState: realDeviceStatus.powerState
          });
          
          // Update Firebase with real device data
          await updateDoc(doc(db, DEVICES_COLLECTION, deviceId), {
            currentPower: realDeviceStatus.currentPower,
            voltage: realDeviceStatus.voltage,
            current: realDeviceStatus.current,
            totalEnergy: realDeviceStatus.totalEnergy,
            online: realDeviceStatus.online,
            powerState: realDeviceStatus.powerState,
            lastUpdate: Timestamp.now()
          });

          // Save power reading to history
          const reading: PowerReading = {
            deviceId,
            timestamp: new Date(),
            power: realDeviceStatus.currentPower,
            voltage: realDeviceStatus.voltage,
            current: realDeviceStatus.current,
            energy: realDeviceStatus.totalEnergy
          };
          
          await this.savePowerReading(reading);
          
          console.log(`💾 Firebase updated with real device data for ${deviceId}`);
        } else {
          console.warn(`⚠️ No real device data available for ${deviceId}`);
        }
      } catch (error) {
        console.error(`❌ Error fetching real device data for ${deviceId}:`, error);
        // Continue with next update cycle even if this one fails
      }
    };
    
    // Initial fetch
    await fetchAndStoreRealData();
    
    // Set up 5-second interval
    const intervalId = setInterval(fetchAndStoreRealData, 5000);
    
    // Return cleanup function
    return () => {
      console.log(`🛑 Stopping real-time data sync for device ${deviceId}`);
      clearInterval(intervalId);
    };
  }

  // Start real-time data sync for all linked devices
  async startRealTimeDataSyncForAllDevices(): Promise<() => void> {
    try {
      const devices = await this.getDevices();
      const linkedDevices = devices.filter(device => device.roomNumber !== 'Unassigned');
      
      console.log(`🚀 Starting real-time sync for ${linkedDevices.length} linked devices...`);
      
      const cleanupFunctions: (() => void)[] = [];
      
      for (const device of linkedDevices) {
        const cleanup = await this.startRealTimeDataSync(device.id);
        cleanupFunctions.push(cleanup);
      }
      
      // Return function to stop all syncs
      return () => {
        console.log('🛑 Stopping all real-time data syncs...');
        cleanupFunctions.forEach(cleanup => cleanup());
      };
    } catch (error) {
      console.error('❌ Error starting real-time data sync for all devices:', error);
      return () => {}; // Return empty cleanup function
    }
  }
  
  // Real-time device updates
  subscribeToDeviceUpdates(callback: (devices: SmartPlugDevice[]) => void): () => void {
    const unsubscribe = onSnapshot(collection(db, DEVICES_COLLECTION), (snapshot) => {
      const devices: SmartPlugDevice[] = [];
      snapshot.forEach((doc) => {
        const data = doc.data();
        devices.push({
          ...data,
          lastUpdate: data.lastUpdate?.toDate() || new Date()
        } as SmartPlugDevice);
      });
      callback(devices);
    });

    return unsubscribe;
  }

  // Real-time power updates from actual Tuya device
  async startRealTimeUpdates(deviceId: string): Promise<() => void> {
    console.log(`🔄 Starting real-time updates for device ${deviceId}`);
    
    const intervalId = setInterval(async () => {
      try {
        console.log(`🔍 Fetching real device status for ${deviceId}...`);
        
        // Get real device status from Tuya API
        const realDeviceStatus = await smartPlugAPI.getDeviceStatus(deviceId);
        
        if (realDeviceStatus) {
          console.log(`📊 Real device data:`, {
            power: realDeviceStatus.currentPower,
            online: realDeviceStatus.online,
            powerState: realDeviceStatus.powerState
          });
          
          // Update Firebase with real device data
          await updateDoc(doc(db, DEVICES_COLLECTION, deviceId), {
            currentPower: realDeviceStatus.currentPower,
            voltage: realDeviceStatus.voltage,
            current: realDeviceStatus.current,
            totalEnergy: realDeviceStatus.totalEnergy,
            online: realDeviceStatus.online,
            powerState: realDeviceStatus.powerState,
            lastUpdate: Timestamp.now()
          });

          // Save real power reading
          const reading: PowerReading = {
            deviceId,
            timestamp: new Date(),
            power: realDeviceStatus.currentPower,
            voltage: realDeviceStatus.voltage,
            current: realDeviceStatus.current,
            energy: realDeviceStatus.totalEnergy
          };
          
          await this.savePowerReading(reading);
          console.log(`✅ Real power data updated: ${realDeviceStatus.currentPower}W`);
        } else {
          console.warn(`⚠️ Could not get real device status for ${deviceId}`);
        }
      } catch (error) {
        console.error('❌ Firebase: Error updating real power data:', error);
        // Continue trying even if there's an error
      }
    }, 10000); // Update every 10 seconds for real-time feel

    // Return cleanup function
    return () => {
      console.log(`🛑 Stopping real-time updates for device ${deviceId}`);
      clearInterval(intervalId);
    };
  }

  // Room Management Methods
  async saveRoomMapping(room: Room): Promise<void> {
    try {
      // Clean the room object to remove undefined values
      const cleanRoom = {
        id: room.id,
        number: room.number,
        status: room.status,
        currentUsage: room.currentUsage || 0,
        percentage: room.percentage || 0,
        detectedDevice: room.detectedDevice || null, // Use null instead of undefined
        warningCount: room.warningCount || 0,
        deviceId: room.deviceId || null, // Use null instead of undefined
        blockId: room.blockId || null, // Add block assignment
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now()
      };
      
      await setDoc(doc(db, ROOMS_COLLECTION, room.id), cleanRoom);
      console.log('✅ Firebase: Room saved successfully:', room.number);
    } catch (error) {
      console.error('❌ Firebase: Error saving room:', error);
      throw error;
    }
  }

  async getRooms(): Promise<Room[]> {
    try {
      console.log('🏠 Firebase: Fetching rooms...');
      const querySnapshot = await getDocs(collection(db, ROOMS_COLLECTION));
      
      const rooms: Room[] = [];
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        // Skip soft-deleted rooms
        if (data.deletedAt) {
          return;
        }
        rooms.push({
          id: doc.id,
          number: data.number,
          status: data.status,
          currentUsage: data.currentUsage || 0,
          percentage: data.percentage || 0,
          detectedDevice: data.detectedDevice,
          warningCount: data.warningCount || 0,
          deviceId: data.deviceId,
          blockId: data.blockId
        });
      });
      
      console.log('✅ Firebase: Retrieved rooms:', rooms);
      return rooms;
    } catch (error) {
      console.error('❌ Firebase: Error fetching rooms:', error);
      return [];
    }
  }

  async updateRoomStatus(roomId: string, updates: Partial<Room>): Promise<void> {
    try {
      await updateDoc(doc(db, ROOMS_COLLECTION, roomId), {
        ...updates,
        updatedAt: Timestamp.now()
      });
    } catch (error) {
      console.error('❌ Firebase: Error updating room:', error);
      throw error;
    }
  }

  // Get single room by ID
  private async getRoom(roomId: string): Promise<Room | null> {
    try {
      const roomDoc = await getDoc(doc(db, ROOMS_COLLECTION, roomId));
      if (roomDoc.exists()) {
        const data = roomDoc.data();
        return {
          id: roomDoc.id,
          number: data.number,
          status: data.status,
          currentUsage: data.currentUsage || 0,
          percentage: data.percentage || 0,
          detectedDevice: data.detectedDevice,
          warningCount: data.warningCount || 0,
          deviceId: data.deviceId
        };
      }
      return null;
    } catch (error) {
      console.error('❌ Firebase: Error getting room:', error);
      return null;
    }
  }

  async deleteRoom(roomId: string): Promise<void> {
    try {
      console.log('🗑️ Firebase: Permanently deleting room:', roomId);
      await deleteDoc(doc(db, ROOMS_COLLECTION, roomId));
      console.log('✅ Firebase: Room deleted successfully');
    } catch (error) {
      console.error('❌ Firebase: Error deleting room:', error);
      throw error;
    }
  }

  // Maintenance Reports
  async createMaintenanceReport(report: Omit<MaintenanceReport, 'id'>): Promise<string> {
    try {
      const reportRef = doc(collection(db, MAINTENANCE_REPORTS_COLLECTION));
      const reportWithId = {
        ...report,
        id: reportRef.id
      };
      
      await setDoc(reportRef, reportWithId);
      console.log('✅ Firebase: Maintenance report created:', reportRef.id);
      return reportRef.id;
    } catch (error) {
      console.error('❌ Firebase: Error creating maintenance report:', error);
      throw error;
    }
  }

  async getMaintenanceReports(filters?: {
    status?: MaintenanceReport['status'];
    roomId?: string;
    limit?: number;
  }): Promise<MaintenanceReport[]> {
    try {
      let q = query(collection(db, MAINTENANCE_REPORTS_COLLECTION));
      
      if (filters?.status) {
        q = query(q, where('status', '==', filters.status));
      }
      
      if (filters?.roomId) {
        q = query(q, where('roomId', '==', filters.roomId));
      }
      
      q = query(q, orderBy('reportedAt', 'desc'));
      
      if (filters?.limit) {
        q = query(q, limit(filters.limit));
      }
      
      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => doc.data() as MaintenanceReport);
    } catch (error) {
      console.error('❌ Firebase: Error getting maintenance reports:', error);
      return [];
    }
  }

  async updateMaintenanceReportStatus(
    reportId: string, 
    status: MaintenanceReport['status'],
    resolvedBy?: string,
    notes?: string
  ): Promise<void> {
    try {
      const updateData: any = { status };
      
      if (status === 'completed') {
        updateData.resolvedAt = Timestamp.now();
        if (resolvedBy) updateData.resolvedBy = resolvedBy;
      }
      
      if (notes) updateData.notes = notes;
      
      await updateDoc(doc(db, MAINTENANCE_REPORTS_COLLECTION, reportId), updateData);
      console.log('✅ Firebase: Maintenance report updated:', reportId);
    } catch (error) {
      console.error('❌ Firebase: Error updating maintenance report:', error);
      throw error;
    }
  }

  // Power Alerts Management
  async createPowerAlert(alert: Omit<PowerAlert, 'id'>): Promise<string> {
    try {
      const alertRef = doc(collection(db, POWER_ALERTS_COLLECTION));
      const alertWithId = {
        ...alert,
        id: alertRef.id
      };
      
      await setDoc(alertRef, alertWithId);
      console.log('🚨 Firebase: Power alert created:', alertRef.id, alert.alertType);
      return alertRef.id;
    } catch (error) {
      console.error('❌ Firebase: Error creating power alert:', error);
      throw error;
    }
  }

  async getPowerAlerts(filters?: {
    status?: PowerAlert['status'];
    roomId?: string;
    deviceId?: string;
    alertType?: PowerAlert['alertType'];
    limit?: number;
  }): Promise<PowerAlert[]> {
    try {
      let q = query(
        collection(db, POWER_ALERTS_COLLECTION),
        orderBy('timestamp', 'desc')
      );
      
      if (filters?.limit) {
        q = query(q, limit(filters.limit));
      }
      
      const snapshot = await getDocs(q);
      let results = snapshot.docs.map(doc => doc.data() as PowerAlert);
      
      // Apply filters in memory to avoid index requirements
      if (filters?.status) {
        results = results.filter(alert => alert.status === filters.status);
      }
      
      if (filters?.roomId) {
        results = results.filter(alert => alert.roomId === filters.roomId);
      }

      if (filters?.deviceId) {
        results = results.filter(alert => alert.deviceId === filters.deviceId);
      }

      if (filters?.alertType) {
        results = results.filter(alert => alert.alertType === filters.alertType);
      }
      
      return results;
    } catch (error) {
      console.error('❌ Firebase: Error getting power alerts:', error);
      return [];
    }
  }

  async updatePowerAlertStatus(
    alertId: string,
    status: PowerAlert['status'],
    acknowledgedBy?: string,
    autoResolved?: boolean
  ): Promise<void> {
    try {
      const updateData: any = { status };
      
      if (status === 'acknowledged' && acknowledgedBy) {
        updateData.acknowledgedAt = Timestamp.now();
        updateData.acknowledgedBy = acknowledgedBy;
      }
      
      if (status === 'resolved') {
        updateData.resolvedAt = Timestamp.now();
        if (autoResolved !== undefined) {
          updateData.autoResolved = autoResolved;
        }
      }
      
      await updateDoc(doc(db, POWER_ALERTS_COLLECTION, alertId), updateData);
      console.log('✅ Firebase: Power alert updated:', alertId, status);
    } catch (error) {
      console.error('❌ Firebase: Error updating power alert:', error);
      throw error;
    }
  }

  async checkAndCreatePowerAlert(
    deviceId: string,
    roomId: string,
    roomNumber: string,
    currentPower: number
  ): Promise<void> {
    try {
      // Power thresholds in watts
      const THRESHOLDS = {
        HIGH_POWER: 1200,      // Hair dryer, iron, heater (1200W+)
        OVERLOAD: 2000,        // Dangerous overload (2000W+)
        SUSTAINED_HIGH: 800    // Sustained usage over 800W
      };

      // Device detection based on power consumption patterns
      const detectDevice = (power: number): string | undefined => {
        if (power >= 1500 && power <= 2200) return "Hair Dryer / Iron";
        if (power >= 1000 && power <= 1500) return "Electric Kettle";
        if (power >= 800 && power <= 1200) return "Rice Cooker / Heater";
        if (power >= 500 && power <= 800) return "Desktop Computer";
        return undefined;
      };

      // Check if an active alert already exists for this device
      const existingAlerts = await this.getPowerAlerts({
        deviceId,
        status: 'active',
        limit: 1
      });

      if (existingAlerts.length > 0) {
        // Alert already exists, don't create duplicate
        return;
      }

      // Check thresholds and create alerts
      if (currentPower >= THRESHOLDS.OVERLOAD) {
        await this.createPowerAlert({
          deviceId,
          roomId,
          roomNumber,
          alertType: 'overload',
          powerLevel: currentPower,
          threshold: THRESHOLDS.OVERLOAD,
          detectedDevice: detectDevice(currentPower),
          timestamp: Timestamp.now(),
          status: 'active'
        });
      } else if (currentPower >= THRESHOLDS.HIGH_POWER) {
        await this.createPowerAlert({
          deviceId,
          roomId,
          roomNumber,
          alertType: 'high_power',
          powerLevel: currentPower,
          threshold: THRESHOLDS.HIGH_POWER,
          detectedDevice: detectDevice(currentPower),
          timestamp: Timestamp.now(),
          status: 'active'
        });
      } else if (currentPower >= THRESHOLDS.SUSTAINED_HIGH) {
        // For sustained high usage, we'd need to track duration
        // This is a simplified version
        await this.createPowerAlert({
          deviceId,
          roomId,
          roomNumber,
          alertType: 'sustained_high_usage',
          powerLevel: currentPower,
          threshold: THRESHOLDS.SUSTAINED_HIGH,
          detectedDevice: detectDevice(currentPower),
          timestamp: Timestamp.now(),
          status: 'active'
        });
      }
    } catch (error) {
      console.error('❌ Firebase: Error checking power alert:', error);
    }
  }

  async autoResolvePowerAlerts(deviceId: string, currentPower: number): Promise<void> {
    try {
      // Get active alerts for this device
      const activeAlerts = await this.getPowerAlerts({
        deviceId,
        status: 'active'
      });

      // Auto-resolve alerts if power has dropped below threshold
      for (const alert of activeAlerts) {
        if (currentPower < alert.threshold * 0.8) { // 20% hysteresis
          await this.updatePowerAlertStatus(alert.id, 'resolved', undefined, true);
          console.log('✅ Auto-resolved power alert:', alert.id);
        }
      }
    } catch (error) {
      console.error('❌ Firebase: Error auto-resolving alerts:', error);
    }
  }
}

// Export singleton instance
export const firebaseDeviceAPI = FirebaseDeviceAPI.getInstance();