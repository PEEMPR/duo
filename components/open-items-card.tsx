import Link from "next/link";
import { ArrowRight, CheckCircle2, Circle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toggleItemAction } from "@/app/actions";

type OpenItem = { id: string; text: string; listId: string; listName: string };

/** การ์ด "งานที่ค้าง" ใช้ร่วมกันในหน้าภาพรวมและหน้ารายการ */
export function OpenItemsCard({ items, showLink = true, className }: { items: OpenItem[]; showLink?: boolean; className?: string }) {
  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle><CheckCircle2 className="size-4 text-primary" /> งานที่ค้าง</CardTitle>
        {showLink && (
          <Link href="/lists" aria-label="ไปหน้ารายการ" className="text-muted-foreground hover:text-foreground"><ArrowRight className="size-4" /></Link>
        )}
      </CardHeader>
      <CardContent>
        {items.length === 0 ? (
          <p className="text-sm text-muted-foreground">ไม่มีงานค้าง เยี่ยมมาก ✨</p>
        ) : (
          <ul className="flex flex-col gap-1">
            {items.map((i) => (
              <li key={i.id} className="flex min-w-0 items-center gap-2 text-sm">
                <form action={toggleItemAction}>
                  <input type="hidden" name="id" value={i.id} />
                  <input type="hidden" name="done" value="1" />
                  <button className="flex size-11 items-center justify-center text-muted-foreground hover:text-primary" aria-label={`ทำเสร็จแล้ว: ${i.text}`}><Circle className="size-4" /></button>
                </form>
                <span className="min-w-0 truncate">{i.text}</span>
                <Link href={`/lists/${i.listId}`} className="ml-auto shrink-0"><Badge variant="outline">{i.listName}</Badge></Link>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
