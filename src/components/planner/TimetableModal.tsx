"use client";

import { Trash2, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { newId } from "@/lib/parser";
import { sampleTimetable } from "@/lib/sample";
import { DAY_END_MIN, DAY_START_MIN, formatClock } from "@/lib/time";
import type { FixedEvent } from "@/types/planner";

const DAYS = [1, 2, 3, 4, 5, 6, 0];
const dayName = (d: number) => "일월화수목금토"[d];

/** "HH:MM" → 플래너 기준 분. 새벽(00~02시)은 전날 밤으로 이어 계산합니다. */
const toMinutes = (value: string, isEnd: boolean) => {
  const [h, m] = value.split(":").map(Number);
  const min = h * 60 + (isEnd ? Math.ceil(m / 10) : Math.floor(m / 10)) * 10;
  return min <= DAY_END_MIN - 1440 ? min + 1440 : min;
};

interface Props { fixed: FixedEvent[]; onChange: (fixed: FixedEvent[]) => void; onClose: () => void }

export function TimetableModal({ fixed, onChange, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const [title, setTitle] = useState("");
  const [days, setDays] = useState<number[]>([]);
  const [start, setStart] = useState("09:00");
  const [end, setEnd] = useState("10:30");
  const [error, setError] = useState("");

  useEffect(() => {
    const el = ref.current;
    el?.showModal();
    return () => el?.close();
  }, []);

  const add = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return setError("일정 이름을 적어 주세요.");
    if (!days.length) return setError("반복할 요일을 골라 주세요.");
    if (!start || !end) return setError("시작과 끝 시각을 골라 주세요.");
    const s = toMinutes(start, false);
    const f = toMinutes(end, true);
    if (s < DAY_START_MIN || f > DAY_END_MIN) return setError("06:00부터 다음 날 02:00 사이로 적어 주세요.");
    if (f <= s) return setError("끝나는 시각이 시작보다 늦어야 해요.");
    const clash = fixed.find((x) => x.days.some((d) => days.includes(d)) && x.start < f && s < x.end);
    if (clash) return setError(`'${clash.title}' 일정과 시간이 겹쳐요.`);
    onChange([...fixed, { id: newId(), title: title.trim(), days, start: s, end: f }]);
    setTitle("");
    setError("");
  };

  const sorted = [...fixed].sort((a, b) => DAYS.indexOf(a.days[0]) - DAYS.indexOf(b.days[0]) || a.start - b.start);
  const field = "h-11 rounded-sm border border-guide bg-transparent px-3 text-[16px] outline-none focus:border-deep";

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && ref.current?.close()}
      aria-labelledby="timetable-title"
      className="m-auto max-h-[88dvh] w-[min(480px,calc(100vw-24px))] overflow-y-auto rounded-sm border border-guide bg-paper p-0 text-ink shadow-[0_20px_60px_-20px_rgb(70_62_48/0.4)]"
    >
      <div className="p-5 sm:p-6">
        <div className="flex items-start justify-between">
          <div>
            <h2 id="timetable-title" className="text-[18px]">고정 시간표</h2>
            <p className="mt-1 text-[13px] text-ink-soft">수업, 알바, 통학 시간은 자동으로 피해서 배치해요.</p>
          </div>
          <button aria-label="닫기" onClick={() => ref.current?.close()} className="-mr-2 -mt-2 grid size-10 place-items-center text-ink-soft"><X size={18} strokeWidth={1.5} /></button>
        </div>

        <form onSubmit={add} className="mt-5 grid gap-2.5">
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="예: 카페 알바" aria-label="일정 이름" className={`${field} font-neat-pen`} />
          <div className="grid grid-cols-7 gap-1" role="group" aria-label="반복 요일">
            {DAYS.map((d) => (
              <button type="button" key={d} aria-pressed={days.includes(d)} onClick={() => setDays(days.includes(d) ? days.filter((x) => x !== d) : [...days, d])} className="h-10 rounded-sm border border-guide text-[14px] text-ink-soft aria-pressed:border-deep aria-pressed:bg-sub aria-pressed:text-ink">
                {dayName(d)}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
            <input type="time" step={600} value={start} onChange={(e) => setStart(e.target.value)} aria-label="시작 시각" className={`${field} min-w-0 tabular-nums`} />
            <span className="text-ink-soft">–</span>
            <input type="time" step={600} value={end} onChange={(e) => setEnd(e.target.value)} aria-label="끝 시각" className={`${field} min-w-0 tabular-nums`} />
          </div>
          {error && <p role="alert" className="text-[13px] text-[#a8434f]">{error}</p>}
          <button className="h-11 rounded-sm bg-deep text-[14px] text-paper">일정 추가</button>
        </form>

        <ul className="mt-5 border-t border-guide">
          {sorted.map((f) => (
            <li key={f.id} className="flex min-h-11 items-center gap-3 border-b border-guide text-[14px]">
              <span className="w-14 shrink-0 text-ink-soft">{DAYS.filter((d) => f.days.includes(d)).map(dayName).join("·")}</span>
              <span className="min-w-0 flex-1 truncate font-neat-pen text-[16px]">{f.title}</span>
              <span className="font-stationery text-[13px] tabular-nums text-ink-soft">{formatClock(f.start)}–{formatClock(f.end)}</span>
              <button aria-label={`${f.title} 삭제`} onClick={() => onChange(fixed.filter((x) => x.id !== f.id))} className="grid size-9 place-items-center text-ink-soft hover:text-ink"><Trash2 size={14} strokeWidth={1.5} /></button>
            </li>
          ))}
          {!fixed.length && <li className="py-5 text-center text-[14px] text-ink-soft">아직 고정된 일정이 없어요.</li>}
        </ul>
        <div className="mt-3 flex justify-between text-[13px] text-deep">
          <button className="h-9 underline underline-offset-4" onClick={() => onChange(sampleTimetable())}>예시 시간표로 바꾸기</button>
          <button className="h-9 underline underline-offset-4 disabled:opacity-40" disabled={!fixed.length} onClick={() => onChange([])}>초기화</button>
        </div>
      </div>
    </dialog>
  );
}
