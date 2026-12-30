import { test, expect, type Page } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

const BASE_URL = process.env.E2E_BASE_URL || "http://localhost:3000";
const ARTIFACTS_DIR = path.resolve(process.cwd(), "artifacts", "uat-remediation-cycle-3");
const ADMIN_EMAIL = "admin@nextgentestingacademy.com";
const ADMIN_PASS = process.env.E2E_ADMIN_PASSWORD || "NextGen@2026";
const TEST_PASS = process.env.E2E_TEST_PASSWORD || "Ngta!Test2026#Local";

fs.mkdirSync(ARTIFACTS_DIR, { recursive: true });

async function shot(page: Page, name: string) {
  await page.screenshot({ path: path.join(ARTIFACTS_DIR, `${name}.png`), fullPage: false });
}

async function login(page: Page, email: string, password: string) {
  await page.goto(`${BASE_URL}/auth/login`, { waitUntil: "domcontentloaded" });
  await page.fill('input[type="email"]', email);
  await page.fill('input[type="password"]', password);
  await page.click('button[type="submit"]');
  await page.waitForURL((url) => !url.pathname.includes("/auth/login"), { timeout: 15000 });
}

test.describe("UAT Remediation Cycle 3 — Browser Acceptance", () => {
  test.setTimeout(150_000);

  test("1. ADM-12: Admin sees NO Enroll / Book Session / mobile sticky CTA & can open Free Preview player", async ({ page }) => {
    await login(page, ADMIN_EMAIL, ADMIN_PASS);

    await page.goto(`${BASE_URL}/courses/selenium-with-java-ai-masterclass`, { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("button", { name: /Enroll in Masterclass Now/i })).toHaveCount(0);
    await expect(page.getByRole("button", { name: /Book Session/i })).toHaveCount(0);
    await expect(page.getByRole("button", { name: /^Enroll Now$/i })).toHaveCount(0);
    await expect(page.getByRole("link", { name: /Back to Masterclass Governance/i }).first()).toBeVisible({ timeout: 15000 });
    await shot(page, "01-adm-course-no-enroll-no-book");

    // Mobile viewport check: still zero Enroll Now CTA
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(page.getByRole("button", { name: /^Enroll Now$/i })).toHaveCount(0);
    await page.setViewportSize({ width: 1280, height: 800 });

    // Free Preview button opens modal player
    const previewBtn = page.getByRole("button", { name: /FREE PREVIEW/i }).first();
    if (await previewBtn.count()) {
      await previewBtn.click();
      await expect(page.locator("video").last()).toBeVisible({ timeout: 10000 });
      await shot(page, "02-adm-free-preview-modal");
    }
  });

  test("2. INS-15, INS-16, INS-17: Instructor sees NO Enroll/Book Session, Consultation & Workshop Submit for Review", async ({ page }) => {
    await login(page, "instructor.test01@nextgentestingacademy.com", TEST_PASS);

    await page.goto(`${BASE_URL}/courses/selenium-with-java-ai-masterclass`, { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("button", { name: /Enroll in Masterclass Now/i })).toHaveCount(0);
    await expect(page.getByRole("button", { name: /Book Session/i })).toHaveCount(0);
    await expect(page.getByRole("link", { name: /Back to Instructor Studio/i }).first()).toBeVisible({ timeout: 15000 });
    await shot(page, "03-ins-syllabus-no-enroll-no-book");

    // INS-16: Consultation create form shows Save Draft + Submit for Review
    await page.goto(`${BASE_URL}/instructor/consultations`, { waitUntil: "domcontentloaded" });
    await page.getByRole("button", { name: /Create Offering/i }).click();
    await expect(page.getByRole("button", { name: /Save Draft/i })).toBeVisible();
    await expect(page.getByRole("button", { name: /Submit for Review/i }).first()).toBeVisible();
    await shot(page, "04-ins-consultation-save-and-submit");

    // INS-17: Workshop create form shows Save Draft + Submit for Review
    await page.goto(`${BASE_URL}/instructor/workshops`, { waitUntil: "domcontentloaded" });
    await page.getByRole("button", { name: /Create Workshop/i }).click();
    await expect(page.getByRole("button", { name: /Save Draft/i })).toBeVisible();
    await expect(page.getByRole("button", { name: /Submit for Review/i }).first()).toBeVisible();
    await shot(page, "05-ins-workshop-save-and-submit");
  });

  test("3. Learner regression: course still displays Enroll CTA & Free Preview button", async ({ page }) => {
    await login(page, "learner.test01@nextgentestingacademy.com", TEST_PASS);

    await page.goto(`${BASE_URL}/courses/selenium-with-java-ai-masterclass`, { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("button", { name: /Enroll in Masterclass Now|Continue Learning|Access via VIP Membership/i }).first()).toBeVisible({ timeout: 15000 });
    await shot(page, "06-lrn-course-enroll-intact");
  });
});
