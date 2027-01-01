"use client";

import { Check, CornerDownRight, Minus, Pause, Play, Plus, Star, Trash2, Undo2 } from "lucide-react";
import { useState } from "react";
import { baselineMinutes, findCarryOver } from "@/lib/actions";
import { calibrate, formatFactor } from "@/lib/calibration";
import { CATEGORIES, category } from "@/lib/categories";
import { createTask, parseTasks } from "@/lib/parser";
import { countSlots } from "@/lib/scheduler";
import { SLOT_MIN } from "@/lib/time";
import type { DayPlan, PlannerState, QuickFeedback, Task } from "@/types/planner";
import { QuickLogModal } from "./QuickLogModal";

const ROUTINES: Pick<Task, "title" | "category" | "estimate">[] = [
  { title: "전공복습", category: "major", estimate: 60 },
  { title: "과제", category: "assignment", estimate: 60 },
  { title: "토익", category: "language", estimate: 40 },
  { title: "운동", category: "exercise", estimate: 60 },
  { title: "독서", category: "reading", estimate: 40 },
];

interface Props {
  state: PlannerState;
  day: DayPlan;
  carry: ReturnType<typeof findCarryOver>;
  penId: string | null;
  canTime: boolean;
  quickLogId: string | null;
  onQuickLog: (id: string | null) => void;
  /** 팝오버 effect가 다시 돌지 않도록 참조가 고정된 함수여야 합니다. */
  onCloseQuickLog: () => void;
  onSelect: (id: string) => void;
  onAdd: (tasks: Task[]) => void;
  onPatch: (id: string, patch: Partial<Task>) => void;
  onRemove: (id: string) => void;
  onDefer: (id: string) => void;
  onComplete: (id: string, f: QuickFeedback) => void;
  onUncomplete: (id: string) => void;
  onTimer: (id: string) => void;
  onCarry: () => void;
  onMemo: (v: string) => void;
  onSample: () => void;
}

export function TaskPanel(props: Props) {
  const { day, carry, onAdd, onCarry, onMemo, onPatch, onRemove, onSample } = props;
  const [draft, setDraft] = useState("");
  const active = day.tasks.filter((t) => !t.deferred);
  const deferred = day.tasks.filter((t) => t.deferred);

  const submit = () => {
    const tasks = parseTasks(draft);
    if (!tasks.length) return;
    onAdd(tasks);
    setDraft("");
  };

  return (
    <section aria-label="할 일" className="flex flex-1 flex-col">
      <div className="flex min-h-8 items-center justify-between">
        <h2 className="label-caps">Tasks</h2>
        <span className="font-stationery text-[13px] font-light tabular-nums text-ink-soft">
          {active.filter((t) => t.done).length} / {active.length}
        </span>
      </div>

      <form
        className="mt-1 flex items-end gap-2 border-b border-deep/50 pb-1"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <textarea
          value={draft}
          rows={Math.min(5, Math.max(1, draft.split("\n").length))}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            // 한글 조합 중 Enter는 글자 확정이므로 제출하지 않습니다.
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              submit();
            }
          }}
          aria-label="할 일 한 번에 적기"
          placeholder="전공 3장 복습 60분, 토익 단어, 저녁 헬스 1시간"
          className="min-w-0 flex-1 resize-none bg-transparent py-1.5 font-neat-pen text-[16px] leading-6 outline-none placeholder:text-ink-soft/60"
        />
        <button type="submit" aria-label="할 일 추가" className="grid size-9 shrink-0 place-items-center text-deep"><Plus size={18} strokeWidth={1.5} /></button>
      </form>
      <div className="mt-2 flex flex-wrap gap-x-1 gap-y-0.5">
        {ROUTINES.map((r) => (
          <button key={r.title} onClick={() => onAdd([createTask(r)])} className="h-8 rounded-sm px-2 text-[13px] text-ink-soft hover:bg-sub hover:text-ink">#{r.title}</button>
        ))}
      </div>

      {carry && (
        <button onClick={onCarry} className="mt-2 flex min-h-10 items-center gap-2 rounded-sm bg-sub px-3 text-left text-[13px] text-deep">
          <CornerDownRight size={14} strokeWidth={1.5} />
          지난 플래너에 남은 할 일 {carry.tasks.length}개 가져오기
        </button>
      )}

      <ul className="mt-3 border-t border-guide">
        {active.map((t) => <TaskRow key={t.id} task={t} {...props} />)}
      </ul>
      {!day.tasks.length && (
        <div className="py-8 text-center text-[14px] leading-7 text-ink-soft">
          위에 할 일을 쉼표로 이어 적어 보세요.
          <br />
          <button onClick={onSample} className="h-9 text-deep underline underline-offset-4">예시로 채워 보기</button>
        </div>
      )}

      {deferred.length > 0 && (
        <div className="mt-5">
          <h3 className="text-[13px] text-ink-soft">내일로 미룬 할 일</h3>
          <ul className="mt-1">
            {deferred.map((t) => (
              <li key={t.id} className="flex min-h-9 items-center gap-2 border-b border-dashed border-guide font-neat-pen text-[15px] text-ink-soft">
                <span className="h-3.5 w-2 shrink-0 rounded-[1px] opacity-60" style={{ background: category(t.category).hl }} />
                <span className="min-w-0 flex-1 truncate">{t.title}</span>
                {t.carried ? (
                  <span className="font-sans text-[12px]">옮겨 적음</span>
                ) : (
                  <button aria-label={`${t.title} 오늘로 되돌리기`} title="오늘로 되돌리기" onClick={() => onPatch(t.id, { deferred: null })} className="grid size-9 place-items-center hover:text-ink"><Undo2 size={14} strokeWidth={1.5} /></button>
                )}
                <button aria-label={`${t.title} 삭제`} onClick={() => onRemove(t.id)} className="grid size-9 place-items-center hover:text-ink"><Trash2 size={14} strokeWidth={1.5} /></button>
              </li>
            ))}
          </ul>
          <p className="mt-1.5 text-[12px] text-ink-soft">오늘은 여기까지여도 괜찮아요. 내일 플래너에서 바로 가져올 수 있어요.</p>
        </div>
      )}

      <div className="mt-6 flex flex-1 flex-col">
        <label htmlFor="memo" className="label-caps">Memo</label>
        <textarea
          id="memo"
          value={day.memo}
          onChange={(e) => onMemo(e.target.value)}
          placeholder="잊기 전에 적어 두기"
          className="mt-1 min-h-28 w-full flex-1 resize-none bg-[linear-gradient(transparent_27px,var(--guide)_27px)] bg-[length:100%_28px] bg-local font-neat-pen text-[16px] leading-7 outline-none placeholder:text-ink-soft/60"
        />
      </div>
    </section>
  );
}

function TaskRow({ task, state, day, penId, canTime, quickLogId, onQuickLog, onCloseQuickLog, onSelect, onPatch, onRemove, onDefer, onComplete, onUncomplete, onTimer }: Props & { task: Task }) {
  const selected = penId === task.id;
  const running = state.timer?.taskId === task.id;
  const cat = category(task.category);
  const recorded = countSlots(day.record, task.id) * SLOT_MIN;
  const factor = state.calibration[task.category].factor;
  const calibrated = calibrate(task.estimate, task.category, state.calibration);
  const showReason = state.settings.calibrationOn && !task.done && calibrated !== task.estimate;
  const small = "grid size-9 place-items-center text-ink-soft hover:text-ink";

  return (
    <li className={`relative border-b border-guide transition-colors ${selected ? "bg-sub/70" : ""}`}>
      <div className="flex min-h-14 items-center gap-1 py-1.5">
        <button
          data-quicklog-toggle
          aria-label={task.done ? `${task.title} 완료 취소` : `${task.title} 완료`}
          aria-pressed={task.done}
          onClick={() => (task.done ? onUncomplete(task.id) : onQuickLog(quickLogId === task.id ? null : task.id))}
          className="group grid size-9 shrink-0 place-items-center"
        >
          <span className={`grid size-[19px] place-items-center rounded-[3px] border transition-colors ${task.done ? "border-deep bg-deep text-paper" : "border-[#b9b4a9] text-transparent group-hover:border-deep group-hover:text-deep"}`}>
            <Check size={13} strokeWidth={2} />
          </span>
        </button>

        <button onClick={() => onSelect(task.id)} aria-pressed={selected} className="min-w-0 flex-1 py-0.5 text-left">
          <span className="flex items-center gap-1.5">
            <span
              className={`marker line-clamp-2 px-1 font-neat-pen text-[16px] leading-6 [box-decoration-break:clone] ${task.done ? "text-ink-soft" : ""}`}
              style={{ "--hl": cat.hl, backgroundSize: "100% 55%", backgroundPosition: "0 85%", backgroundRepeat: "no-repeat" } as React.CSSProperties}
            >
              {task.title}
            </span>
            {task.starred && !selected && <Star size={12} className="shrink-0 fill-deep text-deep" aria-label="핵심" />}
          </span>
          <span className="mt-0.5 block px-1 text-[12px] leading-[18px] tabular-nums text-ink-soft">
            {task.done
              ? `예상 ${task.estimate}m · 실제 ${recorded}m`
              : showReason
                ? <>예상 {task.estimate}m → <b className="font-normal text-deep">보정 {calibrated}m</b> · 평소 {cat.label} {formatFactor(factor)}배 소요</>
                : `예상 ${task.estimate}m`}
            {!task.done && recorded > 0 && ` · 지금까지 ${recorded}m`}
          </span>
        </button>

        {!task.done && (
          <button
            aria-label={running ? `${task.title} 타이머 멈추기` : `${task.title} 타이머 시작`}
            onClick={() => onTimer(task.id)}
            disabled={!canTime}
            title={canTime ? undefined : "타이머는 오늘 플래너에서 쓸 수 있어요"}
            className="grid size-10 shrink-0 place-items-center disabled:opacity-30"
          >
            <span className={`grid size-7 place-items-center rounded-full border ${running ? "border-deep bg-deep text-paper" : "border-guide text-deep hover:border-deep"}`}>
              {running ? <Pause size={12} strokeWidth={1.8} /> : <Play size={12} strokeWidth={1.8} className="translate-x-[1px]" />}
            </span>
          </button>
        )}
      </div>

      {selected && (
        <div className="flex flex-wrap items-center gap-x-3 pb-1.5 pl-9 pr-1">
          <div className="flex items-center" role="group" aria-label="카테고리">
            {CATEGORIES.map((c) => (
              <button key={c.id} disabled={task.done} title={c.label} aria-label={c.label} aria-pressed={c.id === task.category} onClick={() => onPatch(task.id, { category: c.id, plannedMin: null })} className="group grid h-9 w-6 place-items-center">
                <span className="h-4 w-3 rounded-[1px] outline-offset-2 group-aria-pressed:outline-[1.5px] group-aria-pressed:outline-deep" style={{ background: c.hl }} />
              </button>
            ))}
          </div>
          {!task.done && (
            <div className="flex items-center" role="group" aria-label="예상 시간">
              <button className={small} aria-label="10분 줄이기" onClick={() => onPatch(task.id, { estimate: Math.max(10, task.estimate - 10), plannedMin: null })}><Minus size={13} /></button>
              <span className="w-9 text-center font-stationery text-[13px] tabular-nums">{task.estimate}m</span>
              <button className={small} aria-label="10분 늘리기" onClick={() => onPatch(task.id, { estimate: Math.min(480, task.estimate + 10), plannedMin: null })}><Plus size={13} /></button>
            </div>
          )}
          <div className="ml-auto flex items-center">
            {!task.done && (
              <>
                <button className={small} aria-pressed={task.starred} aria-label="핵심으로 표시" title="핵심으로 표시" onClick={() => onPatch(task.id, { starred: !task.starred })}><Star size={14} strokeWidth={1.5} className={task.starred ? "fill-deep text-deep" : ""} /></button>
                <button className={small} aria-label="내일로 미루기" title="내일로 미루기" onClick={() => onDefer(task.id)}><CornerDownRight size={14} strokeWidth={1.5} /></button>
              </>
            )}
            <button className={small} aria-label="삭제" title="삭제" onClick={() => onRemove(task.id)}><Trash2 size={14} strokeWidth={1.5} /></button>
          </div>
        </div>
      )}

      {quickLogId === task.id && !task.done && (
        <QuickLogModal
          baseline={baselineMinutes(state, task)}
          recorded={recorded}
          onPick={(f) => onComplete(task.id, f)}
          onClose={onCloseQuickLog}
        />
      )}
    </li>
  );
}
