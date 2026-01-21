# How to Start the Smart Hostel Power App

## Quick Start Guide

### Step 1: Start the Tuya Proxy Server (Required for device control)

**Option A - Using PowerShell Script (Recommended):**
```powershell
.\start-proxy.ps1
```

**Option B - Manual:**
```powershell
cd proxy-server
npm start
```

The proxy server will start on `http://localhost:3001`

### Step 2: Start the Vite Development Server

In a **separate terminal**:
```powershell
npm run dev
```

The app will start on `http://localhost:5173`

## Troubleshooting

### Error: "Proxy server not available"
- Make sure the proxy server is running (Step 1)
- Check that port 3001 is not blocked by firewall
- Verify the proxy server terminal shows: `✅ Tuya Proxy Server running on port 3001`

### Error: "Failed to control smart plug"
1. Check proxy server is running
2. Verify Tuya device credentials in `proxy-server/server.js`:
   - `appKey`: qyn73xvjsj8jsg584v37
   - `baseUrl`: https://openapi.tuyaus.com
3. Check device ID is correct (eb5818581c3005c3c25gov for Room A12)

### Port Already in Use
If port 3001 is already in use:
1. Find the process: `Get-Process -Id (Get-NetTCPConnection -LocalPort 3001).OwningProcess`
2. Stop it: `Stop-Process -Id <process_id>`
3. Or change the port in `proxy-server/server.js`

## Architecture

```
┌─────────────────┐      ┌──────────────────┐      ┌─────────────┐
│  Vite Dev       │─────▶│  Proxy Server    │─────▶│ Tuya Cloud  │
│  localhost:5173 │      │  localhost:3001  │      │ API         │
└─────────────────┘      └──────────────────┘      └─────────────┘
```

The proxy server is required to:
- Handle CORS issues when calling Tuya Cloud API
- Manage authentication tokens
- Sign API requests with HMAC-SHA256

## Features Requiring Proxy Server

- ✅ Device control (turn on/off)
- ✅ Real-time power monitoring
- ✅ Power alert detection (hair dryer, etc.)
- ✅ Device status updates
- ✅ Fault detection

## Features Working Without Proxy Server

- ✅ User authentication (Firebase)
- ✅ Room management
- ✅ Maintenance reports
- ✅ Historical data viewing
- ⚠️ Mock device data display
