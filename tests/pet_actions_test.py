"""กอดเข้าหากัน+กระโดด / หัวใจลอยไปหาอีกตัว / เช็กอินได้ขนม / เลือกอาหาร.  python3 pet_actions_test.py [qa_dir] [port]"""
import re, sys, time, glob, sqlite3
from playwright.sync_api import sync_playwright
ROOT = sys.argv[1] if len(sys.argv) > 1 else "/tmp/qa-pet"; BASE = f"http://localhost:{sys.argv[2] if len(sys.argv) > 2 else 4180}"
SHOT = "/home/claude/p3-assets/qa"; s = str(int(time.time())); res = []; errs = []
def chk(n, ok, ev=""): res.append(ok); print("PASS" if ok else "FAIL", n, "|", str(ev)[:300], flush=True)
def dbq(q, a=()):
    f = [x for x in glob.glob(f"{ROOT}/.cloudflare/state/v3/d1/miniflare-D1DatabaseObject/*.sqlite") if "metadata" not in x][0]
    c = sqlite3.connect(f, timeout=20); c.row_factory = sqlite3.Row
    try: return [dict(x) for x in c.execute(q, a).fetchall()]
    finally: c.close()
def signup(pg, name, email):
    pg.goto(f"{BASE}/signup"); pg.fill("#name", name); pg.fill("#email", email); pg.fill("#password", "password123")
    pg.click("button[type=submit]"); pg.wait_for_url(re.compile("/onboarding"))
def checkin(pg):
    pg.goto(f"{BASE}/checkin")
    summ = pg.locator("summary:has-text('แก้คำตอบของเรา')")  # เช็กอินแล้ว: ฟอร์มพับอยู่ใต้ "แก้คำตอบของเรา"
    if summ.count(): summ.click(); time.sleep(0.3)
    pg.locator("label:has(input[name=mood][value='4'])").click(); pg.locator("label:has(input[name=energy][value='3'])").click()
    pg.locator("button:has-text('บันทึกที่แก้'), button:has-text('เช็กอินแล้วเปิดม่าน')").last.click(); pg.wait_for_load_state("networkidle"); time.sleep(0.8)
def treats(email): return dbq("select treats from users where email=?", (email,))[0]["treats"]
EA, EB = f"pa{s}@t.dev", f"pb{s}@t.dev"
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", headless=True, args=["--no-sandbox"])
    mk = lambda: b.new_context(viewport={"width": 390, "height": 844}, locale="th-TH", timezone_id="Asia/Bangkok", is_mobile=True, has_touch=True).new_page()
    a, m = mk(), mk()
    for t, pg in (("A", a), ("B", m)): pg.on("pageerror", lambda e, t=t: errs.append(f"{t} {e}"))
    signup(a, "AA", EA); a.fill("#name", "Pet QA"); a.locator("form").first.locator("button[type=submit]").click(); a.wait_for_url(re.compile("/dashboard"))
    a.goto(f"{BASE}/settings/home"); code = a.locator("code.font-mono").first.inner_text().strip()
    signup(m, "BB", EB); m.locator("#code").fill(code); m.locator("form").nth(1).locator("button[type=submit]").click(); m.wait_for_url(re.compile("/dashboard"))

    # 1) เช็กอินได้ขนม (ครั้งแรกของวันเท่านั้น)
    t0 = treats(EB); checkin(m); t1 = treats(EB); checkin(m); t2 = treats(EB)
    chk("checkin gives 1 treat, re-checkin gives none", (t0, t1, t2) == (0, 1, 1), (t0, t1, t2))
    checkin(a); chk("A also got treat", treats(EA) == 1, treats(EA))

    a.goto(f"{BASE}/dashboard"); a.wait_for_load_state("networkidle")
    me = a.locator("button[aria-label='น้องของฉัน']"); pa = a.locator("button[aria-label^='น้องของ BB']")
    pa.wait_for(timeout=15000); time.sleep(3.5)  # รอเดินเข้า
    chk("partner pet shown", pa.count() == 1)

    # 2) กอด: ทั้งคู่ขยับเข้าหากันแล้วกระโดด
    a.click("button:has-text('กอด')"); time.sleep(0.15)
    cm, cp = me.get_attribute("class"), pa.get_attribute("class")
    chk("hug class on both pets", "pet-b-hug" in cm and "pet-b-hug" in cp, (cm, cp))
    time.sleep(1.0)
    bx1, bx2 = me.bounding_box(), pa.bounding_box()
    gap = bx2["x"] - (bx1["x"] + bx1["width"])
    chk("pets moved close together", gap < 10, f"gap={gap:.1f}")
    an = a.evaluate("el => getComputedStyle(el).animationName", me.element_handle())
    chk("jump animation running", "pet-b-hop2" in an, an)
    a.screenshot(path=f"{SHOT}/pet-hug.png")
    time.sleep(3.0)
    chk("hug ended, back in place", "pet-b-hug" not in (me.get_attribute("class") or ""))

    # 3) คิดถึง: หัวใจลอยจากน้องเราไปหาอีกตัว
    a.click("button:has-text('คิดถึง')"); time.sleep(0.7)
    fly = me.locator(".pet-b-fly-l")
    chk("flying heart from my pet (to the right)", fly.count() == 1)
    if fly.count():
        bx1, bx2 = me.bounding_box(), pa.bounding_box()  # วัดใหม่: หลังกอดน้องกลับที่เดิมแล้ว (ค่าเก่าเป็นตอนกอด)
        fx = fly.bounding_box()
        lp, rp = sorted([bx1, bx2], key=lambda r: r["x"])  # แบบใหม่: น้องเราอยู่ขวาได้ → ไม่ยึดว่าเราอยู่ซ้าย
        chk("heart mid-flight between pets (direction-agnostic)", fx and lp["x"] + lp["width"] * 0.5 < fx["x"] + fx["width"] / 2 < rp["x"] + rp["width"] * 0.9, {"heart": fx, "me": bx1, "partner": bx2})
    a.screenshot(path=f"{SHOT}/pet-miss.png")
    time.sleep(1.3)
    chk("partner pet lights up with hearts after arrival", pa.locator(".pet-b-heart").count() > 0)
    time.sleep(2.5)

    # 4) เลือกอาหาร
    a.click("button:has-text('ป้อนขนม')"); time.sleep(0.3)
    radios = a.locator("[role=radiogroup][aria-label='เลือกอาหาร'] [role=radio]")
    chk("5 foods to choose", radios.count() == 5, radios.count())
    a.click("[role=radio][aria-label='ปลา']")
    chk("fish selected", a.locator("[role=radio][aria-label='ปลา']").get_attribute("aria-checked") == "true")
    a.screenshot(path=f"{SHOT}/pet-food-picker.png")
    a.click("[role=group][aria-label='เลือกน้องที่จะป้อน'] button:has-text('น้องของ BB')"); time.sleep(0.4)
    print("status:", a.locator("[role=status]").last.inner_text(), "| cls:", pa.get_attribute("class"), flush=True)
    ck = pa.locator(".pet-b-cookie")
    chk("partner pet eats the fish", ck.count() == 1 and ck.first.inner_text() == "🐟", ck.first.inner_text() if ck.count() else None)
    time.sleep(0.8)
    row = dbq("select text, meta from activity_feed where kind='treat' and user_id=(select id from users where email=?) order by created_at desc limit 1", (EA,))
    chk("stored text/meta has fish", row and "🐟" in row[0]["text"] and '"fish"' in (row[0]["meta"] or ""), row)
    chk("A treat spent", treats(EA) == 0, treats(EA))

    # 5) ฝั่ง B เห็นอาหารเดียวกัน (live)
    m.goto(f"{BASE}/dashboard"); m.wait_for_load_state("networkidle"); time.sleep(3)
    for _ in range(5):
        nx = m.locator("button:has-text('ต่อไป')")
        if not nx.count() or m.locator("text=ป้อนปลาให้น้อง").count(): break
        nx.first.click(); time.sleep(0.4)
    q = m.locator("text=ป้อนปลาให้น้อง")
    chk("B sees 'ป้อนปลาให้น้อง 🐟' in room messages", q.count() > 0)
    m.screenshot(path=f"{SHOT}/pet-food-b.png")
    chk("no page errors", not errs, errs[:3])
    b.close()
print(f"\n{sum(1 for x in res if x)}/{len(res)} PASS")
