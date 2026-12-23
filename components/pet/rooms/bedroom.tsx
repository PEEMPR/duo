// Room scene: ห้องนอนสีชมพู (bedroom). Static SVG, no hooks, server-component safe.
import { SceneFrame } from "./scene-frame";

export function BedroomScene() {
  return (
    <SceneFrame wall="#fbd3da" floor="#e9b872" line="#d9a25a" rug="#ef7362" trim="#ffffff">
      <rect x="196" y="258" width="190" height="150" rx="26" fill="#e98a9b" />
      <rect x="180" y="352" width="210" height="84" rx="16" fill="#fff" />
      <rect x="180" y="388" width="210" height="48" rx="14" fill="#f4a9b6" />
      <rect x="206" y="322" width="78" height="44" rx="18" fill="#fff" />
      <rect x="296" y="322" width="78" height="44" rx="18" fill="#fff3b8" />
      <path d="M40 300h44l-10-46H50z" fill="#f6c42f" />
      <path d="M62 300v90" stroke="#8a5a3b" strokeWidth="6" />
      <rect x="22" y="388" width="80" height="42" rx="6" fill="#8a5a3b" />
      <rect x="54" y="404" width="16" height="6" rx="3" fill="#f6c42f" />
    </SceneFrame>
  );
}
