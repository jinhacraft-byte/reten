"use client";

import { useMemo, useState } from "react";
import { CalibrationSwitch, ConditionPicker } from "@/components/planner/ConditionBar";
import { TimeGridView } from "@/components/planner/TimeGridView";
import { defaultCalibration } from "@/lib/calibration";
import { createTask } from "@/lib/parser";
import { CONDITIONS, buildPlan, emptySlots } from "@/lib/scheduler";
import { fixedSlotsFor, formatDuration, minutesToSlot } from "@/lib/time";
import type { Condition, FixedEvent } from "@/types/planner";

const h = (hour: number, min = 0) => minutesToSlot(hour * 60 + min);

const TASKS = [
  createTask({ id: "d1", title: "토익 단어", category: "language", estimate: 40, done: true }),
  createTask({ id: "d2", title: "마케팅 과제 초안", category: "assignment", estimate: 80 }),
  createTask({ id: "d3", title: "전공 3장 복습", category: "major", estimate: 60 }),
  createTask({ id: "d4", title: "소설 읽기", category: "reading", estimate: 40 }),
  createTask({ id: "d5", title: "저녁 헬스", category: "exercise", estimate: 60 }),
];
const CLASSES: FixedEvent[] = [
  { id: "c1", title: "경영통계", days: [3], start: 630, end: 710 },
  { id: "c2", title: "소비자행동론", days: [3], start: 810, end: 890 },
];
const FIXED = fixedSlotsFor(CLASSES, "2025-03-05"); // 수요일
const RECORD = emptySlots().fill("d1", h(9), h(9, 40));
const DONE_PLAN = emptySlots().fill("d1", h(9), h(9, 40));
const CALIBRATION = defaultCalibration();

/** 앱과 같은 배치 알고리즘이 실제로 도는 미리보기 */
export function MiniDemo() {
  const [condition, setCondition] = useState<Condition>("normal");
  const [calibrationOn, setCalibrationOn] = useState(true);
  const result = useMemo(
    () => buildPlan({
      tasks: TASKS, plan: DONE_PLAN, record: RECORD, isFixed: (s) => FIXED[s] !== null,
      condition, calibrationOn, calibration: CALIBRATION, fromSlot: h(9, 40),
    }),
    [condition, calibrationOn],
  );
  const deferred = result.tasks.filter((t) => t.deferred);
  const planned = result.tasks.reduce((n, t) => n + (t.done ? 0 : (t.plannedMin ?? 0)), 0);

  return (
    <div className="min-w-0 rounded-sm border border-guide bg-paper p-4 shadow-[0_24px_50px_-36px_rgb(70_62_48/0.45)] sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <ConditionPicker value={condition} onChange={setCondition} />
        <CalibrationSwitch on={calibrationOn} onChange={setCalibrationOn} />
      </div>
      <div className="mt-4 border-t border-guide">
        <TimeGridView tasks={result.tasks} plan={result.plan} record={RECORD} fixed={FIXED} from={h(9)} to={h(21)} rowHeight={29} />
      </div>
      <p aria-live="polite" className="mt-3 min-h-12 text-[13px] leading-6 text-ink-soft">
        {CONDITIONS[condition].hint}. 남은 계획은 모두 {formatDuration(planned)}이에요.
        {deferred.length > 0 && <> {deferred.map((t) => t.title).join(", ")}{deferred.length > 1 ? " 두 가지" : ""}는 내일로 미뤘어요.</>}
      </p>
    </div>
  );
}
