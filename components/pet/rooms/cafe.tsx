// Room scene: ห้องนั่งเล่นคาเฟ่ (cafe). Static SVG, no hooks, server-component safe.
import { SceneFrame } from "./scene-frame";

export function CafeScene() {
  return (
    <SceneFrame wall="#f4e2c6" floor="#ddb07a" line="#cb9a61" rug="#7fb3a0" trim="#ffffff">
      <rect x="18" y="246" width="116" height="184" rx="8" fill="#a8724c" />
      <path d="M28 300h96M28 360h96" stroke="#7e5233" strokeWidth="8" />
      <rect x="32" y="262" width="13" height="34" rx="2" fill="#d9503f" />
      <rect x="48" y="268" width="11" height="28" rx="2" fill="#f6c42f" />
      <rect x="62" y="258" width="14" height="38" rx="2" fill="#fff" />
      <rect x="80" y="266" width="12" height="30" rx="2" fill="#7fb3a0" />
      <rect x="34" y="320" width="14" height="36" rx="2" fill="#7fb3a0" />
      <rect x="52" y="326" width="12" height="30" rx="2" fill="#d9503f" />
      <rect x="90" y="322" width="24" height="34" rx="2" fill="#fff" />
      <rect x="34" y="380" width="16" height="46" rx="2" fill="#f6c42f" />
      <rect x="54" y="386" width="13" height="40" rx="2" fill="#fff" />
      <rect x="72" y="378" width="14" height="48" rx="2" fill="#d9503f" />
      <rect x="172" y="330" width="204" height="70" rx="26" fill="#c98b5e" />
      <rect x="160" y="366" width="228" height="62" rx="18" fill="#b8784c" />
      <rect x="190" y="342" width="54" height="40" rx="12" fill="#f6c42f" />
      <rect x="306" y="342" width="54" height="40" rx="12" fill="#7fb3a0" />
      <circle cx="330" cy="272" r="30" fill="#fff" stroke="#8a5a3b" strokeWidth="6" />
      <path d="M330 272V254M330 272l11 7" stroke="#8a5a3b" strokeWidth="4" strokeLinecap="round" />
    </SceneFrame>
  );
}
