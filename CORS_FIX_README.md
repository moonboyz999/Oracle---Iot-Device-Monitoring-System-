# CORS Issue Resolution for Smart Plug API

## The Problem

The errors you're seeing are **CORS (Cross-Origin Resource Sharing) policy violations**. This happens because:

1. **Browser Security**: Modern browsers block direct API calls to external services from web applications for security reasons
2. **Tuya API Restrictions**: The Tuya smart plug API doesn't allow direct browser access
3. **Client Secret Exposure**: Putting API secrets in frontend code is a security risk

## Current Errors:
```
Access to fetch at 'https://openapi.tuyaus.com/v1.0/token?grant_type=1' from origin 'http://localhost:3000' has been blocked by CORS policy
```

## Solutions Implemented:

### 1. **Mock Data (Current - Temporary)**
- Added mock responses to prevent crashes
- App now works with simulated data
- Console shows warnings about mock usage

### 2. **Proxy Server (Recommended for Production)**
- Created `server/proxy-server.js` - a simple Express.js proxy
- Handles API authentication securely
- Bypasses CORS restrictions

#### To use the proxy server:
```bash
cd server
npm install
npm start
```
Then uncomment the real API code in `smartPlugAPI.ts` and comment out the mock code.

### 3. **Alternative Solutions:**

#### Option A: Use a Backend Service
- Deploy the proxy server to a cloud service (Vercel, Netlify, etc.)
- Update API URLs to point to your backend

#### Option B: Use Tuya IoT Development Platform
- Use their web SDK which handles CORS properly
- Requires different integration approach

## Files Modified:
- `src/lib/smartPlugAPI.ts` - Added mock data and commented real API code
- `server/proxy-server.js` - Created proxy server
- `server/package.json` - Dependencies for proxy server

## Next Steps:
1. **For immediate testing**: The app now works with mock data
2. **For production**: Set up the proxy server or use a proper backend
3. **For real devices**: You'll need the proxy server running

## Security Note:
Never expose API client secrets in frontend code. Always use a backend service for API authentication.