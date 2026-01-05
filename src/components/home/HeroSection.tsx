import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { ArrowRight, Play, Star, Users, Trophy, Clock, Target, Award, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import heroImage from "@/assets/hero-sports.jpg";

interface HeroStat {
  icon: string;
  value: string;
  label: string;
}

interface HeroContent {
  badge: string;
  title_line1: string;
  title_line2: string;
  subtitle: string;
  stats: HeroStat[];
}

const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  users: Users,
  trophy: Trophy,
  clock: Clock,
  star: Star,
  target: Target,
  award: Award,
  zap: Zap,
};

const defaultContent: HeroContent = {
  badge: "Premium Sports Facility",
  title_line1: "Elevate Your",
  title_line2: "Game Today",
  subtitle: "World-class sports facilities with state-of-the-art equipment, expert coaching, and flexible memberships tailored to your goals.",
  stats: [
    { icon: "users", value: "5000+", label: "Active Members" },
    { icon: "trophy", value: "8+", label: "Sports Available" },
    { icon: "clock", value: "24/7", label: "Open Hours" },
  ],
};

export function HeroSection() {
  const [content, setContent] = useState<HeroContent>(defaultContent);

  useEffect(() => {
    const fetchContent = async () => {
      const { data, error } = await supabase
        .from('cms_content')
        .select('content')
        .eq('page_key', 'home')
        .maybeSingle();

      if (!error && data?.content) {
        const cmsContent = data.content as { hero?: HeroContent };
        if (cmsContent.hero) {
          setContent(cmsContent.hero);
        }
      }
    };
    fetchContent();
  }, []);

  const getIcon = (iconName: string) => {
    return iconMap[iconName.toLowerCase()] || Star;
  };

  return (
    <section className="relative min-h-[90vh] flex items-center overflow-hidden">
      {/* Background Image */}
      <div className="absolute inset-0">
        <img src={heroImage} alt="Sports facility" className="w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-r from-background via-background/90 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-transparent to-transparent" />
      </div>

      <div className="container mx-auto px-4 relative z-10">
        <div className="max-w-3xl">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="space-y-6"
          >
            {/* Badge */}
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20">
              <Star className="w-4 h-4 text-primary" />
              <span className="text-sm font-medium text-primary">{content.badge}</span>
            </div>

            {/* Headline */}
            <h1 className="font-display text-4xl md:text-5xl lg:text-7xl font-bold leading-tight">
              {content.title_line1}
              <span className="text-gradient block bg-secondary text-primary-foreground">{content.title_line2}</span>
            </h1>

            {/* Subheadline */}
            <p className="text-lg md:text-xl text-muted-foreground max-w-xl">
              {content.subtitle}
            </p>

            {/* CTA Buttons */}
            <div className="flex flex-col sm:flex-row gap-4 pt-4">
              <Button variant="hero" size="xl" asChild>
                <Link to="/booking">
                  Book a Slot
                  <ArrowRight className="w-5 h-5 ml-1" />
                </Link>
              </Button>
              <Button variant="heroOutline" size="xl" asChild>
                <Link to="/sports">
                  <Play className="w-5 h-5 mr-1" />
                  Explore Sports
                </Link>
              </Button>
            </div>

            {/* Stats */}
            <div className="flex flex-wrap gap-8 pt-8 border-t border-border/50 mt-8">
              {content.stats.map((stat, i) => {
                const IconComponent = getIcon(stat.icon);
                return (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6, delay: 0.2 + i * 0.1 }}
                    className="flex items-center gap-3"
                  >
                    <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
                      <IconComponent className="w-6 h-6 text-primary" />
                    </div>
                    <div>
                      <p className="font-display font-bold text-2xl">{stat.value}</p>
                      <p className="text-sm text-muted-foreground">{stat.label}</p>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
