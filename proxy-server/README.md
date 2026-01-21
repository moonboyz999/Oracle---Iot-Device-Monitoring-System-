# Tuya Proxy Server

A simple Express.js proxy server to handle Tuya IoT Platform API calls and resolve CORS issues for the Smart Hostel Power Management app.

## Features

- 🔐 Handles Tuya API authentication with HMAC-SHA256 signatures
- 🌐 CORS-enabled for browser access
- 🔄 Automatic token caching and refresh
- 📱 Device control endpoints
- 📊 Device status monitoring
- 🔍 Device information retrieval

## Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Start the server:**
   ```bash
   npm start
   ```

The server will start on `http://localhost:3002`

## Endpoints

### Test Connection
```
GET http://localhost:3002/api/test
```

### Device Information
```
GET http://localhost:3002/api/device/info/:deviceId
```

### Device Status
```
GET http://localhost:3002/api/device/status/:deviceId
```

### Control Device
```
POST http://localhost:3002/api/device/control
Content-Type: application/json

{
  "deviceId": "a39f41794792bf9fc11hews",
  "command": {
    "code": "switch_1",
    "value": true
  }
}
```

## Testing Your Smart Plug

1. **Get device info:**
   ```bash
   curl http://localhost:3002/api/device/info/a39f41794792bf9fc11hews
   ```

2. **Turn on the smart plug:**
   ```bash
   curl -X POST http://localhost:3002/api/device/control \
     -H "Content-Type: application/json" \
     -d "{\"deviceId\": \"a39f41794792bf9fc11hews\", \"command\": {\"code\": \"switch_1\", \"value\": true}}"
   ```

3. **Turn off the smart plug:**
   ```bash
   curl -X POST http://localhost:3002/api/device/control \
     -H "Content-Type: application/json" \
     -d "{\"deviceId\": \"a39f41794792bf9fc11hews\", \"command\": {\"code\": \"switch_1\", \"value\": false}}"
   ```

## Configuration

The server is pre-configured with your Tuya credentials:
- **App Key:** a7wv5mme4ahhrt33p3xa
- **App Secret:** 84xswk9s7m34eyydc8yed5px4cmxppm3
- **Region:** US (openapi.tuyaus.com)

## Usage from React App

Update your React app to use these proxy endpoints instead of calling Tuya API directly:

```typescript
// Instead of calling Tuya API directly, use:
const response = await fetch('http://localhost:3002/api/device/control', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    deviceId: 'a39f41794792bf9fc11hews',
    command: { code: 'switch_1', value: true }
  })
});
```

## Troubleshooting

- **Port 3002 in use:** Change the PORT variable in server.js
- **CORS issues:** The server enables CORS for all origins
- **Token errors:** The server automatically handles token refresh
- **Device not found:** Verify your device ID is correct

## Security Notes

- This is a development server - use environment variables for production
- The Tuya credentials are embedded for simplicity
- Consider implementing rate limiting for production use