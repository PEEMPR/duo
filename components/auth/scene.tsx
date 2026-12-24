import type { ReactNode } from "react";
import Link from "next/link";
import { Heart } from "lucide-react";
import { PetSprite } from "@/components/pet/pet-sprite";
import { Planks } from "@/components/home/planks";

// กระดาษสมุดมีบรรทัดเป็นผนัง
const RULED = "repeating-linear-gradient(to bottom, transparent 0 39px, var(--border) 39px 41px)";

/**
 * หน้าเข้าบ้าน (เข้าสู่ระบบ สมัคร): ผนังกระดาษ ประตูทรงโค้งที่ยืดตามความสูงของฟอร์ม และน้องสองตัวหน้าประตู
 * emblem = หัวใจเหนือประตู
 */
export function AuthScene({ children, emblem = false }: { children: ReactNode; emblem?: boolean }) {
  return (
    <div className="flex min-h-dvh flex-col bg-card text-card-foreground" style={{ backgroundImage: RULED }}>
      <header className="flex justify-center px-5 pt-[max(1rem,env(safe-area-inset-top))]">
        <Link href="/" className="inline-flex min-h-11 items-center gap-2 rounded-lg px-3 text-lg font-semibold focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring">
          <Heart className="size-5 fill-pop text-pop" aria-hidden /> Duo
        </Link>
      </header>
      <div className="mx-auto flex w-full max-w-[22rem] flex-1 flex-col px-5 pt-3">
        <Door emblem={emblem}>{children}</Door>
      </div>
      <div className="on-floor relative border-t-[12px] border-trim bg-floor pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        <Planks />
        <div className="pointer-events-none absolute inset-x-0 bottom-full z-10 flex items-end justify-between px-6">
          <PetSprite character="dog" mood="happy" pose="stand" size={112} />
          <PetSprite character="cat" mood="happy" pose="stand" size={112} />
        </div>
        <div className="h-20" />
      </div>
    </div>
  );
}

/** ประตูทรงโค้ง กรอบไม้ ตัวประตูสี pop-deep ยืดลงถึงพื้น */
export function Door({ children, emblem = false }: { children: ReactNode; emblem?: boolean }) {
  return (
    <div className="flex flex-1 flex-col rounded-t-[10rem] bg-[var(--wood)] px-3.5 pt-3.5">
      <div className="relative flex flex-1 flex-col rounded-t-[8.5rem] bg-pop-deep px-4 pt-16 pb-28">
        <span aria-hidden className="pointer-events-none absolute inset-x-5 top-4 bottom-0 rounded-t-[7rem] border-[3px] border-b-0" style={{ borderColor: "color-mix(in srgb, var(--wood) 45%, transparent)" }} />
        {emblem && <Heart aria-hidden className="absolute top-5 left-1/2 size-10 -translate-x-1/2 fill-card text-card" />}
        <span aria-hidden className="absolute right-5 bottom-5 size-3.5 rounded-full bg-floor" />
        <div className="relative z-10 flex flex-col">{children}</div>
      </div>
    </div>
  );
}

/** กระดาษขาวแปะบนประตู: หัวข้อ คำอธิบาย แล้วฟอร์ม */
export function AuthPaper({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return (
    <section className="white-paper flex flex-col gap-4 rounded-2xl bg-card p-5 text-card-foreground shadow-paper">
      <div className="flex min-w-0 flex-col gap-1">
        <h1 className="text-2xl leading-tight font-bold break-words">{title}</h1>
        <p className="text-sm break-words text-muted-foreground">{description}</p>
      </div>
      {children}
    </section>
  );
}
