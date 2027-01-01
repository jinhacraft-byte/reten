import { useSyncExternalStore } from "react";
import type { PlannerState } from "@/types/planner";
import { initialState } from "./sample";
import { SLOT_COUNT, plannerNow } from "./time";

const KEY = "reten:v1";
let current: PlannerState | null = null;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

function isValid(s: unknown): s is PlannerState {
  const v = s as PlannerState | null;
  return (
    !!v && v.version === 1 && !!v.days && Array.isArray(v.fixed) && !!v.calibration && !!v.settings &&
    Object.values(v.days).every(
      (d) => Array.isArray(d.tasks) && d.plan?.length === SLOT_COUNT && d.record?.length === SLOT_COUNT,
    )
  );
}

function save(state: PlannerState) {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // 시크릿 모드나 용량 초과: 저장은 못 해도 이번 화면에서는 계속 쓸 수 있습니다.
  }
}

function load(): PlannerState {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (isValid(parsed)) return parsed;
  } catch {
    // 손상된 데이터는 예시 데이터로 다시 시작합니다.
  }
  const fresh = initialState(plannerNow(Date.now()).date);
  save(fresh);
  return fresh;
}

export const getState = () => (current ??= load());

export function setState(update: (s: PlannerState) => PlannerState) {
  const next = update(getState());
  if (next === current) return;
  current = next;
  save(next);
  notify();
}

function subscribe(listener: () => void) {
  // 다른 탭에서 바꾼 내용을 따라갑니다.
  const onStorage = (e: StorageEvent) => {
    if (e.key !== KEY && e.key !== null) return;
    current = null;
    listener();
  };
  listeners.add(listener);
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/** 서버 렌더링과 첫 하이드레이션 동안에는 null입니다. */
export const usePlannerState = () => useSyncExternalStore(subscribe, getState, () => null);

/** stepMs 단위로 끊긴 현재 시각(ms). 서버에서는 0. */
export const useClock = (stepMs: number) =>
  useSyncExternalStore(
    (listener) => {
      const id = setInterval(listener, Math.min(stepMs, 5000));
      return () => clearInterval(id);
    },
    () => Math.floor(Date.now() / stepMs) * stepMs,
    () => 0,
  );
