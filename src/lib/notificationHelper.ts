import { toast } from "sonner";

/**
 * Notification helper that respects user's notification preferences
 * Only shows notifications if user has enabled them in settings
 */
export class NotificationHelper {
  private static isNotificationsEnabled(): boolean {
    const saved = localStorage.getItem('notifications');
    return saved !== null ? saved === 'true' : true;
  }

  static success(message: string, options?: any) {
    if (this.isNotificationsEnabled()) {
      toast.success(message, options);
    }
  }

  static error(message: string, options?: any) {
    if (this.isNotificationsEnabled()) {
      toast.error(message, options);
    }
  }

  static info(message: string, options?: any) {
    if (this.isNotificationsEnabled()) {
      toast.info(message, options);
    }
  }

  static warning(message: string, options?: any) {
    if (this.isNotificationsEnabled()) {
      toast.warning(message, options);
    }
  }

  // Always show critical notifications regardless of settings
  static critical(message: string, options?: any) {
    toast.error(message, {
      ...options,
      duration: 10000, // Show longer
      important: true
    });
  }
}
