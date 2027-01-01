import { Check } from "lucide-react";
import type { summarize } from "@/lib/actions";
import { category } from "@/lib/categories";
import { countSlots } from "@/lib/scheduler";
import { SLOT_MIN } from "@/lib/time";
import { Logo } from "@/components/Logo";
import type { DayPlan, FixedEvent, PlannerState } from "@/types/planner";
import { clockText, formatDate, formatDday } from "./NotebookHeader";
import { TimeGridView } from "./TimeGridView";

interface Props {
  date: string;
  day: DayPlan;
  fixed: (FixedEvent | null)[];
  dday: PlannerState["dday"];
  summary: ReturnType<typeof summarize>;
}

/** PNG 저장 전용 지면. 화면 크기와 상관없이 항상 펼친 노트 모양입니다. */
export function PlannerSheet({ date, day, fixed, dday, summary }: Props) {
  const cell = "border-r border-guide px-7 py-4 last:border-r-0";
  const active = day.tasks.filter((t) => !t.deferred);
  const deferred = day.tasks.filter((t) => t.deferred);
  return (
    <div className="w-[1080px] bg-desk p-10 text-ink">
      <div className="border border-guide bg-paper">
        <div className="grid grid-cols-[1.25fr_1fr_1.5fr_0.75fr] border-b border-guide">
          <div className={cell}><div className="label-caps">Date</div><div className="mt-1 font-neat-pen text-[17px]">{formatDate(date)}</div></div>
          <div className={cell}><div className="label-caps">D-day</div><div className="mt-1 font-neat-pen text-[17px]">{dday && <><span className="font-stationery text-deep">{formatDday(date, dday.date)}</span> {dday.label}</>}</div></div>
          <div className={cell}><div className="label-caps">Comment</div><div className="mt-1 font-neat-pen text-[17px]">{day.comment}</div></div>
          <div className={cell}><div className="label-caps">Total time</div><div className="mt-1 whitespace-nowrap font-stationery text-[18px] font-light tabular-nums">{clockText(summary.totalMin)}</div></div>
        </div>
        <div className="grid grid-cols-2">
          <div className="relative flex flex-col p-7">
            <div className="spine-left absolute inset-y-0 right-0 w-11" />
            <div className="label-caps">Tasks</div>
            <ul className="mt-2 border-t border-guide">
              {active.map((t) => (
                <li key={t.id} className="flex items-center gap-3 border-b border-guide py-2.5">
                  <span className={`grid size-[18px] shrink-0 place-items-center rounded-[3px] border ${t.done ? "border-deep bg-deep text-paper" : "border-[#b9b4a9] text-transparent"}`}><Check size={13} /></span>
                  <span className="h-4 w-2 shrink-0 rounded-[1px]" style={{ background: category(t.category).hl }} />
                  <span className="flex-1 font-neat-pen text-[17px]">{t.title}</span>
                  <span className="font-stationery text-[13px] tabular-nums text-ink-soft">{t.done ? countSlots(day.record, t.id) * SLOT_MIN : (t.plannedMin ?? t.estimate)}m</span>
                </li>
              ))}
            </ul>
            {deferred.length > 0 && (
              <div className="mt-5">
                <div className="text-[13px] text-ink-soft">내일로 미룬 할 일</div>
                {deferred.map((t) => <div key={t.id} className="mt-1 font-neat-pen text-[15px] text-ink-soft">{t.title}</div>)}
              </div>
            )}
            {day.memo && (
              <div className="mt-6">
                <div className="label-caps">Memo</div>
                <p className="mt-1 whitespace-pre-wrap font-neat-pen text-[16px] leading-7">{day.memo}</p>
              </div>
            )}
          </div>
          <div className="relative p-7">
            <div className="spine-right absolute inset-y-0 left-0 w-10" />
            <div className="label-caps mb-2">Time table</div>
            <div className="border-t border-guide"><TimeGridView tasks={day.tasks} plan={day.plan} record={day.record} fixed={fixed} /></div>
          </div>
        </div>
        <div className="flex items-center justify-between border-t border-guide px-7 py-4">
          <span className="font-neat-pen text-[16px]">{summary.insight}</span>
          <Logo />
        </div>
      </div>
    </div>
  );
}
