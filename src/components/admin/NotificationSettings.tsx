import { useState } from 'react';
import { Bell, Mail, Smartphone } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { usePushNotifications } from '@/hooks/usePushNotifications';
import { useToast } from '@/hooks/use-toast';

interface NotificationSettingsProps {
  settings: {
    emailNotifications: boolean;
    browserNotifications: boolean;
    bookingAlerts: boolean;
    leaveAlerts: boolean;
    membershipAlerts: boolean;
  };
  onSettingsChange: (settings: any) => void;
}

export function NotificationSettings({ settings, onSettingsChange }: NotificationSettingsProps) {
  const { isSupported, permission, requestPermission } = usePushNotifications();
  const { toast } = useToast();

  const handleBrowserToggle = async (enabled: boolean) => {
    if (enabled && permission !== 'granted') {
      const granted = await requestPermission();
      if (granted) {
        onSettingsChange({ ...settings, browserNotifications: true });
      }
    } else {
      onSettingsChange({ ...settings, browserNotifications: enabled });
    }
  };

  const testNotification = () => {
    if (permission === 'granted') {
      navigator.serviceWorker.ready.then((registration) => {
        registration.showNotification('Test Notification', {
          body: 'Browser notifications are working correctly!',
          icon: '/src/assets/footfall-logo.png',
        });
      });
      toast({ title: 'Test notification sent!' });
    } else {
      toast({
        title: 'Permission Required',
        description: 'Please enable browser notifications first',
        variant: 'destructive',
      });
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Bell className="h-5 w-5" />
          Notification Settings
        </CardTitle>
        <CardDescription>
          Configure how you receive notifications
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Notification Channels */}
        <div className="space-y-4">
          <h4 className="font-medium text-sm text-muted-foreground uppercase tracking-wide">
            Channels
          </h4>
          
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Mail className="h-5 w-5 text-muted-foreground" />
              <div>
                <Label>Email Notifications</Label>
                <p className="text-sm text-muted-foreground">
                  Receive notifications via email
                </p>
              </div>
            </div>
            <Switch
              checked={settings.emailNotifications}
              onCheckedChange={(checked) =>
                onSettingsChange({ ...settings, emailNotifications: checked })
              }
            />
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Smartphone className="h-5 w-5 text-muted-foreground" />
              <div>
                <Label>Browser Push Notifications</Label>
                <p className="text-sm text-muted-foreground">
                  {isSupported
                    ? permission === 'granted'
                      ? 'Enabled - receiving push notifications'
                      : 'Click to enable browser notifications'
                    : 'Not supported in this browser'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {permission === 'granted' && (
                <Button variant="outline" size="sm" onClick={testNotification}>
                  Test
                </Button>
              )}
              <Switch
                checked={settings.browserNotifications && permission === 'granted'}
                onCheckedChange={handleBrowserToggle}
                disabled={!isSupported}
              />
            </div>
          </div>
        </div>

        {/* Notification Types */}
        <div className="space-y-4 pt-4 border-t border-border">
          <h4 className="font-medium text-sm text-muted-foreground uppercase tracking-wide">
            Notification Types
          </h4>

          <div className="flex items-center justify-between">
            <div>
              <Label>Booking Alerts</Label>
              <p className="text-sm text-muted-foreground">
                New bookings, cancellations, and updates
              </p>
            </div>
            <Switch
              checked={settings.bookingAlerts}
              onCheckedChange={(checked) =>
                onSettingsChange({ ...settings, bookingAlerts: checked })
              }
            />
          </div>

          <div className="flex items-center justify-between">
            <div>
              <Label>Leave Request Alerts</Label>
              <p className="text-sm text-muted-foreground">
                New leave requests and status updates
              </p>
            </div>
            <Switch
              checked={settings.leaveAlerts}
              onCheckedChange={(checked) =>
                onSettingsChange({ ...settings, leaveAlerts: checked })
              }
            />
          </div>

          <div className="flex items-center justify-between">
            <div>
              <Label>Membership Alerts</Label>
              <p className="text-sm text-muted-foreground">
                New memberships and renewals
              </p>
            </div>
            <Switch
              checked={settings.membershipAlerts}
              onCheckedChange={(checked) =>
                onSettingsChange({ ...settings, membershipAlerts: checked })
              }
            />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
