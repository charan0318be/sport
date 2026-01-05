import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { ArrowRight, Calendar, Shield, Headphones, Zap, Users, Trophy, Star, Target, Award } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

interface CTAFeature {
  icon: string;
  title: string;
  description: string;
}

interface CTAContent {
  title: string;
  features: CTAFeature[];
  card_title: string;
  card_subtitle: string;
}

const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  shield: Shield,
  users: Users,
  calendar: Calendar,
  trophy: Trophy,
  star: Star,
  target: Target,
  award: Award,
  zap: Zap,
  headphones: Headphones,
};

const defaultContent: CTAContent = {
  title: "Why Choose Us",
  features: [
    { icon: "calendar", title: "Easy Booking", description: "Book courts and slots in seconds with our real-time availability system" },
    { icon: "shield", title: "Secure Payments", description: "Multiple payment options with instant confirmation and digital receipts" },
    { icon: "headphones", title: "24/7 Support", description: "Our team is always ready to help via chat, call, or WhatsApp" },
    { icon: "zap", title: "Instant Access", description: "QR-based entry for members - no waiting, no hassle" },
  ],
  card_title: "Ready to Start Your Journey?",
  card_subtitle: "Join thousands of athletes who train with us. Book your first session today and experience the difference.",
};

export function CTASection() {
  const [content, setContent] = useState<CTAContent>(defaultContent);

  useEffect(() => {
    const fetchContent = async () => {
      const { data, error } = await supabase
        .from('cms_content')
        .select('content')
        .eq('page_key', 'home')
        .maybeSingle();

      if (!error && data?.content) {
        const cmsContent = data.content as { cta?: CTAContent };
        if (cmsContent.cta) {
          setContent(cmsContent.cta);
        }
      }
    };
    fetchContent();
  }, []);

  const getIcon = (iconName: string) => {
    return iconMap[iconName.toLowerCase()] || Star;
  };

  return (
    <section className="py-20 lg:py-28 bg-card">
      <div className="container mx-auto px-4">
        <div className="grid lg:grid-cols-2 gap-12 lg:gap-20 items-center">
          {/* Left - Features */}
          <div>
            <motion.span
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              viewport={{ once: true }}
              className="text-primary font-semibold text-sm uppercase tracking-wider"
            >
              {content.title}
            </motion.span>
            <motion.h2
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="font-display text-3xl md:text-4xl font-bold mt-3 mb-8"
            >
              Everything You Need in One Place
            </motion.h2>

            <div className="grid sm:grid-cols-2 gap-6">
              {content.features.map((feature, i) => {
                const IconComponent = getIcon(feature.icon);
                return (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: i * 0.1 }}
                    className="flex gap-4"
                  >
                    <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                      <IconComponent className="w-6 h-6 text-primary" />
                    </div>
                    <div>
                      <h3 className="font-semibold">{feature.title}</h3>
                      <p className="text-muted-foreground text-sm mt-1">{feature.description}</p>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>

          {/* Right - CTA Card */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            className="relative"
          >
            <div className="absolute inset-0 gradient-hero rounded-3xl blur-3xl opacity-20" />
            <div className="relative bg-gradient-to-br from-primary/10 to-primary/5 border border-primary/20 rounded-3xl p-8 lg:p-12">
              <h3 className="font-display text-2xl lg:text-3xl font-bold">
                {content.card_title}
              </h3>
              <p className="text-muted-foreground mt-4 mb-8">
                {content.card_subtitle}
              </p>

              <div className="flex flex-col sm:flex-row gap-4">
                <Button variant="hero" size="lg" asChild>
                  <Link to="/booking">
                    Book Now
                    <ArrowRight className="w-5 h-5 ml-1" />
                  </Link>
                </Button>
                <Button variant="outline" size="lg" asChild>
                  <Link to="/membership">View Memberships</Link>
                </Button>
              </div>

              {/* Trust badges */}
              <div className="flex items-center gap-6 mt-8 pt-8 border-t border-border/50">
                <div className="text-center">
                  <p className="font-display text-2xl font-bold text-primary">4.9★</p>
                  <p className="text-xs text-muted-foreground">Google Rating</p>
                </div>
                <div className="h-10 w-px bg-border" />
                <div className="text-center">
                  <p className="font-display text-2xl font-bold">500+</p>
                  <p className="text-xs text-muted-foreground">5-Star Reviews</p>
                </div>
                <div className="h-10 w-px bg-border" />
                <div className="text-center">
                  <p className="font-display text-2xl font-bold text-primary">10+</p>
                  <p className="text-xs text-muted-foreground">Years Serving</p>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
