import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useNavigate, Link } from "react-router-dom";
import { Layout } from "@/components/Layout";
import { Button } from "@/components/ui/button";
import {
  User,
  Calendar,
  CreditCard,
  Award,
  Settings,
  LogOut,
  Clock,
  ChevronRight,
  Plus,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { format } from "date-fns";

interface UserBooking {
  id: string;
  booking_date: string;
  start_time: string;
  end_time: string;
  status: string;
  total_amount: number;
  courts: { name: string; sports: { name: string } | null } | null;
}

interface UserMembership {
  id: string;
  status: string;
  start_date: string;
  end_date: string;
  membership_plans: { name: string; price: number } | null;
}

interface UserStats {
  totalBookings: number;
  totalSpent: number;
  hoursPlayed: number;
  daysRemaining: number;
}

const Dashboard = () => {
  const { user, signOut, isLoading: authLoading } = useAuth();
  const [bookings, setBookings] = useState<UserBooking[]>([]);
  const [membership, setMembership] = useState<UserMembership | null>(null);
  const [stats, setStats] = useState<UserStats>({ totalBookings: 0, totalSpent: 0, hoursPlayed: 0, daysRemaining: 0 });
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("bookings");
  const navigate = useNavigate();

  useEffect(() => {
    if (!authLoading && !user) {
      navigate("/auth");
    }
  }, [user, authLoading, navigate]);

  useEffect(() => {
    if (user) {
      fetchUserData();
    }
  }, [user]);

  const fetchUserData = async () => {
    if (!user) return;

    try {
      // Fetch bookings
      const { data: bookingsData } = await supabase
        .from('bookings')
        .select(`
          id, booking_date, start_time, end_time, status, total_amount,
          courts:court_id (name, sports:sport_id (name))
        `)
        .eq('user_id', user.id)
        .order('booking_date', { ascending: false })
        .limit(10);

      setBookings(bookingsData as unknown as UserBooking[] || []);

      // Fetch active membership
      const { data: membershipData } = await supabase
        .from('user_memberships')
        .select(`
          id, status, start_date, end_date,
          membership_plans:plan_id (name, price)
        `)
        .eq('user_id', user.id)
        .eq('status', 'active')
        .maybeSingle();

      setMembership(membershipData as unknown as UserMembership);

      // Calculate stats
      const { data: allBookings } = await supabase
        .from('bookings')
        .select('total_amount, start_time, end_time')
        .eq('user_id', user.id);

      const totalSpent = allBookings?.reduce((sum, b) => sum + Number(b.total_amount), 0) || 0;
      const hoursPlayed = allBookings?.length || 0; // Simplified - each booking = 1 hour

      let daysRemaining = 0;
      if (membershipData?.end_date) {
        const endDate = new Date(membershipData.end_date);
        const today = new Date();
        daysRemaining = Math.max(0, Math.ceil((endDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)));
      }

      setStats({
        totalBookings: allBookings?.length || 0,
        totalSpent,
        hoursPlayed,
        daysRemaining,
      });
    } catch (error) {
      console.error('Error fetching user data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    await signOut();
    navigate("/");
  };

  if (authLoading || loading) {
    return (
      <Layout>
        <div className="min-h-[80vh] flex items-center justify-center">
          <div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full" />
        </div>
      </Layout>
    );
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'confirmed': return 'bg-green-500/20 text-green-500';
      case 'pending': return 'bg-yellow-500/20 text-yellow-500';
      case 'completed': return 'bg-blue-500/20 text-blue-500';
      case 'cancelled': return 'bg-red-500/20 text-red-500';
      default: return 'bg-muted text-muted-foreground';
    }
  };

  return (
    <Layout>
      <div className="min-h-screen py-8">
        <div className="container mx-auto px-4">
          <div className="grid lg:grid-cols-4 gap-8">
            {/* Sidebar */}
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              className="lg:col-span-1"
            >
              <div className="bg-card rounded-2xl p-6 border border-border sticky top-24">
                {/* Profile */}
                <div className="text-center pb-6 border-b border-border">
                  <div className="w-20 h-20 rounded-full gradient-hero flex items-center justify-center mx-auto mb-4">
                    <User className="w-10 h-10 text-primary-foreground" />
                  </div>
                  <h2 className="font-display font-bold text-lg">
                    {user?.user_metadata?.name || "Member"}
                  </h2>
                  <p className="text-sm text-muted-foreground">{user?.email}</p>
                  {membership && (
                    <div className="mt-3 inline-flex items-center gap-1 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-medium">
                      <Award className="w-3 h-3" />
                      {membership.membership_plans?.name || 'Member'}
                    </div>
                  )}
                </div>

                {/* Nav */}
                <nav className="mt-6 space-y-1">
                  {[
                    { icon: Calendar, label: "My Bookings", id: "bookings" },
                    { icon: CreditCard, label: "Payments", id: "payments" },
                    { icon: Award, label: "Membership", id: "membership" },
                    { icon: Settings, label: "Settings", id: "settings" },
                  ].map((item) => (
                    <button
                      key={item.id}
                      onClick={() => setActiveTab(item.id)}
                      className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-colors ${
                        activeTab === item.id
                          ? "bg-primary/10 text-primary"
                          : "text-muted-foreground hover:text-foreground hover:bg-secondary"
                      }`}
                    >
                      <item.icon className="w-5 h-5" />
                      {item.label}
                    </button>
                  ))}
                  <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-destructive hover:bg-destructive/10 transition-colors"
                  >
                    <LogOut className="w-5 h-5" />
                    Logout
                  </button>
                </nav>
              </div>
            </motion.div>

            {/* Main Content */}
            <div className="lg:col-span-3 space-y-6">
              {/* Stats */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="grid grid-cols-2 lg:grid-cols-4 gap-4"
              >
                {[
                  { label: "Total Bookings", value: stats.totalBookings.toString(), icon: Calendar },
                  { label: "Hours Played", value: stats.hoursPlayed.toString(), icon: Clock },
                  { label: "Amount Spent", value: `₹${stats.totalSpent.toLocaleString()}`, icon: CreditCard },
                  { label: "Days Left", value: stats.daysRemaining.toString(), icon: Award },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="bg-card rounded-xl p-4 border border-border"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                        <stat.icon className="w-5 h-5 text-primary" />
                      </div>
                      <div>
                        <p className="text-2xl font-display font-bold">{stat.value}</p>
                        <p className="text-xs text-muted-foreground">{stat.label}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </motion.div>

              {/* Tab Content */}
              {activeTab === "bookings" && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 }}
                  className="bg-card rounded-2xl p-6 border border-border"
                >
                  <div className="flex items-center justify-between mb-6">
                    <h2 className="font-display font-bold text-lg">My Bookings</h2>
                    <Button variant="hero" size="sm" asChild>
                      <Link to="/booking">
                        <Plus className="w-4 h-4 mr-1" />
                        New Booking
                      </Link>
                    </Button>
                  </div>

                  <div className="space-y-4">
                    {bookings.length === 0 ? (
                      <p className="text-center text-muted-foreground py-8">
                        No bookings yet. <Link to="/booking" className="text-primary underline">Book your first slot!</Link>
                      </p>
                    ) : (
                      bookings.map((booking) => (
                        <div
                          key={booking.id}
                          className="flex items-center justify-between p-4 rounded-xl bg-secondary/50 hover:bg-secondary transition-colors"
                        >
                          <div className="flex items-center gap-4">
                            <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
                              <Calendar className="w-6 h-6 text-primary" />
                            </div>
                            <div>
                              <p className="font-semibold">{booking.courts?.sports?.name || 'Sport'}</p>
                              <p className="text-sm text-muted-foreground">
                                {booking.courts?.name} • {format(new Date(booking.booking_date), 'MMM dd, yyyy')} • {booking.start_time.slice(0, 5)}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(booking.status)}`}>
                              {booking.status}
                            </span>
                            <ChevronRight className="w-5 h-5 text-muted-foreground" />
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </motion.div>
              )}

              {activeTab === "payments" && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-card rounded-2xl p-6 border border-border"
                >
                  <h2 className="font-display font-bold text-lg mb-6">Payment History</h2>
                  <div className="space-y-4">
                    {bookings.filter(b => b.status === 'completed' || b.status === 'confirmed').length === 0 ? (
                      <p className="text-center text-muted-foreground py-8">No payment history yet.</p>
                    ) : (
                      bookings.filter(b => b.status === 'completed' || b.status === 'confirmed').map((booking) => (
                        <div key={booking.id} className="flex items-center justify-between p-4 rounded-xl bg-secondary/50">
                          <div>
                            <p className="font-medium">{booking.courts?.sports?.name}</p>
                            <p className="text-sm text-muted-foreground">{format(new Date(booking.booking_date), 'MMM dd, yyyy')}</p>
                          </div>
                          <p className="font-bold text-primary">₹{Number(booking.total_amount).toLocaleString()}</p>
                        </div>
                      ))
                    )}
                  </div>
                </motion.div>
              )}

              {activeTab === "membership" && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="space-y-6"
                >
                  {membership ? (
                    <div className="bg-gradient-to-br from-primary/20 to-primary/5 rounded-2xl p-6 border border-primary/20">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm text-muted-foreground">Current Plan</p>
                          <h3 className="font-display text-2xl font-bold mt-1">{membership.membership_plans?.name}</h3>
                          <p className="text-sm text-muted-foreground mt-2">
                            Valid until {format(new Date(membership.end_date), 'MMM dd, yyyy')} • {stats.daysRemaining} days remaining
                          </p>
                        </div>
                        <Button variant="heroOutline" asChild>
                          <Link to="/membership">Upgrade Plan</Link>
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="bg-card rounded-2xl p-8 border border-border text-center">
                      <Award className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                      <h3 className="font-display text-xl font-bold">No Active Membership</h3>
                      <p className="text-muted-foreground mt-2 mb-6">Get a membership for unlimited access and exclusive benefits!</p>
                      <Button variant="hero" asChild>
                        <Link to="/membership">View Plans</Link>
                      </Button>
                    </div>
                  )}
                </motion.div>
              )}

              {activeTab === "settings" && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-card rounded-2xl p-6 border border-border"
                >
                  <h2 className="font-display font-bold text-lg mb-6">Account Settings</h2>
                  <div className="space-y-4">
                    <div className="p-4 rounded-xl bg-secondary/50">
                      <p className="text-sm text-muted-foreground">Email</p>
                      <p className="font-medium">{user?.email}</p>
                    </div>
                    <div className="p-4 rounded-xl bg-secondary/50">
                      <p className="text-sm text-muted-foreground">Name</p>
                      <p className="font-medium">{user?.user_metadata?.name || 'Not set'}</p>
                    </div>
                    <Button variant="outline" className="mt-4" onClick={handleLogout}>
                      <LogOut className="w-4 h-4 mr-2" />
                      Sign Out
                    </Button>
                  </div>
                </motion.div>
              )}
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
};

export default Dashboard;
