import { Navbar } from "@/components/Navbar";
import { TeamSection } from "@/components/TeamSection";
import { FinalCtaSection } from "@/components/FinalCtaSection";

export default function TeamPage() {
  return (
    <div className="min-h-screen bg-[#0B1220] text-white">
      <Navbar />
      <main className="pt-20">
        <TeamSection />
      </main>
      <FinalCtaSection />
    </div>
  );
}
