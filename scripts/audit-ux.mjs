// UX audit do luong that - measured checks, khong vibes.
// Chay: npm run dev -- -p 3101 (terminal khac) -> node scripts/audit-ux.mjs
// Ket qua: /tmp/ux-audit/*.png + /tmp/ux-audit/report.json + stdout summary.

import { chromium } from "playwright";
import { createBrowserClient } from "@supabase/ssr";
import { config } from "dotenv";
import { mkdirSync, writeFileSync } from "node:fs";

config({ path: ".env.local", quiet: true });
const SUPA_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPA_ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.SUPABASE_PUBLISHABLE_KEY;
const BASE = process.env.BASE_URL || "http://localhost:3101";
const OUT = "/tmp/ux-audit";
mkdirSync(OUT, { recursive: true });

const SCREENS = [
  { role: "sogd", user: "sovqt@demo.scn", name: "dept-dashboard", url: "/dept/dashboard" },
  { role: "sogd", user: "sovqt@demo.scn", name: "dept-schools", url: "/dept/schools" },
  { role: "sogd", user: "sovqt@demo.scn", name: "dept-data", url: "/dept/data" },
  { role: "bgh", user: "hainv@nd.scn", name: "school-dashboard", url: "/school/dashboard" },
  { role: "bgh", user: "hainv@nd.scn", name: "school-approvals", url: "/school/approvals" },
  { role: "bgh", user: "hainv@nd.scn", name: "school-students", url: "/school/students" },
  { role: "gvcn", user: "anhptl@nd.scn", name: "gvcn-dashboard", url: "/dashboard" },
  { role: "gvcn", user: "anhptl@nd.scn", name: "attendance-daily", url: "/attendance/daily" },
  { role: "gvcn", user: "anhptl@nd.scn", name: "roster", url: "/register/roster" },
  { role: "gvcn", user: "anhptl@nd.scn", name: "grades", url: "/academics/grades" },
  { role: "gvcn", user: "anhptl@nd.scn", name: "records-upload", url: "/records/upload" },
  { role: "ph", user: "annv@nd.scn", name: "parent-portal", url: "/portal/parent", mobile: true },
  { role: "hs", user: "baong@nd.scn", name: "student-portal", url: "/portal/student", mobile: true },
  { role: "hs", user: "baong@nd.scn", name: "student-hocba", url: "/portal/student/hoc-ba", mobile: true },
];

async function login(context, user, pass) {
  const written = [];
  const sb = createBrowserClient(SUPA_URL, SUPA_ANON, {
    cookies: { getAll: () => [], setAll: (c) => written.push(...c) },
  });
  const { error } = await sb.auth.signInWithPassword({ email: user, password: pass });
  if (error) throw new Error(`signIn ${user}: ${error.message}`);
  const host = new URL(BASE).hostname;
  await context.addCookies(
    written.map((c) => ({
      name: c.name, value: c.value, domain: host,
      path: c.options?.path || "/", httpOnly: false,
      sameSite: "Lax", expires: c.options?.expires
        ? Math.floor(new Date(c.options.expires).getTime() / 1000) : -1,
    })),
  );
}

// In-page measured audit
const AUDIT_JS = `(() => {
  const res = { issues: [], counts: {} };
  const vw = innerWidth;
  // 1. horizontal overflow
  res.counts.hOverflow = document.documentElement.scrollWidth - vw;
  if (res.counts.hOverflow > 4) res.issues.push({ sev: 'high', kind: 'h-overflow', detail: res.counts.hOverflow + 'px beyond viewport' });
  // 2. touch targets
  const small = [];
  document.querySelectorAll('a[href], button, input, select, [role="button"], [role="tab"]').forEach((el) => {
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) return;
    const s = getComputedStyle(el);
    if (s.display === 'none' || s.visibility === 'hidden') return;
    if (r.width < 24 || r.height < 24) small.push({ tag: el.tagName, w: Math.round(r.width), h: Math.round(r.height), text: (el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 40) });
  });
  res.counts.smallTargets = small.length;
  res.smallSample = small.slice(0, 8);
  // 3. icon-only controls without accessible name
  const iconOnly = [];
  document.querySelectorAll('button, a[href]').forEach((el) => {
    const r = el.getBoundingClientRect(); if (!r.width) return;
    const name = el.getAttribute('aria-label') || el.getAttribute('title') || (el.textContent || '').trim();
    if (!name) iconOnly.push({ tag: el.tagName, html: el.outerHTML.slice(0, 120) });
  });
  res.counts.iconOnlyNoName = iconOnly.length;
  res.iconOnlySample = iconOnly.slice(0, 5);
  // 4. contrast - walk visible text elements, measure vs effective bg
  const lum = (c) => { const v = c / 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
  const ratio = (f, b) => { const L1 = lum(f[0]) * 0.2126 + lum(f[1]) * 0.7152 + lum(f[2]) * 0.0722; const L2 = lum(b[0]) * 0.2126 + lum(b[1]) * 0.7152 + lum(b[2]) * 0.0722; return (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05); };
  const parseRgb = (s) => { const m = s.match(/rgba?\\(([^)]+)\\)/); if (!m) return null; const p = m[1].split(',').map(Number); return { rgb: p.slice(0, 3), a: p[3] === undefined ? 1 : p[3] }; };
  const effBg = (el) => { let n = el; while (n && n !== document.body) { const c = parseRgb(getComputedStyle(n).backgroundColor); if (c && c.a > 0.9) return c.rgb; n = n.parentElement; } return [255, 255, 255]; };
  const fails = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, { acceptNode: (t) => t.textContent.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT });
  let node, checked = 0;
  while ((node = walker.nextNode()) && checked < 400) {
    const el = node.parentElement;
    const s = getComputedStyle(el);
    if (s.display === 'none' || s.visibility === 'hidden') continue;
    const fg = parseRgb(s.color); if (!fg || fg.a < 0.9) continue;
    const bg = effBg(el);
    const rr = ratio(fg.rgb, bg);
    const fs = parseFloat(s.fontSize), bold = parseInt(s.fontWeight) >= 700;
    const min = (fs >= 18 || (fs >= 14 && bold)) ? 3 : 4.5;
    checked++;
    if (rr < min) fails.push({ text: node.textContent.trim().slice(0, 40), ratio: +rr.toFixed(2), min, fs, sel: el.tagName + (el.className && typeof el.className === 'string' ? '.' + el.className.split(' ')[0] : '') });
  }
  res.counts.contrastChecked = checked;
  res.counts.contrastFails = fails.length;
  res.contrastSample = fails.slice(0, 10);
  // 5. inputs without label
  const unlabeled = [];
  document.querySelectorAll('input:not([type=hidden]):not([type=submit]):not([type=button]), select, textarea').forEach((el) => {
    const r = el.getBoundingClientRect(); if (!r.width) return;
    const ok = el.getAttribute('aria-label') || el.getAttribute('aria-labelledby') || el.getAttribute('placeholder') || (el.id && document.querySelector('label[for="' + el.id + '"]')) || el.closest('label');
    if (!ok) unlabeled.push(el.outerHTML.slice(0, 100));
  });
  res.counts.unlabeledInputs = unlabeled.length;
  res.unlabeledSample = unlabeled.slice(0, 5);
  // 6. emoji in UI chrome + en/em dash in copy
  const bodyText = document.body.innerText;
  const emoji = bodyText.match(/[\\u{1F300}-\\u{1FAFF}\\u{2600}-\\u{27BF}]/gu);
  res.counts.emojiInCopy = emoji ? emoji.length : 0;
  res.emojiSample = emoji ? [...new Set(emoji)].slice(0, 10) : [];
  const dashes = bodyText.match(/[\\u2013\\u2014]/g);
  res.counts.enEmDash = dashes ? dashes.length : 0;
  // 7. aria-current on active nav
  res.counts.ariaCurrent = document.querySelectorAll('[aria-current]').length;
  // 8. images without alt
  const noAlt = [];
  document.querySelectorAll('img').forEach((i) => { if (!i.hasAttribute('alt')) noAlt.push(i.src.slice(-60)); });
  res.counts.imgNoAlt = noAlt.length;
  // 9. tables without scroll wrapper (mobile check)
  const wide = [];
  document.querySelectorAll('table').forEach((t) => {
    const r = t.getBoundingClientRect();
    if (r.width > vw) { const p = t.closest('[class*="overflow"], [class*="scroll"]'); if (!p) wide.push(t.className.slice(0, 60)); }
  });
  res.counts.tablesOverflowing = wide.length;
  res.wideTableSample = wide.slice(0, 5);
  // 10. focus ring check - tab to first link
  return res;
})()`;

const report = [];
const browser = await chromium.launch({ channel: "chrome" });
const sessions = {};

for (const s of SCREENS) {
  const ctx = await browser.newContext({
    viewport: s.mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 },
    locale: "vi-VN",
  });
  if (!sessions[s.user]) {
    const c2 = await browser.newContext();
    await login(c2, s.user, "demo1234");
    sessions[s.user] = await c2.storageState();
    await c2.close();
  }
  await ctx.addCookies(sessions[s.user].cookies.filter((c) => c.domain.includes(new URL(BASE).hostname)));
  const page = await ctx.newPage();
  const errors = [];
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text().slice(0, 160)); });
  page.on("pageerror", (e) => errors.push("pageerror: " + String(e).slice(0, 160)));
  const t0 = Date.now();
  try {
    await page.goto(BASE + s.url, { waitUntil: "networkidle", timeout: 45000 });
  } catch {
    await page.waitForTimeout(3000);
  }
  const loadMs = Date.now() - t0;
  await page.waitForTimeout(1200);
  const audit = await page.evaluate(AUDIT_JS);
  audit.consoleErrors = errors.filter((e) => !/favicon|hydration|DevTools|turnstile/i.test(e));
  audit.loadMs = loadMs;
  audit.finalUrl = page.url();
  await page.screenshot({ path: `${OUT}/${s.name}.png`, fullPage: false });
  // keyboard tab test: first 3 tabs - does focus land on skip-link/nav, is outline visible
  const focusTest = await page.evaluate(async () => {
    const seen = [];
    for (let i = 0; i < 5; i++) {
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab" }));
      // simulate via real focus move
      const els = [...document.querySelectorAll('a[href], button, input, select, [tabindex]')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && !e.disabled && e.tabIndex >= 0; });
      const idx = els.indexOf(document.activeElement);
      const next = els[(idx + 1) % els.length];
      next?.focus();
      const a = document.activeElement;
      if (!a) break;
      const s = getComputedStyle(a);
      seen.push({ tag: a.tagName, text: (a.textContent || a.getAttribute('aria-label') || '').trim().slice(0, 30), outline: s.outlineStyle + ' ' + s.outlineWidth, boxShadow: s.boxShadow.slice(0, 60) });
    }
    return seen;
  });
  audit.focusTrail = focusTest;
  const noRing = focusTest.filter((f) => (f.outline === "none 0px" || f.outline === "none medium") && f.boxShadow === "none");
  audit.counts.focusNoRing = noRing.length;
  if (noRing.length === focusTest.length && focusTest.length > 0) audit.issues.push({ sev: "med", kind: "focus-ring", detail: "khong thay focus indicator tren 5 phan tu dau" });
  report.push({ screen: s.name, url: s.url, role: s.role, ...audit });
  await ctx.close();
  const sev = audit.issues.length ? `⚠ ${audit.issues.length}` : "ok";
  console.log(`${s.name.padEnd(20)} ${(loadMs + 'ms').padStart(7)}  err:${audit.consoleErrors.length} contra:${audit.counts.contrastFails}/${audit.counts.contrastChecked} tgt:${audit.counts.smallTargets} icon:${audit.counts.iconOnlyNoName} unlbl:${audit.counts.unlabeledInputs} ${sev}`);
}

writeFileSync(`${OUT}/report.json`, JSON.stringify(report, null, 2));
console.log("\nreport -> /tmp/ux-audit/report.json, shots -> /tmp/ux-audit/*.png");
await browser.close();
