import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Plus, Edit2, Trash2, Star } from 'lucide-react';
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

interface MembershipPlan {
  id: string;
  name: string;
  description: string | null;
  duration_months: number;
  price: number;
  features: string[];
  is_popular: boolean;
  is_active: boolean;
}

export const AdminMemberships = () => {
  const [plans, setPlans] = useState<MembershipPlan[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [editingPlan, setEditingPlan] = useState<MembershipPlan | null>(null);
  const [isAddingPlan, setIsAddingPlan] = useState(false);
  const { toast } = useToast();

  const [planForm, setPlanForm] = useState({
    name: '',
    description: '',
    duration_months: 1,
    price: 0,
    features: '',
    is_popular: false,
    is_active: true,
  });

  useEffect(() => {
    fetchPlans();
  }, []);

  const fetchPlans = async () => {
    try {
      const { data, error } = await supabase
        .from('membership_plans')
        .select('*')
        .order('price');

      if (error) throw error;
      setPlans(data?.map(p => ({ ...p, features: p.features as string[] || [] })) || []);
    } catch (error) {
      console.error('Error fetching plans:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const savePlan = async () => {
    try {
      const planData = {
        name: planForm.name,
        description: planForm.description,
        duration_months: planForm.duration_months,
        price: planForm.price,
        features: planForm.features.split('\n').filter(f => f.trim()),
        is_popular: planForm.is_popular,
        is_active: planForm.is_active,
      };

      if (editingPlan) {
        const { error } = await supabase
          .from('membership_plans')
          .update(planData)
          .eq('id', editingPlan.id);
        if (error) throw error;
        toast({ title: 'Plan updated successfully' });
      } else {
        const { error } = await supabase.from('membership_plans').insert(planData);
        if (error) throw error;
        toast({ title: 'Plan created successfully' });
      }
      
      fetchPlans();
      setEditingPlan(null);
      setIsAddingPlan(false);
      resetForm();
    } catch (error) {
      console.error('Error saving plan:', error);
      toast({ title: 'Error', description: 'Failed to save plan', variant: 'destructive' });
    }
  };

  const deletePlan = async (id: string) => {
    if (!confirm('Delete this membership plan?')) return;
    
    try {
      const { error } = await supabase.from('membership_plans').delete().eq('id', id);
      if (error) throw error;
      
      fetchPlans();
      toast({ title: 'Plan deleted' });
    } catch (error) {
      console.error('Error deleting plan:', error);
      toast({ title: 'Error', description: 'Failed to delete plan', variant: 'destructive' });
    }
  };

  const openEditPlan = (plan: MembershipPlan) => {
    setPlanForm({
      name: plan.name,
      description: plan.description || '',
      duration_months: plan.duration_months,
      price: plan.price,
      features: plan.features?.join('\n') || '',
      is_popular: plan.is_popular,
      is_active: plan.is_active,
    });
    setEditingPlan(plan);
  };

  const resetForm = () => {
    setPlanForm({
      name: '',
      description: '',
      duration_months: 1,
      price: 0,
      features: '',
      is_popular: false,
      is_active: true,
    });
  };

  const getDurationLabel = (months: number) => {
    if (months === 1) return '1 Month';
    if (months === 12) return '1 Year';
    return `${months} Months`;
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Membership Plans</h1>
          <p className="text-muted-foreground">Manage pricing and features</p>
        </div>
        <Dialog open={isAddingPlan} onOpenChange={setIsAddingPlan}>
          <DialogTrigger asChild>
            <Button onClick={resetForm}>
              <Plus className="h-4 w-4 mr-2" /> Add Plan
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Add New Plan</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 mt-4 max-h-[70vh] overflow-y-auto">
              <div>
                <Label>Name</Label>
                <Input value={planForm.name} onChange={(e) => setPlanForm({ ...planForm, name: e.target.value })} />
              </div>
              <div>
                <Label>Description</Label>
                <Textarea value={planForm.description} onChange={(e) => setPlanForm({ ...planForm, description: e.target.value })} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Duration (months)</Label>
                  <Input type="number" value={planForm.duration_months} onChange={(e) => setPlanForm({ ...planForm, duration_months: Number(e.target.value) })} />
                </div>
                <div>
                  <Label>Price (₹)</Label>
                  <Input type="number" value={planForm.price} onChange={(e) => setPlanForm({ ...planForm, price: Number(e.target.value) })} />
                </div>
              </div>
              <div>
                <Label>Features (one per line)</Label>
                <Textarea 
                  value={planForm.features} 
                  onChange={(e) => setPlanForm({ ...planForm, features: e.target.value })} 
                  rows={5}
                  placeholder="Access to all facilities&#10;Priority booking&#10;Personal locker"
                />
              </div>
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <Switch checked={planForm.is_popular} onCheckedChange={(checked) => setPlanForm({ ...planForm, is_popular: checked })} />
                  <Label>Popular</Label>
                </div>
                <div className="flex items-center gap-2">
                  <Switch checked={planForm.is_active} onCheckedChange={(checked) => setPlanForm({ ...planForm, is_active: checked })} />
                  <Label>Active</Label>
                </div>
              </div>
              <Button onClick={savePlan} className="w-full">Save Plan</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {isLoading ? (
          <div className="col-span-full text-center py-8 text-muted-foreground">Loading plans...</div>
        ) : plans.length === 0 ? (
          <div className="col-span-full text-center py-8 text-muted-foreground">No plans found</div>
        ) : (
          plans.map((plan) => (
            <div key={plan.id} className={`bg-card border rounded-xl p-6 relative ${plan.is_popular ? 'border-primary' : 'border-border'}`}>
              {plan.is_popular && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-primary text-primary-foreground text-xs px-3 py-1 rounded-full flex items-center gap-1">
                  <Star className="h-3 w-3" /> Most Popular
                </div>
              )}
              
              {!plan.is_active && (
                <span className="absolute top-3 right-3 text-xs bg-muted px-2 py-0.5 rounded">Inactive</span>
              )}

              <div className="mb-4">
                <h3 className="text-xl font-bold">{plan.name}</h3>
                <p className="text-sm text-muted-foreground">{plan.description}</p>
              </div>

              <div className="mb-4">
                <span className="text-3xl font-bold">₹{plan.price.toLocaleString()}</span>
                <span className="text-muted-foreground">/{getDurationLabel(plan.duration_months)}</span>
              </div>

              <ul className="space-y-2 mb-6">
                {plan.features?.slice(0, 4).map((feature, idx) => (
                  <li key={idx} className="flex items-center gap-2 text-sm">
                    <div className="h-1.5 w-1.5 rounded-full bg-primary" />
                    {feature}
                  </li>
                ))}
                {plan.features?.length > 4 && (
                  <li className="text-sm text-muted-foreground">+{plan.features.length - 4} more features</li>
                )}
              </ul>

              <div className="flex gap-2">
                <Dialog open={editingPlan?.id === plan.id} onOpenChange={(open) => !open && setEditingPlan(null)}>
                  <DialogTrigger asChild>
                    <Button variant="outline" size="sm" className="flex-1" onClick={() => openEditPlan(plan)}>
                      <Edit2 className="h-3 w-3 mr-1" /> Edit
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-md">
                    <DialogHeader>
                      <DialogTitle>Edit Plan</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4 mt-4 max-h-[70vh] overflow-y-auto">
                      <div>
                        <Label>Name</Label>
                        <Input value={planForm.name} onChange={(e) => setPlanForm({ ...planForm, name: e.target.value })} />
                      </div>
                      <div>
                        <Label>Description</Label>
                        <Textarea value={planForm.description} onChange={(e) => setPlanForm({ ...planForm, description: e.target.value })} />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <Label>Duration (months)</Label>
                          <Input type="number" value={planForm.duration_months} onChange={(e) => setPlanForm({ ...planForm, duration_months: Number(e.target.value) })} />
                        </div>
                        <div>
                          <Label>Price (₹)</Label>
                          <Input type="number" value={planForm.price} onChange={(e) => setPlanForm({ ...planForm, price: Number(e.target.value) })} />
                        </div>
                      </div>
                      <div>
                        <Label>Features (one per line)</Label>
                        <Textarea 
                          value={planForm.features} 
                          onChange={(e) => setPlanForm({ ...planForm, features: e.target.value })} 
                          rows={5}
                        />
                      </div>
                      <div className="flex items-center gap-4">
                        <div className="flex items-center gap-2">
                          <Switch checked={planForm.is_popular} onCheckedChange={(checked) => setPlanForm({ ...planForm, is_popular: checked })} />
                          <Label>Popular</Label>
                        </div>
                        <div className="flex items-center gap-2">
                          <Switch checked={planForm.is_active} onCheckedChange={(checked) => setPlanForm({ ...planForm, is_active: checked })} />
                          <Label>Active</Label>
                        </div>
                      </div>
                      <Button onClick={savePlan} className="w-full">Save Changes</Button>
                    </div>
                  </DialogContent>
                </Dialog>
                <Button variant="outline" size="sm" onClick={() => deletePlan(plan.id)}>
                  <Trash2 className="h-3 w-3 text-destructive" />
                </Button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
