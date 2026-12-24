import { Gift, ListTodo, MapPin, ShoppingCart, Sparkles } from "lucide-react";

export const KIND_META = {
  todo: { label: "สิ่งที่ต้องทำ", icon: ListTodo, placeholder: "ต้องทำอะไรอีก" },
  shopping: { label: "ของต้องซื้อ", icon: ShoppingCart, placeholder: "จะซื้ออะไรอีก" },
  wishlist: { label: "Wishlist", icon: Gift, placeholder: "จดอะไรเพิ่ม" },
  places: { label: "ที่อยากไป", icon: MapPin, placeholder: "อยากไปไหนอีก" },
  other: { label: "อื่น ๆ", icon: Sparkles, placeholder: "จดอะไรเพิ่ม" },
} as const;
