"use client";

import { useEffect, useRef } from "react";
import { FEEDBACK } from "@/lib/actions";
import { formatDuration } from "@/lib/time";
import type { QuickFeedback } from "@/types/planner";

interface Props {
  baseline: number;
  recorded: number;
  onPick: (f: QuickFeedback) => void;
  onClose: () => void;
}

/** 완료 버튼 아래에 열리는 체감 기록 팝오버 */
export function QuickLogModal({ baseline, recorded, onPick, onClose }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    el?.querySelector("button")?.focus({ preventScroll: true });
    el?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    const onDown = (e: PointerEvent) => {
      const t = e.target as Element;
      // 완료 버튼 자체는 스스로 토글하므로 제외
      if (!el?.contains(t) && !t.closest("[data-quicklog-toggle]")) onClose();
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [onClose]);

  return (
    <div
      ref={ref}
      role="dialog"
      aria-label="실제로 걸린 시간 기록"
      className="absolute inset-x-0 top-full z-30 mt-1 scroll-mb-24 rounded-sm border border-guide bg-paper p-3 shadow-[0_8px_24px_-8px_rgb(70_62_48/0.28)]"
    >
      <p className="mb-2 text-[13px] text-ink-soft">{formatDuration(baseline)} 잡았는데, 실제로는 어땠나요?</p>
      <div className="grid grid-cols-2 gap-1.5">
        {FEEDBACK.map((f) => (
          <button key={f.id} onClick={() => onPick(f.id)} className="flex min-h-11 items-center justify-between gap-1 rounded-sm border border-guide px-2.5 text-left text-[13px] hover:border-deep hover:bg-sub">
            <span>{f.label}</span>
            <span className="font-stationery text-[12px] tabular-nums text-ink-soft">{f.delta ? `${f.delta > 0 ? "+" : "−"}${Math.abs(f.delta)}m` : `${baseline}m`}</span>
          </button>
        ))}
        {recorded > 0 && (
          <button onClick={() => onPick("asRecorded")} className="col-span-2 flex min-h-11 items-center justify-between rounded-sm border border-guide px-2.5 text-[13px] hover:border-deep hover:bg-sub">
            <span>지금까지 칠한 만큼</span>
            <span className="font-stationery text-[12px] tabular-nums text-ink-soft">{recorded}m</span>
          </button>
        )}
      </div>
    </div>
  );
}
