import { Navbar } from "@/components/Navbar";
import { HeroSection } from "@/components/HeroSection";
import { AboutSection } from "@/components/AboutSection";
import { FeaturesSection } from "@/components/FeaturesSection";
import { HowItWorksSection } from "@/components/HowItWorksSection";
import { UndergroundIntelligenceSection } from "@/components/UndergroundIntelligenceSection";
import { ImpactSection } from "@/components/ImpactSection";
import { EquityComparisonSection } from "@/components/EquityComparisonSection";
import { ArchitectureSection } from "@/components/ArchitectureSection";
import { FinalCtaSection } from "@/components/FinalCtaSection";

export default function HomePage() {
  return (
    <div className="min-h-dvh bg-[#F4F7FA] text-[#06264B]">
      <Navbar />
      <main id="main-content">
        <HeroSection />
        <AboutSection />
        <FeaturesSection />
        <HowItWorksSection />
        <UndergroundIntelligenceSection />
        <ImpactSection />
        <EquityComparisonSection />
        <ArchitectureSection />
      </main>
      <FinalCtaSection />
    </div>
  );
}
