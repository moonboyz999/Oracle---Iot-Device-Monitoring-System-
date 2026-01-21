import { Bell, X } from "lucide-react";
import { Card } from "./ui/card";
import { Button } from "./ui/button";
import { useState, useEffect } from "react";
import { PushNotificationService } from "../lib/pushNotifications";
import { useApp } from "../lib/AppContext";

export function NotificationPrompt() {
  const { isDarkMode } = useApp();
  const [show, setShow] = useState(false);
  const [permission, setPermission] = useState<NotificationPermission>('default');

  useEffect(() => {
    // Check if we should show the prompt
    const hasAsked = localStorage.getItem('notificationPromptShown');
    const currentPermission = PushNotificationService.getPermissionStatus();
    
    setPermission(currentPermission);
    
    // Show prompt if supported, not yet asked, and permission not granted
    if (
      PushNotificationService.isSupported() && 
      !hasAsked && 
      currentPermission === 'default'
    ) {
      // Delay showing prompt by 3 seconds for better UX
      setTimeout(() => setShow(true), 3000);
    }
  }, []);

  const handleEnable = async () => {
    const token = await PushNotificationService.requestPermission();
    if (token) {
      setPermission('granted');
      setShow(false);
      
      // Listen for foreground messages
      PushNotificationService.listenForMessages((payload) => {
        console.log('📬 Message received in app:', payload);
      });
    } else {
      setPermission('denied');
    }
    localStorage.setItem('notificationPromptShown', 'true');
  };

  const handleDismiss = () => {
    setShow(false);
    localStorage.setItem('notificationPromptShown', 'true');
  };

  if (!show || permission !== 'default') {
    return null;
  }

  return (
    <div className="fixed bottom-24 left-4 right-4 z-50 animate-in slide-in-from-bottom">
      <Card className={`p-4 shadow-lg ${
        isDarkMode ? 'bg-[#2A2A2A] border-gray-700' : 'bg-white border-[#E0E0E0]'
      }`}>
        <div className="flex items-start gap-3">
          <div className="p-2 bg-[#08796B]/10 rounded-xl flex-shrink-0">
            <Bell className="w-5 h-5 text-[#08796B]" />
          </div>
          <div className="flex-1">
            <h4 className={`font-medium mb-1 ${isDarkMode ? 'text-white' : 'text-[#263238]'}`}>
              Enable Push Notifications
            </h4>
            <p className={`text-sm mb-3 ${isDarkMode ? 'text-gray-400' : 'text-[#78909C]'}`}>
              Get instant alerts for maintenance issues, device faults, and critical updates even when the app is closed.
            </p>
            <div className="flex gap-2">
              <Button
                onClick={handleEnable}
                size="sm"
                className="bg-[#08796B] text-white hover:bg-[#06665A]"
              >
                Enable
              </Button>
              <Button
                onClick={handleDismiss}
                size="sm"
                variant="outline"
                className={isDarkMode ? 'border-gray-700 text-gray-300' : ''}
              >
                Maybe Later
              </Button>
            </div>
          </div>
          <button
            onClick={handleDismiss}
            className={`p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-800 ${
              isDarkMode ? 'text-gray-400' : 'text-[#78909C]'
            }`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </Card>
    </div>
  );
}
