import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { Bell, Heart, LogOut, Plug, Smartphone, Star, Sun, UserRound } from "lucide-react";
import { logoutAction } from "@/app/actions";
import { PageHeader } from "@/components/page-header";
import { PetSprite } from "@/components/pet/pet-sprite";
import { RoomPage } from "@/components/room-page";
import { Button } from "@/components/ui/button";
import { characterOf } from "@/lib/characters";
import { getCouple } from "@/lib/core";
import { users } from "@/lib/db/schema";
import { FONT_COOKIE, FONT_SCALES, parseFontScale } from "@/lib/font-scale";
import { NOTIFY_KINDS, parsePrefs } from "@/lib/notify";
import { db, requireActor } from "@/lib/server";
import { DEFAULT_THEME, THEMES } from "@/lib/themes";
import { formatDateTh, formatTime, isoToLocalYmd } from "@/lib/time";
import { APP_BUILT_AT, APP_COMMIT, APP_VERSION } from "@/lib/version";

type Query = { emailErr?: string; email?: string; bdayErr?: string; bday?: string; pet?: string };

export default async function SettingsPage({ searchParams }: { searchParams: Promise<Query> }) {
  // ลิงก์เก่าที่มี query ส่งต่อไปหน้าย่อย
  const sp = await searchParams;
  const pick = (keys: (keyof Query)[]) => new URLSearchParams(keys.flatMap((k) => (sp[k] === undefined ? [] : [[k, String(sp[k])]]))).toString();
  const profileQuery = pick(["emailErr", "email", "bdayErr", "bday"]);
  if (profileQuery) redirect(`/settings/profile?${profileQuery}`);
  const petQuery = pick(["pet"]);
  if (petQuery) redirect(`/settings/pets?${petQuery}`);

  const { actor, user } = await requireActor();
  const [couple, me, jar] = await Promise.all([
    getCouple(db(), actor),
    db().select({ character: users.character, prefs: users.notifyPrefs }).from(users).where(eq(users.id, user.id)).get(),
    cookies(),
  ]);
  const prefs = parsePrefs(me?.prefs);
  const notifyOn = NOTIFY_KINDS.filter((k) => prefs[k.id]).length;
  const theme = THEMES.find((t) => t.id === couple.theme) ?? THEMES.find((t) => t.id === DEFAULT_THEME)!;
  const fontScale = parseFontScale(jar.get(FONT_COOKIE)?.value);
  const fontLabel = FONT_SCALES.find((s) => s.id === fontScale)!.label;
  const character = characterOf(me?.character);

  const drawers = [
    { href: "/settings/profile", icon: UserRound, title: `โปรไฟล์ของ ${user.name}`, desc: "ชื่อเล่น วันเกิด อีเมล" },
    { href: "/settings/home", icon: Heart, title: "พื้นที่ของเรา", desc: `วันครบรอบ สมาชิก ${couple.members.length} คน` },
    { href: "/settings/pets", icon: Star, title: "ตัวละครและน้อง", desc: character ? `${user.name} ใช้${character.name}` : "ยังไม่ได้เลือกตัวละคร" },
    { href: "/settings/notify", icon: Bell, title: "การแจ้งเตือน", desc: `เปิดไว้ ${notifyOn} จาก ${NOTIFY_KINDS.length} เรื่อง` },
    { href: "/settings/look", icon: Sun, title: "สีบ้านและตัวอักษร", desc: `${theme.name} ขนาด${fontLabel}` },
    { href: "/settings/connect", icon: Plug, title: "เชื่อมกับ Claude", desc: "ให้ช่วยจดนัดและรายการ" },
    { href: "/settings/install", icon: Smartphone, title: "ติดตั้งบนมือถือ", desc: "iPhone และ Android" },
  ];
  const builtAt = APP_BUILT_AT && !Number.isNaN(Date.parse(APP_BUILT_AT)) ? APP_BUILT_AT : null;

  return (
    <RoomPage
      floor={
        <div className="flex w-full min-w-0 flex-col gap-3 pt-3">
          <p className="text-center text-sm break-words">
            เวอร์ชัน {APP_VERSION}
            {APP_COMMIT ? ` (${APP_COMMIT})` : ""}
            {builtAt && ` deploy ${formatDateTh(isoToLocalYmd(builtAt, actor.tz), { day: "numeric", month: "short", year: "numeric" })} ${formatTime(builtAt, actor.tz)}`}
          </p>
          <div className="grid grid-cols-2 gap-3">
            <Button asChild variant="secondary" className="h-auto min-h-12 min-w-0 bg-card whitespace-normal text-card-foreground">
              <Link href="/whats-new">มีอะไรใหม่</Link>
            </Button>
            <form action={logoutAction} className="min-w-0">
              <Button variant="secondary" aria-label={`ออกจากระบบ (${user.email})`} className="h-auto min-h-12 w-full bg-card whitespace-normal text-card-foreground">
                <LogOut aria-hidden /> ออกจากระบบ
              </Button>
            </form>
          </div>
        </div>
      }
    >
      <PageHeader back={{ href: "/dashboard", label: "กลับหน้าแรก" }} title="ตั้งค่า" description="ทุกอย่างอยู่ในตู้นี้" />
      <div className="relative z-10 mx-auto -mb-16 max-w-md lg:max-w-none">
        <div className="flex items-end justify-between px-6" aria-hidden>
          <div className="flex flex-col items-center">
            <span className="h-3 w-20 rounded-sm bg-success" />
            <span className="h-3 w-24 rounded-sm bg-pop" />
            <span className="h-3 w-22 rounded-sm bg-note" />
          </div>
          <PetSprite character={me?.character ?? null} mood="happy" pose="stand" size={104} flip className="-mb-2" />
        </div>
        <div aria-hidden className="relative h-4 rounded-md bg-[color-mix(in_srgb,var(--wood)_85%,black)]" />
        <nav aria-label="ตั้งค่า" className="mx-2 grid grid-cols-1 gap-2 bg-(--wood) p-2.5 lg:grid-cols-2">
          {drawers.map((d) => (
            <Link
              key={d.href}
              href={d.href}
              className="flex min-h-16 min-w-0 items-center gap-3 rounded-lg bg-floor lg:last:col-span-2 px-3.5 pt-1.5 pb-2.5 text-floor-foreground shadow-[inset_0_-5px_0_var(--floor-line)] outline-none hover:brightness-105 focus-visible:ring-[3px] focus-visible:ring-ring"
            >
              <d.icon className="size-6 shrink-0" aria-hidden />
              <span className="min-w-0 flex-1 leading-snug break-words">
                <span className="line-clamp-2 text-base font-bold">{d.title}</span>
                <span className="line-clamp-2 text-sm">{d.desc}</span>
              </span>
              <span aria-hidden className="size-4.5 shrink-0 rounded-full bg-note shadow-[0_2px_0_var(--wood)]" />
            </Link>
          ))}
        </nav>
        <div aria-hidden className="flex justify-between px-8">
          <span className="h-9 w-6 bg-[color-mix(in_srgb,var(--wood)_85%,black)]" />
          <span className="h-9 w-6 bg-[color-mix(in_srgb,var(--wood)_85%,black)]" />
        </div>
      </div>
    </RoomPage>
  );
}
