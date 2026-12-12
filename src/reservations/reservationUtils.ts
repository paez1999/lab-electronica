import { days, findOverlap, toMinutes } from '../shifts/shiftUtils';
import { Day, Reservation, Shift } from '../types';

export const LAB_OPEN = '08:00';
export const LAB_CLOSE = '21:00';
export const CAPACITY = 12;

const weekdayByIndex: Partial<Record<number, Day>> = {
  1: 'monday',
  2: 'tuesday',
  3: 'wednesday',
  4: 'thursday',
  5: 'friday',
};

export type DayInfo = { date: string; day: Day; label: string };

export function formatDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const dayOfMonth = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${dayOfMonth}`;
}

export function toTime(minutes: number): string {
  const hours = String(Math.floor(minutes / 60)).padStart(2, '0');
  const mins = String(minutes % 60).padStart(2, '0');
  return `${hours}:${mins}`;
}

export function slotEnd(start: string): string {
  return toTime(toMinutes(start) + 60);
}

export function getNextWeekdays(count: number): DayInfo[] {
  const result: DayInfo[] = [];
  const cursor = new Date();

  while (result.length < count) {
    const day = weekdayByIndex[cursor.getDay()];
    if (day) {
      const label = days.find((item) => item.value === day)?.label ?? '';
      result.push({ date: formatDate(cursor), day, label });
    }
    cursor.setDate(cursor.getDate() + 1);
  }

  return result;
}

export function getFreeSlots(day: Day, shifts: Shift[]): string[] {
  const slots: string[] = [];

  for (let minute = toMinutes(LAB_OPEN); minute + 60 <= toMinutes(LAB_CLOSE); minute += 60) {
    const start = toTime(minute);
    const busy = findOverlap(
      { id: '', subject: '', teacher: '', group: '', day, start, end: slotEnd(start) },
      shifts,
    );
    if (!busy) slots.push(start);
  }

  return slots;
}

export function isPastSlot(date: string, start: string): boolean {
  const now = new Date();
  const today = formatDate(now);

  if (date !== today) return date < today;

  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  return toMinutes(start) <= nowMinutes;
}

export function isSlotNow(date: string, start: string): boolean {
  const now = new Date();
  if (date !== formatDate(now)) return false;

  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  return toMinutes(start) <= nowMinutes && nowMinutes < toMinutes(start) + 60;
}

export function countReserved(reservations: Reservation[], date: string, start: string): number {
  return reservations.filter((item) => item.date === date && item.start === start).length;
}
