import type { ReactElement } from "react";
import { BedroomScene } from "./bedroom";
import { CafeScene } from "./cafe";
import { BalconyScene } from "./balcony";
import { GardenScene } from "./garden";
import { StargazeScene } from "./stargaze";

import type { RoomId } from "@/lib/core/pet";

/** wall/floor/line ตรงกับสีในฉากของห้องนั้น · ink = สีตัวหนังสือที่วางบนผนังและพื้นตรง ๆ */
export const ROOM_META: Record<RoomId, { label: string; swatch: [string, string]; wall: string; floor: string; line: string; trim: string; ink: string }> = {
  bedroom: { label: "ห้องนอนสีชมพู", swatch: ["#fbd3da", "#d9503f"], wall: "#fbd3da", floor: "#e9b872", line: "#d9a25a", trim: "#ffffff", ink: "#2b2a4a" },
  cafe: { label: "ห้องนั่งเล่นคาเฟ่", swatch: ["#f4e2c6", "#8a5a3b"], wall: "#f4e2c6", floor: "#ddb07a", line: "#cb9a61", trim: "#ffffff", ink: "#2b2a4a" },
  balcony: { label: "ระเบียงยามเย็น", swatch: ["#ffcfa3", "#4c8fb0"], wall: "#ffcfa3", floor: "#d99a6c", line: "#c98658", trim: "#ffffff", ink: "#2b2a4a" },
  garden: { label: "สวนลาเวนเดอร์", swatch: ["#e2daf7", "#8d71cc"], wall: "#e2daf7", floor: "#bfd9a8", line: "#afcb96", trim: "#ffffff", ink: "#2b2a4a" },
  stargaze: { label: "ห้องดูดาว", swatch: ["#24305f", "#f6c42f"], wall: "#2a2747", floor: "#5f5689", line: "#6e6499", trim: "#3d3658", ink: "#ffffff" },
};

const SCENES: Record<RoomId, () => ReactElement> = {
  bedroom: BedroomScene,
  cafe: CafeScene,
  balcony: BalconyScene,
  garden: GardenScene,
  stargaze: StargazeScene,
};

export function RoomScene({ room }: { room: RoomId }): ReactElement {
  const Scene = SCENES[room] ?? BedroomScene;
  return <Scene />;
}
