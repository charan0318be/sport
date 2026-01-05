import { useEffect, useState } from 'react';
import { Calendar, Users, IndianRupee, TrendingUp } from 'lucide-react';
import { StatsCard } from '@/components/admin/StatsCard';
import { supabase } from '@/integrations/supabase/client';
import { format } from 'date-fns';

interface DashboardStats {
  totalBookings: number;
  totalMembers: number;
  totalRevenue: number;
  activeMembers: number;
}

interface RecentBooking {
  id: string;
  booking_date: string;
  status: string;
  total_amount: number;
  profiles: { full_name: string; email: string } | null;
  courts: { name: string; sports: { name: string } | null } | null;
}

export const AdminDashboard = () => {
  const [stats, setStats] = useState<DashboardStats>({
    totalBookings: 0,
    totalMembers: 0,
    totalRevenue: 0,
    activeMembers: 0,
  });
  const [recentBookings, setRecentBookings] = useState<RecentBooking[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      // Fetch bookings count
      const { count: bookingsCount } = await supabase
        .from('bookings')
        .select('*', { count: 'exact', head: true });

      // Fetch members count
      const { count: membersCount } = await supabase
        .from('profiles')
        .select('*', { count: 'exact', head: true });

      // Fetch total revenue
      const { data: revenueData } = await supabase
        .from('bookings')
        .select('total_amount')
        .eq('status', 'completed');

      const totalRevenue = revenueData?.reduce((sum, b) => sum + Number(b.total_amount), 0) || 0;

      // Fetch active memberships
      const { count: activeMemberships } = await supabase
        .from('user_memberships')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'active');

      // Fetch recent bookings with proper joins
      const { data: bookings } = await supabase
        .from('bookings')
        .select(`
          id,
          booking_date,
          status,
          total_amount,
          user_id,
          court_id
        `)
        .order('created_at', { ascending: false })
        .limit(5);

      // Fetch profile and court data separately to avoid join issues
      const recentBookings: RecentBooking[] = [];
      if (bookings) {
        for (const booking of bookings) {
          let profile = null;
          let court = null;

          if (booking.user_id) {
            const { data: profileData } = await supabase
              .from('profiles')
              .select('full_name, email')
              .eq('id', booking.user_id)
              .maybeSingle();
            profile = profileData;
          }

          if (booking.court_id) {
            const { data: courtData } = await supabase
              .from('courts')
              .select('name, sport_id')
              .eq('id', booking.court_id)
              .maybeSingle();
            
            if (courtData) {
              const { data: sportData } = await supabase
                .from('sports')
                .select('name')
                .eq('id', courtData.sport_id)
                .maybeSingle();
              
              court = {
                name: courtData.name,
                sports: sportData
              };
            }
          }

          recentBookings.push({
            id: booking.id,
            booking_date: booking.booking_date,
            status: booking.status,
            total_amount: booking.total_amount,
            profiles: profile,
            courts: court
          });
        }
      }

      setStats({
        totalBookings: bookingsCount || 0,
        totalMembers: membersCount || 0,
        totalRevenue,
        activeMembers: activeMemberships || 0,
      });
      setRecentBookings(recentBookings);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'confirmed': return 'bg-green-500/20 text-green-500';
      case 'pending': return 'bg-yellow-500/20 text-yellow-500';
      case 'cancelled': return 'bg-red-500/20 text-red-500';
      case 'completed': return 'bg-blue-500/20 text-blue-500';
      default: return 'bg-muted text-muted-foreground';
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <p className="text-muted-foreground">Welcome back! Here's an overview of your facility.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard
          title="Total Bookings"
          value={stats.totalBookings}
          icon={Calendar}
          trend={{ value: 12, isPositive: true }}
        />
        <StatsCard
          title="Total Members"
          value={stats.totalMembers}
          icon={Users}
          trend={{ value: 8, isPositive: true }}
        />
        <StatsCard
          title="Revenue"
          value={`₹${stats.totalRevenue.toLocaleString()}`}
          icon={IndianRupee}
          trend={{ value: 15, isPositive: true }}
        />
        <StatsCard
          title="Active Memberships"
          value={stats.activeMembers}
          icon={TrendingUp}
          trend={{ value: 5, isPositive: true }}
        />
      </div>

      <div className="bg-card border border-border rounded-xl p-6">
        <h2 className="text-lg font-semibold mb-4">Recent Bookings</h2>
        {recentBookings.length === 0 ? (
          <p className="text-muted-foreground text-center py-8">No bookings yet</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Member</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Sport</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Date</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Amount</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Status</th>
                </tr>
              </thead>
              <tbody>
                {recentBookings.map((booking) => (
                  <tr key={booking.id} className="border-b border-border/50 hover:bg-muted/50">
                    <td className="py-3 px-4">
                      <p className="font-medium">{booking.profiles?.full_name || 'Unknown'}</p>
                      <p className="text-sm text-muted-foreground">{booking.profiles?.email}</p>
                    </td>
                    <td className="py-3 px-4">
                      <p>{booking.courts?.sports?.name || 'N/A'}</p>
                      <p className="text-sm text-muted-foreground">{booking.courts?.name}</p>
                    </td>
                    <td className="py-3 px-4">
                      {format(new Date(booking.booking_date), 'MMM dd, yyyy')}
                    </td>
                    <td className="py-3 px-4">₹{Number(booking.total_amount).toLocaleString()}</td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(booking.status)}`}>
                        {booking.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
