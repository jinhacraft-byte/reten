"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  addTasks, advanceTimer, carryOver, completeTask, deferTask, findCarryOver, getDay, patchDay, patchTask, plan,
  removeTask, setFixed, startBlank, startTimer, stopTimer, summarize, timerMinutes, uncompleteTask,
} from "@/lib/actions";
import { defaultCalibration, formatFactor } from "@/lib/calibration";
import { category } from "@/lib/categories";
import { downloadPng } from "@/lib/export-image";
import { sampleDay, sampleTimetable } from "@/lib/sample";
import { CONDITIONS, PLAN_START_SLOT } from "@/lib/scheduler";
import { getState, setState, useClock, usePlannerState } from "@/lib/store";
import { SLOT_MIN, fixedSlotsFor, formatSlot, minutesToSlot, plannerNow } from "@/lib/time";
import type { PlannerState, QuickFeedback, Settings } from "@/types/planner";
import { ConditionBar } from "./ConditionBar";
import { DailyReportCard } from "./DailyReportCard";
import { NotebookHeader } from "./NotebookHeader";
import { PlannerSheet } from "./PlannerSheet";
import { SettingsBar } from "./SettingsBar";
import { TaskPanel } from "./TaskPanel";
import { SIMS, type Pen, type SimId, TimeTableGrid } from "./TimeTableGrid";
import { TimerStrip } from "./TimerStrip";
import { TimetableModal } from "./TimetableModal";

interface Toast {
  message: string;
  /** 되돌리기: 그 뒤로 다른 변경이 없을 때만 before로 복원합니다. */
  undo?: { before: PlannerState; after: PlannerState };
}

export function PlannerApp() {
  const state = usePlannerState();
  const clock = useClock(60_000);
  if (!state || !clock) {
    return <div className="grid min-h-dvh place-items-center font-stationery text-[13px] tracking-[0.14em] text-ink-soft">RE:TEN</div>;
  }
  return <Planner state={state} clock={clock} />;
}

function Planner({ state, clock }: { state: PlannerState; clock: number }) {
  const real = plannerNow(clock);
  const today = real.date;
  const [picked, setPicked] = useState<string | null>(null);
  const [sim, setSim] = useState<SimId>("now");
  const [pen, setPen] = useState<Pen>(null);
  const [tab, setTab] = useState<"tasks" | "table">("tasks");
  const [timetableOpen, setTimetableOpen] = useState(false);
  const [quickLogId, setQuickLogId] = useState<string | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);
  const [exporting, setExporting] = useState(false);
  const sheetRef = useRef<HTMLDivElement>(null);

  const date = picked ?? today;
  const isToday = date === today;
  const day = getDay(state, date);
  const simMinutes = SIMS.find((s) => s.id === sim)?.minutes ?? null;
  const nowSlot = simMinutes === null ? real.slot : minutesToSlot(simMinutes);
  const fixed = useMemo(() => fixedSlotsFor(state.fixed, date), [state.fixed, date]);
  const summary = useMemo(() => summarize(day), [day]);
  const { settings, timer } = state;
  const penTask = pen?.kind === "task" ? day.tasks.find((t) => t.id === pen.id && !t.carried) : undefined;
  const activePen: Pen = pen?.kind === "task" && !penTask ? null : pen;
  const closeQuickLog = useCallback(() => setQuickLogId(null), []);

  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), 6000);
    return () => clearTimeout(id);
  }, [toast]);

  // 타이머가 도는 동안 10분이 찰 때마다 형광펜을 채웁니다.
  useEffect(() => {
    if (!timer) return;
    const tick = () =>
      setState((s) => (s.timer ? advanceTimer(s, Math.floor(timerMinutes(s.timer, Date.now()) / SLOT_MIN)) : s));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [timer]);

  /** 상태를 바꾸고 되돌리기가 달린 안내를 띄웁니다. */
  const commit = (update: (s: PlannerState) => PlannerState, message: string) => {
    const before = getState();
    setState(update);
    setToast({ message, undo: { before, after: getState() } });
  };
  const undo = (u: NonNullable<Toast["undo"]>) => {
    setState((s) => (s === u.after ? u.before : s));
    setToast(null);
  };

  const runPlan = (from: number, patch?: Partial<Settings>, replan = false) => {
    const base = { ...getState(), settings: { ...getState().settings, ...patch } };
    const result = plan(base, date, from);
    const { placed, deferred } = result;
    const start = formatSlot(from);
    let message: string;
    if (!placed && !deferred) message = "배치할 할 일이 없어요. 할 일을 먼저 적어 주세요.";
    else if (!placed) message = `오늘 남은 시간이 넉넉하지 않아서 ${deferred}개 모두 내일로 옮겨 뒀어요.`;
    else {
      message = replan ? `${start}부터 ${placed}개를 다시 맞췄어요.` : `${CONDITIONS[base.settings.condition].label} 모드로 ${placed}개를 배치했어요.`;
      if (deferred) message += ` ${deferred}개는 내일로 미뤄 둘게요.`;
    }
    commit(() => result.state, message);
  };
  const planFrom = isToday ? Math.max(nowSlot, PLAN_START_SLOT) : PLAN_START_SLOT;

  /** 컨디션·보정을 바꿨을 때 이미 짜 둔 계획이 있으면 바로 다시 배치해 비교할 수 있게 합니다. */
  const changeMode = (patch: Partial<Settings>) => {
    if (date >= today && day.plan.some(Boolean)) runPlan(planFrom, patch);
    else setState((s) => ({ ...s, settings: { ...s.settings, ...patch } }));
  };

  const complete = (id: string, feedback: QuickFeedback) => {
    const task = day.tasks.find((t) => t.id === id);
    if (!task) return;
    const before = state.calibration[task.category].factor;
    setQuickLogId(null);
    const next = completeTask(getState(), date, id, feedback, nowSlot);
    const after = next.calibration[task.category].factor;
    const label = category(task.category).label;
    commit(
      () => next,
      formatFactor(before) === formatFactor(after)
        ? `${label} 오차율은 ${formatFactor(after)}배 그대로예요.`
        : `${label} 오차율을 ${formatFactor(before)}배에서 ${formatFactor(after)}배로 맞췄어요.`,
    );
  };

  const halt = () => {
    const before = getState().timer;
    setState((s) => stopTimer(s, Date.now()));
    if (before && timerMinutes(before, Date.now()) < SLOT_MIN / 2) setToast({ message: "5분이 안 돼서 칸은 비워 뒀어요." });
  };
  const toggleTimer = (id: string) => {
    const same = timer?.taskId === id;
    if (timer) halt();
    if (same) return;
    setState((s) => startTimer(s, date, id, nowSlot));
    setPen(null);
  };

  const exportPng = async () => {
    setExporting(true);
    try {
      // 저장용 지면이 그려지고 글꼴이 준비될 때까지 두 프레임 기다립니다.
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      if (!sheetRef.current) throw new Error("sheet not ready");
      await downloadPng(sheetRef.current, `reten-${date}.png`);
      setToast({ message: "오늘의 플래너를 이미지로 저장했어요." });
    } catch (e) {
      console.error(e);
      setToast({ message: "이미지를 저장하지 못했어요. 잠시 뒤 다시 시도해 주세요." });
    } finally {
      setExporting(false);
    }
  };

  const changeDate = (d: string) => {
    setPicked(d === today ? null : d);
    setPen(null);
    setQuickLogId(null);
  };

  const timerTitle = timer && getDay(state, timer.date).tasks.find((t) => t.id === timer.taskId)?.title;
  const pane = (id: typeof tab) => `${tab === id ? "flex" : "hidden"} relative min-w-0 flex-col px-4 py-4 md:flex md:px-7 md:py-5`;

  return (
    <div data-theme={settings.theme} data-font={settings.font} className="min-h-dvh bg-desk text-ink">
      <div className="mx-auto max-w-[1140px] px-3 pb-24 md:px-6">
        <SettingsBar
          settings={settings}
          onSettings={(patch) => setState((s) => ({ ...s, settings: { ...s.settings, ...patch } }))}
          onTimetable={() => setTimetableOpen(true)}
          onExport={exportPng}
          exporting={exporting}
          onBlank={() => {
            setPen(null);
            commit((s) => startBlank(s, date), "빈 페이지를 펼쳤어요.");
          }}
        />
        <ConditionBar
          condition={settings.condition}
          onCondition={(condition) => changeMode({ condition })}
          calibrationOn={settings.calibrationOn}
          onCalibration={(calibrationOn) => changeMode({ calibrationOn })}
          onPlan={() => runPlan(planFrom)}
          onReplan={() => runPlan(nowSlot, undefined, true)}
          canReplan={isToday}
        />

        <main className="mt-4 rounded-sm border border-guide bg-paper shadow-[0_1px_2px_rgb(70_62_48/0.05),0_18px_40px_-28px_rgb(70_62_48/0.35)]">
          <h1 className="sr-only">RE:TEN 플래너</h1>
          <NotebookHeader
            date={date}
            today={today}
            onDate={changeDate}
            dday={state.dday}
            onDday={(dday) => setState((s) => ({ ...s, dday }))}
            comment={day.comment}
            onComment={(comment) => setState((s) => patchDay(s, date, { comment }))}
            totalMin={summary.totalMin}
          />
          {timer && timerTitle && (
            <TimerStrip
              timer={timer}
              title={timerTitle}
              onBonus={() => setState((s) => (s.timer ? { ...s, timer: { ...s.timer, bonus: s.timer.bonus + 1 } } : s))}
              onStop={halt}
            />
          )}
          <div role="group" aria-label="화면 전환" className="grid grid-cols-2 border-b border-guide md:hidden">
            {([["tasks", "할 일 & 딸깍"], ["table", "10분 타임테이블"]] as const).map(([id, label]) => (
              <button key={id} aria-pressed={tab === id} onClick={() => setTab(id)} className="-mb-px h-11 border-b border-transparent text-[14px] text-ink-soft aria-pressed:border-deep aria-pressed:text-ink">
                {label}
              </button>
            ))}
          </div>
          <div className="md:grid md:grid-cols-2">
            <div className={pane("tasks")}>
              <div aria-hidden className="spine-left pointer-events-none absolute inset-y-0 right-0 hidden w-11 md:block" />
              <TaskPanel
                state={state}
                day={day}
                carry={date >= today ? findCarryOver(state, date, today) : null}
                penId={activePen?.kind === "task" ? activePen.id : null}
                canTime={isToday}
                quickLogId={quickLogId}
                onQuickLog={setQuickLogId}
                onCloseQuickLog={closeQuickLog}
                onSelect={(id) => setPen(activePen?.kind === "task" && activePen.id === id ? null : { kind: "task", id })}
                onAdd={(tasks) => setState((s) => addTasks(s, date, tasks))}
                onPatch={(id, patch) => setState((s) => patchTask(s, date, id, patch))}
                onRemove={(id) => commit((s) => removeTask(s, date, id), "할 일을 지웠어요.")}
                onDefer={(id) => commit((s) => deferTask(s, date, id), "내일로 미뤄 뒀어요.")}
                onComplete={complete}
                onUncomplete={(id) => setState((s) => uncompleteTask(s, date, id))}
                onTimer={toggleTimer}
                onCarry={() => setState((s) => carryOver(s, date, today))}
                onMemo={(memo) => setState((s) => patchDay(s, date, { memo }))}
                onSample={() =>
                  setState((s) => ({ ...s, fixed: s.fixed.length ? s.fixed : sampleTimetable(), days: { ...s.days, [date]: sampleDay() } }))
                }
              />
            </div>
            <div className={pane("table")}>
              <div aria-hidden className="spine-right pointer-events-none absolute inset-y-0 left-0 hidden w-10 md:block" />
              <TimeTableGrid
                tasks={day.tasks}
                plan={day.plan}
                record={day.record}
                fixed={fixed}
                nowSlot={isToday ? nowSlot : null}
                sim={sim}
                onSim={setSim}
                simEnabled={isToday}
                pen={activePen}
                onPen={setPen}
                onRecord={(record) => setState((s) => patchDay(s, date, { record }))}
                onNeedPen={() => setToast({ message: "칠할 할 일을 먼저 골라 주세요." })}
              />
            </div>
          </div>
        </main>

        <div className="mt-4">
          <DailyReportCard
            summary={summary}
            calibration={state.calibration}
            onResetCalibration={() => commit((s) => ({ ...s, calibration: defaultCalibration() }), "오차율을 초기값으로 돌려 뒀어요.")}
          />
        </div>
      </div>

      {exporting && (
        <div aria-hidden className="pointer-events-none fixed left-0 top-0 -z-10 h-0 overflow-hidden">
          <div ref={sheetRef}><PlannerSheet date={date} day={day} fixed={fixed} dday={state.dday} summary={summary} /></div>
        </div>
      )}
      {timetableOpen && (
        <TimetableModal fixed={state.fixed} onChange={(f) => setState((s) => setFixed(s, f, today))} onClose={() => setTimetableOpen(false)} />
      )}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-5 z-40 flex justify-center px-4">
        {toast && (
          <div className="pointer-events-auto flex min-h-11 items-center gap-3 rounded-sm bg-ink py-1 pl-4 pr-2 text-[14px] leading-5 text-paper">
            <span className="py-1.5 pr-2">{toast.message}</span>
            {toast.undo && toast.undo.after === state && toast.undo.before !== state && (
              <button onClick={() => undo(toast.undo!)} className="h-9 whitespace-nowrap px-2 underline underline-offset-4">되돌리기</button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
