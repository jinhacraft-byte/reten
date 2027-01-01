import { Features } from "@/components/landing/Features";
import { Footer, Nav } from "@/components/landing/Chrome";
import { Hero } from "@/components/landing/Hero";
import { Problems } from "@/components/landing/Problems";
import { Research } from "@/components/landing/Research";

export default function Home() {
  return (
    <div className="min-h-dvh overflow-x-clip bg-[#faf8f4]">
      <Nav />
      <main>
        <Hero />
        <Problems />
        <Features />
        <Research />
      </main>
      <Footer />
    </div>
  );
}
