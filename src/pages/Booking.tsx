import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Layout } from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Calendar, Clock, MapPin, Users, GraduationCap, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";

interface Sport {
  id: string;
  name: string;
  hourly_rate: number;
  courts: { id: string; name: string; capacity: number }[];
}

const timeSlots = [
  "06:00", "07:00", "08:00", "09:00", "10:00", "11:00",
  "12:00", "13:00", "14:00", "15:00", "16:00", "17:00",
  "18:00", "19:00", "20:00", "21:00", "22:00",
];

const generateDates = () => {
  const dates = [];
  const today = new Date();
  for (let i = 0; i < 7; i++) {
    const date = new Date(today);
    date.setDate(today.getDate() + i);
    dates.push(date);
  }
  return dates;
};

const skillLevels = [
  { id: "beginner", name: "Beginner", description: "New to the sport" },
  { id: "intermediate", name: "Intermediate", description: "Some experience" },
  { id: "advanced", name: "Advanced", description: "Experienced player" },
  { id: "professional", name: "Professional", description: "Competitive level" },
];

const Booking = () => {
  const [sports, setSports] = useState<Sport[]>([]);
  const [selectedSport, setSelectedSport] = useState<string>("");
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [selectedSlots, setSelectedSlots] = useState<string[]>([]);
  const [selectedCourt, setSelectedCourt] = useState<string>("");
  const [selectedSkillLevel, setSelectedSkillLevel] = useState("");
  const [bookedSlots, setBookedSlots] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isBooking, setIsBooking] = useState(false);

  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const dates = generateDates();

  useEffect(() => {
    fetchSports();
  }, []);

  useEffect(() => {
    if (selectedCourt && selectedDate) {
      fetchBookedSlots();
    }
  }, [selectedCourt, selectedDate]);

  const fetchSports = async () => {
    const { data, error } = await supabase
      .from('sports')
      .select('id, name, hourly_rate, courts(id, name, capacity)')
      .eq('is_active', true)
      .order('name');

    if (!error && data) {
      setSports(data);
      if (data.length > 0) {
        setSelectedSport(data[0].id);
        if (data[0].courts?.length > 0) {
          setSelectedCourt(data[0].courts[0].id);
        }
      }
    }
    setIsLoading(false);
  };

  const fetchBookedSlots = async () => {
    const dateStr = selectedDate.toISOString().split('T')[0];
    const { data } = await supabase
      .from('bookings')
      .select('start_time')
      .eq('court_id', selectedCourt)
      .eq('booking_date', dateStr)
      .neq('status', 'cancelled');

    if (data) {
      setBookedSlots(data.map(b => b.start_time.slice(0, 5)));
    }
  };

  const currentSport = sports.find((s) => s.id === selectedSport);
  const currentCourts = currentSport?.courts || [];

  const toggleSlot = (slot: string) => {
    setSelectedSlots((prev) =>
      prev.includes(slot) ? prev.filter((s) => s !== slot) : [...prev, slot]
    );
  };

  const formatDate = (date: Date) => {
    return date.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
  };

  const isToday = (date: Date) => {
    const today = new Date();
    return date.toDateString() === today.toDateString();
  };

  const handleSportChange = (sportId: string) => {
    setSelectedSport(sportId);
    const sport = sports.find(s => s.id === sportId);
    if (sport?.courts?.length > 0) {
      setSelectedCourt(sport.courts[0].id);
    } else {
      setSelectedCourt("");
    }
    setSelectedSlots([]);
  };

  const handleBooking = async () => {
    if (!user) {
      toast({
        title: "Login Required",
        description: "Please login to make a booking",
        variant: "destructive",
      });
      navigate("/auth");
      return;
    }

    if (!selectedCourt || selectedSlots.length === 0 || !selectedSkillLevel) {
      toast({
        title: "Incomplete Selection",
        description: "Please select court, time slots, and skill level",
        variant: "destructive",
      });
      return;
    }

    setIsBooking(true);

    try {
      const dateStr = selectedDate.toISOString().split('T')[0];
      const hourlyRate = currentSport?.hourly_rate || 500;

      // Create bookings for each selected slot
      const bookings = selectedSlots.map(slot => {
        const [hours] = slot.split(':');
        const endHour = String(parseInt(hours) + 1).padStart(2, '0');
        return {
          user_id: user.id,
          court_id: selectedCourt,
          booking_date: dateStr,
          start_time: `${slot}:00`,
          end_time: `${endHour}:00:00`,
          total_amount: hourlyRate,
          status: 'pending',
          notes: `Skill level: ${selectedSkillLevel}`,
        };
      });

      const { error } = await supabase.from('bookings').insert(bookings);

      if (error) throw error;

      toast({
        title: "Booking Successful!",
        description: `${selectedSlots.length} slot(s) booked for ${formatDate(selectedDate)}`,
      });

      // Reset selection
      setSelectedSlots([]);
      fetchBookedSlots();
      
      // Navigate to dashboard
      navigate("/dashboard");
    } catch (error) {
      console.error('Booking error:', error);
      toast({
        title: "Booking Failed",
        description: "There was an error processing your booking. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsBooking(false);
    }
  };

  const totalAmount = selectedSlots.length * (currentSport?.hourly_rate || 500);

  if (isLoading) {
    return (
      <Layout>
        <div className="min-h-[60vh] flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="min-h-screen py-8">
        <div className="container mx-auto px-4">
          {/* Header */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-8"
          >
            <h1 className="font-display text-3xl md:text-4xl font-bold">Book a Slot</h1>
            <p className="text-muted-foreground mt-2">
              Select your sport, date, and preferred time slots
            </p>
          </motion.div>

          <div className="grid lg:grid-cols-3 gap-8">
            {/* Left - Selection */}
            <div className="lg:col-span-2 space-y-6">
              {/* Sport Selection */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="bg-card rounded-2xl p-6 border border-border"
              >
                <h2 className="font-display font-semibold text-lg mb-4 flex items-center gap-2">
                  <MapPin className="w-5 h-5 text-primary" />
                  Select Sport
                </h2>
                <div className="flex flex-wrap gap-3">
                  {sports.length === 0 ? (
                    <p className="text-muted-foreground">No sports available</p>
                  ) : (
                    sports.map((sport) => (
                      <button
                        key={sport.id}
                        onClick={() => handleSportChange(sport.id)}
                        className={`px-4 py-2 rounded-lg font-medium text-sm transition-all ${
                          selectedSport === sport.id
                            ? "gradient-hero text-primary-foreground"
                            : "bg-secondary text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        {sport.name}
                      </button>
                    ))
                  )}
                </div>
              </motion.div>

              {/* Court Selection */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15 }}
                className="bg-card rounded-2xl p-6 border border-border"
              >
                <h2 className="font-display font-semibold text-lg mb-4 flex items-center gap-2">
                  <Users className="w-5 h-5 text-primary" />
                  Select Court
                </h2>
                <div className="flex flex-wrap gap-3">
                  {currentCourts.length === 0 ? (
                    <p className="text-muted-foreground">No courts available for this sport</p>
                  ) : (
                    currentCourts.map((court) => (
                      <button
                        key={court.id}
                        onClick={() => {
                          setSelectedCourt(court.id);
                          setSelectedSlots([]);
                        }}
                        className={`px-4 py-3 rounded-xl font-medium text-sm transition-all ${
                          selectedCourt === court.id
                            ? "gradient-hero text-primary-foreground"
                            : "bg-secondary text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        {court.name}
                      </button>
                    ))
                  )}
                </div>
              </motion.div>

              {/* Skill Level Selection */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.18 }}
                className="bg-card rounded-2xl p-6 border border-border"
              >
                <h2 className="font-display font-semibold text-lg mb-4 flex items-center gap-2">
                  <GraduationCap className="w-5 h-5 text-primary" />
                  Your Skill Level
                </h2>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {skillLevels.map((level) => (
                    <button
                      key={level.id}
                      onClick={() => setSelectedSkillLevel(level.id)}
                      className={`p-4 rounded-xl text-center transition-all ${
                        selectedSkillLevel === level.id
                          ? "gradient-hero text-primary-foreground"
                          : "bg-secondary text-muted-foreground hover:text-foreground hover:bg-secondary/80"
                      }`}
                    >
                      <p className="font-medium text-sm">{level.name}</p>
                      <p className={`text-xs mt-1 ${selectedSkillLevel === level.id ? "opacity-80" : "opacity-60"}`}>
                        {level.description}
                      </p>
                    </button>
                  ))}
                </div>
              </motion.div>

              {/* Date Selection */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="bg-card rounded-2xl p-6 border border-border"
              >
                <h2 className="font-display font-semibold text-lg mb-4 flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-primary" />
                  Select Date
                </h2>
                <div className="flex gap-3 overflow-x-auto pb-2">
                  {dates.map((date) => (
                    <button
                      key={date.toISOString()}
                      onClick={() => {
                        setSelectedDate(date);
                        setSelectedSlots([]);
                      }}
                      className={`flex-shrink-0 px-4 py-3 rounded-xl text-center transition-all min-w-[80px] ${
                        selectedDate.toDateString() === date.toDateString()
                          ? "gradient-hero text-primary-foreground"
                          : "bg-secondary text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      <p className="text-xs font-medium opacity-80">
                        {isToday(date) ? "Today" : date.toLocaleDateString("en-US", { weekday: "short" })}
                      </p>
                      <p className="text-lg font-bold mt-1">{date.getDate()}</p>
                    </button>
                  ))}
                </div>
              </motion.div>

              {/* Time Slots */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.25 }}
                className="bg-card rounded-2xl p-6 border border-border"
              >
                <h2 className="font-display font-semibold text-lg mb-4 flex items-center gap-2">
                  <Clock className="w-5 h-5 text-primary" />
                  Select Time Slots
                </h2>
                <div className="grid grid-cols-4 sm:grid-cols-6 gap-3">
                  {timeSlots.map((slot) => {
                    const isSelected = selectedSlots.includes(slot);
                    const isBooked = bookedSlots.includes(slot);
                    
                    return (
                      <button
                        key={slot}
                        onClick={() => !isBooked && toggleSlot(slot)}
                        disabled={isBooked}
                        className={`py-3 rounded-xl font-medium text-sm transition-all ${
                          isBooked
                            ? "bg-secondary/50 text-muted-foreground/50 cursor-not-allowed line-through"
                            : isSelected
                            ? "gradient-hero text-primary-foreground"
                            : "bg-secondary text-muted-foreground hover:text-foreground hover:bg-secondary/80"
                        }`}
                      >
                        {slot}
                      </button>
                    );
                  })}
                </div>
                <p className="text-sm text-muted-foreground mt-4">
                  * Strikethrough slots are already booked
                </p>
              </motion.div>
            </div>

            {/* Right - Summary */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.3 }}
              className="lg:sticky lg:top-24 h-fit"
            >
              <div className="bg-card rounded-2xl p-6 border border-border">
                <h2 className="font-display font-semibold text-lg mb-6">Booking Summary</h2>

                <div className="space-y-4">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Sport</span>
                    <span className="font-medium">{currentSport?.name || 'Not selected'}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Court</span>
                    <span className="font-medium">
                      {currentCourts.find(c => c.id === selectedCourt)?.name || 'Not selected'}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Date</span>
                    <span className="font-medium">{formatDate(selectedDate)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Skill Level</span>
                    <span className="font-medium">
                      {selectedSkillLevel 
                        ? skillLevels.find(l => l.id === selectedSkillLevel)?.name 
                        : "Not selected"}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Slots</span>
                    <span className="font-medium">
                      {selectedSlots.length > 0 ? selectedSlots.join(", ") : "None selected"}
                    </span>
                  </div>

                  <div className="border-t border-border pt-4 mt-4">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Price per slot</span>
                      <span className="font-medium">₹{currentSport?.hourly_rate || 500}</span>
                    </div>
                    <div className="flex justify-between text-lg font-bold mt-2">
                      <span>Total</span>
                      <span className="text-primary">₹{totalAmount.toLocaleString()}</span>
                    </div>
                  </div>
                </div>

                <Button
                  variant="hero"
                  size="lg"
                  className="w-full mt-6"
                  disabled={selectedSlots.length === 0 || !selectedSkillLevel || !selectedCourt || isBooking}
                  onClick={handleBooking}
                >
                  {isBooking ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Processing...
                    </>
                  ) : (
                    'Confirm Booking'
                  )}
                </Button>

                <p className="text-xs text-muted-foreground text-center mt-4">
                  By booking, you agree to our terms and cancellation policy
                </p>
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </Layout>
  );
};

export default Booking;
