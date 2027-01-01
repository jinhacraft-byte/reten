"use client";

import { CalendarDays, Download } from "lucide-react";
import Link from "next/link";
import { Logo } from "@/components/Logo";
import type { FontId, Settings, ThemeId } from "@/types/planner";

const THEMES: { id: ThemeId; label: string; color: string }[] = [
  { id: "charcoal", label: "Charcoal", color: "#3A3A38" },
  { id: "rose", label: "Rose", color: "#C88A92" },
  { id: "serenity", label: "Serenity", color: "#6E8CA8" },
  { id: "sage", label: "Sage", color: "#6E8F7B" },
];
const FONTS: { id: FontId; label: string }[] = [
  { id: "pen", label: "반듯한 펜체" },
  { id: "hand", label: "정갈한 손글씨" },
  { id: "print", label: "얇은 인쇄 고딕" },
];

interface Props {
  settings: Settings;
  onSettings: (patch: Partial<Settings>) => void;
  onTimetable: () => void;
  onExport: () => void;
  exporting: boolean;
  onBlank: () => void;
}

export function SettingsBar({ settings, onSettings, onTimetable, onExport, exporting, onBlank }: Props) {
  const action = "flex h-10 items-center gap-1.5 whitespace-nowrap px-2 text-[13px] text-ink-soft hover:text-ink disabled:opacity-50";
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-1 py-3">
      <Link href="/" aria-label="RE:TEN 소개로" className="mr-auto flex h-10 items-center"><Logo /></Link>
      <div className="order-last flex w-full items-center justify-between gap-4 md:order-none md:w-auto">
        <div role="group" aria-label="글씨체" className="flex">
          {FONTS.map((f) => (
            <button
              key={f.id}
              data-font={f.id}
              aria-pressed={settings.font === f.id}
              onClick={() => onSettings({ font: f.id })}
              className="h-9 whitespace-nowrap border-b border-transparent px-1.5 font-neat-pen text-[13px] text-ink-soft aria-pressed:border-deep aria-pressed:text-ink sm:px-2 sm:text-[14px]"
            >
              {f.label}
            </button>
          ))}
        </div>
        <div role="group" aria-label="에디션 색상" className="flex">
          {THEMES.map((t) => (
            <button key={t.id} title={t.label} aria-label={t.label} aria-pressed={settings.theme === t.id} onClick={() => onSettings({ theme: t.id })} className="group grid h-9 w-6 place-items-center sm:w-7">
              <span className="size-3 rounded-full outline-offset-[3px] group-aria-pressed:outline-1 group-aria-pressed:outline-ink-soft" style={{ background: t.color }} />
            </button>
          ))}
        </div>
      </div>
      <div className="-mr-2 flex">
        <button className={action} onClick={onBlank}><span>빈 페이지<span className="hidden sm:inline">로 시작하기</span></span></button>
        <button className={action} onClick={onTimetable}><CalendarDays size={15} strokeWidth={1.5} />시간표</button>
        <button className={action} onClick={onExport} disabled={exporting} aria-label="플래너 이미지 저장"><Download size={15} strokeWidth={1.5} /><span className="hidden sm:inline">{exporting ? "저장 중" : "이미지 저장"}</span></button>
      </div>
    </div>
  );
}
