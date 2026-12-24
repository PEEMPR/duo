import { notFound } from "next/navigation";
import { ListDetail } from "@/components/lists/list-detail";
import { ListsIndex } from "@/components/lists/lists-index";
import { PageHeader } from "@/components/page-header";
import { PetSprite } from "@/components/pet/pet-sprite";
import { RoomPage } from "@/components/room-page";
import { getCouple, getLists, getListWithItems, NotFoundError, openItems } from "@/lib/core";
import { getCharacters } from "@/lib/core/characters";
import { db, requireActor } from "@/lib/server";
import { todayIn } from "@/lib/time";

export default async function ListPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { actor } = await requireActor();
  const [list, lists, open, couple, characters] = await Promise.all([
    getListWithItems(db(), actor, id).catch((e) => (e instanceof NotFoundError ? null : Promise.reject(e))),
    getLists(db(), actor),
    openItems(db(), actor, 8),
    getCouple(db(), actor),
    getCharacters(db(), actor).catch(() => null),
  ]);
  if (!list || list.id !== id) notFound();
  const today = todayIn(actor.tz);
  const left = list.items.filter((i) => !i.done).length;

  return (
    <RoomPage
      wide
      floor={
        <>
          {list.items.length > 0 && (
            <p className="white-paper mb-10 min-w-0 rounded-xl bg-card px-3 py-2 text-sm break-words text-card-foreground">{left > 0 ? "อย่าลืมขนมเรานะ" : "ครบแล้ว เก่งมาก"}</p>
          )}
          <PetSprite character={characters?.partner ? characters.partner.character : (characters?.me ?? null)} mood="happy" pose="stand" size={104} className="ml-auto shrink-0" />
        </>
      }
    >
      <div className="grid grid-cols-1 items-start lg:grid-cols-[1fr_1.35fr] lg:gap-10 [&>*]:min-w-0">
        <div className="hidden lg:block">
          <PageHeader level="h2" back={{ href: "/dashboard", label: "กลับหน้าแรก" }} title="รายการของเรา" description="ทำเสร็จหนึ่งอย่าง ได้ขนมหนึ่งชิ้น" />
          <ListsIndex lists={lists} open={open} couple={couple} characters={characters} userId={actor.userId} today={today} current={list.id} />
        </div>
        {/* จอคอมมีหน้ารายการอยู่ข้าง ๆ แล้ว ไม่ต้องมีปุ่มกลับอันที่สอง */}
        <div className="lg:[&_a[href='/lists']]:hidden">
          <ListDetail list={list} couple={couple} characters={characters} userId={actor.userId} today={today} back={{ href: "/lists", label: "กลับไปหน้ารายการ" }} />
        </div>
      </div>
    </RoomPage>
  );
}
