import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import fs from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright-core";

const TEST_PORT = "3097";
const BASE_URL = `http://localhost:${TEST_PORT}`;
const CHROME_PATH =
  process.env.CHROME_PATH ||
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const ADMIN_EMAIL = "owner@magizhinibakes.com";
const ADMIN_PASSWORD = "magizhini-admin-demo";

async function waitForServer(url, timeoutMs = 25000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const r = await fetch(`${url}/api/products`);
      if (r.ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error(`Timed out waiting for server at ${url}`);
}

async function main() {
  const localDbPath = path.join(process.cwd(), "local-db.json");
  const originalLocalDb = await fs.readFile(localDbPath, "utf8").catch(() => null);

  const nextCli = path.join(process.cwd(), "node_modules", "next", "dist", "bin", "next");
  const serverProc = spawn(process.execPath, [nextCli, "start", "-p", TEST_PORT], {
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

  const browser = await chromium.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: ["--no-sandbox"],
  });

  try {
    await waitForServer(BASE_URL);
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await context.newPage();

    const consoleErrors = [];
    const serverErrors = [];
    page.on("console", (m) => {
      if (m.type() === "error") consoleErrors.push(m.text());
    });
    page.on("response", (r) => {
      if (r.status() >= 500) serverErrors.push(`${r.status()} ${r.url()}`);
    });

    // 1. Admin logs in and creates a new product sold by weight (₹800 / kg)
    await page.goto(`${BASE_URL}/admin/login`, { waitUntil: "networkidle" });
    await page.fill('input[type="email"]', ADMIN_EMAIL);
    await page.fill('input[type="password"]', ADMIN_PASSWORD);
    await page.click('button[type="submit"]');
    await page.waitForURL("**/admin", { timeout: 15000 });

    await page.goto(`${BASE_URL}/admin/products`, { waitUntil: "networkidle" });
    await page.click('button:has-text("Add New Product")');

    const modal = page.locator("#admin-product-form");
    await modal.locator('input[name="name"]').fill("Sprouted Ragi Halwa");
    await modal
      .locator('input[name="short_description"]')
      .fill("Rich slow-cooked sprouted ragi halwa sweetened with pure karupatti.");
    await modal
      .locator('textarea[name="description"]')
      .fill("Freshly prepared sprouted ragi halwa with cow ghee, palm jaggery, and roasted cashews.");

    // Switch pricing mode to Sold by Weight (₹ / kg) and set 800
    await modal.locator('button:has-text("Sold by Weight (₹ / kg)")').click();
    const rateInput = modal.locator('input[name="price_per_kg"]');
    await rateInput.fill("800");

    // Confirm preview shows calculated examples
    await page.waitForFunction(() =>
      document.body.textContent?.includes("1.5 kg: ₹1,200")
    );

    await modal.locator('[name="ingredients"]').fill("Sprouted ragi, palm jaggery, ghee, cashews");

    await Promise.all([
      page.waitForResponse(
        (res) =>
          res.url().includes("/api/admin/products") &&
          res.request().method() === "POST"
      ),
      page.click('button[form="admin-product-form"]'),
    ]);

    // 2. Visit /products and confirm Sprouted Ragi Halwa displays ₹800 / kg and works
    await page.goto(`${BASE_URL}/products`, { waitUntil: "networkidle" });
    const halwaCard = page.locator("article", { hasText: "Sprouted Ragi Halwa" });
    await halwaCard.waitFor({ state: "visible", timeout: 10000 });
    const cardText = await halwaCard.textContent();
    assert.ok(cardText?.includes("800") && cardText?.includes("/ kg"), "Card must show per-kg rate");
    assert.ok(cardText?.includes("0.5 kg = ₹400"), "Card must calculate default 0.5 kg cost");

    // Open product detail page
    await halwaCard.locator('a[href="/products/sprouted-ragi-halwa"]').first().click();
    await page.waitForURL("**/products/sprouted-ragi-halwa");

    // 3. On product detail, type custom weight 1.5 kg and verify live cost = ₹1,200
    const weightField = page.locator("#custom-weight-kg");
    await weightField.fill("1.5");
    await weightField.blur();
    await page.waitForFunction(() =>
      document.body.textContent?.includes("₹1,200")
    );

    // Add to Order -> drawer opens with 1.5 kg = ₹1,200
    await page.click('button:has-text("Add to Order")');
    const drawer = page.locator('[aria-label="Your Order Basket"]');
    await drawer.waitFor({ state: "visible" });
    let drawerText = await drawer.textContent();
    assert.ok(drawerText?.includes("1.5 kg") && drawerText?.includes("₹1,200"), "Drawer shows 1.5 kg and ₹1,200");

    // Step weight +0.25 kg inside basket -> 1.75 kg = ₹1,400
    await drawer.locator('button[aria-label^="Increase weight"]').first().click();
    await page.waitForFunction(() => {
      const el = document.querySelector('[aria-label="Your Order Basket"]');
      return el?.textContent?.includes("1.75 kg") && el?.textContent?.includes("₹1,400");
    });

    // Proceed to Checkout & submit order
    await drawer.locator('a:has-text("Proceed to Order Request")').click();
    await page.waitForURL("**/order");

    await page.fill('input[name="customer_name"]', "Kavitha Raman");
    await page.fill('input[name="phone"]', "9876543210");
    await page.fill('input[name="email"]', "kavitha@example.com");
    await page.fill('input[name="address.line1"]', "12 Gandhi Nagar");
    await page.fill('input[name="address.city"]', "Gudiyatham");
    await page.fill('input[name="address.state"]', "Tamil Nadu");
    await page.fill('input[name="address.pinCode"]', "632602");
    await page.check('input[name="consent"]');

    const [orderRes] = await Promise.all([
      page.waitForResponse(
        (res) => res.url().includes("/api/orders") && res.request().method() === "POST"
      ),
      page.click('button[type="submit"]:has-text("Submit Order Request")'),
    ]);

    assert.equal(orderRes.status(), 201, "Order creation returns 201");
    const orderJson = await orderRes.json();
    assert.equal(orderJson.order.total, 1400, "Server reconciled kg order total must be 1400");
    assert.equal(orderJson.order.items[0].weightKg, 1.75);
    assert.equal(orderJson.order.items[0].pricePerKg, 800);

    await page.waitForFunction(() =>
      document.body.textContent?.includes("Estimated Subtotal: ₹1,400")
    );

    assert.equal(serverErrors.length, 0, `Unexpected 5xx responses: ${serverErrors.join(", ")}`);
    assert.equal(consoleErrors.length, 0, `Unexpected console errors: ${consoleErrors.join(", ")}`);
    console.log("[PASS] ✓ Per-kg pricing flow end-to-end (Admin -> Storefront -> Detail -> Cart -> Server Checkout = ₹1,400)");
  } finally {
    await browser.close();
    serverProc.kill();
    if (originalLocalDb !== null) {
      await fs.writeFile(localDbPath, originalLocalDb, "utf8");
    } else {
      await fs.rm(localDbPath, { force: true }).catch(() => {});
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
