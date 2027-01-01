import type { CSSProperties, ReactNode } from "react";
import { category } from "@/lib/categories";
import type { CategoryId } from "@/types/planner";
import { wrap } from "./Chrome";

/** 6칸 한 줄짜리 작은 타임테이블 조각 */
function Strip({ hour, children }: { hour: string; children?: ReactNode }) {
  return (
    <div className="flex h-8 border-b border-guide">
      <span className="grid w-8 place-items-center font-stationery text-[13px] font-light tabular-nums text-ink-soft">{hour}</span>
      <div className="relative grid flex-1 grid-cols-6 border-l border-guide">
        {[0, 1, 2, 3, 4, 5].map((c) => <i key={c} className="border-r border-grid last:border-0" />)}
        {children}
      </div>
    </div>
  );
}
const span = (from: number, len: number): CSSProperties => ({ left: `calc(${(from / 6) * 100}% + 2px)`, width: `calc(${(len / 6) * 100}% - 4px)` });

function Dashed({ cat, from, len, label, faded }: { cat: CategoryId; from: number; len: number; label?: string; faded?: boolean }) {
  const c = category(cat);
  return (
    <span className={`absolute inset-y-[2px] flex items-center truncate rounded-[3px] border-[1.2px] border-dashed px-1.5 font-neat-pen text-[13px] ${faded ? "line-through opacity-45" : ""}`} style={{ ...span(from, len), borderColor: c.line, background: `color-mix(in srgb, ${c.hl} 11%, transparent)` }}>{label}</span>
  );
}
function Mark({ cat, from, len, label }: { cat: CategoryId; from: number; len: number; label?: string }) {
  return (
    <span className="marker absolute inset-y-[6px] flex items-center truncate rounded-[3px] px-1.5 font-neat-pen text-[13px]" style={{ ...span(from, len), "--hl": category(cat).hl } as CSSProperties}>{label}</span>
  );
}

const PARSED: [CategoryId, string, string][] = [
  ["major", "전공 3장 복습", "60m"],
  ["language", "토익 단어", "40m"],
  ["exercise", "저녁 헬스", "60m"],
];

const CARDS: { title: string; body: string; art: ReactNode }[] = [
  {
    title: "입력 딸깍",
    body: "한 줄로 던져도 할 일과 시간, 카테고리를 알아서 나눠요. 시간을 안 적으면 어울리는 만큼 잡아 둬요.",
    art: (
      <div className="w-full">
        <p className="border-b border-ink/50 pb-1.5 font-neat-pen text-[15px]">전공 3장 복습 60분, 토익 단어, 저녁 헬스 1시간</p>
        {PARSED.map(([cat, title, min]) => (
          <div key={title} className="flex h-8 items-center gap-2 border-b border-guide font-neat-pen text-[15px]">
            <i className="h-3.5 w-2 rounded-[1px]" style={{ background: category(cat).hl }} />
            <span className="flex-1">{title}</span>
            <span className="font-stationery text-[13px] tabular-nums text-ink-soft">{min}</span>
          </div>
        ))}
      </div>
    ),
  },
  {
    title: "현실 시간 보정",
    body: "60분이라고 적은 과제를 평소 90분에 끝냈다면, 다음엔 처음부터 90분을 비워 둬요.",
    art: (
      <div className="w-full">
        <Strip hour="15"><Dashed cat="assignment" from={0} len={6} label="예상 60m" /></Strip>
        <div className="h-3" />
        <Strip hour="15"><Dashed cat="assignment" from={0} len={6} label="보정 90m" /></Strip>
        <Strip hour="16"><Dashed cat="assignment" from={0} len={3} /></Strip>
      </div>
    ),
  },
  {
    title: "마일드라이너 기록",
    body: "계획은 점선, 실제는 형광펜. 타이머로 채우거나 직접 드래그해 칠하면 둘의 차이가 바로 보여요.",
    art: (
      <div className="w-full">
        <Strip hour="09"><Dashed cat="language" from={0} len={3} /><Mark cat="language" from={0} len={4} label="토익 단어" /></Strip>
        <Strip hour="10"><Dashed cat="major" from={0} len={6} /><Mark cat="major" from={1} len={5} label="전공 3장 복습" /></Strip>
        <Strip hour="11"><Mark cat="major" from={0} len={2} /><Dashed cat="reading" from={3} len={3} label="소설 읽기" /></Strip>
      </div>
    ),
  },
  {
    title: "지금부터 다시 짜기",
    body: "오후 두 시에 일어났다면 두 시부터. 남은 일만 다시 놓고, 못 들어간 일은 내일로 옮겨 둬요.",
    art: (
      <div className="w-full">
        <Strip hour="10"><Dashed cat="assignment" from={0} len={6} label="마케팅 과제" faded /></Strip>
        <div className="my-1.5 flex items-center gap-2 font-stationery text-[12px] tabular-nums"><span className="size-1.5 rounded-full bg-ink" />14:00<span className="h-px flex-1 bg-ink" /></div>
        <Strip hour="14"><Dashed cat="assignment" from={0} len={6} label="마케팅 과제" /></Strip>
      </div>
    ),
  },
];

export function Features() {
  return (
    <section id="features" className={`${wrap} scroll-mt-4 py-16 md:py-24`}>
      <h2 className="max-w-[20ch] font-neat-pen text-[clamp(27px,3.4vw,38px)] leading-[1.4]">짜고, 기록하고, 수습하는 일을 딸깍으로</h2>
      <div className="mt-10 grid gap-px border border-guide bg-guide sm:grid-cols-2">
        {CARDS.map((c) => (
          <article key={c.title} className="flex min-w-0 flex-col bg-[#faf8f4]">
            <div aria-hidden className="flex h-52 items-center bg-paper px-6 md:px-10">{c.art}</div>
            <div className="border-t border-guide px-6 py-6 md:px-10 md:py-7">
              <h3 className="font-neat-pen text-[21px]">{c.title}</h3>
              <p className="mt-2 max-w-[26em] text-[15px] leading-7 text-ink-soft">{c.body}</p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
