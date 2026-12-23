import { AgendaCard } from "@/components/agenda/agenda-card";
import { filterQuery, parseFilter } from "@/components/agenda/filters";
import { PageHeader } from "@/components/page-header";
import { listAgendaPage } from "@/lib/core/agenda";
import { db, requireActor } from "@/lib/server";
import { DEFAULT_TZ, todayIn } from "@/lib/time";

export default async function AgendaPage({ searchParams }: { searchParams: Promise<{ f?: string; from?: string; to?: string }> }) {
  const { actor } = await requireActor();
  const tz = actor.tz || DEFAULT_TZ;
  const today = todayIn(tz);
  const filter = parseFilter(await searchParams);
  // หน้าแรกฝั่ง server; พังก็ปล่อยให้ client โหลดเอง
  const initial = await listAgendaPage(db(), actor, filterQuery(filter, today)).catch(() => null);
  return (
    <div>
      <PageHeader title="กิจกรรมของเรา" back={{ href: "/calendar", label: "กลับไปหน้าปฏิทิน" }} />
      <AgendaCard variant="page" initial={initial} initialFilter={filter} today={today} tz={tz} />
    </div>
  );
}
