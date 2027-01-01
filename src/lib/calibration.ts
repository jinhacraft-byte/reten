import type { Calibration, CategoryId } from "@/types/planner";

/** 첫 사용자를 위한 초기 오차 계수. 기록이 쌓이면 개인 값으로 바뀝니다. */
export const DEFAULT_FACTORS: Record<CategoryId, number> = {
  assignment: 1.5,
  major: 1.3,
  language: 1.1,
  exercise: 1.0,
  reading: 1.2,
  etc: 1.2,
};

/** 지수이동평균에서 최신 기록 한 건의 비중 */
const ALPHA = 0.3;
const MIN_FACTOR = 0.5;
const MAX_FACTOR = 3;

const clamp = (n: number) => Math.min(MAX_FACTOR, Math.max(MIN_FACTOR, n));
export const roundTo10 = (min: number) => Math.max(10, Math.round(min / 10) * 10);

export const defaultCalibration = (): Calibration =>
  Object.fromEntries(
    Object.entries(DEFAULT_FACTORS).map(([id, factor]) => [id, { factor, samples: 0 }]),
  ) as Calibration;

/** 예상 시간에 개인 오차 계수를 곱해 10분 단위로 반올림합니다. */
export const calibrate = (estimate: number, cat: CategoryId, calibration: Calibration) =>
  // 부동소수 오차(50 × 1.1 = 55.00000000000001)로 반올림이 흔들리지 않게 먼저 정리
  roundTo10(Number((estimate * calibration[cat].factor).toFixed(4)));

/** 실제 걸린 시간을 반영해 계수를 갱신하고, 완료 취소에 쓸 변화량도 돌려줍니다. */
export function learn(calibration: Calibration, cat: CategoryId, estimate: number, actual: number) {
  const prev = calibration[cat];
  const factor = clamp(prev.factor * (1 - ALPHA) + clamp(actual / estimate) * ALPHA);
  return {
    calibration: { ...calibration, [cat]: { factor, samples: prev.samples + 1 } },
    delta: factor - prev.factor,
  };
}

export function unlearn(calibration: Calibration, cat: CategoryId, delta: number): Calibration {
  const prev = calibration[cat];
  return {
    ...calibration,
    [cat]: { factor: clamp(prev.factor - delta), samples: Math.max(0, prev.samples - 1) },
  };
}

export const formatFactor = (factor: number) => factor.toFixed(2).replace(/0$/, "");
