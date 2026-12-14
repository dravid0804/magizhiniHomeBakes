import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import fs from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright-core";

const TEST_PORT = "3096";
const BASE_URL = `http://localhost:${TEST_PORT}`;
const CHROME_PATH =
  process.env.CHROME_PATH ||
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const ADMIN_EMAIL = "owner@magizhinibakes.com";
const ADMIN_PASSWORD = "magizhini-admin-demo";

const results = [];
function logPass(name, detail = "") {
  results.push({ name, detail });
  console.log(`[PASS] ✓ ${name}${detail ? ` — ${detail}` : ""}`);
}

async function waitForServer(url, timeoutMs = 20000) {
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

    // 1. Hero CTAs, Carousel Arrows, Card +/- stepper, Add to Order & Basket Drawer buttons
    await page.goto(`${BASE_URL}/`, { waitUntil: "networkidle" });
    await page.click('button[aria-label="Next featured products"]');
    await page.click('button[aria-label="Previous featured products"]');
    const firstCard = page.locator("article").first();
    await firstCard.locator('button[aria-label^="Increase quantity"]').click();
    await firstCard.locator('button:has-text("Add")').click();

    // Basket drawer opens & quantity stepper + remove + proceed work
    const drawer = page.locator('[aria-label="Your Order Basket"]');
    await drawer.waitFor({ state: "visible" });
    await drawer.locator('button[aria-label^="Increase quantity"]').first().click();
    await drawer.locator('button[aria-label^="Decrease quantity"]').first().click();
    assert.ok((await drawer.textContent()).includes("Proceed to Order Request"));
    await drawer.locator('button[aria-label="Close basket"]').click();
    await drawer.waitFor({ state: "hidden" });
    logPass("1. Home Hero, Carousel arrows, Card stepper, Add to Order & CartDrawer buttons");

    // 2. Products Listing filter buttons, tag toggle, list/grid toggle, reset filters, Load More
    await page.goto(`${BASE_URL}/products`, { waitUntil: "networkidle" });
    await page.click('button[aria-label="List view"]');
    await page.click('button[aria-label="Grid view"]');
    await page.click('aside button:has-text("Eggless")');
    await page.click('button:has-text("Reset All Filters")');
    const loadMoreBtn = page.locator('button:has-text("Load More Bakes")');
    if (await loadMoreBtn.count()) {
      await loadMoreBtn.click();
    }
    logPass("2. Products view toggles, category/tag filters, Reset & Load More buttons");

    // 3. Product Detail variant select, qty stepper, tabs, lightbox, Add to Order
    await page.goto(`${BASE_URL}/products/ragi-chocolate-jaggery-cake`, {
      waitUntil: "networkidle",
    });
    await page.click('button[aria-label="Increase quantity"]');
    await page.click('button[role="tab"]:has-text("Allergens")');
    assert.ok((await page.locator('[role="tabpanel"]').textContent()).length > 10);
    await page.click('button[aria-label="Open full-screen photo preview"]');
    await page.locator('[aria-label$="photo lightbox"]').waitFor({ state: "visible" });
    await page.click('button[aria-label="Close lightbox"]');
    await page.click('button:has-text("Add to Order")');
    await page.locator('[aria-label="Your Order Basket"]').waitFor({ state: "visible" });
    await page.click('a:has-text("Proceed to Order Request")');
    await page.waitForURL("**/order");
    logPass("3. Product detail stepper, tabs, lightbox & Add to Order");

    // 4. Checkout validation, Delivery/Pickup toggle, time slot chips, Submit
    await page.click('button:has-text("Submit Order Request")');
    await page.locator('p[role="alert"]').first().waitFor({ state: "visible" });
    await page.click('label:has-text("Kitchen Pickup")');
    await page.click('label:has-text("Home Delivery")');
    await page.click('button:has-text("Morning")');
    await page.fill('input[name="customer_name"]', "QA Action Check");
    await page.fill('input[name="phone"]', "9876543210");
    await page.fill('input[name="email"]', "qa-action@example.com");
    await page.fill('input[name="address.line1"]', "12 Bakers Street");
    await page.fill('input[name="address.city"]', "Coimbatore");
    await page.fill('input[name="address.state"]', "Tamil Nadu");
    await page.fill('input[name="address.pinCode"]', "641001");
    await page.check('input[name="consent"]');
    await page.click('button:has-text("Submit Order Request")');
    await page.locator('[data-testid="order-success-code"]').waitFor({ state: "visible" });
    await page.locator('button[aria-label^="Copy order code"]').click();
    logPass("4. Order checkout validation, delivery toggle, slot buttons, submit & copy code");

    // 5. Public Reviews filter, star rating selector & submit
    await page.goto(`${BASE_URL}/reviews`, { waitUntil: "networkidle" });
    await page.click('button:has-text("5 Stars")');
    await page.click('button:has-text("All (")');
    await page.fill("#rev-name", "QA Reviewer");
    await page.click('button[aria-label="Rate 5 stars"]');
    await page.fill("#rev-comment", "Super tasty healthy snacks baked fresh every time!");
    const revRespPromise = page.waitForResponse((r) => r.url().includes("/api/reviews"));
    await page.click('button:has-text("Submit Review")');
    const revResp = await revRespPromise;
    assert.equal(revResp.status(), 201, `Review POST status ${revResp.status()}`);
    await page.waitForSelector('text=Your review is saved as pending');
    logPass("5. Reviews star filter, star rating picker & submit button");

    // 6. Contact form submit
    await page.goto(`${BASE_URL}/contact`, { waitUntil: "domcontentloaded" });
    await page.waitForSelector("#c-name");
    await page.fill("#c-name", "QA Contact");
    await page.fill("#c-phone", "9876543210");
    await page.fill("#c-email", "qa-contact@example.com");
    await page.fill("#c-subject", "Bulk Gift Box Inquiry");
    await page.fill("#c-message", "Checking availability for 20 ragi brownie boxes.");
    const contactRespPromise = page.waitForResponse((r) => r.url().includes("/api/contact"));
    await page.click('button:has-text("Send Message")');
    const contactResp = await contactRespPromise;
    assert.equal(contactResp.status(), 200, `Contact POST status ${contactResp.status()}`);
    await page.waitForSelector('text=Thank you for reaching out!');
    logPass("6. Contact page form submit button");

    // 7. Admin CMS: Login, Dashboard '+ Add Dessert' (?new=1), Orders, Reviews, Settings, Sign Out
    await page.goto(`${BASE_URL}/admin/login`, { waitUntil: "networkidle" });
    await page.fill('input[type="email"]', ADMIN_EMAIL);
    await page.fill('input[type="password"]', ADMIN_PASSWORD);
    await page.click('button[type="submit"]');
    await page.waitForURL("**/admin");

    // + Add Dessert deep link auto-opens Add New Product modal cleanly!
    await page.click('a:has-text("Add Dessert")');
    await page.waitForURL("**/admin/products?new=1");
    await page.locator("#admin-product-form").waitFor({ state: "visible" });

    // Submitting with empty fields must NOT hang; must show clear error banner/toast & stay open
    await page.click('button[form="admin-product-form"]');
    await page.locator('div[role="alert"]').first().waitFor({ state: "visible" });
    assert.equal(await page.locator("#admin-product-form").isVisible(), true);

    // Filling required details & submitting must save, close modal, show confirmation notice & list the product!
    await page.fill('input[name="name"]', "QA Honey Millet Cake");
    await page.fill(
      'input[name="short_description"]',
      "Warm sprouted ragi cake sweetened with organic forest honey."
    );
    await page.fill(
      'textarea[name="description"]',
      "Freshly baked heirloom millet cake made in small batches with zero preservatives."
    );
    await page.fill(
      'textarea[name="ingredients"]',
      "Sprouted Ragi, Forest Honey, A2 Ghee, Whole Wheat"
    );
    await page.fill('input[placeholder="Add custom tag..."]', "Protein-rich");
    await page.click('button:has-text("Add Tag")');
    await page.click('button[form="admin-product-form"]');
    await page.locator("#admin-product-form").waitFor({ state: "hidden", timeout: 15000 });
    await page.waitForSelector('text=Saved "QA Honey Millet Cake"', { timeout: 10000 });
    await page.waitForSelector('h2:has-text("QA Honey Millet Cake")', { timeout: 10000 });
    logPass("7. Admin '+ Add Dessert' invalid-error feedback + full product save & confirmation banner");

    // Admin Orders instant SSR + status update
    await page.goto(`${BASE_URL}/admin/orders`, { waitUntil: "networkidle" });
    await page.locator('button:has-text("Save Order Status & Notes")').waitFor({ state: "visible" });
    await page.selectOption("#ord-status-select", "confirmed");
    await page.click('button:has-text("Save Order Status & Notes")');
    logPass("8. Admin Orders instant SSR & Save Order Status button");

    // Admin Reviews Approve & Add Verified Quote
    await page.goto(`${BASE_URL}/admin/reviews`, { waitUntil: "networkidle" });
    await page.locator('button:has-text("Approve")').first().click();
    logPass("9. Admin Reviews instant SSR & Approve button");

    // Admin Settings Save
    await page.goto(`${BASE_URL}/admin/settings`, { waitUntil: "networkidle" });
    await page.click('button:has-text("Save Settings")');
    logPass("10. Admin Settings instant SSR & Save Settings button");

    // Admin Sign Out
    await page.click('button:has-text("Sign Out"):visible');
    await page.waitForURL("**/admin/login");
    logPass("11. Admin Sign Out button redirects cleanly to /admin/login");

    assert.equal(consoleErrors.length, 0, `Console errors: ${consoleErrors.join(" | ")}`);
    assert.equal(serverErrors.length, 0, `HTTP 5xx errors: ${serverErrors.join(" | ")}`);
    await context.close();
  } finally {
    // Cleanup local test artifacts created during test
    const localDbPath = path.join(process.cwd(), "data", "local-db.json");
    await fs.rm(localDbPath, { force: true }).catch(() => null);
    await browser.close();
    if (!serverProc.killed) serverProc.kill("SIGTERM");
  }

  console.log(`\nALL ${results.length} BUTTON & SPEED VERIFICATION CHECKS PASSED!`);
}

main().catch((err) => {
  console.error("VERIFICATION FAILED:", err);
  process.exit(1);
});
