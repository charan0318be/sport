import { Layout } from "@/components/Layout";
import { HeroSection } from "@/components/home/HeroSection";
import { SportsSection } from "@/components/home/SportsSection";
import { MembershipSection } from "@/components/home/MembershipSection";
import { CTASection } from "@/components/home/CTASection";

const Index = () => {
  return (
    <Layout>
      <HeroSection />
      <SportsSection />
      <MembershipSection />
      <CTASection />
    </Layout>
  );
};

export default Index;
