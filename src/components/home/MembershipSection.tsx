import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { Check, Zap, Crown, Star } from "lucide-react";
import { Button } from "@/components/ui/button";

const plans = [
  {
    name: "Day Pass",
    price: "₹299",
    period: "per day",
    description: "Perfect for occasional visits",
    icon: Zap,
    features: [
      "Access to all facilities",
      "Equipment rental included",
      "Locker room access",
      "Valid for single day",
    ],
    popular: false,
  },
  {
    name: "Monthly Pro",
    price: "₹2,999",
    period: "per month",
    description: "Most popular choice",
    icon: Star,
    features: [
      "Unlimited facility access",
      "Priority slot booking",
      "2 guest passes/month",
      "Personal trainer session",
      "10% off on coaching",
    ],
    popular: true,
  },
  {
    name: "Annual Elite",
    price: "₹24,999",
    period: "per year",
    description: "Best value for dedicated athletes",
    icon: Crown,
    features: [
      "Everything in Monthly Pro",
      "Unlimited guest passes",
      "Free coaching sessions",
      "Priority event access",
      "Exclusive member events",
      "Save ₹11,000/year",
    ],
    popular: false,
  },
];

export function MembershipSection() {
  return (
    <section className="py-20 lg:py-28">
      <div className="container mx-auto px-4">
        {/* Header */}
        <div className="text-center max-w-2xl mx-auto mb-16">
          <motion.span
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            className="text-primary font-semibold text-sm uppercase tracking-wider"
          >
            Membership Plans
          </motion.span>
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="font-display text-3xl md:text-4xl lg:text-5xl font-bold mt-3"
          >
            Choose Your Path
          </motion.h2>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1 }}
            className="text-muted-foreground mt-4 text-lg"
          >
            Flexible plans designed to match your fitness goals and budget
          </motion.p>
        </div>

        {/* Plans Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8 max-w-5xl mx-auto">
          {plans.map((plan, i) => (
            <motion.div
              key={plan.name}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              className={`relative rounded-2xl p-6 lg:p-8 ${
                plan.popular
                  ? "bg-gradient-to-b from-primary/20 to-primary/5 border-2 border-primary shadow-glow"
                  : "bg-card border border-border"
              }`}
            >
              {plan.popular && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-4 py-1 rounded-full gradient-hero text-xs font-bold text-primary-foreground">
                  MOST POPULAR
                </div>
              )}

              {/* Icon */}
              <div className={`w-14 h-14 rounded-xl flex items-center justify-center mb-6 ${
                plan.popular ? "gradient-hero" : "bg-secondary"
              }`}>
                <plan.icon className={`w-7 h-7 ${plan.popular ? "text-primary-foreground" : "text-primary"}`} />
              </div>

              {/* Plan Info */}
              <h3 className="font-display text-xl font-bold">{plan.name}</h3>
              <p className="text-muted-foreground text-sm mt-1">{plan.description}</p>

              {/* Price */}
              <div className="mt-6 mb-8">
                <span className="font-display text-4xl font-bold">{plan.price}</span>
                <span className="text-muted-foreground ml-2">{plan.period}</span>
              </div>

              {/* Features */}
              <ul className="space-y-3 mb-8">
                {plan.features.map((feature) => (
                  <li key={feature} className="flex items-start gap-3 text-sm">
                    <Check className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                    <span className="text-muted-foreground">{feature}</span>
                  </li>
                ))}
              </ul>

              {/* CTA */}
              <Button
                variant={plan.popular ? "hero" : "outline"}
                className="w-full"
                size="lg"
                asChild
              >
                <Link to="/membership">Get Started</Link>
              </Button>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
