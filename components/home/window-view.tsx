/** ช่วงเวลาของวิวนอกหน้าต่าง */
export type Sky = "day" | "dusk" | "night";

export function skyAt(hour: number): Sky {
  if (hour >= 6 && hour < 17) return "day";
  if (hour >= 17 && hour < 19) return "dusk";
  return "night";
}

const SKY: Record<Sky, { air: string; orb: string; town: string }> = {
  day: { air: "#d5eef8", orb: "#ffd95e", town: "#8fc3a6" },
  dusk: { air: "#ffcfa3", orb: "#ffe08a", town: "#e8907a" },
  night: { air: "#24305f", orb: "#fff1c1", town: "#4b4370" },
};

const STAR = "M0-9 2.6-3 9-2.6 4 1.6 5.6 8 0 4.5-5.6 8-4 1.6-9-2.6-2.6-3Z";

/** หน้าต่างเช็กอิน (viewBox 186×190) · open = รวบม่านไว้สองข้าง */
export function WindowView({ sky, open }: { sky: Sky; open: boolean }) {
  const c = SKY[sky];
  return (
    <svg viewBox="0 0 186 190" className="block w-full" aria-hidden focusable="false">
      <rect x="8" y="6" width="170" height="172" rx="8" fill="var(--trim)" />
      <rect x="18" y="16" width="150" height="152" fill={c.air} />
      <circle cx="93" cy={sky === "dusk" ? 118 : 60} r={sky === "night" ? 18 : 26} fill={c.orb} />
      {sky === "night" && (
        <g fill={c.orb}>
          <path transform="translate(58 44) scale(.7)" d={STAR} />
          <path transform="translate(130 38) scale(.8)" d={STAR} />
          <path transform="translate(126 88) scale(.55)" d={STAR} />
        </g>
      )}
      <path d="M18 168v-32h22v-14h20v20h30v-24h26v18h24v-10h28v42z" fill={c.town} />
      <g className="motion-safe:transition-transform motion-safe:duration-500">
        {open ? (
          <>
            <path d="M14 12H50Q46 96 34 176H14Z" fill="var(--pop)" />
            <path d="M172 12H136Q140 96 152 176H172Z" fill="var(--pop)" />
            <path d="M24 14v160M35 14Q34 100 28 174M162 14v160M151 14Q152 100 158 174" stroke="var(--pop-deep)" strokeWidth="2" fill="none" opacity=".6" />
          </>
        ) : (
          <>
            <path d="M14 12H87Q84 94 89 176H14Z" fill="var(--pop)" />
            <path d="M172 12H99Q102 94 97 176H172Z" fill="var(--pop)" />
            <path d="M32 14v160M52 14v160M71 14v160M115 14v160M134 14v160M154 14v160" stroke="var(--pop-deep)" strokeWidth="2.5" opacity=".6" />
          </>
        )}
      </g>
      <rect x="0" y="0" width="186" height="10" rx="5" fill="var(--wood)" />
      <rect x="2" y="176" width="182" height="12" rx="4" fill="var(--trim)" />
    </svg>
  );
}
