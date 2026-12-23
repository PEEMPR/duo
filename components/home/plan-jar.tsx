const STAR = "M0-9 2.6-3 9-2.6 4 1.6 5.6 8 0 4.5-5.6 8-4 1.6-9-2.6-2.6-3Z";
/** ตำแหน่งดาวจากก้นโหลขึ้นไป */
const SPOTS = [[18, 68], [39, 69], [28, 54], [44, 50], [15, 47], [30, 37], [44, 31], [16, 28]] as const;

/** โหลดาว: ดาวหนึ่งดวง = milestone ที่เสร็จหนึ่งข้อ (แผนที่มีเกิน 8 ข้อจะเทียบเป็นสัดส่วน) */
export function PlanJar({ done, total }: { done: number; total: number }) {
  const stars = total <= SPOTS.length ? done : Math.round((done / total) * SPOTS.length);
  return (
    <svg viewBox="0 0 58 84" className="block w-14 shrink-0" aria-hidden focusable="false">
      <rect x="4" y="14" width="50" height="68" rx="12" fill="#eaf7fb" stroke="#7fa9b8" strokeWidth="2.5" />
      {SPOTS.slice(0, stars).map(([x, y]) => (
        <path key={`${x}-${y}`} transform={`translate(${x} ${y})`} d={STAR} fill="#f6c42f" />
      ))}
      <rect x="8" y="2" width="42" height="13" rx="4" fill="var(--pop-deep)" />
    </svg>
  );
}
