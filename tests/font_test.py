"""QA font-size setting. vite preview :4177 of a QA copy (/tmp/qa-font).  python3 font_test.py"""
import re, sys, time
from playwright.sync_api import sync_playwright
BASE = "http://localhost:4177"; SHOT = "/home/claude/p3-assets/qa"; stamp = str(int(time.time())); PW = "password123"
res = []
def chk(name, ok, ev=""):
    res.append(bool(ok)); print("PASS" if ok else "FAIL", name, "|", str(ev)[:600], flush=True)
PAGES = ["dashboard", "calendar", "lists", "plans", "notes", "settings", "room", "agenda"]
OVER = """() => { const vw = innerWidth; const out = [];
 for (const el of document.querySelectorAll('body *')) {
  const r = el.getBoundingClientRect(); if (!r.width || getComputedStyle(el).visibility === 'hidden') continue;
  if (r.right > vw + 1 && !el.closest('[aria-hidden=true],.sr-only,[class*=overflow-x]')) out.push(el.tagName + '.' + String(el.className).slice(0, 60) + ' r=' + Math.round(r.right));
 } return out.slice(0, 8); }"""
CLIP = """() => [...document.querySelectorAll('button,a,[role=radio]')].filter(e => e.getClientRects().length && !/truncate|line-clamp|sr-only/.test(e.className) && getComputedStyle(e).overflow !== 'visible' && (e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1)).map(e => e.tagName + ':' + e.textContent.trim().slice(0, 30)).slice(0, 8)"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", headless=True, args=["--no-sandbox"])
    cx = b.new_context(viewport={"width": 390, "height": 844}, locale="th-TH", timezone_id="Asia/Bangkok", is_mobile=True, has_touch=True)
    pg = cx.new_page(); errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(f"{BASE}/signup"); pg.fill("#name", "Aom"); pg.fill("#email", f"f{stamp}@test.dev"); pg.fill("#password", PW); pg.click("button[type=submit]"); pg.wait_for_url(re.compile("/onboarding"))
    pg.fill("#name", "Font QA คู่ที่ชื่อยาวมากๆๆๆๆๆๆ"); pg.locator("form").first.locator("button[type=submit]").click(); pg.wait_for_url(re.compile("/dashboard|/calendar"))
    pg.goto(f"{BASE}/calendar/new"); pg.wait_for_load_state("networkidle")
    pg.fill("#title", "นัดหมายที่มีชื่อยาวมากมากมากมากมาก"); 
    with pg.expect_response(lambda r: r.request.method == "POST", timeout=20000): pg.click("button:has-text('จดลงปฏิทิน')")
    pg.wait_for_load_state("networkidle")

    # SSR without cookie: no style
    r = cx.request.get(f"{BASE}/settings"); h = r.text(); m = re.search(r"<html[^>]*>", h)
    chk("md SSR: data-font=md, no inline font-size", m and 'data-font="md"' in m.group(0) and "font-size" not in m.group(0), m and m.group(0))
    # picker
    pg.goto(f"{BASE}/settings/look"); pg.wait_for_load_state("networkidle")
    grp = pg.locator("[role=radiogroup][aria-label='ขนาดตัวอักษร']")
    chk("picker 4 radios, md checked", grp.locator("[role=radio]").count() == 4 and grp.locator("[aria-checked=true]").inner_text().find("ปกติ") >= 0)
    hts = grp.locator("[role=radio]").evaluate_all("els => els.map(e => e.getBoundingClientRect().height)")
    chk("radios >= 44px", all(x >= 44 for x in hts), hts)
    nav = []; pg.on("framenavigated", lambda f: nav.append(f.url))
    pg.locator("[role=radio]:has-text('ใหญ่'):not(:has-text('มาก'))").click()
    chk("lg live preview 112.5% (18px)", pg.evaluate("getComputedStyle(document.documentElement).fontSize") == "18px")
    grp.locator("[aria-checked=true]").focus(); pg.keyboard.press("ArrowRight")
    chk("ArrowRight -> xl checked + 20px", "ใหญ่มาก" in grp.locator("[aria-checked=true]").inner_text() and pg.evaluate("getComputedStyle(document.documentElement).fontSize") == "20px" and pg.evaluate("document.documentElement.dataset.font") == "xl")
    pg.keyboard.press("ArrowRight"); chk("wraps to sm (14.4px)", pg.evaluate("getComputedStyle(document.documentElement).fontSize") == "14.4px")
    pg.keyboard.press("ArrowLeft"); chk("ArrowLeft wraps back to xl", pg.evaluate("document.documentElement.dataset.font") == "xl")
    ck = {c["name"]: c for c in cx.cookies()}.get("duo_font")
    chk("cookie duo_font=xl Path=/ Lax, ~1y", ck and ck["value"] == "xl" and ck["path"] == "/" and ck["sameSite"] == "Lax" and ck["expires"] - time.time() > 31000000, ck)
    chk("no navigation happened", not nav, nav)
    pg.screenshot(path=f"{SHOT}/font-settings-picker-xl.png")
    r = cx.request.get(f"{BASE}/dashboard"); m = re.search(r"<html[^>]*>", r.text())
    chk("xl SSR html has style font-size:125% + data-font", m and "font-size:125%" in m.group(0).replace(" ", "") and 'data-font="xl"' in m.group(0), m and m.group(0))
    pg.reload(); pg.wait_for_load_state("networkidle")
    chk("reload keeps xl + picker shows xl", pg.evaluate("getComputedStyle(document.documentElement).fontSize") == "20px" and "ใหญ่มาก" in pg.locator("[role=radio][aria-checked=true]").inner_text())
    # corrupt cookie -> md
    cx.add_cookies([{"name": "duo_font", "value": "zzz", "url": BASE}]); r = cx.request.get(f"{BASE}/dashboard")
    chk("invalid cookie -> md", 'data-font="md"' in re.search(r"<html[^>]*>", r.text()).group(0))
    cx.add_cookies([{"name": "duo_font", "value": "xl", "url": BASE}])

    for name in PAGES:
        pg.goto(f"{BASE}/{name}"); pg.wait_for_load_state("networkidle"); pg.wait_for_timeout(1500)
        sw = pg.evaluate("document.documentElement.scrollWidth"); ov = pg.evaluate(OVER); cl = pg.evaluate(CLIP)
        chk(f"xl {name}: scrollWidth<=390 ({sw}), no right-overflow, no clipped buttons", sw <= 390 and not ov and not cl, {"sw": sw, "over": ov, "clip": cl})
        if sw > 390: print(pg.evaluate("() => [...document.querySelectorAll('*')].filter(e => e.getBoundingClientRect().right > 390.5).map(e => e.tagName + '.' + String(e.className).slice(0,80) + ' r=' + Math.round(e.getBoundingClientRect().right) + ' pos=' + getComputedStyle(e).position).slice(0,10)"))
        pg.screenshot(path=f"{SHOT}/font-{name}-xl.png", full_page=(name not in ("room", "dashboard")))
    # pet corner vs content padding
    pg.goto(f"{BASE}/lists"); pg.wait_for_load_state("networkidle")
    g = pg.evaluate("""() => { const c = document.querySelector('a[href*=room][class*=fixed], button[class*=fixed]'); const m = document.querySelector('main'); const n = document.querySelector('nav'); return {corner: c && c.getBoundingClientRect().toJSON(), mainPb: getComputedStyle(m).paddingBottom, mainBottom: m.getBoundingClientRect().bottom, scrollH: document.documentElement.scrollHeight}; }""")
    chk("pet corner grows (info)", True, g)
    print("pageerrors:", errs)
    b.close()
print("ALL PASS" if all(res) else f"{res.count(False)} FAIL")
