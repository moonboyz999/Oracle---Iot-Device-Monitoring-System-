// Simple device loading test
// Open browser console at http://localhost:3001/ and run this code to test device loading

async function testDeviceLoading() {
  console.log('🧪 Testing device loading...');
  
  try {
    // Import the smart plug API (you'll need to do this from the browser console)
    // This is just for reference - the actual test should be done in the browser
    
    console.log('1. Testing makeRequest for devices...');
    console.log('2. Expected mock data should include:');
    console.log('   - Tester Smart Plug (a39f41794792b9fc11hews)');
    console.log('   - Smart Plug Room 102 (dev_002)');
    
    console.log('3. Check the browser console for:');
    console.log('   - "🔄 Using mock response for /v1.0/devices"');
    console.log('   - "📋 Raw devices from API: [array with 2 devices]"');
    console.log('   - "✅ Mapped devices: [array with 2 devices]"');
    console.log('   - "📱 Available devices: [array with 2 devices]"');
    
    console.log('4. In the Add Room modal, you should see:');
    console.log('   - "Tester Smart Plug" in the dropdown');
    console.log('   - Device status indicators (online/offline)');
    console.log('   - Power consumption values');
    
  } catch (error) {
    console.error('❌ Test failed:', error);
  }
}

// Run the test
testDeviceLoading();

console.log('📝 To test manually:');
console.log('1. Go to http://localhost:3001/');
console.log('2. Login with warden credentials');
console.log('3. Click "Add Room" button');
console.log('4. Check if "Tester Smart Plug" appears in dropdown');
console.log('5. Check browser console for device loading logs');