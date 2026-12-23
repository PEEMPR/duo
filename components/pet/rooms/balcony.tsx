// Room scene: ระเบียงยามเย็น (balcony). Static SVG, no hooks, server-component safe.
import { SceneFrame } from "./scene-frame";

export function BalconyScene() {
  return (
    <SceneFrame wall="#ffcfa3" floor="#d99a6c" line="#c98658" rug="#4c8fb0" trim="#ffffff">
      <circle cx="292" cy="338" r="62" fill="#ffe08a" />
      <path d="M0 428V356h34v-30h40v44h44v-60h44v38h42v-22h46v52h42v-36h44v28h54v58z" fill="#e8907a" />
      <path d="M0 232Q98 282 195 240T390 232" fill="none" stroke="#8a5a3b" strokeWidth="3" />
      <circle cx="40" cy="254" r="8" fill="#fff3b8" />
      <circle cx="94" cy="266" r="8" fill="#fff3b8" />
      <circle cx="150" cy="262" r="8" fill="#fff3b8" />
      <circle cx="206" cy="246" r="8" fill="#fff3b8" />
      <circle cx="262" cy="250" r="8" fill="#fff3b8" />
      <circle cx="318" cy="252" r="8" fill="#fff3b8" />
      <circle cx="366" cy="244" r="8" fill="#fff3b8" />
      <rect y="366" width="390" height="10" rx="5" fill="#fff" />
      <path d="M16 372V430M48 372V430M80 372V430M112 372V430M144 372V430M176 372V430M208 372V430M240 372V430M272 372V430M304 372V430M336 372V430M368 372V430" stroke="#fff" strokeWidth="7" />
    </SceneFrame>
  );
}
