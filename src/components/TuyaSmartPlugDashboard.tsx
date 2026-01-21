import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

interface DeviceStatus {
  code: string;
  value: any;
}

interface UsageData {
  time: string;
  power: number;
}

interface TuyaSmartPlugDashboardProps {
  deviceId: string;
  isDarkMode?: boolean;
}

export const TuyaSmartPlugDashboard: React.FC<TuyaSmartPlugDashboardProps> = ({ deviceId, isDarkMode = false }) => {
  const [isPowerOn, setIsPowerOn] = useState(false);
  const [currentPower, setCurrentPower] = useState(0);
  const [voltage, setVoltage] = useState(0);
  const [current, setCurrent] = useState(0);
  const [totalEnergy, setTotalEnergy] = useState(0);
  const [usageData, setUsageData] = useState<UsageData[]>([]);
  const [faultCodes, setFaultCodes] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Fetch device status from proxy server
  const fetchDeviceStatus = async () => {
    try {
      setLoading(true);
      
      const response = await fetch(`http://localhost:3001/api/tuya/v1.0/devices/${deviceId}/status`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        }
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ msg: 'Failed to fetch' }));
        throw new Error(`HTTP ${response.status}: ${errorData.msg}`);
      }

      const data = await response.json();
      if (data.success && data.result) {
        const status = data.result;
        const statusMap: { [key: string]: DeviceStatus } = {};
        status.forEach((s: DeviceStatus) => {
          statusMap[s.code] = s;
        });

        // Update state with device data
        setIsPowerOn(statusMap['switch_1']?.value || false);
        setCurrentPower(statusMap['cur_power']?.value || 0);
        setVoltage(statusMap['cur_voltage']?.value || 0);
        setCurrent(statusMap['cur_current']?.value || 0);
        setTotalEnergy(statusMap['add_ele']?.value || 0);

        const rawFault = statusMap['fault']?.value ?? [];
        const parsedFaults: string[] = Array.isArray(rawFault)
          ? rawFault.map(String)
          : typeof rawFault === 'string'
            ? rawFault.split(',').map(f => f.trim()).filter(Boolean)
            : rawFault
            ? [String(rawFault)]
            : [];
        setFaultCodes(parsedFaults);

        // Add to usage history
        const now = new Date();
        const timeStr = `${now.getHours()}:${String(now.getMinutes()).padStart(2, '0')}`;
        setUsageData(prev => [
          ...prev.slice(-23), // Keep last 24 hours
          { time: timeStr, power: (statusMap['cur_power']?.value || 0) / 1000 } // Convert to kW for chart
        ]);

        setError('');
      } else {
        throw new Error(data.msg || 'Unknown error');
      }
    } catch (err) {
      console.error('❌ Error fetching device status:', err);
      setError(err instanceof Error ? err.message : 'Error fetching status');
    } finally {
      setLoading(false);
    }
  };

  // Generate Tuya signature
  const generateTuyaSignature = async (method: string, path: string, body: string = ''): Promise<{ sign: string; t: string }> => {
    const CLIENT_ID = 'qyn73xvjsj8jsg584v37';
    const CLIENT_SECRET = '30bc9fc8ea754661b98754052b4b8a61';
    
    const t = Date.now().toString();
    
    // Create SHA256 hash of body
    const bodyHash = await crypto.subtle.digest(
      'SHA-256',
      new TextEncoder().encode(body || '')
    );
    const bodyHashHex = Array.from(new Uint8Array(bodyHash))
      .map(b => b.toString(16).padStart(2, '0'))
      .join('');
    
    // Create string to sign
    const stringToSign = `${method}\n${bodyHashHex}\n\n${path}`;
    
    // Create sign string: client_id + access_token + t + stringToSign
    const signStr = `${CLIENT_ID}${t}${stringToSign}`;
    
    // Generate HMAC-SHA256
    const key = new TextEncoder().encode(CLIENT_SECRET);
    const hmacData = new TextEncoder().encode(signStr);
    const hmac = await crypto.subtle.sign('HMAC', 
      await crypto.subtle.importKey('raw', key, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']),
      hmacData
    );
    const sign = Array.from(new Uint8Array(hmac))
      .map(b => b.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase();
    
    return { sign, t };
  };

  // Control power using proxy server
  const togglePower = async () => {
    try {
      setLoading(true);
      const newPowerState = !isPowerOn;
      
      const path = `/v1.0/devices/${deviceId}/commands`;
      const body = JSON.stringify({
        commands: [
          {
            code: 'switch_1',
            value: newPowerState
          }
        ]
      });
      
      // Call via proxy server which handles Tuya authentication
      const response = await fetch(`http://localhost:3001/api/tuya${path}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: body
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ msg: 'Unknown error' }));
        throw new Error(`Failed to control device: ${errorData.msg || 'Unknown error'}`);
      }

      const data = await response.json();
      if (data.success) {
        setIsPowerOn(newPowerState);
        console.log(`✅ Device power set to: ${newPowerState}`);
        // Fetch updated status after control
        setTimeout(fetchDeviceStatus, 1500);
      } else {
        throw new Error(data.msg || 'Control command failed');
      }
    } catch (err) {
      console.error('❌ Error toggling power:', err);
      setError(err instanceof Error ? err.message : 'Error toggling power');
    } finally {
      setLoading(false);
    }
  };

  // Poll device status every 10 seconds
  useEffect(() => {
    fetchDeviceStatus();
    const interval = setInterval(fetchDeviceStatus, 10000);
    return () => clearInterval(interval);
  }, [deviceId]);

  return (
    <div className="w-full space-y-4">
      {/* Current Usage */}
      <Card className={isDarkMode ? 'bg-[#2A2A2A] border-gray-700' : 'bg-white'}>
        <CardHeader className="pb-3">
          <CardTitle className={`text-sm font-medium ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>Current Usage</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-baseline justify-between">
            <div>
              <div className={`text-3xl font-bold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>{Math.round(currentPower)}</div>
              <div className={`text-xs ${isDarkMode ? 'text-gray-500' : 'text-gray-500'}`}>W ({(currentPower / 1000).toFixed(2)}kW)</div>
            </div>
            <div className="text-right">
              <div className={`inline-block text-xs px-2 py-1 rounded ${
                isPowerOn 
                  ? 'bg-green-100 text-green-800' 
                  : isDarkMode ? 'bg-gray-700 text-gray-300' : 'bg-gray-100 text-gray-600'
              }`}>
                {isPowerOn ? 'LIVE' : 'OFF'}
              </div>
              <div className={`text-xs mt-1 ${isDarkMode ? 'text-gray-500' : 'text-gray-500'}`}>Last updated: {new Date().toLocaleTimeString()}</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Daily Usage Pattern */}
      <Card className={isDarkMode ? 'bg-[#2A2A2A] border-gray-700' : 'bg-white'}>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className={`text-sm font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Daily Usage Pattern</CardTitle>
            <button className={`text-xs font-medium ${isDarkMode ? 'text-[#08796B]' : 'text-[#08796B]'}`}>Today</button>
          </div>
        </CardHeader>
        <CardContent>
          {usageData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={usageData}>
                <CartesianGrid strokeDasharray="3 3" stroke={isDarkMode ? '#444' : '#e5e7eb'} />
                <XAxis dataKey="time" stroke={isDarkMode ? '#999' : '#9ca3af'} style={{ fontSize: '12px' }} />
                <YAxis stroke={isDarkMode ? '#999' : '#9ca3af'} style={{ fontSize: '12px' }} />
                <Tooltip
                  contentStyle={{ 
                    backgroundColor: isDarkMode ? '#1A1A1A' : '#f3f4f6', 
                    border: `1px solid ${isDarkMode ? '#444' : '#e5e7eb'}`,
                    color: isDarkMode ? '#fff' : '#000'
                  }}
                  formatter={(value) => `${(value as number).toFixed(2)} W`}
                />
                <Line
                  type="monotone"
                  dataKey="power"
                  stroke="#08796B"
                  dot={{ fill: '#08796B', r: 4 }}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className={`h-64 flex items-center justify-center ${isDarkMode ? 'text-gray-500' : 'text-gray-400'}`}>
              No usage data yet
            </div>
          )}
        </CardContent>
      </Card>

      {/* Outlet Status */}
      <Card className={isDarkMode ? 'bg-[#2A2A2A] border-gray-700' : 'bg-white'}>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className={`text-sm font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Outlet Status</CardTitle>
            <button className="text-xs text-white bg-[#08796B] px-3 py-1 rounded hover:bg-[#066B5E]">
              Report Maintenance
            </button>
          </div>
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-4">
          <div className={`p-4 rounded ${isDarkMode ? 'bg-green-900/20' : 'bg-green-50'}`}>
            <div className="flex items-center gap-2 mb-2">
              <div className="w-5 h-5 rounded-full bg-green-500 flex items-center justify-center text-white text-xs">✓</div>
              <span className={`text-xs font-medium ${isDarkMode ? 'text-green-400' : 'text-green-700'}`}>Working</span>
            </div>
            <div className={`text-2xl font-bold ${isDarkMode ? 'text-green-400' : 'text-green-700'}`}>{faultCodes.length === 0 ? 1 : 0}</div>
          </div>
          <div className={`p-4 rounded ${isDarkMode ? 'bg-red-900/20' : 'bg-red-50'}`}>
            <div className="flex items-center gap-2 mb-2">
              <div className="w-5 h-5 rounded-full bg-red-500 flex items-center justify-center text-white text-xs">⚠</div>
              <span className={`text-xs font-medium ${isDarkMode ? 'text-red-400' : 'text-red-700'}`}>Faulty</span>
            </div>
            <div className={`text-2xl font-bold ${isDarkMode ? 'text-red-400' : 'text-red-700'}`}>{faultCodes.length > 0 ? 1 : 0}</div>
            <div className={`mt-2 text-xs ${isDarkMode ? 'text-red-200' : 'text-red-700'}`}>
              {faultCodes.length === 0 ? 'No active fault codes' : faultCodes.join(', ')}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Device Info */}
      <Card className={isDarkMode ? 'bg-[#2A2A2A] border-gray-700' : 'bg-white'}>
        <CardHeader>
          <CardTitle className={`text-sm font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Device Information</CardTitle>
        </CardHeader>
        <CardContent className={`space-y-2 text-sm`}>
          <div className="flex justify-between">
            <span className={isDarkMode ? 'text-gray-400' : 'text-gray-600'}>Voltage:</span>
            <span className={`font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>{voltage / 1000} V</span>
          </div>
          <div className="flex justify-between">
            <span className={isDarkMode ? 'text-gray-400' : 'text-gray-600'}>Current:</span>
            <span className={`font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>{current} A</span>
          </div>
          <div className="flex justify-between">
            <span className={isDarkMode ? 'text-gray-400' : 'text-gray-600'}>Total Energy:</span>
            <span className={`font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>{totalEnergy} kWh</span>
          </div>
        </CardContent>
      </Card>

      {/* Error Display */}
      {error && (
        <div className={`border text-sm p-3 rounded ${
          isDarkMode 
            ? 'bg-red-900/20 border-red-900 text-red-400'
            : 'bg-red-50 border-red-200 text-red-700'
        }`}>
          {error}
        </div>
      )}
    </div>
  );
};

export default TuyaSmartPlugDashboard;
