# Tuya Smart Plug Integration

This guide explains how to integrate Tuya smart plugs with your Smart Hostel Power Management App.

## Prerequisites

1. **Tuya Developer Account**: Sign up at [iot.tuya.com](https://iot.tuya.com)
2. **Smart Plug Device**: Compatible Tuya-based smart plug
3. **Tuya Smart App**: Install the app and add your smart plug

## Setup Steps

### 1. Create Tuya Cloud Project

1. Go to [Tuya IoT Platform](https://iot.tuya.com)
2. Create a new project
3. Note down your **App Key** and **App Secret**
4. Enable the following APIs in your project:
   - Device Management
   - Device Control
   - Device Status Query

### 2. Add Smart Plug to Tuya App

1. Download the "Tuya Smart" or "Smart Life" app
2. Create an account and add your smart plug
3. Ensure the device is working properly in the app

### 3. Link Device to Your Project

1. In the Tuya IoT Platform, go to "Device Management"
2. Find your smart plug device
3. Copy the **Device ID** (usually starts with "bf" followed by numbers)

### 4. Configure Environment Variables

Create a `.env` file in your project root:

```env
# Tuya Smart Plug Configuration
VITE_TUYA_APP_KEY=your_app_key_here
VITE_TUYA_APP_SECRET=your_app_secret_here
VITE_TUYA_BASE_URL=https://openapi.tuyacn.com
```

For other regions, use these base URLs:
- **China**: `https://openapi.tuyacn.com`
- **America**: `https://openapi.tuyaus.com`
- **Europe**: `https://openapi.tuyaeu.com`
- **India**: `https://openapi.tuyain.com`

### 5. Add Smart Plug in Admin Dashboard

1. Login as an admin user
2. Navigate to the "Smart Plugs" tab
3. Click "Add Smart Plug"
4. Fill in:
   - **Device Name**: Friendly name for the device
   - **Tuya Device ID**: The ID you copied from step 3
   - **Room**: Select the room this device belongs to

## Using the Smart Plug

### Admin Features
- **View All Devices**: See all smart plugs across all rooms
- **Control Devices**: Turn devices on/off remotely
- **Monitor Status**: Check online/offline status
- **Remove Devices**: Deactivate devices when needed

### Room Details Integration
- **Real-time Power Monitoring**: See current power usage
- **Power Control**: Turn room power on/off
- **Usage History**: View power consumption patterns
- **Status Indicators**: Online/offline and power state

## API Features

### Device Control
```typescript
// Turn device on/off
await smartPlugService.controlDevice(deviceId, true); // Turn on
await smartPlugService.controlDevice(deviceId, false); // Turn off
```

### Status Monitoring
```typescript
// Get device status
const status = await smartPlugService.getDeviceStatus(deviceId);
console.log(status.powerState); // true/false
console.log(status.isOnline); // true/false
```

### Room Management
```typescript
// Get all devices in a room
const roomDevices = smartPlugService.getRoomDevices(roomId);
```

## Troubleshooting

### Device Not Responding
1. Check device is online in Tuya app
2. Verify Device ID is correct
3. Ensure API permissions are enabled
4. Check network connectivity

### Authentication Errors
1. Verify App Key and Secret are correct
2. Check environment variables are loaded
3. Ensure project has required API permissions
4. Try regenerating App Secret

### Device Not Found
1. Confirm device is added to your Tuya project
2. Check Device ID format (should start with letters/numbers)
3. Verify device is online and responding

## Security Notes

- **Keep credentials secure**: Never commit `.env` file to version control
- **Use environment variables**: Store sensitive data in environment variables
- **Regular rotation**: Periodically rotate your App Secret
- **Monitor usage**: Check API usage in Tuya dashboard

## Supported Features

### Current Implementation
✅ Device on/off control  
✅ Real-time status monitoring  
✅ Firebase integration for data storage  
✅ Admin management interface  
✅ Room-based organization  

### Future Enhancements
🔄 Power consumption tracking  
🔄 Scheduling and automation  
🔄 Energy usage analytics  
🔄 Mobile push notifications  
🔄 Voice control integration  

## Support

For technical issues:
1. Check the browser console for error messages
2. Verify your Tuya project configuration
3. Test device control directly in Tuya app
4. Review the network requests in browser dev tools

For Tuya-specific issues, visit the [Tuya Developer Documentation](https://developer.tuya.com/).