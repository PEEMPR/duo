// Room scene: สวนลาเวนเดอร์ (garden). Static SVG, no hooks, server-component safe.
import { SceneFrame } from "./scene-frame";

export function GardenScene() {
  return (
    <SceneFrame wall="#e2daf7" floor="#bfd9a8" line="#afcb96" rug="#8d71cc" trim="#ffffff">
      <path d="M0 340Q100 286 210 330T390 312V430H0Z" fill="#a9d3b4" />
      <path d="M0 382Q120 336 230 372T390 356V430H0Z" fill="#8cbf9c" />
      <path d="M20 430V360" stroke="#5e9a76" strokeWidth="4" />
      <path d="M20 326v44" stroke="#8d71cc" strokeWidth="14" strokeLinecap="round" strokeDasharray="1 11" />
      <path d="M46 430V340" stroke="#5e9a76" strokeWidth="4" />
      <path d="M46 306v44" stroke="#8d71cc" strokeWidth="14" strokeLinecap="round" strokeDasharray="1 11" />
      <path d="M74 430V368" stroke="#5e9a76" strokeWidth="4" />
      <path d="M74 334v44" stroke="#8d71cc" strokeWidth="14" strokeLinecap="round" strokeDasharray="1 11" />
      <path d="M102 430V346" stroke="#5e9a76" strokeWidth="4" />
      <path d="M102 312v44" stroke="#8d71cc" strokeWidth="14" strokeLinecap="round" strokeDasharray="1 11" />
      <path d="M286 430V350" stroke="#5e9a76" strokeWidth="4" />
      <path d="M286 316v44" stroke="#8d71cc" strokeWidth="14" strokeLinecap="round" strokeDasharray="1 11" />
      <path d="M314 430V372" stroke="#5e9a76" strokeWidth="4" />
      <path d="M314 338v44" stroke="#8d71cc" strokeWidth="14" strokeLinecap="round" strokeDasharray="1 11" />
      <path d="M342 430V340" stroke="#5e9a76" strokeWidth="4" />
      <path d="M342 306v44" stroke="#8d71cc" strokeWidth="14" strokeLinecap="round" strokeDasharray="1 11" />
      <path d="M370 430V362" stroke="#5e9a76" strokeWidth="4" />
      <path d="M370 328v44" stroke="#8d71cc" strokeWidth="14" strokeLinecap="round" strokeDasharray="1 11" />
      <circle cx="320" cy="262" r="24" fill="#fff3b8" />
      <g fill="#fff">
        <ellipse cx="296" cy="196" rx="34" ry="13" />
        <ellipse cx="318" cy="186" rx="24" ry="14" />
      </g>
    </SceneFrame>
  );
}
