"""QA P3B round 2 (review fixes). vite preview :4175 of a fresh QA copy.  python3 pet_p3b_r2_test.py [qa_dir]"""
import re, sys, time, urllib.parse
from datetime import datetime, timedelta, timezone
from playwright.sync_api import sync_playwright

BASE = "http://localhost:4175"; SHOT = "/home/claude/p3-assets/qa"; BKK = timezone(timedelta(hours=7))
stamp = str(int(time.time())); PW = "password123"; res = []; errors = []; bad = []
def chk(name, ok, ev=""):
    res.append((name, bool(ok), ev)); print("PASS" if ok else "FAIL", name, "|", str(ev)[:500], flush=True)
def hook(page, tag):
    page.on("pageerror", lambda e: errors.append(f"{tag} pageerror {e}"))
    page.on("console", lambda m: m.type in ("error", "warning") and errors.append(f"{tag} console.{m.type} {m.text[:240]}"))
    page.on("response", lambda r: r.status >= 500 and bad.append(f"{tag} {r.status} {r.url}"))
def path_of(pg): return urllib.parse.urlparse(pg.url).path
G = "[role=group][aria-label^='ข้อความจาก']"
def bubble(pg): return pg.locator(G)
def wait(fn, t=10, step=0.2):
    end = time.time() + t
    while time.time() < end:
        try:
            v = fn()
            if v: return v
        except Exception: pass
        time.sleep(step)
    return None
def close_bubble(pg):
    for _ in range(25):
        if not bubble(pg).count(): return
        if bubble(pg).locator("button:has-text('ปิด')").count(): bubble(pg).locator("button:has-text('ปิด')").click(); time.sleep(0.2); return
        bubble(pg).locator("button:has-text('ต่อไป')").click(); time.sleep(0.12)
def corner(pg): return pg.locator("aside a[aria-label^='กลับหน้าแรก']")  # PetCorner ใหม่ (จุดน้องมีเรื่องใหม่ = data-pet-new)
def has_dot(pg): return corner(pg).count() > 0 and "น้องมีเรื่องใหม่" in (corner(pg).first.get_attribute("aria-label") or "")
def overlap(r1, r2): return not (r1["x"] + r1["width"] <= r2["x"] or r2["x"] + r2["width"] <= r1["x"] or r1["y"] + r1["height"] <= r2["y"] or r2["y"] + r2["height"] <= r1["y"])
def add_event(pg, title, date=None):
    pg.goto(f"{BASE}/calendar/new"); pg.fill("#title", title)
    if date: pg.fill("#date", date)
    pg.fill("#time", "19:00"); pg.fill("#endTime", "21:00"); pg.click("text=จดลงปฏิทิน"); pg.wait_for_load_state("networkidle"); time.sleep(0.5)
clock = datetime.now(BKK); today = clock.date().isoformat(); tomorrow = (clock.date() + timedelta(days=1)).isoformat()
EA = f"ra{stamp}@test.dev"; EB = f"rb{stamp}@test.dev"
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", headless=True, args=["--no-sandbox"])
    mk = lambda: (lambda c: (c, c.new_page()))(b.new_context(viewport={"width": 390, "height": 844}, locale="th-TH", timezone_id="Asia/Bangkok", is_mobile=True, has_touch=True))
    Ax, a = mk(); Bx, m = mk(); hook(a, "A"); hook(m, "B")
    a.goto(f"{BASE}/signup"); a.fill("#name", "AA"); a.fill("#email", EA); a.fill("#password", PW); a.click("button[type=submit]"); a.wait_for_url(re.compile("/onboarding"))
    a.fill("#name", "R2 QA"); a.fill("#anniversary", "2023-02-14"); a.locator("form").first.locator("button[type=submit]").click(); a.wait_for_url(re.compile("/calendar|/dashboard"))
    a.goto(f"{BASE}/settings/home"); code = a.locator("code.font-mono").first.inner_text().strip()
    m.goto(f"{BASE}/signup"); m.fill("#name", "BB"); m.fill("#email", EB); m.fill("#password", PW); m.click("button[type=submit]"); m.wait_for_url(re.compile("/onboarding"))
    m.locator("#code").fill(code); m.locator("form").nth(1).locator("button[type=submit]").click(); m.wait_for_url(re.compile("/calendar|/dashboard"))
    mp = Bx.new_page(); hook(mp, "B2")

    # ---- 1. scroll ----
    print("== 1 scroll", flush=True)
    sy = lambda: a.evaluate("window.scrollY")
    a.set_viewport_size({"width": 390, "height": 560})  # หน้าปฏิทินใหม่สั้นลง: ใช้จอเตี้ยให้เลื่อนได้จริง
    a.goto(f"{BASE}/calendar"); a.wait_for_load_state("networkidle"); time.sleep(1)
    a.evaluate("window.scrollTo(0, document.querySelector('#cal').getBoundingClientRect().top + window.scrollY - 10)"); time.sleep(0.4); y0 = sy()
    chk("1pre scrolled down to the grid", y0 > 40, y0)
    day = a.locator("#cal a[href*='&d='], #cal a[href*='?m=']").filter(has_text=re.compile(r"^\s*\d+\s*$")).nth(20)
    day = a.locator("#cal .grid.grid-cols-7:not(.text-center) a").nth(20); day.click(); time.sleep(1.0); y1 = sy()
    chk("1a tap a day -> scrollY stays (not 0)", y1 > 40 and abs(y1 - y0) <= 5, {"before": y0, "after": y1, "url": a.url})
    for lab, sel in (("next", "a[aria-label='เดือนถัดไป']"), ("prev", "a[aria-label='เดือนก่อน']"), ("today", "#cal a:has-text('กลับมาวันนี้')")):
        a.evaluate("window.scrollTo(0, document.querySelector('#cal').getBoundingClientRect().top + window.scrollY - 10)"); time.sleep(0.3); yb = sy(); a.locator(sel).click(); time.sleep(1.0); ya = sy()
        chk(f"1b {lab}: scrollY stays", ya > 40 and abs(ya - yb) <= 5, {"before": yb, "after": ya})
    a.screenshot(path=f"{SHOT}/p3b-r2-calendar-scrolled-mobile.png")
    a.set_viewport_size({"width": 390, "height": 844})
    in_view = lambda sel: a.evaluate("s => { const r = document.querySelector(s).getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0 ? Math.round(r.top) : null }", sel)
    a.goto(f"{BASE}/calendar/new?d={tomorrow}"); a.wait_for_load_state("networkidle")
    a.fill("#title", "ผ่านR2"); a.fill("#time", "20:00"); a.fill("#endTime", "21:00"); a.click("text=จดลงปฏิทิน"); a.wait_for_load_state("networkidle"); time.sleep(1.0)
    chk("1c create event OK -> redirect with #cal, grid in view", in_view("#cal") is not None and a.locator("li:has-text('ผ่านR2')").count() == 1, {"url": a.url, "cal_top": in_view("#cal"), "scrollY": sy()})
    a.goto(f"{BASE}/calendar/new?d={tomorrow}"); a.wait_for_load_state("networkidle"); a.fill("#title", "เสียR2"); a.fill("#endDate", today); a.click("text=จดลงปฏิทิน"); a.wait_for_load_state("networkidle"); time.sleep(1.0)
    err = a.locator("#cal-form p.text-destructive")
    chk("1d invalid event -> #cal-form with error text in view", in_view("#cal-form") is not None and err.count() == 1 and err.is_visible() and "ก่อนวันเริ่ม" in err.inner_text(), {"url": a.url, "top": in_view("#cal-form"), "err": err.inner_text() if err.count() else None})
    a.screenshot(path=f"{SHOT}/p3b-r2-calendar-invalid-mobile.png")

    # ---- 2. corner race ----
    print("== 2 corner race", flush=True)
    add_event(mp, "ข่าวใหม่C1", tomorrow)
    a.goto(f"{BASE}/room"); a.wait_for_load_state("networkidle"); time.sleep(3.3); close_bubble(a)
    a.locator("a[href='/dashboard'][aria-label='กลับหน้าแรก']:visible").first.click(); a.wait_for_url(re.compile("/dashboard")); t0 = time.time(); seen_dot = []
    while time.time() - t0 < 6:
        seen_dot.append(has_dot(a)); time.sleep(0.4)
    time.sleep(0.5); a.screenshot(path=f"{SHOT}/p3b-r2-corner-after-softnav-mobile.png")
    chk("2a room -> soft nav to /dashboard: no dot within 6 s", corner(a).count() == 1 and not any(seen_dot), {"samples": len(seen_dot), "dots": sum(seen_dot)})
    time.sleep(1.0); chk("2b still no dot (2 more checks)", not has_dot(a) and (time.sleep(1.5) or not has_dot(a)))
    a.goto(f"{BASE}/lists"); a.wait_for_load_state("networkidle")  # ออกจากหน้าแรกก่อน ไม่งั้นน้องเล่าสดและนับว่าเห็นแล้ว
    add_event(mp, "ข่าวใหม่C2", tomorrow)
    a.goto(f"{BASE}/lists"); a.wait_for_load_state("networkidle"); time.sleep(0.5)  # หน้าแรกเป็นห้องของน้องเอง จึงไม่ขึ้นจุด: ดูจากหน้าอื่น
    back = a.locator("a[href='/dashboard'][aria-label='กลับหน้าแรก']:visible").first
    chk("2c B new activity -> A opens /lists -> back button shows the dot", has_dot(a) and back.locator("span.bg-pop").is_visible())

    # ---- 3. mobile padding on /lists ----
    print("== 3 padding", flush=True)
    a.goto(f"{BASE}/lists"); a.click('a[href^="/lists/"]:has(strong:text-is("ของที่ต้องซื้อ"))'); a.wait_for_url(re.compile("/lists/")); a.wait_for_load_state("networkidle")
    for i in range(12):
        a.fill("input[name=text]", f"รายการ{i+1}"); a.click("button:has-text('เพิ่ม')"); a.wait_for_load_state("networkidle"); time.sleep(0.15)
    a.evaluate("window.scrollTo(0, document.body.scrollHeight)"); time.sleep(0.6)
    rows = a.locator("li"); n = rows.count(); last = rows.nth(n - 1); btns = last.locator("button"); lb = last.bounding_box()
    # มือถือไม่มีน้องมุมจอแล้ว (แบบใหม่) → ไม่มีอะไรมาทับแถวรายการ: ตรวจว่าไม่มีน้องมุมที่มองเห็นบนมือถือ + ปุ่มแถวยังอยู่
    corner_vis = corner(a).count() > 0 and corner(a).first.is_visible()
    chk("3a /lists (12+ items) scrolled to bottom: last row buttons present, no mobile corner overlaying (intended removal)", n >= 11 and btns.count() > 0 and not corner_vis, {"rows": n, "last": lb, "corner_visible": corner_vis})
    a.screenshot(path=f"{SHOT}/p3b-r2-lists-bottom-mobile.png")

    # ---- 4. picker ----
    # แบบใหม่: เลือกห้องจากแถบวงสีบนหน้าห้อง (role=group "เลือกห้อง", aria-pressed) ไม่มีปุ่ม "เปลี่ยนห้อง" บนปฏิทินแล้ว
    print("== 4 picker", flush=True)
    a.goto(f"{BASE}/room"); a.wait_for_load_state("networkidle"); time.sleep(3.3); close_bubble(a)
    pop = a.locator("[role=group][aria-label='เลือกห้อง']")
    pressed = lambda: [pop.locator("button").nth(i).get_attribute("aria-pressed") == "true" for i in range(pop.locator("button").count())]
    chk("4a room picker group 'เลือกห้อง' with 5 buttons, one pressed", pop.count() == 1 and pop.locator("button").count() == 5 and pressed().count(True) == 1, pressed())
    cur_i = pressed().index(True); tgt_i = (cur_i + 1) % 5
    pop.locator("button").nth(tgt_i).click(); time.sleep(0.8)
    chk("4b picking another room moves the pressed state", pressed().index(True) == tgt_i if pressed().count(True) == 1 else False, pressed())
    a.goto(f"{BASE}/room"); a.wait_for_load_state("networkidle"); time.sleep(1.0)
    chk("4b2 chosen room persists after reload", pressed().index(True) == tgt_i if pressed().count(True) == 1 else False, pressed())
    a.goto(f"{BASE}/calendar"); a.wait_for_load_state("networkidle"); time.sleep(1.0)
    chk("4c (intended) no room picker button on /calendar anymore", a.locator("button[aria-label^='เปลี่ยนห้อง']").count() == 0, a.locator("button[aria-label^='เปลี่ยนห้อง']").count())
    # (เดิม: Tab/Shift+Tab ปิด popover "เปลี่ยนห้อง" — popover ถูกถอดออกแล้วในแบบใหม่ จึงไม่มีการตรวจนี้)

    # ---- 5. safeNext ----
    print("== 5 safeNext", flush=True)
    for nx in ("/\\evil.com", "//evil.com", "/\\/evil.com", "https://evil.com"):
        cx = b.new_context(); pg = cx.new_page(); hook(pg, "L")
        pg.goto(f"{BASE}/login?next=" + urllib.parse.quote(nx, safe="")); pg.fill("#email", EA); pg.fill("#password", PW)
        nxt = pg.locator("input[name=next]").get_attribute("value") if pg.locator("input[name=next]").count() else None
        pg.click("button[type=submit]"); pg.wait_for_url(lambda u: "/login" not in u, timeout=20000); pg.wait_for_load_state("networkidle")
        u = urllib.parse.urlparse(pg.url)
        chk(f"5 login next={nx!r} -> stays on-site, /dashboard", u.netloc == "localhost:4175" and u.path == "/dashboard", {"url": pg.url, "hidden_next": nxt}); cx.close()
    cx = b.new_context(); pg = cx.new_page(); pg.goto(f"{BASE}/login?next=%2Fplans"); pg.fill("#email", EA); pg.fill("#password", PW); pg.click("button[type=submit]"); pg.wait_for_url(lambda u: "/login" not in u, timeout=20000)
    chk("5e control: next=/plans still honoured", path_of(pg) == "/plans", pg.url); cx.close()

    # ---- 7 ----
    hyd = [e for e in errors if "hydrat" in e.lower() or "did not match" in e.lower()]
    hard = sorted({e[:200] for e in errors if "console.error" in e or "pageerror" in e})
    warns = sorted({e[:160] for e in errors if "console.warning" in e and "preload" not in e.lower()})
    chk("7a no 5xx", not bad, bad[:5]); chk("7b no hydration warnings", not hyd, hyd[:3]); chk("7c no console.error/pageerror", not hard, hard[:6]); chk("7d no non-preload warnings", not warns, warns[:5])
    b.close()
print("\nSUMMARY:", sum(1 for r in res if r[1]), "pass /", len(res))
for r in res:
    if not r[1]: print("FAILED:", r[0], "|", str(r[2])[:500])
