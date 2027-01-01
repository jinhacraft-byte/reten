"use client";

import { Eraser } from "lucide-react";
import { useRef, useState } from "react";
import { paintRange } from "@/lib/actions";
import { category } from "@/lib/categories";
import { SLOT_COUNT, formatSlot } from "@/lib/time";
import type { FixedEvent, SlotMap, Task } from "@/types/planner";
import { TimeGridView } from "./TimeGridView";

export type Pen = { kind: "task"; id: string } | { kind: "eraser" } | null;
export type SimId = "now" | "morning" | "late" | "evening";

export const SIMS: { id: SimId; label: string; minutes: number | null }[] = [
  { id: "now", label: "현재", minutes: null },
  { id: "morning", label: "08:00 아침", minutes: 8 * 60 },
  { id: "late", label: "14:00 늦잠", minutes: 14 * 60 },
  { id: "evening", label: "19:00 저녁", minutes: 19 * 60 },
];

interface Props {
  tasks: Task[];
  plan: SlotMap;
  record: SlotMap;
  fixed: (FixedEvent | null)[];
  nowSlot: number | null;
  sim: SimId;
  onSim: (id: SimId) => void;
  simEnabled: boolean;
  pen: Pen;
  onPen: (pen: Pen) => void;
  onRecord: (record: SlotMap) => void;
  onNeedPen: () => void;
}

export function TimeTableGrid(props: Props) {
  const { tasks, plan, record, fixed, nowSlot, sim, onSim, simEnabled, pen, onPen, onRecord, onNeedPen } = props;
  const drag = useRef<{ base: SlotMap; anchor: number; erase: boolean; last: number } | null>(null);
  const [cursor, setCursor] = useState<number | null>(null);
  const penId = pen?.kind === "task" ? pen.id : null;

  const slotAt = (x: number, y: number) => {
    const v = document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-slot]")?.dataset.slot;
    return v === undefined ? null : Number(v);
  };
  const shouldErase = (slot: number) => pen?.kind === "eraser" || record[slot] === penId;
  const paint = (base: SlotMap, a: number, b: number, erase: boolean) =>
    onRecord(paintRange(base, a, b, penId, erase, (i) => fixed[i] !== null));

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    const slot = slotAt(e.clientX, e.clientY);
    if (slot === null) return;
    if (!pen) return; // 탭은 onClick에서 안내 (스크롤과 구분)
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { base: record, anchor: slot, erase: shouldErase(slot), last: slot };
    paint(record, slot, slot, drag.current.erase);
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const slot = slotAt(e.clientX, e.clientY);
    if (slot === null || slot === d.last) return;
    d.last = slot;
    paint(d.base, d.anchor, slot, d.erase);
  };
  const endDrag = () => {
    drag.current = null;
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -6, ArrowDown: 6 }[e.key];
    const at = cursor ?? nowSlot ?? 0;
    if (step) {
      e.preventDefault();
      setCursor(Math.min(SLOT_COUNT - 1, Math.max(0, at + step)));
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      if (!pen) return onNeedPen();
      paint(record, at, at, shouldErase(at));
      setCursor(at);
    }
  };

  return (
    <section aria-label="10분 타임테이블" className="flex flex-col">
      <div className="flex min-h-8 flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <h2 className="label-caps">Time table</h2>
        <div className="flex items-center text-[12px]" role="group" aria-label="시간 테스트">
          <span className="mr-1.5 hidden text-ink-soft sm:inline">시간 테스트</span>
          {SIMS.map((s) => (
            <button
              key={s.id}
              disabled={!simEnabled}
              aria-pressed={sim === s.id}
              onClick={() => onSim(s.id)}
              className="h-8 whitespace-nowrap border-b border-transparent px-1.5 text-ink-soft tabular-nums aria-pressed:border-deep aria-pressed:text-ink disabled:opacity-40"
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mb-2 mt-1 flex items-center gap-1.5 overflow-x-auto py-1 [scrollbar-width:none]" role="group" aria-label="형광펜 고르기">
        <button
          aria-pressed={pen?.kind === "eraser"}
          onClick={() => onPen(pen?.kind === "eraser" ? null : { kind: "eraser" })}
          className="flex h-8 shrink-0 items-center gap-1 rounded-sm border border-guide px-2 text-[12px] text-ink-soft aria-pressed:border-deep aria-pressed:bg-sub aria-pressed:text-ink"
        >
          <Eraser size={13} strokeWidth={1.5} /> 지우개
        </button>
        {tasks.filter((t) => !t.carried).map((t) => (
          <button
            key={t.id}
            aria-pressed={penId === t.id}
            onClick={() => onPen(penId === t.id ? null : { kind: "task", id: t.id })}
            className="flex h-8 max-w-36 shrink-0 items-center gap-1.5 rounded-sm border border-guide px-2 font-neat-pen text-[13px] text-ink-soft aria-pressed:border-deep aria-pressed:bg-sub aria-pressed:text-ink"
          >
            <span className="h-3 w-2 shrink-0 rounded-[1px]" style={{ background: category(t.category).hl }} />
            <span className="truncate">{t.title}</span>
          </button>
        ))}
      </div>

      <div className="flex border-b border-guide pb-0.5 pl-8 font-stationery text-[10px] font-light tabular-nums text-ink-soft sm:pl-9" aria-hidden>
        {[10, 20, 30, 40, 50, 60].map((m) => (
          <span key={m} className="flex-1 pr-1 text-right">{m}</span>
        ))}
      </div>
      <div
        role="application"
        tabIndex={0}
        aria-label={`타임테이블 색칠 영역. 방향키로 칸을 옮기고 스페이스로 칠합니다.${cursor !== null ? ` 선택한 칸 ${formatSlot(cursor)}` : ""}`}
        className={pen ? "cursor-crosshair" : ""}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onClick={(e) => !pen && slotAt(e.clientX, e.clientY) !== null && onNeedPen()}
        onKeyDown={onKeyDown}
        onBlur={() => setCursor(null)}
      >
        <TimeGridView tasks={tasks} plan={plan} record={record} fixed={fixed} nowSlot={nowSlot} cursor={cursor} lockTouch={pen !== null} animate />
      </div>
      <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-ink-soft">
        <span className="flex items-center gap-1.5"><i className="h-3 w-6 rounded-[2px] border border-dashed border-ink-soft" />계획</span>
        <span className="flex items-center gap-1.5"><i className="marker h-3 w-6 rounded-[2px]" style={{ "--hl": "#F4DC74" } as React.CSSProperties} />실제</span>
        <span className="flex items-center gap-1.5"><i className="hatch h-3 w-6" />고정 일정</span>
        {pen && <span className="md:hidden">왼쪽 시간 숫자를 밀면 스크롤돼요</span>}
      </div>
    </section>
  );
}
