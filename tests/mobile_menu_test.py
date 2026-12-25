# ตู้เมนูมือถือ (components/mobile-menu.tsx)
import re, sys, time
from playwright.sync_api import sync_playwright

BASE = "http://localhost:4173"
SHOT = sys.argv[2] if len(sys.argv) > 2 else None
stamp = str(int(time.time()))
fails = 0; errors = []
def chk(name, ok, ev=""):
    global fails
    fails += not ok
    print("PASS" if ok else "FAIL", name, "|", ev, flush=True)

MAIN = ["/dashboard", "/room", "/calendar", "/lists", "/checkin", "/plans", "/notes", "/settings"]
SUB = ["/calendar/new", "/agenda", "/lists/new", "/checkin/history", "/plans/new", "/settings/look", "/whats-new"]

with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", headless=True, args=["--no-sandbox"])
    ctx = b.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True, locale="th-TH", timezone_id="Asia/Bangkok")
    g = ctx.new_page()
    g.on("pageerror", lambda e: errors.append(f"{g.url} {e}"))
    g.on("console", lambda m: m.type == "error" and errors.append(f"{g.url} {m.text[:200]}"))
    def shot(n):
        if SHOT: g.screenshot(path=f"{SHOT}/{n}.png")
    def go(path):
        g.goto(BASE + path); g.wait_for_load_state("networkidle")
    go("/signup")
    g.fill("#name", "ฟ้า"); g.fill("#email", f"m{stamp}@test.dev"); g.fill("#password", "password123")
    g.click("button[type=submit]"); g.wait_for_url(re.compile("onboarding"))
    g.fill("#name", "บ้านเรา"); g.fill("#anniversary", "2023-02-14")
    g.locator("form").first.locator("button[type=submit]").click(); g.wait_for_url(re.compile("dashboard"))
    go("/plans/new"); g.locator("input[name=title]").fill("ไปญี่ปุ่นด้วยกัน"); g.locator("main button[type=submit]").first.click(); g.wait_for_url(re.compile(r"/plans(\?|$)"))

    burger = g.get_by_role("button", name="เปิดเมนู", exact=True)
    box = g.locator("dialog.nav-drawer[open]")
    x = lambda: g.evaluate("document.querySelector('dialog.nav-drawer[open]')?.getBoundingClientRect().x ?? null")
    def open_():
        burger.tap(); g.wait_for_timeout(400)

    for w in (320, 360, 390):
        g.set_viewport_size({"width": w, "height": 740})
        for path in MAIN:
            go(path)
            o = g.evaluate("document.documentElement.scrollWidth - innerWidth")
            n = burger.count(); bb = burger.first.bounding_box() if n else None
            chk(f"{w} {path} มีปุ่มเดียว มุมซ้ายบน ไม่ล้นจอ", n == 1 and o <= 0 and bb["x"] <= 21 and bb["y"] == 16 and bb["width"] >= 44, (n, o, bb))
            shot(f"{w}{path.replace('/', '-')}")
        if w >= 360:
            for path, link in (("/calendar", "/agenda"), ("/checkin", "/checkin/history")):
                go(path); y = g.locator(f"main a[href='{link}']").first.bounding_box()["y"]
                chk(f"{w} {path} ปุ่มขวาอยู่แถวเดียวกับชื่อหน้า", y == 16, y)
    for path in SUB:
        go(path); chk(f"หน้าย่อย {path} ไม่มีปุ่มเมนู", burger.count() == 0)

    g.set_viewport_size({"width": 390, "height": 844})
    for path in MAIN:
        go(path); open_()
        links = box.locator("nav a").evaluate_all("els => els.map(e => e.getAttribute('href'))")
        cur = box.locator("a[aria-current=page]").evaluate_all("els => els.map(e => e.getAttribute('href'))")
        r = box.bounding_box()
        chk(f"{path} เปิดแล้วครบ 8 เมนู ไฮไลต์ถูก", links == MAIN and cur == [path] and r["x"] == 0 and r["height"] == 844, (len(links), cur, r))
        shot("open" + path.replace("/", "-"))
    # เลือกเมนูทุกอันแล้วไปถูกหน้า ตู้ปิด
    for path in MAIN[1:] + MAIN[:1]:
        go("/dashboard" if path != "/dashboard" else "/notes")
        open_(); box.locator(f"nav a[href='{path}']").tap()
        g.wait_for_url(re.compile(re.escape(path) + "$"), timeout=8000); g.wait_for_timeout(500)
        chk(f"แตะเมนูไป {path} แล้วตู้ปิด", box.count() == 0)

    go("/calendar")
    open_(); g.get_by_role("button", name="ปิดเมนู", exact=True).tap(); g.wait_for_timeout(400)
    chk("ปิดด้วยปุ่ม X โฟกัสกลับปุ่มเมนู", box.count() == 0 and burger.evaluate("e => e === document.activeElement"))
    open_(); g.touchscreen.tap(370, 500); g.wait_for_timeout(400); chk("แตะนอกตู้ปิด ไม่กดโดนของข้างหลัง", box.count() == 0 and g.url.endswith("/calendar"), g.url)
    open_(); g.keyboard.press("Escape"); g.wait_for_timeout(400); chk("Escape ปิด", box.count() == 0)
    open_(); chk("ล็อกการเลื่อนหน้าหลัง", g.evaluate("getComputedStyle(document.documentElement).overflowY") == "hidden")

    cdp = ctx.new_cdp_session(g)
    def swipe(x0, x1, y=400, dy=0):
        cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": x0, "y": y}]})
        for i in range(1, 11):
            cdp.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": [{"x": x0 + (x1 - x0) * i / 10, "y": y + dy * i / 10}]}); g.wait_for_timeout(16)
        mid = x()
        cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []}); g.wait_for_timeout(450)
        return mid
    mid = swipe(250, 205); chk("ปัดซ้ายนิดเดียว เด้งกลับ", mid is not None and mid < 0 and box.count() == 1 and x() == 0, (mid, x()))
    mid = swipe(100, 250); chk("ปัดขวาไม่ขยับ", mid == 0 and box.count() == 1, mid)
    mid = swipe(250, 100); chk("ปัดซ้าย (เริ่มบนเมนู) ปิด ไม่เปลี่ยนหน้า", mid is not None and mid < -100 and box.count() == 0 and g.url.endswith("/calendar"), (mid, g.url))
    open_(); chk("เปิดใหม่หลังปัดปิด อยู่ตำแหน่งเดิม", x() == 0, x())
    # จอเตี้ย: เลื่อนในตู้ถึงเมนูสุดท้าย
    g.set_viewport_size({"width": 390, "height": 480}); g.wait_for_timeout(200)
    swipe(150, 150, 400, -300); last = box.locator("nav a").last.bounding_box()
    chk("จอเตี้ยเลื่อนถึงเมนูสุดท้าย", box.count() == 1 and last["y"] + last["height"] <= 480, last)
    # ขยายเป็นจอใหญ่ตอนเปิดอยู่
    g.set_viewport_size({"width": 1280, "height": 800}); g.wait_for_timeout(400)
    chk("จอใหญ่: ตู้มือถือปิดเอง ไม่มีปุ่ม เมนูซ้ายยังอยู่", box.count() == 0 and burger.count() == 0 and g.locator("aside nav a").count() == 8)
    g.locator("aside nav a[href='/notes']").click(); g.wait_for_url(re.compile("/notes$")); chk("จอใหญ่: เมนูซ้ายกดได้", True)
    shot("desktop")

    # เปิด/ปิดเมนูระหว่างกรอกเช็กอินต้องไม่ส่งฟอร์มและไม่ล้างที่กรอก
    g.set_viewport_size({"width": 390, "height": 844}); go("/checkin")
    note = g.locator("main textarea, main input[type=text]").first; note.fill("ทดสอบ")
    open_(); g.get_by_role("button", name="ปิดเมนู", exact=True).tap(); g.wait_for_timeout(400)
    chk("เช็กอิน: ข้อความยังอยู่ ไม่ถูกส่ง", note.input_value() == "ทดสอบ" and g.url.endswith("/checkin"), g.url)
    chk("ไม่มี error ในหน้า", not errors, errors[:5])
    b.close()
print("fails", fails); sys.exit(1 if fails else 0)
