import { Navbar } from "@/components/Navbar";
import { AboutSection } from "@/components/AboutSection";
import { UndergroundIntelligenceSection } from "@/components/UndergroundIntelligenceSection";
import { FinalCtaSection } from "@/components/FinalCtaSection";

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-[#0B1220] text-white">
      <Navbar />
      <main className="pt-20">
        <AboutSection />
        <UndergroundIntelligenceSection />
      </main>
      <FinalCtaSection />
    </div>
  );
}
