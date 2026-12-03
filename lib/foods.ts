/** อาหารที่ป้อนน้องได้ (หน้าตาอย่างเดียว · หักจากขนมกองเดียวกัน) — ใช้ได้ทั้ง client และ server */
export const FOODS = [
  { id: "cookie", emoji: "🍪", name: "คุกกี้" },
  { id: "fish", emoji: "🐟", name: "ปลา" },
  { id: "meat", emoji: "🍖", name: "เนื้อ" },
  { id: "berry", emoji: "🍓", name: "สตรอว์เบอร์รี" },
  { id: "milk", emoji: "🥛", name: "นม" },
] as const;
export type FoodId = (typeof FOODS)[number]["id"];
export const DEFAULT_FOOD: FoodId = "cookie";
export const isFoodId = (v: unknown): v is FoodId => FOODS.some((f) => f.id === v);
export const foodOf = (v: unknown) => FOODS.find((f) => f.id === v) ?? FOODS[0];
