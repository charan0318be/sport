import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

interface Sport {
  id: string;
  name: string;
  description: string | null;
  image_url: string | null;
  courts: { id: string }[];
}

export function SportsSection() {
  const [sports, setSports] = useState<Sport[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchSports = async () => {
      const { data, error } = await supabase
        .from('sports')
        .select('*, courts(id)')
        .eq('is_active', true)
        .order('name')
        .limit(6);

      if (!error && data) {
        setSports(data);
      }
      setIsLoading(false);
    };

    fetchSports();
  }, []);

  const defaultImage = "https://images.unsplash.com/photo-1461896836934-ffe607ba8211?w=600&q=80";

  return (
    <section className="py-20 lg:py-28 bg-gradient-to-b from-background to-card">
      <div className="container mx-auto px-4">
        {/* Header */}
        <div className="text-center max-w-2xl mx-auto mb-16">
          <motion.span
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            className="text-primary font-semibold text-sm uppercase tracking-wider"
          >
            Our Facilities
          </motion.span>
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="font-display text-3xl md:text-4xl lg:text-5xl font-bold mt-3"
          >
            World-Class Sports
          </motion.h2>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1 }}
            className="text-muted-foreground mt-4 text-lg"
          >
            From turf to pool, we've got everything you need to stay fit and have fun
          </motion.p>
        </div>

        {/* Sports Grid */}
        {isLoading ? (
          <div className="text-center py-12 text-muted-foreground">Loading sports...</div>
        ) : sports.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">No sports available yet</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {sports.map((sport, i) => (
              <motion.div
                key={sport.id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
              >
                <Link
                  to="/sports"
                  className="group block relative h-80 rounded-2xl overflow-hidden hover-lift"
                >
                  {/* Image */}
                  <img
                    src={sport.image_url || defaultImage}
                    alt={sport.name}
                    className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = defaultImage;
                    }}
                  />
                  
                  {/* Overlay */}
                  <div className="absolute inset-0 bg-gradient-to-t from-background via-background/40 to-transparent" />
                  
                  {/* Content */}
                  <div className="absolute bottom-0 left-0 right-0 p-6">
                    <div className="flex items-end justify-between">
                      <div>
                        <h3 className="font-display text-xl font-bold">{sport.name}</h3>
                        <p className="text-muted-foreground text-sm mt-1">
                          {sport.description || "Premium facilities available"}
                        </p>
                        <p className="text-primary text-sm font-medium mt-2">
                          {sport.courts?.length || 0} courts available
                        </p>
                      </div>
                      <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center group-hover:bg-primary transition-colors">
                        <ArrowRight className="w-5 h-5 text-primary group-hover:text-primary-foreground transition-colors" />
                      </div>
                    </div>
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
