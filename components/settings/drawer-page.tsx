import { Planks } from "@/components/home/planks";
import { PageHeader } from "@/components/page-header";
import { cn } from "@/lib/utils";

/** หน้าย่อยของตั้งค่า: ลิ้นชักที่ดึงออกมาจากตู้ ข้างในเป็นกระดาษ ด้านล่างเป็นหน้าลิ้นชักมีมือจับ */
export function DrawerPage({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <div data-room-home className="flex min-h-dvh flex-col">
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col px-4 pt-[max(1rem,env(safe-area-inset-top))] md:max-w-2xl md:px-8 md:pt-8">
        <div className="break-words [&_h1]:line-clamp-2 [&>div>div]:flex-1">
          <PageHeader back={{ href: "/settings", label: "กลับหน้าตั้งค่า" }} title={title} description={description} />
        </div>
        <div className="grid flex-1 grid-cols-1 content-start gap-3 rounded-t-lg border-8 border-b-0 border-(--wood) bg-[color-mix(in_srgb,var(--floor)_75%,var(--wood))] px-3 pt-3 pb-10 [&>*]:min-w-0">
          {children}
        </div>
      </div>
      <div aria-hidden className="relative border-t-12 border-trim bg-floor pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        <Planks />
        <div className="relative mx-auto -mt-7 w-full max-w-md px-1 md:max-w-2xl md:px-5">
          <div className="flex h-20 items-center justify-center rounded-lg bg-floor shadow-[inset_0_-7px_0_var(--floor-line),0_4px_0_var(--floor-line)]">
            <span className="h-3 w-28 rounded-full bg-note shadow-[0_3px_0_var(--wood)]" />
          </div>
        </div>
      </div>
    </div>
  );
}

/** กระดาษในลิ้นชัก · note = กระดาษเหลือง */
export function Paper({ note = false, className, children }: { note?: boolean; className?: string; children: React.ReactNode }) {
  return <section className={cn("flex flex-col gap-3 rounded-sm bg-card p-3 text-card-foreground shadow-paper-sm", note && "note-paper", className)}>{children}</section>;
}

/** ข้อความหลังบันทึก: สำเร็จ หรือผิดพลาด */
export function FormMessage({ error, success }: { error?: string | null; success?: string | null }) {
  if (error) return <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>;
  return success ? <p role="status" className="text-sm font-semibold text-success">{success}</p> : null;
}
