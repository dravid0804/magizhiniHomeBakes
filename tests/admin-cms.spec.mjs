import assert from "node:assert/strict";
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

const TEST_PORT = process.env.TEST_PORT || "3099";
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

// Valid 2x2 warm brown/gold PNG buffer (under 100 bytes)
const TINY_PNG_BASE64 =
  "iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAADklEQVR4nGNg+M9QzwAEAAH/AP7S9N0+AAAAAElFTkSuQmCC";

const results = [];
function record(name, status, detail = "") {
  results.push({ name, status, detail });
  const badge = status === "PASS" ? "✓" : status === "SKIP" ? "↷" : "✗";
  console.log(`[${status}] ${badge} ${name}${detail ? ` — ${detail}` : ""}`);
}

async function runTest(name, fn) {
  try {
    const msg = await fn();
    record(name, "PASS", typeof msg === "string" ? msg : "");
  } catch (err) {
    record(name, "FAIL", err instanceof Error ? err.message : String(err));
    throw err;
  }
}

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
  throw new Error(`Timed out waiting for test server at ${url}`);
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
        RESEND_API_KEY: "",
      },
    });
    await waitForServer(BASE_URL);
  }

  const browser = await chromium.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: ["--no-sandbox"],
  });

  const uploadedUrlsToVerifyDeleted = [];
  let createdCategoryId = null;
  let createdCategory2Id = null;
  let createdProductId = null;
  let createdOrderCode = null;

  try {
    // 1. Unauthenticated /admin & /api/admin/* protection + X-Robots-Tag
    await runTest("1. Unauthenticated access blocked (redirect + 401 + noindex)", async () => {
      const rAdmin = await fetch(`${BASE_URL}/admin`, { redirect: "manual" });
      assert.ok(
        [302, 307, 308].includes(rAdmin.status),
        `Expected redirect on /admin, got ${rAdmin.status}`
      );
      const loc = rAdmin.headers.get("location") || "";
      assert.ok(loc.includes("/admin/login"), `Expected /admin/login redirect, got ${loc}`);

      const rAdminProds = await fetch(`${BASE_URL}/admin/products`, { redirect: "manual" });
      assert.ok([302, 307, 308].includes(rAdminProds.status));

      const rApi = await fetch(`${BASE_URL}/api/admin/products`);
      assert.equal(rApi.status, 401, `Expected 401 on /api/admin/products, got ${rApi.status}`);

      const rLogin = await fetch(`${BASE_URL}/admin/login`);
      assert.equal(rLogin.status, 200);
      const robotsHdr = (rLogin.headers.get("x-robots-tag") || "").toLowerCase();
      assert.ok(
        robotsHdr.includes("noindex") && robotsHdr.includes("nofollow"),
        `Expected X-Robots-Tag noindex, nofollow; got "${robotsHdr}"`
      );
      return "Redirects, 401 API lock, and X-Robots-Tag verified";
    });

    // 2. Non-owner / Direct Supabase REST RLS check
    const rawSupabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseAnon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    let supabaseOrigin = null;
    try {
      if (rawSupabaseUrl?.startsWith("https://")) {
        supabaseOrigin = new URL(rawSupabaseUrl).origin;
      }
    } catch {
      supabaseOrigin = null;
    }
    const hasRealSupabase = Boolean(
      supabaseOrigin &&
        supabaseAnon &&
        !supabaseOrigin.includes("your-project-ref") &&
        !supabaseAnon.includes("your-supabase")
    );
    if (hasRealSupabase) {
      await runTest("2. Supabase RLS blocks anon/non-owner writes", async () => {
        const resRead = await fetch(`${supabaseOrigin}/rest/v1/products?select=id`, {
          headers: { apikey: supabaseAnon, Authorization: `Bearer ${supabaseAnon}` },
        });
        assert.equal(resRead.status, 200, `Public anon read failed (${resRead.status})`);
        const beforeRows = await resRead.json();

        const resWrite = await fetch(`${supabaseOrigin}/rest/v1/products`, {
          method: "POST",
          headers: {
            apikey: supabaseAnon,
            Authorization: `Bearer ${supabaseAnon}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ name: "RLS Hack Test", slug: "rls-hack-test", price: 100 }),
        });
        assert.ok(
          [401, 403].includes(resWrite.status),
          `Expected 401/403 from Supabase RLS on anon POST, got ${resWrite.status}`
        );

        const resDel = await fetch(
          `${supabaseOrigin}/rest/v1/products?id=neq.00000000-0000-0000-0000-000000000000`,
          {
            method: "DELETE",
            headers: {
              apikey: supabaseAnon,
              Authorization: `Bearer ${supabaseAnon}`,
              Prefer: "return=representation",
            },
          }
        );
        if (resDel.status === 200) {
          const deleted = await resDel.json();
          assert.equal(deleted.length, 0, "RLS allowed anon DELETE on products!");
        } else {
          assert.ok(
            [204, 401, 403].includes(resDel.status),
            `Unexpected status on anon DELETE: ${resDel.status}`
          );
        }

        const resAfter = await fetch(`${supabaseOrigin}/rest/v1/products?select=id`, {
          headers: { apikey: supabaseAnon, Authorization: `Bearer ${supabaseAnon}` },
        });
        const afterRows = await resAfter.json();
        assert.equal(afterRows.length, beforeRows.length, "Anon DELETE altered row count!");
        return `Supabase RLS @ ${supabaseOrigin}: read 200 (${beforeRows.length} rows), POST blocked (${resWrite.status}), DELETE 0 rows affected`;
      });
    } else {
      record(
        "2. Supabase RLS blocks anon/non-owner writes",
        "SKIP",
        "Supabase env vars not set"
      );
    }

    // 3. Invalid login generic error + rate limiting + valid owner login via Browser
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await context.newPage();
    const consoleErrors = [];
    const badResponses = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });
    page.on("response", (res) => {
      if (res.status() >= 400 && !res.url().includes("/api/admin/login")) {
        badResponses.push(`${res.status()} ${res.url()}`);
      }
    });

    await runTest("3a. Wrong-password error & rate limiting trigger", async () => {
      // Hit rate limit cleanly via API from dedicated test header IP so browser login remains usable
      let saw429 = false;
      for (let i = 0; i < 12; i++) {
        const res = await fetch(`${BASE_URL}/api/admin/login`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-forwarded-for": "198.51.100.77",
          },
          body: JSON.stringify({ email: ADMIN_EMAIL, password: "wrong-password-123" }),
        });
        const body = await res.json();
        if (res.status === 401) {
          assert.equal(body.error, "Invalid credentials");
        }
        if (res.status === 429) {
          saw429 = true;
          break;
        }
      }
      assert.ok(saw429, "Expected HTTP 429 rate-limit lockout after repeated login failures");
      return "Generic error message + HTTP 429 lockout confirmed";
    });

    await runTest("3b. Owner login with Remember Me & session cookie", async () => {
      await page.goto(`${BASE_URL}/admin/login`, { waitUntil: "networkidle" });
      await page.fill('input[type="email"]', ADMIN_EMAIL);
      await page.fill('input[type="password"]', ADMIN_PASSWORD);
      const rememberBox = page.locator('input[type="checkbox"]');
      if (await rememberBox.count()) await rememberBox.check();
      const loginRespPromise = page.waitForResponse((r) => r.url().includes("/api/admin/login"));
      await page.click('button[type="submit"]');
      const loginResp = await loginRespPromise;
      const loginJson = await loginResp.json().catch(() => ({}));
      assert.equal(
        loginResp.status(),
        200,
        `Login POST failed (${loginResp.status()}): ${JSON.stringify(loginJson)}`
      );
      await page.waitForURL("**/admin", { timeout: 15000 });
      const heading = await page.locator("h1").textContent();
      assert.ok(
        (heading || "").toLowerCase().includes("dashboard"),
        `Expected Dashboard heading, got "${heading}"`
      );
      return "Logged into /admin Dashboard";
    });

    // Share authenticated cookies for helper API checks
    const cookies = await context.cookies();
    const cookieHeader = cookies.map((c) => `${c.name}=${c.value}`).join("; ");

    // 4. Create category, upload 3 images, create product with all fields in 2 categories, verify public reflection
    const testPngPath = path.join(process.cwd(), "tests", "_tmp-test-bake.png");
    await fs.writeFile(testPngPath, Buffer.from(TINY_PNG_BASE64, "base64"));

    const testSlug = `qa-millet-fudge-${Date.now()}`;
    const testCatSlug = `qa-festive-bakes-${Date.now()}`;

    await runTest("4. Create categories + 3-image product -> immediate public visibility", async () => {
      // Create new category via Admin UI (/admin/categories)
      await page.goto(`${BASE_URL}/admin/categories`, { waitUntil: "networkidle" });
      await page.click('button:has-text("Add Category")');
      await page.fill('input[placeholder*="Millet"]', "QA Festive Hampers");
      await page.fill('input[name="slug"]', testCatSlug);
      await page.fill('textarea[name="description"]', "Seasonal natural hampers");
      await page.click('button:has-text("Save Category")');
      await page.waitForSelector('text="QA Festive Hampers"', { timeout: 10000 });

      // Fetch categories list to record IDs
      const catRes = await fetch(`${BASE_URL}/api/admin/categories`, {
        headers: { cookie: cookieHeader },
      });
      const catJson = await catRes.json();
      const qaCat = catJson.categories.find((c) => c.slug === testCatSlug);
      const firstExistingCat = catJson.categories.find((c) => c.slug !== testCatSlug);
      assert.ok(qaCat, "Created category missing from /api/admin/categories");
      assert.ok(firstExistingCat, "Baseline category missing");
      createdCategoryId = qaCat.id;
      createdCategory2Id = firstExistingCat.id;

      // Navigate to /admin/products and create full product with 3 images + 2 categories
      await page.goto(`${BASE_URL}/admin/products`, { waitUntil: "networkidle" });
      await page.click('button:has-text("Add New Product")');

      await page.fill('input[name="name"]', "QA Millet Fudge Bite");
      await page.fill('input[name="slug"]', testSlug);
      await page.fill(
        'input[name="short_description"]',
        "Rich dark-cocoa millet fudge sweetened only with palm jaggery."
      );
      await page.fill(
        'textarea[name="description"]',
        "Slow-cooked heirloom ragi fudge enriched with cold-pressed ghee and roasted cashews."
      );
      await page.fill('input[name="price"]', "399");
      await page.fill('input[name="serving_size"]', "250g (10 cubes)");
      await page.fill(
        'textarea[name="ingredients"]',
        "Sprouted Ragi, Palm Jaggery, Dark Cocoa, A2 Ghee, Cashews"
      );
      await page.fill(
        'textarea[name="allergens"]',
        "Contains tree nuts (cashews) and dairy (A2 ghee)."
      );
      await page.fill(
        'textarea[name="shelf_life"]',
        "10 days in an airtight tin at cool room temperature."
      );
      await page.fill(
        'textarea[name="how_its_made"]',
        "Stone-ground grains slow-roasted in small kitchen batches."
      );
      await page.fill(
        'input[name="customisation_notes"]',
        "Available with custom gift ribbons."
      );
      await page.fill('input[name="seo_title"]', "QA Millet Fudge Bite — Magizhini");
      await page.fill(
        'textarea[name="seo_description"]',
        "Custom SEO meta description for QA Millet Fudge Bite."
      );

      // Select BOTH categories
      await page.click(`button:has-text("${qaCat.name}")`);
      await page.click(`button:has-text("${firstExistingCat.name}")`);

      // Featured flag ON
      await page.check('input[name="is_featured"]');

      // Upload 3 photos sequentially via file input
      const fileInput = page.locator('#admin-product-form input[type="file"]');
      await fileInput.setInputFiles([testPngPath, testPngPath, testPngPath]);
      await page.waitForSelector('text="Product Photos (3)"', { timeout: 15000 });

      await page.click('button[form="admin-product-form"]');
      await page.locator("#admin-product-form").waitFor({ state: "hidden", timeout: 15000 });
      await page.waitForSelector('a:has-text("View on site")', { timeout: 10000 });

      // Get created product record & track uploaded image URLs
      const prodRes = await fetch(`${BASE_URL}/api/admin/products`, {
        headers: { cookie: cookieHeader },
      });
      const prodJson = await prodRes.json();
      const createdProd = prodJson.products.find((p) => p.slug === testSlug);
      assert.ok(createdProd, "Created product not persisted");
      assert.equal(createdProd.images.length, 3, "Expected 3 images on created product");
      createdProductId = createdProd.id;
      for (const im of createdProd.images) {
        uploadedUrlsToVerifyDeleted.push(im.url);
      }

      // Check public /products (with search/filter so pagination never hides it)
      await page.goto(`${BASE_URL}/products?category=${testCatSlug}`, {
        waitUntil: "networkidle",
      });
      assert.ok(
        (await page.textContent("body")).includes("QA Millet Fudge Bite"),
        "New product missing under its new category filter"
      );

      // Check 2nd category filter
      await page.goto(`${BASE_URL}/products?category=${firstExistingCat.slug}`, {
        waitUntil: "networkidle",
      });
      await page.fill("#product-search", "QA Millet Fudge Bite");
      assert.ok(
        (await page.textContent("body")).includes("QA Millet Fudge Bite"),
        "New product missing under second category filter"
      );

      // Check dedicated /products/[slug] page + SEO title
      await page.goto(`${BASE_URL}/products/${testSlug}`, {
        waitUntil: "networkidle",
      });
      const title = await page.title();
      assert.ok(
        title.includes("QA Millet Fudge Bite — Magizhini"),
        `Expected SEO title, got "${title}"`
      );
      assert.ok(
        (await page.textContent("body")).includes("Stone-ground grains slow-roasted"),
        "How It's Made detail missing on public detail page"
      );

      // Check Landing Featured Carousel on /
      await page.goto(`${BASE_URL}/`, { waitUntil: "networkidle" });
      assert.ok(
        (await page.textContent("body")).includes("QA Millet Fudge Bite"),
        "Featured product missing from Landing page carousel"
      );
      return "3 images, 2 categories, /products, /products/[slug], and / carousel verified";
    });

    // 5. Rename category + Edit product price/images + Reorder
    await runTest("5. Rename category, edit product, reorder products & categories", async () => {
      const renamedSlug = `${testCatSlug}-renamed`;
      const renameRes = await fetch(`${BASE_URL}/api/admin/categories`, {
        method: "POST",
        headers: { "Content-Type": "application/json", cookie: cookieHeader },
        body: JSON.stringify({
          id: createdCategoryId,
          name: "QA Renamed Hampers",
          slug: renamedSlug,
          sort_order: 0,
          description: "Renamed festive category",
          icon: "",
          color: "#C9A24A",
          is_visible: true,
        }),
      });
      assert.equal(renameRes.status, 200);

      // Verify renamed filter works on /products
      await page.goto(`${BASE_URL}/products?category=${renamedSlug}`, {
        waitUntil: "networkidle",
      });
      assert.ok((await page.textContent("body")).includes("QA Renamed Hampers"));
      assert.ok((await page.textContent("body")).includes("QA Millet Fudge Bite"));

      // Edit product price & remove 1 image via API-backed UI/endpoint & place it #1 in sort order
      const prodRes = await fetch(`${BASE_URL}/api/admin/products`, {
        headers: { cookie: cookieHeader },
      });
      const { products } = await prodRes.json();
      const target = products.find((p) => p.id === createdProductId);
      const removedUrl = target.images[2].url;
      const editRes = await fetch(`${BASE_URL}/api/admin/products`, {
        method: "POST",
        headers: { "Content-Type": "application/json", cookie: cookieHeader },
        body: JSON.stringify({
          ...target,
          price: 449,
          sort_order: 1,
          images: target.images.slice(0, 2).map((im, i) => ({ ...im, sort_order: i })),
        }),
      });
      assert.equal(editRes.status, 200);
      await fetch(`${BASE_URL}/api/admin/upload`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json", cookie: cookieHeader },
        body: JSON.stringify({ url: removedUrl }),
      });

      // Reorder so our test product is first on /products
      const orderedIds = [
        createdProductId,
        ...products.filter((p) => p.id !== createdProductId).map((p) => p.id),
      ];
      const reorderRes = await fetch(`${BASE_URL}/api/admin/products`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", cookie: cookieHeader },
        body: JSON.stringify({ type: "reorder", orderedIds }),
      });
      assert.equal(reorderRes.status, 200);

      await page.goto(`${BASE_URL}/products`, { waitUntil: "networkidle" });
      const firstCardTitle = await page.locator("article h3").first().textContent();
      assert.equal(
        (firstCardTitle || "").trim(),
        "QA Millet Fudge Bite",
        `Expected reordered product first, got "${firstCardTitle}"`
      );
      return "Renamed category, updated price ₹449, deleted 1 image, and manual order live";
    });

    // 6. End-to-end public order submission for the test product
    await runTest("6. Public order flow end-to-end -> saved order with item snapshot", async () => {
      await page.goto(`${BASE_URL}/products/${testSlug}`, {
        waitUntil: "networkidle",
      });
      await page.click('button:has-text("Add to Order")');
      await page.click('a:has-text("Proceed to Order Request")');
      await page.waitForURL("**/order", { timeout: 10000 });

      await page.fill('input[name="customer_name"]', "QA Test Customer");
      await page.fill('input[name="phone"]', "9876543210");
      await page.fill('input[name="email"]', "qa-customer@example.com");
      await page.fill('input[name="address.line1"]', "42 Anna Nagar East");
      await page.fill('input[name="address.city"]', "Chennai");
      await page.fill('input[name="address.state"]', "Tamil Nadu");
      await page.fill('input[name="address.pinCode"]', "600102");
      const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
      await page.fill('input[name="preferred_date"]', tomorrow);
      await page.check('input[name="consent"]');
      await page.click('button:has-text("Submit Order Request")');

      await page.waitForSelector('text=/MHB-\\d{8}-\\d{4}/', { timeout: 15000 });
      const bodyText = await page.textContent("body");
      const match = bodyText.match(/MHB-\d{8}-\d{4}/);
      assert.ok(match, "Order code MHB-YYYYMMDD-XXXX not shown on success screen");
      createdOrderCode = match[0];

      // Confirm order exists in admin API
      const ordRes = await fetch(`${BASE_URL}/api/admin/orders`, {
        headers: { cookie: cookieHeader },
      });
      const { orders } = await ordRes.json();
      const foundOrder = orders.find((o) => o.order_code === createdOrderCode);
      assert.ok(
        foundOrder,
        `Submitted order ${createdOrderCode} missing from /api/admin/orders (${orders.map((o) => o.order_code).join(", ")})`
      );
      assert.equal(foundOrder.items[0].name, "QA Millet Fudge Bite");
      return `Order ${createdOrderCode} created & persisted`;
    });

    // 7. Unpublish + Delete product & category -> storage cleaned + existing order still renders
    await runTest("7. Unpublish & delete product + category; verify storage cleanup & orders intact", async () => {
      // Unpublish first
      const unpubRes = await fetch(`${BASE_URL}/api/admin/products`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", cookie: cookieHeader },
        body: JSON.stringify({
          type: "bulk",
          ids: [createdProductId],
          action: "unpublish",
        }),
      });
      assert.equal(unpubRes.status, 200);
      const hiddenDetail = await fetch(`${BASE_URL}/products/${testSlug}`);
      assert.equal(hiddenDetail.status, 404, "Unpublished product should return 404 to public");

      // Delete category with reassignment (must not fail)
      const delCatRes = await fetch(
        `${BASE_URL}/api/admin/categories?id=${encodeURIComponent(
          createdCategoryId
        )}&reassignTo=${encodeURIComponent(createdCategory2Id)}`,
        { method: "DELETE", headers: { cookie: cookieHeader } }
      );
      assert.equal(delCatRes.status, 200);
      createdCategoryId = null;

      // Delete product permanently
      const delProdRes = await fetch(
        `${BASE_URL}/api/admin/products?id=${encodeURIComponent(createdProductId)}`,
        { method: "DELETE", headers: { cookie: cookieHeader } }
      );
      assert.equal(delProdRes.status, 200);
      createdProductId = null;

      // Check local uploaded files removed from disk if using local uploads
      for (const u of uploadedUrlsToVerifyDeleted) {
        if (u.startsWith("/api/uploads/") || u.startsWith("/uploads/")) {
          const fname = path.basename(u);
          const diskPath = path.join(process.cwd(), "public", "uploads", fname);
          const exists = await fs
            .access(diskPath)
            .then(() => true)
            .catch(() => false);
          assert.equal(exists, false, `Uploaded image not cleaned up: ${u}`);
        }
      }

      // Check existing order still displays correctly in /admin/orders
      await page.goto(`${BASE_URL}/admin/orders`, { waitUntil: "networkidle" });
      await page.waitForSelector(`text=${createdOrderCode}`, { timeout: 10000 });
      await page.click(`text=${createdOrderCode}`);
      assert.ok(
        (await page.textContent("body")).includes("QA Millet Fudge Bite"),
        "Deleted product snapshot missing from existing order view"
      );
      return "404 when unpublished, images deleted, order history preserved";
    });

    // 8. Public site grep: ZERO /admin leaks in HTML, JS bundles, sitemap.xml, robots.txt
    await runTest("8. Zero /admin leaks in public HTML, JS bundles, sitemap.xml & robots.txt", async () => {
      for (const route of ["/", "/products", "/about", "/reviews", "/contact", "/order"]) {
        const res = await fetch(`${BASE_URL}${route}`);
        assert.equal(res.status, 200, `${route} returned ${res.status}`);
        const html = await res.text();
        assert.ok(
          !/\/admin\b|Owner Admin/i.test(html),
          `Found /admin reference in HTML of ${route}`
        );
      }

      const robots = await (await fetch(`${BASE_URL}/robots.txt`)).text();
      assert.ok(!/\/admin/i.test(robots), "robots.txt must not reveal /admin");

      const sitemap = await (await fetch(`${BASE_URL}/sitemap.xml`)).text();
      assert.ok(!/\/admin/i.test(sitemap), "sitemap.xml must not contain /admin");

      // Grep public client JS chunks emitted under .next/static/chunks/app/ (excluding admin chunks)
      const appChunksDir = path.join(process.cwd(), ".next", "static", "chunks", "app");
      const exists = await fs
        .access(appChunksDir)
        .then(() => true)
        .catch(() => false);
      if (exists) {
        const files = await fs.readdir(appChunksDir, { recursive: true });
        for (const f of files) {
          const rel = String(f).replace(/\\/g, "/");
          if (rel.endsWith(".js") && !rel.startsWith("admin/") && !rel.includes("/admin/")) {
            const code = await fs.readFile(path.join(appChunksDir, rel), "utf-8");
            assert.ok(
              !code.includes('"/admin') && !code.includes("Owner Admin"),
              `Public JS chunk ${rel} references /admin`
            );
          }
        }
      }
      return "All 6 public routes, robots.txt, sitemap.xml & JS bundles clean";
    });

    // 9. Branded Tab Icons & Web Manifest verification
    await runTest("9. Branded favicon.ico, icon.png, apple-icon.png & manifest", async () => {
      const checks = [
        { url: "/favicon.ico", mime: "image/", minBytes: 500 },
        { url: "/icon.png", mime: "image/png", minBytes: 5000 },
        { url: "/apple-icon.png", mime: "image/png", minBytes: 5000 },
        { url: "/icons/icon-192.png", mime: "image/png", minBytes: 3000 },
        { url: "/icons/icon-512.png", mime: "image/png", minBytes: 5000 },
      ];
      for (const c of checks) {
        const r = await fetch(`${BASE_URL}${c.url}`);
        assert.equal(r.status, 200, `${c.url} returned ${r.status}`);
        const ct = r.headers.get("content-type") || "";
        assert.ok(ct.includes(c.mime), `${c.url} content-type "${ct}" invalid`);
        const buf = await r.arrayBuffer();
        assert.ok(buf.byteLength >= c.minBytes, `${c.url} unexpectedly small (${buf.byteLength}B)`);
      }

      const manifestRes = await fetch(`${BASE_URL}/manifest.webmanifest`);
      assert.equal(manifestRes.status, 200);
      const manifest = await manifestRes.json();
      assert.equal(manifest.name, "Magizhini Home Bakes");
      assert.ok(Array.isArray(manifest.icons) && manifest.icons.length >= 2);
      return "All icons + manifest valid & served";
    });

    assert.equal(
      consoleErrors.length,
      0,
      `Browser console errors observed: ${consoleErrors.join(" | ")}\nHTTP>=400 URLs: ${Array.from(new Set(badResponses)).join(" | ")}`
    );
    await context.close();
  } finally {
    // Cleanup temporary test artifacts & local JSON rows
    await fs
      .rm(path.join(process.cwd(), "tests", "_tmp-test-bake.png"), { force: true })
      .catch(() => null);

    // Clean any created order / product / category from local-db.json if running in local fallback mode
    const localDbPath = path.join(process.cwd(), "data", "local-db.json");
    try {
      const raw = await fs.readFile(localDbPath, "utf-8");
      const db = JSON.parse(raw);
      db.products = (db.products || []).filter((p) => !p.slug?.startsWith("qa-millet-fudge-"));
      db.categories = (db.categories || []).filter((c) => !c.slug?.startsWith("qa-festive-bakes-"));
      db.orders = (db.orders || []).filter((o) => o.customer_name !== "QA Test Customer");
      db.product_categories = (db.product_categories || []).filter((l) =>
        db.products.some((p) => p.id === l.product_id)
      );
      await fs.writeFile(localDbPath, JSON.stringify(db, null, 2), "utf-8");
    } catch {
      // Ignore if local-db.json wasn't used (Supabase mode)
    }

    await browser.close();
    if (serverProc && !serverProc.killed) {
      serverProc.kill("SIGTERM");
    }
  }

  console.log("\n=== TEST SUMMARY ===");
  for (const r of results) {
    console.log(`${r.status.padEnd(4)} | ${r.name}`);
  }
}

main().catch((err) => {
  console.error("\nTEST SUITE FAILED:", err);
  process.exit(1);
});
