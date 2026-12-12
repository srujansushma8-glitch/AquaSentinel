import { Navbar } from "@/components/Navbar";
import { FeaturesSection } from "@/components/FeaturesSection";
import { HowItWorksSection } from "@/components/HowItWorksSection";
import { EquityComparisonSection } from "@/components/EquityComparisonSection";
import { FinalCtaSection } from "@/components/FinalCtaSection";

export default function FeaturesPage() {
  return (
    <div className="min-h-screen bg-[#0B1220] text-white">
      <Navbar />
      <main className="pt-20">
        <FeaturesSection />
        <HowItWorksSection />
        <EquityComparisonSection />
      </main>
      <FinalCtaSection />
    </div>
  );
}
