"use client";

import { useRef } from "react";
import { useRouter } from "next/navigation";

/** ปัดซ้าย/ขวาบนตารางเดือนเพื่อไปเดือนถัดไป/ก่อนหน้า (แตะวัน/เลื่อนแนวตั้งยังทำงานปกติ) */
export function SwipeMonth({ prevHref, nextHref, children }: { prevHref: string; nextHref: string; children: React.ReactNode }) {
  const router = useRouter();
  const start = useRef<{ x: number; y: number } | null>(null);

  return (
    <div
      style={{ touchAction: "pan-y pinch-zoom" }}
      onTouchStart={(e) => {
        const t = e.touches[0];
        start.current = e.touches.length === 1 ? { x: t.clientX, y: t.clientY } : null;
      }}
      onTouchCancel={() => { start.current = null; }}
      onTouchEnd={(e) => {
        const s = start.current;
        start.current = null;
        if (!s || (window.visualViewport?.scale ?? 1) > 1) return;
        const t = e.changedTouches[0];
        const dx = t.clientX - s.x;
        const dy = t.clientY - s.y;
        if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
        router.push(dx < 0 ? nextHref : prevHref, { scroll: false });
      }}
    >
      {children}
    </div>
  );
}
