import type { Calibration, Condition, SlotMap, Task } from "@/types/planner";
import { calibrate } from "./calibration";
import { SLOT_COUNT, SLOT_MIN, minutesToSlot } from "./time";

interface ConditionRule {
  label: string;
  hint: string;
  /** 할 일 블록 사이에 비워 둘 칸 수 */
  buffer: number;
  /** 하루에 남길 최대 할 일 수 */
  maxTasks: number;
  /** 이 시각 이후로는 배치하지 않음 */
  endSlot: number;
}

export const CONDITIONS: Record<Condition, ConditionRule> = {
  full: { label: "빡공", hint: "빈 시간을 촘촘히 채워요", buffer: 0, maxTasks: Infinity, endSlot: SLOT_COUNT },
  normal: { label: "적당", hint: "사이마다 20분씩 쉬어요", buffer: 2, maxTasks: Infinity, endSlot: minutesToSlot(24 * 60) },
  survival: { label: "생존", hint: "핵심 2개만 남겨요", buffer: 2, maxTasks: 2, endSlot: minutesToSlot(24 * 60) },
};

/** '딸깍 플랜 짜기'가 아무리 일러도 이 시각부터 채웁니다. */
export const PLAN_START_SLOT = minutesToSlot(8 * 60);
/** 통으로 안 들어가 나눌 때 한 조각의 최소 길이(30분) */
const MIN_CHUNK = 3;
/** 예상만큼 했는데도 안 끝난 일에 더 주는 시간(20분) */
const OVERRUN_SLOTS = 2;

/** 제목에 시간대가 적혀 있으면 그 시간대를 먼저 노립니다. */
const TIME_HINTS: [RegExp, number, number][] = [
  [/새벽/, 24, 26],
  [/아침/, 6, 10],
  [/오전/, 6, 12],
  [/점심/, 12, 14],
  [/오후/, 13, 18],
  [/저녁/, 18, 26],
  [/(^|\s)밤/, 21, 26],
];

export interface BuildPlanInput {
  tasks: Task[];
  plan: SlotMap;
  record: SlotMap;
  isFixed: (slot: number) => boolean;
  condition: Condition;
  calibrationOn: boolean;
  calibration: Calibration;
  /** 이 칸부터 새로 배치하고, 그 전의 미실행 계획은 비웁니다. */
  fromSlot: number;
}

export interface BuildPlanResult {
  tasks: Task[];
  plan: SlotMap;
  placed: number;
  deferred: number;
}

export const emptySlots = (): SlotMap => Array(SLOT_COUNT).fill(null);
export const countSlots = (map: SlotMap, id: string) => map.reduce((n, v) => n + (v === id ? 1 : 0), 0);

export const targetMinutes = (task: Task, calibrationOn: boolean, calibration: Calibration) =>
  calibrationOn ? calibrate(task.estimate, task.category, calibration) : task.estimate;

/**
 * 남은 할 일을 fromSlot 이후의 빈칸에 테트리스처럼 배치합니다.
 * '딸깍 플랜 짜기'와 '지금부터 다시 짜기'가 함께 쓰는 단일 알고리즘입니다.
 */
export function buildPlan(input: BuildPlanInput): BuildPlanResult {
  const { tasks, record, isFixed, condition, calibrationOn, calibration, fromSlot } = input;
  const rule = CONDITIONS[condition];
  const byId = new Map(tasks.map((t) => [t.id, t]));

  // 지난 계획 중 완료했거나 실제로 실행한 칸만 비교용으로 남깁니다.
  const plan: SlotMap = input.plan.map((id, s) =>
    id && s < fromSlot && (byId.get(id)?.done || record[s] === id) ? id : null,
  );

  let blocked = Array.from(
    { length: SLOT_COUNT },
    (_, s) => s < fromSlot || s >= rule.endSlot || isFixed(s) || record[s] !== null,
  );

  const findRun = (map: boolean[], len: number, from: number, to: number) => {
    let run = 0;
    for (let s = Math.max(0, from); s < Math.min(SLOT_COUNT, to); s++) {
      run = map[s] ? 0 : run + 1;
      if (run === len) return s - len + 1;
    }
    return -1;
  };
  const occupy = (map: boolean[], start: number, len: number) => {
    const end = Math.min(SLOT_COUNT, start + len + rule.buffer);
    for (let s = Math.max(0, start - rule.buffer); s < end; s++) map[s] = true;
  };

  /** 놓을 자리를 [시작, 길이] 조각으로 반환. 다 못 넣으면 null */
  const place = (task: Task, len: number): [number, number][] | null => {
    const hint = TIME_HINTS.find(([re]) => re.test(task.title));
    let start = hint ? findRun(blocked, len, minutesToSlot(hint[1] * 60), minutesToSlot(hint[2] * 60)) : -1;
    if (start < 0) start = findRun(blocked, len, 0, SLOT_COUNT);
    if (start >= 0) {
      occupy(blocked, start, len);
      return [[start, len]];
    }

    const trial = [...blocked];
    const pieces: [number, number][] = [];
    let left = len;
    while (left > 0) {
      const need = Math.min(MIN_CHUNK, left);
      const at = findRun(trial, need, 0, SLOT_COUNT);
      if (at < 0) return null;
      let size = need;
      while (size < left && at + size < SLOT_COUNT && !trial[at + size]) size++;
      // 10~20분짜리 자투리가 남지 않도록 조각 크기를 조정
      const remainder = left - size;
      if (remainder > 0 && remainder < MIN_CHUNK && size - (MIN_CHUNK - remainder) >= MIN_CHUNK) {
        size -= MIN_CHUNK - remainder;
      }
      pieces.push([at, size]);
      occupy(trial, at, size);
      left -= size;
    }
    blocked = trial;
    return pieces;
  };

  const queue = tasks
    .filter((t) => !t.done && !t.carried && t.deferred !== "manual")
    .sort((a, b) => Number(b.starred) - Number(a.starred)); // 같은 순위는 적은 순서 유지

  const updates = new Map<string, Partial<Task>>();
  let placed = 0;
  for (const task of queue) {
    const target = targetMinutes(task, calibrationOn, calibration);
    const remaining = Math.ceil(target / SLOT_MIN) - countSlots(record, task.id);
    const pieces = placed < rule.maxTasks ? place(task, remaining > 0 ? remaining : OVERRUN_SLOTS) : null;
    if (!pieces) {
      updates.set(task.id, { deferred: "auto", plannedMin: null });
      continue;
    }
    for (const [start, len] of pieces) plan.fill(task.id, start, start + len);
    updates.set(task.id, { deferred: null, plannedMin: target });
    placed++;
  }

  return {
    plan,
    tasks: tasks.map((t) => (updates.has(t.id) ? { ...t, ...updates.get(t.id) } : t)),
    placed,
    deferred: queue.length - placed,
  };
}
