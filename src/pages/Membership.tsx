import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Layout } from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Check, Zap, Crown, Star, ArrowRight, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";

interface MembershipPlan {
  id: string;
  name: string;
  description: string | null;
  price: number;
  duration_months: number;
  features: string[];
  is_popular: boolean;
}

const faqs = [
  {
    q: "Can I freeze my membership?",
    a: "Yes, you can freeze your membership for up to 30 days per year at no extra cost.",
  },
  {
    q: "What's the cancellation policy?",
    a: "Monthly memberships can be cancelled with 7 days notice. Annual memberships are non-refundable but transferable.",
  },
  {
    q: "Are there family plans available?",
    a: "Yes! Contact us for family discounts of up to 20% for 3+ family members.",
  },
  {
    q: "Do you offer corporate packages?",
    a: "Absolutely! We have special rates for companies with 10+ employees. Get in touch for a custom quote.",
  },
];

const Membership = () => {
  const [plans, setPlans] = useState<MembershipPlan[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [subscribingPlan, setSubscribingPlan] = useState<string | null>(null);
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    fetchPlans();
  }, []);

  const fetchPlans = async () => {
    const { data, error } = await supabase
      .from('membership_plans')
      .select('*')
      .eq('is_active', true)
      .order('price');

    if (!error && data) {
      setPlans(data.map(p => ({
        ...p,
        features: (p.features as string[]) || []
      })));
    }
    setIsLoading(false);
  };

  const handleSubscribe = async (plan: MembershipPlan) => {
    if (!user) {
      toast({
        title: "Login Required",
        description: "Please login to subscribe to a membership plan",
        variant: "destructive",
      });
      navigate("/auth");
      return;
    }

    setSubscribingPlan(plan.id);

    try {
      // Check if user already has an active membership
      const { data: existingMembership } = await supabase
        .from('user_memberships')
        .select('id')
        .eq('user_id', user.id)
        .eq('status', 'active')
        .maybeSingle();

      if (existingMembership) {
        toast({
          title: "Already Subscribed",
          description: "You already have an active membership. Please cancel it first to subscribe to a new plan.",
          variant: "destructive",
        });
        setSubscribingPlan(null);
        return;
      }

      // Calculate end date based on duration
      const startDate = new Date();
      const endDate = new Date();
      endDate.setMonth(endDate.getMonth() + plan.duration_months);

      const { error } = await supabase.from('user_memberships').insert({
        user_id: user.id,
        plan_id: plan.id,
        start_date: startDate.toISOString().split('T')[0],
        end_date: endDate.toISOString().split('T')[0],
        status: 'active',
      });

      if (error) throw error;

      toast({
        title: "Subscription Successful!",
        description: `You are now subscribed to ${plan.name}. Enjoy your membership!`,
      });

      navigate("/dashboard");
    } catch (error) {
      console.error('Subscription error:', error);
      toast({
        title: "Subscription Failed",
        description: "There was an error processing your subscription. Please try again.",
        variant: "destructive",
      });
    } finally {
      setSubscribingPlan(null);
    }
  };

  const getPlanIcon = (index: number) => {
    const icons = [Zap, Star, Crown];
    return icons[index % icons.length];
  };

  const getDurationLabel = (months: number) => {
    if (months === 1) return 'per month';
    if (months === 12) return 'per year';
    return `per ${months} months`;
  };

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
            className="text-center max-w-3xl mx-auto mb-16"
          >
            <span className="text-primary font-semibold text-sm uppercase tracking-wider">
              Membership Plans
            </span>
            <h1 className="font-display text-3xl md:text-5xl font-bold mt-3">
              Choose Your Path to Fitness
            </h1>
            <p className="text-muted-foreground mt-4 text-lg">
              Flexible plans designed to match your fitness goals, schedule, and budget
            </p>
          </motion.div>

          {/* Plans Grid */}
          {plans.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              No membership plans available yet. Check back soon!
            </div>
          ) : (
            <div className="grid md:grid-cols-3 gap-6 lg:gap-8 max-w-6xl mx-auto mb-20">
              {plans.map((plan, i) => {
                const PlanIcon = getPlanIcon(i);
                return (
                  <motion.div
                    key={plan.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.1 }}
                    className={`relative rounded-2xl p-6 lg:p-8 ${
                      plan.is_popular
                        ? "bg-gradient-to-b from-primary/20 to-primary/5 border-2 border-primary shadow-glow scale-105"
                        : "bg-card border border-border"
                    }`}
                  >
                    {plan.is_popular && (
                      <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-4 py-1 rounded-full gradient-hero text-xs font-bold text-primary-foreground">
                        MOST POPULAR
                      </div>
                    )}

                    {/* Icon */}
                    <div
                      className={`w-14 h-14 rounded-xl flex items-center justify-center mb-6 ${
                        plan.is_popular ? "gradient-hero" : "bg-secondary"
                      }`}
                    >
                      <PlanIcon
                        className={`w-7 h-7 ${plan.is_popular ? "text-primary-foreground" : "text-primary"}`}
                      />
                    </div>

                    {/* Plan Info */}
                    <h3 className="font-display text-xl font-bold">{plan.name}</h3>
                    <p className="text-muted-foreground text-sm mt-1 min-h-[40px]">
                      {plan.description || "Premium membership access"}
                    </p>

                    {/* Price */}
                    <div className="mt-6 mb-8">
                      <span className="font-display text-4xl font-bold">₹{plan.price.toLocaleString()}</span>
                      <span className="text-muted-foreground ml-2">{getDurationLabel(plan.duration_months)}</span>
                    </div>

                    {/* Features */}
                    <ul className="space-y-3 mb-8">
                      {plan.features.map((feature, idx) => (
                        <li key={idx} className="flex items-start gap-3 text-sm">
                          <Check className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                          <span>{feature}</span>
                        </li>
                      ))}
                    </ul>

                    {/* CTA */}
                    <Button
                      variant={plan.is_popular ? "hero" : "outline"}
                      className="w-full"
                      size="lg"
                      onClick={() => handleSubscribe(plan)}
                      disabled={subscribingPlan === plan.id}
                    >
                      {subscribingPlan === plan.id ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          Processing...
                        </>
                      ) : (
                        <>
                          Get Started
                          <ArrowRight className="w-4 h-4 ml-1" />
                        </>
                      )}
                    </Button>
                  </motion.div>
                );
              })}
            </div>
          )}

          {/* FAQs */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="max-w-3xl mx-auto"
          >
            <h2 className="font-display text-2xl font-bold text-center mb-8">
              Frequently Asked Questions
            </h2>
            <div className="space-y-4">
              {faqs.map((faq, i) => (
                <div
                  key={i}
                  className="bg-card rounded-xl p-6 border border-border"
                >
                  <h3 className="font-semibold">{faq.q}</h3>
                  <p className="text-muted-foreground text-sm mt-2">{faq.a}</p>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      </div>
    </Layout>
  );
};

export default Membership;
