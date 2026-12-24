import { PetSprite } from "@/components/pet/pet-sprite";
import { cn } from "@/lib/utils";

// ช่องหน้าต่างในแบบ (พิกัด viewBox "0 170 390 390") ตรงนี้ซ้อนน้องไว้ข้างบน
const WINDOWS = [
  { x: 80, character: "dog" },
  { x: 238, character: "cat" },
] as const;
const pctX = (x: number) => `${(x / 390) * 100}%`;
const pctY = (y: number) => `${((y - 170) / 390) * 100}%`;

/** บ้านหลังเล็กที่หน้าต่างมีน้องอยู่ข้างใน (หน้าแรก) */
export function HouseIllustration({ className }: { className?: string }) {
  return (
    <div className={cn("relative aspect-square w-full", className)}>
      <svg viewBox="0 170 390 390" className="absolute inset-0 size-full" aria-hidden focusable="false">
        <g className="fill-card">
          <ellipse cx="52" cy="206" rx="36" ry="13" />
          <ellipse cx="74" cy="196" rx="24" ry="15" />
          <ellipse cx="346" cy="184" rx="30" ry="11" />
        </g>
        <rect y="500" width="390" height="344" className="fill-[color-mix(in_srgb,var(--success)_30%,var(--card))]" />
        <g className="fill-[color-mix(in_srgb,var(--success)_55%,var(--card))]">
          <circle cx="42" cy="500" r="26" />
          <circle cx="68" cy="508" r="18" />
          <circle cx="350" cy="500" r="26" />
          <circle cx="324" cy="508" r="18" />
        </g>
        <path d="M176 512h54l40 60H136z" className="fill-floor" />
        <rect x="268" y="206" width="28" height="60" className="fill-[var(--wood)]" />
        <rect x="62" y="306" width="266" height="206" className="fill-card" />
        <path d="M36 318L195 188 354 318Z" className="fill-pop-deep stroke-pop-deep" strokeWidth="8" strokeLinejoin="round" strokeLinecap="round" />
        <path transform="translate(195 272) scale(1.5)" d="M0 12C-10 4-13-1-13-5A6.5 6.5 0 0 1 0-7 6.5 6.5 0 0 1 13-5c0 4-3 9-13 17z" className="fill-card" />
        {WINDOWS.map((w) => (
          <rect key={w.x} x={w.x} y="372" width="72" height="76" rx="8" className="fill-[var(--wood)]" />
        ))}
        <path d="M166 425a29 29 0 0 1 58 0V512h-58z" className="fill-primary" />
        <circle cx="212" cy="462" r="5" className="fill-floor" />
      </svg>
      {WINDOWS.map((w) => (
        <div key={w.x} className="absolute overflow-hidden rounded-[6px] bg-note" style={{ left: pctX(w.x + 6), top: pctY(378), width: pctX(60), height: `${(64 / 390) * 100}%` }}>
          <PetSprite character={w.character} mood="happy" pose="stand" size={100} className="absolute top-1/2 left-1/2 h-auto w-[125%] max-w-none -translate-x-1/2 -translate-y-[42%]" />
        </div>
      ))}
    </div>
  );
}
