// Power Monitoring Service - Real-time power threshold detection
import { firebaseDeviceAPI } from './firebaseDeviceAPI';

export class PowerMonitoringService {
  private static instance: PowerMonitoringService;
  private monitoringIntervals: Map<string, NodeJS.Timeout> = new Map();
  private readonly API_URL = 'http://localhost:3001';
  
  static getInstance(): PowerMonitoringService {
    if (!PowerMonitoringService.instance) {
      PowerMonitoringService.instance = new PowerMonitoringService();
    }
    return PowerMonitoringService.instance;
  }

  /**
   * Start monitoring a device for power threshold violations
   * @param deviceId Tuya device ID
   * @param roomId Firebase room ID
   * @param roomNumber Room number for display
   * @param intervalMs Monitoring interval in milliseconds (default: 30 seconds)
   */
  startMonitoring(
    deviceId: string,
    roomId: string,
    roomNumber: string,
    intervalMs: number = 5000
  ): void {
    // Stop existing monitoring if any
    this.stopMonitoring(deviceId);

    console.log(`🔍 Starting power monitoring for device ${deviceId} (Room ${roomNumber})`);

    // Immediate check
    this.checkDevicePower(deviceId, roomId, roomNumber);

    // Set up interval monitoring
    const interval = setInterval(() => {
      this.checkDevicePower(deviceId, roomId, roomNumber);
    }, intervalMs);

    this.monitoringIntervals.set(deviceId, interval);
  }

  /**
   * Stop monitoring a specific device
   */
  stopMonitoring(deviceId: string): void {
    const interval = this.monitoringIntervals.get(deviceId);
    if (interval) {
      clearInterval(interval);
      this.monitoringIntervals.delete(deviceId);
      console.log(`🛑 Stopped power monitoring for device ${deviceId}`);
    }
  }

  /**
   * Stop all monitoring
   */
  stopAllMonitoring(): void {
    this.monitoringIntervals.forEach((interval, deviceId) => {
      clearInterval(interval);
      console.log(`🛑 Stopped power monitoring for device ${deviceId}`);
    });
    this.monitoringIntervals.clear();
  }

  /**
   * Check device power and create alerts if thresholds exceeded
   */
  private async checkDevicePower(
    deviceId: string,
    roomId: string,
    roomNumber: string
  ): Promise<void> {
    try {
      // Fetch current device status from Tuya API
      const response = await fetch(
        `${this.API_URL}/api/tuya/v1.0/devices/${deviceId}/status`,
        {
          method: 'GET',
          headers: { 'Content-Type': 'application/json' }
        }
      );

      if (!response.ok) {
        console.error(`❌ Failed to fetch device status for ${deviceId}`);
        return;
      }

      const data = await response.json();
      if (!data.success || !data.result) {
        console.error(`❌ Invalid response for device ${deviceId}`);
        return;
      }

      // Parse status data
      const statusMap: { [key: string]: any } = {};
      data.result.forEach((s: any) => {
        statusMap[s.code] = s;
      });

      const currentPower = statusMap['cur_power']?.value || 0;
      const powerState = statusMap['switch']?.value || false;

      console.log(`📊 Power check - Room ${roomNumber}: ${currentPower}W (${powerState ? 'ON' : 'OFF'})`);

      // Only monitor if device is ON
      if (powerState) {
        // Check for threshold violations and create alerts
        await firebaseDeviceAPI.checkAndCreatePowerAlert(
          deviceId,
          roomId,
          roomNumber,
          currentPower
        );

        // Auto-resolve alerts if power has dropped
        await firebaseDeviceAPI.autoResolvePowerAlerts(deviceId, currentPower);
      } else {
        // Device is OFF, auto-resolve any active alerts
        await firebaseDeviceAPI.autoResolvePowerAlerts(deviceId, 0);
      }
    } catch (error) {
      console.error(`❌ Error checking power for device ${deviceId}:`, error);
    }
  }

  /**
   * Get monitoring status
   */
  isMonitoring(deviceId: string): boolean {
    return this.monitoringIntervals.has(deviceId);
  }

  /**
   * Get all monitored devices
   */
  getMonitoredDevices(): string[] {
    return Array.from(this.monitoringIntervals.keys());
  }
}

// Export singleton instance
export const powerMonitoringService = PowerMonitoringService.getInstance();
