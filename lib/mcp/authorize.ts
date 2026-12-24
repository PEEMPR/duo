import { AuthorizationError, CimdFetchError, type ConsentDescription, type OAuthHelpers } from "@cloudflare/workers-oauth-provider";
import { readCookie, SESSION_COOKIE, userFromToken } from "../auth";
import { getDb } from "../db";

export const SCOPES = ["couple", "offline_access"];

const esc = (v: string) => v.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

// น้องสองตัวหน้าประตู (หมาขาว แมวดำ) วาดเป็น SVG ง่าย ๆ ไม่มีไฟล์ภายนอก
const PETS = `<svg viewBox="0 0 120 120" aria-hidden="true"><path d="M22 60 L20 14 L46 40Z M98 60 L100 14 L74 40Z" fill="#fff" stroke="#e3d8cc" stroke-width="3" stroke-linejoin="round"/><ellipse cx="60" cy="72" rx="44" ry="40" fill="#fff" stroke="#e3d8cc" stroke-width="3"/><path d="M40 66 q6 -5 12 0 M68 66 q6 -5 12 0" fill="none" stroke="#1d1b1f" stroke-width="2.6" stroke-linecap="round"/><ellipse cx="60" cy="78" rx="4" ry="3" fill="#1d1b1f"/><path d="M54 86 q6 5 12 0 q0 9 -6 9 q-6 0 -6 -9z" fill="#f08aa0"/></svg><svg viewBox="0 0 120 120" aria-hidden="true"><path d="M96 100 C116 100 116 74 104 70" fill="none" stroke="#25222c" stroke-width="7" stroke-linecap="round"/><path d="M30 40 L26 8 L52 28Z M90 40 L94 8 L68 28Z" fill="#25222c" stroke="#25222c" stroke-width="4" stroke-linejoin="round"/><ellipse cx="60" cy="66" rx="40" ry="36" fill="#25222c"/><ellipse cx="60" cy="100" rx="30" ry="14" fill="#25222c"/><circle cx="46" cy="58" r="10" fill="#f6c42f"/><circle cx="74" cy="58" r="10" fill="#f6c42f"/><circle cx="46" cy="59" r="5" fill="#0d0c10"/><circle cx="74" cy="59" r="5" fill="#0d0c10"/><path d="M57 74 L63 74 L60 78Z" fill="#f2a0b0"/></svg>`;

function page(title: string, body: string, headers = new Headers(), status = 200) {
  headers.set("Content-Type", "text/html; charset=utf-8");
  return new Response(
    `<!doctype html><html lang="th"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<link href="https://fonts.googleapis.com/css2?family=Mali:wght@400;500;600;700&display=swap" rel="stylesheet">
<style>
body{margin:0;min-height:100dvh;display:flex;flex-direction:column;background:#fff;color:#2b2a4a;font-family:Mali,"Noto Sans Thai",system-ui,sans-serif;background-image:repeating-linear-gradient(to bottom,transparent 0 39px,#dcebf0 39px 41px)}
.scene{flex:1;display:flex;flex-direction:column;align-items:center;padding:28px 20px 0}
.door{width:100%;max-width:330px;flex:1;display:flex;flex-direction:column;background:#8a5a3b;border-radius:165px 165px 0 0;padding:14px 14px 0}
.inner{position:relative;flex:1;display:flex;flex-direction:column;background:#4b8fb0;border-radius:140px 140px 0 0;padding:72px 18px 44px;box-shadow:inset 0 0 0 3px #35708e}
.knob{position:absolute;right:20px;bottom:22px;width:14px;height:14px;border-radius:50%;background:#f6c42f}
.card{position:relative;background:#fff;color:#2b2a4a;border-radius:14px;padding:20px;box-shadow:0 5px 0 #35708e}
h1{font-size:22px;line-height:1.35;margin:0 0 6px}
p{font-size:15px;line-height:1.5;margin:8px 0;color:#4e4e6d} p strong{color:#2b2a4a}
ul{padding-left:20px;font-size:15px;line-height:1.5;color:#4e4e6d;margin:8px 0} li{margin:4px 0}
.warn{background:#fff3b8;color:#2b2a4a;padding:10px 12px;border-radius:10px;font-size:14px}
.row{display:flex;gap:10px;margin-top:16px}
button,a.btn{flex:1;min-height:56px;border:0;border-radius:18px;padding:0 14px;font:inherit;font-size:17px;font-weight:600;cursor:pointer;text-align:center;text-decoration:none;display:flex;align-items:center;justify-content:center}
button:focus-visible,a.btn:focus-visible{outline:3px solid #2f6fd0;outline-offset:2px}
.primary{background:#2b2a4a;color:#fff}.ghost{background:#e4f2f6;color:#2b2a4a}
.floor{position:relative;height:80px;background:#d9c39a;border-top:12px solid #fff}
.pets{position:absolute;left:0;right:0;bottom:100%;display:flex;justify-content:space-between;align-items:flex-end;padding:0 22px;pointer-events:none}
.pets svg{width:112px;height:112px}
</style></head><body>
<div class="scene"><div class="door"><div class="inner"><span class="knob" aria-hidden="true"></span><div class="card">${body}</div></div></div></div>
<div class="floor" aria-hidden="true"><div class="pets">${PETS}</div></div>
</body></html>`,
    { status, headers },
  );
}

/** /authorize — หน้ายินยอมให้ Claude (MCP client) เข้าถึงพื้นที่คู่ */
export async function handleAuthorize(request: Request, env: { DB: D1Database; OAUTH_PROVIDER: OAuthHelpers }): Promise<Response> {
  const oauth = env.OAUTH_PROVIDER;
  const url = new URL(request.url);
  const user = await userFromToken(getDb(env.DB), readCookie(request.headers.get("cookie"), SESSION_COOKIE));

  try {
    if (request.method === "GET") {
      const authReq = await oauth.parseAuthRequest(request);
      if (!user) {
        return Response.redirect(`${url.origin}/login?next=${encodeURIComponent(url.pathname + url.search)}`, 302);
      }
      if (!user.coupleId) {
        return page(
          "ยังไม่มีพื้นที่คู่",
          `<h1>ยังไม่มีพื้นที่คู่</h1><p>สร้างหรือเข้าร่วมพื้นที่คู่ก่อน แล้วกลับมากด Connect ใน Claude อีกครั้ง</p><div class="row"><a class="btn primary" href="/onboarding">ไปตั้งค่า</a></div>`,
        );
      }
      const details = await oauth.describeConsent(authReq);
      const consent = await oauth.beginConsent(authReq);
      return page("อนุญาตการเข้าถึง", consentBody(details, consent.handle, user.name), consent.headers);
    }

    if (request.method === "POST") {
      if (!user) return page("หมดเวลา", `<h1>เซสชันหมดอายุ</h1><p>กรุณาเริ่มเชื่อมต่อจาก Claude ใหม่อีกครั้ง</p>`, undefined, 401);
      const form = await request.formData();
      const handle = String(form.get("handle") ?? "");
      if (form.get("decision") !== "approve") {
        const denied = await oauth.denyConsent(request, handle);
        return new Response(null, { status: 302, headers: denied.headers });
      }
      const requested = form.getAll("scope").map(String).filter((s) => SCOPES.includes(s));
      const scope = Array.from(new Set(["couple", ...requested]));
      const approved = await oauth.approveConsent(request, handle, { scope });
      const { redirectTo } = await oauth.completeAuthorization({
        request: approved.request,
        userId: user.id,
        metadata: { email: user.email },
        scope,
        props: { userId: user.id },
      });
      approved.headers.set("Location", redirectTo);
      return new Response(null, { status: 302, headers: approved.headers });
    }

    return new Response("Method Not Allowed", { status: 405 });
  } catch (error) {
    if (error instanceof AuthorizationError && error.redirectTo) return Response.redirect(error.redirectTo, 302);
    if (error instanceof AuthorizationError || error instanceof CimdFetchError) {
      const msg = error instanceof AuthorizationError ? error.description : "ไม่สามารถยืนยันแอปที่ขอเชื่อมต่อได้";
      return page("เกิดข้อผิดพลาด", `<h1>เชื่อมต่อไม่สำเร็จ</h1><p>${esc(String(msg ?? ""))}</p><p>ลองเริ่มเชื่อมต่อจาก Claude ใหม่อีกครั้ง</p>`, undefined, 400);
    }
    throw error;
  }
}

function consentBody(d: ConsentDescription, handle: string, userName: string) {
  const name = esc(d.clientName);
  const origin = d.clientDomain ? `เผยแพร่โดย <strong>${esc(d.clientDomain)}</strong>` : "แอปนี้ลงทะเบียนตัวเอง ชื่อแอปยังไม่ได้รับการยืนยัน";
  const scopes = d.scope.map((s) => `<input type="hidden" name="scope" value="${esc(s)}">`).join("");
  return `<h1>อนุญาตให้ ${name} เข้าถึงพื้นที่ของคุณ?</h1>
<p>${origin}<br>สิทธิ์จะถูกส่งไปที่ <strong>${esc(d.redirectHost)}</strong></p>
${d.redirectIsLoopback ? `<p class="warn">กำลังส่งสิทธิ์ไปยังแอปบนเครื่องคอมพิวเตอร์ ดำเนินการต่อเฉพาะเมื่อคุณเพิ่งกดเชื่อมต่อจากแอปนั้นเอง</p>` : ""}
<p>ในนามของ <strong>${esc(userName)}</strong> แอปนี้จะสามารถ:</p>
<ul><li>อ่านสรุป ปฏิทิน รายการ แผน และบันทึกที่คุณเห็นได้</li><li>เพิ่ม/แก้ไขนัด รายการ เช็กอิน แผน และบันทึก</li></ul>
<form method="post">
<input type="hidden" name="handle" value="${esc(handle)}">${scopes}
<div class="row"><button class="ghost" name="decision" value="deny">ปฏิเสธ</button><button class="primary" name="decision" value="approve">อนุญาต</button></div>
</form>`;
}
