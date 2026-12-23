import Link from "next/link";
import { ChevronLeft } from "lucide-react";

/** ปุ่มกลมกลับไปหน้าก่อน · label คืออ่านให้ screen reader */
export function BackButton({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      aria-label={label}
      className="flex size-11 shrink-0 items-center justify-center rounded-full bg-card text-card-foreground outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring"
    >
      <ChevronLeft className="size-6" aria-hidden />
    </Link>
  );
}

/** หัวหน้าเพจ · back = ปุ่มกลมกลับไปหน้าก่อน (label คืออ่านให้ screen reader เช่น "กลับห้อง") */
export function PageHeader({
  title,
  description,
  back,
  children,
}: {
  title: string;
  description?: string;
  back?: { href: string; label: string };
  children?: React.ReactNode;
}) {
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <div className="flex min-w-0 items-center gap-3">
        {back && <BackButton href={back.href} label={back.label} />}
        <div className="min-w-0">
          <h1 className="text-2xl leading-tight font-bold">{title}</h1>
          {description && <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>}
        </div>
      </div>
      {children}
    </div>
  );
}
