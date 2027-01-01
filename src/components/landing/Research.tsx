import { site } from "@/config/site";
import { wrap } from "./Chrome";

function ResearchLink({ label, detail, url, primary }: { label: string; detail: string; url: string; primary?: boolean }) {
  const base = "flex h-13 w-full items-center justify-center rounded-sm px-6 text-[15px]";
  return (
    <div>
      {url ? (
        <a href={url} target="_blank" rel="noopener noreferrer" className={`${base} ${primary ? "bg-ink text-paper hover:opacity-85" : "border border-ink/50 hover:bg-paper"}`}>{label}</a>
      ) : (
        <button disabled className={`${base} border border-dashed border-ink/35 text-ink-soft`}>{label} (준비 중)</button>
      )}
      <p className="mt-2 text-[13px] text-ink-soft">{detail}</p>
    </div>
  );
}

export function Research() {
  const { research } = site;
  return (
    <section id="research" className="scroll-mt-4 border-t border-guide bg-[#f3f0e9]">
      <div className={`${wrap} grid gap-10 py-16 md:grid-cols-[1.3fr_1fr] md:items-center md:gap-20 md:py-20`}>
        <div>
          <h2 className="font-neat-pen text-[clamp(27px,3.4vw,38px)] leading-[1.4]">{research.title}</h2>
          <p className="mt-4 max-w-[27em] text-[16px] leading-[1.85] text-ink-soft">{research.body}</p>
        </div>
        <div className="grid gap-5">
          <ResearchLink {...research.survey} primary />
          <ResearchLink {...research.interview} />
        </div>
      </div>
    </section>
  );
}
