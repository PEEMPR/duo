/** ตัวกรองของการ์ด "กิจกรรมของเรา" — pure (ใช้ได้ทั้ง client/server) */
import { addDays, formatDateTh } from "@/lib/time";

export type FilterId = "upcoming" | "month" | "m3" | "m6" | "past" | "custom";
export type AgendaFilter = { id: FilterId; from?: string; to?: string };
export type Query = { from?: string; to?: string; order: "asc" | "desc"; endBefore?: string };

export const FILTER_CHIPS: { id: FilterId; label: string }[] = [
  { id: "upcoming", label: "ทั้งหมดที่กำลังมา" },
  { id: "month", label: "เดือนนี้" },
  { id: "m3", label: "3 เดือน" },
  { id: "m6", label: "6 เดือน" },
  { id: "past", label: "ที่ผ่านมา" },
  { id: "custom", label: "กำหนดเอง" },
];

const pad = (n: number) => String(n).padStart(2, "0");

/** บวกเดือน (ถ้าวันที่ไม่มีในเดือนปลายทางให้ถอยเป็นวันสุดท้ายของเดือน) */
export function addMonths(ymd: string, n: number): string {
  const y = Number(ymd.slice(0, 4)), m = Number(ymd.slice(5, 7)) - 1, d = Number(ymd.slice(8, 10));
  const t = m + n;
  const ty = y + Math.floor(t / 12), tm = ((t % 12) + 12) % 12;
  const last = new Date(Date.UTC(ty, tm + 1, 0)).getUTCDate();
  return `${ty}-${pad(tm + 1)}-${pad(Math.min(d, last))}`;
}

export function monthBounds(ymd: string): { from: string; to: string } {
  const ym = ymd.slice(0, 7);
  return { from: `${ym}-01`, to: addDays(addMonths(`${ym}-01`, 1), -1) };
}

export function filterQuery(f: AgendaFilter, today: string): Query {
  switch (f.id) {
    case "upcoming": return { from: today, order: "asc" };
    case "month": return { ...monthBounds(today), order: "asc" };
    case "m3": return { from: today, to: addMonths(today, 3), order: "asc" };
    case "m6": return { from: today, to: addMonths(today, 6), order: "asc" };
    case "past": return { to: addDays(today, -1), endBefore: today, order: "desc" };
    case "custom": return { from: f.from || undefined, to: f.to || undefined, order: "asc" };
  }
}

const full = (ymd: string) => formatDateTh(ymd, { day: "numeric", month: "short", year: "numeric" });

export function rangeLabel(f: AgendaFilter, today: string): string {
  const q = filterQuery(f, today);
  switch (f.id) {
    case "upcoming": return "ตั้งแต่วันนี้เป็นต้นไป";
    case "month": return formatDateTh(today, { month: "long", year: "numeric" });
    case "past": return "ก่อนวันนี้";
    case "m3":
    case "m6": return `วันนี้ – ${full(q.to!)}`;
    case "custom":
      if (q.from && q.to) return `${full(q.from)} – ${full(q.to)}`;
      return "กำหนดเอง";
  }
}

export type Preset = { id: string; label: string; range: (today: string) => { from: string; to: string } };
export const PRESETS: Preset[] = [
  { id: "d7", label: "7 วัน", range: (t) => ({ from: t, to: addDays(t, 6) }) },
  { id: "d30", label: "30 วัน", range: (t) => ({ from: t, to: addDays(t, 29) }) },
  { id: "m3", label: "3 เดือน", range: (t) => ({ from: t, to: addMonths(t, 3) }) },
  { id: "m6", label: "6 เดือน", range: (t) => ({ from: t, to: addMonths(t, 6) }) },
  { id: "next-year", label: "ปีหน้า", range: (t) => { const y = Number(t.slice(0, 4)) + 1; return { from: `${y}-01-01`, to: `${y}-12-31` }; } },
];

/* ───────── URL ของหน้า /agenda (?f=all|month|m3|m6|past|custom&from&to) ───────── */

const URL_ID: Record<FilterId, string> = { upcoming: "all", month: "month", m3: "m3", m6: "m6", past: "past", custom: "custom" };

export function filterToSearch(f: AgendaFilter): string {
  if (f.id === "custom" && f.from && f.to) return `f=custom&from=${f.from}&to=${f.to}`;
  if (f.id === "custom") return "";
  return f.id === "upcoming" ? "" : `f=${URL_ID[f.id]}`;
}

function validYmd(v: unknown): v is string {
  if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v && v >= "1900-01-01" && v <= "2999-12-31";
}

/** อ่านตัวกรองจาก searchParams — ค่าไม่ถูกต้อง = ทั้งหมดที่กำลังมา */
export function parseFilter(sp: { f?: string | string[]; from?: string | string[]; to?: string | string[] }): AgendaFilter {
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  const f = one(sp.f);
  if (f === "month" || f === "m3" || f === "m6" || f === "past") return { id: f };
  if (f === "custom") {
    const from = one(sp.from), to = one(sp.to);
    if (validYmd(from) && validYmd(to) && from <= to) return { id: "custom", from, to };
  }
  return { id: "upcoming" };
}
