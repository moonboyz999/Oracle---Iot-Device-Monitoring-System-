import React, { useState } from 'react';
import { Button } from './ui/button';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Power, Loader2, CheckCircle, XCircle } from 'lucide-react';

const SmartPlugTest = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [response, setResponse] = useState<any>(null);
  const [error, setError] = useState<string>('');

  const deviceId = 'a39f41794792bf9fc11hews';
  const firebaseUrl = 'https://asia-southeast1-oracle-8eebf.cloudfunctions.net/controlTuyaDevice';

  const testConnection = async () => {
    setIsLoading(true);
    setResponse(null);
    setError('');

    try {
      const response = await fetch(firebaseUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: 'get_device_info',
          deviceId: deviceId
        })
      });

      const data = await response.json();
      setResponse(data);
      
      if (!data.success) {
        setError(data.msg || 'Unknown error');
      }
    } catch (err: any) {
      setError(err.message);
      setResponse(null);
    } finally {
      setIsLoading(false);
    }
  };

  const turnOn = async () => {
    setIsLoading(true);
    setResponse(null);
    setError('');

    try {
      const response = await fetch(firebaseUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: 'control_power',
          deviceId: deviceId,
          value: true
        })
      });

      const data = await response.json();
      setResponse(data);
      
      if (!data.success) {
        setError(data.msg || 'Unknown error');
      }
    } catch (err: any) {
      setError(err.message);
      setResponse(null);
    } finally {
      setIsLoading(false);
    }
  };

  const turnOff = async () => {
    setIsLoading(true);
    setResponse(null);
    setError('');

    try {
      const response = await fetch(firebaseUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: 'control_power',
          deviceId: deviceId,
          value: false
        })
      });

      const data = await response.json();
      setResponse(data);
      
      if (!data.success) {
        setError(data.msg || 'Unknown error');
      }
    } catch (err: any) {
      setError(err.message);
      setResponse(null);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto p-4 space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Power className="h-5 w-5" />
            Smart Plug Test
          </CardTitle>
          <p className="text-sm text-gray-600">
            Device ID: {deviceId}
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Test Buttons */}
          <div className="grid grid-cols-3 gap-2">
            <Button
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                testConnection();
              }}
              disabled={isLoading}
              variant="outline"
              type="button"
            >
              {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Test Connection'}
            </Button>
            
            <Button
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                turnOn();
              }}
              disabled={isLoading}
              className="bg-green-600 hover:bg-green-700"
              type="button"
            >
              {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Turn ON'}
            </Button>
            
            <Button
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                turnOff();
              }}
              disabled={isLoading}
              variant="destructive"
              type="button"
            >
              {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Turn OFF'}
            </Button>
          </div>

          {/* Status */}
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg flex items-start gap-2">
              <XCircle className="h-5 w-5 text-red-500 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-medium text-red-800">Error</p>
                <p className="text-sm text-red-600">{error}</p>
              </div>
            </div>
          )}

          {response && (
            <div className={`p-3 border rounded-lg ${
              response.success 
                ? 'bg-green-50 border-green-200' 
                : 'bg-red-50 border-red-200'
            }`}>
              <div className="flex items-start gap-2">
                {response.success ? (
                  <CheckCircle className="h-5 w-5 text-green-500 flex-shrink-0 mt-0.5" />
                ) : (
                  <XCircle className="h-5 w-5 text-red-500 flex-shrink-0 mt-0.5" />
                )}
                <div className="flex-1">
                  <p className={`font-medium ${
                    response.success ? 'text-green-800' : 'text-red-800'
                  }`}>
                    {response.success ? 'Success' : 'Failed'}
                  </p>
                  
                  {response.msg && (
                    <p className={`text-sm ${
                      response.success ? 'text-green-600' : 'text-red-600'
                    }`}>
                      {response.msg}
                    </p>
                  )}
                  
                  {response.result && (
                    <details className="mt-2">
                      <summary className="cursor-pointer text-sm font-medium">
                        View Response Data
                      </summary>
                      <pre className="mt-2 p-2 bg-gray-100 rounded text-xs overflow-auto">
                        {JSON.stringify(response, null, 2)}
                      </pre>
                    </details>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Instructions */}
          <div className="text-xs text-gray-500 p-3 bg-gray-50 rounded">
            <p><strong>Test Instructions:</strong></p>
            <p>1. Click "Test Connection" to check if device is reachable</p>
            <p>2. Click "Turn ON" to turn on the smart plug</p>
            <p>3. Click "Turn OFF" to turn off the smart plug</p>
            <p>4. Check the response below to see if commands work</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default SmartPlugTest;