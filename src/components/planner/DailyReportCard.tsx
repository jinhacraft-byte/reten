"use client";

import type { summarize } from "@/lib/actions";
import { DEFAULT_FACTORS, formatFactor } from "@/lib/calibration";
import { CATEGORIES } from "@/lib/categories";
import type { Calibration } from "@/types/planner";
import { clockText } from "./NotebookHeader";

interface Props { summary: ReturnType<typeof summarize>; calibration: Calibration; onResetCalibration: () => void }

export function DailyReportCard({ summary, calibration, onResetCalibration }: Props) {
  const learned = CATEGORIES.some((c) => calibration[c.id].samples > 0);
  return (
    <section aria-label="오늘의 기록" className="grid rounded-sm border border-guide bg-paper md:grid-cols-[1.1fr_1fr]">
      <div className="p-5 md:p-7">
        <div className="flex gap-10">
          <div>
            <div className="label-caps">Total time</div>
            <div className="mt-1 whitespace-nowrap font-stationery text-[28px] font-light tabular-nums">{clockText(summary.totalMin)}</div>
          </div>
          <div>
            <div className="text-[12px] text-ink-soft">달성률</div>
            <div className="mt-1 whitespace-nowrap font-stationery text-[28px] font-light tabular-nums">
              {summary.rate}<span className="text-[16px]">%</span>
              <span className="ml-2 text-[13px] text-ink-soft">{summary.doneCount} / {summary.activeCount}</span>
            </div>
          </div>
        </div>
        <p className="mt-4 font-neat-pen text-[17px] leading-7">{summary.insight}</p>
      </div>
      <div className="border-t border-guide p-5 md:border-l md:border-t-0 md:p-7">
        <div className="flex items-baseline justify-between">
          <h2 className="text-[14px]">내 시간은 평소 몇 배로 흐를까</h2>
          {learned && <button onClick={onResetCalibration} className="text-[12px] text-ink-soft underline underline-offset-4">초기값으로</button>}
        </div>
        <ul className="mt-3 grid grid-cols-2 gap-x-6">
          {CATEGORIES.map((c) => {
            const { factor, samples } = calibration[c.id];
            return (
              <li key={c.id} className="flex h-9 items-center gap-2 border-b border-grid text-[13px]" title={samples ? `기록 ${samples}회 반영, 초기값 ${DEFAULT_FACTORS[c.id]}x` : "아직 기본값이에요"}>
                <span className="h-3.5 w-2 rounded-[1px]" style={{ background: c.hl }} />
                <span className="flex-1">{c.label}</span>
                {samples > 0 && <span className="text-[11px] text-ink-soft">{samples}회</span>}
                <span className={`font-stationery text-[14px] tabular-nums ${samples ? "text-deep" : "text-ink-soft"}`}>{formatFactor(factor)}x</span>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
