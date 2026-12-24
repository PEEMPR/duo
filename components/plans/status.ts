export const STATUS = { idea: "ไอเดีย", planning: "กำลังวางแผน", doing: "กำลังทำ", done: "สำเร็จแล้ว" } as const;
export type PlanStatus = keyof typeof STATUS;
export const STATUS_OPTIONS = (Object.keys(STATUS) as PlanStatus[]).map((k) => ({ value: k, label: STATUS[k] }));
