import type { DayPlan, FixedEvent, PlannerState, QuickFeedback, SlotMap, Task } from "@/types/planner";
import { learn, unlearn } from "./calibration";
import { createTask } from "./parser";
import { buildPlan, countSlots, targetMinutes } from "./scheduler";
import { SAMPLE_PREFIX, emptyDay } from "./sample";
import { SLOT_COUNT, SLOT_MIN, fixedSlotsFor } from "./time";

/** 모든 함수는 상태를 받아 새 상태를 돌려주는 순수 함수입니다. */

export const FEEDBACK: { id: Exclude<QuickFeedback, "asRecorded">; label: string; delta: number }[] = [
  { id: "early", label: "빨리 끝남", delta: -20 },
  { id: "exact", label: "딱 맞음", delta: 0 },
  { id: "late", label: "조금 더 걸림", delta: 20 },
  { id: "veryLate", label: "많이 더 걸림", delta: 40 },
];

const EMPTY = emptyDay();
export const getDay = (s: PlannerState, date: string): DayPlan => s.days[date] ?? EMPTY;

export const patchDay = (s: PlannerState, date: string, patch: Partial<DayPlan>): PlannerState => ({
  ...s,
  days: { ...s.days, [date]: { ...getDay(s, date), ...patch } },
});

const without = (map: SlotMap, id: string): SlotMap => map.map((v) => (v === id ? null : v));

export const patchTask = (s: PlannerState, date: string, id: string, patch: Partial<Task>) =>
  patchDay(s, date, { tasks: getDay(s, date).tasks.map((t) => (t.id === id ? { ...t, ...patch } : t)) });

export const addTasks = (s: PlannerState, date: string, tasks: Task[]) =>
  patchDay(s, date, { tasks: [...getDay(s, date).tasks, ...tasks] });

export function removeTask(s: PlannerState, date: string, id: string): PlannerState {
  const day = getDay(s, date);
  const next = patchDay(s, date, {
    tasks: day.tasks.filter((t) => t.id !== id),
    plan: without(day.plan, id),
    record: without(day.record, id),
  });
  return s.timer?.taskId === id ? { ...next, timer: null } : next;
}

export function deferTask(s: PlannerState, date: string, id: string): PlannerState {
  const day = getDay(s, date);
  const next = patchDay(s, date, {
    tasks: day.tasks.map((t) => (t.id === id ? { ...t, deferred: "manual", plannedMin: null } : t)),
    plan: without(day.plan, id),
  });
  return s.timer?.taskId === id ? { ...next, timer: null } : next;
}

export function plan(s: PlannerState, date: string, fromSlot: number) {
  const day = getDay(s, date);
  const fixed = fixedSlotsFor(s.fixed, date);
  const { condition, calibrationOn } = s.settings;
  const result = buildPlan({
    ...day,
    isFixed: (i) => fixed[i] !== null,
    condition,
    calibrationOn,
    calibration: s.calibration,
    fromSlot,
  });
  return {
    state: patchDay(s, date, { plan: result.plan, tasks: result.tasks }),
    placed: result.placed,
    deferred: result.deferred,
  };
}

/** 체감 기록의 기준 시간: 배치된 목표 시간, 없으면 지금 화면에 보이는 예상 시간 */
export const baselineMinutes = (s: PlannerState, task: Task) =>
  task.plannedMin ?? targetMinutes(task, s.settings.calibrationOn, s.calibration);

/** 완료 처리: 형광펜을 실제 시간만큼 맞추고 해당 카테고리의 오차율을 학습합니다. */
export function completeTask(
  s: PlannerState, date: string, id: string, feedback: QuickFeedback, nowSlot: number,
): PlannerState {
  const day = getDay(s, date);
  const task = day.tasks.find((t) => t.id === id);
  if (!task || task.done) return s;

  const record = [...day.record];
  const mine = record.flatMap((v, i) => (v === id ? [i] : []));
  const delta = FEEDBACK.find((f) => f.id === feedback)?.delta ?? 0;
  const wanted =
    feedback === "asRecorded"
      ? mine.length
      : Math.max(1, Math.round((baselineMinutes(s, task) + delta) / SLOT_MIN));

  const addedSlots: number[] = [];
  const removedSlots = mine.slice(wanted);
  for (const i of removedSlots) record[i] = null;

  let need = wanted - mine.length;
  if (need > 0) {
    const fixed = fixedSlotsFor(s.fixed, date);
    const planned = day.plan.flatMap((v, i) => (v === id ? [i] : []));
    // 계획한 자리 → 그 뒤 → 그 앞 순서로. 계획이 없었다면 방금 끝난 것으로 보고 거꾸로 채웁니다.
    const anchor = planned.at(-1) ?? mine.at(-1) ?? Math.max(-1, nowSlot - need - 1);
    const after = Array.from({ length: SLOT_COUNT }, (_, i) => i).filter((i) => i > anchor);
    const before = Array.from({ length: anchor + 1 }, (_, i) => anchor - i);
    for (const i of [...planned, ...after, ...before]) {
      if (need === 0) break;
      if (record[i] !== null || fixed[i]) continue;
      record[i] = id;
      addedSlots.push(i);
      need--;
    }
  }

  const actual = countSlots(record, id) * SLOT_MIN;
  const learned = actual > 0 ? learn(s.calibration, task.category, task.estimate, actual) : null;
  return {
    ...patchDay(s, date, {
      record,
      tasks: day.tasks.map((t) =>
        t.id === id
          ? { ...t, done: true, deferred: null, completion: { addedSlots, removedSlots, factorDelta: learned?.delta ?? 0 } }
          : t,
      ),
    }),
    calibration: learned?.calibration ?? s.calibration,
    timer: s.timer?.taskId === id ? null : s.timer,
  };
}

export function uncompleteTask(s: PlannerState, date: string, id: string): PlannerState {
  const day = getDay(s, date);
  const task = day.tasks.find((t) => t.id === id);
  if (!task?.done) return s;
  const log = task.completion;
  const record = [...day.record];
  for (const i of log?.addedSlots ?? []) if (record[i] === id) record[i] = null;
  for (const i of log?.removedSlots ?? []) if (record[i] === null) record[i] = id;
  return {
    ...patchDay(s, date, {
      record,
      tasks: day.tasks.map((t) => (t.id === id ? { ...t, done: false, completion: null } : t)),
    }),
    calibration: log?.factorDelta ? unlearn(s.calibration, task.category, log.factorDelta) : s.calibration,
  };
}

/** 두 칸 사이를 시간 순서대로 칠하거나 지웁니다. taskId가 null이면 지우개입니다. */
export function paintRange(
  base: SlotMap, a: number, b: number, taskId: string | null, erase: boolean, isFixed: (i: number) => boolean,
): SlotMap {
  const [from, to] = a < b ? [a, b] : [b, a];
  return base.map((v, i) => {
    if (i < from || i > to) return v;
    if (erase) return taskId === null || v === taskId ? null : v;
    return isFixed(i) ? v : taskId;
  });
}

export const startTimer = (s: PlannerState, date: string, taskId: string, startSlot: number): PlannerState => ({
  ...s,
  timer: { taskId, date, startedAt: Date.now(), startSlot, bonus: 0, filled: 0 },
});

/** 타이머가 지나온 만큼 형광펜 칸을 채웁니다. */
export function advanceTimer(s: PlannerState, targetFilled: number): PlannerState {
  const timer = s.timer;
  if (!timer || targetFilled <= timer.filled) return s;
  const fixed = fixedSlotsFor(s.fixed, timer.date);
  const record = [...getDay(s, timer.date).record];
  let need = targetFilled - timer.filled;
  for (let i = timer.startSlot; i < SLOT_COUNT && need > 0; i++) {
    if (record[i] !== null || fixed[i]) continue;
    record[i] = timer.taskId;
    need--;
  }
  return { ...patchDay(s, timer.date, { record }), timer: { ...timer, filled: targetFilled } };
}

export const timerMinutes = (timer: NonNullable<PlannerState["timer"]>, now: number) =>
  Math.max(0, now - timer.startedAt) / 60_000 + timer.bonus * SLOT_MIN;

/** 멈출 때 남은 자투리는 5분 이상이면 한 칸으로 반올림합니다. */
export const stopTimer = (s: PlannerState, now: number): PlannerState =>
  s.timer ? { ...advanceTimer(s, Math.round(timerMinutes(s.timer, now) / SLOT_MIN)), timer: null } : s;

/** 고정 일정을 바꾸고, 새 일정과 겹치게 된 오늘 이후의 계획 칸을 비웁니다. */
export function setFixed(s: PlannerState, fixed: FixedEvent[], today: string): PlannerState {
  const days = Object.fromEntries(
    Object.entries(s.days).map(([date, day]) => {
      if (date < today) return [date, day];
      const slots = fixedSlotsFor(fixed, date);
      return [date, { ...day, plan: day.plan.map((v, i) => (slots[i] ? null : v)) }];
    }),
  );
  return { ...s, fixed, days };
}

/** 가장 가까운 지난 플래너에서 아직 옮기지 않은 일을 찾습니다. */
export function findCarryOver(s: PlannerState, date: string, today: string) {
  const source = Object.keys(s.days)
    .filter((d) => d < date)
    .sort()
    .at(-1);
  if (!source) return null;
  const tasks = s.days[source].tasks.filter((t) => !t.done && !t.carried && (t.deferred || source < today));
  return tasks.length ? { source, tasks } : null;
}

export function carryOver(s: PlannerState, date: string, today: string): PlannerState {
  const found = findCarryOver(s, date, today);
  if (!found) return s;
  const ids = new Set(found.tasks.map((t) => t.id));
  const marked = patchDay(s, found.source, {
    tasks: s.days[found.source].tasks.map((t) => (ids.has(t.id) ? { ...t, carried: true, deferred: t.deferred ?? "manual" } : t)),
  });
  return addTasks(marked, date, found.tasks.map(({ title, category, estimate, starred }) =>
    createTask({ title, category, estimate, starred })));
}

/** 오늘 페이지와 예시 시간표를 비웁니다. 직접 추가한 고정 일정과 학습된 오차율은 남깁니다. */
export const startBlank = (s: PlannerState, date: string): PlannerState => ({
  ...s,
  days: { ...s.days, [date]: emptyDay() },
  fixed: s.fixed.filter((f) => !f.id.startsWith(SAMPLE_PREFIX)),
  timer: s.timer?.date === date ? null : s.timer,
});

export function summarize(day: DayPlan) {
  const active = day.tasks.filter((t) => !t.deferred);
  const done = active.filter((t) => t.done);
  const totalMin = day.record.filter(Boolean).length * SLOT_MIN;
  const measured = done
    .map((t) => ({ estimate: t.estimate, actual: countSlots(day.record, t.id) * SLOT_MIN }))
    .filter((t) => t.actual > 0);
  const ratio = measured.length
    ? measured.reduce((n, t) => n + t.actual, 0) / measured.reduce((n, t) => n + t.estimate, 0)
    : null;
  const r = ratio === null ? "" : ratio.toFixed(1);
  const insight =
    ratio === null
      ? "할 일을 하나 끝내면 예상과 실제의 차이를 여기에 적어 둘게요."
      : r === "1.0"
        ? "오늘은 예상한 시간과 거의 똑같이 걸렸어요."
        : ratio > 1
          ? `오늘은 예상보다 평균 ${r}x 더 걸렸어요. 다음 플랜에 반영해 둘게요.`
          : `오늘은 예상 시간의 ${r}x 만에 끝냈어요. 다음 플랜은 조금 더 가볍게 잡을게요.`;
  return {
    totalMin,
    doneCount: done.length,
    activeCount: active.length,
    rate: active.length ? Math.round((done.length / active.length) * 100) : 0,
    insight,
  };
}
