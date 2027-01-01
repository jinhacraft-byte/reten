"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { addDays, daysBetween, fromDateKey } from "@/lib/time";
import type { PlannerState } from "@/types/planner";

export const formatDate = (key: string) => {
  const d = fromDateKey(key);
  return `${d.getFullYear()}. ${d.getMonth() + 1}. ${d.getDate()}. ${"일월화수목금토"[d.getDay()]}요일`;
};
export const formatDday = (from: string, to: string) => {
  const n = daysBetween(from, to);
  return n === 0 ? "D-DAY" : n > 0 ? `D-${n}` : `D+${-n}`;
};

/** 글자를 누르면 브라우저 기본 달력이 열립니다. */
function DatePick({ value, onChange, label, children }: {
  value: string; onChange: (v: string) => void; label: string; children: React.ReactNode;
}) {
  return (
    <span className="relative inline-block focus-within:outline-[1.5px] focus-within:outline-offset-2 focus-within:outline-deep">
      {children}
      <input
        type="date"
        aria-label={label}
        value={value}
        onChange={(e) => e.target.value && onChange(e.target.value)}
        onClick={(e) => e.currentTarget.showPicker?.()}
        className="absolute inset-0 size-full cursor-pointer opacity-0"
      />
    </span>
  );
}

interface Props {
  date: string;
  today: string;
  onDate: (date: string) => void;
  dday: PlannerState["dday"];
  onDday: (dday: PlannerState["dday"]) => void;
  comment: string;
  onComment: (v: string) => void;
  totalMin: number;
}

export const clockText = (min: number) => `${Math.floor(min / 60)}H ${String(min % 60).padStart(2, "0")}M`;

export function NotebookHeader({ date, today, onDate, dday, onDday, comment, onComment, totalMin }: Props) {
  const cell = "px-4 py-2.5 md:px-7";
  const target = dday?.date ?? addDays(today, 30);
  const navBtn = "grid size-8 place-items-center text-ink-soft hover:text-ink";
  return (
    <header className="grid grid-cols-2 border-b border-guide md:grid-cols-[1.25fr_1fr_1.5fr_0.75fr]">
      <div className={`${cell} col-span-2 border-b border-guide md:col-span-1 md:border-b-0 md:border-r`}>
        <div className="label-caps">Date</div>
        <div className="-ml-2 flex items-center">
          <button className={navBtn} aria-label="이전 날" onClick={() => onDate(addDays(date, -1))}><ChevronLeft size={16} strokeWidth={1.5} /></button>
          <DatePick value={date} onChange={onDate} label="날짜 고르기">
            <span className="whitespace-nowrap font-neat-pen text-[16px]">{formatDate(date)}</span>
          </DatePick>
          <button className={navBtn} aria-label="다음 날" onClick={() => onDate(addDays(date, 1))}><ChevronRight size={16} strokeWidth={1.5} /></button>
          {date !== today && (
            <button onClick={() => onDate(today)} className="ml-1 h-8 whitespace-nowrap px-1 text-[12px] text-deep underline underline-offset-4">오늘로</button>
          )}
        </div>
      </div>
      <div className={`${cell} border-r border-guide`}>
        <div className="label-caps">D-day</div>
        <div className="flex h-8 items-center gap-2">
          <DatePick value={target} onChange={(d) => onDday({ label: dday?.label ?? "", date: d })} label="디데이 날짜 고르기">
            <span className="whitespace-nowrap font-stationery text-[16px] tabular-nums text-deep">{dday ? formatDday(date, dday.date) : "D-–"}</span>
          </DatePick>
          <input
            value={dday?.label ?? ""}
            onChange={(e) => onDday({ label: e.target.value, date: target })}
            placeholder="무엇까지?"
            aria-label="디데이 이름"
            className="w-full min-w-0 bg-transparent font-neat-pen text-[16px] outline-none placeholder:text-ink-soft/60"
          />
        </div>
      </div>
      <div className={`${cell} order-last col-span-2 border-t border-guide md:order-none md:col-span-1 md:border-r md:border-t-0`}>
        <label className="label-caps block" htmlFor="comment">Comment</label>
        <input
          id="comment"
          value={comment}
          onChange={(e) => onComment(e.target.value)}
          placeholder="오늘의 한 줄"
          className="h-8 w-full bg-transparent font-neat-pen text-[16px] outline-none placeholder:text-ink-soft/60"
        />
      </div>
      <div className={cell}>
        <div className="label-caps">Total time</div>
        <div className="flex h-8 items-center whitespace-nowrap font-stationery text-[18px] font-light tabular-nums">{clockText(totalMin)}</div>
      </div>
    </header>
  );
}
