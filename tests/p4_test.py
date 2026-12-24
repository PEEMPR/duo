"""QA P4: calendar month/year picker + swipe, reminder Select, dashboard "กิจกรรมของเรา" agenda, new Select everywhere.
Run vs `vite preview --port 4176` of a fresh QA copy (/tmp/qa-p4; VAPID test keys only in that copy).
  python3 p4_test.py [qa_dir]
"""
import glob, json, re, sqlite3, sys, time, urllib.parse
from datetime import date, datetime, timedelta, timezone
from playwright.sync_api import sync_playwright

BASE = "http://localhost:4176"; SHOT = "/home/claude/p3-assets/qa"; ROOT = sys.argv[1] if len(sys.argv) > 1 else "/tmp/qa-p4"
BKK = timezone(timedelta(hours=7)); stamp = str(int(time.time())); PW = "password123"
res = []; errors = []; bad = []
def chk(name, ok, ev=""):
    res.append((name, bool(ok), ev)); print("PASS" if ok else "FAIL", name, "|", str(ev)[:600], flush=True)
def hook(page, tag):
    page.on("pageerror", lambda e: errors.append(f"{tag} pageerror {e}"))
    page.on("console", lambda m: m.type in ("error", "warning") and errors.append(f"{tag} console.{m.type} {m.text[:300]} @{page.url}"))
    page.on("response", lambda r: r.status >= 500 and bad.append(f"{tag} {r.status} {r.url}"))
def wait(fn, t=10, step=0.15):
    end = time.time() + t
    while time.time() < end:
        try:
            v = fn()
            if v: return v
        except Exception: pass
        time.sleep(step)
    return None
def path_of(pg): return urllib.parse.urlparse(pg.url).path
def qs(pg): return urllib.parse.parse_qs(urllib.parse.urlparse(pg.url).query)

# playwright-sync only delivers events (pg.url, ...) while inside an API call -> sleep through the driver
PUMP = []
_sleep = time.sleep
time.sleep = lambda sec: PUMP[0].wait_for_timeout(int(sec * 1000)) if PUMP else _sleep(sec)
TODAY = datetime.now(BKK).date()
def D(off): return (TODAY + timedelta(days=off)).isoformat()
def add_months(d, n):
    t = d.month - 1 + n; y = d.year + t // 12; m = t % 12 + 1
    import calendar as _c
    return date(y, m, min(d.day, _c.monthrange(y, m)[1]))
TH_M = ["มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม", "มิถุนายน", "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม"]
def th_month(ym): y, m = ym.split("-"); return f"{TH_M[int(m) - 1]} {int(y) + 543}"

# ---- seed plan (titles unique, prefix QAE)
EV = []  # (title, startOff, endOff|None, timeStr|None)
EV.append(("QAE-past-a", -5, None, None)); EV.append(("QAE-past-b", -40, None, "18:00")); EV.append(("QAE-past-c", -75, None, None))
EV.append(("QAE-multi", -2, 2, None))
for i, off in enumerate([1, 2, 3, 5, 8, 12, 15, 20, 26, 33, 40, 47, 55, 63, 70, 80, 95, 110, 130, 150, 170, 200, 230, 260]):
    EV.append((f"QAE-f{i:02d}", off, None, "19:30" if i % 2 else None))
def ev_span(e): return D(e[1]), D(e[2] if e[2] is not None else e[1])
def expect(frm=None, to=None, order="asc"):
    out = []
    for e in EV:
        s, en = ev_span(e)
        if to and s > to: continue
        if frm and en < frm: continue
        out.append((s, e[0]))
    out.sort(reverse=(order == "desc")); return [t for _, t in out]
EA = f"pa{stamp}@test.dev"; EB = f"pb{stamp}@test.dev"; EC = f"pc{stamp}@test.dev"; ED = f"pd{stamp}@test.dev"
NA, NB, NC = "Aom", "Beam", "Cher"
BDA = D(60); BDB = D(10)  # A shown, B hidden

def sql_exec(q, args=()):
    f = glob.glob(f"{ROOT}/.cloudflare/state/v3/d1/**/*.sqlite", recursive=True)
    f = [x for x in f if "metadata" not in x] or f
    c = sqlite3.connect(f[0], timeout=5)
    try: c.execute(q, args); c.commit()
    finally: c.close()

def sql(q, args=()):
    f = glob.glob(f"{ROOT}/.cloudflare/state/v3/d1/**/*.sqlite", recursive=True)
    f = [x for x in f if "metadata" not in x] or f
    c = sqlite3.connect(f[0], timeout=5); c.row_factory = sqlite3.Row
    try: return [dict(r) for r in c.execute(q, args).fetchall()]
    finally: c.close()

with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", headless=True, args=["--no-sandbox"])
    MOB = dict(viewport={"width": 390, "height": 844}, locale="th-TH", timezone_id="Asia/Bangkok", is_mobile=True, has_touch=True)
    DESK = dict(viewport={"width": 1280, "height": 800}, locale="th-TH", timezone_id="Asia/Bangkok")
    def ctx(kind): return b.new_context(**(MOB if kind == "m" else DESK))
    def login(email, kind, tag):
        cx = ctx(kind); pg = cx.new_page(); hook(pg, tag)
        pg.goto(f"{BASE}/login"); pg.fill("#email", email); pg.fill("#password", PW); pg.click("button[type=submit]")
        pg.wait_for_url(lambda u: "/login" not in u, timeout=20000); pg.wait_for_load_state("networkidle"); return cx, pg
    def signup(name, email, tag):
        cx = ctx("m"); pg = cx.new_page(); hook(pg, tag)
        pg.goto(f"{BASE}/signup"); pg.fill("#name", name); pg.fill("#email", email); pg.fill("#password", PW); pg.click("button[type=submit]"); pg.wait_for_url(re.compile("/onboarding")); return cx, pg

    print("== 0 setup", flush=True)
    Ax, a = signup(NA, EA, "A")
    a.fill("#name", "P4 QA"); a.fill("#anniversary", "2023-02-14"); a.locator("form").first.locator("button[type=submit]").click(); a.wait_for_url(re.compile("/dashboard|/calendar")); landA = path_of(a)
    a.goto(f"{BASE}/settings/home"); code = a.locator("code.font-mono").first.inner_text().strip()
    Bx, m = signup(NB, EB, "B"); m.locator("#code").fill(code); m.locator("form").nth(1).locator("button[type=submit]").click(); m.wait_for_url(re.compile("/dashboard|/calendar"))
    PUMP.append(a)
    chk("0a couple A+B created/joined", landA == "/dashboard" and path_of(m) == "/dashboard" and len(code) > 0, [landA, path_of(m)])
    # other couple (C) + a lone second user D? C with its own event
    Cx, c = signup(NC, EC, "C"); c.fill("#name", "OtherCouple"); c.locator("form").first.locator("button[type=submit]").click(); c.wait_for_url(re.compile("/dashboard|/calendar"))
    # birthdays: A shown, B hidden
    def set_bday(pg, d, show):
        pg.goto(f"{BASE}/settings/profile"); pg.wait_for_load_state("networkidle"); pg.fill("#birthday", f"1995-{d[5:]}")
        cb = pg.locator("input[name=showBirthday]")
        if cb.is_checked() != show: pg.locator("label:has(input[name=showBirthday])").click()  # สวิตช์ที่เห็นคือ label
        pg.locator("form:has(#birthday) button[type=submit]").click(); pg.wait_for_load_state("networkidle"); time.sleep(0.4)
    set_bday(a, BDA, True); set_bday(m, BDB, False)
    def submit_event(pg):
        with pg.expect_response(lambda r: r.request.method == "POST", timeout=20000):
            pg.click("button:has-text('จดลงปฏิทิน')")
        pg.wait_for_load_state("networkidle"); time.sleep(0.7)
    def add_event(pg, title, s, e=None, t=None, remind=None):
        pg.goto(f"{BASE}/calendar/new?d={s}"); pg.wait_for_load_state("networkidle")
        pg.fill("#title", title); pg.fill("#date", s)
        if e: pg.fill("#endDate", e)
        if t: pg.fill("#time", t); pg.fill("#endTime", "21:00")
        submit_event(pg)
        return "err=" not in pg.url
    ok_all = True
    for i, e in enumerate(EV):
        okk = add_event(a if i % 2 == 0 else m, e[0], D(e[1]), D(e[2]) if e[2] is not None else None, e[3]); ok_all &= okk
        if not okk: print("seed fail", e, (a if i % 2 == 0 else m).url)
    # นับเฉพาะคู่ของรอบนี้ (ฐานข้อมูล QA ใช้ซ้ำข้ามรอบ)
    SEEDQ = f"select e.id from events e join couple_members cm on cm.couple_id=e.couple_id join users u on u.id=cm.user_id where u.email='{EA}' and e.title like 'QAE-%'"
    chk("0b seeded 28 events (A/B alternately) w/o error", ok_all and len(sql(SEEDQ)) == len(EV), len(sql(SEEDQ)))
    add_event(c, "COUPLE-C-ONLY", D(3), None, None)
    for pg in (a, m): pg.goto(f"{BASE}/dashboard")
    ax, ap = login(EA, "m", "A2"); a_m = ap       # A mobile (touch)
    ad_x, ad = login(EA, "d", "AD")              # A desktop
    bm_x, bm = login(EB, "m", "B2")              # B mobile
    cc_x, cp = login(EC, "d", "C2")              # C desktop

    # =============== 1 calendar picker
    print("== 1 calendar picker", flush=True)
    pg = a_m; pg.goto(f"{BASE}/calendar"); pg.wait_for_load_state("networkidle"); time.sleep(0.8)
    trig = pg.locator("#cal button[aria-haspopup=dialog]"); dlg = pg.locator("[role=dialog]:has(h2:has-text('ไปที่เดือน'))")
    now_title = f"{TH_M[TODAY.month - 1]} {TODAY.year + 543}"
    chk("1a trigger shows current month title (BE)", trig.inner_text().strip() == now_title, trig.inner_text())
    trig.click(); time.sleep(0.4)
    box = dlg.bounding_box(); scrim = pg.locator("div.fixed.inset-0[class*=bg-black]")
    chk("1b mobile: opens as bottom sheet w/ scrim", dlg.count() == 1 and abs(box["y"] + box["height"] - 844) <= 2 and box["width"] >= 388 and scrim.count() == 1 and trig.get_attribute("aria-expanded") == "true", {"box": box, "scrim": scrim.count()})
    pg.screenshot(path=f"{SHOT}/p4-calendar-picker-mobile.png")
    yl = dlg.locator("span[aria-live=polite]")
    y0 = yl.inner_text().strip(); dlg.locator("button[aria-label='ปีถัดไป']").click(); y1 = yl.inner_text().strip()
    dlg.locator("button[aria-label='ปีก่อน']").click(); dlg.locator("button[aria-label='ปีก่อน']").click(); y2 = yl.inner_text().strip(); dlg.locator("button[aria-label='ปีถัดไป']").click()
    chk("1c year ‹ › change year label in BE", (y0, y1, y2) == (f"พ.ศ. {TODAY.year + 543}", f"พ.ศ. {TODAY.year + 544}", f"พ.ศ. {TODAY.year + 542}"), (y0, y1, y2))
    # dots for displayed year
    def month_dots(): return [i + 1 for i in range(12) if "มีนัด" in (dlg.locator("[aria-label='เลือกเดือน'] button").nth(i).get_attribute("aria-label") or "")]
    exp_dots = sorted({mm for e in EV for mm in range(1, 13) if ev_span(e)[0] <= f"{TODAY.year}-{mm:02d}-31" and ev_span(e)[1] >= f"{TODAY.year}-{mm:02d}-01"})
    chk("1d month dots for displayed year match events", month_dots() == exp_dots, {"got": month_dots(), "exp": exp_dots})
    # pick month in next year: March, "ดู ..." navigates
    ny = TODAY.year + 1
    dlg.locator("button[aria-label='ปีถัดไป']").click()
    dlg.locator(f"button[aria-label^='มีนาคม {ny + 543}']").click()
    confirm = dlg.locator("button", has_text=re.compile(r"^ดู "))
    chk("1e confirm button label names picked month", confirm.inner_text().strip() == f"ดู มีนาคม {ny + 543}", confirm.inner_text())
    confirm.click(); pg.wait_for_url(re.compile(f"m={ny}-03")); pg.wait_for_load_state("networkidle"); time.sleep(0.5)
    q = qs(pg)
    grid = pg.locator("#cal div.grid-cols-7 > a")
    first_in = [grid.nth(i).get_attribute("href") for i in range(grid.count())]  # ตารางมี 4–6 สัปดาห์ (28/35/42 ช่อง)
    chk("1f navigates /calendar?m=YYYY-MM (CE) and grid shows that month; picker closed", q.get("m") == [f"{ny}-03"] and trig.inner_text().strip() == f"มีนาคม {ny + 543}" and dlg.count() == 0 and sum(1 for h in first_in if f"d={ny}-03-" in h) >= 28, {"url": pg.url, "title": trig.inner_text()})
    # dots in new displayed year
    trig.click(); time.sleep(0.3)
    exp_n = sorted({mm for e in EV for mm in range(1, 13) if ev_span(e)[0] <= f"{ny}-{mm:02d}-31" and ev_span(e)[1] >= f"{ny}-{mm:02d}-01"})
    chk("1g dots follow displayed year (next year)", month_dots() == exp_n, {"got": month_dots(), "exp": exp_n})
    # วันนี้ in panel
    dlg.locator("button:has-text('วันนี้')").click(); pg.wait_for_url(re.compile(r"/calendar\?d=" + D(0))); pg.wait_for_load_state("networkidle"); time.sleep(0.4)
    chk("1h panel วันนี้ returns to current month", trig.inner_text().strip() == now_title and dlg.count() == 0, pg.url)
    # date jump
    tgt = D(100); trig.click(); time.sleep(0.3)
    dlg.locator("input[type=date]").fill(tgt); dlg.locator("button:has-text('ไป')").last.click()
    pg.wait_for_url(re.compile(f"d={tgt}")); pg.wait_for_load_state("networkidle"); time.sleep(0.4)
    sel_cell = pg.locator(f"#cal div.grid-cols-7:has(> a) a[href$='d={tgt}']")
    daycard = pg.locator("[data-slot=card]:has([data-slot=card-title]:has-text('" + str(int(tgt[8:])) + "'))").first
    dd = date.fromisoformat(tgt)
    chk("1i date input + ไป jumps (m, d in URL; selected cell highlighted; day panel shows that date)", qs(pg).get("m") == [tgt[:7]] and qs(pg).get("d") == [tgt] and "เลือกอยู่" in (sel_cell.get_attribute("aria-label") or "") and str(dd.day) in pg.locator("#day-title").inner_text() and TH_M[dd.month - 1] in pg.locator("#day-title").inner_text(), {"url": pg.url})
    pg.screenshot(path=f"{SHOT}/p4-calendar-after-jump-mobile.png")
    # Escape / scrim close + focus return
    trig.click(); time.sleep(0.3); pg.keyboard.press("Escape"); time.sleep(0.3)
    f_esc = pg.evaluate("document.activeElement === document.querySelector('#cal button[aria-haspopup=dialog]')")
    chk("1j Escape closes + focus returns to trigger", dlg.count() == 0 and f_esc)
    trig.click(); time.sleep(0.3); pg.mouse.click(195, 60); time.sleep(0.3)
    f_sc = pg.evaluate("document.activeElement === document.querySelector('#cal button[aria-haspopup=dialog]')")
    chk("1k scrim tap closes + focus returns to trigger", dlg.count() == 0 and f_sc)
    # focus trap on sheet
    trig.click(); time.sleep(0.3)
    inside = []
    for _ in range(40):
        pg.keyboard.press("Tab"); inside.append(pg.evaluate("!!document.activeElement.closest('[role=dialog]')"))
    chk("1l mobile sheet traps Tab inside (40 tabs)", all(inside), inside.count(False)); pg.keyboard.press("Escape")
    # body scroll lock
    # old nav links
    pg.goto(f"{BASE}/calendar?m={D(0)[:7]}&d={D(0)}"); pg.wait_for_load_state("networkidle"); time.sleep(0.5)
    pg.locator("a[aria-label='เดือนถัดไป']").click(); pg.wait_for_url(re.compile("m=")); time.sleep(0.6); u1 = qs(pg)["m"]
    pg.locator("a[aria-label='เดือนก่อน']").click(); time.sleep(0.8); pg.locator("a[aria-label='เดือนก่อน']").click(); time.sleep(0.8); u2 = qs(pg)["m"]
    pg.locator("#cal a:has-text('วันนี้')").click(); time.sleep(0.8); u3 = qs(pg)
    nxt = add_months(TODAY.replace(day=1), 1).isoformat()[:7]; prv = add_months(TODAY.replace(day=1), -1).isoformat()[:7]
    chk("1m old ‹ › and วันนี้ links work", u1 == [nxt] and u2 == [prv] and u3.get("d") == [D(0)] and trig.inner_text().strip() == now_title, (u1, u2, u3))
    # swipe
    cdp = pg.context.new_cdp_session(pg)
    def swipe(x0, y0, x1, y1, steps=8):
        cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": x0, "y": y0}]})
        for i in range(1, steps + 1): cdp.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": [{"x": x0 + (x1 - x0) * i / steps, "y": y0 + (y1 - y0) * i / steps}]}); time.sleep(0.01)
        cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
    pg.goto(f"{BASE}/calendar?m={D(0)[:7]}&d={D(0)}"); pg.wait_for_load_state("networkidle"); time.sleep(0.8)
    pg.evaluate("window.scrollTo(0, document.querySelector('#cal').getBoundingClientRect().top + window.scrollY - 100)"); time.sleep(0.3)
    gb = pg.locator("#cal div.grid-cols-7:has(> a)").bounding_box(); cy = gb["y"] + gb["height"] / 2
    swipe(330, cy, 80, cy + 10); time.sleep(1.0); m1 = qs(pg).get("m")
    swipe(60, cy, 330, cy + 5); time.sleep(1.0); m2 = qs(pg).get("m")
    swipe(60, cy, 330, cy + 5); time.sleep(1.0); m3 = qs(pg).get("m")
    chk("1n swipe left -> next month, right -> prev, right again -> prev", m1 == [nxt] and m2 == [D(0)[:7]] and m3 == [prv], (m1, m2, m3))
    pg.goto(f"{BASE}/calendar?m={D(0)[:7]}&d={D(0)}"); pg.wait_for_load_state("networkidle"); time.sleep(0.8)
    pg.evaluate("window.scrollTo(0, document.querySelector('#cal').getBoundingClientRect().top + window.scrollY - 100)"); time.sleep(0.3)
    gb = pg.locator("#cal div.grid-cols-7:has(> a)").bounding_box(); cy = gb["y"] + gb["height"] / 2; sy0 = pg.evaluate("scrollY")
    # vertical swipe (finger moves up -> page scrolls down) with slight x jitter
    swipe(200, cy + 120, 215, cy - 130, steps=12); time.sleep(0.8)
    sy1 = pg.evaluate("scrollY"); mq = qs(pg).get("m")
    chk("1o vertical scroll over the grid still scrolls and does not change month", sy1 > sy0 + 100 and mq == [D(0)[:7]], {"sy": (sy0, sy1), "m": mq})
    pg.evaluate("window.scrollTo(0, document.querySelector('#cal').getBoundingClientRect().top + window.scrollY - 100)"); time.sleep(0.3)
    cell = pg.locator(f"#cal div.grid-cols-7:has(> a) a[href$='d={D(3) if D(3)[:7] == D(0)[:7] else D(-3)}']")
    tdate = D(3) if D(3)[:7] == D(0)[:7] else D(-3)
    cell.tap(); time.sleep(1.0)
    chk("1p day tap still selects day", qs(pg).get("d") == [tdate], pg.url)
    # desktop popover
    pg = ad; pg.goto(f"{BASE}/calendar"); pg.wait_for_load_state("networkidle"); time.sleep(0.8)
    trig = pg.locator("#cal button[aria-haspopup=dialog]"); dlg = pg.locator("[role=dialog]:has(h2:has-text('ไปที่เดือน'))")
    trig.click(); time.sleep(0.4); bx = dlg.bounding_box(); tb = trig.bounding_box()
    chk("1q desktop: popover (not sheet) under trigger, no scrim", dlg.count() == 1 and bx["y"] > tb["y"] and bx["width"] < 400 and abs(bx["x"] - tb["x"]) < 40 and pg.locator("div.fixed.inset-0[class*=bg-black]").evaluate("e=>getComputedStyle(e).display") == "none", {"pop": bx, "trig": tb})
    pg.screenshot(path=f"{SHOT}/p4-calendar-picker-desktop.png")
    pg.mouse.click(900, 700); time.sleep(0.3)
    chk("1r desktop: outside click closes", dlg.count() == 0)
    trig.click(); time.sleep(0.3); pg.keyboard.press("Escape"); time.sleep(0.2)
    chk("1s desktop: Escape closes + focus returns", dlg.count() == 0 and pg.evaluate("document.activeElement === document.querySelector('#cal button[aria-haspopup=dialog]')"))
    trig.click(); time.sleep(0.3); trig.click(); time.sleep(0.3)
    chk("1t desktop: trigger click toggles closed", dlg.count() == 0)

    # =============== 2 add-event form + reminder select
    print("== 2 reminder select in add form", flush=True)
    pg = a_m
    def sel_open(pg, trig_sel):
        pg.locator(trig_sel).click(); time.sleep(0.35)
    def listbox(pg): return pg.locator("[role=listbox]")
    def opt(pg, text): return pg.locator("[role=option]", has_text=text).first
    tgt_day = D(20)
    pg.goto(f"{BASE}/calendar/new?d={tgt_day}"); pg.wait_for_load_state("networkidle"); time.sleep(0.8)
    hid = pg.locator("input[name=remindBefore]"); rt = pg.locator("#remindBeforeSelect")
    chk("2a untouched: hidden remindBefore is '' (server default) & trigger shows a default label", hid.get_attribute("value") == "" and rt.inner_text().strip() != "", {"v": hid.get_attribute("value"), "label": rt.inner_text()})
    pg.fill("#title", "QAR-default"); submit_event(pg)
    r = sql("select remind_before from events where title='QAR-default'")
    chk("2b untouched submit -> server default d1 for all-day", r and r[0]["remind_before"] == "d1", r)
    # บันทึกสำเร็จแล้วกลับหน้าปฏิทิน (ไม่ค้างอยู่ในฟอร์ม) → เปิดฟอร์มใหม่แล้วตรวจว่าเคลียร์ค่า
    back_cal = "/calendar" in pg.url and "/calendar/new" not in pg.url
    pg.goto(f"{BASE}/calendar/new?d={tgt_day}"); pg.wait_for_load_state("networkidle"); time.sleep(0.5)
    chk("2c after success back on calendar; fresh form (title empty, hidden '', default)", back_cal and pg.input_value("#title") == "" and pg.locator("input[name=remindBefore]").get_attribute("value") == "", {"url": pg.url, "title": pg.input_value("#title")})
    # choose an option
    rt = pg.locator("#remindBeforeSelect"); rt.click(); time.sleep(0.4)
    names = [o.inner_text().replace("\n", " ") for o in pg.locator("[role=option]").all()]
    pg.screenshot(path=f"{SHOT}/p4-reminder-select-open-mobile.png")
    sheet_box = pg.locator("[role=listbox]").locator("xpath=ancestor::div[contains(@class,'fixed')][1]").bounding_box()
    nav_box = {"y": 800}  # มือถือไม่มีแถบเมนูล่างแล้ว → ตรวจที่ขอบล่างของจอแทน
    top_at_nav = pg.evaluate("([x,y]) => { const e = document.elementFromPoint(x,y); return !!e.closest('[role=listbox]') || !!e.closest('.z-\\\\[60\\\\]') }", [195, nav_box["y"] + 20])
    chk("2d mobile select opens as bottom sheet covering bottom edge (no bottom nav now)", sheet_box["y"] + sheet_box["height"] >= 843 and top_at_nav, {"sheet": sheet_box, "nav": nav_box, "top_at_nav": top_at_nav})
    opt(pg, "3 วันก่อน").click(); time.sleep(0.3)
    chk("2e choose '3 วันก่อน' -> hidden d3, trigger label updated", pg.locator("input[name=remindBefore]").get_attribute("value") == "d3" and "3" in rt.inner_text(), (pg.locator("input[name=remindBefore]").get_attribute("value"), rt.inner_text()))
    pg.fill("#title", "QAR-d3"); submit_event(pg)
    chk("2f d3 stored", (sql("select remind_before from events where title='QAR-d3'") or [{}])[0].get("remind_before") == "d3")
    # custom
    pg.goto(f"{BASE}/calendar/new?d={tgt_day}"); pg.wait_for_load_state("networkidle"); time.sleep(0.6)
    rt = pg.locator("#remindBeforeSelect"); rt.click(); time.sleep(0.3); opt(pg, "กำหนดเอง").click(); time.sleep(0.3)
    cinp = pg.locator("input[aria-label='จำนวนวันที่เตือนล่วงหน้า']")
    chk("2g custom: days input appears", cinp.count() == 1 and cinp.is_visible())
    cinp.fill("5"); time.sleep(0.2); v5 = pg.locator("input[name=remindBefore]").get_attribute("value")
    pg.fill("#title", "QAR-custom5"); submit_event(pg)
    chk("2h custom 5 -> hidden d5 and stored d5; custom input gone after reset", v5 == "d5" and (sql("select remind_before from events where title='QAR-custom5'") or [{}])[0].get("remind_before") == "d5" and pg.locator("input[aria-label='จำนวนวันที่เตือนล่วงหน้า']").count() == 0, v5)
    # none
    pg.goto(f"{BASE}/calendar/new?d={tgt_day}"); pg.wait_for_load_state("networkidle"); time.sleep(0.6)
    pg.locator("#remindBeforeSelect").click(); time.sleep(0.3); opt(pg, "ไม่เตือน").click(); time.sleep(0.2)
    nv = pg.locator("input[name=remindBefore]").get_attribute("value")
    pg.fill("#title", "QAR-none"); submit_event(pg)
    chk("2i none stored", nv == "none" and (sql("select remind_before from events where title='QAR-none'") or [{}])[0].get("remind_before") == "none", nv)
    # timed event -> hour group; past options disabled
    pg.goto(f"{BASE}/calendar/new?d={D(0)}"); pg.wait_for_load_state("networkidle"); time.sleep(0.6)
    pg.fill("#time", "23:30"); time.sleep(0.4); pg.locator("#remindBeforeSelect").click(); time.sleep(0.4)
    lb = pg.locator("[role=listbox]"); groups = [g.inner_text().split("\n")[0] for g in lb.locator("[role=group]").all()]
    dis = lb.locator("[role=option][aria-disabled=true]"); dis_txt = [d.inner_text().replace("\n", " ") for d in dis.all()]
    avail = [o.inner_text().replace("\n", " ") for o in lb.locator("[role=option]:not([aria-disabled=true])").all()]
    chk("2j timed event today 23:30: hour group shown; past day options disabled w/ 'เลยเวลาแล้ว'", any("ตามชั่วโมง" in g for g in groups) and len(dis_txt) >= 3 and all("เลยเวลาแล้ว" in d for d in dis_txt), {"groups": groups, "disabled": dis_txt[:6], "avail": avail})
    pg.screenshot(path=f"{SHOT}/p4-reminder-select-timed-mobile.png")
    # clicking a disabled option does nothing
    before = pg.locator("input[name=remindBefore]").get_attribute("value"); dis.first.click(force=True); time.sleep(0.2)
    chk("2k disabled option not selectable (sheet stays open, value unchanged)", pg.locator("[role=listbox]").count() == 1 and pg.locator("input[name=remindBefore]").get_attribute("value") == before)
    pg.keyboard.press("Escape"); time.sleep(0.2)
    # err
    pg.goto(f"{BASE}/calendar/new?d={D(1)}"); pg.wait_for_load_state("networkidle"); time.sleep(0.5); pg.fill("#title", "QAR-bad"); pg.fill("#endDate", D(0)); submit_event(pg)
    err = pg.locator("#cal-form p.text-destructive")
    chk("2l invalid dates -> ?err= text shown in #cal-form and no event created", err.count() == 1 and "err=" in pg.url and not sql("select 1 from events where title='QAR-bad'"), {"err": err.inner_text() if err.count() else None, "url": pg.url})
    pg.goto(f"{BASE}/calendar/new?d={D(1)}&err=" + urllib.parse.quote("ไม่มีข้อความนี้จริง")); pg.wait_for_load_state("networkidle")
    chk("2m unknown ?err= -> fallback message", "บันทึกนัดไม่สำเร็จ" in pg.locator("#cal-form p.text-destructive").inner_text())
    # timed past-time event server error from reminder: custom with unreachable? skip

    sql_exec("delete from events where title like 'QAR-%'")  # section-2 leftovers would tie on start_at with seeds
    # =============== 3 dashboard agenda
    print("== 3 agenda", flush=True)
    # หน้า /agenda: การ์ดรายการเป็น root ของ AgendaCard (ไม่มี data-slot=card แล้ว)
    def card(pg): return pg.locator("div.flex.min-w-0.flex-col.gap-3").first
    def rows(pg):
        return pg.evaluate("""() => { const c=document.querySelector('div.flex.min-w-0.flex-col.gap-3');
          return [...c.querySelectorAll('section[aria-label]')].map(s=>({label:s.getAttribute('aria-label'), h3:[...s.querySelector('h2').children].map(e=>e.textContent.trim()).join(' · '),
            rows:[...s.querySelectorAll('li a')].map(a=>({href:a.getAttribute('href'), text:a.innerText.replace(/\\n+/g,' | '), bd: !!a.querySelector('svg[aria-label=วันเกิด]')}))})) }""")
    def titles(pg): return [r["text"].split(" | ")[2] if r["text"].count(" | ") >= 2 else r["text"] for g in rows(pg) for r in g["rows"] if not r["bd"]]
    def ev_titles(pg): return [t for t in (re.search(r"QAE-[\w-]+|COUPLE-C-ONLY", r["text"]) for g in rows(pg) for r in g["rows"] if not r["bd"]) if t]
    def evt(pg): return [m_.group(0) for m_ in ev_titles(pg)]
    def bds(pg): return [r["text"] for g in rows(pg) for r in g["rows"] if r["bd"]]
    def summary(pg): return card(pg).locator("[aria-live=polite] p").first.inner_text().strip()  # คำอธิบายใต้หัวข้อ (เดิมเป็น p[aria-live])
    def chip(pg, label): return card(pg).locator(f"[role=radio]:has-text('{label}')").first
    def settle(pg, t=8):
        time.sleep(0.4); wait(lambda: "กำลังโหลด" not in summary(pg), t); time.sleep(0.2)
    pg = a_m; pg.goto(f"{BASE}/agenda"); pg.wait_for_load_state("networkidle"); time.sleep(3.2)
    ov = pg.evaluate("() => ({sw: document.documentElement.scrollWidth, iw: innerWidth, card: Math.round(document.querySelector('div.flex.min-w-0.flex-col.gap-3').getBoundingClientRect().width), radio: document.querySelector('[role=radiogroup]').scrollWidth})")
    pg.screenshot(path=f"{SHOT}/p4-dashboard-mobile-overflow-bug.png", full_page=True)
    chk("3-OVERFLOW mobile 390px dashboard has no horizontal overflow (cards must fit viewport)", ov["sw"] <= 391 and ov["card"] <= 360, ov)
    FIXCSS = ".grid > [data-slot=card]{min-width:0}"   # workaround ONLY inside the test so the remaining mobile checks have a sane viewport
    def fixm(pg_): pass  # round 2: overflow fixed in source, no injected CSS
    fixm(pg)
    for _ in range(3):
        if pg.locator("[role=group][aria-label^='ข้อความจาก'] button:has-text('ปิด')").count(): pg.locator("[role=group][aria-label^='ข้อความจาก'] button:has-text('ปิด')").click(); break
        if pg.locator("[role=group][aria-label^='ข้อความจาก'] button:has-text('ต่อไป')").count(): pg.locator("[role=group][aria-label^='ข้อความจาก'] button:has-text('ต่อไป')").click(); time.sleep(0.15)
    chk("3a '7 วันข้างหน้า' replaced by 'กิจกรรมของเรา'", pg.locator("text=7 วันข้างหน้า").count() == 0 and card(pg).count() == 1)
    chk("3b default chip 'ทั้งหมดที่กำลังมา' checked", chip(pg, "ทั้งหมดที่กำลังมา").get_attribute("aria-checked") == "true")
    up_all = expect(frm=D(0)); first20 = evt(pg)
    chk("3c default: first 20 upcoming in start order", first20 == up_all[:20], {"got": len(first20), "diff": [x for x in zip(first20, up_all[:20]) if x[0] != x[1]][:3]})
    gs = rows(pg)
    exp_groups = {}
    for t_ in up_all[:20]:
        e = next(e for e in EV if e[0] == t_); exp_groups.setdefault(ev_span(e)[0][:7], []).append(t_)
    got_hdr = [g["h3"] for g in gs]; exp_hdr = [f"{th_month(k)} · {len(v)} นัด" for k, v in sorted(exp_groups.items())]
    chk("3d grouped by month with Thai month + BE year headers (+count)", got_hdr == exp_hdr, {"got": got_hdr, "exp": exp_hdr})
    chk("3e summary says 'อย่างน้อย 20 นัด'; 'โหลดเพิ่ม' present", summary(pg).startswith("อย่างน้อย 20 นัด") and card(pg).locator("button:has-text('โหลดเพิ่ม')").count() == 1, summary(pg))
    bd0 = bds(pg)
    card(pg).scroll_into_view_if_needed(); card(pg).screenshot(path=f"{SHOT}/p4-agenda-card-mobile.png")
    card(pg).locator("button:has-text('โหลดเพิ่ม')").click(); wait(lambda: len(evt(pg)) > 20 or card(pg).locator("button:has-text('โหลดเพิ่ม')").count() == 0, 8); settle(pg)
    allt = evt(pg)
    chk("3f 'โหลดเพิ่ม' loads rest: all upcoming, no duplicates, in order, button gone", allt == up_all and len(set(allt)) == len(allt) and card(pg).locator("button:has-text('โหลดเพิ่ม')").count() == 0, {"n": len(allt), "exp": len(up_all)})
    chk("3g summary after full load: '25 นัด'", re.match(r"^25 นัด", summary(pg)) is not None, summary(pg))
    # birthdays
    bd_all = bds(pg)
    chk("3h birthdays: A's shown once w/o year/age; B's hidden one never", len(bd_all) == 1 and f"วันเกิด {NA} (ฉัน)" in bd_all[0] and NB not in " ".join(bd_all) and not re.search(r"(19|25)\d\d|อายุ|ปี", bd_all[0]), bd_all)
    # multi-day ongoing badge
    mt = [r for g in rows(pg) for r in g["rows"] if "QAE-multi" in r["text"]]
    chk("3i multi-day spanning today appears with 'กำลังอยู่ในช่วงนัด' and links to its start day", len(mt) == 1 and "กำลังอยู่ในช่วงนัด" in mt[0]["text"] and mt[0]["href"] == f"/calendar?m={D(-2)[:7]}&d={D(-2)}", mt)
    # link check for several rows
    hr = {}
    for g in rows(pg):
        for r in g["rows"]:
            mm = re.search(r"QAE-[\w-]+", r["text"])
            if mm: hr[mm.group(0)] = r["href"]
    okl = all(hr[e[0]] == f"/calendar?m={D(e[1])[:7]}&d={D(e[1])}" for e in EV if e[0] in hr and e[1] >= -2)
    chk("3j every row links to /calendar?m=&d= of its event day", okl and len(hr) == 25, len(hr))
    # filters
    def load_all(pg_):
        for _ in range(6):
            bt = card(pg_).locator("button:has-text('โหลดเพิ่ม')")
            if not bt.count(): break
            bt.click(); wait(lambda: card(pg_).locator("button:has-text('โหลดเพิ่ม')").is_enabled() if card(pg_).locator("button:has-text('โหลดเพิ่ม')").count() else True, 8); settle(pg_)
    def pick(label, wait_n=None):
        chip(pg, label).click(); settle(pg); load_all(pg)
    pick("เดือนนี้"); eom = (add_months(TODAY.replace(day=1), 1) - timedelta(days=1)).isoformat()
    chk("3k เดือนนี้ set", evt(pg) == expect(frm=TODAY.replace(day=1).isoformat(), to=eom), {"got": evt(pg), "exp": expect(frm=TODAY.replace(day=1).isoformat(), to=eom), "sum": summary(pg)})
    chk("3k2 เดือนนี้ summary names month BE", th_month(D(0)[:7]) in summary(pg), summary(pg))
    pick("3 เดือน"); chk("3l 3 เดือน set", evt(pg) == expect(frm=D(0), to=add_months(TODAY, 3).isoformat()), {"got": len(evt(pg)), "exp": len(expect(frm=D(0), to=add_months(TODAY, 3).isoformat())), "sum": summary(pg)})
    pick("6 เดือน"); chk("3m 6 เดือน set", evt(pg) == expect(frm=D(0), to=add_months(TODAY, 6).isoformat()), {"got": len(evt(pg)), "exp": len(expect(frm=D(0), to=add_months(TODAY, 6).isoformat()))})
    bd6 = bds(pg); chk("3m2 6 เดือน includes A's birthday (+60d) not B's", len(bd6) == 1 and NA in bd6[0], bd6)
    pick("ที่ผ่านมา")
    exp_past = [t for t in expect(to=D(-1), order="desc") if t != "QAE-multi"]  # r2: ongoing multi-day stays in upcoming only
    chk("3n ที่ผ่านมา: newest start first (incl. the multi-day that started before today)", evt(pg) == exp_past, {"got": evt(pg), "exp": exp_past})
    chk("3n2 past birthdays: B hidden", NB not in " ".join(bds(pg)), bds(pg))
    pick("ทั้งหมดที่กำลังมา"); chk("3o back to upcoming reloads (all 25 after load-more, same as before)", evt(pg) == up_all, len(evt(pg)))
    # custom sheet
    cust = chip(pg, "กำหนดเอง"); cust.click(); time.sleep(0.4)
    sh = pg.locator("[role=dialog][aria-modal=true]:has(h3:has-text('เลือกช่วงวันที่'))")
    bx = sh.bounding_box()
    chk("3p mobile: custom range opens as bottom sheet with presets + date inputs + apply", sh.count() == 1 and abs(bx["y"] + bx["height"] - 844) <= 2 and sh.locator("[aria-label='ช่วงที่ใช้บ่อย'] button").count() == 5 and sh.locator("input[type=date]").count() == 2 and sh.locator("button:has-text('ดูนัดในช่วงนี้')").count() == 1, bx)
    pg.screenshot(path=f"{SHOT}/p4-agenda-range-sheet-mobile.png")
    ins = sh.locator("input[type=date]"); ins.nth(0).fill(D(10)); ins.nth(1).fill(D(5)); time.sleep(0.3)
    chk("3q from>to rejected: alert shown, apply disabled", sh.locator("[role=alert]").count() == 1 and sh.locator("button:has-text('ดูนัดในช่วงนี้')").is_disabled(), sh.locator("[role=alert]").all_inner_texts())
    ins.nth(0).fill(D(30)); ins.nth(1).fill(D(70)); time.sleep(0.2); sh.locator("button:has-text('ดูนัดในช่วงนี้')").click(); settle(pg)
    chk("3r custom range (30..70 days) set", evt(pg) == expect(frm=D(30), to=D(70)) and pg.evaluate("document.activeElement?.textContent") == "กำหนดเอง", {"got": evt(pg), "exp": expect(frm=D(30), to=D(70)), "sum": summary(pg)})
    # preset in sheet
    cust.click(); time.sleep(0.3); sh.locator("button:has-text('7 วัน')").click(); sh.locator("button:has-text('ดูนัดในช่วงนี้')").click(); settle(pg)
    chk("3s preset 7 วัน -> today..+6", evt(pg) == expect(frm=D(0), to=D(6)), {"got": evt(pg), "exp": expect(frm=D(0), to=D(6))})
    cust.click(); time.sleep(0.3)
    chk("3t (r2) no 'ทั้งหมด' preset in sheet", sh.locator("[aria-label='ช่วงที่ใช้บ่อย'] button:has-text('ทั้งหมด')").count() == 0); pg.keyboard.press("Escape"); time.sleep(0.2)
    # sheet closes
    cust.click(); time.sleep(0.3); pg.keyboard.press("Escape"); time.sleep(0.3)
    chk("3u sheet Escape closes + focus to กำหนดเอง chip", sh.count() == 0 and pg.evaluate("document.activeElement?.textContent") == "กำหนดเอง")
    cust.click(); time.sleep(0.3); pg.mouse.click(195, 60); time.sleep(0.3)
    chk("3v sheet scrim tap closes", sh.count() == 0)
    # empty state
    cust.click(); time.sleep(0.3); ins.nth(0).fill(D(300)); ins.nth(1).fill(D(310)); sh.locator("button:has-text('ดูนัดในช่วงนี้')").click(); settle(pg)
    emp = card(pg).locator("a:has-text('เพิ่มนัด')")
    chk("3w empty state 'ไม่มีนัดในช่วงนี้' + 'เพิ่มนัด' link -> /calendar#cal-form", card(pg).locator("text=ไม่มีนัดในช่วงนี้").count() >= 1 and emp.count() == 1 and emp.get_attribute("href") == "/calendar/new", summary(pg))
    card(pg).screenshot(path=f"{SHOT}/p4-agenda-empty-mobile.png")
    # click a row navigates properly
    pick("ทั้งหมดที่กำลังมา"); card(pg).locator("a", has_text="QAE-f05").click(); pg.wait_for_url(re.compile("/calendar")); pg.wait_for_load_state("networkidle"); time.sleep(0.5)
    f5 = next(e for e in EV if e[0] == "QAE-f05")
    chk("3x row click -> calendar month+day with event listed", qs(pg).get("d") == [D(f5[1])] and qs(pg).get("m") == [D(f5[1])[:7]] and pg.locator("li:has-text('QAE-f05')").count() == 1, pg.url)
    # B's view (B's birthday hidden for both; A's birthday seen by B)
    pg = bm; pg.goto(f"{BASE}/agenda"); pg.wait_for_load_state("networkidle"); time.sleep(2.5); fixm(pg)
    chip(pg, "6 เดือน").click(); settle(pg); bb = bds(pg)
    chk("3y B sees A's birthday (not '(ฉัน)'), never B's own hidden one", len(bb) == 1 and f"วันเกิด {NA}" in bb[0] and "(ฉัน)" not in bb[0] and NB not in bb[0], bb)
    # A with B's date explicitly: ensure no pin on B date for A
    pg = a_m; pg.goto(f"{BASE}/agenda"); pg.wait_for_load_state("networkidle"); time.sleep(2.5); fixm(pg); chip(pg, "3 เดือน").click(); settle(pg)
    chk("3z A never sees B's hidden birthday (3 เดือน includes +10d)", NB not in " ".join(bds(pg)), bds(pg))
    # desktop
    pg = ad; pg.goto(f"{BASE}/agenda"); pg.wait_for_load_state("networkidle"); time.sleep(3.0)
    pg.keyboard.press("Escape"); time.sleep(0.3)
    card(pg).scroll_into_view_if_needed(); time.sleep(0.3); card(pg).screenshot(path=f"{SHOT}/p4-agenda-card-desktop.png"); pg.screenshot(path=f"{SHOT}/p4-agenda-desktop-full.png")
    chk("3aa desktop: card renders 20 rows first", len(evt(pg)) == 20)
    cust = chip(pg, "กำหนดเอง"); cust.click(); time.sleep(0.4); sh = pg.locator("[role=dialog][aria-modal=true]:has(h3:has-text('เลือกช่วงวันที่'))"); bx = sh.bounding_box(); cb = cust.bounding_box()
    chk("3ab desktop range panel is popover under chips (not full-width sheet)", sh.count() == 1 and bx["width"] < 400 and bx["y"] > cb["y"] and bx["y"] + bx["height"] < 800, {"pop": bx, "chip": cb})
    pg.screenshot(path=f"{SHOT}/p4-agenda-range-popover-desktop.png"); pg.keyboard.press("Escape"); time.sleep(0.2)
    # keyboard arrows on chips
    chip(pg, "ทั้งหมดที่กำลังมา").focus(); pg.keyboard.press("ArrowRight"); time.sleep(0.1)
    chk("3ac chip arrow-key roving focus", pg.evaluate("document.activeElement?.textContent") == "เดือนนี้")
    # isolation: C dashboard
    pg = cp; pg.goto(f"{BASE}/agenda"); pg.wait_for_load_state("networkidle"); time.sleep(2.5)
    ct = evt(pg); chk("3ad couple C dashboard shows only its own event", ct == ["COUPLE-C-ONLY"] and not bds(pg), ct)
    chip(pg, "ที่ผ่านมา").click(); settle(pg); chk("3ae couple C past filter: none of A's", not [t for t in evt(pg)], evt(pg))
    # crafted server action replay from C using A's captured request
    cap = {}
    ap_ = ad
    def on_req(r):
        if r.method == "POST" and ("next-action" in {k.lower() for k in r.headers} or "x-rsc-action" in {k.lower() for k in r.headers}) and "from" in (r.post_data or ""):
            cap.update(url=r.url, headers=dict(r.headers), body=r.post_data)
    ap_.on("request", on_req); chip(ap_, "3 เดือน").click(); settle(ap_); ap_.remove_listener("request", on_req)
    chk("3af captured server action request", bool(cap), {k: (str(v)[:200]) for k, v in cap.items()})
    if cap:
        hdrs = {k: v for k, v in cap["headers"].items() if k.lower() in ("next-action", "x-rsc-action", "content-type", "accept", "x-rsc", "rsc", "next-router-state-tree")}
        def replay(bodystr):
            return cp.evaluate("async ([u,h,b]) => { const r = await fetch(u,{method:'POST',headers:h,body:b,credentials:'same-origin'}); return {s:r.status,t:(await r.text()).slice(0,4000)} }", [cap["url"], hdrs, bodystr])
        r1 = replay(json.dumps([{"from": "1900-01-01", "order": "asc", "limit": 50}]))
        r2 = replay(json.dumps([{"to": "2999-12-31", "order": "desc", "limit": 50}]))
        r3 = replay(json.dumps([{"from": "1900-01-01", "order": "asc", "limit": 50, "coupleId": "x"}]))
        for nm, r_ in (("1", r1), ("2", r2), ("3", r3)):
            chk(f"3ag crafted replay {nm} as C: 2xx, returns C's event only, none of A/B's titles/birthday", r_["s"] < 300 and "COUPLE-C-ONLY" in r_["t"] and "QAE-" not in r_["t"] and NA not in r_["t"], {"s": r_["s"], "t": r_["t"][:260]})
        bad_r = replay(json.dumps([{"from": "2026-13-45", "order": "asc"}]))
        chk("3ah invalid params -> graceful error (no 5xx)", bad_r["s"] < 500, bad_r)
    # unauth replay
    if cap:
        nx = b.new_context(); npg = nx.new_page(); npg.goto(f"{BASE}/login")
        ru = npg.evaluate("async ([u,h,b]) => { const r = await fetch(u,{method:'POST',headers:h,body:b}); return {s:r.status,t:(await r.text()).slice(0,300)} }", [cap["url"], hdrs, json.dumps([{"from": "1900-01-01", "order": "asc"}])])
        chk("3ai unauthenticated replay leaks no events", "QAE-" not in ru["t"] and "COUPLE-C" not in ru["t"], {"s": ru["s"], "t": ru["t"][:160]}); nx.close()

    # =============== 4 Select across pages
    print("== 4 select everywhere", flush=True)
    pg = a_m
    ovf = {}
    for pth in ("/calendar", "/lists", "/plans", "/notes/new", "/settings", "/room"):
        pg.goto(f"{BASE}{pth}"); pg.wait_for_load_state("networkidle"); time.sleep(0.5); ovf[pth] = pg.evaluate("[document.documentElement.scrollWidth, innerWidth]")
    chk("4-OVF no horizontal overflow on other mobile pages (390px)", all(v[0] <= 391 for v in ovf.values()), ovf)
    # lists: kind
    # ชนิดรายการเป็น radio ในหน้า /lists/new (เดิมเป็น select)
    pg.goto(f"{BASE}/lists/new"); pg.wait_for_load_state("networkidle"); time.sleep(0.6)
    ko = pg.locator("label:has(input[name=kind])"); kn = [o.inner_text().strip() for o in ko.all()]
    kicons = [o.locator("svg").count() for o in ko.all()]
    # ชนิดเป็น radio + ไอคอน (ไม่มีไอคอนติ๊กถูกแล้ว จึงเช็กไอคอนอย่างน้อย 1)
    chk("4a lists kind select: 5 kinds each with icon (+check)", len(kn) == 5 and all(k >= 1 for k in kicons) and "ของต้องซื้อ" in kn, (kn, kicons))
    pg.screenshot(path=f"{SHOT}/p4-lists-kind-select-mobile.png")
    pg.locator("label:has(input[name=kind])", has_text="ของต้องซื้อ").click(); time.sleep(0.2)
    pg.fill("input[name=name]", "QA-shop-list"); pg.click("button:has-text('สร้างรายการ')"); pg.wait_for_url(re.compile("/lists/")); pg.wait_for_load_state("networkidle")
    chk("4b list created with chosen kind (shopping)", (sql("select kind from lists where name='QA-shop-list'") or [{}])[0].get("kind") == "shopping")
    list_url = pg.url
    # assignee
    at = pg.locator("button[aria-label='ใครทำ']"); at.click(); time.sleep(0.4)
    an = [o.inner_text().strip() for o in pg.locator("[role=option]").all()]
    opt(pg, NB).click(); time.sleep(0.2); pg.fill("input[name=text]", "QA-assigned-item"); pg.click("button:has-text('เพิ่ม')"); pg.wait_for_load_state("networkidle"); time.sleep(0.6)
    r = sql("select assignee_id from list_items where text='QA-assigned-item' order by created_at desc limit 1"); bid = sql("select id from users where email=?", (EB,))[0]["id"]
    chk("4c lists/[id] assignee select works (options: none + both members; stored B)", len(an) == 3 and r and r[0]["assignee_id"] == bid, {"opts": an, "row": r})
    # plans: สร้างที่ /plans/new แล้วเปิดแผนที่ /plans?p=<id> · สถานะเป็นปุ่ม name=status (ไม่ใช่ select)
    pg.goto(f"{BASE}/plans/new"); pg.wait_for_load_state("networkidle"); pg.fill("#title", "QA-plan-1"); pg.fill("#milestones", "ก\nข"); pg.click("button:has-text('สร้างแผน')"); pg.wait_for_load_state("networkidle"); time.sleep(0.8)
    pid = (sql("select id from plans where title='QA-plan-1'") or [{}])[0].get("id")
    pg.goto(f"{BASE}/plans?p={pid}"); pg.wait_for_load_state("networkidle"); time.sleep(0.5)
    sb = pg.locator("button[name=status]"); tb = sb.first.bounding_box()
    po = sb; chk("4d plans status buttons: 4 options (name=status)", po.count() == 4 and all(o.inner_text().strip() for o in po.all()), {"n": po.count(), "h": tb["height"]})
    pg.screenshot(path=f"{SHOT}/p4-plans-status-select-mobile.png")
    pg.locator("button[name=status][value=doing]").click(); pg.wait_for_load_state("networkidle"); time.sleep(0.8)
    chk("4e plans status button submits chosen status (doing)", (sql("select status from plans where title='QA-plan-1'") or [{}])[0].get("status") == "doing" and pg.locator("button[name=status][value=doing]").get_attribute("aria-pressed") == "true", sql("select status from plans where title='QA-plan-1'"))
    # notes visibility: radio (label คลิก) แทน select
    pg.goto(f"{BASE}/notes/new"); pg.wait_for_load_state("networkidle"); time.sleep(0.5)
    vo = [o.inner_text().replace("\n", " ") for o in pg.locator("label:has(input[name=visibility])").all()]
    pg.locator("label:has(input[name=visibility][value=private])").click(); pg.fill("input[name=title]", "QA-priv-note"); pg.click("button:has-text('บันทึก')"); pg.wait_for_load_state("networkidle"); time.sleep(0.8)
    chk("4f notes visibility private saved", len(vo) == 2 and (sql("select visibility from notes where title='QA-priv-note' order by created_at desc limit 1") or [{}])[0].get("visibility") == "private", {"opts": vo, "url": pg.url})
    nid = sql("select id from notes where title='QA-priv-note' order by created_at desc limit 1")[0]["id"]
    pg.goto(f"{BASE}/notes/{nid}"); pg.wait_for_load_state("networkidle"); time.sleep(0.4)
    lab = pg.locator("input[name=visibility]:checked").first.evaluate("e => e.closest('label').innerText").strip()
    pg.locator("label:has(input[name=visibility][value=shared])").click(); pg.click("button:has-text('บันทึก')"); pg.wait_for_load_state("networkidle"); time.sleep(0.8)
    chk("4g edit shows saved value then switching to shared saves", "เห็นแค่เรา" in lab and (sql("select visibility from notes where id=?", (nid,)) or [{}])[0].get("visibility") == "shared", lab)
    # settings reminderTime: radio ใน /settings/notify
    pg.goto(f"{BASE}/settings/notify"); pg.wait_for_load_state("networkidle"); time.sleep(0.5)
    rl = pg.locator("label:has(input[name=reminderTime])"); times = [o.inner_text().strip() for o in rl.all()]
    cur = pg.locator("input[name=reminderTime]:checked").first.get_attribute("value")
    newt = next(t for t in times if t != cur); pg.locator("label:has(input[name=reminderTime])", has_text=newt).first.click(); time.sleep(0.2)
    pg.click("button:has-text('บันทึกการตั้งค่า')"); pg.wait_for_load_state("networkidle"); time.sleep(0.8)
    pg.goto(f"{BASE}/settings/notify"); pg.wait_for_load_state("networkidle")
    chk("4h settings reminderTime saves (persists on reload)", pg.locator("input[name=reminderTime]:checked").first.get_attribute("value") == newt and (sql("select checkin_reminder_time t from users where email=?", (EA,)) or [{}])[0].get("t") == newt, {"cur": cur, "new": newt, "opts": times})

    # keyboard (desktop): ชนิดรายการเป็น radio แล้ว จึงทดสอบแป้นพิมพ์ของ Select ที่ตัวเลือกเตือนล่วงหน้าใน /calendar/new
    print("   keyboard", flush=True)
    pg = ad; pg.goto(f"{BASE}/calendar/new?d={D(20)}"); pg.wait_for_load_state("networkidle"); time.sleep(0.8)
    kt = pg.locator("#remindBeforeSelect")
    kt.focus()
    chk("4i focus lands on reminder select trigger", pg.evaluate("document.activeElement?.id") == "remindBeforeSelect")
    def exp(): return kt.get_attribute("aria-expanded")
    pg.keyboard.press("Enter"); time.sleep(0.2); e1 = exp(); pg.keyboard.press("Escape"); time.sleep(0.2); e2 = exp(); f_ok = pg.evaluate("document.activeElement?.id") == "remindBeforeSelect"
    pg.keyboard.press("Space"); time.sleep(0.2); e3 = exp(); pg.keyboard.press("Escape"); time.sleep(0.2)
    pg.keyboard.press("ArrowDown"); time.sleep(0.2); e4 = exp()
    chk("4j Enter/Space/ArrowDown open; Escape closes with focus kept on trigger", (e1, e2, e3, e4) == ("true", "false", "true", "true") and f_ok, (e1, e2, e3, e4, f_ok))
    act0 = kt.get_attribute("aria-activedescendant"); pg.keyboard.press("ArrowDown"); time.sleep(0.1); act1 = kt.get_attribute("aria-activedescendant"); pg.keyboard.press("ArrowDown"); pg.keyboard.press("ArrowUp"); time.sleep(0.1); act2 = kt.get_attribute("aria-activedescendant")
    chk("4k arrows move active option", act0 and act1 and act0 != act1 and act2 == act1, (act0, act1, act2))
    pg.keyboard.press("Enter"); time.sleep(0.3)
    sel_now = kt.inner_text().strip()
    chk("4l Enter selects active + closes; trigger label updated", exp() == "false" and sel_now != "" and "วันก่อน" in sel_now or "ก่อน" in sel_now or "ไม่เตือน" in sel_now, sel_now)
    cdp_k = pg.context.new_cdp_session(pg)
    def act_txt(): 
        a_ = kt.get_attribute("aria-activedescendant"); return pg.locator(f"#{a_}").inner_text().strip() if a_ else None
    pg.keyboard.press("ArrowDown"); time.sleep(0.15); pg.keyboard.press("3"); time.sleep(0.2); ta_en = act_txt()
    time.sleep(0.8)  # let the 600ms type-ahead buffer reset
    kt.evaluate("e => e.dispatchEvent(new KeyboardEvent('keydown', {key: 'ไ', bubbles: true, cancelable: true}))"); time.sleep(0.25); ta_th = act_txt()
    chk("4m type-ahead: '3' -> '3 วันก่อน' active; Thai 'ไ' key -> 'ไม่เตือนล่วงหน้า' active", (ta_en or "").startswith("3 วันก่อน") and (ta_th or "").startswith("ไม่เตือน"), (ta_en, ta_th))
    pg.keyboard.press("Enter"); time.sleep(0.2)
    pg.keyboard.press("ArrowDown"); time.sleep(0.15); pg.keyboard.press("Home"); pg.keyboard.press("End"); time.sleep(0.1); end_ = pg.locator(f"#{kt.get_attribute('aria-activedescendant')}").inner_text().strip(); pg.keyboard.press("Tab"); time.sleep(0.2)
    chk("4n End jumps to last ('กำหนดเอง'); Tab closes list", end_.startswith("กำหนดเอง") and exp() == "false", end_)
    # popover geometry desktop
    kt.scroll_into_view_if_needed(); kt.click(); time.sleep(0.4)
    pop = pg.locator("[role=listbox]").locator("xpath=ancestor::div[contains(@class,'fixed')][1]"); pb = pop.bounding_box(); tbb = kt.bounding_box()
    chk("4o desktop: popover fully inside viewport and aligned to trigger", pb["x"] >= 0 and pb["y"] >= 0 and pb["x"] + pb["width"] <= 1280 and pb["y"] + pb["height"] <= 800 and abs(pb["x"] - tbb["x"]) < 60, {"pop": pb, "trig": tbb})
    pg.screenshot(path=f"{SHOT}/p4-lists-kind-popover-desktop.png"); pg.keyboard.press("Escape")
    # reminder select desktop + flip near bottom
    pg.goto(f"{BASE}/calendar/new?d={D(1)}"); pg.wait_for_load_state("networkidle"); time.sleep(0.8)
    rtr = pg.locator("#remindBeforeSelect"); rtr.scroll_into_view_if_needed(); pg.evaluate("document.querySelector('#remindBeforeSelect').scrollIntoView({block:'end'})"); pg.evaluate("window.scrollBy(0, 0)")
    pg.evaluate("() => { const r = document.querySelector('#remindBeforeSelect').getBoundingClientRect(); window.scrollBy(0, r.top - 640) }"); time.sleep(0.3)
    tbb = rtr.bounding_box(); rtr.click(); time.sleep(0.5)
    pop = pg.locator("[role=listbox]").locator("xpath=ancestor::div[contains(@class,'fixed')][1]"); pb = pop.bounding_box()
    chk("4p desktop reminder popover: flips above when trigger near bottom, within viewport", pb["y"] + pb["height"] <= tbb["y"] + 1 and pb["y"] >= 0, {"pop": pb, "trig": tbb})
    pg.screenshot(path=f"{SHOT}/p4-reminder-select-open-desktop.png"); pg.keyboard.press("Escape")
    # popover not clipped when trigger at top: normal
    pg.evaluate("window.scrollTo(0,0)");
    # mobile scrim tap
    pg = a_m; pg.goto(f"{BASE}/calendar/new?d={D(20)}"); pg.wait_for_load_state("networkidle"); time.sleep(0.6); pg.locator("#remindBeforeSelect").click(); time.sleep(0.4); pg.mouse.click(195, 40); time.sleep(0.3)
    chk("4q mobile scrim tap closes sheet (trigger focused)", pg.locator("[role=listbox]").count() == 0 and pg.locator("#remindBeforeSelect").get_attribute("aria-expanded") == "false")
    # pet speech bubble vs select Escape: the bubble only renders in the room (/dashboard, /room) where no Select lives -> test the guard itself
    pg = ad; pg.goto(f"{BASE}/calendar/new?d={D(20)}"); pg.wait_for_load_state("networkidle"); time.sleep(1.0)
    pg.evaluate("() => { window.__esc = []; window.addEventListener('keydown', e => { if (e.key === 'Escape') window.__esc.push(e.defaultPrevented) }) }")
    pg.locator("#remindBeforeSelect").click(); time.sleep(0.3); pg.keyboard.press("Escape"); time.sleep(0.3)
    open_esc = pg.evaluate("window.__esc"); closed1 = pg.locator("[role=listbox]").count() == 0
    pg.keyboard.press("Escape"); time.sleep(0.2); plain_esc = pg.evaluate("window.__esc")
    chk("4r Escape with select open: closes only the select and window-level handlers (pet bubble) see it defaultPrevented/stopped; with select closed Escape passes through (bubble can't be on these pages: NOT tested with a real bubble)", closed1 and all(open_esc) and plain_esc[len(open_esc):] == [False], {"open": open_esc, "after": plain_esc})

    # midnight theme
    print("   midnight", flush=True)
    pg = a_m; pg.goto(f"{BASE}/settings/look"); pg.wait_for_load_state("networkidle"); pg.locator("button[name=theme][value=midnight]").click(); pg.wait_for_load_state("networkidle"); time.sleep(1.0)
    # สถานะแผนเป็นปุ่มแล้ว ไม่มี Select → ใช้ตัวเลือกเตือนล่วงหน้า (Select เดียวกัน) ใน /calendar/new
    pg.goto(f"{BASE}/calendar/new?d={D(20)}"); pg.wait_for_load_state("networkidle"); time.sleep(0.6)
    st = pg.locator("#remindBeforeSelect"); st.click(); time.sleep(0.5)
    def lum(c):
        n = [float(x) for x in re.findall(r"[\d.]+", c)[:3]]; return (0.2126 * n[0] + 0.7152 * n[1] + 0.0722 * n[2]) / 255
    bgs = pg.evaluate("() => { const s = document.querySelector('[role=listbox]').closest('.fixed.z-\\\\[60\\\\]'); return {panel: getComputedStyle(s).backgroundColor, page: getComputedStyle(document.body).backgroundColor, text: getComputedStyle(s).color} }")
    chk("4s midnight: select sheet bg dark (not white), light text", lum(bgs["panel"]) < 0.25 and lum(bgs["text"]) > 0.6, bgs)
    pg.screenshot(path=f"{SHOT}/p4-plans-status-select-midnight.png"); pg.keyboard.press("Escape")
    pd = ad; pd.goto(f"{BASE}/calendar/new?d={D(20)}"); pd.wait_for_load_state("networkidle"); time.sleep(0.6); pd.locator("#remindBeforeSelect").click(); time.sleep(0.5)
    bgs2 = pd.evaluate("() => { const s = document.querySelector('[role=listbox]').closest('.fixed.z-\\\\[60\\\\]'); return {panel: getComputedStyle(s).backgroundColor, text: getComputedStyle(s).color} }")
    chk("4t midnight desktop popover dark", lum(bgs2["panel"]) < 0.25, bgs2); pd.screenshot(path=f"{SHOT}/p4-plans-status-popover-midnight-desktop.png"); pd.keyboard.press("Escape")
    # picker/agenda in midnight
    pg.goto(f"{BASE}/calendar"); pg.wait_for_load_state("networkidle"); time.sleep(0.6); pg.locator("#cal button[aria-haspopup=dialog]").click(); time.sleep(0.4)
    pb_ = pg.evaluate("getComputedStyle(document.querySelector('[role=dialog]')).backgroundColor")
    chk("4u midnight: calendar picker sheet dark", lum(pb_) < 0.25, pb_); pg.screenshot(path=f"{SHOT}/p4-calendar-picker-midnight-mobile.png"); pg.keyboard.press("Escape")
    pg.goto(f"{BASE}/agenda"); pg.wait_for_load_state("networkidle"); time.sleep(3.0); fixm(pg); card(pg).scroll_into_view_if_needed(); card(pg).screenshot(path=f"{SHOT}/p4-agenda-card-midnight-mobile.png")
    # restore theme
    pg.goto(f"{BASE}/settings/look"); pg.locator("button[name=theme][value=rose]").click(); pg.wait_for_load_state("networkidle")

    cw = b.new_context(viewport={"width": 768, "height": 1000}, locale="th-TH", timezone_id="Asia/Bangkok"); w7 = cw.new_page(); hook(w7, "W768")
    w7.goto(f"{BASE}/login"); w7.fill("#email", EA); w7.fill("#password", PW); w7.click("button[type=submit]"); w7.wait_for_url(lambda u: "/login" not in u); w7.goto(f"{BASE}/dashboard"); w7.wait_for_load_state("networkidle"); time.sleep(2.5)
    chk("3-OVF768 dashboard at 768px (md 2-col grid) has no horizontal overflow", w7.evaluate("document.documentElement.scrollWidth") <= 769, w7.evaluate("[document.documentElement.scrollWidth, innerWidth]")); w7.screenshot(path=f"{SHOT}/p4-dashboard-768.png", full_page=True); cw.close()
    # =============== 5 console / 5xx
    print("== 5 console", flush=True)
    noise = [e for e in errors if not re.search(r"favicon|Failed to load resource: the server responded with a status of (401|404)|preload", e, re.I)]
    pre = sorted({e[:140] for e in errors if "preload" in e.lower()}); print("known preload-only warnings:", len(pre), pre[:2])
    chk("5a no console errors / warnings / pageerrors (hydration included)", not noise, noise[:12])
    chk("5b no 5xx responses", not bad, bad[:8])
    b.close()

print("\n==== SUMMARY ====")
fails = [r for r in res if not r[1]]
print(f"{len(res) - len(fails)}/{len(res)} passed")
for n, _, ev in fails: print("FAIL", n, "|", str(ev)[:400])
