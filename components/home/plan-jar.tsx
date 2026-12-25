import { cn } from "@/lib/utils";

/** เหรียญ [x, y, รัศมี] เรียงจากก้นโหลขึ้นไป ขนาดคละกันและวางพิงกันพอดี (ย้ายเหรียญหนึ่งต้องขยับเหรียญที่อยู่บนด้วย) */
const COINS = [
  [16.4, 74, 6.4],
  [30.4, 73.2, 7.2],
  [44.8, 72.4, 6.6],
  [10.8, 63.6, 5.1],
  [22.8, 60.6, 7],
  [37.6, 60.8, 6.8],
  [47.6, 54.6, 4.7],
  [12.8, 53.8, 4.6],
  [30.4, 51.6, 4.4],
  [39.6, 49.6, 4.3],
  [20.8, 46.6, 5.8],
  [32.4, 39.6, 7.4],
  [47.6, 44.6, 4.8],
  [11.2, 39.8, 5.6],
  [44.8, 34.2, 5.7],
  [20.8, 33.6, 5.4],
  [11.6, 26.4, 6],
  [35.2, 26, 6.2],
  [46.8, 23.2, 5.2],
  [24, 23.4, 5],
] as const;

/** สัญลักษณ์บาท วาดที่รัศมี 10 แล้วย่อตามเหรียญ */
const BAHT = "M-2.7-4.2V3.4H.9A1.95 1.95 0 0 0 .9-.5H-2.7M-2.7-4.2H.6A1.85 1.85 0 0 1 .6-.5M-.5-5.8V5";

/** โหลเหรียญ: เหรียญหนึ่งอัน = milestone ที่เสร็จหนึ่งข้อ (แผนที่มีเกิน 20 ข้อจะเทียบเป็นสัดส่วน) · ghost = วาดเส้นเหรียญที่ยังไม่ได้ */
export function PlanJar({ done, total, ghost = false, className }: { done: number; total: number; ghost?: boolean; className?: string }) {
  const few = total <= COINS.length;
  const coins = few ? done : Math.round((done / total) * COINS.length);
  const slots = ghost ? Math.min(total, COINS.length) : coins;
  return (
    <svg viewBox="0 0 58 84" className={cn("block w-14 shrink-0", className)} aria-hidden focusable="false">
      <rect x="4" y="14" width="50" height="68" rx="12" fill="#eaf7fb" stroke="#7fa9b8" strokeWidth="2.5" />
      {COINS.slice(0, slots).map(([x, y, r], i) =>
        i < coins ? (
          <g key={i} data-coin="" transform={`translate(${x} ${y}) rotate(${(i % 3) * 14 - 14}) scale(${r / 10})`}>
            {/* ขอบหนาด้านล่าง หน้าเหรียญ แล้วแสงเงากับประกาย */}
            <circle r="10" fill="#c27c10" />
            <circle cy="-.9" r="9.1" fill="#ffc928" />
            <circle cy="-.9" r="7.2" fill="#f2b01c" />
            <circle cy="-.4" r="6.7" fill="#ffd650" />
            <path d={BAHT} fill="none" stroke="#a8640f" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M-7.3-3.6A7.9 7.9 0 0 1-2.8-8" fill="none" stroke="#fff6cf" strokeWidth="1.5" strokeLinecap="round" />
            <path d="M5.6-7.6 6.2-5.9 7.9-5.3 6.2-4.7 5.6-3 5-4.7 3.3-5.3 5-5.9Z" fill="#fff" />
          </g>
        ) : (
          <circle key={i} data-coin-ghost="" cx={x} cy={y} r={r - 0.5} fill="none" stroke="#7fa9b8" strokeWidth="1" />
        ),
      )}
      <rect x="8" y="2" width="42" height="13" rx="4" fill="var(--pop-deep)" />
    </svg>
  );
}
