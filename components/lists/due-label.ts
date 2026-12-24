import { addDays, formatDateTh } from "@/lib/time";

/** ข้อความวันกำหนด: วันนี้ / พรุ่งนี้ / เลยกำหนด วันที่ / วันที่ */
export function dueLabel(due: string, today: string): string {
  if (due === today) return "วันนี้";
  if (due === addDays(today, 1)) return "พรุ่งนี้";
  const date = formatDateTh(due, { day: "numeric", month: "short", ...(due.slice(0, 4) !== today.slice(0, 4) && { year: "numeric" }) });
  return due < today ? `เลยกำหนด ${date}` : date;
}
