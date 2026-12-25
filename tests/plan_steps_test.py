# แก้ไข/ลบขั้นตอนของแผน (components/plans/edit-step.tsx)
import re, sys, time
from playwright.sync_api import sync_playwright

BASE = "http://localhost:4173"
SHOT = sys.argv[2] if len(sys.argv) > 2 else None
stamp = str(int(time.time())); fails = 0; errors = []
def chk(name, ok, ev=""):
    global fails
    fails += not ok
    print("PASS" if ok else "FAIL", name, "|", ev, flush=True)

with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", headless=True, args=["--no-sandbox"])
    def user(tag, code=None):
        g = b.new_context(viewport={"width": 360, "height": 740}, is_mobile=True, has_touch=True, locale="th-TH").new_page()
        g.on("pageerror", lambda e: errors.append(f"{tag} {e}"))
        g.on("console", lambda m: m.type == "error" and errors.append(f"{tag} {m.text[:200]}"))
        g.goto(BASE + "/signup"); g.fill("#name", tag); g.fill("#email", f"{tag}{stamp}@test.dev"); g.fill("#password", "password123")
        g.click("button[type=submit]"); g.wait_for_url(re.compile("onboarding"))
        if code: g.fill("#code", code); g.locator("form").nth(1).locator("button[type=submit]").click()
        else: g.fill("#name", "บ้าน" + tag); g.locator("form").first.locator("button[type=submit]").click()
        g.wait_for_url(re.compile("dashboard")); return g
    a = user("a"); a.goto(BASE + "/settings/home"); code = a.locator("code.font-mono").first.inner_text().strip()
    partner = user("b", code); other = user("c")
    a.goto(BASE + "/plans/new"); a.wait_for_load_state("networkidle"); a.fill("input[name=title]", "เที่ยวเชียงใหม่"); a.fill("textarea[name=milestones]", "เตรียมเงินไว้ 20000\nอาจจะต้อง 30000")
    a.locator("main button[type=submit]").first.click(); a.wait_for_url(re.compile(r"/plans(\?|$)")); a.wait_for_load_state("networkidle")
    steps = lambda g: [t.strip() for t in g.locator("ul[aria-label='ขั้นตอน'] li > form button").all_inner_texts()]
    def wait(f, t=6):
        e = time.time() + t
        while time.time() < e:
            if f(): return True
            time.sleep(0.1)
        return False
    dlg = a.locator("dialog[open]")
    def pencil(t): a.get_by_role("button", name=f"แก้ไขขั้นตอน: {t}", exact=True).tap(); a.wait_for_timeout(150)
    A, B2 = "เตรียมเงินไว้ 20000", "อาจจะต้อง 30000"

    a.fill("input[name=title][placeholder]", "จองที่พัก"); a.get_by_role("button", name="เพิ่มขั้นตอน", exact=True).tap()
    chk("เพิ่มขั้นตอน", wait(lambda: "จองที่พัก" in steps(a)), steps(a))
    a.get_by_role("button", name=f"ทำเสร็จแล้ว: {A}", exact=True).tap(); wait(lambda: a.locator("[data-coin]").count() == 1)
    bb = a.get_by_role("button", name=f"แก้ไขขั้นตอน: {A}", exact=True).bounding_box()
    chk("ปุ่มดินสอ 44px ไม่ล้นจอ", bb["width"] >= 44 and bb["height"] >= 44 and a.evaluate("document.documentElement.scrollWidth <= innerWidth"), bb)
    if SHOT: a.screenshot(path=f"{SHOT}/steps.png")

    pencil(A); inp = dlg.locator("input[name=title]"); chk("เปิดมามีชื่อเดิม", inp.input_value() == A)
    if SHOT: a.screenshot(path=f"{SHOT}/steps-edit.png")
    inp.fill("ทิ้งไว้"); dlg.get_by_role("button", name="ยกเลิก").tap(); pencil(A)
    chk("ยกเลิกแล้วเปิดใหม่ เป็นชื่อเดิม", inp.input_value() == A)
    inp.fill("   "); dlg.get_by_role("button", name="บันทึก").tap(); a.wait_for_timeout(500)
    chk("ช่องว่างล้วนบันทึกไม่ได้", dlg.count() == 1 and A in steps(a))
    inp.fill("เตรียมเงิน 25000"); dlg.get_by_role("button", name="บันทึก").tap()
    ok = wait(lambda: "เตรียมเงิน 25000" in steps(a) and dlg.count() == 0)
    chk("แก้ชื่อแล้วปิดหน้าต่าง ยังติ๊กเสร็จ อยู่ลำดับเดิม", ok and a.locator("[data-coin]").count() == 1 and sorted(steps(a)) == sorted(["เตรียมเงิน 25000", B2, "จองที่พัก"]), steps(a))
    a.reload(); a.wait_for_load_state("networkidle"); chk("โหลดใหม่ยังอยู่", "เตรียมเงิน 25000" in steps(a))
    pencil("เตรียมเงิน 25000"); chk("เปิดแก้อีกครั้งเห็นชื่อใหม่", inp.input_value() == "เตรียมเงิน 25000"); a.keyboard.press("Escape")

    pencil(B2); dlg.get_by_role("button", name="ลบขั้นตอนนี้").tap(); a.wait_for_timeout(200)
    if SHOT: a.screenshot(path=f"{SHOT}/steps-del.png")
    chk("ถามก่อนลบ ยังไม่ลบ", dlg.get_by_text("กู้คืนไม่ได้").count() == 1 and B2 in steps(a))
    dlg.get_by_role("button", name="เก็บไว้").tap(); a.wait_for_timeout(200); chk("เก็บไว้ กลับไปหน้าแก้", dlg.locator("input[name=title]").is_visible())
    dlg.get_by_role("button", name="ลบขั้นตอนนี้").tap(); dlg.get_by_role("button", name="ลบ", exact=True).tap()
    chk("ลบแล้วหาย จำนวนเหรียญลด", wait(lambda: B2 not in steps(a)) and a.get_by_text("ได้ 1 จาก 2 เหรียญ").count() == 1 and dlg.count() == 0, steps(a))

    # อีกคนเห็นและแก้ได้
    partner.goto(BASE + "/plans"); chk("แฟนเห็นชื่อที่แก้", "เตรียมเงิน 25000" in steps(partner), steps(partner))
    # แก้ขั้นตอนที่อีกคนเพิ่งลบ: ไม่พัง
    pencil("จองที่พัก")
    partner.wait_for_load_state("networkidle")
    partner.get_by_role("button", name="แก้ไขขั้นตอน: จองที่พัก", exact=True).tap(); q = partner.locator("dialog[open]"); q.get_by_role("button", name="ลบขั้นตอนนี้").tap(); q.get_by_role("button", name="ลบ", exact=True).tap()
    wait(lambda: "จองที่พัก" not in steps(partner))
    if dlg.count():
        inp.fill("ช้าไป"); dlg.get_by_role("button", name="บันทึก").tap()
    chk("แก้ของที่แฟนลบไปแล้ว ไม่พัง", wait(lambda: steps(a) == ["เตรียมเงิน 25000"]), steps(a))

    # คู่อื่นยิง id ของเราไม่ได้ (เปลี่ยน id ในฟอร์มของตัวเอง)
    mid = a.locator("ul[aria-label='ขั้นตอน'] input[name=id]").first.input_value()
    other.goto(BASE + "/plans/new"); other.wait_for_load_state("networkidle"); other.fill("input[name=title]", "แผนคู่อื่น"); other.fill("textarea[name=milestones]", "ของฉัน")
    other.locator("main button[type=submit]").first.click(); other.wait_for_url(re.compile(r"/plans(\?|$)")); other.wait_for_load_state("networkidle")
    od = other.locator("dialog[open]")
    for what in ("บันทึก", "ลบ"):
        other.get_by_role("button", name="แก้ไขขั้นตอน: ของฉัน", exact=True).tap()
        if what == "ลบ": od.get_by_role("button", name="ลบขั้นตอนนี้").tap()
        else: od.locator("input[name=title]").fill("โดนแก้")
        od.locator("input[name=id]").evaluate_all("(els, v) => els.forEach(e => { e.value = v; })", mid)
        with other.expect_response(lambda r: r.request.method == "POST") as rq: od.get_by_role("button", name=what, exact=True).tap()
        sent = mid in (rq.value.request.post_data or ""); other.wait_for_timeout(400); other.reload(); other.wait_for_load_state("networkidle")
        a.reload(); chk(f"คู่อื่นสั่ง{what}ขั้นตอนเราไม่ได้", sent and steps(a) == ["เตรียมเงิน 25000"], (sent, steps(a)))
    chk("ไม่มี error ในหน้า", not errors, errors[:4])
    b.close()
print("fails", fails); sys.exit(1 if fails else 0)
