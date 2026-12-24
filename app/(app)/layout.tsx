import { eq } from "drizzle-orm";
import { Heart } from "lucide-react";
import { SideNav } from "@/components/app-nav";
import { PetCorner } from "@/components/pet/corner";
import { getCouple } from "@/lib/core";
import { hasNewForViewer } from "@/lib/core/pet-corner";
import { couples, users } from "@/lib/db/schema";
import { db, requireActor } from "@/lib/server";
import type { Viewport } from "next";
import { DEFAULT_THEME, THEMES, isThemeId } from "@/lib/themes";

// ทุกหน้าอ่าน cookie/ข้อมูลสด ห้าม prerender
export const dynamic = "force-dynamic";

// สี status bar ตามธีมของคู่ (override themeColor จาก root layout → ได้ meta theme-color ตัวเดียว)
export async function generateViewport(): Promise<Viewport> {
  const { actor } = await requireActor();
  const row = await db().select({ theme: couples.theme }).from(couples).where(eq(couples.id, actor.coupleId)).get();
  const theme = THEMES.find((t) => t.id === row?.theme) ?? THEMES.find((t) => t.id === DEFAULT_THEME)!;
  return { themeColor: theme.themeColor };
}

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { actor } = await requireActor();
  const [couple, me, hasNewRaw] = await Promise.all([
    getCouple(db(), actor),
    db().select({ character: users.character, petCorner: users.petCorner }).from(users).where(eq(users.id, actor.userId)).get(),
    hasNewForViewer(db(), actor).catch(() => false),
  ]);
  const petCorner = me?.petCorner ?? true;
  const hasNew = petCorner && hasNewRaw;
  const theme = isThemeId(couple.theme) ? couple.theme : DEFAULT_THEME;
  return (
    <div className={`group/app theme-${theme} flex min-h-dvh bg-background text-foreground`} data-theme-preset={theme}>
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 on-floor flex-col overflow-y-auto border-r-[10px] border-(--wood) bg-floor px-4 pt-6 pb-2 md:flex">
        <div className="mb-5 flex items-center gap-2 px-1 text-lg font-bold">
          <Heart className="size-5 shrink-0 fill-pop text-pop" aria-hidden />
          <span className="truncate">{couple.name}</span>
        </div>
        <SideNav />
        <PetCorner character={me?.character ?? null} enabled={petCorner} hasNew={hasNew} />
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-10 md:px-8 md:pt-8 has-data-room-home:max-w-none has-data-room-home:p-0">{children}</main>
      </div>
    </div>
  );
}
