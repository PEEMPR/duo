import type { ReactNode } from "react";

/**
 * โครงห้องกลางของทุกฉาก (viewBox 390×520): ผนัง → ของในห้อง → บัวผนัง → พื้นไม้ → พรม
 * children วาดบนผนัง โดยพื้นเริ่มที่ y = 440 ในพิกัดของแบบร่าง (เลื่อนขึ้น 62 ให้ตรงกับฉากในแอป)
 */
export function SceneFrame({ wall, floor, line, rug, trim, children }: { wall: string; floor: string; line: string; rug: string; trim: string; children: ReactNode }) {
  return (
    <svg viewBox="0 0 390 520" width="100%" height="100%" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
      <rect width="390" height="520" fill={wall} />
      <g transform="translate(0 -62)">{children}</g>
      <rect y="366" width="390" height="12" fill={trim} />
      <rect y="378" width="390" height="142" fill={floor} />
      <path d="M0 418H390M0 462H390M0 506H390M90 378v40M260 418v44M130 462v44M320 378v40" stroke={line} strokeWidth="2" />
      <ellipse cx="195" cy="474" rx="180" ry="32" fill={rug} />
      <ellipse cx="195" cy="474" rx="152" ry="23" fill="none" stroke="#ffffff" strokeWidth="2.5" strokeDasharray="7 9" />
    </svg>
  );
}
