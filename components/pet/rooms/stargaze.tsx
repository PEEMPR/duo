// Room scene: ห้องดูดาว (stargaze). Static SVG, no hooks, server-component safe.
import { SceneFrame } from "./scene-frame";

export function StargazeScene() {
  return (
    <SceneFrame wall="#2a2747" floor="#5f5689" line="#6e6499" rug="#9a82d6" trim="#3d3658">
      <circle cx="262" cy="322" r="104" fill="#4b4370" />
      <circle cx="262" cy="322" r="92" fill="#24305f" />
      <path transform="translate(222 280) scale(1)" d="M0-9 2.600-3 9-2.600 4 1.600 5.600 8 0 4.500-5.600 8-4 1.600-9-2.600-2.600-3Z" fill="#fff1c1" />
      <path transform="translate(300 270) scale(0.7)" d="M0-9 2.600-3 9-2.600 4 1.600 5.600 8 0 4.500-5.600 8-4 1.600-9-2.600-2.600-3Z" fill="#fff1c1" />
      <path transform="translate(322 330) scale(1.1)" d="M0-9 2.600-3 9-2.600 4 1.600 5.600 8 0 4.500-5.600 8-4 1.600-9-2.600-2.600-3Z" fill="#fff1c1" />
      <path transform="translate(236 352) scale(0.6)" d="M0-9 2.600-3 9-2.600 4 1.600 5.600 8 0 4.500-5.600 8-4 1.600-9-2.600-2.600-3Z" fill="#fff1c1" />
      <path transform="translate(276 382) scale(0.8)" d="M0-9 2.600-3 9-2.600 4 1.600 5.600 8 0 4.500-5.600 8-4 1.600-9-2.600-2.600-3Z" fill="#fff1c1" />
      <path transform="translate(192 322) scale(0.6)" d="M0-9 2.600-3 9-2.600 4 1.600 5.600 8 0 4.500-5.600 8-4 1.600-9-2.600-2.600-3Z" fill="#fff1c1" />
      <path d="M282 296a32 32 0 1 0 20 46 26 26 0 0 1-20-46z" fill="#fff1c1" />
      <g stroke="#8a5a3b" strokeWidth="7" strokeLinecap="round">
        <path d="M74 366L46 430M74 366L102 430M74 366V430" />
      </g>
      <g transform="rotate(-28 74 354)">
        <rect x="24" y="338" width="86" height="28" rx="8" fill="#f4f0ff" />
        <rect x="104" y="332" width="20" height="40" rx="6" fill="#f6c42f" />
      </g>
    </SceneFrame>
  );
}
