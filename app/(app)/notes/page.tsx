import Link from "next/link";
import { Lock, Plus } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { PetSprite } from "@/components/pet/pet-sprite";
import { RoomPage } from "@/components/room-page";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { listNotes } from "@/lib/core";
import { getCharacters } from "@/lib/core/characters";
import { db, requireActor } from "@/lib/server";
import { formatDateTh, isoToLocalYmd, todayIn } from "@/lib/time";
import { cn } from "@/lib/utils";

const TILTS = ["-rotate-1", "rotate-1", "rotate-[0.7deg]", "-rotate-[1.3deg]"];

export default async function NotesPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { actor } = await requireActor();
  const { q } = await searchParams;
  const [notes, characters] = await Promise.all([
    listNotes(db(), actor, { query: q }),
    getCharacters(db(), actor).catch(() => null),
  ]);
  const today = todayIn(actor.tz);
  const shortDate = (iso: string) => {
    const d = isoToLocalYmd(iso, actor.tz);
    if (d === today) return "วันนี้";
    return formatDateTh(d, { day: "numeric", month: "short", ...(d.slice(0, 4) !== today.slice(0, 4) && { year: "numeric" }) });
  };

  return (
    <RoomPage
      wide
      floor={
        <>
          <Button asChild size="lg" className="min-w-0 flex-1 md:max-w-xs">
            <Link href="/notes/new"><Plus aria-hidden /> เขียนบันทึก</Link>
          </Button>
          <PetSprite character={characters?.partner?.character ?? characters?.me ?? null} mood="happy" pose="stand" size={112} className="ml-auto shrink-0" />
        </>
      }
    >
      <PageHeader back={{ href: "/dashboard", label: "กลับหน้าแรก" }} title="บันทึกของเรา" description="ใบที่ปักไว้อยู่บนสุด" />
      <form role="search" className="mb-4">
        {/* key: ล้างคำค้นแล้วช่องต้องว่างตาม */}
        <Input key={q ?? ""} type="search" name="q" defaultValue={q} aria-label="ค้นหาบันทึก" placeholder="ค้นหาบันทึก" className="h-12 border-0 bg-card text-card-foreground shadow-paper-sm" />
      </form>
      {q && (
        <Link href="/notes" className="mb-3 inline-flex min-h-11 items-center rounded-md px-1 text-sm font-semibold underline underline-offset-4 outline-none focus-visible:ring-[3px] focus-visible:ring-ring">
          ล้างคำค้น
        </Link>
      )}

      {/* กระดานไม้ก๊อก */}
      <div className="min-h-[28rem] rounded-md border-[10px] border-(--wood) bg-floor bg-[radial-gradient(circle,var(--floor-line)_2px,transparent_2.5px),radial-gradient(circle,var(--floor-line)_1.5px,transparent_2px)] bg-[length:64px_72px,44px_52px] px-3 pt-5 pb-6">
        {notes.length === 0 ? (
          <div className="relative mx-auto mt-6 w-full max-w-56 -rotate-1 bg-card px-4 pt-6 pb-5 text-center text-card-foreground shadow-paper-sm white-paper">
            <Tack pinned={false} />
            <p className="font-bold">{q ? "ไม่พบบันทึกที่ค้นหา" : "ยังไม่มีบันทึก"}</p>
          </div>
        ) : (
          <ul className="grid grid-cols-2 items-start gap-x-3 gap-y-5 md:grid-cols-3 lg:grid-cols-4 lg:gap-x-5 lg:gap-y-7">
            {notes.map((n, i) => (
              <li key={n.id} className={cn("min-w-0", TILTS[i % TILTS.length])}>
                <Link
                  href={`/notes/${n.id}`}
                  className={cn("relative block bg-card px-3 pt-5 pb-3 text-sm leading-snug text-card-foreground shadow-paper-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring", i % 4 === 1 || i % 4 === 2 ? "note-paper" : "white-paper")}
                >
                  <Tack pinned={n.pinned} />
                  {n.pinned && <span className="sr-only">ปักหมุดไว้</span>}
                  <span className="line-clamp-2 text-base font-bold break-words">{n.title}</span>
                  {n.body.trim() && <span className="mt-1 line-clamp-3 break-words whitespace-pre-wrap">{n.body}</span>}
                  <span className="mt-1.5 block">{shortDate(n.updatedAt)}</span>
                  {n.visibility === "private" && (
                    <span className="mt-1 flex items-center gap-1 font-semibold"><Lock className="size-3.5 shrink-0" aria-hidden />เห็นแค่เรา</span>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </RoomPage>
  );
}

/** หมุดกลม · สีเด่น = ปักไว้ */
function Tack({ pinned }: { pinned: boolean }) {
  return (
    <span aria-hidden className={cn("absolute -top-2 left-1/2 size-4 -translate-x-1/2 rounded-full", pinned ? "bg-pop-deep" : "bg-(--ring)")}>
      <span className="absolute top-1 left-1 size-1.5 rounded-full bg-white/70" />
    </span>
  );
}
