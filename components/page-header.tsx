import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { MobileMenu } from "@/components/mobile-menu";
import { cn } from "@/lib/utils";

/** ปุ่มกลมกลับไปหน้าก่อน · label คืออ่านให้ screen reader */
export function BackButton({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      aria-label={label}
      className="relative flex size-11 shrink-0 items-center justify-center rounded-full bg-card text-card-foreground outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring"
    >
      <ChevronLeft className="size-6" aria-hidden />
      {/* น้องมีเรื่องใหม่ (PetCorner วาง data-pet-new) */}
      {href === "/dashboard" && <span aria-hidden className="absolute -top-0.5 -right-0.5 hidden size-3.5 rounded-full bg-pop ring-2 ring-background group-has-data-pet-new/app:block" />}
    </Link>
  );
}

/** หัวหน้าเพจ · หน้าหลัก (กลับไปหน้าแรก) มีปุ่มเมนู ☰ บนมือถือ · back = ปุ่มกลมกลับไปหน้าก่อน (label คืออ่านให้ screen reader เช่น "กลับห้อง") */
export function PageHeader({
  title,
  description,
  back,
  level: Title = "h1",
  children,
}: {
  title: string;
  description?: string;
  back?: { href: string; label: string };
  level?: "h1" | "h2";
  children?: React.ReactNode;
}) {
  const main = back?.href === "/dashboard";
  return (
    // หน้าหลักบนมือถือมีปุ่มเพิ่มหนึ่งปุ่ม: บีบช่องไฟ และย่อชื่อบนจอแคบ ให้ปุ่มขวายังอยู่แถวเดียวกัน
    <div className={cn("mb-5 flex flex-wrap items-center justify-between gap-3", main && "max-md:items-start max-md:gap-x-2")}>
      <div className={cn("flex min-w-0 items-center gap-3", main && "max-md:items-start max-md:gap-2")}>
        {main && <MobileMenu />}
        {back && <BackButton href={back.href} label={back.label} />}
        <div className="min-w-0">
          <Title className={cn("text-2xl leading-tight font-bold", main && "max-[389px]:text-xl")}>{title}</Title>
          {description && <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>}
        </div>
      </div>
      {children}
    </div>
  );
}
