"use client";

import { Heart, Menu, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { SideNav } from "@/components/app-nav";
import { cn } from "@/lib/utils";

const SWIPE_CLOSE_PX = 60;
const round = "flex size-11 shrink-0 items-center justify-center rounded-full bg-card text-card-foreground outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring";

/** ปุ่ม ☰ + ตู้เมนูที่เลื่อนออกมาจากซ้าย (มือถือ) · ไม่ทำปัดจากขอบจอเพื่อเปิด เพราะชนกับท่าย้อนกลับของเครื่อง */
export function MobileMenu({ className }: { className?: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  const startX = useRef<number | null>(null);
  const [opened, setOpened] = useState(false); // ใส่เมนูลง DOM เมื่อเปิดครั้งแรก

  // หมุนจอ/ขยายจนถึงจอใหญ่: ตู้ถูกซ่อน ต้องปิดด้วย ไม่งั้นหน้าหลังกดไม่ได้
  useEffect(() => {
    const wide = window.matchMedia("(min-width: 48rem)");
    const onChange = () => wide.matches && ref.current?.close();
    wide.addEventListener("change", onChange);
    return () => wide.removeEventListener("change", onChange);
  }, []);

  const drag = (px: number | null) => {
    const el = ref.current;
    if (!el) return;
    el.style.transition = px === null ? "" : "none";
    el.style.translate = px === null ? "" : `${px}px 0`;
  };
  const endDrag = (e: React.PointerEvent) => {
    if (startX.current === null) return;
    const moved = e.clientX - startX.current;
    startX.current = null;
    drag(null);
    if (e.type === "pointerup" && moved < -SWIPE_CLOSE_PX) ref.current?.close();
  };

  return (
    <>
      <button
        type="button"
        aria-label="เปิดเมนู"
        aria-haspopup="dialog"
        onClick={() => {
          setOpened(true);
          ref.current?.showModal();
        }}
        className={cn(round, "md:hidden", className)}
      >
        <Menu className="size-5" aria-hidden />
      </button>
      <dialog
        ref={ref}
        aria-label="เมนูทั้งหมด"
        onClick={(e) => {
          // แตะนอกตู้ หรือเลือกเมนูแล้ว
          if (e.target === e.currentTarget || (e.target as Element).closest("a")) ref.current?.close();
        }}
        onPointerDown={(e) => {
          if (e.pointerType === "touch" && e.isPrimary && e.target !== e.currentTarget) startX.current = e.clientX;
        }}
        onPointerMove={(e) => {
          if (startX.current !== null && e.isPrimary) drag(Math.min(0, e.clientX - startX.current));
        }}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        className="nav-drawer on-floor m-0 h-dvh max-h-none w-[min(20rem,80vw)] max-w-none touch-pan-y overflow-y-auto overscroll-contain border-r-[10px] border-(--wood) bg-floor p-0 text-left backdrop:bg-black/50 md:hidden"
      >
        <div className="flex min-h-full flex-col px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1.25rem,env(safe-area-inset-bottom))]">
          <div className="mb-4 flex items-center gap-2 pl-1">
            <Heart className="size-5 shrink-0 fill-pop text-pop" aria-hidden />
            <span className="flex-1 text-lg font-bold">เมนู</span>
            <button type="button" aria-label="ปิดเมนู" onClick={() => ref.current?.close()} className={round}>
              <X className="size-5" aria-hidden />
            </button>
          </div>
          {opened && <SideNav />}
        </div>
      </dialog>
    </>
  );
}
