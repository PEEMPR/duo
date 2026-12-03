export const FONT_SCALES = [
  { id: "sm", label: "เล็ก", pct: 90 },
  { id: "md", label: "ปกติ", pct: 100 },
  { id: "lg", label: "ใหญ่", pct: 112.5 },
  { id: "xl", label: "ใหญ่มาก", pct: 125 },
] as const;

export type FontScaleId = (typeof FONT_SCALES)[number]["id"];

/** เก็บต่อเครื่องด้วย cookie (ไม่ผูกบัญชี) */
export const FONT_COOKIE = "duo_font";

export function parseFontScale(v: string | null | undefined): FontScaleId {
  return FONT_SCALES.find((s) => s.id === v)?.id ?? "md";
}

export function fontScalePct(id: FontScaleId): number {
  return FONT_SCALES.find((s) => s.id === id)!.pct;
}
