import * as React from "react";
import { cn } from "@/lib/utils";

/** select แบบ native: ใช้ได้ใน server form โดยไม่ต้องมี JS และเป็นมิตรกับมือถือ */
function NativeSelect({ className, ...props }: React.ComponentProps<"select">) {
  return (
    <select
      data-slot="native-select"
      className={cn(
        "border-input flex h-11 w-full rounded-xl border bg-muted px-3.5 py-1 text-base outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] md:text-sm",
        className,
      )}
      {...props}
    />
  );
}

export { NativeSelect };
