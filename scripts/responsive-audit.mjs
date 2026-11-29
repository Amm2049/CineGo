// DEV ONLY: open every page at several screen widths and report horizontal overflow.
// Usage: node scripts/responsive-audit.mjs [baseUrl] [outDir]
// Needs the dev server running and the seeded dev DB (admin/staff seed accounts).
import { chromium } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

const BASE = process.argv[2] ?? "http://localhost:3000";
const OUT = process.argv[3] ?? "test-results/responsive";
const WIDTHS = [320, 375, 414, 768, 1024, 1280, 1920];
const SHOT_WIDTHS = new Set([375, 768, 1280]);
fs.mkdirSync(OUT, { recursive: true });

async function login(page, email, password) {
  await page.goto(`${BASE}/login`);
  await page.locator("#email").fill(email);
  await page.locator("#password").fill(password);
  await page.locator("button[type='submit']").click();
  await page.waitForURL((u) => !u.pathname.startsWith("/login"), { timeout: 30_000 });
}

// Elements sticking out past the right edge, ignoring ones inside a horizontal scroller
const OVERFLOW_JS = () => {
  const vw = document.documentElement.clientWidth;
  const bad = [];
  for (const el of document.body.querySelectorAll("*")) {
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.right <= vw + 1) continue;
    let p = el.parentElement, clipped = false;
    while (p && p !== document.body) {
      const ox = getComputedStyle(p).overflowX;
      if (ox !== "visible") { clipped = true; break; }
      p = p.parentElement;
    }
    if (clipped) continue;
    const cls = typeof el.className === "string" ? el.className.slice(0, 80) : "";
    bad.push(`${el.tagName.toLowerCase()}.${cls} right=${Math.round(r.right)}`);
  }
  return { scroll: document.documentElement.scrollWidth, vw, bad: bad.slice(0, 6) };
};

async function audit(context, label, urls) {
  const page = await context.newPage();
  const results = [];
  for (const url of urls) {
    for (const w of WIDTHS) {
      await page.setViewportSize({ width: w, height: 900 });
      await page.goto(`${BASE}${url}`, { waitUntil: "networkidle", timeout: 60_000 }).catch(() => {});
      await page.waitForTimeout(400);
      const r = await page.evaluate(OVERFLOW_JS);
      const ok = r.scroll <= r.vw && r.bad.length === 0;
      results.push({ label, url, w, ok, ...r });
      console.log(`${ok ? "ok  " : "FAIL"} ${label} ${url} @${w}  scroll=${r.scroll}/${r.vw}${ok ? "" : "\n      " + r.bad.join("\n      ")}`);
      if (SHOT_WIDTHS.has(w)) {
        const name = `${label}${url.replace(/[\/?=&]/g, "_")}@${w}.png`;
        await page.screenshot({ path: path.join(OUT, name), fullPage: true });
      }
    }
  }
  await page.close();
  return results;
}

const browser = await chromium.launch();
const all = [];

// Public + discover a movie and a showtime
const pub = await browser.newContext();
const p0 = await pub.newPage();
// The home hero always links a movie, even when no showtimes are scheduled
await p0.goto(`${BASE}/`, { waitUntil: "networkidle" });
const movieHref = process.env.MOVIE_URL ?? (await p0.locator('a[href^="/movies/"]').first().getAttribute("href", { timeout: 10_000 }).catch(() => null));
let checkoutHref = process.env.CHECKOUT_URL ?? null;
if (!checkoutHref && movieHref) {
  await p0.goto(`${BASE}${movieHref}`, { waitUntil: "networkidle" });
  checkoutHref = await p0.locator('a[href^="/checkout/"]').first().getAttribute("href", { timeout: 5_000 }).catch(() => null);
}
await p0.close();
all.push(...(await audit(pub, "public", ["/", "/movies", ...(movieHref ? [movieHref] : []), "/experiences", "/login", "/register"])));

// Customer
const cust = await browser.newContext();
const email = process.env.AUDIT_EMAIL ?? `responsive-${Date.now()}@test.local`; // AUDIT_EMAIL: reuse a customer (password123) that has a ticket
await cust.request.post(`${BASE}/api/auth/register`, { data: { email, password: "password123" } });
const cp = await cust.newPage();
await login(cp, email, "password123");
await cp.close();
const ticketUrl = process.env.TICKET_URL; // optional: a /tickets/<bookingId> of this customer
all.push(...(await audit(cust, "customer", ["/profile", "/tickets", ...(checkoutHref ? [checkoutHref] : []), ...(ticketUrl ? [ticketUrl] : [])])));

// Admin + staff
const adm = await browser.newContext();
const ap = await adm.newPage();
await login(ap, "admin@cinego.com", "admin123");
await ap.close();
all.push(...(await audit(adm, "admin", ["/admin", "/admin/movies", "/admin/showtimes", "/admin/scanner"])));

await browser.close();
const fails = all.filter((r) => !r.ok);
console.log(`\n${all.length - fails.length}/${all.length} ok. Screenshots in ${OUT}`);
process.exit(fails.length ? 1 : 0);
