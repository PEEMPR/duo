"""QA: งานที่ค้าง on /lists + สรุปกิจกรรม on /calendar (and dashboard unchanged).
vite preview of a QA copy on :4178.  python3 menu_cards_test.py"""
import re, sys, time
from playwright.sync_api import sync_playwright

BASE = "http://localhost:4178"; SHOT = "/home/claude/p3-assets/qa"; PW = "password123"; stamp = str(int(time.time()))
res = []
def chk(name, ok, ev=""):
    res.append(bool(ok)); print("PASS" if ok else "FAIL", name, "|", str(ev)[:300], flush=True)

with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", headless=True, args=["--no-sandbox"])
    cx = b.new_context(viewport={"width": 390, "height": 844}, locale="th-TH", timezone_id="Asia/Bangkok", is_mobile=True, has_touch=True)
    pg = cx.new_page(); errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.on("console", lambda m: m.type == "error" and errs.append(m.text))
    pg.goto(f"{BASE}/signup"); pg.fill("#name", "Aom"); pg.fill("#email", f"m{stamp}@test.dev"); pg.fill("#password", PW)
    pg.click("button[type=submit]"); pg.wait_for_url(re.compile("/onboarding"))
    pg.fill("#name", "Menu QA"); pg.locator("form").first.locator("button[type=submit]").click(); pg.wait_for_url(re.compile("/dashboard"))

    # event for the agenda
    import datetime
    future = (datetime.date.today() + datetime.timedelta(days=3)).isoformat()  # นัดถัดไปแสดงเฉพาะนัดหลังวันที่เลือก
    pg.goto(f"{BASE}/calendar/new?d={future}"); pg.wait_for_load_state("networkidle")
    pg.fill("#title", "นัดทดสอบเมนู")
    with pg.expect_response(lambda r: r.request.method == "POST", timeout=20000): pg.click("button:has-text('จดลงปฏิทิน')")
    pg.wait_for_load_state("networkidle"); time.sleep(0.5)
    # list + open item
    pg.goto(f"{BASE}/lists"); pg.wait_for_load_state("networkidle")
    empty = pg.locator("text=ไม่มีงานค้าง").count()
    chk("lists: งานที่ค้าง card shown (empty state)", pg.locator("text=งานที่ค้าง").count() >= 1 and empty >= 1)
    pg.goto(f"{BASE}/lists/new"); pg.wait_for_load_state("networkidle")
    pg.fill("input[name=name]", "QA-list"); pg.click("button:has-text('สร้างรายการ')"); pg.wait_for_url(re.compile("/lists/")); pg.wait_for_load_state("networkidle")
    pg.fill("input[name=text]", "งานค้างทดสอบ"); pg.click("button:has-text('เพิ่ม')"); pg.wait_for_load_state("networkidle"); time.sleep(0.6)

    pg.goto(f"{BASE}/lists"); pg.wait_for_load_state("networkidle")
    card = pg.locator("section[aria-labelledby='open-title']").first
    chk("lists: open item listed with list badge link", card.locator("text=งานค้างทดสอบ").count() == 1 and card.locator("a[href^='/lists/']").count() == 1)
    chk("lists: no arrow link to /lists inside card", card.locator("a[aria-label='ไปหน้ารายการ']").count() == 0)
    sw = pg.evaluate("document.documentElement.scrollWidth"); chk("lists: no horizontal overflow at 390", sw <= 390, sw)
    pg.screenshot(path=f"{SHOT}/menu-lists-open-items-mobile.png", full_page=True)
    with pg.expect_response(lambda r: r.request.method == "POST", timeout=20000):
        card.locator("button[aria-label^='ทำเสร็จแล้ว']").first.click()
    pg.wait_for_load_state("networkidle"); time.sleep(0.6)
    card = pg.locator("section[aria-labelledby='open-title']").first
    chk("lists: ticking done removes it from the card", card.locator("text=งานค้างทดสอบ").count() == 0 and card.locator("text=ไม่มีงานค้าง").count() == 1)

    # calendar: summary card moved to /agenda; calendar now shows "นัดถัดไป" + link "ดูทั้งหมด" -> /agenda
    pg.goto(f"{BASE}/calendar"); pg.wait_for_load_state("networkidle"); time.sleep(0.6)
    chk("calendar: นัดถัดไป section present", pg.locator("h2#next-title", has_text="นัดถัดไป").count() == 1)
    chk("calendar: no summary card (moved to /agenda)", pg.locator("section[aria-label='สรุปกิจกรรม']").count() == 0)
    chk("calendar: link 'ดูทั้งหมด' -> /agenda", pg.locator("a[href='/agenda']", has_text="ดูทั้งหมด").count() >= 1)
    sw = pg.evaluate("document.documentElement.scrollWidth"); chk("calendar: no horizontal overflow at 390", sw <= 390, sw)
    # agenda page: กิจกรรมของเรา card lists the event
    pg.goto(f"{BASE}/agenda"); pg.wait_for_load_state("networkidle"); time.sleep(0.6)
    chk("agenda: กิจกรรมของเรา card lists event", pg.locator("text=กิจกรรมของเรา").count() >= 1 and pg.locator("text=นัดทดสอบเมนู").count() >= 1)
    sw = pg.evaluate("document.documentElement.scrollWidth"); chk("agenda: no horizontal overflow at 390", sw <= 390, sw)
    pg.screenshot(path=f"{SHOT}/menu-agenda-mobile.png", full_page=True)

    # dashboard: งานที่ค้าง card keeps link to /lists (no aria-label now); agenda moved off dashboard
    pg.goto(f"{BASE}/dashboard"); pg.wait_for_load_state("networkidle"); time.sleep(0.6)
    chk("dashboard: งานที่ค้าง card with link to /lists",
        pg.locator("section[aria-label='งานที่ค้าง'] a[href='/lists']").count() == 1)
    chk("dashboard: agenda moved off dashboard", pg.locator("text=กิจกรรมของเรา").count() == 0)
    sw = pg.evaluate("document.documentElement.scrollWidth"); chk("dashboard: no horizontal overflow at 390", sw <= 390, sw)

    # desktop: agenda page layout
    d = b.new_context(viewport={"width": 1280, "height": 800}, locale="th-TH", timezone_id="Asia/Bangkok", storage_state=cx.storage_state()).new_page()
    d.goto(f"{BASE}/agenda"); d.wait_for_load_state("networkidle"); time.sleep(0.6)
    chk("desktop agenda: กิจกรรมของเรา present", d.locator("text=กิจกรรมของเรา").count() >= 1)
    d.screenshot(path=f"{SHOT}/menu-agenda-desktop.png", full_page=True)
    d.goto(f"{BASE}/calendar"); d.wait_for_load_state("networkidle"); time.sleep(0.6)
    d.screenshot(path=f"{SHOT}/menu-calendar-desktop.png", full_page=True)

    chk("no page errors / console errors", not errs, errs[:3])
    b.close()

print("ALL PASS" if all(res) else f"{res.count(False)} FAIL")
