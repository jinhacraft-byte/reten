# RE:TEN 리텐

계획이 무너져도 괜찮아. 10분 단위로 내 속도에 다시 맞추는 딸깍 플래너.

- `/` 소개 페이지
- `/app` 플래너 (로그인 없음, `localStorage`에 자동 저장)

## 실행

```bash
npm install
npm run dev     # http://localhost:3000
npm run build   # 프로덕션 빌드
```

Vercel에서는 저장소를 연결하면 환경 변수 없이 바로 배포됩니다.

## 자주 고치는 곳

| 무엇을 | 어디서 |
| --- | --- |
| 브랜드 문구, **설문·인터뷰 링크** | `src/config/site.ts` (`research.survey.url`, `research.interview.url`) |
| 카테고리 키워드, 기본 시간, 형광펜 색 | `src/lib/categories.ts` |
| 초기 오차 계수, 학습 속도(`ALPHA`) | `src/lib/calibration.ts` |
| 컨디션별 여유 시간, 마감 시각 | `src/lib/scheduler.ts`의 `CONDITIONS` |
| 첫 방문 예시 데이터, 예시 시간표 | `src/lib/sample.ts` |
| 색, 글꼴 | `src/app/globals.css` |

## 동작 기준

- 플래너의 하루는 06:00~02:00입니다. 새벽 2시 전까지는 전날 페이지가 열립니다.
- '딸깍 플랜 짜기'는 현재 시각(최소 08:00) 이후에, '지금부터 다시 짜기'는 현재 시각 이후에 배치합니다.
- 빡공은 02:00까지, 적당과 생존은 24:00까지만 배치합니다.
- 제목에 아침·오후·저녁 등이 있으면 그 시간대를 먼저 찾습니다.
