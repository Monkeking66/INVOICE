import { test, expect, Page } from '@playwright/test';

/**
 * Visual regression tests for RTL (Right-to-Left) layouts
 * These tests complement the functional RTL tests by capturing screenshots
 * and comparing them against baseline images to detect visual regressions.
 */

// Pages to test for RTL visual consistency
const PAGES_TO_TEST = [
  { path: '/clients', name: 'Clients' },
  { path: '/invoices', name: 'Invoices' },
  { path: '/invoices/create', name: 'Create Invoice' },
  { path: '/email-logs', name: 'Email Logs' },
  { path: '/settings', name: 'Settings' },
  { path: '/help', name: 'Help' }
];

test.describe('RTL Visual Regression Tests', () => {
  test.beforeEach(async ({ page }: { page: Page }) => {
    // Navigate to login page and perform authentication if needed
    await page.goto('/');
    // Add authentication logic here if required
  });

  // Test each page for visual consistency with RTL layout
  test('page layouts appear correct in RTL mode', async ({ page }: { page: Page }) => {
    // Set viewport to a consistent size for screenshots
    await page.setViewportSize({ width: 1280, height: 720 });
    
    for (const { path, name } of PAGES_TO_TEST) {
      await page.goto(path);
      
      // Wait for page to stabilize
      await page.waitForTimeout(500);
      
      // Take screenshot for visual comparison
      await expect(page).toHaveScreenshot(`rtl-${name.toLowerCase()}.png`, {
        fullPage: true,
        // Add a small threshold for acceptable differences
        maxDiffPixelRatio: 0.01
      });
      
      console.log(`✓ Visual check for ${name} page in RTL mode`);
    }
  });

  // Test specific components for visual RTL consistency
  test('specific RTL components appear correctly', async ({ page }: { page: Page }) => {
    // Set viewport size
    await page.setViewportSize({ width: 1280, height: 720 });
    
    // Test tables
    await page.goto('/clients');
    const table = page.locator('table[dir="rtl"]');
    await expect(table).toBeVisible();
    await expect(table).toHaveScreenshot('rtl-table-component.png', {
      maxDiffPixelRatio: 0.01
    });
    
    // Test form
    await page.goto('/invoices/create');
    const form = page.locator('.space-y-4').first();
    await expect(form).toBeVisible();
    await expect(form).toHaveScreenshot('rtl-form-component.png', {
      maxDiffPixelRatio: 0.01
    });
    
    // Test settings tabs
    await page.goto('/settings');
    const tabsList = page.locator('div[role="tablist"]');
    await expect(tabsList).toBeVisible();
    await expect(tabsList).toHaveScreenshot('rtl-tabs-component.png', {
      maxDiffPixelRatio: 0.01
    });
  });

  // Test responsive layouts in RTL mode
  test('RTL layouts appear correct on mobile viewport', async ({ page }: { page: Page }) => {
    // Set mobile viewport size
    await page.setViewportSize({ width: 375, height: 667 });
    
    for (const { path, name } of PAGES_TO_TEST) {
      await page.goto(path);
      
      // Wait for page to stabilize
      await page.waitForTimeout(500);
      
      // Take screenshot for visual comparison
      await expect(page).toHaveScreenshot(`rtl-mobile-${name.toLowerCase()}.png`, {
        fullPage: false, // Just capture viewport
        maxDiffPixelRatio: 0.01
      });
      
      console.log(`✓ Mobile visual check for ${name} page in RTL mode`);
    }
  });
}); 