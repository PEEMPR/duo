import { AgendaCard } from "@/components/agenda/agenda-card";
import { filterQuery, parseFilter } from "@/components/agenda/filters";
import { PetSprite } from "@/components/pet/pet-sprite";
import { RoomPage } from "@/components/room-page";
import { listAgendaPage } from "@/lib/core/agenda";
import { getCharacters } from "@/lib/core/characters";
import { db, requireActor } from "@/lib/server";
import { DEFAULT_TZ, todayIn } from "@/lib/time";

export default async function AgendaPage({ searchParams }: { searchParams: Promise<{ f?: string; from?: string; to?: string }> }) {
  const { actor } = await requireActor();
  const tz = actor.tz || DEFAULT_TZ;
  const today = todayIn(tz);
  const filter = parseFilter(await searchParams);
  const [initial, pets] = await Promise.all([
    // หน้าแรกฝั่ง server; พังก็ปล่อยให้ client โหลดเอง
    listAgendaPage(db(), actor, filterQuery(filter, today)).catch(() => null),
    getCharacters(db(), actor).catch(() => null),
  ]);
  return (
    <RoomPage
      floor={
        pets && (
          <div className="flex w-full items-end justify-between">
            {pets.partner && <PetSprite character={pets.partner.character} mood="happy" pose="stand" size={104} />}
            <PetSprite character={pets.me} mood="happy" pose="stand" size={104} flip className="ml-auto" />
          </div>
        )
      }
    >
      <AgendaCard initial={initial} initialFilter={filter} today={today} tz={tz} />
    </RoomPage>
  );
}
