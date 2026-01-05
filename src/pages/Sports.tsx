import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { Layout } from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { ArrowRight, Star } from "lucide-react";

interface Sport {
  id: string;
  name: string;
  description: string | null;
  image_url: string | null;
  hourly_rate: number;
  courts: { id: string }[];
}

const Sports = () => {
  const [sports, setSports] = useState<Sport[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchSports = async () => {
      const { data, error } = await supabase
        .from('sports')
        .select('*, courts(id)')
        .eq('is_active', true)
        .order('name');

      if (!error && data) {
        setSports(data);
      }
      setIsLoading(false);
    };

    fetchSports();
  }, []);

  const defaultImage = "https://images.unsplash.com/photo-1461896836934- voices-5fcd01c9a9b0?w=800&q=80";

  return (
    <Layout>
      <div className="min-h-screen py-8">
        <div className="container mx-auto px-4">
          {/* Header */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center max-w-3xl mx-auto mb-12"
          >
            <span className="text-primary font-semibold text-sm uppercase tracking-wider">
              Our Sports
            </span>
            <h1 className="font-display text-3xl md:text-5xl font-bold mt-3">
              World-Class Facilities
            </h1>
            <p className="text-muted-foreground mt-4 text-lg">
              From turf to pool, we offer premium facilities for every sport enthusiast
            </p>
          </motion.div>

          {isLoading ? (
            <div className="text-center py-12 text-muted-foreground">Loading sports...</div>
          ) : sports.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">No sports available</div>
          ) : (
            <div className="space-y-8">
              {sports.map((sport, i) => (
                <motion.div
                  key={sport.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.1 }}
                  className="bg-card rounded-2xl overflow-hidden border border-border"
                >
                  <div className={`grid lg:grid-cols-2 gap-0 ${i % 2 === 1 ? "lg:[&>*:first-child]:order-2" : ""}`}>
                    {/* Image */}
                    <div className="relative h-64 lg:h-80">
                      <img
                        src={sport.image_url || defaultImage}
                        alt={sport.name}
                        className="absolute inset-0 w-full h-full object-cover"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = defaultImage;
                        }}
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-background/80 to-transparent lg:hidden" />
                    </div>

                    {/* Content */}
                    <div className="p-6 lg:p-10 flex flex-col justify-center">
                      <div className="flex items-center gap-3 mb-4">
                        <div className="flex items-center gap-1 text-accent">
                          <Star className="w-4 h-4 fill-current" />
                          <span className="font-semibold text-sm">4.8</span>
                        </div>
                        <span className="text-muted-foreground text-sm">
                          ({sport.courts?.length || 0} courts available)
                        </span>
                      </div>

                      <h2 className="font-display text-2xl lg:text-3xl font-bold">
                        {sport.name}
                      </h2>
                      <p className="text-muted-foreground mt-3">
                        {sport.description || "Experience world-class facilities and equipment."}
                      </p>

                      {/* Price & CTA */}
                      <div className="flex items-center justify-between mt-8 pt-6 border-t border-border">
                        <div>
                          <p className="text-sm text-muted-foreground">Starting from</p>
                          <p className="font-display text-2xl font-bold text-primary">
                            ₹{sport.hourly_rate}/hour
                          </p>
                        </div>
                        <Button variant="hero" asChild>
                          <Link to="/booking">
                            Book Now
                            <ArrowRight className="w-4 h-4 ml-1" />
                          </Link>
                        </Button>
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
};

export default Sports;
