"use server";

import { AGENDA_ERRORS, listAgendaPage, type AgendaParams, type AgendaPage } from "@/lib/core/agenda";
import { db, requireActor } from "@/lib/server";

export type LoadAgendaResult = { ok: true; page: AgendaPage } | { ok: false; error: string };

/** โหลดหน้าหนึ่งของ "กิจกรรมของเรา" (JSON ล้วน) — เรียกเมื่อเปลี่ยนตัวกรอง/โหลดเพิ่ม */
export async function loadAgendaAction(params: AgendaParams): Promise<LoadAgendaResult> {
  const { actor } = await requireActor();
  try {
    const { from, to, order, cursor, limit, endBefore } = params ?? ({} as AgendaParams);
    return { ok: true, page: await listAgendaPage(db(), actor, { from, to, order, cursor, limit, endBefore }) };
  } catch (e) {
    console.warn("[agenda]", (e as Error).message);
    const m = (e as Error).message;
    return { ok: false, error: (Object.values(AGENDA_ERRORS) as string[]).includes(m) ? m : "โหลดนัดไม่สำเร็จ ลองใหม่อีกครั้ง" };
  }
}
