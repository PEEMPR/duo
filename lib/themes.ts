/** ธีมสำเร็จรูปที่แต่ละคู่เลือกได้ในหน้าตั้งค่า (ค่าสีจริงอยู่ใน app/globals.css → .theme-<id>; themeColor = สี status bar บนมือถือ ตรงกับ --background; swatch = ผนัง พื้น พรม) */
export const THEMES = [
  { id: "sky", themeColor: "#bfe0ea", name: "ฟ้ายามเช้า", swatch: ["#bfe0ea", "#e9b872", "#ef7362"] },
  { id: "rose", themeColor: "#f9d3da", name: "ชมพูกุหลาบ", swatch: ["#f9d3da", "#e9b872", "#e0607e"] },
  { id: "cocoa", themeColor: "#f2e4cc", name: "ครีมโกโก้", swatch: ["#f2e4cc", "#c99a6b", "#d65a4e"] },
  { id: "sunset", themeColor: "#ffd3b0", name: "ส้มซันเซ็ต", swatch: ["#ffd3b0", "#d99a6c", "#ee5f2a"] },
  { id: "lavender", themeColor: "#ddd3f5", name: "ลาเวนเดอร์", swatch: ["#ddd3f5", "#c9b48f", "#8d71cc"] },
  { id: "midnight", themeColor: "#1f1c2e", name: "กลางคืน", swatch: ["#1f1c2e", "#5f5689", "#9a82d6"] },
] as const;

export type ThemeId = (typeof THEMES)[number]["id"];

/** ธีมของคู่ที่สร้างใหม่ (คู่เดิมใช้ธีมที่เลือกไว้ต่อ) และใช้แทนค่าที่ไม่รู้จัก */
export const DEFAULT_THEME: ThemeId = "sky";

export const isThemeId = (v: unknown): v is ThemeId => THEMES.some((t) => t.id === v);
