import * as React from "react";
import { cn } from "@/lib/utils";

/** แผ่นกระดาษบนผนัง · tone="note" = กระดาษโน้ตเหลือง (งานที่ค้าง ของที่อยากให้เห็นก่อน) */
function Card({ className, tone = "paper", ...props }: React.ComponentProps<"div"> & { tone?: "paper" | "note" }) {
  return (
    <div
      data-slot="card"
      data-tone={tone}
      className={cn("flex flex-col gap-4 rounded-md bg-card py-5 text-card-foreground shadow-paper", tone === "note" && "note-paper", className)}
      {...props}
    />
  );
}
function CardHeader({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="card-header" className={cn("flex items-start justify-between gap-2 px-5", className)} {...props} />;
}
function CardTitle({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="card-title" className={cn("text-lg leading-snug font-bold flex items-center gap-2", className)} {...props} />;
}
function CardDescription({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="card-description" className={cn("text-muted-foreground text-sm", className)} {...props} />;
}
function CardContent({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="card-content" className={cn("px-5", className)} {...props} />;
}
function CardFooter({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="card-footer" className={cn("flex items-center px-5", className)} {...props} />;
}

export { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter };
