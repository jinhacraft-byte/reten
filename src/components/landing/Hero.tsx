import Link from "next/link";
import { site } from "@/config/site";
import { wrap } from "./Chrome";
import { MiniDemo } from "./MiniDemo";

export function Hero() {
  const { hero } = site;
  return (
    <section className={`${wrap} grid items-center gap-12 py-14 md:grid-cols-[1fr_1.05fr] md:gap-16 md:py-20`}>
      <div>
        <h1 className="font-neat-pen text-[clamp(40px,5.6vw,66px)] leading-[1.22] tracking-[-0.02em]">
          {hero.titleLines.map((line, i) => (
            <span key={line} className="block whitespace-nowrap">
              {i === hero.titleLines.length - 1 ? (
                <span className="marker -ml-2 px-2" style={{ "--hl": "#F4DC74", backgroundSize: "100% 42%", backgroundPosition: "0 84%", backgroundRepeat: "no-repeat" } as React.CSSProperties}>{line}</span>
              ) : line}
            </span>
          ))}
        </h1>
        <p className="mt-6 max-w-[25em] text-[17px] leading-[1.85] text-ink-soft">{hero.body}</p>
        <Link href="/app" className="mt-8 inline-flex h-13 items-center rounded-sm bg-ink px-8 text-[16px] text-paper transition-opacity hover:opacity-85">{hero.cta}</Link>
        <p className="mt-4 text-[13px] text-ink-soft">{hero.note}</p>
      </div>
      <MiniDemo />
    </section>
  );
}
