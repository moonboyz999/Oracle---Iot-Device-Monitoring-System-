import { ArrowLeft, Calendar, AlertTriangle, CheckCircle, Power, Wrench, Zap, Clock } from "lucide-react";
import { Card } from "./ui/card";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { Switch } from "./ui/switch";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { useState, useEffect } from "react";
import { useApp } from "../lib/AppContext";
import { firebaseDeviceAPI, SmartPlugDevice, Room, PowerReading } from "../lib/firebaseDeviceAPI";
import { smartPlugService, DeviceConfig } from "../lib/tuya/smart-plug-service";
import { TuyaSmartPlugDashboard } from "./TuyaSmartPlugDashboard";
import { Timestamp } from "firebase/firestore";
import { toast } from "sonner";
import { NotificationHelper } from "../lib/notificationHelper";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "./ui/dialog";
import { Label } from "./ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./ui/select";
import { Textarea } from "./ui/textarea";

interface RoomDetailsScreenProps {
  roomId: string;
  onBack: () => void;
}

// Empty data arrays - ready for real Firebase data integration
const outlets: { id: number; number: string; status: "working" | "faulty" }[] = [];
const warningHistory: {
  id: string;
  date: string;
  type: string;
  details: string;
  severity: "high" | "medium" | "low";
}[] = [];
const recentEvents: {
  id: string;
  timestamp: string;
  event: string;
  status: "alert" | "warning" | "normal";
  usage: number;
}[] = [];

export function RoomDetailsScreen({ roomId, onBack }: RoomDetailsScreenProps) {
  const { t, isDarkMode, user } = useApp();
  const [isPowerOn, setIsPowerOn] = useState(true);
  const [isMaintenanceDialogOpen, setIsMaintenanceDialogOpen] = useState(false);
  const [showFullActivityLog, setShowFullActivityLog] = useState(false);
  const [issueType, setIssueType] = useState("");
  const [priority, setPriority] = useState("");
  const [description, setDescription] = useState("");
  
  // Real data state
  const [roomData, setRoomData] = useState<Room | null>(null);
  const [deviceData, setDeviceData] = useState<SmartPlugDevice | null>(null);
  const [powerHistory, setPowerHistory] = useState<PowerReading[]>([]);
  const [usageData, setUsageData] = useState<{time: string, usage: number}[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Tuya smart plug state
  const [deviceConfig, setDeviceConfig] = useState<DeviceConfig | null>(null);
  const [tuyaDevices, setTuyaDevices] = useState<DeviceConfig[]>([]);
  const [tuyaWarnings, setTuyaWarnings] = useState<{
    id: string;
    date: string;
    type: string;
    details: string;
    severity: "high" | "medium" | "low";
  }[]>([]);
  const [tuyaEvents, setTuyaEvents] = useState<{
    id: string;
    timestamp: string;
    event: string;
    status: "alert" | "warning" | "normal";
    usage: number;
  }[]>([]);
  const [lastPowerEventTime, setLastPowerEventTime] = useState<number>(0);
  const [eventsLoaded, setEventsLoaded] = useState(false);
  
  // Real-time Tuya power readings
  const [tuyaPower, setTuyaPower] = useState(0);
  const [tuyaVoltage, setTuyaVoltage] = useState(0);
  const [tuyaCurrent, setTuyaCurrent] = useState(0);
  const [tuyaEnergy, setTuyaEnergy] = useState(0);
  const [lastPowerReading, setLastPowerReading] = useState(0);
  
  // Load real room and device data
  useEffect(() => {
    const loadRoomData = async () => {
      try {
        setIsLoading(true);
        setError(null);
        console.log('🏠 Loading room details for:', roomId);
        
        // Get room info
        const rooms = await firebaseDeviceAPI.getRooms();
        const room = rooms.find(r => r.id === roomId);
        
        if (!room) {
          console.error('❌ Room not found:', roomId);
          setError('Room not found');
          return;
        }
        
        setRoomData(room);
        console.log('✅ Room data loaded:', room);
        
        // Load saved activity events from localStorage
        if (!eventsLoaded) {
          try {
            const savedEvents = localStorage.getItem(`room_${roomId}_events`);
            if (savedEvents) {
              const parsedEvents = JSON.parse(savedEvents);
              setTuyaEvents(parsedEvents);
              console.log('✅ Loaded', parsedEvents.length, 'saved events from localStorage');
            }
            setEventsLoaded(true);
          } catch (error) {
            console.warn('⚠️ Could not load saved events:', error);
          }
        }
        
        // Special handling for Room A12 - hardcode Tuya device for testing
        if (room.number === 'A12' || room.number === 'Room A12') {
          const testDeviceConfig: DeviceConfig = {
            id: 'device_A12_smartplug',
            name: 'Room A12 Smart Plug',
            roomId: roomId,
            tuyaDeviceId: 'eb5818581c3005c3c25gov',
            isActive: true,
            lastUpdated: Timestamp.now(),
            powerState: false,
            isOnline: true
          };
          setDeviceConfig(testDeviceConfig);
          setIsPowerOn(false);
          console.log('✅ Room A12 Tuya device configured:', testDeviceConfig);
          
          // Generate sample usage data for Room A12
          const currentTime = new Date();
          const sampleUsageData = [];
          for (let i = 23; i >= 0; i--) {
            const time = new Date(currentTime);
            time.setHours(time.getHours() - i);
            sampleUsageData.push({
              time: time.toLocaleTimeString('en-US', { 
                hour: '2-digit', 
                minute: '2-digit',
                hour12: false 
              }),
              usage: Math.random() * 2 + 0.5 // Random usage between 0.5-2.5 kW
            });
          }
          setUsageData(sampleUsageData);
          console.log('✅ Sample usage data generated for Room A12:', sampleUsageData.length, 'data points');
        } else {
          // Get Tuya smart plug devices for this room
          const roomDevices = smartPlugService.getRoomDevices(roomId);
          setTuyaDevices(roomDevices);
          
          if (roomDevices.length > 0) {
            // Use the first device for this demo
            const primaryDevice = roomDevices[0];
            setDeviceConfig(primaryDevice);
            setIsPowerOn(primaryDevice.powerState);
            
            console.log('✅ Tuya device found for room:', primaryDevice);
            
            // Get device status from Tuya service
            const deviceStatus = await smartPlugService.getDeviceStatus(primaryDevice.id);
            if (deviceStatus) {
              setDeviceConfig(deviceStatus);
              setIsPowerOn(deviceStatus.powerState);
              console.log('✅ Tuya device status loaded:', deviceStatus);
            }
            
            // Create sample usage data based on device state
            const currentTime = new Date();
            const sampleUsageData = [];
            for (let i = 23; i >= 0; i--) {
              const time = new Date(currentTime);
              time.setHours(time.getHours() - i);
              sampleUsageData.push({
                time: time.toLocaleTimeString('en-US', { 
                  hour: '2-digit', 
                  minute: '2-digit',
                  hour12: false 
                }),
                usage: deviceStatus?.powerState ? Math.random() * 3 + 1 : Math.random() * 0.5
              });
            }
            setUsageData(sampleUsageData);
            
          } else if (room.deviceId) {
            // Fallback to Firebase device API if no Tuya device found
            const device = await firebaseDeviceAPI.getDeviceInfo(room.deviceId);
            if (device) {
              setDeviceData(device);
              setIsPowerOn(device.powerState);
              console.log('✅ Firebase device data loaded:', device);
              
              // Get power history - skip for now due to missing Firestore index
              try {
                const history = await firebaseDeviceAPI.getPowerHistory(room.deviceId);
                setPowerHistory(history);
                
                // Convert power history to chart data
                const chartData = history.map(reading => ({
                  time: new Date(reading.timestamp).toLocaleTimeString('en-US', { 
                    hour: '2-digit', 
                    minute: '2-digit',
                    hour12: false 
                  }),
                  usage: Number((reading.power / 1000).toFixed(1)) // Convert to kW
                }));
                
                // Add current data point if we have device data
                if (device.currentPower !== undefined) {
                  chartData.push({
                    time: new Date().toLocaleTimeString('en-US', { 
                      hour: '2-digit', 
                      minute: '2-digit',
                      hour12: false 
                    }),
                    usage: Number((device.currentPower / 1000).toFixed(1))
                  });
                }
                
                setUsageData(chartData);
                console.log('✅ Usage data prepared:', chartData);
              } catch (historyError) {
                console.warn('⚠️ Could not load power history (Firestore index may be missing):', historyError);
                // Continue anyway without history
                setPowerHistory([]);
                setUsageData([]);
              }
            } else {
              console.log('ℹ️ No Firebase device found for device ID:', room.deviceId);
              setDeviceData(null);
              setUsageData([]);
            }
          } else {
            console.log('ℹ️ No device linked to this room');
            setDeviceData(null);
            setUsageData([]);
          }
        }
      } catch (error) {
        console.error('❌ Error loading room data:', error);
        setError('Failed to load room data');
      } finally {
        setIsLoading(false);
      }
    };

    loadRoomData();
    
    // Set up periodic refresh for Tuya devices
    const refreshInterval = setInterval(async () => {
      if (deviceConfig) {
        try {
          const updatedStatus = await smartPlugService.getDeviceStatus(deviceConfig.id);
          if (updatedStatus) {
            setDeviceConfig(updatedStatus);
            setIsPowerOn(updatedStatus.powerState);
            console.log('🔄 Tuya device status refreshed:', updatedStatus);
          }
        } catch (error) {
          console.error('❌ Error refreshing Tuya device status:', error);
        }
      }
    }, 5000); // Refresh every 5 seconds
    
    return () => {
      clearInterval(refreshInterval);
      console.log('🛑 Room details cleanup completed');
    };
  }, [roomId, deviceConfig?.id]);

  // Save events to localStorage whenever they change
  useEffect(() => {
    if (eventsLoaded && tuyaEvents.length > 0) {
      try {
        localStorage.setItem(`room_${roomId}_events`, JSON.stringify(tuyaEvents));
        console.log('💾 Saved', tuyaEvents.length, 'events to localStorage');
      } catch (error) {
        console.warn('⚠️ Could not save events to localStorage:', error);
      }
    }
  }, [tuyaEvents, roomId, eventsLoaded]);

  const handleSubmitMaintenance = async () => {
    if (!issueType || !priority || !description.trim()) {
      toast.error('Please fill in all fields');
      return;
    }

    if (!roomData || !user) {
      toast.error('Unable to submit report');
      return;
    }

    try {
      const reportData = {
        roomId: roomData.id,
        roomNumber: roomData.number,
        issueType,
        priority: priority as "low" | "medium" | "high",
        description: description.trim(),
        reportedBy: user.displayName || user.email?.split('@')[0] || 'Unknown',
        reportedByEmail: user.email || '',
        reportedAt: Timestamp.now(),
        status: 'pending' as const
      };

      await firebaseDeviceAPI.createMaintenanceReport(reportData);
      
      NotificationHelper.success(
        `✅ Maintenance report submitted successfully! Admin team has been notified about the ${issueType.replace(/_/g, ' ')} issue in ${roomData.number}.`,
        {
          duration: 5000,
          style: {
            background: isDarkMode ? '#2A2A2A' : '#fff',
            color: isDarkMode ? '#fff' : '#263238',
            border: '1px solid #08796B'
          }
        }
      );
      setIsMaintenanceDialogOpen(false);
      setIssueType("");
      setPriority("");
      setDescription("");
      
      console.log('✅ Maintenance report submitted:', reportData);
    } catch (error) {
      console.error('❌ Error submitting maintenance report:', error);
      NotificationHelper.error('Failed to submit report. Please try again.');
    }
  };

  // Handle fault codes from Tuya dashboard
  const handleFaultCodesChange = (faultCodes: string[]) => {
    if (faultCodes.length > 0) {
      const newWarnings = faultCodes.map((code, index) => ({
        id: `fault_${Date.now()}_${index}`,
        date: new Date().toISOString(),
        type: 'Outlet Fault',
        details: `Fault code detected: ${code}`,
        severity: 'high' as const
      }));
      setTuyaWarnings(prev => [...newWarnings, ...prev].slice(0, 10));
      
      // Add to recent events
      const newEvents = faultCodes.map((code, index) => ({
        id: `fault_event_${Date.now()}_${index}`,
        timestamp: new Date().toISOString(),
        event: `Fault detected: ${code}`,
        status: 'alert' as const,
        usage: 0
      }));
      setTuyaEvents(prev => [...newEvents, ...prev].slice(0, 10));
    }
  };

  // Handle device updates from Tuya dashboard
  const handleDeviceUpdate = (data: { power: number; voltage: number; current: number; energy: number }) => {
    const now = Date.now();
    const oneHour = 60 * 60 * 1000; // 1 hour in milliseconds
    
    // Detect power spike
    if (lastPowerReading > 0) {
      const powerDelta = data.power - lastPowerReading;
      const percentChange = Math.abs((powerDelta / lastPowerReading) * 100);
      
      // Spike detection: >1000W increase or >50% increase
      if (powerDelta > 1000 || (percentChange > 50 && powerDelta > 500)) {
        const severity = data.power > 5000 ? 'high' : data.power > 3000 ? 'medium' : 'low';
        
        // Add spike warning immediately (not throttled)
        setTuyaWarnings((prev) => [
          {
            timestamp: new Date().toISOString(),
            type: 'Power Spike',
            severity: severity as 'low' | 'medium' | 'high',
            description: `Sudden power increase: ${(data.power / 1000).toFixed(1)}kW (+${(powerDelta / 1000).toFixed(1)}kW, +${percentChange.toFixed(0)}%)`,

          },
          ...prev.slice(0, 9), // Keep last 10 warnings
        ]);

        // Also add spike event immediately
        const spikeEvent = {
          id: `spike_${now}`,
          timestamp: new Date().toISOString(),
          event: `⚡ Power Spike: ${(data.power / 1000).toFixed(1)}kW (+${(powerDelta / 1000).toFixed(1)}kW)`,

          status: 'alert' as const,
          usage: data.power / 1000
        };
        setTuyaEvents(prev => [spikeEvent, ...prev].slice(0, 10));
        
        // Save spike alert to Firebase for AlertsScreen
        if (roomData && deviceConfig) {
          console.log('🚨 Saving spike alert to Firebase:', {
            room: roomData.number,
            power: data.power,
            increase: powerDelta,
            device: deviceConfig.deviceId
          });
          
          firebaseDeviceAPI.createPowerAlert({
            deviceId: deviceConfig.deviceId,
            roomId: roomData.id,
            roomNumber: roomData.number,
            alertType: 'anomaly',
            powerLevel: data.power,
            threshold: lastPowerReading,
            detectedDevice: roomData.detectedDevice || 'Unknown Device',
            timestamp: Timestamp.now(),
            status: 'active'
          }).then(alertId => {
            console.log('✅ Spike alert saved to Firebase with ID:', alertId);
          }).catch(err => {
            console.error('❌ Failed to save spike alert to Firebase:', err);
          });
        } else {
          console.warn('⚠️ Cannot save spike alert - missing data:', {
            hasRoomData: !!roomData,
            hasDeviceConfig: !!deviceConfig
          });
        }
      }
      // Check for sustained high power
      else if (data.power > 5000 && lastPowerReading > 5000) {
        setTuyaWarnings((prev) => {
          // Only add if not already warned in last 5 minutes
          const fiveMinutes = 5 * 60 * 1000;
          const recentHighPowerWarning = prev.find(
            w => w.type === 'High Power' && 
            Date.now() - new Date(w.timestamp).getTime() < fiveMinutes
          );
          
          if (!recentHighPowerWarning) {
            return [
              {
                timestamp: new Date().toISOString(),
                type: 'High Power',
                severity: 'high',
                description: `Sustained high power: ${(data.power / 1000).toFixed(1)}kW`,

              },
              ...prev.slice(0, 9),
            ];
          }
          return prev;
        });
      }
    }
    
    // Update real-time power readings
    setTuyaPower(data.power);
    setTuyaVoltage(data.voltage);
    setTuyaCurrent(data.current);
    setTuyaEnergy(data.energy);
    setLastPowerReading(data.power);
    
    // Only add regular power reading event once per hour
    if (now - lastPowerEventTime >= oneHour) {
      const event = {
        id: `power_${now}`,
        timestamp: new Date().toISOString(),
        event: `Power reading: ${(data.power / 1000).toFixed(1)}kW`,

        status: data.power > 5000 ? 'alert' as const : data.power > 3000 ? 'warning' as const : 'normal' as const,
        usage: data.power / 1000
      };
      setTuyaEvents(prev => [event, ...prev].slice(0, 10));
      setLastPowerEventTime(now);
    }
  };

  // Handle power control
  const handlePowerToggle = async (newPowerState: boolean) => {
    // For Room A12, call Tuya API directly
    if (deviceConfig && (deviceConfig.tuyaDeviceId === 'eb5818581c3005c3c25gov')) {
      try {
        console.log(`🔌 Toggling Tuya device power for ${deviceConfig.tuyaDeviceId}:`, newPowerState);
        
        // Call Tuya Cloud API directly to control device
        const path = `/v1.0/devices/${deviceConfig.tuyaDeviceId}/commands`;
        const body = JSON.stringify({
          commands: [
            {
              code: 'switch_1',
              value: newPowerState
            }
          ]
        });
        
        // Since we're in React, we'll use the proxy or make a simple request
        const API_URL = (import.meta.env as any).VITE_API_URL || 'http://localhost:3001';
        const response = await fetch(`${API_URL}/api/tuya${path}`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: body
        });

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({ msg: 'Unknown error' }));
          if (response.status === 0 || !response.status) {
            throw new Error('Proxy server not available. Please start the proxy server with: cd proxy-server && npm start');
          }
          throw new Error(`HTTP ${response.status}: ${errorData.msg}`);
        }

        const data = await response.json();
        if (data.success) {
          setIsPowerOn(newPowerState);
          setDeviceConfig(prev => prev ? { ...prev, powerState: newPowerState } : null);
          toast.success(`Smart plug ${newPowerState ? 'turned on' : 'turned off'}`);
          console.log('✅ Smart plug controlled successfully:', newPowerState);
        } else {
          throw new Error(data.msg || 'Control command failed');
        }
      } catch (error) {
        console.error('❌ Error controlling Tuya device power:', error);
        const errorMsg = error instanceof Error ? error.message : 'Error controlling smart plug';
        toast.error(errorMsg);
        if (errorMsg.includes('Proxy server not available')) {
          console.log('💡 Tip: Start the proxy server in a separate terminal:');
          console.log('   cd proxy-server');
          console.log('   npm start');
        }
      }
    } else if (deviceConfig) {
      // For other Tuya devices, use the smart plug service
      try {
        console.log(`🔌 Toggling Tuya device power for ${deviceConfig.id}:`, newPowerState);
        const success = await smartPlugService.controlDevice(deviceConfig.id, newPowerState);
        
        if (success) {
          setIsPowerOn(newPowerState);
          setDeviceConfig(prev => prev ? { ...prev, powerState: newPowerState } : null);
          toast.success(`Smart plug ${newPowerState ? 'turned on' : 'turned off'}`);
        } else {
          toast.error('Failed to control smart plug');
        }
      } catch (error) {
        console.error('❌ Error controlling Tuya device power:', error);
        toast.error('Error controlling smart plug');
      }
    } else if (deviceData && roomData?.deviceId) {
      // Fallback to Firebase device control
      try {
        console.log(`🔌 Toggling Firebase device power for ${roomData.deviceId}:`, newPowerState);
        const success = await firebaseDeviceAPI.controlDevice(roomData.deviceId, newPowerState);
        
        if (success) {
          setIsPowerOn(newPowerState);
          setDeviceData(prev => prev ? { ...prev, powerState: newPowerState } : null);
          toast.success(`Device ${newPowerState ? 'turned on' : 'turned off'}`);
        } else {
          toast.error('Failed to control device power');
        }
      } catch (error) {
        console.error('❌ Error controlling Firebase device power:', error);
        toast.error('Error controlling device power');
      }
    } else {
      toast.error('No device found to control');
    }
  };

  const getOutletStatusText = (status: string) => {
    switch (status) {
      case "working":
        return t('outletWorking');
      case "faulty":
        return t('outletFaulty');
      case "maintenance":
        return t('underMaintenance');
      default:
        return status;
    }
  };

  // Error state
  if (error) {
    return (
      <div className={`min-h-screen ${isDarkMode ? 'bg-[#1A1A1A] text-white' : 'bg-[#F8F9FA] text-[#263238]'}`}>
        <div className="p-6">
          <button 
            onClick={onBack}
            className="mb-4 p-2 hover:bg-gray-100 rounded-xl transition-colors"
          >
            <ArrowLeft className="w-5 h-5 text-[#08796B]" />
          </button>
          
          <div className="text-center py-8">
            <AlertTriangle className="w-16 h-16 text-red-500 mx-auto mb-4" />
            <h2 className="text-xl font-semibold mb-2">Error Loading Room</h2>
            <p className="text-gray-600 mb-4">{error}</p>
            <Button onClick={() => window.location.reload()} className="bg-[#08796B] hover:bg-[#066B5E]">
              Reload Page
            </Button>
          </div>
        </div>
      </div>
    );
  }
  
  // Loading state
  if (isLoading) {
    return (
      <div className={`min-h-screen ${isDarkMode ? 'bg-[#1A1A1A] text-white' : 'bg-[#F8F9FA] text-[#263238]'}`}>
        <div className="p-6">
          <button 
            onClick={onBack}
            className="mb-4 p-2 hover:bg-gray-100 rounded-xl transition-colors"
          >
            <ArrowLeft className="w-5 h-5 text-[#08796B]" />
          </button>
          
          <div className="text-center py-8">
            <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-[#08796B] mx-auto mb-4"></div>
            <h2 className="text-xl font-semibold mb-2">Loading Room Details</h2>
            <p className="text-gray-600">Please wait while we fetch the room information...</p>
          </div>
        </div>
      </div>
    );
  }

  // Full Activity Log Screen
  if (showFullActivityLog) {
    return (
      <div className={`min-h-screen ${isDarkMode ? 'bg-[#1A1A1A]' : 'bg-[#FAFAFA]'}`}>
        {/* Header */}
        <div className="bg-[#08796B] text-white px-6 pt-8 pb-6 rounded-b-[2rem]">
          <div className="flex items-center gap-4 mb-4">
            <button 
              onClick={() => setShowFullActivityLog(false)}
              className="p-2 hover:bg-white/20 rounded-xl transition-colors"
            >
              <ArrowLeft className="w-6 h-6" />
            </button>
            <div className="flex-1">
              <h1 className="text-2xl">Activity Log</h1>
              <p className="text-white/80 text-sm">{roomData?.number} - All Events</p>
            </div>
          </div>
        </div>

        {/* Activity List */}
        <div className="px-6 py-6">
          <div className="space-y-3">
            {tuyaEvents.length === 0 ? (
              <Card className={`p-6 text-center ${
                isDarkMode ? 'bg-[#2A2A2A]' : 'bg-white'
              }`}>
                <Clock className={`w-10 h-10 mx-auto mb-3 ${
                  isDarkMode ? 'text-gray-600' : 'text-[#E0E0E0]'
                }`} />
                <p className={`text-sm mb-1 ${isDarkMode ? 'text-white' : 'text-[#263238]'}`}>
                  No Activity Recorded
                </p>
                <p className={`text-xs ${isDarkMode ? 'text-gray-400' : 'text-[#78909C]'}`}>
                  Events will appear here once monitoring begins
                </p>
              </Card>
            ) : (
              tuyaEvents.map((event) => (
                <Card key={event.id} className={`p-4 ${
                  isDarkMode ? 'bg-[#2A2A2A]' : 'bg-white'
                } ${
                  event.status === 'alert' ? 'border-[#E53935]/30' : 
                  event.status === 'warning' ? 'border-[#FD0835]/30' : 
                  'border-[#B2DFB8]'
                }`}>
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-start gap-3 flex-1">
                      {event.status === 'alert' ? (
                        <AlertTriangle className="w-4 h-4 text-[#E53935] mt-0.5 flex-shrink-0" />
                      ) : event.status === 'warning' ? (
                        <AlertTriangle className="w-4 h-4 text-[#FD0835] mt-0.5 flex-shrink-0" />
                      ) : (
                        <CheckCircle className="w-4 h-4 text-[#3B8E3C] mt-0.5 flex-shrink-0" />
                      )}
                      <div className="flex-1">
                        <p className={`text-sm mb-1 ${
                          isDarkMode ? 'text-white' : 'text-[#263238]'
                        }`}>
                          {event.event}
                        </p>
                        <p className={`text-xs ${isDarkMode ? 'text-gray-400' : 'text-[#78909C]'}`}>
                          {event.timestamp}
                        </p>
                      </div>
                    </div>
                    <p className={`text-sm ${isDarkMode ? 'text-white' : 'text-[#263238]'}`}>
                      {event.usage} kWh
                    </p>
                  </div>
                </Card>
              ))
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen pb-24 ${isDarkMode ? 'bg-[#1A1A1A]' : 'bg-[#FAFAFA]'}`}>
      {/* Header */}
      <div className="bg-[#08796B] text-white px-6 pt-8 pb-6 rounded-b-[2rem]">
        <div className="flex items-center gap-4 mb-4">
          <button 
            onClick={onBack}
            className="p-2 hover:bg-white/20 rounded-xl transition-colors"
          >
            <ArrowLeft className="w-6 h-6" />
          </button>
          <div className="flex-1">
            <h1 className="text-2xl">{roomData?.number || 'Loading...'}</h1>
            <p className="text-white/80 text-sm">Real-time monitoring</p>
          </div>
        </div>

        {/* Current Status - Real-time Power Usage */}
        <Card className="bg-white/95 p-5 border-0 shadow-lg">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <h3 className="text-[#263238] font-medium">Current Power Usage</h3>
              {(deviceConfig?.isOnline || deviceData?.online) && (
                <div className="flex items-center gap-1">
                  <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                  <span className="text-xs text-green-600 font-medium">LIVE</span>
                </div>
              )}
            </div>
            <span className={`text-xs px-3 py-1 rounded border-0 text-white ${
              tuyaPower > 5000 ? 'bg-[#E53935]' : 
              tuyaPower > 3000 ? 'bg-[#FD0835]' : 
              'bg-[#3B8E3C]'
            }`}>
              {tuyaPower > 5000 ? 'High' : tuyaPower > 3000 ? 'Moderate' : 'Normal'}
            </span>
          </div>
          
          <div className="flex items-center gap-4">
            <div className={`p-4 rounded-xl ${
              tuyaPower > 5000 ? 'bg-[#E53935]/10' : 
              tuyaPower > 3000 ? 'bg-[#FD0835]/10' : 
              'bg-[#3B8E3C]/10'
            }`}>
              <Zap className={`w-8 h-8 ${
                tuyaPower > 5000 ? 'text-[#E53935]' : 
                tuyaPower > 3000 ? 'text-[#FD0835]' : 
                'text-[#3B8E3C]'
              }`} />
            </div>
            
            <div className="flex-1">
              <div className="flex items-baseline gap-2">
                <span className="text-4xl font-bold text-[#263238]">
                  {(tuyaPower / 1000).toFixed(1)}
                </span>
                <span className="text-lg text-[#78909C]">kW</span>
              </div>
              <p className="text-sm mt-1 text-[#78909C]">
                Real-time power consumption
              </p>
            </div>
          </div>

          <div className="mt-4 pt-4 border-t border-gray-200">
            <div className="grid grid-cols-3 gap-4 text-center">
              <div>
                <p className="text-xs mb-1 text-[#78909C]">
                  Voltage
                </p>
                <p className="text-lg font-semibold text-[#263238]">
                  {(tuyaVoltage / 10).toFixed(1)}V
                </p>
              </div>
              <div>
                <p className="text-xs mb-1 text-[#78909C]">
                  Current
                </p>
                <p className="text-lg font-semibold text-[#263238]">
                  {(tuyaCurrent / 1000).toFixed(2)}A
                </p>
              </div>
              <div>
                <p className="text-xs mb-1 text-[#78909C]">
                  Total Energy
                </p>
                <p className="text-lg font-semibold text-[#263238]">
                  {(tuyaEnergy / 100).toFixed(2)}kWh
                </p>
              </div>
            </div>
          </div>
        </Card>

        {/* Power Control */}
        <Card 
          className={`p-4 border-0 shadow-lg mt-4 cursor-pointer transition-all hover:shadow-xl ${
            isDarkMode ? 'bg-[#2A2A2A] hover:bg-[#333333]' : 'bg-white/95 hover:bg-white'
          } ${!(deviceConfig?.isOnline || deviceData?.online) || isLoading ? 'opacity-50 cursor-not-allowed' : ''}`}
          onClick={() => {
            if ((deviceConfig?.isOnline || deviceData?.online) && !isLoading) {
              handlePowerToggle(!isPowerOn);
            }
          }}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className={`p-3 rounded-xl ${
                isPowerOn 
                  ? 'bg-[#08796B]/10' 
                  : isDarkMode ? 'bg-gray-700' : 'bg-gray-100'
              }`}>
                <Power className={`w-6 h-6 ${
                  isPowerOn ? 'text-[#08796B]' : isDarkMode ? 'text-gray-400' : 'text-gray-500'
                }`} />
              </div>
              <div>
                <h3 className={isDarkMode ? 'text-white' : 'text-[#263238]'}>
                  {t('powerControl')}
                </h3>
                <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-[#78909C]'}`}>
                  {(deviceConfig?.isOnline || deviceData?.online) ? t('roomPowerStatus') : 'Device offline'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className={`text-sm ${
                isPowerOn && (deviceConfig?.isOnline || deviceData?.online)
                  ? 'text-[#08796B]' 
                  : isDarkMode ? 'text-gray-400' : 'text-[#78909C]'
              }`}>
                {(deviceConfig?.isOnline || deviceData?.online) ? (isPowerOn ? t('powerOn') : t('powerOff')) : 'Offline'}
              </span>
              <Switch 
                checked={isPowerOn && (deviceConfig?.isOnline || deviceData?.online)}
                onCheckedChange={(checked: boolean) => {
                  handlePowerToggle(checked);
                }}
                disabled={!(deviceConfig?.isOnline || deviceData?.online) || isLoading}
                className="data-[state=checked]:bg-[#08796B]"
                onClick={(e: React.MouseEvent) => e.stopPropagation()}
              />
            </div>
          </div>
        </Card>
      </div>

      <div className="px-6 py-6 space-y-6">
        {/* Tuya Smart Plug Dashboard */}
        {deviceConfig && (
          <TuyaSmartPlugDashboard 
            deviceId={deviceConfig.tuyaDeviceId || deviceConfig.id}
            isDarkMode={isDarkMode}
            onPowerStateChange={(powerState) => setIsPowerOn(powerState)}
            onFaultCodesChange={handleFaultCodesChange}
            onDeviceUpdate={handleDeviceUpdate}
            onReportMaintenance={() => setIsMaintenanceDialogOpen(true)}
          />
        )}

        {/* Usage Graph */}
        <Card className={`p-5 ${isDarkMode ? 'bg-[#2A2A2A]' : 'bg-white'}`}>
          <div className="flex items-center justify-between mb-4">
            <h3 className={isDarkMode ? 'text-white' : 'text-[#263238]'}>{t('dailyUsagePattern')}</h3>
            <button className="flex items-center gap-2 text-sm text-[#08796B]">
              <Calendar className="w-4 h-4" />
              {t('today')}
            </button>
          </div>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={usageData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E0E0E0" />
              <XAxis 
                dataKey="time" 
                tick={{ fontSize: 12 }}
                stroke="#78909C"
              />
              <YAxis 
                tick={{ fontSize: 12 }}
                stroke="#78909C"
                label={{ value: 'kWh', angle: -90, position: 'insideLeft', style: { fontSize: 12 } }}
              />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: 'white', 
                  border: '1px solid #E0E0E0',
                  borderRadius: '8px',
                  fontSize: '14px'
                }}
              />
              <Line 
                type="monotone" 
                dataKey="usage" 
                stroke="#08796B" 
                strokeWidth={3}
                dot={{ fill: '#08796B', r: 4 }}
                activeDot={{ r: 6 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </Card>

        {/* Alert Info */}
        {/* No illegal appliance alerts - removed for simplification */}

        {/* Warning History Card */}
        <Card className={`p-5 ${isDarkMode ? 'bg-[#2A2A2A]' : 'bg-white'}`}>
          <div className="flex items-center justify-between mb-4">
            <h3 className={isDarkMode ? 'text-white' : 'text-[#263238]'}>{t('warningHistory')}</h3>
            <Badge className="bg-[#FD0835] text-white border-0">
              {tuyaWarnings.length} {t('totalWarnings')}
            </Badge>
          </div>

          {/* Warning Summary */}
          <div className="grid grid-cols-3 gap-3 mb-4">
            <div className={`p-3 rounded-xl text-center ${
              isDarkMode ? 'bg-[#1A1A1A]' : 'bg-[#F5F5F5]'
            }`}>
              <p className={`text-2xl mb-1 ${isDarkMode ? 'text-white' : 'text-[#263238]'}`}>
                {tuyaWarnings.length}
              </p>
              <p className={`text-xs ${isDarkMode ? 'text-gray-400' : 'text-[#78909C]'}`}>
                {t('totalWarnings')}
              </p>
            </div>

            <div className={`p-3 rounded-xl text-center ${
              isDarkMode ? 'bg-[#1A1A1A]' : 'bg-[#F5F5F5]'
            }`}>
              <p className={`text-2xl mb-1 ${isDarkMode ? 'text-white' : 'text-[#263238]'}`}>
                {tuyaWarnings.filter(w => {
                  const warningDate = new Date(w.date);
                  const monthAgo = new Date();
                  monthAgo.setMonth(monthAgo.getMonth() - 1);
                  return warningDate >= monthAgo;
                }).length}
              </p>
              <p className={`text-xs ${isDarkMode ? 'text-gray-400' : 'text-[#78909C]'}`}>
                {t('thisMonth')}
              </p>
            </div>

            <div className={`p-3 rounded-xl text-center ${
              isDarkMode ? 'bg-[#1A1A1A]' : 'bg-[#F5F5F5]'
            }`}>
              <p className={`text-2xl mb-1 ${isDarkMode ? 'text-white' : 'text-[#263238]'}`}>
                {tuyaWarnings.filter(w => {
                  const warningDate = new Date(w.date);
                  const weekAgo = new Date();
                  weekAgo.setDate(weekAgo.getDate() - 7);
                  return warningDate >= weekAgo;
                }).length}
              </p>
              <p className={`text-xs ${isDarkMode ? 'text-gray-400' : 'text-[#78909C]'}`}>
                {t('thisWeek')}
              </p>
            </div>
          </div>

          {/* Warning List */}
          <div className="space-y-3">
            {tuyaWarnings.length === 0 ? (
              <div className={`p-6 rounded-xl text-center ${
                isDarkMode ? 'bg-[#1A1A1A]' : 'bg-[#F5F5F5]'
              }`}>
                <CheckCircle className={`w-10 h-10 mx-auto mb-3 ${
                  isDarkMode ? 'text-gray-600' : 'text-[#E0E0E0]'
                }`} />
                <p className={`text-sm mb-1 ${isDarkMode ? 'text-white' : 'text-[#263238]'}`}>
                  No Warnings Recorded
                </p>
                <p className={`text-xs ${isDarkMode ? 'text-gray-400' : 'text-[#78909C]'}`}>
                  All systems operating normally
                </p>
              </div>
            ) : (
              tuyaWarnings.slice(0, 5).map((warning) => {
                const getSeverityColor = (severity: string) => {
                  switch (severity) {
                    case 'high':
                      return 'bg-[#E53935]';
                    case 'medium':
                      return 'bg-[#FD0835]';
                    case 'low':
                      return 'bg-[#FDD835]';
                    default:
                      return 'bg-gray-400';
                  }
                };

                return (
                  <div
                    key={warning.id}
                    className={`p-4 rounded-xl border ${
                      isDarkMode ? 'bg-[#1A1A1A] border-[#3A3A3A]' : 'bg-[#F5F5F5] border-[#E0E0E0]'
                    }`}
                  >
                    <div className="flex items-start gap-3 mb-2">
                      <div className={`p-2 rounded-lg ${getSeverityColor(warning.severity)}/10`}>
                        <AlertTriangle className={`w-4 h-4 ${getSeverityColor(warning.severity).replace('bg-', 'text-')}`} />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-start justify-between mb-1">
                          <p className={`${isDarkMode ? 'text-white' : 'text-[#263238]'}`}>
                            {t(warning.type as any)}
                          </p>
                          <Badge 
                            className={`${getSeverityColor(warning.severity)} text-white border-0 text-xs`}
                          >
                            {t(warning.severity as any)}
                          </Badge>
                        </div>
                        <p className={`text-sm mb-2 ${isDarkMode ? 'text-gray-400' : 'text-[#78909C]'}`}>
                          {warning.details}
                        </p>
                        <p className={`text-xs ${isDarkMode ? 'text-gray-500' : 'text-[#90A4AE]'}`}>
                          {warning.date}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {tuyaWarnings.length > 5 && (
            <Button 
              variant="ghost" 
              size="sm" 
              className="w-full mt-4 text-[#08796B]"
            >
              {t('viewDetails')} ({tuyaWarnings.length - 5} more)
            </Button>
          )}
        </Card>

        {/* Recent Events */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h3 className={isDarkMode ? 'text-white' : 'text-[#263238]'}>{t('recentActivity')}</h3>
            <Button 
              variant="ghost" 
              size="sm" 
              className="text-[#08796B]"
              onClick={() => setShowFullActivityLog(true)}
            >
              {t('viewFullLog')}
            </Button>
          </div>

          <div className="space-y-3">
            {tuyaEvents.length === 0 ? (
              <Card className={`p-6 text-center ${
                isDarkMode ? 'bg-[#2A2A2A]' : 'bg-white'
              }`}>
                <Clock className={`w-10 h-10 mx-auto mb-3 ${
                  isDarkMode ? 'text-gray-600' : 'text-[#E0E0E0]'
                }`} />
                <p className={`text-sm mb-1 ${isDarkMode ? 'text-white' : 'text-[#263238]'}`}>
                  No Recent Activity
                </p>
                <p className={`text-xs ${isDarkMode ? 'text-gray-400' : 'text-[#78909C]'}`}>
                  Events will appear here once monitoring begins
                </p>
              </Card>
            ) : (
              tuyaEvents.slice(0, 5).map((event) => (
                <Card key={event.id} className={`p-4 ${
                  isDarkMode ? 'bg-[#2A2A2A]' : 'bg-white'
                } ${
                  event.status === 'alert' ? 'border-[#E53935]/30' : 
                  event.status === 'warning' ? 'border-[#FD0835]/30' : 
                  'border-[#B2DFB8]'
                }`}>
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-start gap-3 flex-1">
                      {event.status === 'alert' ? (
                        <AlertTriangle className="w-4 h-4 text-[#E53935] mt-0.5 flex-shrink-0" />
                      ) : event.status === 'warning' ? (
                        <AlertTriangle className="w-4 h-4 text-[#FD0835] mt-0.5 flex-shrink-0" />
                      ) : (
                        <CheckCircle className="w-4 h-4 text-[#3B8E3C] mt-0.5 flex-shrink-0" />
                      )}
                      <div className="flex-1">
                        <p className={`text-sm mb-1 ${
                          isDarkMode ? 'text-white' : 'text-[#263238]'
                        }`}>
                          {event.event}
                        </p>
                        <p className={`text-xs ${isDarkMode ? 'text-gray-400' : 'text-[#78909C]'}`}>{event.timestamp}</p>
                      </div>
                    </div>
                    <p className={`text-sm ${isDarkMode ? 'text-white' : 'text-[#263238]'}`}>{event.usage} kWh</p>
                  </div>
                </Card>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Maintenance Report Dialog */}
      <Dialog open={isMaintenanceDialogOpen} onOpenChange={setIsMaintenanceDialogOpen}>
        <DialogContent className={isDarkMode ? 'bg-[#2A2A2A] text-white' : 'bg-white'}>
          <DialogHeader>
            <DialogTitle className={isDarkMode ? 'text-white' : 'text-[#263238]'}>
              Report Maintenance Issue
            </DialogTitle>
            <DialogDescription className={isDarkMode ? 'text-gray-400' : 'text-[#78909C]'}>
              Submit a maintenance report for {roomData?.number}. The admin team will be notified.
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            {/* Issue Type */}
            <div className="space-y-2">
              <Label htmlFor="issueType" className={isDarkMode ? 'text-white' : 'text-[#263238]'}>
                Issue Type
              </Label>
              <Select value={issueType} onValueChange={setIssueType}>
                <SelectTrigger 
                  id="issueType"
                  className={isDarkMode ? 'bg-[#1A1A1A] border-gray-700 text-white' : 'bg-white'}
                >
                  <SelectValue placeholder="Select issue type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="outlet_fault">Outlet Fault</SelectItem>
                  <SelectItem value="power_issue">Power Issue</SelectItem>
                  <SelectItem value="device_malfunction">Device Malfunction</SelectItem>
                  <SelectItem value="safety_concern">Safety Concern</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Priority */}
            <div className="space-y-2">
              <Label htmlFor="priority" className={isDarkMode ? 'text-white' : 'text-[#263238]'}>
                Priority
              </Label>
              <Select value={priority} onValueChange={setPriority}>
                <SelectTrigger 
                  id="priority"
                  className={isDarkMode ? 'bg-[#1A1A1A] border-gray-700 text-white' : 'bg-white'}
                >
                  <SelectValue placeholder="Select priority level" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Low - Can wait</SelectItem>
                  <SelectItem value="medium">Medium - Address soon</SelectItem>
                  <SelectItem value="high">High - Urgent</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Description */}
            <div className="space-y-2">
              <Label htmlFor="description" className={isDarkMode ? 'text-white' : 'text-[#263238]'}>
                Description
              </Label>
              <Textarea
                id="description"
                placeholder="Describe the issue in detail..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className={isDarkMode ? 'bg-[#1A1A1A] border-gray-700 text-white' : 'bg-white'}
                rows={4}
              />
            </div>
          </div>

          <div className="flex gap-3">
            <Button
              variant="outline"
              onClick={() => setIsMaintenanceDialogOpen(false)}
              className="flex-1"
            >
              Cancel
            </Button>
            <Button
              onClick={handleSubmitMaintenance}
              className="flex-1 bg-[#08796B] hover:bg-[#066B5E] text-white"
              disabled={!issueType || !priority || !description.trim()}
            >
              Submit Report
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}