import { Header } from "@/components/sections/Header";
import { Hero } from "@/components/sections/Hero";
import { About } from "@/components/sections/About";
import { ProgramSection } from "@/components/sections/ProgramSection";
import { Gallery } from "@/components/sections/Gallery";
import { Contact } from "@/components/sections/Contact";
import { Footer } from "@/components/sections/Footer";
import { Marquee } from "@/components/ui/Marquee";
import { MobileApplyBar } from "@/components/ui/MobileApplyBar";
import { SmoothScroll } from "@/components/ui/SmoothScroll";
import { ProgramsProvider } from "@/lib/programs";
import { getPrograms } from "@/lib/store";

// 관리 화면에서 저장하면 바로 갱신되고, 그 외엔 1시간마다 새로 읽는다
export const revalidate = 3600;

export default async function Home() {
  const programs = await getPrograms();
  return (
    <ProgramsProvider programs={programs}>
      <SmoothScroll />
      <Header />
      <main className="overflow-x-clip">
        <Hero />
        <About />
        <Marquee />
        <ProgramSection type="sowhat" />
        <ProgramSection type="whatso" />
        <Gallery />
        <Marquee tone="amber" tilt={1.5} />
        <Contact />
      </main>
      <Footer />
      <MobileApplyBar />
    </ProgramsProvider>
  );
}
