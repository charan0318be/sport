import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export function usePushNotifications() {
  const [permission, setPermission] = useState<NotificationPermission>('default');
  const [isSupported, setIsSupported] = useState(false);
  const [isSubscribed, setIsSubscribed] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    const supported = 'Notification' in window && 'serviceWorker' in navigator;
    setIsSupported(supported);
    
    if (supported) {
      setPermission(Notification.permission);
    }
  }, []);

  const registerServiceWorker = useCallback(async () => {
    if (!('serviceWorker' in navigator)) {
      console.log('Service Workers not supported');
      return null;
    }

    try {
      const registration = await navigator.serviceWorker.register('/sw.js');
      console.log('Service Worker registered:', registration);
      return registration;
    } catch (error) {
      console.error('Service Worker registration failed:', error);
      return null;
    }
  }, []);

  const requestPermission = useCallback(async () => {
    if (!isSupported) {
      toast({
        title: 'Not Supported',
        description: 'Push notifications are not supported in this browser',
        variant: 'destructive',
      });
      return false;
    }

    try {
      const result = await Notification.requestPermission();
      setPermission(result);

      if (result === 'granted') {
        await registerServiceWorker();
        setIsSubscribed(true);
        toast({
          title: 'Notifications Enabled',
          description: 'You will now receive push notifications',
        });
        return true;
      } else {
        toast({
          title: 'Permission Denied',
          description: 'You can enable notifications in your browser settings',
          variant: 'destructive',
        });
        return false;
      }
    } catch (error) {
      console.error('Error requesting notification permission:', error);
      return false;
    }
  }, [isSupported, registerServiceWorker, toast]);

  const sendLocalNotification = useCallback((title: string, options?: NotificationOptions) => {
    if (permission !== 'granted') {
      console.log('Notification permission not granted');
      return;
    }

    navigator.serviceWorker.ready.then((registration) => {
      registration.showNotification(title, {
        icon: '/src/assets/footfall-logo.png',
        badge: '/src/assets/footfall-logo.png',
        ...options,
      });
    });
  }, [permission]);

  // Store notification in database
  const createNotification = useCallback(async (
    userId: string,
    title: string,
    message: string,
    type: string = 'info',
    link?: string
  ) => {
    try {
      const { error } = await supabase.from('notifications').insert({
        user_id: userId,
        title,
        message,
        type,
        link,
      });

      if (error) throw error;

      // Also send browser notification if permitted
      if (permission === 'granted') {
        sendLocalNotification(title, {
          body: message,
          data: { url: link },
        });
      }

      return true;
    } catch (error) {
      console.error('Error creating notification:', error);
      return false;
    }
  }, [permission, sendLocalNotification]);

  return {
    isSupported,
    permission,
    isSubscribed,
    requestPermission,
    sendLocalNotification,
    createNotification,
  };
}
