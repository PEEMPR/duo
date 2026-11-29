/**
 * "กิจกรรมของเรา" — รายการนัดแบบแบ่งหน้า (keyset) ตามช่วงวันที่ + วันเกิดที่ปักในช่วงนั้น
 * คิวรีเดียวบน events ใช้ index (couple_id, start_at); ทุกอย่างผูกกับ actor.coupleId
 */
import { and, asc, desc, eq, gt, gte, lt, lte, or, sql } from "drizzle-orm";
import type { DB } from "../db";
import { events } from "../db/schema";
import { addDays, DEFAULT_TZ, isoToLocalYmd, localToIso, todayIn } from "../time";
import { listBirthdays, MAX_BIRTHDAY_RANGE_DAYS, type BirthdayPin } from "./birthday";
import type { Actor } from "./index";

export const AGENDA_ERRORS = {
  date: "รูปแบบวันที่ไม่ถูกต้อง",
  range: "วันเริ่มต้องไม่หลังวันสิ้นสุด",
  cursor: "ตัวชี้หน้าถัดไปไม่ถูกต้อง",
  order: "ลำดับไม่ถูกต้อง",
} as const;

export const AGENDA_DEFAULT_LIMIT = 20;
export const AGENDA_MAX_LIMIT = 50;
/** นัดหนึ่งยาวได้ไม่เกิน 366 วัน (ดู createEvent) → start_at ของนัดที่ทับช่วงต้องไม่เก่ากว่า from − 367 วัน */
const LOOKBACK_DAYS = 367;
/** ช่วงวันเกิดเมื่อไม่ระบุปลายทาง (วัน) — buildBirthdayPins ตัดที่ 400 อยู่แล้ว */
const OPEN_BIRTHDAY_DAYS = 365;

export type AgendaEvent = {
  id: string;
  title: string;
  startAt: string;
  endAt: string | null;
  allDay: boolean;
  location: string | null;
};
export type AgendaParams = {
  from?: string;
  to?: string;
  order: "asc" | "desc";
  cursor?: string;
  limit?: number;
  /** YYYY-MM-DD: เฉพาะนัดที่จบก่อนเริ่มวันนี้ (coalesce(end_at,start_at) < วันนั้น 00:00) — ใช้กับ "ที่ผ่านมา" ให้นัดที่ยังไม่จบอยู่เฉพาะฝั่งกำลังมา */
  endBefore?: string;
};
export type AgendaResult = { items: AgendaEvent[]; nextCursor: string | null };
export type AgendaPage = AgendaResult & { birthdays: BirthdayPin[] };

const YMD_RE = /^\d{4}-\d{2}-\d{2}$/;
const CURSOR_RE = /^(\d{4}-\d{2}-\d{2}T[\d:.]{8,16}Z)\|([A-Za-z0-9_-]{1,64})$/;

function validYmd(v: unknown): v is string {
  if (typeof v !== "string" || !YMD_RE.test(v)) return false;
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v && v >= "1900-01-01" && v <= "2999-12-31";
}

type Clean = { from?: string; to?: string; endBefore?: string; order: "asc" | "desc"; cursor?: { startAt: string; id: string }; limit: number };

function clean(p: AgendaParams): Clean {
  if (!p || (p.order !== "asc" && p.order !== "desc")) throw new Error(AGENDA_ERRORS.order);
  const from = p.from === undefined || p.from === "" ? undefined : p.from;
  const to = p.to === undefined || p.to === "" ? undefined : p.to;
  if ((from !== undefined && !validYmd(from)) || (to !== undefined && !validYmd(to))) throw new Error(AGENDA_ERRORS.date);
  const endBefore = p.endBefore === undefined || p.endBefore === "" ? undefined : p.endBefore;
  if (endBefore !== undefined && !validYmd(endBefore)) throw new Error(AGENDA_ERRORS.date);
  if (from !== undefined && to !== undefined && from > to) throw new Error(AGENDA_ERRORS.range);
  let cursor: Clean["cursor"];
  if (p.cursor !== undefined && p.cursor !== "") {
    const m = typeof p.cursor === "string" ? CURSOR_RE.exec(p.cursor) : null;
    if (!m) throw new Error(AGENDA_ERRORS.cursor);
    cursor = { startAt: m[1], id: m[2] };
  }
  const lim = p.limit === undefined ? AGENDA_DEFAULT_LIMIT : Math.floor(Number(p.limit));
  const limit = Number.isFinite(lim) ? Math.min(Math.max(lim, 1), AGENDA_MAX_LIMIT) : AGENDA_DEFAULT_LIMIT;
  return { from, to, endBefore, order: p.order, cursor, limit };
}

/**
 * นัดที่ "ทับ" ช่วง [from, to] (วันท้องถิ่น): start_at < toEnd AND coalesce(end_at,start_at) >= fromStart
 * เรียง (start_at, id) ตาม order; หน้าถัดไปใช้ cursor "startAt|id"; ดึง limit+1 เพื่อรู้ว่ามีต่อไหม
 */
export async function listAgenda(db: DB, a: Actor, params: AgendaParams): Promise<AgendaResult> {
  const p = clean(params);
  const tz = a.tz || DEFAULT_TZ;
  const conds = [eq(events.coupleId, a.coupleId)];
  if (p.to) conds.push(lt(events.startAt, localToIso(addDays(p.to, 1), "00:00", tz)));
  if (p.endBefore) {
    const eb = localToIso(p.endBefore, "00:00", tz);
    conds.push(lt(sql`coalesce(${events.endAt}, ${events.startAt})`, eb));
    conds.push(lt(events.startAt, eb)); // start ≤ end → ช่วยจำกัดช่วง index
  }
  if (p.from) {
    conds.push(gte(sql`coalesce(${events.endAt}, ${events.startAt})`, localToIso(p.from, "00:00", tz)));
    conds.push(gte(events.startAt, localToIso(addDays(p.from, -LOOKBACK_DAYS), "00:00", tz))); // ตัดช่วงสแกน index
  }
  if (p.cursor) {
    const cmp = p.order === "asc" ? gt : lt;
    conds.push((p.order === "asc" ? gte : lte)(events.startAt, p.cursor.startAt)); // ตัดช่วง index ให้แคบลง
    conds.push(or(cmp(events.startAt, p.cursor.startAt), and(eq(events.startAt, p.cursor.startAt), cmp(events.id, p.cursor.id)))!);
  }
  const order = p.order === "asc" ? [asc(events.startAt), asc(events.id)] : [desc(events.startAt), desc(events.id)];
  const rows = await db
    .select({ id: events.id, title: events.title, startAt: events.startAt, endAt: events.endAt, allDay: events.allDay, location: events.location })
    .from(events)
    .where(and(...conds))
    .orderBy(...order)
    .limit(p.limit + 1)
    .all();
  const items = rows.slice(0, p.limit);
  const last = items[items.length - 1];
  return { items, nextCursor: rows.length > p.limit && last ? `${last.startAt}|${last.id}` : null };
}

/**
 * หน้าหนึ่งของ agenda + วันเกิดของ "หน้านั้น" (ซ่อน = ไม่ออกเลย ผ่าน listBirthdays)
 * หน้าที่มีต่อ → วันเกิดตัดที่วันของนัดสุดท้ายที่โหลด; หน้าถัดไปเริ่มหลัง/ก่อนวันของ cursor — ไม่ซ้ำ ไม่ตก
 * ช่วงเปิด: asc ไม่มี from = เริ่มวันนี้, ไม่มี to = +365 วัน; desc ไม่มี from = to − 365 วัน (ไม่มี to = เมื่อวาน)
 */
export async function listAgendaPage(db: DB, a: Actor, params: AgendaParams): Promise<AgendaPage> {
  const p = clean(params);
  const tz = a.tz || DEFAULT_TZ;
  const res = await listAgenda(db, a, params);
  const today = todayIn(tz);
  let lo: string, hi: string;
  if (p.order === "asc") {
    lo = p.from ?? today;
    hi = p.to ?? addDays(lo, OPEN_BIRTHDAY_DAYS);
  } else {
    hi = p.to ?? addDays(today, -1);
    lo = p.from ?? addDays(hi, -OPEN_BIRTHDAY_DAYS);
    const minLo = addDays(hi, -MAX_BIRTHDAY_RANGE_DAYS); // buildBirthdayPins ตัดที่ from+400 → ฝั่ง desc ให้ชิดปลายใหม่
    if (lo < minLo) lo = minLo;
  }
  const cDay = p.cursor ? isoToLocalYmd(p.cursor.startAt, tz) : null;
  const last = res.items[res.items.length - 1];
  const lDay = last && res.nextCursor ? isoToLocalYmd(last.startAt, tz) : null;
  if (p.order === "asc") {
    if (cDay) lo = lo > addDays(cDay, 1) ? lo : addDays(cDay, 1);
    if (lDay && lDay < hi) hi = lDay;
  } else {
    if (cDay) hi = hi < addDays(cDay, -1) ? hi : addDays(cDay, -1);
    if (lDay && lDay > lo) lo = lDay;
  }
  const birthdays = lo <= hi ? await listBirthdays(db, a, { from: lo, to: hi }) : [];
  return { ...res, birthdays };
}
