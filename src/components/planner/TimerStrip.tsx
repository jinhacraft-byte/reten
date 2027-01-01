"use client";

import { timerMinutes } from "@/lib/actions";
import { useClock } from "@/lib/store";
import type { TimerState } from "@/types/planner";

interface Props { timer: TimerState; title: string; onBonus: () => void; onStop: () => void }

export function TimerStrip({ timer, title, onBonus, onStop }: Props) {
  const now = useClock(1000);
  const sec = Math.floor(timerMinutes(timer, now) * 60);
  const two = (n: number) => String(n).padStart(2, "0");
  return (
    <div className="sticky top-0 z-20 flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-guide bg-sub px-4 py-2 md:px-7">
      <span className="font-stationery text-[20px] font-light tabular-nums text-deep" role="timer">
        {two(Math.floor(sec / 3600))}:{two(Math.floor(sec / 60) % 60)}:{two(sec % 60)}
      </span>
      <span className="min-w-0 flex-1 truncate font-neat-pen text-[15px]">{title}</span>
      <div className="flex gap-1.5 text-[13px]">
        <button onClick={onBonus} className="h-9 whitespace-nowrap rounded-sm border border-deep/40 bg-paper px-3 text-deep">+10분 채우기</button>
        <button onClick={onStop} className="h-9 whitespace-nowrap rounded-sm px-2 text-ink-soft hover:text-ink">멈추기</button>
      </div>
    </div>
  );
}
