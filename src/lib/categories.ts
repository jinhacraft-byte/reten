import type { CategoryId } from "@/types/planner";

export interface Category {
  id: CategoryId;
  label: string;
  /** 형광펜 색 */
  hl: string;
  /** 점선 테두리·작은 글자용 진한 색 */
  line: string;
  defaultMinutes: number;
  pattern: RegExp;
}

/** 배열 순서가 곧 키워드 매칭 우선순위입니다. ('영어 과제' → 과제) */
export const CATEGORIES: Category[] = [
  { id: "assignment", label: "과제", hl: "#F29AA2", line: "#C4636E", defaultMinutes: 60,
    pattern: /과제|레포트|리포트|보고서|발표|ppt|피피티|제출|팀플|조별|실험|코딩|자소서/i },
  { id: "language", label: "어학", hl: "#9CC8EA", line: "#4F86B0", defaultMinutes: 40,
    pattern: /토익|토플|텝스|오픽|토스|영어|영단어|단어|회화|일본어|중국어|리스닝|hsk|jlpt/i },
  { id: "exercise", label: "운동", hl: "#A3D4BB", line: "#4E8F6E", defaultMinutes: 60,
    pattern: /운동|헬스|러닝|조깅|필라테스|요가|수영|산책|스트레칭|풋살|농구|축구|테니스|클라이밍|홈트/i },
  { id: "major", label: "전공복습", hl: "#F4DC74", line: "#A88820", defaultMinutes: 60,
    pattern: /전공|복습|예습|강의|인강|시험|공부|중간|기말|필기|챕터|\d+\s*(장|단원|강)(?![가-힣])/i },
  { id: "reading", label: "독서", hl: "#C7B3E8", line: "#8468B3", defaultMinutes: 40,
    pattern: /독서|소설|에세이|읽기|책(?!상|장)/i },
  { id: "etc", label: "기타", hl: "#F9C593", line: "#BC7A3B", defaultMinutes: 50, pattern: /$^/ },
];

const byId = Object.fromEntries(CATEGORIES.map((c) => [c.id, c])) as Record<CategoryId, Category>;
export const category = (id: CategoryId) => byId[id];

export const guessCategory = (text: string): CategoryId =>
  CATEGORIES.find((c) => c.pattern.test(text))?.id ?? "etc";
