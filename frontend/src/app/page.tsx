import { Navbar } from "@/components/Navbar";
import { HeroSection } from "@/components/HeroSection";
import { AboutSection } from "@/components/AboutSection";
import { HowItWorksSection } from "@/components/HowItWorksSection";
import { FeaturesSection } from "@/components/FeaturesSection";
import { UndergroundIntelligenceSection } from "@/components/UndergroundIntelligenceSection";
import { EquityComparisonSection } from "@/components/EquityComparisonSection";
import { ArchitectureSection } from "@/components/ArchitectureSection";
import { DashboardPreviewSection } from "@/components/DashboardPreviewSection";
import { TeamSection } from "@/components/TeamSection";
import { FinalCtaSection } from "@/components/FinalCtaSection";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[#0B1220] text-white">
      <Navbar />
      <main>
        <HeroSection />
        <AboutSection />
        <HowItWorksSection />
        <FeaturesSection />
        <UndergroundIntelligenceSection />
        <EquityComparisonSection />
        <ArchitectureSection />
        <DashboardPreviewSection />
        <TeamSection />
      </main>
      <FinalCtaSection />
    </div>
  );
}
