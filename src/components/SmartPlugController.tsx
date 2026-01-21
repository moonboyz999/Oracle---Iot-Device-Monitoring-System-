import React, { useState } from 'react';
import { Button } from './ui/button';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Power, PowerOff, Loader2 } from 'lucide-react';

const SmartPlugController = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [plugStatus, setPlugStatus] = useState(null); // null, true (on), false (off)
  const [lastAction, setLastAction] = useState('');

  const deviceId = 'a39f41794792bf9fc11hews';
  const firebaseUrl = 'https://us-central1-oracle-8eebf.cloudfunctions.net/controlTuyaDevice';

  const controlPlug = async (turnOn) => {
    setIsLoading(true);
    setLastAction(turnOn ? 'Turning ON...' : 'Turning OFF...');

    try {
      const response = await fetch(firebaseUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: 'control',
          deviceId: deviceId,
          command: {
            code: 'switch_1',
            value: turnOn
          }
        })
      });

      const result = await response.json();
      
      if (result.success) {
        setPlugStatus(turnOn);
        setLastAction(turnOn ? '✅ Turned ON successfully!' : '✅ Turned OFF successfully!');
      } else {
        setLastAction(`❌ Failed: ${result.msg || 'Unknown error'}`);
      }
    } catch (error) {
      console.error('Control error:', error);
      setLastAction(`❌ Error: ${error.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  const getDeviceStatus = async () => {
    setIsLoading(true);
    setLastAction('Getting status...');

    try {
      const response = await fetch(firebaseUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: 'status',
          deviceId: deviceId
        })
      });
      
      const result = await response.json();
      
      if (result.success && result.result) {
        const switchStatus = result.result.find(item => item.code === 'switch_1');
        if (switchStatus) {
          setPlugStatus(switchStatus.value);
          setLastAction(`📊 Status: ${switchStatus.value ? 'ON' : 'OFF'}`);
        }
      } else {
        setLastAction(`❌ Status check failed: ${result.msg || 'Unknown error'}`);
      }
    } catch (error) {
      console.error('Status error:', error);
      setLastAction(`❌ Error: ${error.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card className="w-full max-w-md mx-auto">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Power className="h-5 w-5" />
          Smart Plug Controller
        </CardTitle>
        <p className="text-sm text-gray-600">Device: Tester ({deviceId})</p>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Status Display */}
        <div className="text-center p-4 rounded-lg bg-gray-50">
          <div className="text-2xl font-bold mb-2">
            {plugStatus === null ? '❓ Unknown' : plugStatus ? '🟢 ON' : '🔴 OFF'}
          </div>
          <p className="text-sm text-gray-600">{lastAction || 'Ready to control'}</p>
        </div>

        {/* Control Buttons */}
        <div className="grid grid-cols-2 gap-3">
          <Button
            onClick={() => controlPlug(true)}
            disabled={isLoading}
            className="bg-green-600 hover:bg-green-700"
          >
            {isLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Power className="h-4 w-4" />
            )}
            Turn ON
          </Button>

          <Button
            onClick={() => controlPlug(false)}
            disabled={isLoading}
            variant="destructive"
          >
            {isLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <PowerOff className="h-4 w-4" />
            )}
            Turn OFF
          </Button>
        </div>

        {/* Status Check Button */}
        <Button
          onClick={getDeviceStatus}
          disabled={isLoading}
          variant="outline"
          className="w-full"
        >
          {isLoading ? (
            <Loader2 className="h-4 w-4 animate-spin mr-2" />
          ) : null}
          Check Status
        </Button>

        {/* Instructions */}
        <div className="text-xs text-gray-500 mt-4 p-3 bg-blue-50 rounded">
          <p><strong>Instructions:</strong></p>
          <p>• Using Firebase Cloud Functions for device control</p>
          <p>• Ensure your smart plug is powered and connected</p>
          <p>• Click "Check Status" to see current state</p>
        </div>
      </CardContent>
    </Card>
  );
};

export default SmartPlugController;