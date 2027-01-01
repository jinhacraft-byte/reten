import type { DayPlan, FixedEvent, PlannerState } from "@/types/planner";
import { defaultCalibration } from "./calibration";
import { createTask } from "./parser";
import { emptySlots } from "./scheduler";
import { addDays, minutesToSlot } from "./time";

const at = (h: number, m = 0) => h * 60 + m;
export const SAMPLE_PREFIX = "sample-";

/** 어느 요일에 들어와도 고정 일정이 두 개씩 보이도록 짠 대학생 예시 시간표 */
export const sampleTimetable = (): FixedEvent[] => [
  { id: "sample-1", title: "경영통계", days: [1, 3], start: at(10, 30), end: at(11, 50) },
  { id: "sample-2", title: "소비자행동론", days: [1, 3], start: at(13, 30), end: at(14, 50) },
  { id: "sample-3", title: "마케팅원론", days: [2, 4], start: at(10, 30), end: at(11, 50) },
  { id: "sample-4", title: "교양 글쓰기", days: [2, 4], start: at(13, 30), end: at(14, 50) },
  { id: "sample-5", title: "데이터분석 실습", days: [5], start: at(10, 30), end: at(11, 50) },
  { id: "sample-6", title: "전공 세미나", days: [5], start: at(13, 30), end: at(14, 50) },
  { id: "sample-7", title: "주말 특강", days: [0, 6], start: at(10, 30), end: at(11, 50) },
  { id: "sample-8", title: "스터디 수업", days: [0, 6], start: at(13, 30), end: at(14, 50) },
];

export const emptyDay = (): DayPlan => ({
  tasks: [],
  plan: emptySlots(),
  record: emptySlots(),
  comment: "",
  memo: "",
});

export function sampleDay(): DayPlan {
  const day = emptyDay();
  const word = createTask({ title: "토익 단어 Day 12", category: "language", estimate: 30, plannedMin: 30, done: true });
  const review = createTask({ title: "전공 3장 복습", category: "major", estimate: 60, plannedMin: 80 });
  const report = createTask({ title: "마케팅 과제 초안", category: "assignment", estimate: 60, plannedMin: 90, starred: true });
  const gym = createTask({ title: "저녁 헬스", category: "exercise", estimate: 60, plannedMin: 60 });

  const fill = (map: DayPlan["plan"], id: string, from: number, to: number) =>
    map.fill(id, minutesToSlot(from), minutesToSlot(to));
  fill(day.plan, word.id, at(9), at(9, 30));
  fill(day.plan, review.id, at(9, 50), at(10, 30));
  fill(day.plan, review.id, at(12, 50), at(13, 30));
  fill(day.plan, report.id, at(15, 10), at(16, 40));
  fill(day.plan, gym.id, at(18), at(19));
  fill(day.record, word.id, at(9), at(9, 40));
  fill(day.record, review.id, at(9, 50), at(10, 30));

  return {
    ...day,
    tasks: [word, review, report, gym],
    comment: "다 못 해도 괜찮으니 과제 초안만은 꼭",
    memo: "과제 참고문헌 형식 확인\n도서관 책 반납",
  };
}

export const initialState = (today: string): PlannerState => ({
  version: 1,
  days: { [today]: sampleDay() },
  fixed: sampleTimetable(),
  calibration: defaultCalibration(),
  settings: { theme: "charcoal", font: "pen", condition: "normal", calibrationOn: true },
  timer: null,
  dday: { label: "기말고사", date: addDays(today, 21) },
});
