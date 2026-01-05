import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { format } from 'date-fns';
import { Search, UserPlus, MoreVertical, Shield, ShieldOff } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useToast } from '@/hooks/use-toast';

interface Member {
  id: string;
  email: string;
  full_name: string;
  phone: string;
  created_at: string;
  user_roles: { role: string }[];
  user_memberships: { 
    status: string; 
    end_date: string;
    membership_plans: { name: string } | null;
  }[];
}

export const AdminMembers = () => {
  const [members, setMembers] = useState<Member[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const { toast } = useToast();

  useEffect(() => {
    fetchMembers();
  }, []);

  const fetchMembers = async () => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select(`
          id,
          email,
          full_name,
          phone,
          created_at,
          user_roles (role),
          user_memberships (status, end_date, membership_plans:plan_id (name))
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setMembers(data as unknown as Member[] || []);
    } catch (error) {
      console.error('Error fetching members:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const toggleAdminRole = async (userId: string, isCurrentlyAdmin: boolean) => {
    try {
      if (isCurrentlyAdmin) {
        await supabase
          .from('user_roles')
          .delete()
          .eq('user_id', userId)
          .eq('role', 'admin');
      } else {
        await supabase
          .from('user_roles')
          .insert({ user_id: userId, role: 'admin' });
      }
      
      fetchMembers();
      toast({ 
        title: 'Role updated', 
        description: isCurrentlyAdmin ? 'Admin role removed' : 'Admin role granted' 
      });
    } catch (error) {
      console.error('Error updating role:', error);
      toast({ title: 'Error', description: 'Failed to update role', variant: 'destructive' });
    }
  };

  const isAdmin = (member: Member) => {
    return member.user_roles?.some(r => r.role === 'admin') || false;
  };

  const getActiveMembership = (member: Member) => {
    return member.user_memberships?.find(m => m.status === 'active');
  };

  const filteredMembers = members.filter(member =>
    member.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    member.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    member.phone?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Members</h1>
          <p className="text-muted-foreground">Manage all registered members</p>
        </div>
      </div>

      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search by name, email, or phone..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-10"
        />
      </div>

      <div className="bg-card border border-border rounded-xl overflow-hidden">
        {isLoading ? (
          <div className="p-8 text-center text-muted-foreground">Loading members...</div>
        ) : filteredMembers.length === 0 ? (
          <div className="p-8 text-center text-muted-foreground">No members found</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-muted/50">
                <tr>
                  <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Member</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Contact</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Membership</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Role</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Joined</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredMembers.map((member) => {
                  const activeMembership = getActiveMembership(member);
                  const memberIsAdmin = isAdmin(member);
                  
                  return (
                    <tr key={member.id} className="border-t border-border hover:bg-muted/30">
                      <td className="py-3 px-4">
                        <p className="font-medium">{member.full_name || 'No name'}</p>
                      </td>
                      <td className="py-3 px-4">
                        <p>{member.email}</p>
                        <p className="text-sm text-muted-foreground">{member.phone || 'No phone'}</p>
                      </td>
                      <td className="py-3 px-4">
                        {activeMembership ? (
                          <div>
                            <p className="font-medium text-primary">{activeMembership.membership_plans?.name}</p>
                            <p className="text-sm text-muted-foreground">
                              Expires: {format(new Date(activeMembership.end_date), 'MMM dd, yyyy')}
                            </p>
                          </div>
                        ) : (
                          <span className="text-muted-foreground">No active plan</span>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        {memberIsAdmin ? (
                          <span className="px-2 py-1 rounded-full text-xs font-medium bg-primary/20 text-primary">
                            Admin
                          </span>
                        ) : (
                          <span className="px-2 py-1 rounded-full text-xs font-medium bg-muted text-muted-foreground">
                            User
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-muted-foreground">
                        {format(new Date(member.created_at), 'MMM dd, yyyy')}
                      </td>
                      <td className="py-3 px-4">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon">
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => toggleAdminRole(member.id, memberIsAdmin)}>
                              {memberIsAdmin ? (
                                <>
                                  <ShieldOff className="h-4 w-4 mr-2" /> Remove Admin
                                </>
                              ) : (
                                <>
                                  <Shield className="h-4 w-4 mr-2" /> Make Admin
                                </>
                              )}
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
