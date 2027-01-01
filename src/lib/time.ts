import type { FixedEvent } from "@/types/planner";

export const SLOT_MIN = 10;
export const SLOTS_PER_HOUR = 6;
export const DAY_START_MIN = 6 * 60;
export const DAY_END_MIN = 26 * 60;
export const SLOT_COUNT = (DAY_END_MIN - DAY_START_MIN) / SLOT_MIN;

const pad = (n: number) => String(n).padStart(2, "0");

export const minutesToSlot = (min: number) => Math.floor((min - DAY_START_MIN) / SLOT_MIN);
export const slotToMinutes = (slot: number) => DAY_START_MIN + slot * SLOT_MIN;
export const formatClock = (min: number) => `${pad(Math.floor(min / 60) % 24)}:${pad(min % 60)}`;
export const formatSlot = (slot: number) => formatClock(slotToMinutes(slot));

export const formatDuration = (min: number) => {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return h && m ? `${h}시간 ${m}분` : h ? `${h}시간` : `${m}분`;
};

export const toDateKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const fromDateKey = (key: string) => {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
};
export const addDays = (key: string, n: number) => {
  const d = fromDateKey(key);
  d.setDate(d.getDate() + n);
  return toDateKey(d);
};
export const daysBetween = (from: string, to: string) =>
  Math.round((fromDateKey(to).getTime() - fromDateKey(from).getTime()) / 86_400_000);

/**
 * 플래너의 하루는 06:00~02:00입니다. 새벽 2시 전까지는 아직 '어제'의 플래너로 봅니다.
 */
export function plannerNow(epochMs: number): { date: string; slot: number } {
  const d = new Date(epochMs);
  const min = d.getHours() * 60 + d.getMinutes();
  if (min < 120) return { date: addDays(toDateKey(d), -1), slot: minutesToSlot(min + 1440) };
  return { date: toDateKey(d), slot: Math.max(0, minutesToSlot(min)) };
}

/** 해당 날짜의 고정 일정을 120칸으로 펼칩니다. */
export function fixedSlotsFor(fixed: FixedEvent[], date: string): (FixedEvent | null)[] {
  const day = fromDateKey(date).getDay();
  const slots: (FixedEvent | null)[] = Array(SLOT_COUNT).fill(null);
  for (const ev of fixed) {
    if (!ev.days.includes(day)) continue;
    const end = Math.min(SLOT_COUNT, Math.ceil((ev.end - DAY_START_MIN) / SLOT_MIN));
    for (let s = Math.max(0, minutesToSlot(ev.start)); s < end; s++) slots[s] = ev;
  }
  return slots;
}
