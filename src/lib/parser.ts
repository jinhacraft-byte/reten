import type { Task } from "@/types/planner";
import { roundTo10 } from "./calibration";
import { category, guessCategory } from "./categories";

const KOREAN_HOURS: Record<string, number> = { 한: 1, 두: 2, 세: 3, 네: 4, 다섯: 5 };
const MAX_MINUTES = 480;

export const newId = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

export const createTask = (partial: Pick<Task, "title" | "category" | "estimate"> & Partial<Task>): Task => ({
  id: newId(),
  starred: false,
  done: false,
  deferred: null,
  carried: false,
  plannedMin: null,
  completion: null,
  ...partial,
});

/** 문장에서 소요 시간을 찾아 분으로 바꾸고, 시간 표현을 뺀 나머지를 돌려줍니다. */
function extractMinutes(text: string): { minutes: number | null; rest: string } {
  let minutes: number | null = null;
  let rest = text;
  const take = (re: RegExp, toMin: (m: RegExpMatchArray) => number) => {
    if (minutes !== null) return;
    const m = rest.match(re);
    if (!m) return;
    minutes = toMin(m);
    rest = rest.replace(m[0], " ");
  };
  const tail = "\\s*(?:정도|쯤|동안|만|컷)?";
  const n = "(\\d+(?:\\.\\d+)?)";

  // 1~2시간처럼 범위로 적으면 넉넉한 쪽으로
  take(new RegExp(`\\d+(?:\\.\\d+)?\\s*[~-]\\s*${n}\\s*(시간|분)${tail}`), (m) => +m[1] * (m[2] === "시간" ? 60 : 1));
  take(new RegExp(`${n}\\s*시간\\s*(?:(반)|(\\d+)\\s*분)?${tail}`), (m) => +m[1] * 60 + (m[2] ? 30 : +(m[3] ?? 0)));
  take(new RegExp(`(한|두|세|네|다섯)\\s*시간\\s*(?:(반)|(\\d+)\\s*분)?${tail}`), (m) =>
    KOREAN_HOURS[m[1]] * 60 + (m[2] ? 30 : +(m[3] ?? 0)));
  take(new RegExp(`(?:반\\s*시간|삼십\\s*분)${tail}`), () => 30);
  take(new RegExp(`${n}\\s*(?:분|min\\b|m\\b)${tail}`, "i"), (m) => +m[1]);
  take(new RegExp(`${n}\\s*h(?:ours?|r)?\\b${tail}`, "i"), (m) => +m[1] * 60);
  return { minutes, rest };
}

/** 카톡 말투의 군더더기를 덜어 플래너에 적을 만한 제목으로 다듬습니다. */
const cleanTitle = (text: string) =>
  text
    .replace(/[ㅋㅎㅠㅜ]+|[!~.…]+(?=\s|$)|^[-•*#]\s*/g, " ")
    .replace(/^\s*(?:오늘(?:은)?|일단|그리고|또)\s+/, "")
    .replace(/\s*(?:해야\s*(?:돼|되는데|됨|함|해|하는데|지)|하기|할\s*거|할래|하자)\s*$/, "")
    .replace(/\s+/g, " ")
    .trim();

/** "전공 3장 복습 60분, 토익 단어" → 할 일 여러 개 */
export function parseTasks(input: string): Task[] {
  const tasks: Task[] = [];
  for (const chunk of input.split(/[,，、;\n]+/)) {
    if (!chunk.trim()) continue;
    const { minutes, rest } = extractMinutes(chunk);
    const estimate = minutes === null ? null : Math.min(MAX_MINUTES, roundTo10(minutes));
    const title = cleanTitle(rest);
    if (!title) {
      // "토익 단어, 30분"처럼 시간만 떨어져 있으면 바로 앞 할 일에 붙입니다.
      if (estimate !== null && tasks.length) tasks[tasks.length - 1].estimate = estimate;
      continue;
    }
    const cat = guessCategory(title);
    tasks.push(createTask({ title, category: cat, estimate: estimate ?? category(cat).defaultMinutes }));
  }
  return tasks;
}
