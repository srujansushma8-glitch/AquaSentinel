import { Navbar } from "@/components/Navbar";
import { HeroSection } from "@/components/HeroSection";
import { AboutSection } from "@/components/AboutSection";
import { HowItWorksSection } from "@/components/HowItWorksSection";
import { FeaturesSection } from "@/components/FeaturesSection";
import { ArchitectureSection } from "@/components/ArchitectureSection";
import { TeamSection } from "@/components/TeamSection";
import { FinalCtaSection } from "@/components/FinalCtaSection";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-abyss text-slate-50">
      <Navbar />
      <main>
        <HeroSection />
        <AboutSection />
        <HowItWorksSection />
        <FeaturesSection />
        <ArchitectureSection />
        <TeamSection />
      </main>
      <FinalCtaSection />
    </div>
  );
}
