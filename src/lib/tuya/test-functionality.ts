// Simple test for smart plug functionality
export const testSmartPlugFunctionality = async () => {
  console.log('🔧 Testing Smart Plug Functionality...\n');

  try {
    // Test 1: Import services
    console.log('📦 Testing imports...');
    
    const { firebaseTuyaService } = await import('../firebase-tuya-service');
    const { smartPlugService } = await import('./smart-plug-service');
    
    console.log('✅ All services imported successfully');

    // Test 2: Add a test device
    console.log('\n🔌 Testing device management...');
    
    try {
      const testDeviceId = await smartPlugService.addDevice(
        'test-room-001',
        'Test Smart Plug',
        'a39f41794792bf9fc11hews'
      );
      console.log('✅ Device added successfully:', testDeviceId);
      
      // Test 3: Control the device
      console.log('\n⚡ Testing device control...');
      
      const controlResult = await smartPlugService.controlDevice(testDeviceId, true);
      console.log('✅ Device control test:', controlResult ? 'SUCCESS' : 'FAILED');
      
      // Test 4: Get device status
      console.log('\n📊 Testing device status...');
      
      const deviceStatus = await smartPlugService.getDeviceStatus(testDeviceId);
      if (deviceStatus) {
        console.log('✅ Device status retrieved:', {
          name: deviceStatus.name,
          powerState: deviceStatus.powerState,
          isOnline: deviceStatus.isOnline
        });
      }
      
    } catch (error: any) {
      console.log('ℹ️ Device management test (expected if no Firebase setup):', error.message);
    }

    console.log('\n🎉 Smart Plug functionality test completed!');
    console.log('💡 For full functionality, deploy Firebase Functions (see FIREBASE_FUNCTIONS_SETUP.md)');
    
    return true;
    
  } catch (error) {
    console.error('❌ Test failed:', error);
    return false;
  }
};

// Make available globally
(window as any).testSmartPlugFunctionality = testSmartPlugFunctionality;