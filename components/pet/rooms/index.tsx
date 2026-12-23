import type { ReactElement } from "react";
import { BedroomScene } from "./bedroom";
import { CafeScene } from "./cafe";
import { BalconyScene } from "./balcony";
import { GardenScene } from "./garden";
import { StargazeScene } from "./stargaze";

import type { RoomId } from "@/lib/core/pet";

export const ROOM_META: Record<RoomId, { label: string; swatch: [string, string] }> = {
  bedroom: { label: "ห้องนอนสีชมพู", swatch: ["#fbd3da", "#d9503f"] },
  cafe: { label: "ห้องนั่งเล่นคาเฟ่", swatch: ["#f4e2c6", "#8a5a3b"] },
  balcony: { label: "ระเบียงยามเย็น", swatch: ["#ffcfa3", "#4c8fb0"] },
  garden: { label: "สวนลาเวนเดอร์", swatch: ["#e2daf7", "#8d71cc"] },
  stargaze: { label: "ห้องดูดาว", swatch: ["#24305f", "#f6c42f"] },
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
