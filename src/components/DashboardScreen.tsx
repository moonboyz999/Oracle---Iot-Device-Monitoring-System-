import { Bell, TrendingUp, Activity, Plus, X, Trash2 } from "lucide-react";
import { Badge } from "./ui/badge";
import { Card } from "./ui/card";
import { Progress } from "./ui/progress";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "./ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { useApp } from "../lib/AppContext";
import { firebaseDeviceAPI, SmartPlugDevice, Room as FirebaseRoom } from "../lib/firebaseDeviceAPI";
import { assignRoomsToUser, getUserAssignedRooms, getAllBlocks, HostelBlock } from "../lib/firebase";
import { powerMonitoringService } from "../lib/powerMonitoringService";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import logo from "figma:asset/319df5b2d19a5da3f80d1835660cd5b1915402d0.png";

// Use Firebase Room interface instead of local one
type Room = FirebaseRoom;

interface DashboardScreenProps {
  onRoomClick: (roomId: string) => void;
  onAlertClick: () => void;
}



export function DashboardScreen({ onRoomClick, onAlertClick }: DashboardScreenProps) {
  const { t, userRole, userAssignedRooms, user, setUserAssignedRooms } = useApp();
  const [rooms, setRooms] = useState<Room[]>([]);
  const [activeAlerts, setActiveAlerts] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [lastUpdate, setLastUpdate] = useState<Date>(new Date());

  const userDisplayName = user?.displayName || user?.email?.split("@")[0] || t('hostelAdmin');
  const userRoleLabel = userRole ? userRole.charAt(0).toUpperCase() + userRole.slice(1) : t('hostelAdmin');
  
  // Room Management State
  const [showAddRoomModal, setShowAddRoomModal] = useState(false);
  const [availableDevices, setAvailableDevices] = useState<SmartPlugDevice[]>([]);
  const [isLoadingDevices, setIsLoadingDevices] = useState(false);
  const [formRoomNumber, setFormRoomNumber] = useState('');
  const [formSelectedDevice, setFormSelectedDevice] = useState('');
  const [formSelectedBlock, setFormSelectedBlock] = useState('');
  const [isCreatingRoom, setIsCreatingRoom] = useState(false);
  const [availableBlocks, setAvailableBlocks] = useState<HostelBlock[]>([]);
  const [currentBlockRoomCounts, setCurrentBlockRoomCounts] = useState<{[blockId: string]: number}>({});

  // Load real data from smart plugs
  useEffect(() => {
    const loadRoomData = async () => {
      try {
        setIsLoading(true);
        console.log('🔌 Loading Firebase smart plug data...');
        
        // Initialize tester device if needed
        await firebaseDeviceAPI.initializeTesterDevice();
        
        const [persistedRooms, devices, blocks] = await Promise.all([
          firebaseDeviceAPI.getRooms(), // Load persisted rooms from Firebase
          firebaseDeviceAPI.getDevices(), // Load devices from Firebase
          getAllBlocks().catch(error => {
            console.error('❌ Error loading blocks for dashboard:', error);
            return [] as HostelBlock[];
          })
        ]);
        
        // Use only persisted rooms, or create empty array if none exist
        let roomData = persistedRooms;
        
        // Update room statuses with real Tuya device data
        const API_URL = (import.meta.env as any).VITE_API_URL || 'http://localhost:3001';
        const updatedRoomData = await Promise.all(
          roomData.map(async (room) => {
            // Check if room has a Tuya device ID (Room A12 special case or other Tuya devices)
            const isTuyaRoom = room.number === 'A12' || room.number === 'Room A12';
            
            if (isTuyaRoom) {
              try {
                // Fetch device status from Tuya proxy
                const tuyaDeviceId = 'eb5818581c3005c3c25gov'; // Room A12 Tuya device
                const response = await fetch(`${API_URL}/api/tuya/v1.0/devices/${tuyaDeviceId}/status`, {
                  method: 'GET',
                  headers: { 'Content-Type': 'application/json' }
                });
                
                if (response.ok) {
                  const data = await response.json();
                  if (data.success && data.result) {
                    const statusMap: { [key: string]: any } = {};
                    data.result.forEach((s: any) => {
                      statusMap[s.code] = s;
                    });
                    
                    const currentPower = statusMap['cur_power']?.value || 0;
                    console.log(`📊 Room ${room.number} Tuya raw power:`, currentPower, 'W');
                    const currentPowerKW = currentPower / 1000; // Convert to kW
                    console.log(`📊 Room ${room.number} converted:`, currentPowerKW, 'kW');
                    const maxCapacity = 10; // 10 kW max capacity
                    const percentage = Math.min((currentPowerKW / maxCapacity) * 100, 100);
                    
                    // Determine status based on power consumption
                    let status: Room["status"] = "normal";
                    if (currentPower > 5000) { // > 5kW
                      status = "alert";
                    } else if (currentPower > 3000) { // > 3kW
                      status = "warning";
                    }
                    
                    // Get fault codes for warnings
                    const rawFault = statusMap['fault']?.value
                      ?? statusMap['alarms']?.value
                      ?? statusMap['alarm']?.value
                      ?? [];
                    const faultCodes: string[] = Array.isArray(rawFault)
                      ? rawFault.map(String)
                      : typeof rawFault === 'string'
                        ? rawFault.split(',').map(f => f.trim()).filter(Boolean)
                        : rawFault ? [String(rawFault)] : [];
                    
                    const warningCount = faultCodes.length;
                    if (warningCount > 0) {
                      status = "alert"; // Set to alert if there are faults
                    }
                    
                    return {
                      ...room,
                      currentUsage: parseFloat(currentPowerKW.toFixed(2)),
                      percentage: Math.round(percentage),
                      status,
                      warningCount
                    };
                  }
                }
              } catch (error) {
                // Silently handle Tuya fetch errors - proxy server may not be running
                // This is expected behavior when proxy is offline
              }
            }
            
            // Return room with original or Firebase device data
            return room;
          })
        );
        
        roomData = updatedRoomData;
        
        // Filter rooms based on user role and assignments
        if (userRole === 'warden') {
          if (userAssignedRooms && userAssignedRooms.length > 0) {
            // If warden has specific room assignments, only show those
            roomData = updatedRoomData.filter(room => 
              userAssignedRooms.includes(room.number) || userAssignedRooms.includes(room.id)
            );
            console.log('🏠 Filtered rooms for warden:', roomData.length, 'out of', updatedRoomData.length);
            console.log('👤 User assigned rooms:', userAssignedRooms);
          } else {
            // If warden has no specific assignments, show all rooms (they can manage all)
            console.log('🏠 Warden has no specific room assignments, showing all rooms');
            roomData = updatedRoomData;
          }
        } else if (userRole === 'admin' || userRole === 'hr') {
          // Admin and HR can see all rooms
          roomData = updatedRoomData;
          console.log('👑 Admin/HR can see all rooms:', roomData.length);
        }
        
        const alertsCount = 0; // Set alerts to 0 for now, can implement Firebase-based alerts later
        
        setRooms(roomData);
        setActiveAlerts(alertsCount);
        setLastUpdate(new Date());
        
        console.log('✅ Room data loaded and filtered:');
        console.log(`📊 Total rooms from Firebase: ${persistedRooms.length}`);
        console.log(`📊 Filtered rooms for user: ${roomData.length}`);
        console.log(`👤 User role: ${userRole}`);
        console.log(`🏠 User assigned rooms: ${userAssignedRooms ? userAssignedRooms.join(', ') : 'None'}`);
        
        // Start power monitoring for Room A12 (and other Tuya rooms)
        roomData.forEach(room => {
          if (room.number === 'A12' || room.number === 'Room A12') {
            const tuyaDeviceId = 'eb5818581c3005c3c25gov';
            powerMonitoringService.startMonitoring(
              tuyaDeviceId,
              room.id,
              room.number,
              5000 // Check every 5 seconds
            );
            console.log('🔍 Started power monitoring for Room A12');
          }
        });
        
        // Set available devices
        setAvailableDevices(devices);
        
        // Keep only active blocks from Firebase so wardens see the admin-configured list
        const activeBlocks = blocks.filter(block => block.status === 'active');
        setAvailableBlocks(activeBlocks);

        // Calculate current room counts per block using real block IDs when available
        const blockLetterToId = new Map<string, string>();
        activeBlocks.forEach(block => {
          const letter = block.name.trim().split(/\s+/).pop()?.[0]?.toUpperCase();
          if (letter) {
            blockLetterToId.set(letter, block.id);
          }
        });

        const roomCounts: {[blockId: string]: number} = {};
        roomData.forEach(room => {
          const blockLetter = room.number.match(/[A-Z]/)?.[0]?.toUpperCase();
          const resolvedBlockId = room.blockId || (blockLetter ? blockLetterToId.get(blockLetter) : undefined) || 'unassigned';
          roomCounts[resolvedBlockId] = (roomCounts[resolvedBlockId] || 0) + 1;
        });
        setCurrentBlockRoomCounts(roomCounts);
        
        console.log('✅ Firebase smart plug data loaded successfully');
        console.log('📱 Available devices:', devices.length);
        console.log('🏢 Available blocks:', activeBlocks.length);
        console.log('📊 Room counts per block:', roomCounts);
        console.log('🏠 Total rooms from Firebase:', persistedRooms.length);
        console.log('🏠 Filtered rooms for user:', roomData.length);
        console.log('👤 Current user role:', userRole);
        console.log('👤 User assigned rooms:', userAssignedRooms);
      } catch (error) {
        console.error('❌ Error loading Firebase smart plug data:', error);
        console.error('Error details:', error instanceof Error ? error.message : 'Unknown error');
        // Set empty data on error
        setRooms([]);
        setActiveAlerts(0);
        setAvailableDevices([]);
      } finally {
        setIsLoading(false);
      }
    };

    loadRoomData();
    
    // Auto-refresh every 5 seconds for real-time updates
    const interval = setInterval(loadRoomData, 5000);
    
    // Cleanup on unmount
    return () => {
      clearInterval(interval);
      // Stop all power monitoring when component unmounts
      powerMonitoringService.stopAllMonitoring();
    };
  }, [userRole, userAssignedRooms]); // Re-run when user role or assigned rooms change

  const totalUsage = rooms.reduce((sum, room) => sum + room.currentUsage, 0);
  const averageUsage = rooms.length > 0 ? totalUsage / rooms.length : 0;

  // Room Management Functions
  const handleAddRoom = async () => {
    try {
      setIsLoadingDevices(true);
      console.log('🔌 Opening Add Room modal...');
      
      // If devices aren't loaded yet, load them now
      if (availableDevices.length === 0) {
        console.log('📱 Loading devices for room assignment...');
        const devices = await firebaseDeviceAPI.getAvailableDevices();
        console.log('📋 Available devices for assignment:', devices);
        setAvailableDevices(devices);
      }
      
      setShowAddRoomModal(true);
      console.log(`✅ Modal opened with ${availableDevices.length} available devices`);
    } catch (error) {
      console.error('❌ Error loading devices:', error);
      toast.error('Failed to load available devices');
    } finally {
      setIsLoadingDevices(false);
    }
  };

  const handleRemoveRoom = async (roomId: string, roomNumber: string, e: React.MouseEvent) => {
    e.stopPropagation(); // Prevent card click
    
    if (!confirm(`Are you sure you want to remove ${roomNumber}? This will unlink the device and delete all room data.`)) {
      return;
    }
    
    try {
      console.log('🗑️ Removing room:', roomId, roomNumber);
      
      // Delete room from Firebase
      await firebaseDeviceAPI.deleteRoom(roomId);
      
      // If current user is a warden, remove room assignment
      if (userRole === 'warden' && user?.uid && userAssignedRooms) {
        const updatedRooms = userAssignedRooms.filter(r => r !== roomNumber && r !== roomId);
        await assignRoomsToUser(user.uid, updatedRooms);
        setUserAssignedRooms?.(updatedRooms);
      }
      
      // Update local state
      setRooms(rooms.filter(r => r.id !== roomId));
      
      toast.success(`${roomNumber} removed successfully`);
      console.log('✅ Room removed successfully');
    } catch (error) {
      console.error('❌ Error removing room:', error);
      toast.error('Failed to remove room');
    }
  };

  const handleSaveRoom = async () => {
    console.log('🏠 Starting room creation process...');
    
    // Validation
    if (!formRoomNumber.trim()) {
      console.log('❌ Validation failed: Room number is required');
      toast.error('Room number is required');
      return;
    }
    
    if (!formSelectedDevice) {
      console.log('❌ Validation failed: Please select a smart device');
      toast.error('Please select a smart device');
      return;
    }
    
    if (!formSelectedBlock) {
      console.log('❌ Validation failed: Please select a block');
      toast.error('Please select a block');
      return;
    }
    
    // Check block capacity
    const selectedBlock = availableBlocks.find(block => block.id === formSelectedBlock);
    if (selectedBlock) {
      const currentRoomsInBlock = currentBlockRoomCounts[formSelectedBlock] || 0;
      if (currentRoomsInBlock >= selectedBlock.rooms) {
        console.log('❌ Validation failed: Block has reached maximum capacity');
        toast.error(`Block ${selectedBlock.name} has reached its maximum capacity of ${selectedBlock.rooms} rooms`);
        return;
      }
    }
    
    // Check if room number already exists
    if (rooms.some(room => room.number.toLowerCase().includes(formRoomNumber.trim().toLowerCase()))) {
      console.log('❌ Validation failed: Room number already exists');
      toast.error('Room number already exists');
      return;
    }
    
    console.log('✅ Validation passed, form data:', { 
      roomNumber: formRoomNumber.trim(), 
      selectedDevice: formSelectedDevice,
      availableDevicesCount: availableDevices.length 
    });

    try {
      setIsCreatingRoom(true);
      
      // Find the selected device
      const selectedDevice = availableDevices.find(device => device.id === formSelectedDevice);
      if (!selectedDevice) {
        console.error('❌ Selected device not found in available devices list');
        toast.error('Selected device not found');
        return;
      }
      
      console.log('✅ Selected device found:', selectedDevice);

      // Link device to room in Firebase
      const selectedBlock = availableBlocks.find(block => block.id === formSelectedBlock);
      const blockPrefix = selectedBlock?.name.split(' ')[1] || 'A'; // Extract A, B, C, D from "Block A"
      const roomNumber = `Room ${blockPrefix}${formRoomNumber.trim()}`;
      console.log('🏠 Attempting to link device to room:', { deviceId: selectedDevice.id, roomNumber });
      
      const linkSuccess = await firebaseDeviceAPI.linkDeviceToRoom(
        selectedDevice.id, 
        roomNumber,
        `Smart Plug ${roomNumber}`
      );
      
      if (!linkSuccess) {
        console.error('❌ Failed to link device to room');
        toast.error('Failed to link device to room');
        return;
      }
      console.log('✅ Device linked to room successfully');

      // Create new room with clean initial state
      const newRoom: Room = {
        id: `room_${Date.now()}`, // Unique room ID
        number: roomNumber,
        status: "new", // Start with 'new' status
        currentUsage: 0, // Start with zero usage
        percentage: 0, // Start with zero percentage
        detectedDevice: null, // Use null instead of undefined
        warningCount: 0,
        deviceId: selectedDevice.id, // Link to device
        blockId: formSelectedBlock // Add block assignment
      };

      console.log('🏠 Attempting to save room to Firebase:', newRoom);
      // Save room to Firebase for persistence
      try {
        await firebaseDeviceAPI.saveRoomMapping(newRoom);
        console.log('✅ Room saved to Firebase successfully');
        
        // If current user is a warden, auto-assign this room to them
        if (userRole === 'warden' && user?.uid) {
          try {
            const currentAssignedRooms = await getUserAssignedRooms(user.uid);
            const updatedRooms = [...currentAssignedRooms, newRoom.number];
            await assignRoomsToUser(user.uid, updatedRooms);
            console.log('✅ Auto-assigned room to current warden:', newRoom.number);
            
            // Update the user's assigned rooms in the context
            setUserAssignedRooms(updatedRooms);
          } catch (assignError) {
            console.warn('⚠️ Could not auto-assign room to warden:', assignError);
          }
        }
      } catch (saveError) {
        console.error('❌ Error saving room to Firebase:', saveError);
        toast.error('Failed to save room to database');
        return;
      }

      // Add to rooms list
      setRooms(prev => [...prev, newRoom]);
      
      // Update block room count
      setCurrentBlockRoomCounts(prev => ({
        ...prev,
        [formSelectedBlock]: (prev[formSelectedBlock] || 0) + 1
      }));
      
      // Remove device from available devices list
      setAvailableDevices(prev => prev.filter(device => device.id !== selectedDevice.id));
      
      // Reset form and close modal
      resetRoomForm();
      setShowAddRoomModal(false);
      
      console.log('Room added successfully:', newRoom.number);
      toast.success(`${newRoom.number} added successfully!`, {
        description: `Connected to device: ${selectedDevice.name}`,
        duration: 4000
      });
      
    } catch (error) {
      console.error('Error adding room:', error);
      toast.error('Error adding room', {
        description: 'Please try again.',
        duration: 4000
      });
    } finally {
      setIsCreatingRoom(false);
    }
  };

  const resetRoomForm = () => {
    setFormRoomNumber('');
    setFormSelectedDevice('');
    setFormSelectedBlock('');
  };

  const handleCloseRoomModal = () => {
    resetRoomForm();
    setShowAddRoomModal(false);
  };

  const getStatusColor = (status: Room["status"]) => {
    switch (status) {
      case "normal":
        return "bg-[#3B8E3C]";
      case "warning":
        return "bg-[#FD0835]";
      case "alert":
        return "bg-[#E53935]";
      case "new":
        return "bg-[#2196F3]"; // Blue for new rooms
    }
  };

  const getStatusBorderColor = (status: Room["status"]) => {
    switch (status) {
      case "normal":
        return "border-[#B2DFB8]";
      case "warning":
        return "border-[#FDD835]/40";
      case "alert":
        return "border-[#E53935]/40";
      case "new":
        return "border-[#2196F3]/40"; // Blue border for new rooms
    }
  };

  return (
    <div className="min-h-screen bg-background pb-24">
      {/* Header */}
      <div className="bg-primary text-primary-foreground px-6 pt-8 pb-8 rounded-b-[2rem]">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="bg-white rounded-xl p-2 flex-shrink-0">
              <img src={logo} alt="Oracle Logo" className="h-8 w-auto object-contain" />
            </div>
            <div>
              <p className="text-primary-foreground/80 text-sm">{t('welcomeBack')}</p>
              <h1 className="text-2xl">{userDisplayName}</h1>
              <p className="text-primary-foreground/70 text-xs mt-1">{userRoleLabel}</p>
            </div>
          </div>
          <div className="flex items-center space-x-4">
            <button 
              onClick={onAlertClick}
              className="relative p-3 bg-white/20 rounded-2xl hover:bg-white/30 transition-colors"
            >
              <Bell className="w-6 h-6" />
              {activeAlerts > 0 && (
                <span className="absolute -top-1 -right-1 bg-destructive text-destructive-foreground text-xs w-5 h-5 rounded-full flex items-center justify-center">
                  {activeAlerts}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Total Power Usage Card */}
        <Card className="bg-card/95 p-5 border-0 shadow-lg">
          <div className="flex items-start justify-between mb-3">
            <div>
              <p className="text-muted-foreground text-sm mb-1">{t('totalPowerUsage')}</p>
              <div className="flex items-baseline gap-2">
                <h2 className="text-3xl text-card-foreground">{totalUsage.toFixed(1)}</h2>
                <span className="text-muted-foreground">kWh</span>
              </div>
            </div>
            <div className="p-3 bg-secondary/30 rounded-xl">
              <Activity className="w-6 h-6 text-primary" />
            </div>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <TrendingUp className="w-4 h-4 text-[#3B8E3C]" />
            <span className="text-[#3B8E3C]">12% {t('lowerThanYesterday')}</span>
            <span className="text-muted-foreground"></span>
          </div>
        </Card>
      </div>

      {/* Status Overview */}
      <div className="px-6 py-6">
        <div className="grid grid-cols-3 gap-3 mb-6">
          <Card className="p-4 text-center border-[#B2DFB8] bg-card">
            <div className="w-3 h-3 bg-[#3B8E3C] rounded-full mx-auto mb-2" />
            <p className="text-2xl mb-1">{rooms.filter(r => r.status === "normal").length}</p>
            <p className="text-xs text-muted-foreground">{t('normal')}</p>
          </Card>
          <Card className="p-4 text-center border-[#FDD835]/40 bg-card">
            <div className="w-3 h-3 bg-[#FD0835] rounded-full mx-auto mb-2" />
            <p className="text-2xl mb-1">{rooms.filter(r => r.status === "warning").length}</p>
            <p className="text-xs text-muted-foreground">{t('warning')}</p>
          </Card>
          <Card className="p-4 text-center border-[#E53935]/40 bg-card">
            <div className="w-3 h-3 bg-[#E53935] rounded-full mx-auto mb-2" />
            <p className="text-2xl mb-1">{rooms.filter(r => r.status === "alert").length}</p>
            <p className="text-xs text-muted-foreground">{t('alert')}</p>
          </Card>
        </div>

        {/* Room List */}
        <div className="flex items-center justify-between mb-4">
          <h3>{t('roomStatus')}</h3>
          <div className="flex items-center gap-3">
            <Badge variant="secondary" className="bg-secondary/50 text-primary border-secondary">
              {rooms.length} {t('rooms')}
            </Badge>
            <Button
              onClick={handleAddRoom}
              size="sm"
              className="bg-[#08796B] hover:bg-[#065D52] text-white"
              disabled={isLoadingDevices}
            >
              <Plus className="w-4 h-4 mr-2" />
              {isLoadingDevices ? 'Loading...' : 'Add Room'}
            </Button>
          </div>
        </div>

        <div className="space-y-3">
          {rooms.length === 0 && !isLoading ? (
            <div className="text-center py-8">
              <div className="bg-gray-50 rounded-lg p-6">
                <Activity className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                <h3 className="text-lg font-medium text-gray-600 mb-2">No Rooms Found</h3>
                <p className="text-sm text-gray-500 mb-4">
                  No rooms with smart devices have been set up yet.
                </p>
                <Button
                  onClick={handleAddRoom}
                  className="bg-[#08796B] hover:bg-[#065D52] text-white"
                  disabled={isLoadingDevices}
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Add First Room
                </Button>
              </div>
            </div>
          ) : (
            rooms.map((room) => (
              <Card
                key={room.id}
                onClick={() => onRoomClick(room.id)}
                className={`p-4 border-2 ${getStatusBorderColor(room.status)} bg-card cursor-pointer hover:shadow-md transition-shadow`}
              >
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className={`w-3 h-3 ${getStatusColor(room.status)} rounded-full`} />
                  <h4>{t('room')} {room.number.replace('Room ', '')}</h4>
                  {room.warningCount !== undefined && room.warningCount > 0 && (
                    <Badge 
                      variant="outline" 
                      className="bg-[#FD0835]/10 text-[#FD0835] border-[#FD0835]/30 text-xs"
                    >
                      {room.warningCount} {t('warnings')}
                    </Badge>
                  )}
                </div>
                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <p className="text-card-foreground">{room.currentUsage} kWh</p>
                    <p className="text-xs text-muted-foreground">{t('currentUsage')}</p>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="text-red-500 hover:text-red-700 hover:bg-red-50 h-8 w-8"
                    onClick={(e: React.MouseEvent) => handleRemoveRoom(room.id, room.number, e)}
                    title="Remove room"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
              {room.detectedDevice && (
                <div className="mb-3">
                  <Badge variant="destructive" className="bg-[#E53935] text-white">
                    {t('unauthorizedDevice')}: {t(room.detectedDevice as any)}
                  </Badge>
                </div>
              )}
              <Progress value={room.percentage} className="h-2" />
              <p className="text-xs text-muted-foreground mt-2">{room.percentage}% {t('ofCapacity')}</p>
            </Card>
            ))
          )}
        </div>
      </div>

      {/* Add Room Modal */}
      <Dialog open={showAddRoomModal} onOpenChange={handleCloseRoomModal}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Plus className="w-5 h-5 text-[#08796B]" />
              Add New Room
            </DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="roomNumber">Room Number</Label>
              <Input
                id="roomNumber"
                type="text"
                placeholder="Enter room number (e.g., 101, 205)"
                value={formRoomNumber}
                onChange={(e) => setFormRoomNumber(e.target.value)}
                className="bg-gray-50 border-gray-200"
              />
              <p className="text-xs text-gray-500">
                Room number will be prefixed with block letter (e.g., A101 for Block A)
              </p>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="blockSelect">Select Block</Label>
              <Select value={formSelectedBlock} onValueChange={setFormSelectedBlock}>
                <SelectTrigger className="bg-gray-50 border-gray-200">
                  <SelectValue placeholder="Choose a block" />
                </SelectTrigger>
                <SelectContent>
                  {availableBlocks.map((block) => {
                    const currentCount = currentBlockRoomCounts[block.id] || 0;
                    const isAtCapacity = currentCount >= block.rooms;
                    return (
                      <SelectItem 
                        key={block.id} 
                        value={block.id}
                        disabled={isAtCapacity}
                      >
                        <div className="flex items-center justify-between w-full">
                          <span className={`font-medium ${isAtCapacity ? 'text-gray-400' : ''}`}>
                            {block.name}
                          </span>
                          <span className={`text-xs ml-2 ${isAtCapacity ? 'text-red-500' : 'text-gray-500'}`}>
                            {currentCount}/{block.rooms} rooms
                            {isAtCapacity && ' (Full)'}
                          </span>
                        </div>
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
              {formSelectedBlock && (
                <p className="text-xs text-gray-500">
                  {(() => {
                    const selectedBlock = availableBlocks.find(b => b.id === formSelectedBlock);
                    const currentCount = currentBlockRoomCounts[formSelectedBlock] || 0;
                    return `${selectedBlock?.name}: ${currentCount}/${selectedBlock?.rooms} rooms used`;
                  })()}
                </p>
              )}
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="smartDevice">Smart Device</Label>
              <Select value={formSelectedDevice} onValueChange={setFormSelectedDevice}>
                <SelectTrigger className="bg-gray-50 border-gray-200">
                  <SelectValue placeholder="Select a smart device" />
                </SelectTrigger>
                <SelectContent>
                  {availableDevices.length === 0 ? (
                    <SelectItem value="no-devices" disabled>
                      No available devices found
                    </SelectItem>
                  ) : (
                    availableDevices.map((device) => (
                      <SelectItem key={device.id} value={device.id}>
                        <div className="flex items-center justify-between w-full">
                          <div className="flex flex-col">
                            <span className="font-medium">{device.name}</span>
                            <span className="text-xs text-gray-400">{device.id}</span>
                          </div>
                          <div className="flex items-center gap-2 ml-2">
                            <div className={`w-2 h-2 rounded-full ${device.online ? 'bg-green-500' : 'bg-red-500'}`}></div>
                            <span className="text-xs text-gray-500">
                              {device.online ? `${(device.currentPower / 1000).toFixed(1)}kW` : 'Offline'}
                            </span>
                          </div>
                        </div>
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
              
              {/* Device linking help text */}
              {formSelectedDevice && (
                <p className="text-xs text-gray-500">
                  Selected device will be assigned to this room for power monitoring and control
                </p>
              )}
            </div>
          </div>
          
          <div className="flex gap-3">
            <Button 
              variant="outline" 
              onClick={handleCloseRoomModal}
              className="flex-1"
              disabled={isCreatingRoom}
            >
              Cancel
            </Button>
            <Button 
              onClick={handleSaveRoom}
              className="flex-1 bg-[#08796B] hover:bg-[#065D52] text-white"
              disabled={isCreatingRoom || !formRoomNumber.trim() || !formSelectedDevice}
            >
              {isCreatingRoom ? 'Adding...' : 'Add Room'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}