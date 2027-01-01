import type { CSSProperties } from "react";
import { category } from "@/lib/categories";
import { SLOTS_PER_HOUR, SLOT_COUNT, formatSlot } from "@/lib/time";
import type { FixedEvent, SlotMap, Task } from "@/types/planner";

interface Segment {
  row: number;
  col: number;
  len: number;
  id: string;
  slot: number;
  fromPrev: boolean;
  toNext: boolean;
  /** 이어진 블록에서 이름을 적을 가장 긴 조각 */
  labeled: boolean;
}

/** 120칸 배열을 줄(1시간) 단위 조각으로 나눕니다. */
function toSegments(ids: (string | null)[], from: number, to: number): Segment[] {
  const out: Segment[] = [];
  let runStart = 0;
  for (let s = from; s < to; s++) {
    const id = ids[s];
    if (!id) continue;
    const col = s % SLOTS_PER_HOUR;
    const joins = s > from && ids[s - 1] === id;
    if (joins && col !== 0) {
      out[out.length - 1].len++;
    } else {
      if (!joins) runStart = out.length;
      if (joins) out[out.length - 1].toNext = true;
      out.push({ row: Math.floor((s - from) / SLOTS_PER_HOUR), col, len: 1, id, slot: s, fromPrev: joins, toNext: false, labeled: false });
    }
    if (ids[s + 1] !== id || s + 1 >= to) {
      const run = out.slice(runStart);
      run.reduce((best, seg) => (seg.len > best.len ? seg : best)).labeled = true;
    }
  }
  return out;
}

export interface TimeGridViewProps {
  tasks: Task[];
  plan: SlotMap;
  record: SlotMap;
  fixed: (FixedEvent | null)[];
  /** 표시 범위. 6의 배수(정시)여야 합니다. */
  from?: number;
  to?: number;
  rowHeight?: number;
  nowSlot?: number | null;
  cursor?: number | null;
  animate?: boolean;
  /** 드래그로 색칠할 때 칸 영역의 터치 스크롤을 막습니다. */
  lockTouch?: boolean;
  className?: string;
}

/** 타임테이블을 그리기만 하는 컴포넌트. 앱, PNG 저장, 랜딩 미리보기가 함께 씁니다. */
export function TimeGridView({
  tasks, plan, record, fixed, from = 0, to = SLOT_COUNT, rowHeight = 30,
  nowSlot = null, cursor = null, animate = false, lockTouch = false, className = "",
}: TimeGridViewProps) {
  const rows = (to - from) / SLOTS_PER_HOUR;
  const byId = new Map(tasks.map((t) => [t.id, t]));
  const fixedById = new Map(fixed.flatMap((f) => (f ? [[f.id, f] as const] : [])));

  const box = (seg: Segment, inset: number): CSSProperties => ({
    top: seg.row * rowHeight + inset,
    height: rowHeight - inset * 2,
    left: `calc(${(seg.col / SLOTS_PER_HOUR) * 100}% + ${seg.fromPrev ? 0 : 2}px)`,
    width: `calc(${(seg.len / SLOTS_PER_HOUR) * 100}% - ${(seg.fromPrev ? 0 : 2) + (seg.toNext ? 0 : 2)}px)`,
  });
  const text = "block truncate px-1.5 font-neat-pen text-[12.5px]";

  return (
    <div className={`flex select-none ${className}`}>
      <div className="w-8 shrink-0 sm:w-9" aria-hidden>
        {Array.from({ length: rows }, (_, r) => (
          <div
            key={r}
            style={{ height: rowHeight }}
            className="flex items-center justify-center border-b border-guide font-stationery text-[13px] font-light tabular-nums text-ink-soft"
          >
            {formatSlot(from + r * SLOTS_PER_HOUR).slice(0, 2)}
          </div>
        ))}
      </div>

      <div className="relative min-w-0 flex-1 border-l border-guide" style={{ touchAction: lockTouch ? "none" : undefined }}>
        {Array.from({ length: rows }, (_, r) => (
          <div key={r} className="grid grid-cols-6 border-b border-guide" style={{ height: rowHeight }}>
            {Array.from({ length: SLOTS_PER_HOUR }, (_, c) => (
              <div key={c} data-slot={from + r * SLOTS_PER_HOUR + c} className="border-r border-grid last:border-r-0" />
            ))}
          </div>
        ))}

        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          {toSegments(fixed.map((f) => f?.id ?? null), from, to).map((seg) => (
            <div key={`f${seg.slot}`} className="hatch absolute flex items-center" style={{ ...box(seg, 0), left: `${(seg.col / 6) * 100}%`, width: `${(seg.len / 6) * 100}%`, height: rowHeight - 1 }}>
              {seg.labeled && seg.len > 1 && (
                <span className={`${text} ml-1 bg-[#f4f2ed] px-1 text-ink-soft`}>{fixedById.get(seg.id)?.title}</span>
              )}
            </div>
          ))}

          {toSegments(plan, from, to).map((seg) => {
            const task = byId.get(seg.id);
            if (!task) return null;
            const c = category(task.category);
            return (
              <div
                key={`p${seg.slot}`}
                className="absolute flex items-center border-[1.2px] border-dashed"
                style={{
                  ...box(seg, 2),
                  borderColor: c.line,
                  background: `color-mix(in srgb, ${c.hl} 11%, transparent)`,
                  borderLeftWidth: seg.fromPrev ? 0 : undefined,
                  borderRightWidth: seg.toNext ? 0 : undefined,
                  borderRadius: `${seg.fromPrev ? "0" : "3px"} ${seg.toNext ? "0 0" : "3px 3px"} ${seg.fromPrev ? "0" : "3px"}`,
                }}
              >
                {seg.labeled && seg.len > 1 && !record[seg.slot] && (
                  <span className={text} style={{ color: `color-mix(in srgb, ${c.line} 70%, #33322f)` }}>{task.title}</span>
                )}
              </div>
            );
          })}

          {toSegments(record, from, to).map((seg) => {
            const task = byId.get(seg.id);
            if (!task) return null;
            return (
              <div
                key={`r${seg.slot}`}
                className={`marker absolute flex items-center ${animate ? "marker-draw" : ""}`}
                style={{ ...box(seg, 5), "--hl": category(task.category).hl, borderRadius: "2px 4px 3px 5px / 4px 3px 5px 2px" } as CSSProperties}
              >
                {seg.labeled && seg.len > 1 && <span className={`${text} text-ink`}>{task.title}</span>}
              </div>
            );
          })}

          {nowSlot !== null && nowSlot >= from && nowSlot < to && (
            <div
              className="absolute"
              style={{ top: Math.floor((nowSlot - from) / 6) * rowHeight, height: rowHeight, left: `${((nowSlot % 6) / 6) * 100}%` }}
            >
              <span className="absolute inset-y-0 left-0 w-[1.5px] bg-deep" />
              <span className="absolute -left-[2.5px] -top-[1px] size-[6.5px] rounded-full bg-deep" />
            </div>
          )}
          {cursor !== null && (
            <div className="absolute border-[1.5px] border-deep" style={{ top: Math.floor((cursor - from) / 6) * rowHeight, height: rowHeight, left: `${((cursor % 6) / 6) * 100}%`, width: `${100 / 6}%` }} />
          )}
        </div>
      </div>
    </div>
  );
}
