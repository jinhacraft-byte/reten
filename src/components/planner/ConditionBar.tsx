"use client";

import { RotateCcw } from "lucide-react";
import { CONDITIONS } from "@/lib/scheduler";
import type { Condition } from "@/types/planner";

export function ConditionPicker({ value, onChange }: { value: Condition; onChange: (c: Condition) => void }) {
  return (
    <div role="group" aria-label="오늘 컨디션" className="grid grid-cols-3 rounded-sm border border-guide bg-paper p-[3px]">
      {(Object.keys(CONDITIONS) as Condition[]).map((id) => (
        <button
          key={id}
          aria-pressed={value === id}
          onClick={() => onChange(id)}
          className="h-9 whitespace-nowrap rounded-[1px] px-4 text-[14px] text-ink-soft transition-colors aria-pressed:bg-sub aria-pressed:text-ink"
        >
          {CONDITIONS[id].label}
        </button>
      ))}
    </div>
  );
}

export function CalibrationSwitch({ on, onChange }: { on: boolean; onChange: (on: boolean) => void }) {
  return (
    <button role="switch" aria-checked={on} onClick={() => onChange(!on)} className="flex h-9 items-center gap-2 whitespace-nowrap text-[14px]">
      <span className={`relative h-[18px] w-8 rounded-full transition-colors ${on ? "bg-deep" : "bg-[#cfcbc2]"}`}>
        <span className={`absolute top-[2px] size-[14px] rounded-full bg-paper transition-[left] ${on ? "left-4" : "left-[2px]"}`} />
      </span>
      현실 시간 보정
    </button>
  );
}

interface Props {
  condition: Condition;
  onCondition: (c: Condition) => void;
  calibrationOn: boolean;
  onCalibration: (on: boolean) => void;
  onPlan: () => void;
  onReplan: () => void;
  canReplan: boolean;
}

export function ConditionBar({ condition, onCondition, calibrationOn, onCalibration, onPlan, onReplan, canReplan }: Props) {
  return (
    <div className="flex flex-col gap-3 md:flex-row md:items-center">
      <div className="flex items-center justify-between gap-4 md:justify-start">
        <ConditionPicker value={condition} onChange={onCondition} />
        <span className="hidden text-[13px] text-ink-soft lg:inline">{CONDITIONS[condition].hint}</span>
        <CalibrationSwitch on={calibrationOn} onChange={onCalibration} />
      </div>
      <div className="grid grid-cols-2 gap-2 md:ml-auto md:flex">
        <button
          onClick={onReplan}
          disabled={!canReplan}
          title={canReplan ? undefined : "오늘 플래너에서만 쓸 수 있어요"}
          className="flex h-11 items-center justify-center gap-1.5 whitespace-nowrap rounded-sm border border-deep/40 bg-paper px-4 text-[14px] text-deep hover:bg-sub disabled:opacity-40"
        >
          <RotateCcw size={14} strokeWidth={1.6} /> 지금부터 다시 짜기
        </button>
        <button onClick={onPlan} className="h-11 whitespace-nowrap rounded-sm bg-deep px-6 text-[15px] text-paper transition-transform hover:brightness-110 active:scale-[0.98]">
          딸깍 플랜 짜기
        </button>
      </div>
    </div>
  );
}
