import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Plus, Edit2, Trash2, ChevronDown, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { Label } from '@/components/ui/label';
import { SportImageUpload } from '@/components/admin/SportImageUpload';

interface Court {
  id: string;
  name: string;
  description: string | null;
  capacity: number;
  is_active: boolean;
}

interface Sport {
  id: string;
  name: string;
  description: string | null;
  image_url: string | null;
  hourly_rate: number;
  is_active: boolean;
  courts: Court[];
}

export const AdminSports = () => {
  const [sports, setSports] = useState<Sport[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [expandedSport, setExpandedSport] = useState<string | null>(null);
  const [editingSport, setEditingSport] = useState<Sport | null>(null);
  const [editingCourt, setEditingCourt] = useState<{ court: Court; sportId: string } | null>(null);
  const [isAddingSport, setIsAddingSport] = useState(false);
  const [isAddingCourt, setIsAddingCourt] = useState<string | null>(null);
  const { toast } = useToast();

  const [sportForm, setSportForm] = useState({
    name: '',
    description: '',
    image_url: '',
    hourly_rate: 0,
    is_active: true,
  });

  const [courtForm, setCourtForm] = useState({
    name: '',
    description: '',
    capacity: 10,
    is_active: true,
  });

  useEffect(() => {
    fetchSports();
  }, []);

  const fetchSports = async () => {
    try {
      const { data, error } = await supabase
        .from('sports')
        .select(`*, courts (*)`)
        .order('name');

      if (error) throw error;
      setSports(data || []);
    } catch (error) {
      console.error('Error fetching sports:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const saveSport = async () => {
    try {
      if (editingSport) {
        const { error } = await supabase
          .from('sports')
          .update(sportForm)
          .eq('id', editingSport.id);
        if (error) throw error;
        toast({ title: 'Sport updated successfully' });
      } else {
        const { error } = await supabase.from('sports').insert(sportForm);
        if (error) throw error;
        toast({ title: 'Sport created successfully' });
      }
      
      fetchSports();
      setEditingSport(null);
      setIsAddingSport(false);
      setSportForm({ name: '', description: '', image_url: '', hourly_rate: 0, is_active: true });
    } catch (error) {
      console.error('Error saving sport:', error);
      toast({ title: 'Error', description: 'Failed to save sport', variant: 'destructive' });
    }
  };

  const deleteSport = async (id: string) => {
    if (!confirm('Delete this sport and all its courts?')) return;
    
    try {
      const { error } = await supabase.from('sports').delete().eq('id', id);
      if (error) throw error;
      
      fetchSports();
      toast({ title: 'Sport deleted' });
    } catch (error) {
      console.error('Error deleting sport:', error);
      toast({ title: 'Error', description: 'Failed to delete sport', variant: 'destructive' });
    }
  };

  const saveCourt = async (sportId: string) => {
    try {
      if (editingCourt) {
        const { error } = await supabase
          .from('courts')
          .update(courtForm)
          .eq('id', editingCourt.court.id);
        if (error) throw error;
        toast({ title: 'Court updated successfully' });
      } else {
        const { error } = await supabase.from('courts').insert({ ...courtForm, sport_id: sportId });
        if (error) throw error;
        toast({ title: 'Court created successfully' });
      }
      
      fetchSports();
      setEditingCourt(null);
      setIsAddingCourt(null);
      setCourtForm({ name: '', description: '', capacity: 10, is_active: true });
    } catch (error) {
      console.error('Error saving court:', error);
      toast({ title: 'Error', description: 'Failed to save court', variant: 'destructive' });
    }
  };

  const deleteCourt = async (id: string) => {
    if (!confirm('Delete this court?')) return;
    
    try {
      const { error } = await supabase.from('courts').delete().eq('id', id);
      if (error) throw error;
      
      fetchSports();
      toast({ title: 'Court deleted' });
    } catch (error) {
      console.error('Error deleting court:', error);
      toast({ title: 'Error', description: 'Failed to delete court', variant: 'destructive' });
    }
  };

  const openEditSport = (sport: Sport) => {
    setSportForm({
      name: sport.name,
      description: sport.description || '',
      image_url: sport.image_url || '',
      hourly_rate: sport.hourly_rate,
      is_active: sport.is_active,
    });
    setEditingSport(sport);
  };

  const openEditCourt = (court: Court, sportId: string) => {
    setCourtForm({
      name: court.name,
      description: court.description || '',
      capacity: court.capacity,
      is_active: court.is_active,
    });
    setEditingCourt({ court, sportId });
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Sports & Courts</h1>
          <p className="text-muted-foreground">Manage facilities and availability</p>
        </div>
        <Dialog open={isAddingSport} onOpenChange={setIsAddingSport}>
          <DialogTrigger asChild>
            <Button onClick={() => setSportForm({ name: '', description: '', image_url: '', hourly_rate: 0, is_active: true })}>
              <Plus className="h-4 w-4 mr-2" /> Add Sport
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add New Sport</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 mt-4 max-h-[70vh] overflow-y-auto pr-2">
              <div>
                <Label>Name</Label>
                <Input value={sportForm.name} onChange={(e) => setSportForm({ ...sportForm, name: e.target.value })} />
              </div>
              <div>
                <Label>Description</Label>
                <Textarea value={sportForm.description} onChange={(e) => setSportForm({ ...sportForm, description: e.target.value })} />
              </div>
              <SportImageUpload
                currentImageUrl={sportForm.image_url}
                onImageChange={(url) => setSportForm({ ...sportForm, image_url: url })}
              />
              <div>
                <Label>Hourly Rate (₹)</Label>
                <Input type="number" value={sportForm.hourly_rate} onChange={(e) => setSportForm({ ...sportForm, hourly_rate: Number(e.target.value) })} />
              </div>
              <div className="flex items-center gap-2">
                <Switch checked={sportForm.is_active} onCheckedChange={(checked) => setSportForm({ ...sportForm, is_active: checked })} />
                <Label>Active</Label>
              </div>
              <Button onClick={saveSport} className="w-full">Save Sport</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="space-y-4">
        {isLoading ? (
          <div className="text-center py-8 text-muted-foreground">Loading sports...</div>
        ) : sports.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">No sports found</div>
        ) : (
          sports.map((sport) => (
            <div key={sport.id} className="bg-card border border-border rounded-xl overflow-hidden">
              <div
                className="flex items-center justify-between p-4 cursor-pointer hover:bg-muted/50"
                onClick={() => setExpandedSport(expandedSport === sport.id ? null : sport.id)}
              >
                <div className="flex items-center gap-4">
                  {expandedSport === sport.id ? <ChevronDown className="h-5 w-5" /> : <ChevronRight className="h-5 w-5" />}
                  <div>
                    <h3 className="font-semibold flex items-center gap-2">
                      {sport.name}
                      {!sport.is_active && <span className="text-xs bg-muted px-2 py-0.5 rounded">Inactive</span>}
                    </h3>
                    <p className="text-sm text-muted-foreground">₹{sport.hourly_rate}/hr • {sport.courts?.length || 0} courts</p>
                  </div>
                </div>
                <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                  <Dialog open={editingSport?.id === sport.id} onOpenChange={(open) => !open && setEditingSport(null)}>
                    <DialogTrigger asChild>
                      <Button variant="ghost" size="icon" onClick={() => openEditSport(sport)}>
                        <Edit2 className="h-4 w-4" />
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Edit Sport</DialogTitle>
                      </DialogHeader>
                      <div className="space-y-4 mt-4 max-h-[70vh] overflow-y-auto pr-2">
                        <div>
                          <Label>Name</Label>
                          <Input value={sportForm.name} onChange={(e) => setSportForm({ ...sportForm, name: e.target.value })} />
                        </div>
                        <div>
                          <Label>Description</Label>
                          <Textarea value={sportForm.description} onChange={(e) => setSportForm({ ...sportForm, description: e.target.value })} />
                        </div>
                        <SportImageUpload
                          currentImageUrl={sportForm.image_url}
                          onImageChange={(url) => setSportForm({ ...sportForm, image_url: url })}
                        />
                        <div>
                          <Label>Hourly Rate (₹)</Label>
                          <Input type="number" value={sportForm.hourly_rate} onChange={(e) => setSportForm({ ...sportForm, hourly_rate: Number(e.target.value) })} />
                        </div>
                        <div className="flex items-center gap-2">
                          <Switch checked={sportForm.is_active} onCheckedChange={(checked) => setSportForm({ ...sportForm, is_active: checked })} />
                          <Label>Active</Label>
                        </div>
                        <Button onClick={saveSport} className="w-full">Save Changes</Button>
                      </div>
                    </DialogContent>
                  </Dialog>
                  <Button variant="ghost" size="icon" onClick={() => deleteSport(sport.id)}>
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              </div>

              {expandedSport === sport.id && (
                <div className="border-t border-border p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="font-medium text-sm text-muted-foreground">Courts</h4>
                    <Dialog open={isAddingCourt === sport.id} onOpenChange={(open) => setIsAddingCourt(open ? sport.id : null)}>
                      <DialogTrigger asChild>
                        <Button variant="outline" size="sm" onClick={() => setCourtForm({ name: '', description: '', capacity: 10, is_active: true })}>
                          <Plus className="h-3 w-3 mr-1" /> Add Court
                        </Button>
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader>
                          <DialogTitle>Add Court to {sport.name}</DialogTitle>
                        </DialogHeader>
                        <div className="space-y-4 mt-4">
                          <div>
                            <Label>Name</Label>
                            <Input value={courtForm.name} onChange={(e) => setCourtForm({ ...courtForm, name: e.target.value })} />
                          </div>
                          <div>
                            <Label>Description</Label>
                            <Textarea value={courtForm.description} onChange={(e) => setCourtForm({ ...courtForm, description: e.target.value })} />
                          </div>
                          <div>
                            <Label>Capacity</Label>
                            <Input type="number" value={courtForm.capacity} onChange={(e) => setCourtForm({ ...courtForm, capacity: Number(e.target.value) })} />
                          </div>
                          <div className="flex items-center gap-2">
                            <Switch checked={courtForm.is_active} onCheckedChange={(checked) => setCourtForm({ ...courtForm, is_active: checked })} />
                            <Label>Active</Label>
                          </div>
                          <Button onClick={() => saveCourt(sport.id)} className="w-full">Save Court</Button>
                        </div>
                      </DialogContent>
                    </Dialog>
                  </div>
                  
                  {sport.courts?.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No courts added yet</p>
                  ) : (
                    <div className="grid gap-2">
                      {sport.courts?.map((court) => (
                        <div key={court.id} className="flex items-center justify-between bg-muted/50 rounded-lg p-3">
                          <div>
                            <p className="font-medium flex items-center gap-2">
                              {court.name}
                              {!court.is_active && <span className="text-xs bg-muted px-2 py-0.5 rounded">Inactive</span>}
                            </p>
                            <p className="text-sm text-muted-foreground">Capacity: {court.capacity}</p>
                          </div>
                          <div className="flex items-center gap-1">
                            <Dialog open={editingCourt?.court.id === court.id} onOpenChange={(open) => !open && setEditingCourt(null)}>
                              <DialogTrigger asChild>
                                <Button variant="ghost" size="icon" onClick={() => openEditCourt(court, sport.id)}>
                                  <Edit2 className="h-3 w-3" />
                                </Button>
                              </DialogTrigger>
                              <DialogContent>
                                <DialogHeader>
                                  <DialogTitle>Edit Court</DialogTitle>
                                </DialogHeader>
                                <div className="space-y-4 mt-4">
                                  <div>
                                    <Label>Name</Label>
                                    <Input value={courtForm.name} onChange={(e) => setCourtForm({ ...courtForm, name: e.target.value })} />
                                  </div>
                                  <div>
                                    <Label>Description</Label>
                                    <Textarea value={courtForm.description} onChange={(e) => setCourtForm({ ...courtForm, description: e.target.value })} />
                                  </div>
                                  <div>
                                    <Label>Capacity</Label>
                                    <Input type="number" value={courtForm.capacity} onChange={(e) => setCourtForm({ ...courtForm, capacity: Number(e.target.value) })} />
                                  </div>
                                  <div className="flex items-center gap-2">
                                    <Switch checked={courtForm.is_active} onCheckedChange={(checked) => setCourtForm({ ...courtForm, is_active: checked })} />
                                    <Label>Active</Label>
                                  </div>
                                  <Button onClick={() => saveCourt(sport.id)} className="w-full">Save Changes</Button>
                                </div>
                              </DialogContent>
                            </Dialog>
                            <Button variant="ghost" size="icon" onClick={() => deleteCourt(court.id)}>
                              <Trash2 className="h-3 w-3 text-destructive" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};
