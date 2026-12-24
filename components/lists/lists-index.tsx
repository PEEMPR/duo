import Link from "next/link";
import { ChevronRight, Plus } from "lucide-react";
import { toggleItemAction } from "@/app/actions";
import { TaskButton } from "@/components/home/task-button";
import { KIND_META } from "@/components/list-kinds";
import { dueLabel } from "@/components/lists/due-label";
import { MoodFace } from "@/components/pet/pet-sprite";
import type { getCouple, getLists, openItems } from "@/lib/core";
import type { getCharacters } from "@/lib/core/characters";
import { cn } from "@/lib/utils";

const focus = "outline-none focus-visible:ring-[3px] focus-visible:ring-ring";

type Props = {
  lists: Awaited<ReturnType<typeof getLists>>;
  open: Awaited<ReturnType<typeof openItems>>;
  couple: Awaited<ReturnType<typeof getCouple>>;
  characters: Awaited<ReturnType<typeof getCharacters>> | null;
  userId: string;
  today: string;
  /** รายการที่เปิดอยู่ข้าง ๆ (จอคอม) */
  current?: string;
};

/** งานที่ค้าง + กระดาษของทุกรายการ */
export function ListsIndex({ lists, open, couple, characters, userId, today, current }: Props) {
  return (
    <>
      <section aria-labelledby="open-title" className="note-paper bg-card px-4 pt-3 pb-2 text-card-foreground shadow-paper">
        <h2 id="open-title" className="text-lg font-bold">งานที่ค้าง</h2>
        {open.length === 0 ? (
          <p className="py-3 text-sm">ไม่มีงานค้าง เก่งมาก ✨</p>
        ) : (
          <ul>
            {open.map((i) => {
              const who = couple.members.find((m) => m.id === i.assigneeId);
              return (
                <li key={i.id} className="flex items-center gap-1">
                  <form action={toggleItemAction} title={i.text} className="min-w-0 flex-1 py-1 [&_.line-clamp-1]:line-clamp-2">
                    <input type="hidden" name="id" value={i.id} />
                    <input type="hidden" name="done" value="1" />
                    <TaskButton text={i.text} sub={i.dueDate ? `${i.listName} ${dueLabel(i.dueDate, today)}` : i.listName} />
                  </form>
                  {who && (
                    <MoodFace
                      character={(who.id === userId ? characters?.me : characters?.partner?.character) ?? null}
                      mood={4}
                      size={32}
                      title={who.name}
                      className="shrink-0"
                    />
                  )}
                  <Link href={`/lists/${i.listId}`} aria-label={`ไปที่รายการ ${i.listName}`} className={cn("flex size-11 shrink-0 items-center justify-center rounded-full hover:bg-accent", focus)}>
                    <ChevronRight className="size-5" aria-hidden />
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <ul className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-2">
        {lists.map((l, n) => {
          const { icon: Icon, label } = KIND_META[l.kind];
          return (
            <li key={l.id} className={cn("flex min-w-0", n % 2 ? "rotate-[0.7deg]" : "-rotate-[0.7deg]")}>
              <Link href={`/lists/${l.id}`} aria-current={l.id === current ? "page" : undefined} className={cn("flex min-h-24 w-full min-w-0 flex-col justify-center bg-card px-3.5 py-3 text-card-foreground shadow-paper-sm hover:bg-accent", focus, l.id === current && "lg:border-[3px] lg:border-primary")}>
                <strong className="line-clamp-2 break-words">{l.name}</strong>
                <span className="mt-0.5 flex items-center gap-1.5 text-sm">
                  <Icon className="size-4 shrink-0" aria-hidden />
                  <span className="sr-only">{label} </span>
                  {l.total === 0 ? "ยังว่างอยู่" : l.open === 0 ? "ครบแล้ว" : `เหลือ ${l.open} จาก ${l.total}`}
                </span>
              </Link>
            </li>
          );
        })}
        <li className="flex min-w-0">
          <Link href="/lists/new" className={cn("flex min-h-24 w-full items-center justify-center gap-2 border-2 border-dashed border-foreground px-2 text-center text-sm font-semibold hover:bg-card/40", focus)}>
            <Plus className="size-5 shrink-0" aria-hidden /> รายการใหม่
          </Link>
        </li>
      </ul>
    </>
  );
}
