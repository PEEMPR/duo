import { X } from "lucide-react";
import { deleteItemAction, deleteListAction, toggleItemAction } from "@/app/actions";
import { ConfirmDelete } from "@/components/confirm-delete";
import { TaskButton } from "@/components/home/task-button";
import { KIND_META } from "@/components/list-kinds";
import { AddItemForm } from "@/components/lists/add-item-form";
import { dueLabel } from "@/components/lists/due-label";
import { PageHeader } from "@/components/page-header";
import { MoodFace } from "@/components/pet/pet-sprite";
import { Button } from "@/components/ui/button";
import type { getCouple, getListWithItems } from "@/lib/core";
import type { getCharacters } from "@/lib/core/characters";

type Props = {
  list: Awaited<ReturnType<typeof getListWithItems>>;
  couple: Awaited<ReturnType<typeof getCouple>>;
  characters: Awaited<ReturnType<typeof getCharacters>> | null;
  userId: string;
  today: string;
  level?: "h1" | "h2";
  back?: { href: string; label: string };
};

/** รายการหนึ่งใบ: หัว + ช่องเพิ่ม + ของในรายการ */
export function ListDetail({ list, couple, characters, userId, today, level, back }: Props) {
  const left = list.items.filter((i) => !i.done).length;
  const doneText = list.kind === "shopping" ? "ซื้อแล้ว" : "เสร็จแล้ว";
  return (
    <>
      {/* ชื่อรายการยาวให้ตัดบรรทัด ปุ่มถังขยะอยู่แถวเดิม */}
      <div className="[&_h1]:break-words [&_h2]:break-words [&>div]:flex-nowrap [&>div>div:first-child]:flex-1">
        <PageHeader level={level} back={back} title={list.name} description={list.items.length === 0 ? "ยังว่างอยู่" : `เหลือ ${left} จาก ${list.items.length}`}>
          <ConfirmDelete action={deleteListAction} id={list.id} label="ลบรายการ" title={`ลบรายการ "${list.name}" ไหม`} detail="ของในรายการนี้จะหายไปด้วย และกู้คืนไม่ได้" />
        </PageHeader>
      </div>

      <div id="add" className="scroll-mt-4 bg-card p-3 text-card-foreground shadow-paper">
        <AddItemForm
          listId={list.id}
          placeholder={KIND_META[list.kind].placeholder}
          people={[{ value: "", label: "ใครก็ได้" }, ...couple.members.map((m) => ({ value: m.id, label: m.name }))]}
        />
      </div>

      <div className="note-paper mt-6 bg-card px-4 py-1 text-card-foreground shadow-paper">
        {list.items.length === 0 ? (
          <p className="py-3 text-sm">ยังไม่มีอะไรในรายการนี้</p>
        ) : (
          <ul className="divide-y-2 divide-border">
            {list.items.map((it) => {
              const who = couple.members.find((m) => m.id === it.assigneeId);
              return (
                <li key={it.id} className="flex items-center gap-1">
                  <form action={toggleItemAction} title={it.text} className="min-w-0 flex-1 py-2 [&_.line-clamp-1]:line-clamp-none [&_.line-clamp-2]:line-clamp-none">
                    <input type="hidden" name="id" value={it.id} />
                    <input type="hidden" name="done" value={it.done ? "0" : "1"} />
                    <TaskButton text={it.text} done={it.done} sub={it.done ? doneText : it.dueDate ? dueLabel(it.dueDate, today) : undefined} />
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
                  <form action={deleteItemAction} className="flex shrink-0">
                    <input type="hidden" name="id" value={it.id} />
                    <Button variant="ghost" size="icon" aria-label={`ลบ: ${it.text}`}><X aria-hidden /></Button>
                  </form>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </>
  );
}
