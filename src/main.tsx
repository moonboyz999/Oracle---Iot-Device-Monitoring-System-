
import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";

// Register Service Worker for PWA functionality
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/sw.js')
      .then((registration) => {
        console.log('✅ Service Worker registered:', registration.scope);
      })
      .catch((error) => {
        console.error('❌ Service Worker registration failed:', error);
      });
  });
}

// Import test utilities for development
if (import.meta.env.DEV) {
  import('./lib/tuya/device-test').then(module => {
    // Make test functions available globally in development
    (window as any).TuyaDeviceTest = module.TuyaDeviceTest;
    (window as any).testProvidedDevice = module.testProvidedDevice;
    (window as any).testAllRegions = module.testAllRegions;
  });

  // Import mock device for testing
  import('./lib/tuya/mock-device').then(module => {
    (window as any).testMockDevice = module.testMockDevice;
  });
  // Import Simple Tuya service for testing
  import('./lib/simple-tuya-service').then(module => {
    (window as any).testSimpleTuya = module.testSimpleTuya;
    (window as any).simpleTuyaService = module.simpleTuyaService;
  });

  // Import mock device for testing
  import('./lib/tuya/mock-device').then(module => {
    (window as any).testMockDevice = module.testMockDevice;
  });

  // Import functionality test
  import('./lib/tuya/test-functionality').then(module => {
    (window as any).testSmartPlugFunctionality = module.testSmartPlugFunctionality;
  });
  
  console.log('🔧 Development mode detected');
  console.log('💡 Test utilities loaded:');
  console.log('   testSimpleTuya() - test simple service (WORKS NOW!)');
  console.log('   testSmartPlugFunctionality() - comprehensive test');
  console.log('   testMockDevice() - test with simulated device');
}

createRoot(document.getElementById("root")!).render(<App />);  