import { ArrowLeft, AlertTriangle, CheckCircle, Clock, Zap } from "lucide-react";
import { Card } from "./ui/card";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { useState, useEffect } from "react";
import { useApp } from "../lib/AppContext";
import { firebaseDeviceAPI, MaintenanceReport, PowerAlert } from "../lib/firebaseDeviceAPI";
import { smartPlugService } from "../lib/tuya/smart-plug-service";
import { Timestamp } from "firebase/firestore";

interface AlertsScreenProps {
  onBack: () => void;
  onRoomClick: (roomId: string) => void;
}

interface Alert {
  id: string;
  roomNumber: string;
  issue: string;
  timestamp: string;
  status: "active" | "resolved";
  severity: "high" | "medium";
  alertType?: "power" | "maintenance" | "fault";
  powerLevel?: number;
  detectedDevice?: string;
}

// Empty initial alerts - ready for real Firebase data integration
const initialAlerts: Alert[] = [];

export function AlertsScreen({ onBack, onRoomClick }: AlertsScreenProps) {
  const { t, isDarkMode, criticalOnly } = useApp();
  const [alerts, setAlerts] = useState<Alert[]>(initialAlerts);
  const [filter, setFilter] = useState<"all" | "active" | "resolved">("all");
  const [isLoading, setIsLoading] = useState(true);

  // Test function to create a sample spike alert
  const createTestSpikeAlert = async () => {
    try {
      console.log('🧪 Creating test spike alert...');
      await firebaseDeviceAPI.createPowerAlert({
        deviceId: 'eb5818581c3005c3c25gov',
        roomId: '12',
        roomNumber: 'A12',
        alertType: 'anomaly',
        powerLevel: 1800,
        threshold: 300,
        detectedDevice: 'Test Hair Dryer',
        timestamp: Timestamp.now(),
        status: 'active'
      });
      console.log('✅ Test spike alert created!');
      // Reload alerts
      loadAlerts();
    } catch (error) {
      console.error('❌ Error creating test alert:', error);
    }
  };

  // Load maintenance reports and convert to alerts
  useEffect(() => {
    loadAlerts();
    
    // Refresh alerts every 5 seconds
    const interval = setInterval(loadAlerts, 5000);
    return () => clearInterval(interval);
  }, []);

  const loadAlerts = async () => {
    try {
      setIsLoading(true);
      console.log('🔔 Loading all alerts...');
        
        // 1. Load Power Alerts from Firebase
        const powerAlerts = await firebaseDeviceAPI.getPowerAlerts({
          limit: 50
        });
        
        console.log('⚡ Loaded power alerts:', powerAlerts.length);
        console.log('⚡ Power alerts data:', powerAlerts);
        
        const convertedPowerAlerts: Alert[] = powerAlerts.map(alert => {
          // Format issue description based on alert type
          let issueDescription = '';
          if (alert.alertType === 'anomaly') {
            // Power spike
            const increase = alert.powerLevel - alert.threshold;
            issueDescription = `⚡ POWER SPIKE: ${alert.powerLevel.toFixed(0)}W (+${increase.toFixed(0)}W spike detected)`;
          } else if (alert.alertType === 'overload') {
            issueDescription = `OVERLOAD: ${alert.powerLevel.toFixed(0)}W (Limit: ${alert.threshold}W)`;
          } else if (alert.alertType === 'sustained_high_usage') {
            issueDescription = `Sustained high usage: ${alert.powerLevel.toFixed(0)}W`;
          } else {
            issueDescription = `${alert.detectedDevice ? alert.detectedDevice + ' - ' : ''}${alert.powerLevel.toFixed(0)}W (Threshold: ${alert.threshold}W)`;
          }
          
          return {
            id: alert.id,
            roomNumber: alert.roomNumber,
            issue: issueDescription,
            timestamp: alert.timestamp?.toDate ? alert.timestamp.toDate().toLocaleString() : new Date().toLocaleString(),
            status: alert.status === 'active' ? 'active' as const : 'resolved' as const,
            severity: alert.alertType === 'overload' || alert.alertType === 'anomaly' ? 'high' as const : 'medium' as const,
            alertType: 'power' as const,
            powerLevel: alert.powerLevel,
            detectedDevice: alert.detectedDevice
          };
        });
        
        // 2. Get maintenance reports that are pending or in-progress
        const reports = await firebaseDeviceAPI.getMaintenanceReports({
          limit: 50
        });
        
        console.log('🔧 Loaded maintenance reports:', reports.length);
        
        // Convert maintenance reports to alerts
        const maintenanceAlerts: Alert[] = reports
          .filter(report => report.status === 'pending' || report.status === 'in-progress')
          .map(report => ({
            id: report.id,
            roomNumber: report.roomNumber,
            issue: `${report.issueType.replace(/_/g, ' ').toUpperCase()}: ${report.description}`,
            timestamp: report.reportedAt.toDate().toLocaleString(),
            status: 'active' as const,
            severity: report.priority === 'high' ? 'high' as const : 'medium' as const,
            alertType: 'maintenance' as const
          }));
        
        // 3. Load Tuya device fault warnings
        const tuyaAlerts: Alert[] = [];
        try {
          console.log('🔌 Checking Tuya devices for faults...');
          
          // Check Room A12's Tuya device
          const API_URL = 'http://localhost:3001';
          const response = await fetch(`${API_URL}/api/tuya/v1.0/devices/eb5818581c3005c3c25gov/status`);
          
          if (response.ok) {
            const data = await response.json();
            if (data.success && data.result) {
              const statusMap: { [key: string]: any } = {};
              data.result.forEach((s: any) => {
                statusMap[s.code] = s;
              });
              
              // Check for fault codes
              const rawFault = statusMap['fault']?.value
                ?? statusMap['alarms']?.value
                ?? statusMap['alarm']?.value
                ?? [];
              
              const faultCodes: string[] = Array.isArray(rawFault)
                ? rawFault.map(String)
                : typeof rawFault === 'string'
                  ? rawFault.split(',').map(f => f.trim()).filter(Boolean)
                  : rawFault ? [String(rawFault)] : [];
              
              if (faultCodes.length > 0) {
                faultCodes.forEach((code, index) => {
                  tuyaAlerts.push({
                    id: `tuya_fault_${Date.now()}_${index}`,
                    roomNumber: 'A12',
                    issue: `DEVICE FAULT: Fault code ${code} detected on smart plug`,
                    timestamp: new Date().toLocaleString(),
                    status: 'active' as const,
                    severity: 'high' as const,
                    alertType: 'fault' as const
                  });
                });
                console.log('⚠️ Found Tuya device faults:', faultCodes);
              } else {
                console.log('✅ No Tuya device faults detected');
              }
            }
          }
        } catch (tuyaError) {
          // Silently handle Tuya fetch errors - proxy server may not be running
        }
        
        // Combine all alerts (power alerts first, then maintenance, then faults)
        const allAlerts = [...convertedPowerAlerts, ...maintenanceAlerts, ...tuyaAlerts];
        setAlerts(allAlerts);
        console.log('✅ Total alerts loaded:', allAlerts.length);
      } catch (error) {
        console.error('❌ Error loading alerts:', error);
        setAlerts([]);
      } finally {
        setIsLoading(false);
      }
  };

  // Filter alerts based on user preferences
  const filteredAlerts = alerts.filter(alert => {
    // Apply status filter (all/active/resolved)
    if (filter !== "all" && alert.status !== filter) {
      return false;
    }
    
    // Apply critical only filter
    if (criticalOnly && alert.severity !== "high") {
      return false;
    }
    
    return true;
  });

  const activeCount = alerts.filter(a => a.status === "active").length;
  const resolvedCount = alerts.filter(a => a.status === "resolved").length;

  const handleResolve = async (alertId: string, alertType?: string) => {
    try {
      // Handle different alert types
      if (alertType === 'power') {
        // Update power alert status in Firebase
        const user = await useApp.getState?.(); // Get current user if available
        await firebaseDeviceAPI.updatePowerAlertStatus(alertId, 'acknowledged', user?.email);
        console.log('✅ Power alert acknowledged:', alertId);
      } else if (alertType === 'maintenance' && !alertId.startsWith('tuya_')) {
        // Update maintenance report status in Firebase
        await firebaseDeviceAPI.updateMaintenanceReportStatus(alertId, 'completed');
        console.log('✅ Maintenance report marked as completed:', alertId);
      }
      
      // Update local state
      setAlerts(alerts.map(alert => 
        alert.id === alertId ? { ...alert, status: "resolved" as const } : alert
      ));
    } catch (error) {
      console.error('❌ Error resolving alert:', error);
      // Still update UI even if Firebase update fails
      setAlerts(alerts.map(alert => 
        alert.id === alertId ? { ...alert, status: "resolved" as const } : alert
      ));
    }
  };

  // Convert room number to room ID - now handles both "A12" and "Room 104" formats
  const getRoomIdFromNumber = async (roomNumber: string): Promise<string> => {
    // For rooms with block prefix like "A12", look up by room number
    try {
      const rooms = await firebaseDeviceAPI.getRooms();
      const room = rooms.find(r => r.number === roomNumber || r.number === `Room ${roomNumber}`);
      if (room) return room.id;
    } catch (error) {
      console.error('Error finding room:', error);
    }
    
    // Fallback: extract number and calculate ID
    const match = roomNumber.match(/\d+/);
    if (!match) return "1";
    const roomNum = parseInt(match[0]);
    return String(roomNum - 100);
  };

  const handleAlertClick = async (alert: Alert) => {
    const roomId = await getRoomIdFromNumber(alert.roomNumber);
    onRoomClick(roomId);
  };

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
            <h1 className="text-2xl">{t('alertsNotifications')}</h1>
            <p className="text-white/80 text-sm">{t('monitorSystemAlerts')}</p>
          </div>
          <button 
            onClick={createTestSpikeAlert}
            className="px-3 py-1 text-xs bg-white/20 hover:bg-white/30 rounded-lg transition-colors"
          >
            Test Alert
          </button>
        </div>

        {/* Alert Summary */}
        <div className="grid grid-cols-2 gap-3">
          <Card className={`p-4 border-0 ${isDarkMode ? 'bg-[#2A2A2A]' : 'bg-white/95'}`}>
            <div className="flex items-center gap-3">
              <div className="p-2 bg-[#E53935]/10 rounded-xl">
                <AlertTriangle className="w-5 h-5 text-[#E53935]" />
              </div>
              <div>
                <p className={`text-2xl ${isDarkMode ? 'text-white' : 'text-[#263238]'}`}>{activeCount}</p>
                <p className={`text-xs ${isDarkMode ? 'text-gray-400' : 'text-[#78909C]'}`}>{t('active')}</p>
              </div>
            </div>
          </Card>
          <Card className={`p-4 border-0 ${isDarkMode ? 'bg-[#2A2A2A]' : 'bg-white/95'}`}>
            <div className="flex items-center gap-3">
              <div className="p-2 bg-[#4CAF50]/20 rounded-xl">
                <CheckCircle className="w-5 h-5 text-[#4CAF50] fill-[#4CAF50]/30" strokeWidth={2.5} />
              </div>
              <div>
                <p className={`text-2xl ${isDarkMode ? 'text-white' : 'text-[#263238]'}`}>{resolvedCount}</p>
                <p className={`text-xs ${isDarkMode ? 'text-gray-400' : 'text-[#78909C]'}`}>{t('resolved')}</p>
              </div>
            </div>
          </Card>
        </div>
      </div>

      <div className="px-6 py-6">
        {/* Filter */}
        <div className="mb-4">
          <Select value={filter} onValueChange={(value) => setFilter(value as typeof filter)}>
            <SelectTrigger className={`${isDarkMode ? 'bg-[#2A2A2A] border-gray-700 text-white' : 'bg-white border-[#E0E0E0]'}`}>
              <SelectValue placeholder="Filter alerts" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t('allAlerts')}</SelectItem>
              <SelectItem value="active">{t('activeOnly')}</SelectItem>
              <SelectItem value="resolved">{t('resolvedOnly')}</SelectItem>
            </SelectContent>
          </Select>
          
          {/* Critical Only Badge */}
          {criticalOnly && (
            <div className={`mt-3 flex items-center gap-2 px-3 py-2 rounded-lg ${
              isDarkMode ? 'bg-[#E53935]/20 border border-[#E53935]/30' : 'bg-[#E53935]/10 border border-[#E53935]/20'
            }`}>
              <AlertTriangle className="w-4 h-4 text-[#E53935]" />
              <span className={`text-sm ${isDarkMode ? 'text-white' : 'text-[#263238]'}`}>
                Showing critical alerts only
              </span>
            </div>
          )}
        </div>

        {/* Alerts List */}
        <div className="space-y-3">
          {filteredAlerts.map((alert) => (
            <Card 
              key={alert.id} 
              onClick={() => handleAlertClick(alert)}
              className={`p-5 cursor-pointer transition-all hover:shadow-md hover:scale-[1.01] ${
                isDarkMode ? 'bg-[#2A2A2A]' : 'bg-white'
              } ${
                alert.status === "active" 
                  ? alert.severity === "high" 
                    ? "border-[#E53935]/30" 
                    : "border-[#FD0835]/30"
                  : "border-[#B2DFB8]"
              }`}
            >
              <div className="flex items-start gap-3 mb-3">
                {alert.alertType === 'power' ? (
                  <div className={`p-1.5 rounded-lg flex-shrink-0 mt-0.5 ${
                    alert.severity === "high" ? "bg-[#E53935]/20" : "bg-[#FD0835]/20"
                  }`}>
                    <Zap className={`w-4 h-4 ${
                      alert.severity === "high" ? "text-[#E53935]" : "text-[#FD0835]"
                    }`} fill="currentColor" />
                  </div>
                ) : alert.status === "active" ? (
                  <AlertTriangle className={`w-5 h-5 flex-shrink-0 mt-0.5 ${
                    alert.severity === "high" ? "text-[#E53935]" : "text-[#FD0835]"
                  }`} />
                ) : (
                  <CheckCircle className="w-5 h-5 flex-shrink-0 mt-0.5 text-[#3B8E3C]" />
                )}
                <div className="flex-1">
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div>
                      <h4 className={isDarkMode ? 'text-white' : 'text-[#263238]'}>{alert.roomNumber}</h4>
                      {alert.detectedDevice && (
                        <p className={`text-xs mt-0.5 ${isDarkMode ? 'text-gray-500' : 'text-[#90A4AE]'}`}>
                          {alert.detectedDevice}
                        </p>
                      )}
                    </div>
                    <Badge 
                      className={`${
                        alert.status === "active"
                          ? alert.severity === "high"
                            ? "bg-[#E53935]/10 text-[#E53935] border-[#E53935]/30"
                            : "bg-[#FD0835]/10 text-[#FD0835] border-[#FD0835]/30"
                          : "bg-[#B2DFB8]/50 text-[#3B8E3C] border-[#B2DFB8]"
                      }`}
                      variant="outline"
                    >
                      {alert.status === "active" ? t('active') : t('resolved')}
                    </Badge>
                  </div>
                  <p className={`text-sm mb-3 ${isDarkMode ? 'text-gray-400' : 'text-[#78909C]'}`}>{alert.issue}</p>
                  <div className={`flex items-center gap-2 text-xs mb-4 ${isDarkMode ? 'text-gray-400' : 'text-[#78909C]'}`}>
                    <Clock className="w-3 h-3" />
                    <span>{alert.timestamp}</span>
                  </div>
                  {alert.status === "active" && (
                    <Button 
                      size="sm" 
                      variant="outline"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleResolve(alert.id, alert.alertType);
                      }}
                      className="border-[#08796B] text-[#08796B] hover:bg-[#B2DFB8]/30"
                    >
                      {alert.alertType === 'power' ? 'Acknowledge' : t('markAsResolved')}
                    </Button>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>

        {filteredAlerts.length === 0 && (
          <Card className={`p-8 text-center ${isDarkMode ? 'bg-[#2A2A2A]' : 'bg-white'}`}>
            <CheckCircle className={`w-12 h-12 mx-auto mb-3 ${isDarkMode ? 'text-gray-600' : 'text-[#E0E0E0]'}`} />
            <p className={isDarkMode ? 'text-gray-400' : 'text-[#78909C]'}>{t('noAlertsToDisplay')}</p>
          </Card>
        )}
      </div>
    </div>
  );
}
