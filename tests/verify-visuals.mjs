import { spawn } from "node:child_process";
import fs from "node:fs/promises";
import fsSync from "node:fs";
import path from "node:path";
import { chromium } from "playwright-core";

function loadLocalEnv() {
  try {
    const raw = fsSync.readFileSync(path.join(process.cwd(), ".env.local"), "utf-8");
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eq = trimmed.indexOf("=");
      if (eq <= 0) continue;
      const key = trimmed.slice(0, eq).trim();
      let val = trimmed.slice(eq + 1).trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      if (!process.env[key]) process.env[key] = val;
    }
  } catch {
    // No .env.local present
  }
}
loadLocalEnv();

const TEST_PORT = process.env.TEST_PORT || "3098";
const BASE_URL = process.env.TEST_BASE_URL || `http://localhost:${TEST_PORT}`;
const CHROME_PATH =
  process.env.CHROME_PATH ||
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const ADMIN_EMAIL =
  process.env.TEST_ADMIN_EMAIL ||
  process.env.DEMO_ADMIN_EMAIL ||
  "owner@magizhinibakes.com";
const ADMIN_PASSWORD =
  process.env.TEST_ADMIN_PASSWORD ||
  process.env.DEMO_ADMIN_PASSWORD ||
  "magizhini-admin-demo";

const PUBLIC_ROUTES = [
  { slug: "home", path: "/" },
  { slug: "products", path: "/products" },
  { slug: "product-detail", path: "/products/ragi-chocolate-jaggery-cake" },
  { slug: "order", path: "/order" },
  { slug: "about", path: "/about" },
  { slug: "reviews", path: "/reviews" },
  { slug: "contact", path: "/contact" },
  { slug: "not-found", path: "/does-not-exist-qa" },
];

const ADMIN_ROUTES = [
  { slug: "admin-login", path: "/admin/login" },
  { slug: "admin-dashboard", path: "/admin" },
  { slug: "admin-products", path: "/admin/products" },
  { slug: "admin-categories", path: "/admin/categories" },
  { slug: "admin-orders", path: "/admin/orders" },
  { slug: "admin-reviews", path: "/admin/reviews" },
  { slug: "admin-settings", path: "/admin/settings" },
];

const CAPTURE_VIEWPORTS = [
  { name: "desktop-1440", width: 1440, height: 900 },
  { name: "tablet-820", width: 820, height: 1180 },
  { name: "mobile-390", width: 390, height: 844 },
];

const MATRIX_VIEWPORTS = [
  { width: 320, height: 568 },
  { width: 375, height: 667 },
  { width: 390, height: 844 },
  { width: 430, height: 932 },
  { width: 768, height: 1024 },
  { width: 820, height: 1180 },
  { width: 1024, height: 768 },
  { width: 1280, height: 720 },
  { width: 1440, height: 900 },
];

async function waitForServer(url, timeoutMs = 20000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const r = await fetch(`${url}/api/products`);
      if (r.ok) return;
    } catch {
      // Wait for boot
    }
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error(`Timed out waiting for visual server at ${url}`);
}

async function main() {
  let serverProc = null;
  if (!process.env.TEST_BASE_URL) {
    const nextCli = path.join(process.cwd(), "node_modules", "next", "dist", "bin", "next");
    serverProc = spawn(process.execPath, [nextCli, "start", "-p", TEST_PORT], {
      cwd: process.cwd(),
      stdio: "ignore",
      env: {
        ...process.env,
        LOCAL_PREVIEW_MODE: "1",
        DEMO_ADMIN_EMAIL: ADMIN_EMAIL,
        DEMO_ADMIN_PASSWORD: ADMIN_PASSWORD,
      },
    });
    await waitForServer(BASE_URL);
  }

  const beforeDir = path.join(process.cwd(), "qa", "before");
  const afterDir = path.join(process.cwd(), "qa", "after");
  await fs.mkdir(afterDir, { recursive: true });

  const browser = await chromium.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: ["--no-sandbox"],
  });

  const overflowFailures = [];
  const consoleErrors = [];
  const comparisons = [];

  try {
    // 1. Capture public /qa/after screenshots & diff against /qa/before
    for (const vp of CAPTURE_VIEWPORTS) {
      const context = await browser.newContext({
        viewport: { width: vp.width, height: vp.height },
      });
      const page = await context.newPage();
      page.on("console", (m) => {
        if (m.type() === "error" && !m.text().includes("404")) {
          consoleErrors.push(`[${vp.name}] ${m.text()}`);
        }
      });

      for (const route of PUBLIC_ROUTES) {
        await page.goto(`${BASE_URL}${route.path}`, { waitUntil: "networkidle" });
        await page.waitForTimeout(350);
        const filename = `${route.slug}-${vp.name}.png`;
        const outPath = path.join(afterDir, filename);
        await page.screenshot({ path: outPath, fullPage: true });

        const beforePath = path.join(beforeDir, filename);
        const beforeExists = await fs
          .access(beforePath)
          .then(() => true)
          .catch(() => false);
        if (beforeExists) {
          const bStat = await fs.stat(beforePath);
          const aStat = await fs.stat(outPath);
          const deltaPct =
            Math.abs(aStat.size - bStat.size) / Math.max(1, bStat.size);
          comparisons.push({
            filename,
            beforeKB: Math.round(bStat.size / 1024),
            afterKB: Math.round(aStat.size / 1024),
            sizeDeltaPct: Number((deltaPct * 100).toFixed(2)),
          });
        }
      }
      await context.close();
    }

    // 2. Check all matrix viewports (320 -> 1440) for zero horizontal overflow on public + admin
    const adminCtx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const adminPage = await adminCtx.newPage();
    adminPage.on("console", (m) => {
      if (m.type() === "error") consoleErrors.push(`[matrix-admin] ${m.text()}`);
    });
    await adminPage.goto(`${BASE_URL}/admin/login`, { waitUntil: "networkidle" });
    await adminPage.fill('input[type="email"]', ADMIN_EMAIL);
    await adminPage.fill('input[type="password"]', ADMIN_PASSWORD);
    await adminPage.click('button[type="submit"]');
    await adminPage.waitForURL("**/admin", { timeout: 15000 });

    // Capture admin key viewports
    for (const vp of CAPTURE_VIEWPORTS) {
      await adminPage.setViewportSize({ width: vp.width, height: vp.height });
      for (const route of ADMIN_ROUTES.slice(1)) {
        await adminPage.goto(`${BASE_URL}${route.path}`, { waitUntil: "networkidle" });
        await adminPage.waitForTimeout(250);
        await adminPage.screenshot({
          path: path.join(afterDir, `${route.slug}-${vp.name}.png`),
          fullPage: true,
        });
      }
    }

    // Full width overflow check across 320..1440 portrait & landscape
    for (const vp of MATRIX_VIEWPORTS) {
      await adminPage.setViewportSize(vp);
      for (const route of [...PUBLIC_ROUTES.slice(0, 7), ...ADMIN_ROUTES.slice(1)]) {
        await adminPage.goto(`${BASE_URL}${route.path}`, { waitUntil: "networkidle" });
        const dims = await adminPage.evaluate(() => ({
          sw: document.documentElement.scrollWidth,
          iw: window.innerWidth,
        }));
        if (dims.sw > dims.iw + 1) {
          overflowFailures.push(
            `${route.path} @ ${vp.width}x${vp.height}: scrollWidth=${dims.sw} > innerWidth=${dims.iw}`
          );
        }
      }
    }

    await adminCtx.close();

    console.log("\n=== BEFORE vs AFTER PUBLIC SCREENSHOT CHECK ===");
    for (const c of comparisons) {
      console.log(
        `${c.filename.padEnd(36)} | before=${c.beforeKB}KB | after=${c.afterKB}KB | delta=${c.sizeDeltaPct}%`
      );
    }

    if (overflowFailures.length > 0) {
      console.error("\nHORIZONTAL OVERFLOW FAILURES:\n" + overflowFailures.join("\n"));
      process.exitCode = 1;
    } else {
      console.log("\nZero horizontal overflow across all tested viewports (320px–1440px).");
    }

    if (consoleErrors.length > 0) {
      console.error("\nCONSOLE ERRORS:\n" + consoleErrors.join("\n"));
      process.exitCode = 1;
    } else {
      console.log("Zero console errors observed across visual sweep.");
    }
  } finally {
    await browser.close();
    if (serverProc && !serverProc.killed) {
      serverProc.kill("SIGTERM");
    }
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
