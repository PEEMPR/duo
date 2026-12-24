/** ชื่ออารมณ์ 1–5 ใช้คู่กับ <MoodFace> */
export const MOOD_LABELS = ["เศร้า", "เหนื่อย", "เฉย ๆ", "สดใส", "อบอุ่นใจ"] as const;
export const moodLabel = (n: number | null | undefined) => (n ? MOOD_LABELS[n - 1] : "ยังไม่เช็กอิน");
