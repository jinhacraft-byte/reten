export type CategoryId = "assignment" | "major" | "language" | "exercise" | "reading" | "etc";
export type Condition = "full" | "normal" | "survival";
export type ThemeId = "charcoal" | "rose" | "serenity" | "sage";
export type FontId = "pen" | "hand" | "print";
export type QuickFeedback = "early" | "exact" | "late" | "veryLate" | "asRecorded";

/** 길이 120. 칸 하나가 10분이고 0번 칸은 06:00입니다. 값은 할 일 id. */
export type SlotMap = (string | null)[];

export interface Task {
  id: string;
  title: string;
  category: CategoryId;
  /** 사용자가 생각한 예상 시간(분) */
  estimate: number;
  starred: boolean;
  done: boolean;
  /** auto: 배치하다 밀린 일(다시 짜면 재검토), manual: 직접 미룬 일 */
  deferred: "auto" | "manual" | null;
  /** 다음 날 플래너로 이미 옮겨 적은 일 */
  carried: boolean;
  /** 마지막 배치 때 적용된 목표 시간(분) */
  plannedMin: number | null;
  completion: CompletionLog | null;
}

/** 완료 취소 시 되돌리기 위한 기록 */
export interface CompletionLog {
  addedSlots: number[];
  removedSlots: number[];
  factorDelta: number;
}

export interface FixedEvent {
  id: string;
  title: string;
  /** 0=일 … 6=토 */
  days: number[];
  /** 자정 기준 분. 06:00=360, 다음 날 02:00=1560 */
  start: number;
  end: number;
}

export interface CalibrationEntry {
  factor: number;
  samples: number;
}
export type Calibration = Record<CategoryId, CalibrationEntry>;

export interface DayPlan {
  tasks: Task[];
  plan: SlotMap;
  record: SlotMap;
  comment: string;
  memo: string;
}

export interface TimerState {
  taskId: string;
  date: string;
  startedAt: number;
  startSlot: number;
  /** '+10분 채우기'로 더한 횟수 */
  bonus: number;
  filled: number;
}

export interface Settings {
  theme: ThemeId;
  font: FontId;
  condition: Condition;
  calibrationOn: boolean;
}

export interface PlannerState {
  version: 1;
  days: Record<string, DayPlan>;
  fixed: FixedEvent[];
  calibration: Calibration;
  settings: Settings;
  timer: TimerState | null;
  dday: { label: string; date: string } | null;
}
