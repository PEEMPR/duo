import { eq } from "drizzle-orm";
import type { DB } from "../db";
import { coupleMembers, users } from "../db/schema";

/** ตัวละครของเราและอีกฝ่าย (null = ยังไม่เลือก · partner null = ยังไม่มีคู่) */
export async function getCharacters(db: DB, a: { userId: string; coupleId: string }): Promise<{ me: string | null; partner: { character: string | null } | null }> {
  const rows = await db
    .select({ id: users.id, character: users.character })
    .from(coupleMembers)
    .innerJoin(users, eq(users.id, coupleMembers.userId))
    .where(eq(coupleMembers.coupleId, a.coupleId))
    .all();
  const partner = rows.find((r) => r.id !== a.userId);
  return { me: rows.find((r) => r.id === a.userId)?.character ?? null, partner: partner ? { character: partner.character } : null };
}
