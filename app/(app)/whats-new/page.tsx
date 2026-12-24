import { PageHeader } from "@/components/page-header";
import { PetSprite } from "@/components/pet/pet-sprite";
import { RoomPage } from "@/components/room-page";
import { getCharacters } from "@/lib/core/characters";
import { db, requireActor } from "@/lib/server";
import { formatDateTh } from "@/lib/time";
import { APP_VERSION, parseChangelog } from "@/lib/version";
import { cn } from "@/lib/utils";
import changelog from "@/CHANGELOG.md?raw";

/** "2026.12.12-2 · 2026-12-12 14:34" = วันที่เป็นหัว เวอร์ชันเป็นบรรทัดรอง · หัวข้อรุ่นเก่าเป็นวันที่อยู่แล้ว */
function headingOf(title: string) {
  const [first, second] = title.split(" · ");
  const ymd = second?.match(/^\d{4}-\d{2}-\d{2}/)?.[0];
  if (ymd) return { head: formatDateTh(ymd, { day: "numeric", month: "short", year: "numeric" }), sub: `เวอร์ชัน ${first}` };
  return { head: first, sub: second };
}

export default async function WhatsNewPage() {
  const { actor } = await requireActor();
  const characters = await getCharacters(db(), actor);
  const sections = parseChangelog(changelog);
  const latest = sections.findIndex((s) => !s.pending);
  return (
    <RoomPage
      floor={
        <>
          <PetSprite character={characters.me} mood="happy" pose="stand" size={104} className="shrink-0" />
          <p className="white-paper mb-10 min-w-0 rounded-xl bg-card px-3 py-2 text-sm text-card-foreground">มีจดหมายมาส่ง</p>
        </>
      }
    >
      <PageHeader back={{ href: "/settings", label: "กลับหน้าตั้งค่า" }} title="มีอะไรใหม่" description={`ใช้เวอร์ชัน ${APP_VERSION} อยู่`} />
      <div className="grid grid-cols-1 gap-4">
        {sections.map((s, i) => {
          const { head, sub } = s.pending ? { head: "รอ deploy", sub: undefined } : headingOf(s.title);
          return (
            <section key={s.title} className={cn("min-w-0 rounded-sm bg-card p-4 text-card-foreground shadow-paper odd:-rotate-[0.4deg] even:rotate-[0.3deg]", i === latest && "note-paper")}>
              <h2 className="flex flex-wrap items-center gap-2 text-base font-bold break-words">
                {head}
                {i === latest && <span className="rounded-full bg-primary px-2.5 py-0.5 text-sm font-semibold text-primary-foreground">ล่าสุด</span>}
              </h2>
              {sub && <p className="text-sm text-muted-foreground">{sub}</p>}
              <ul className="mt-2 flex list-disc flex-col gap-1 pl-5 text-sm break-words">
                {s.items.map((t) => <li key={t}>{t}</li>)}
              </ul>
            </section>
          );
        })}
      </div>
    </RoomPage>
  );
}
