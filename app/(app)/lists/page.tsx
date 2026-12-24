import Link from "next/link";
import { Plus } from "lucide-react";
import { ListDetail } from "@/components/lists/list-detail";
import { ListsIndex } from "@/components/lists/lists-index";
import { PageHeader } from "@/components/page-header";
import { PetSprite } from "@/components/pet/pet-sprite";
import { RoomPage } from "@/components/room-page";
import { Button } from "@/components/ui/button";
import { getCouple, getLists, getListWithItems, getRoomState, openItems } from "@/lib/core";
import { getCharacters } from "@/lib/core/characters";
import { db, requireActor } from "@/lib/server";
import { todayIn } from "@/lib/time";

export default async function ListsPage() {
  const { actor } = await requireActor();
  const [lists, open, couple, characters, room] = await Promise.all([
    getLists(db(), actor),
    openItems(db(), actor, 8),
    getCouple(db(), actor),
    getCharacters(db(), actor).catch(() => null),
    // ระบบน้องมีปัญหาก็ยังเปิดหน้านี้ได้
    getRoomState(db(), actor).catch(() => null),
  ]);
  const today = todayIn(actor.tz);
  const addTo = lists.find((l) => l.kind === "todo") ?? lists[0];
  const first = addTo ? await getListWithItems(db(), actor, addTo.id).catch(() => null) : null;

  return (
    <RoomPage
      wide
      floor={
        <div className="flex w-full min-w-0 flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex items-end gap-3">
            <span className="relative flex shrink-0 justify-center px-4">
              <span aria-hidden className="absolute inset-x-0 bottom-0 h-7 rounded-[50%] bg-pop" />
              <PetSprite character={characters?.me ?? null} mood="happy" pose="stand" size={104} className="relative" />
            </span>
            {room && <p className="white-paper mb-12 min-w-0 rounded-xl bg-card px-3 py-2 text-sm break-words text-card-foreground">ตอนนี้มีขนม {room.me.treats} ชิ้น</p>}
          </div>
          <Button asChild size="lg" className="w-full lg:mb-1 lg:max-w-xs">
            <Link href={addTo ? `/lists/${addTo.id}#add` : "/lists/new"}><Plus aria-hidden /> จดงานใหม่</Link>
          </Button>
        </div>
      }
    >
      <div className="grid grid-cols-1 items-start lg:grid-cols-[1fr_1.35fr] lg:gap-10 [&>*]:min-w-0">
        <div>
          <PageHeader back={{ href: "/dashboard", label: "กลับหน้าแรก" }} title="รายการของเรา" description="ทำเสร็จหนึ่งอย่าง ได้ขนมหนึ่งชิ้น" />
          <ListsIndex lists={lists} open={open} couple={couple} characters={characters} userId={actor.userId} today={today} current={first?.id} />
        </div>
        {/* จอคอม: เปิดรายการแรกไว้ข้าง ๆ */}
        {first && (
          <div className="hidden lg:block">
            <ListDetail list={first} couple={couple} characters={characters} userId={actor.userId} today={today} level="h2" />
          </div>
        )}
      </div>
    </RoomPage>
  );
}
