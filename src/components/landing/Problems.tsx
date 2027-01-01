import { wrap } from "./Chrome";

const ROWS = [
  { reason: "짜기 귀찮아요", detail: "칸을 나누고 시간을 재다 보면 계획 세우는 데만 30분이 가요.", answer: "쉼표로 던지면 끝나요", how: "카톡 보내듯 적은 할 일을 나누고, 수업 시간을 피해 배치까지 해 둬요." },
  { reason: "시간을 착각해요", detail: "한 시간이면 될 줄 알았던 과제가 늘 한 시간 반이 걸려요.", answer: "내 속도만큼 늘려 둬요", how: "끝낼 때마다 예상과 실제의 차이를 익혀서 다음 계획에 미리 더해요." },
  { reason: "늦잠 나면 포기해요", detail: "오후 두 시에 일어나면 오늘 페이지는 그대로 덮게 돼요.", answer: "지금부터 다시 짜요", how: "지나간 계획은 비우고 남은 일만 다시 놓아요. 못 하는 일은 내일로 넘기고요." },
];

export function Problems() {
  return (
    <section className="border-y border-guide bg-paper">
      <div className={`${wrap} py-16 md:py-24`}>
        <h2 className="font-neat-pen text-[clamp(27px,3.4vw,38px)] leading-[1.4]">플래너가 3일 만에 버려지는 3가지 이유</h2>
        <ol className="mt-10 border-t border-ink/60">
          {ROWS.map((r, i) => (
            <li key={r.reason} className="grid gap-x-8 gap-y-5 border-b border-guide py-7 md:grid-cols-[56px_1fr_1fr] md:py-9">
              <span className="hidden font-stationery text-[26px] font-light tabular-nums text-ink-soft md:block">{i + 1}</span>
              <div>
                <h3 className="font-neat-pen text-[20px] text-ink-soft"><span className="mr-2 font-stationery text-[17px] font-light md:hidden">{i + 1}</span>{r.reason}</h3>
                <p className="mt-2 max-w-[24em] text-[15px] leading-7 text-ink-soft">{r.detail}</p>
              </div>
              <div className="border-l-[1.5px] border-ink/70 pl-5">
                <h4 className="font-neat-pen text-[20px]">{r.answer}</h4>
                <p className="mt-2 max-w-[24em] text-[15px] leading-7">{r.how}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
