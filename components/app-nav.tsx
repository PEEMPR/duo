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

/** เมนูข้าง (จอใหญ่) · มือถือไม่มีแถบเมนู: เข้าแต่ละหน้าจากของในห้อง แล้วกลับด้วยปุ่มกลับบนหัวหน้าเพจ */
export function SideNav() {
  const path = usePathname();
  return (
    <nav className="flex flex-col gap-1">
      {NAV.map(({ href, label, icon: Icon }) => (
        <Link
          key={href}
          href={href}
          aria-current={path.startsWith(href) ? "page" : undefined}
          className={cn(
            "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground",
            path.startsWith(href) && "bg-primary font-semibold text-primary-foreground hover:bg-primary hover:text-primary-foreground",
          )}
        >
          <Icon className="size-4" />
          {label}
        </Link>
      ))}
    </nav>
  );
}
