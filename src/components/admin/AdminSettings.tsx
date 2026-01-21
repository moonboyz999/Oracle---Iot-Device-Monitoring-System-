import React, { useState, useEffect } from 'react';
import { Card } from '../ui/card';
import { Input } from '../ui/input';
import { Button } from '../ui/button';
import { Label } from '../ui/label';
import { Switch } from '../ui/switch';
import { 
  Settings, 
  User, 
  Lock, 
  Globe, 
  Moon, 
  Sun, 
  Bell, 
  Shield, 
  Download,
  Upload,
  Database,
  Wifi,
  Activity
} from 'lucide-react';
import { useApp } from '../../lib/AppContext';
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../ui/select';
import { toast } from 'sonner';
import { firebaseDeviceAPI } from '../../lib/firebaseDeviceAPI';
import { db, getAllUsers, getAllBlocks } from '../../lib/firebase';
import { doc, setDoc, getDoc, collection, getDocs } from 'firebase/firestore';

interface AdminSettingsProps {
  onEditProfile: () => void;
  onChangePassword: () => void;
  onLogout: () => void;
}

export function AdminSettings({ onEditProfile, onChangePassword, onLogout }: AdminSettingsProps) {
  const { t, isDarkMode, toggleDarkMode, language, setLanguage } = useApp();
  
  // Settings state
  const [notifications, setNotifications] = useState(true);
  const [autoBackup, setAutoBackup] = useState(true);
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [dataRetentionPeriod, setDataRetentionPeriod] = useState('12');
  const [maxLoginAttempts, setMaxLoginAttempts] = useState('5');
  const [isLoadingSettings, setIsLoadingSettings] = useState(true);
  const [lastBackupTime, setLastBackupTime] = useState<string>('Never');
  
  // System status state
  const [deviceCount, setDeviceCount] = useState(0);
  const [onlineDevices, setOnlineDevices] = useState(0);
  const [systemStatus, setSystemStatus] = useState<'checking' | 'online' | 'offline'>('checking');

  // Load settings from Firebase
  useEffect(() => {
    const loadSettings = async () => {
      try {
        const settingsDoc = await getDoc(doc(db, 'systemSettings', 'general'));
        if (settingsDoc.exists()) {
          const data = settingsDoc.data();
          setNotifications(data.notifications ?? true);
          setAutoBackup(data.autoBackup ?? true);
          setMaintenanceMode(data.maintenanceMode ?? false);
          setDataRetentionPeriod(data.dataRetentionPeriod ?? '12');
          setMaxLoginAttempts(data.maxLoginAttempts ?? '5');
          if (data.lastBackupTime) {
            setLastBackupTime(new Date(data.lastBackupTime).toLocaleString());
          }
          console.log('✅ Loaded admin settings from Firebase');
        }
      } catch (error) {
        console.error('Error loading settings:', error);
      } finally {
        setIsLoadingSettings(false);
      }
    };
    
    loadSettings();
  }, []);

  // Save settings to Firebase
  const saveSettings = async (updates: any) => {
    try {
      await setDoc(doc(db, 'systemSettings', 'general'), updates, { merge: true });
      console.log('✅ Settings saved to Firebase');
      return true;
    } catch (error) {
      console.error('Error saving settings:', error);
      toast.error('Failed to save settings');
      return false;
    }
  };

  // Load device statistics
  useEffect(() => {
    const loadDeviceStats = async () => {
      try {
        const devices = await firebaseDeviceAPI.getDevices();
        setDeviceCount(devices.length);
        setOnlineDevices(devices.filter(d => d.online).length);
        setSystemStatus('online');
      } catch (error) {
        console.error('Error loading device stats:', error);
        setSystemStatus('offline');
      }
    };
    
    loadDeviceStats();
    
    // Refresh every 30 seconds
    const interval = setInterval(loadDeviceStats, 30000);
    return () => clearInterval(interval);
  }, []);

  const handleLanguageChange = (newLanguage: string) => {
    setLanguage(newLanguage as 'en' | 'ms' | 'zh');
    toast.success(`Language changed to ${newLanguage === 'en' ? 'English' : newLanguage === 'ms' ? 'Bahasa Malaysia' : 'Chinese'}`);
  };

  const handleExportData = async () => {
    try {
      toast.info('Exporting system data...');
      
      // Collect all data
      const users = await getAllUsers();
      const blocks = await getAllBlocks();
      const devices = await firebaseDeviceAPI.getDevices();
      const reports = await firebaseDeviceAPI.getMaintenanceReports();
      const rooms = await firebaseDeviceAPI.getRooms();
      
      // Create export object
      const exportData = {
        exportDate: new Date().toISOString(),
        version: '1.0',
        data: {
          users: users.map(u => ({...u, password: undefined})), // Don't export passwords
          blocks,
          devices,
          maintenanceReports: reports.map(r => ({
            ...r,
            reportedAt: r.reportedAt.toDate().toISOString()
          })),
          rooms
        }
      };
      
      // Download as JSON file
      const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `smart-hostel-backup-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      
      toast.success('System data exported successfully!');
    } catch (error) {
      console.error('Error exporting data:', error);
      toast.error('Failed to export data');
    }
  };

  const handleImportData = () => {
    // Create file input
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'application/json';
    
    input.onchange = async (e: any) => {
      try {
        const file = e.target.files[0];
        if (!file) return;
        
        toast.info('Importing data...');
        
        const text = await file.text();
        const importData = JSON.parse(text);
        
        if (!importData.version || !importData.data) {
          toast.error('Invalid backup file format');
          return;
        }
        
        // Note: Full import would require careful handling of existing data
        // This is a basic implementation
        toast.warning('Import functionality requires manual verification. Data loaded:', {
          description: `${importData.data.users?.length || 0} users, ${importData.data.blocks?.length || 0} blocks found`,
          duration: 5000
        });
        
        console.log('Imported data:', importData);
        
      } catch (error) {
        console.error('Error importing data:', error);
        toast.error('Failed to import data. Check file format.');
      }
    };
    
    input.click();
  };

  const handleBackupData = async () => {
    try {
      toast.info('Creating system backup...');
      
      // Collect all data
      const users = await getAllUsers();
      const blocks = await getAllBlocks();
      const devices = await firebaseDeviceAPI.getDevices();
      const reports = await firebaseDeviceAPI.getMaintenanceReports();
      const rooms = await firebaseDeviceAPI.getRooms();
      
      // Create backup object
      const backupData = {
        timestamp: new Date().toISOString(),
        version: '1.0',
        data: {
          users: users.map(u => ({...u, password: undefined})),
          blocks,
          devices,
          maintenanceReports: reports.map(r => ({
            ...r,
            reportedAt: r.reportedAt.toDate().toISOString()
          })),
          rooms
        }
      };
      
      // Save backup to Firebase
      const backupRef = doc(db, 'systemBackups', `backup_${Date.now()}`);
      await setDoc(backupRef, backupData);
      
      // Update last backup time in settings
      const now = new Date().toISOString();
      await saveSettings({ lastBackupTime: now });
      setLastBackupTime(new Date(now).toLocaleString());
      
      toast.success('System backup created successfully!');
    } catch (error) {
      console.error('Error creating backup:', error);
      toast.error('Failed to create backup');
    }
  };

  const handleRestoreData = async () => {
    try {
      toast.info('Loading available backups...');
      
      // Get list of backups
      const backupsSnapshot = await getDocs(collection(db, 'systemBackups'));
      const backups = backupsSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      
      if (backups.length === 0) {
        toast.warning('No backups found');
        return;
      }
      
      // Show backup list
      toast.info(`Found ${backups.length} backup(s)`, {
        description: 'Restore functionality requires selecting a specific backup. Check console for backup list.',
        duration: 5000
      });
      
      console.log('Available backups:', backups);
      
    } catch (error) {
      console.error('Error loading backups:', error);
      toast.error('Failed to load backups');
    }
  };

  // Handle settings changes with Firebase persistence
  const handleMaintenanceModeChange = async (checked: boolean) => {
    setMaintenanceMode(checked);
    const success = await saveSettings({ maintenanceMode: checked });
    if (success) {
      toast.success(checked ? 'Maintenance mode enabled' : 'Maintenance mode disabled');
    }
  };

  const handleAutoBackupChange = async (checked: boolean) => {
    setAutoBackup(checked);
    const success = await saveSettings({ autoBackup: checked });
    if (success) {
      toast.success(checked ? 'Auto backup enabled' : 'Auto backup disabled');
    }
  };

  const handleNotificationsChange = async (checked: boolean) => {
    setNotifications(checked);
    const success = await saveSettings({ notifications: checked });
    if (success) {
      toast.success(checked ? 'Notifications enabled' : 'Notifications disabled');
    }
  };

  const handleDataRetentionChange = async (value: string) => {
    setDataRetentionPeriod(value);
    const success = await saveSettings({ dataRetentionPeriod: value });
    if (success) {
      toast.success(`Data retention set to ${value} months`);
    }
  };

  const handleMaxLoginAttemptsChange = async (value: string) => {
    setMaxLoginAttempts(value);
    const success = await saveSettings({ maxLoginAttempts: value });
    if (success) {
      toast.success(`Max login attempts set to ${value}`);
    }
  };

  return (
    <div className="space-y-6 pb-24">
      {/* Header */}
      <div className="bg-[#08796B] dark:bg-[#065D52] text-white px-6 py-6 rounded-b-3xl">
        <h1 className="text-2xl mb-1">{t('settings')}</h1>
        <p className="text-white/70 text-sm">System preferences and configuration</p>
      </div>

      {/* Profile Section */}
      <div className="px-6">
        <Card className="p-5 bg-white dark:bg-[#2A2A2A] border-[#E0E0E0] dark:border-gray-700">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 bg-[#08796B]/10 dark:bg-[#08796B]/20 rounded-xl">
              <User className="w-5 h-5 text-[#08796B] dark:text-[#B2DFB8]" />
            </div>
            <h3 className="text-lg text-[#263238] dark:text-white">{t('profileSettings')}</h3>
          </div>
          
          <div className="space-y-3">
            <Button
              onClick={onEditProfile}
              variant="ghost"
              className="w-full justify-start p-3 h-auto"
            >
              <User className="w-4 h-4 mr-3" />
              <div className="text-left">
                <p className="text-sm font-medium">{t('editProfile')}</p>
                <p className="text-xs text-gray-500">Update your personal information</p>
              </div>
            </Button>

            <Button
              onClick={onChangePassword}
              variant="ghost"
              className="w-full justify-start p-3 h-auto"
            >
              <Lock className="w-4 h-4 mr-3" />
              <div className="text-left">
                <p className="text-sm font-medium">{t('changePassword')}</p>
                <p className="text-xs text-gray-500">Update your account password</p>
              </div>
            </Button>
          </div>
        </Card>
      </div>

      {/* Appearance Section */}
      <div className="px-6">
        <Card className="p-5 bg-white dark:bg-[#2A2A2A] border-[#E0E0E0] dark:border-gray-700">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 bg-blue-500/10 dark:bg-blue-500/20 rounded-xl">
              {isDarkMode ? (
                <Moon className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              ) : (
                <Sun className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              )}
            </div>
            <h3 className="text-lg text-[#263238] dark:text-white">Appearance</h3>
          </div>
          
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <Label className="text-sm font-medium">{t('darkMode')}</Label>
                <p className="text-xs text-gray-500">Toggle dark/light theme</p>
              </div>
              <Switch
                checked={isDarkMode}
                onCheckedChange={toggleDarkMode}
              />
            </div>

            <div className="space-y-2">
              <Label className="text-sm font-medium">{t('language')}</Label>
              <Select value={language} onValueChange={handleLanguageChange}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="en">English</SelectItem>
                  <SelectItem value="ms">Bahasa Malaysia</SelectItem>
                  <SelectItem value="zh">中文</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </Card>
      </div>

      {/* Notifications Section */}
      <div className="px-6">
        <Card className="p-5 bg-white dark:bg-[#2A2A2A] border-[#E0E0E0] dark:border-gray-700">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 bg-yellow-500/10 dark:bg-yellow-500/20 rounded-xl">
              <Bell className="w-5 h-5 text-yellow-600 dark:text-yellow-400" />
            </div>
            <h3 className="text-lg text-[#263238] dark:text-white">Notifications</h3>
          </div>
          
          <div className="flex items-center justify-between">
            <div>
              <Label className="text-sm font-medium">System Notifications</Label>
              <p className="text-xs text-gray-500">Receive alerts and system updates</p>
            </div>
            <Switch
              checked={notifications}
              onCheckedChange={handleNotificationsChange}
              disabled={isLoadingSettings}
            />
          </div>
        </Card>
      </div>

      {/* System Configuration */}
      <div className="px-6">
        <Card className="p-5 bg-white dark:bg-[#2A2A2A] border-[#E0E0E0] dark:border-gray-700">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 bg-purple-500/10 dark:bg-purple-500/20 rounded-xl">
              <Settings className="w-5 h-5 text-purple-600 dark:text-purple-400" />
            </div>
            <h3 className="text-lg text-[#263238] dark:text-white">System Configuration</h3>
          </div>
          
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <Label className="text-sm font-medium">Maintenance Mode</Label>
                <p className="text-xs text-gray-500">Enable system maintenance mode</p>
              </div>
              <Switch
                checked={maintenanceMode}
                onCheckedChange={handleMaintenanceModeChange}
                disabled={isLoadingSettings}
              />
            </div>

            <div className="flex items-center justify-between">
              <div>
                <Label className="text-sm font-medium">Auto Backup</Label>
                <p className="text-xs text-gray-500">Automatically backup system data</p>
              </div>
              <Switch
                checked={autoBackup}
                onCheckedChange={handleAutoBackupChange}
                disabled={isLoadingSettings}
              />
            </div>

            <div className="space-y-2">
              <Label className="text-sm font-medium">Data Retention Period (months)</Label>
              <Select value={dataRetentionPeriod} onValueChange={handleDataRetentionChange} disabled={isLoadingSettings}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="6">6 months</SelectItem>
                  <SelectItem value="12">12 months</SelectItem>
                  <SelectItem value="24">24 months</SelectItem>
                  <SelectItem value="36">36 months</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label className="text-sm font-medium">Max Login Attempts</Label>
              <Select value={maxLoginAttempts} onValueChange={handleMaxLoginAttemptsChange} disabled={isLoadingSettings}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="3">3 attempts</SelectItem>
                  <SelectItem value="5">5 attempts</SelectItem>
                  <SelectItem value="10">10 attempts</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </Card>
      </div>

      {/* Data Management */}
      <div className="px-6">
        <Card className="p-5 bg-white dark:bg-[#2A2A2A] border-[#E0E0E0] dark:border-gray-700">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 bg-green-500/10 dark:bg-green-500/20 rounded-xl">
              <Database className="w-5 h-5 text-green-600 dark:text-green-400" />
            </div>
            <h3 className="text-lg text-[#263238] dark:text-white">Data Management</h3>
          </div>
          
          <div className="grid grid-cols-2 gap-3">
            <Button
              onClick={handleExportData}
              variant="outline"
              className="flex items-center gap-2"
            >
              <Download className="w-4 h-4" />
              Export Data
            </Button>

            <Button
              onClick={handleImportData}
              variant="outline"
              className="flex items-center gap-2"
            >
              <Upload className="w-4 h-4" />
              Import Data
            </Button>

            <Button
              onClick={handleBackupData}
              variant="outline"
              className="flex items-center gap-2"
            >
              <Shield className="w-4 h-4" />
              Backup
            </Button>

            <Button
              onClick={handleRestoreData}
              variant="outline"
              className="flex items-center gap-2"
            >
              <Activity className="w-4 h-4" />
              Restore
            </Button>
          </div>
        </Card>
      </div>

      {/* System Status */}
      <div className="px-6">
        <Card className="p-5 bg-white dark:bg-[#2A2A2A] border-[#E0E0E0] dark:border-gray-700">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 bg-cyan-500/10 dark:bg-cyan-500/20 rounded-xl">
              <Wifi className="w-5 h-5 text-cyan-600 dark:text-cyan-400" />
            </div>
            <h3 className="text-lg text-[#263238] dark:text-white">System Status</h3>
          </div>
          
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-sm">Tuya API Status</span>
              <span className={`text-sm ${
                systemStatus === 'checking' ? 'text-yellow-600 dark:text-yellow-400' :
                systemStatus === 'online' ? 'text-green-600 dark:text-green-400' : 
                'text-red-600 dark:text-red-400'
              }`}>
                {systemStatus === 'checking' ? 'Checking...' : systemStatus === 'online' ? 'Connected' : 'Disconnected'}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm">Firebase Database</span>
              <span className="text-sm text-green-600 dark:text-green-400">Connected</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm">Total Devices</span>
              <span className="text-sm text-gray-600 dark:text-gray-400">{deviceCount} {deviceCount === 1 ? 'device' : 'devices'}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm">Online Devices</span>
              <span className="text-sm text-green-600 dark:text-green-400">{onlineDevices} online</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm">Offline Devices</span>
              <span className="text-sm text-orange-600 dark:text-orange-400">{deviceCount - onlineDevices} offline</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm">Last Backup</span>
              <span className="text-sm text-gray-600 dark:text-gray-400">{lastBackupTime}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm">System Version</span>
              <span className="text-sm text-gray-600 dark:text-gray-400">v1.2.3</span>
            </div>
          </div>
        </Card>
      </div>

      {/* Logout Section */}
      <div className="px-6 mb-6">
        <Card className="p-5 bg-white dark:bg-[#2A2A2A] border-[#E0E0E0] dark:border-gray-700">
          <Button
            onClick={onLogout}
            variant="destructive"
            className="w-full bg-red-600 hover:bg-red-700"
          >
            <User className="w-4 h-4 mr-2" />
            {t('logout')}
          </Button>
        </Card>
      </div>
    </div>
  );
}