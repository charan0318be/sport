import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { Save } from 'lucide-react';
import { NotificationSettings } from '@/components/admin/NotificationSettings';

export const AdminSettings = () => {
  const { toast } = useToast();
  const [settings, setSettings] = useState({
    facilityName: 'Footfall Sports Arena',
    email: 'info@footfall.com',
    phone: '+91 98765 43210',
    address: '123 Sports Complex, MG Road, Mumbai - 400001',
    openingTime: '06:00',
    closingTime: '22:00',
    bookingAdvanceDays: 7,
    cancellationHours: 24,
    termsAndConditions: 'Standard booking terms apply.',
  });

  const [notificationSettings, setNotificationSettings] = useState({
    emailNotifications: true,
    browserNotifications: false,
    bookingAlerts: true,
    leaveAlerts: true,
    membershipAlerts: true,
  });

  const handleSave = () => {
    toast({ title: 'Settings saved', description: 'Your changes have been saved successfully.' });
  };

  return (
    <div className="p-6 space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold">Settings</h1>
        <p className="text-muted-foreground">Configure facility settings and preferences</p>
      </div>

      <div className="bg-card border border-border rounded-xl p-6 space-y-6">
        <h2 className="text-lg font-semibold border-b border-border pb-3">Facility Information</h2>
        
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <Label>Facility Name</Label>
            <Input 
              value={settings.facilityName} 
              onChange={(e) => setSettings({ ...settings, facilityName: e.target.value })} 
            />
          </div>
          <div>
            <Label>Contact Email</Label>
            <Input 
              type="email"
              value={settings.email} 
              onChange={(e) => setSettings({ ...settings, email: e.target.value })} 
            />
          </div>
          <div>
            <Label>Phone Number</Label>
            <Input 
              value={settings.phone} 
              onChange={(e) => setSettings({ ...settings, phone: e.target.value })} 
            />
          </div>
          <div className="md:col-span-2">
            <Label>Address</Label>
            <Textarea 
              value={settings.address} 
              onChange={(e) => setSettings({ ...settings, address: e.target.value })} 
            />
          </div>
        </div>
      </div>

      <div className="bg-card border border-border rounded-xl p-6 space-y-6">
        <h2 className="text-lg font-semibold border-b border-border pb-3">Booking Settings</h2>
        
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <Label>Opening Time</Label>
            <Input 
              type="time"
              value={settings.openingTime} 
              onChange={(e) => setSettings({ ...settings, openingTime: e.target.value })} 
            />
          </div>
          <div>
            <Label>Closing Time</Label>
            <Input 
              type="time"
              value={settings.closingTime} 
              onChange={(e) => setSettings({ ...settings, closingTime: e.target.value })} 
            />
          </div>
          <div>
            <Label>Advance Booking (days)</Label>
            <Input 
              type="number"
              value={settings.bookingAdvanceDays} 
              onChange={(e) => setSettings({ ...settings, bookingAdvanceDays: Number(e.target.value) })} 
            />
          </div>
          <div>
            <Label>Cancellation Window (hours)</Label>
            <Input 
              type="number"
              value={settings.cancellationHours} 
              onChange={(e) => setSettings({ ...settings, cancellationHours: Number(e.target.value) })} 
            />
          </div>
        </div>
      </div>

      <NotificationSettings 
        settings={notificationSettings}
        onSettingsChange={setNotificationSettings}
      />

      <div className="bg-card border border-border rounded-xl p-6 space-y-6">
        <h2 className="text-lg font-semibold border-b border-border pb-3">Terms & Conditions</h2>
        
        <div>
          <Label>Booking Terms</Label>
          <Textarea 
            value={settings.termsAndConditions} 
            onChange={(e) => setSettings({ ...settings, termsAndConditions: e.target.value })} 
            rows={4}
          />
        </div>
      </div>

      <Button onClick={handleSave} className="w-full sm:w-auto">
        <Save className="h-4 w-4 mr-2" /> Save Settings
      </Button>
    </div>
  );
};
