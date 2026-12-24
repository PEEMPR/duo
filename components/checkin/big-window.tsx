import type { Sky } from "@/components/home/window-view";

// สีวิวนอกหน้าต่างผสมจาก token
const SKY: Record<Sky, { air: string; orb: string; town: string }> = {
  day: { air: "color-mix(in srgb, var(--ring) 20%, white)", orb: "var(--note)", town: "color-mix(in srgb, var(--success) 45%, white)" },
  dusk: { air: "color-mix(in srgb, var(--pop) 35%, var(--note))", orb: "var(--note)", town: "color-mix(in srgb, var(--pop) 75%, var(--note))" },
  night: { air: "var(--note-foreground)", orb: "var(--note)", town: "color-mix(in srgb, var(--ring) 35%, var(--note-foreground))" },
};

// ม่านเปิด: เลื่อนจากปิดสนิทไปรวบข้าง ครั้งเดียวตอนโหลด
const CSS = `
@keyframes checkin-curtain { from { transform: scaleX(2.8); } to { transform: scaleX(1); } }
.checkin-curtain { transform-box: fill-box; transform-origin: left; animation: checkin-curtain .7s ease-in-out .15s both; }
@media (prefers-reduced-motion: reduce) { .checkin-curtain { animation: none; } }
`;

const MIRROR = "translate(360 0) scale(-1 1)";

function ClosedHalf() {
  return (
    <>
      <path d="M24 22H180V228H24Z" fill="var(--pop)" />
      <path d="M44 22v206M67 22v206M90 22v206M113 22v206M136 22v206M159 22v206M180 22v206" stroke="var(--pop-deep)" strokeWidth="3" />
    </>
  );
}

function OpenHalf() {
  return (
    <g className="checkin-curtain">
      <path d="M24 22H80Q76 140 64 228H24Z" fill="var(--pop)" />
      <path d="M40 22Q40 130 34 228M58 22Q57 130 49 228" stroke="var(--pop-deep)" strokeWidth="3" fill="none" />
    </g>
  );
}

/** หน้าต่างใหญ่ (viewBox 360×250) · open = รวบม่านไว้สองข้าง */
export function BigWindow({ sky, open }: { sky: Sky; open: boolean }) {
  const c = SKY[sky];
  const Half = open ? OpenHalf : ClosedHalf;
  return (
    <svg viewBox="0 0 360 250" className="block w-full" aria-hidden focusable="false">
      <style>{CSS}</style>
      <rect x="12" y="8" width="336" height="232" rx="12" fill="var(--trim)" />
      <rect x="24" y="22" width="312" height="206" fill={c.air} />
      <circle cx="248" cy={sky === "dusk" ? 156 : 78} r={sky === "night" ? 24 : 36} fill={c.orb} />
      <path d="M24 228v-46h36v-20h40v32h48v-46h46v30h40v-18h44v40h30v-24h28v52z" fill={c.town} />
      <Half />
      <g transform={MIRROR}>
        <Half />
      </g>
      <rect x="0" y="4" width="360" height="13" rx="6.5" fill="var(--wood)" />
      <rect x="2" y="233" width="356" height="15" rx="5" fill="var(--trim)" />
    </svg>
  );
}
