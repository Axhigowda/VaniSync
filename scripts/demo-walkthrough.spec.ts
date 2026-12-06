import { test, expect } from '@playwright/test';

/**
 * VaniSync ~85-Second Timed Demo Walkthrough (with Playwright Video Recording)
 *
 * Usage:
 *   npm run record-demo
 *   (or manually: npx playwright test scripts/demo-walkthrough.spec.ts)
 */
test.use({
  viewport: { width: 1440, height: 900 },
  video: { mode: 'on', size: { width: 1440, height: 900 } },
  launchOptions: {
    slowMo: 300,
  },
});

test('VaniSync 85-second end-to-end demo walkthrough', async ({ page }) => {
  test.setTimeout(180_000);

  // 0:00 - 0:15 | Intro & Clean D365 Reset
  await page.goto('http://localhost:5173', { waitUntil: 'networkidle' });
  await page.request.post('http://localhost:5173/api/reset');
  await page.reload({ waitUntil: 'networkidle' });

  await expect(page.getByRole('heading', { name: 'VaniSync' })).toBeVisible();
  await page.waitForTimeout(11_000);

  // 0:15 - 0:35 | Multilingual Store Gate Voice GRN (Kannada -> English D365 & GRN Slip)
  await page.getByRole('button', { name: /KN: Receive PO-1024/i }).click();
  await expect(page.getByText(/GRN-2026-4103/i).first()).toBeVisible();
  await page.waitForTimeout(16_000);

  // 0:35 - 0:52 | Field Logistics Indent & Recipe/Vessel Engine + Prod Order
  await page.getByRole('button', { name: /Logistics: GHS Whitefield \(420\)/i }).click();
  await expect(page.getByText(/1715 Meals/i)).toBeVisible();
  await page.waitForTimeout(6_000);

  await page.getByRole('button', { name: /Kitchen: Generate Prod Order/i }).click();
  await expect(page.getByText(/PO-8802/i).first()).toBeVisible();
  await expect(page.getByText(/REQ-3302/i).first()).toBeVisible();
  await page.waitForTimeout(9_000);

  // 0:52 - 1:12 | Proactive Unprompted Alert ("Talking Without Asking")
  await page.getByRole('button', { name: /Simulate Cutoff Alert/i }).click();
  await expect(page.getByText(/4 PM Indent Cutoff/i).first()).toBeVisible();
  await page.waitForTimeout(16_000);

  // 1:12 - 1:25 | Auto-Print Slip Previews & Closing
  const manifestPill = page.getByRole('button', { name: /PO-8802 \(VESSEL MANIFEST\)/i });
  if (await manifestPill.isVisible()) {
    await manifestPill.click();
    await page.waitForTimeout(4_000);
  }

  const pickListPill = page.getByRole('button', { name: /REQ-3302 \(STORE PICKLIST\)/i });
  if (await pickListPill.isVisible()) {
    await pickListPill.click();
    await page.waitForTimeout(4_000);
  }

  const printPopupBtn = page.getByRole('button', { name: /Download PDF \/ Print View/i });
  if (await printPopupBtn.isVisible()) {
    await printPopupBtn.click();
    await page.waitForTimeout(5_000);
  }
});
