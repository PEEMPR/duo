"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarHeart, HeartPulse, Home, ListChecks, NotebookPen, PawPrint, Settings, Target } from "lucide-react";
import { cn } from "@/lib/utils";

export const NAV = [
  { href: "/dashboard", label: "หน้าแรก", icon: Home },
  { href: "/room", label: "ห้องน้อง", icon: PawPrint },
  { href: "/calendar", label: "ปฏิทิน", icon: CalendarHeart },
  { href: "/lists", label: "รายการ", icon: ListChecks },
  { href: "/checkin", label: "เช็กอิน", icon: HeartPulse },
  { href: "/plans", label: "แผน", icon: Target },
  { href: "/notes", label: "บันทึก", icon: NotebookPen },
  { href: "/settings", label: "ตั้งค่า", icon: Settings },
];

/** ลิ้นชักเมนูในตู้ข้างซ้าย (จอใหญ่) · มือถือไม่มีแถบเมนู: เข้าแต่ละหน้าจากของในห้อง แล้วกลับด้วยปุ่มกลับบนหัวหน้าเพจ */
export function SideNav() {
  const path = usePathname();
  return (
    <nav aria-label="เมนู" className="flex flex-col gap-2.5">
      {NAV.map(({ href, label, icon: Icon }) => (
        <Link
          key={href}
          href={href}
          aria-current={path.startsWith(href) ? "page" : undefined}
          className={cn(
            "flex min-h-12 items-center gap-3 rounded-lg bg-card px-4 text-sm font-semibold text-card-foreground shadow-[0_4px_0_var(--floor-line)] outline-none transition-colors hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring",
            path.startsWith(href) && "bg-primary text-primary-foreground hover:bg-primary",
          )}
        >
          <Icon className="size-5 shrink-0" aria-hidden />
          {label}
          <span aria-hidden className="ml-auto size-2.5 shrink-0 rounded-full bg-[#f6c42f]" />
        </Link>
      ))}
    </nav>
  );
}
