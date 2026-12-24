"""QA P4 round 3 (/agenda page + mobile preview). vite preview :4176 of a fresh QA copy (/tmp/qa-p4r3).  python3 p4_r3_test.py [qa_dir]"""
import glob, re, sqlite3, sys, time, urllib.parse
from datetime import date, datetime, timedelta, timezone
from playwright.sync_api import sync_playwright

BASE = "http://localhost:4176"; SHOT = "/home/claude/p3-assets/qa"; ROOT = sys.argv[1] if len(sys.argv) > 1 else "/tmp/qa-p4r3"
BKK = timezone(timedelta(hours=7)); stamp = str(int(time.time())); PW = "password123"
res = []; errors = []; bad = []
def chk(name, ok, ev=""):
    res.append((name, bool(ok), ev)); print("PASS" if ok else "FAIL", name, "|", str(ev)[:500], flush=True)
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
PUMP = []; _sleep = time.sleep
time.sleep = lambda sec: PUMP[0].wait_for_timeout(int(sec * 1000)) if PUMP else _sleep(sec)
def path_of(pg): return urllib.parse.urlparse(pg.url).path
def qs(pg): return urllib.parse.parse_qs(urllib.parse.urlparse(pg.url).query)
TODAY = datetime.now(BKK).date()
def D(off): return (TODAY + timedelta(days=off)).isoformat()
def add_months(d, n):
    import calendar as _c
    t = d.month - 1 + n; y = d.year + t // 12; m = t % 12 + 1
    return date(y, m, min(d.day, _c.monthrange(y, m)[1]))
EV = [(f"R3-past{i}", off, None) for i, off in enumerate([-3, -10, -20, -35, -50, -65])] + [("R3-multi", -1, 1)] + [(f"R3-f{i:02d}", i + 1, None) for i in range(44)]
def expect(frm=None, to=None, order="asc", ended_before=None):
    out = []
    for t, s0, e0 in EV:
        s, en = D(s0), D(e0 if e0 is not None else s0)
        if to and s > to: continue
        if frm and en < frm: continue
        if ended_before and en >= ended_before: continue
        out.append((s, t))
    out.sort(reverse=(order == "desc")); return [t for _, t in out]
def sql_exec(q, args=()):
    f = [x for x in glob.glob(f"{ROOT}/.cloudflare/state/v3/d1/**/*.sqlite", recursive=True) if "metadata" not in x][0]
    c = sqlite3.connect(f, timeout=5)
    try: c.execute(q, args); c.commit()
    finally: c.close()
def sql(q, args=()):
    f = [x for x in glob.glob(f"{ROOT}/.cloudflare/state/v3/d1/**/*.sqlite", recursive=True) if "metadata" not in x][0]
    c = sqlite3.connect(f, timeout=5); c.row_factory = sqlite3.Row
    try: return [dict(r) for r in c.execute(q, args).fetchall()]
    finally: c.close()
EA = f"qa{stamp}@test.dev"; EB = f"qb{stamp}@test.dev"
import json as _j
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", headless=True, args=["--no-sandbox"])
    MOB = dict(viewport={"width": 390, "height": 844}, locale="th-TH", timezone_id="Asia/Bangkok", is_mobile=True, has_touch=True)
    DESK = dict(viewport={"width": 1280, "height": 800}, locale="th-TH", timezone_id="Asia/Bangkok")
    def signup(name, email, tag):
        cx = b.new_context(**MOB); pg = cx.new_page(); hook(pg, tag)
        pg.goto(f"{BASE}/signup"); pg.fill("#name", name); pg.fill("#email", email); pg.fill("#password", PW); pg.click("button[type=submit]"); pg.wait_for_url(re.compile("/onboarding")); return cx, pg
    def login(email, kind, tag):
        cx = b.new_context(**(MOB if kind == "m" else DESK)); pg = cx.new_page(); hook(pg, tag)
        pg.goto(f"{BASE}/login"); pg.fill("#email", email); pg.fill("#password", PW); pg.click("button[type=submit]"); pg.wait_for_url(lambda u: "/login" not in u, timeout=20000); pg.wait_for_load_state("networkidle"); return cx, pg
    print("== setup", flush=True)
    Ax, a = signup("Aom", EA, "A"); PUMP.append(a)
    a.fill("#name", "R3 QA"); a.fill("#anniversary", "2023-02-14"); a.locator("form").first.locator("button[type=submit]").click(); a.wait_for_url(re.compile("/dashboard|/calendar"))
    a.goto(f"{BASE}/settings/profile"); a.wait_for_load_state("networkidle"); a.fill("#birthday", f"1995-{D(5)[5:]}")
    if not a.locator("input[name=showBirthday]").is_checked(): a.locator("input[name=showBirthday]").check()
    a.locator("form:has(#birthday) button[type=submit]").click(); a.wait_for_load_state("networkidle"); time.sleep(0.4)
    for t, s0, e0 in EV:
        a.goto(f"{BASE}/calendar/new?d={D(s0)}"); a.wait_for_load_state("networkidle"); a.fill("#title", t); a.fill("#date", D(s0))
        if e0 is not None: a.fill("#endDate", D(e0))
        with a.expect_response(lambda r: r.request.method == "POST", timeout=20000): a.click("button:has-text('จดลงปฏิทิน')")
        a.wait_for_load_state("networkidle"); time.sleep(0.3)
    chk("0 seeded", len(sql(f"select e.id from events e join couple_members cm on cm.couple_id=e.couple_id join users u on u.id=cm.user_id where u.email='{EA}' and e.title like 'R3-%'")) == len(EV), len(EV))
    am_x, am = login(EA, "m", "AM"); ad_x, ad = login(EA, "d", "AD")

    def card(pg): return pg.locator("div.flex.min-w-0.flex-col.gap-3").first
    def chip(pg, label): return pg.locator(f"[role=radio]:has-text('{label}')").first
    def vis_rows(pg): return pg.evaluate("""() => [...document.querySelectorAll('section[aria-label] li a')].filter(a => a.getClientRects().length > 0).map(a => ({t: (a.innerText.match(/R3-[\\w-]+/) || [null])[0], bd: !!a.querySelector('svg[aria-label=วันเกิด]'), href: a.getAttribute('href')}))""")
    def vis_h3(pg): return pg.evaluate("() => [...document.querySelectorAll('section[aria-label] h2')].filter(h => h.getClientRects().length > 0).map(h => h.textContent.trim())")
    def titles(pg): return pg.evaluate("""() => [...document.querySelectorAll('section[aria-label] li a')].map(a => (a.innerText.match(/R3-[\\w-]+/) || [null])[0]).filter(Boolean)""")
    def summary(pg): return pg.locator("div[aria-live=polite]").first.inner_text(timeout=1500).strip()
    def settle(pg): time.sleep(0.4); wait(lambda: "กำลังโหลด" not in summary(pg), 8); time.sleep(0.2)
    def seeall(pg): return pg.locator("a:has-text('ดูทั้งหมด')")
    def _txt(l): return (l.first.text_content(timeout=1500) or "") if l.count() else ""
    def _href(l): return l.first.get_attribute("href", timeout=1500) if l.count() else None
    def checked(pg): return pg.evaluate("() => document.querySelector('[role=radio][aria-checked=true]')?.textContent")
    def load_all(pg):
        for _ in range(6):
            bt = pg.locator("button:has-text('โหลดเพิ่ม')")
            if not bt.count(): break
            bt.click(); settle(pg)

    # ===== 1 มือถือ (การ์ดตัวอย่าง 5 แถวบนหน้าแรกถูกถอดแล้ว: /agenda โชว์ชุดแรก 20 นัดเต็ม ๆ)
    print("== 1 mobile first page", flush=True)
    pg = am; pg.goto(f"{BASE}/agenda"); pg.wait_for_load_state("networkidle"); time.sleep(3.0)
    ov = pg.evaluate("[document.documentElement.scrollWidth, innerWidth]")
    chk("1a no horizontal overflow (scrollWidth 390)", ov == [390, 390], ov)
    vr = vis_rows(pg); evs = [r["t"] for r in vr if r["t"]]
    chk("1b first page: 20 events in order + A's birthday, none hidden", evs == expect(frm=D(0))[:20] and sum(1 for r in vr if r["bd"]) == 1, {"rows": [r["t"] or "BD" for r in vr]})
    bi = [r["bd"] for r in vr].index(True)
    chk("1c birthday (day +5) sits right before that day's event", vr[bi + 1]["t"] == "R3-f04", [r["t"] for r in vr[max(0, bi - 1):bi + 2]])
    sec_n = pg.evaluate("() => [...document.querySelectorAll('section[aria-label]:has(h2)')].map(s => [parseInt(s.querySelector('h2 span:last-child').textContent), [...s.querySelectorAll('li a')].filter(a => !a.querySelector('svg[aria-label=วันเกิด]')).length])")
    chk("1d month header count == events listed in that month", bool(sec_n) and all(n == c for n, c in sec_n), sec_n)
    chk("1e 'โหลดเพิ่ม' offered while more pages exist", pg.locator("button:has-text('โหลดเพิ่ม')").is_visible())
    got = {}
    for lab, fid in (("เดือนนี้", "month"), ("3 เดือน", "m3"), ("6 เดือน", "m6"), ("ที่ผ่านมา", "past")):
        chip(pg, lab).click(); settle(pg); got[fid] = [r["t"] for r in vis_rows(pg) if r["t"]][:1]
    chk("1g chips update the list", got["m3"] == got["m6"] == expect(frm=D(0))[:1] and got["past"] == ["R3-past0"] and got["month"] == expect(frm=TODAY.replace(day=1).isoformat())[:1], got)
    pg.goto(f"{BASE}/calendar"); pg.wait_for_load_state("networkidle"); sa = seeall(pg)
    chk("1f calendar 'ดูทั้งหมด' -> /agenda (default filter)", sa.count() == 1 and sa.is_visible() and _href(sa) == "/agenda", (_txt(sa), _href(sa)))
    sa.first.click(); pg.wait_for_url(re.compile("/agenda")); pg.wait_for_load_state("networkidle"); time.sleep(1.0)
    chk("1i tapping it opens /agenda with 'ทั้งหมดที่กำลังมา'", checked(pg) == "ทั้งหมดที่กำลังมา", pg.url)

    # ===== 2 desktop card
    print("== 2 desktop card", flush=True)
    pg = ad; pg.goto(f"{BASE}/agenda"); pg.wait_for_load_state("networkidle"); time.sleep(3.0)
    box = pg.evaluate("() => { const e = document.querySelector('[aria-busy]'); const s = getComputedStyle(e); return [s.overflowY, e.clientHeight, e.scrollHeight] }")
    chk("2a desktop: list flows in the page with 20 rows + โหลดเพิ่ม, no 'ดูทั้งหมด' button", box[0] == "visible" and len(vis_rows(pg)) >= 20 and pg.locator("button:has-text('โหลดเพิ่ม')").is_visible() and not (seeall(pg).count() and seeall(pg).is_visible()), {"box": box, "rows": len(vis_rows(pg))})
    pg.locator("button:has-text('โหลดเพิ่ม')").click(); settle(pg); t = titles(pg)
    chk("2b desktop โหลดเพิ่ม loads more, no duplicates", len(t) > 20 and len(set(t)) == len(t), len(t))
    card(pg).scroll_into_view_if_needed(); card(pg).screenshot(path=f"{SHOT}/p4r3-agenda-list-desktop.png")

    # ===== 3 /agenda
    print("== 3 /agenda", flush=True)
    for kind, pg in (("mobile", am), ("desktop", ad)):
        pg.goto(f"{BASE}/agenda"); pg.wait_for_load_state("networkidle"); time.sleep(2.0)
        h1 = pg.locator("h1, h2").filter(has_text="กิจกรรมของเรา").first; back = pg.locator("a[aria-label='กลับไปหน้าปฏิทิน']")
        chk(f"3a [{kind}] header 'กิจกรรมของเรา' + back link -> /calendar", h1.count() == 1 and back.count() == 1 and back.get_attribute("href") == "/calendar", (h1.count(), back.get_attribute("href") if back.count() else None))
        ov = pg.evaluate("() => { const e = document.querySelector('[aria-busy]'); const s = getComputedStyle(e); return [s.overflowY, s.maxHeight, document.documentElement.scrollWidth, innerWidth] }")
        chk(f"3b [{kind}] list flows in page (no inner scroll box), no h-overflow", ov[0] == "visible" and ov[2] <= ov[3] + 1, ov)
        first = titles(pg); chk(f"3c [{kind}] first page 20 events", len(first) == 20 and first == expect(frm=D(0))[:20], len(first))
        pg.locator("button:has-text('โหลดเพิ่ม')").click(); settle(pg); t2 = titles(pg)
        chk(f"3d [{kind}] โหลดเพิ่ม adds 20 more, no duplicates, in order", len(t2) == 40 and len(set(t2)) == 40 and t2 == expect(frm=D(0))[:40], len(t2))
        load_all(pg); t3 = titles(pg); chk(f"3e [{kind}] load all remaining = all 45 upcoming", t3 == expect(frm=D(0)) and len(t3) == 45, len(t3))
        # น้องมุมจอ: มือถือไม่มีแล้ว · จอ >=768 อยู่ในตู้เมนูข้าง (ลิงก์ไป /dashboard)
        corner = pg.locator("a[aria-label^='กลับหน้าแรก']")
        chk(f"3f [{kind}] pet corner in side menu: visible on desktop only", (corner.count() >= 1 and corner.first.is_visible()) == (kind == "desktop"), corner.count())
        r0 = pg.evaluate("[...document.querySelectorAll('section[aria-label] li a')].filter(a => /R3-f05/.test(a.innerText)).map(a => a.getAttribute('href'))")
        chk(f"3g [{kind}] rows link to /calendar?m=&d=", r0 == [f"/calendar?m={D(6)[:7]}&d={D(6)}"], r0)
        pg.screenshot(path=f"{SHOT}/p4r3-agenda-{kind}.png")
    # filters via URL
    for q, sel, exp in (("?f=m3", "3 เดือน", expect(frm=D(0), to=add_months(TODAY, 3).isoformat())), ("?f=past", "ที่ผ่านมา", expect(to=D(-1), order="desc", ended_before=D(0))), (f"?f=custom&from={D(10)}&to={D(20)}", "กำหนดเอง", expect(frm=D(10), to=D(20))), ("?f=month", "เดือนนี้", expect(frm=TODAY.replace(day=1).isoformat(), to=(add_months(TODAY.replace(day=1), 1) - timedelta(days=1)).isoformat()))):
        pg = am; pg.goto(f"{BASE}/agenda{q}"); pg.wait_for_load_state("networkidle"); time.sleep(1.5); load_all(pg); got = titles(pg)
        chk(f"3h /agenda{q.split('&')[0]} opens with '{sel}' selected + matching data", checked(pg) == sel and got == exp, {"checked": checked(pg), "got": len(got), "exp": len(exp)})
    for q in ("?f=zzz", f"?f=custom&from={D(20)}&to={D(10)}", f"?f=custom&from={D(5)}", "?f=custom&from=2026-02-30&to=2026-03-01"):
        r = am.goto(f"{BASE}/agenda{q}"); am.wait_for_load_state("networkidle"); time.sleep(1.0)
        chk(f"3i invalid {q} -> 200 and falls back to 'ทั้งหมดที่กำลังมา'", r.status == 200 and checked(am) == "ทั้งหมดที่กำลังมา" and titles(am)[:1] == expect(frm=D(0))[:1], {"s": r.status, "checked": checked(am)})
    # chips update URL (replaceState) + reload keeps
    pg = am; pg.goto(f"{BASE}/agenda"); pg.wait_for_load_state("networkidle"); time.sleep(1.5); h0 = pg.evaluate("history.length")
    chip(pg, "6 เดือน").click(); settle(pg); u1 = pg.evaluate("location.pathname + location.search"); h1_ = pg.evaluate("history.length")
    chip(pg, "ที่ผ่านมา").click(); settle(pg); u2 = pg.evaluate("location.pathname + location.search")
    chip(pg, "ทั้งหมดที่กำลังมา").click(); settle(pg); u3 = pg.evaluate("location.pathname + location.search")
    chk("3j chips update URL via replaceState (?f=m6, ?f=past, back to /agenda; history.length unchanged)", (u1, u2, u3) == ("/agenda?f=m6", "/agenda?f=past", "/agenda") and h1_ == h0 and pg.evaluate("history.length") == h0, (u1, u2, u3, h0, h1_))
    chip(pg, "ที่ผ่านมา").click(); settle(pg); pg.reload(); pg.wait_for_load_state("networkidle"); time.sleep(1.5)
    chk("3k reload keeps filter (past)", checked(pg) == "ที่ผ่านมา" and "f=past" in pg.url, pg.url)
    chip(pg, "กำหนดเอง").click(); time.sleep(0.4); sh = pg.locator("[role=dialog][aria-modal=true]:has(h3:has-text('เลือกช่วงวันที่'))"); ins = sh.locator("input[type=date]"); ins.nth(0).fill(D(3)); ins.nth(1).fill(D(9)); sh.locator("button:has-text('ดูนัดในช่วงนี้')").click(); settle(pg)
    chk("3l custom via sheet writes from/to to URL", qs(pg).get("f") == ["custom"] and qs(pg).get("from") == [D(3)] and qs(pg).get("to") == [D(9)], pg.url)
    # หัวเดือนติดขอบบนของจอ (มือถือไม่มีแถบหัวแอปแล้ว)
    pg = am; pg.goto(f"{BASE}/agenda"); pg.wait_for_load_state("networkidle"); time.sleep(1.5); load_all(pg)
    chk("3m [mobile] no app header on /agenda", pg.locator("header.sticky").count() == 0)
    stuck = pg.evaluate("""async () => { const sec = [...document.querySelectorAll('section[aria-label]:has(h2)')].sort((x, y) => y.offsetHeight - x.offsetHeight)[0]; const h = sec.querySelector('h2');
        window.scrollTo(0, sec.getBoundingClientRect().top + scrollY + sec.offsetHeight / 2); await new Promise(r => setTimeout(r, 400));
        const r = h.getBoundingClientRect(); const e = document.elementFromPoint(60, r.top + r.height - 8); return { pos: getComputedStyle(h).position, top: Math.round(r.top), text: h.textContent, hit: !!e?.closest('h2') } }""")
    chk("3m2 month header stays pinned at the top mid-month and is not covered", stuck["pos"] == "sticky" and stuck["top"] == 0 and stuck["hit"], stuck)
    pg.screenshot(path=f"{SHOT}/p4r3-agenda-sticky-mobile.png")
    pd = ad; pd.goto(f"{BASE}/agenda"); pd.wait_for_load_state("networkidle"); time.sleep(1.5); load_all(pd); pd.evaluate("window.scrollTo(0, 900)"); time.sleep(0.4)
    dpos = pd.evaluate("() => [...document.querySelectorAll('section[aria-label] h2')].map(h => Math.round(h.getBoundingClientRect().top)).filter(t => t >= -2 && t < 120)")
    chk("3n desktop sticky header pinned at top (no mobile header)", dpos and min(dpos) <= 2 and pd.evaluate("() => { const e = document.querySelector('header.sticky'); return e ? getComputedStyle(e).display : 'none' }") == "none", {"tops": dpos[:3]})
    # empty state on /agenda
    am.goto(f"{BASE}/agenda?f=custom&from={D(400)}&to={D(401)}"); am.wait_for_load_state("networkidle"); time.sleep(1.2)
    chk("3o empty range on /agenda shows empty state", am.locator("text=ไม่มีนัดในช่วงนี้").count() >= 1)

    # ===== 4
    noise = [e for e in errors if not re.search(r"favicon|Failed to load resource|preload", e, re.I)]
    chk("4a no console errors / hydration warnings / pageerrors", not noise, noise[:10])
    chk("4b no 5xx", not bad, bad[:6])
    b.close()
print("\n==== SUMMARY ====")
fails = [r for r in res if not r[1]]
print(f"{len(res) - len(fails)}/{len(res)} passed")
for n, _, ev in fails: print("FAIL", n, "|", str(ev)[:500])
